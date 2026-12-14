import {
  byTemplate,
  baseId,
  issueIds,
  lookup,
  resolved,
  newVariants,
} from '../questions/dynamic.ts';
import { vary, band, recentIds, withGrades } from '../questions/revision.ts';
import type { Question } from '../questions/guide';

export type Mode = keyof typeof modes;
export type Scope = { live?: true; chapters: string[]; types: number[] };
export type Rule = keyof typeof rules;
export type Preset = { name: string; scope: Scope; size: number; rule: Rule };
type Results = Record<string, boolean>;
export type Exam = {
  variant?: true;
  orders?: Record<string, number>;
  optionSeed?: number;
  rule?: Rule;
  scope?: Scope;
  mode: Mode;
  source?: string;
  ids: string[];
  answers: Record<string, string>;
  flags: string[];
  position: number;
  start: number;
  end?: number;
  marks: Record<string, boolean>;
};
// The first release kept only one random exam in each course slot.
export type Records = {
  orders?: Record<string, number>;
  presets?: Record<string, Preset[]>;
  exams?: Record<string, Exam | undefined>;
  history?: Record<string, Exam[]>;
  results: Record<string, boolean>;
};

export const modes = {
  random: '랜덤 모의고사',
  full: '전체 모의고사',
  wrong: '오답 모의고사',
  custom: '맞춤 모의고사',
};
export const rules = {
  standard: '기본 출제',
  unseen: '푼 문제 제외',
  priority: '오답 우선',
  recent: '최근 10문항 제외',
};

function shuffle<T>(items: T[]) {
  const result = items.slice();

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

export function candidates(pool: Question[], rule: Rule, results: Results) {
  if (rule === 'recent' && pool.length) {
    const recent = recentIds(results, pool[0].chapter);
    return pool.filter((q) => !recent.has(q.id));
  }

  return rule === 'unseen'
    ? pool.filter((q) => results[q.id] === undefined)
    : pool;
}

function priorityOrder(ids: string[], rule: Rule, results: Results) {
  if (rule !== 'priority') {
    return ids;
  }

  return [
    ...ids.filter((id) => results[id] === false),
    ...ids.filter((id) => results[id] !== false),
  ];
}

// Fill from lower bounds, staying as close as possible to each target.
function allocate(
  total: number,
  bounds: { min: number; max: number; target: number }[],
) {
  const counts = bounds.map((b) => b.min);
  let left = total - counts.reduce((sum, n) => sum + n, 0);

  while (left-- > 0) {
    let best = -1;

    for (const [i, b] of bounds.entries()) {
      if (
        counts[i] < b.max &&
        (best < 0 || b.target - counts[i] > bounds[best].target - counts[best])
      ) {
        best = i;
      }
    }
    if (best < 0) {
      break;
    }

    counts[best]++;
  }

  return counts;
}

// Keep the five types balanced and target 70% later chapters within the eligible pool.
export function draw(
  pool: Question[],
  size: number,
  priority: Results = {},
  results: Results = {},
) {
  if (![10, 20, 30].includes(size)) {
    throw Error('지원하지 않는 모의고사 문항 수입니다.');
  }

  size = Math.min(size, pool.length);

  const missed = (q: Question) => priority[q.id] === false;

  const wrong = pool.filter(missed);
  const choices = wrong.length >= size ? wrong : pool;

  const required = (qs: Question[]) =>
    wrong.length >= size ? 0 : qs.filter(missed).length;

  const groups = shuffle([0, 1, 2, 3, 4]).map((type) => {
    const all = choices.filter((q) => q.type === type);
    const early = all.filter((q) => Number(q.chapter.slice(1)) <= 6);
    const late = all.filter((q) => Number(q.chapter.slice(1)) > 6);
    return { type, all, early, late };
  });
  const totals = allocate(
    size,
    groups.map(({ all }) => ({
      min: required(all),
      max: all.length,
      target: size / 5,
    })),
  );
  const later = allocate(
    Math.round(size * 0.7),
    groups.map(({ early, late }, i) => ({
      min: Math.max(required(late), totals[i] - early.length),
      max: Math.min(late.length, totals[i] - required(early)),
      target: totals[i] * 0.7,
    })),
  );
  const counts = new Map<string, number>();
  const selected: Question[] = [];
  const recent = recentIds(results, pool[0]?.chapter ?? '');

  for (const period of ['early', 'late'] as const) {
    for (const [index, group] of groups.entries()) {
      const { type } = group;
      const options = shuffle(group[period]);
      const amount =
        period === 'late' ? later[index] : totals[index] - later[index];

      function weight(q: Question) {
        const sibling = type === 1 ? 4 : type === 4 ? 1 : null;
        const reveals =
          sibling !== null &&
          q.id === q.chapter + '-' + type &&
          selected.some((v) => v.id === q.chapter + '-' + sibling);
        const repeated =
          q.concept && selected.some((v) => v.concept === q.concept);
        return (
          (counts.get(q.chapter) ?? 0) +
          (reveals ? size : 0) -
          (missed(q) ? 3 * size : 0) +
          (repeated ? 0.26 : 0) -
          (q.dynamic ? 0.12 : 0) +
          (recent.has(q.id) ? 0.18 : 0) +
          (results[q.id] === true ? 0.08 : 0)
        );
      }
      for (let i = 0; i < amount; i++) {
        options.sort((a, b) => weight(a) - weight(b));
        const q = options.shift()!;
        selected.push(q);
        counts.set(q.chapter, (counts.get(q.chapter) ?? 0) + 1);
      }
    }
  }
  // Resolve remaining hint pairs without changing the chapter, period or type totals.
  for (const [index, q] of selected.entries()) {
    if (
      !q.concept ||
      missed(q) ||
      !selected.some((v) => v !== q && v.concept === q.concept)
    ) {
      continue;
    }

    const alternatives = shuffle(
      choices.filter(
        (v) =>
          v.chapter === q.chapter &&
          v.type === q.type &&
          band(v) === band(q) &&
          !selected.includes(v) &&
          !selected.some(
            (other) =>
              (v.concept && other.concept === v.concept) ||
              (v.id === v.chapter + '-1' && other.id === v.chapter + '-4') ||
              (v.id === v.chapter + '-4' && other.id === v.chapter + '-1'),
          ),
      ),
    );

    if (alternatives.length) {
      selected[index] = alternatives[0];
    }
  }

  return shuffle(selected).map((q) => q.id);
}

export function slot(path: string, mode: Mode) {
  return mode === 'random' ? path : path + '/' + mode;
}

export function complete(exam: Exam) {
  return (
    !!exam.end &&
    exam.ids.length > 0 &&
    exam.ids.every((id) => typeof exam.marks[id] === 'boolean')
  );
}

export function score(exam: Exam) {
  return Math.round(
    (100 * exam.ids.filter((id) => exam.marks[id]).length) / exam.ids.length,
  );
}

export function mistakes(
  pool: Question[],
  history: Exam[],
  results: Record<string, boolean>,
  source: string,
) {
  const attempts =
    source === 'all'
      ? history
      : history.slice(Number(source) - 1, Number(source));
  const missed = new Set(
    source === 'current'
      ? Object.keys(results).filter((id) => results[id] === false)
      : attempts.flatMap((ex) => ex.ids.filter((id) => ex.marks[id] === false)),
  );
  const bank = new Map(pool.map((q) => [q.id, q]));
  const fixed = pool.filter((q) => missed.has(q.id)).map((q) => q.id);
  return [
    ...fixed,
    ...[...missed].filter((id) => id.includes('~') && lookup(bank, id)),
  ];
}

export function originalOrders(
  ids: string[],
  history: Exam[],
  source: string,
  saved: Record<string, number> = {},
) {
  const result: Record<string, number> = {};
  const rounds =
    source === 'all' || source === 'current'
      ? history.slice().reverse()
      : [history[Number(source) - 1]];

  for (const id of ids) {
    if (id.includes('~')) {
      continue;
    }

    const attempt = rounds.find((ex) => ex?.marks[id] === false);
    const seed =
      source === 'current' && saved[id] !== undefined
        ? saved[id]
        : (attempt?.orders?.[id] ?? attempt?.optionSeed);

    if (seed !== undefined) {
      result[id] = seed;
    }
  }

  return result;
}

export function examQuestions(pool: Question[], exam: Exam) {
  return resolved(pool, exam.ids).map((q) => {
    const seed = exam.orders?.[q.id] ?? exam.optionSeed;
    return seed === undefined || q.dynamic ? q : vary(q, seed);
  });
}

export function createExam(
  mode: Exclude<Mode, 'custom'>,
  pool: Question[],
  size: number,
  wrongIds: string[],
  source: string,
  rule: Rule = 'standard',
  results: Results = {},
  retry: {
    variant?: boolean;
    history?: Exam[];
    orders?: Record<string, number>;
  } = {},
): Exam {
  const variant = mode === 'wrong' && retry.variant;
  const raw = results;

  if (mode !== 'wrong') {
    results = byTemplate(raw);
  }

  const allowed = candidates(pool, rule, results);
  const ids =
    mode === 'random'
      ? draw(allowed, size, rule === 'priority' ? results : {}, results)
      : mode === 'full'
        ? allowed.map((q) => q.id)
        : shuffle(wrongIds);

  if (ids.length === 0) {
    throw Error('출제할 문항이 없습니다.');
  }

  const ordered = priorityOrder(ids, rule, results);
  return {
    mode,
    ...(variant ? { variant: true as const } : {}),
    source: mode === 'wrong' ? source : undefined,
    rule,
    ids:
      mode === 'wrong'
        ? variant
          ? newVariants(pool, ordered, raw)
          : ordered
        : issueIds(pool, ordered, raw),
    answers: {},
    flags: [],
    position: 0,
    start: Date.now(),
    ...(mode === 'wrong'
      ? variant
        ? {}
        : {
            orders: originalOrders(
              ids,
              retry.history ?? [],
              source,
              retry.orders,
            ),
          }
      : { optionSeed: Math.floor(Math.random() * 4294967296) }),
    marks: {},
  };
}

export function breakdown<K extends 'chapter' | 'type'>(
  pool: Question[],
  exams: Exam[],
  group: K,
) {
  const counts = new Map<Question[K], { right: number; total: number }>();
  const questions = new Map(pool.map((q) => [q.id, q]));

  for (const exam of exams) {
    for (const id of exam.ids) {
      const q = questions.get(baseId(id));

      if (!q) {
        continue;
      }

      const key = q[group];
      const item = counts.get(key) ?? { right: 0, total: 0 };
      item.right += Number(exam.marks[id] === true);
      item.total++;
      counts.set(key, item);
    }
  }

  return Array.from(counts, ([key, { right, total }]) => ({
    key,
    right,
    total,
    rate: right / total,
  })).sort((a, b) => a.rate - b.rate || b.total - a.total);
}

export function migrate<T extends Records>(book: T): T {
  const exams = { ...book.exams },
    history = { ...book.history };

  for (const [path, old] of Object.entries(exams)) {
    if (!old || old.mode) {
      continue;
    }

    const exam: Exam = { ...old, mode: 'random' };

    if (complete(exam)) {
      history[path] = [...(history[path] ?? []), exam];
      delete exams[path];
    } else {
      exams[path] = exam;
    }
  }

  return { ...book, exams, history };
}

export function recordExam<T extends Records>(
  book: T,
  path: string,
  mode: Mode,
  exam?: Exam,
): T {
  const key = slot(path, mode);
  const previous = book.history?.[path] ?? [];

  if (
    exam &&
    previous.some((ex) => ex.start === exam.start && ex.mode === mode)
  ) {
    return book;
  }
  if (!exam || !complete(exam)) {
    return { ...book, exams: { ...book.exams, [key]: exam } };
  }

  const orders = { ...book.orders };

  for (const id of exam.ids) {
    const seed = exam.orders?.[id] ?? exam.optionSeed;

    if (id.includes('~') || exam.marks[id] || seed === undefined) {
      delete orders[id];
    } else {
      orders[id] = seed;
    }
  }

  return {
    ...book,
    ...(Object.keys(orders).length || book.orders ? { orders } : {}),
    exams: { ...book.exams, [key]: undefined },
    history: { ...book.history, [path]: [...previous, exam] },
    results: withGrades(book.results, exam.marks),
  };
}

export function recommendations(pool: Question[], exams: Exam[]): Scope {
  function weakest<K extends 'chapter' | 'type'>(key: K, limit: number) {
    return breakdown(pool, exams, key)
      .filter((r) => r.right < r.total)
      .slice(0, limit)
      .map((r) => r.key);
  }

  return { chapters: weakest('chapter', 3), types: weakest('type', 2) };
}

export function eligible(pool: Question[], scope: Scope) {
  return pool.filter(
    (q) =>
      (!scope.live || q.dynamic) &&
      scope.chapters.includes(q.chapter) &&
      scope.types.includes(q.type),
  );
}

export function customExam(
  pool: Question[],
  scope: Scope,
  size: number,
  source?: string,
  rule: Rule = 'standard',
  results: Results = {},
): Exam {
  const raw = results;
  results = byTemplate(raw);
  const remaining = shuffle(candidates(eligible(pool, scope), rule, results));

  if (!Number.isInteger(size) || size < 1 || size > remaining.length) {
    throw Error('출제할 수 있는 문항 수를 확인하세요.');
  }

  const ids: string[] = [];
  const chapters = new Map<string, number>(),
    types = new Map<number, number>();
  const recent = recentIds(results, pool[0]?.chapter ?? '');
  const chosenConcepts = new Set<string>();

  // Cover the chosen chapters and types before drawing more from the same group.
  function weight(q: Question) {
    const ch = chapters.get(q.chapter) ?? 0,
      ty = types.get(q.type) ?? 0;
    const counterpart = q.type === 1 ? 4 : q.type === 4 ? 1 : null;
    const hint =
      counterpart !== null &&
      (q.concept
        ? ids.includes(q.concept + '-' + counterpart)
        : q.id === q.chapter + '-' + q.type &&
          ids.includes(q.chapter + '-' + counterpart));
    return (
      (rule === 'priority' && results[q.id] === false ? -10 * size : 0) +
      (hint ? 4 * size : 0) -
      (q.dynamic ? 0.12 : 0) +
      (recent.has(q.id) ? 0.2 : 0) +
      (results[q.id] === true ? 0.08 : 0) +
      ((q.concept || q.series) && chosenConcepts.has((q.concept || q.series)!)
        ? 0.25
        : 0) +
      (ch ? size : 0) +
      (ty ? size : 0) +
      ch +
      ty
    );
  }
  while (ids.length < size) {
    const q = remaining.reduce((best, c) =>
      weight(c) < weight(best) ? c : best,
    );
    remaining.splice(remaining.indexOf(q), 1);
    chapters.set(q.chapter, (chapters.get(q.chapter) ?? 0) + 1);
    types.set(q.type, (types.get(q.type) ?? 0) + 1);
    ids.push(q.id);

    if (q.concept || q.series) {
      chosenConcepts.add((q.concept || q.series)!);
    }
  }

  return {
    mode: 'custom',
    scope,
    source,
    rule,
    ids: issueIds(pool, priorityOrder(shuffle(ids), rule, results), raw),
    answers: {},
    flags: [],
    position: 0,
    start: Date.now(),
    optionSeed: Math.floor(Math.random() * 4294967296),
    marks: {},
  };
}

export function editPreset<T extends Records>(
  book: T,
  path: string,
  name: string,
  next?: Preset,
): T {
  const others = (book.presets?.[path] ?? []).filter(
    (item) => item.name !== name,
  );
  const presets = next ? [next, ...others] : others;
  return { ...book, presets: { ...book.presets, [path]: presets } };
}
