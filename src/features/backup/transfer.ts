import { mergeReading } from './reading.ts';
import { lookup, replay } from '../questions/dynamic.ts';
import {
  modes,
  rules,
  slot,
  type Exam,
  type Mode,
  type Preset,
} from '../exams/exam.ts';
import { types, type Question } from '../questions/guide.ts';
import type { RecordBook } from '../records/useStudy';

export type Catalog = {
  path: string;
  questions: Question[];
  chapters?: { id: string; label?: string; studyTopics: { name: string }[] }[];
}[];
export type Choice = 'local' | 'file' | 'both';
export type Decisions = Record<string, Choice>;
export type Conflict = {
  id: string;
  path: string;
  title: string;
  local: string;
  file: string;
  choice: Choice;
  allowBoth: boolean;
};
export type Decide = (
  id: string,
  path: string,
  title: string,
  local: string,
  file: string,
  fallback?: Choice,
) => Choice;
type Attempt = { exam: Exam; book: RecordBook };

export const fields = {
  done: '읽기 완료',
  reading: '전체 흐름 학습',
  marks: '북마크',
  results: '오답 노트',
  history: '완료한 시험',
  exams: '진행 중 시험',
  presets: '맞춤 설정',
};

export const categories = Object.keys(fields) as (keyof typeof fields)[];
const kinds = Object.keys(modes) as Mode[];

export function allKeys(catalog: Catalog) {
  return [
    ...catalog.flatMap((c) => categories.map((field) => c.path + '/' + field)),
    'dark',
  ];
}

function roundKey(exam: Exam) {
  return exam.mode + ':' + exam.start;
}

function conditions({ scope, size, rule }: Preset) {
  return JSON.stringify([
    [...scope.chapters].sort(),
    [...scope.types].sort(),
    size,
    rule,
    !!scope.live,
  ]);
}

function describePreset(p: Preset) {
  return (
    '“' +
    p.name +
    '” · ' +
    p.size +
    '문항 · ' +
    rules[p.rule] +
    (p.scope.live ? ' · 동적 문제만' : '') +
    ' · ' +
    p.scope.chapters.map((id) => id.slice(1)).join(', ') +
    '장 · ' +
    p.scope.types.map((t) => types[t]).join(', ')
  );
}

function mergePresets(
  path: string,
  local: Preset[],
  file: Preset[],
  decide: Decide,
) {
  const saved = new Map<string, Preset>();
  const names = new Map<string, string>();
  let renamed = 0,
    skipped = 0;

  const add = (p: Preset) => {
    saved.set(conditions(p), p);
    names.set(p.name, conditions(p));
  };
  for (const p of local) {
    if (saved.has(conditions(p))) {
      skipped++;
    } else {
      add(p);
    }
  }

  const seen = new Set<string>();

  for (const p of file) {
    const key = conditions(p);

    if (seen.has(key)) {
      skipped++;
      continue;
    }

    seen.add(key);
    const same = saved.get(key);

    if (same) {
      skipped++;

      if (
        same.name !== p.name &&
        !names.has(p.name) &&
        decide(
          'alias:' + path + key,
          path,
          '같은 맞춤 설정의 이름',
          describePreset(same),
          describePreset(p),
        ) === 'file'
      ) {
        names.delete(same.name);
        add(p);
      }

      continue;
    }

    const previous = names.get(p.name);

    if (!previous) {
      add(p);
      continue;
    }

    const choice = decide(
      'preset:' + path + key,
      path,
      '맞춤 설정 · ' + p.name,
      describePreset(saved.get(previous)!),
      describePreset(p),
      'both',
    );

    if (choice === 'local') {
      continue;
    }
    if (choice === 'file') {
      saved.delete(previous);
      add(p);
      continue;
    }

    let name = p.name;

    for (let i = 2; names.has(name); i++) {
      const suffix = ' (' + i + ')';
      name = p.name.slice(0, 50 - suffix.length) + suffix;
    }

    renamed++;
    add({ ...p, name });
  }

  return { saved: [...saved.values()], renamed, skipped };
}

function describeExam(ex: Exam, other: Exam) {
  const graded = Object.values(ex.marks);
  const status =
    graded.length === ex.ids.length
      ? '완료 · ' +
        graded.filter(Boolean).length +
        '/' +
        ex.ids.length +
        ' 정답'
      : (ex.end ? '채점 중' : '진행 중') +
        ' · ' +
        (ex.position + 1) +
        '/' +
        ex.ids.length +
        '번 · ' +
        Object.values(ex.answers).filter((a) => a.trim()).length +
        '개 작성';
  const differing = ex.ids.filter(
    (id, i) =>
      id !== other.ids[i] ||
      ex.answers[id] !== other.answers[id] ||
      ex.marks[id] !== other.marks[id] ||
      ex.flags.includes(id) !== other.flags.includes(id),
  );
  const sample = differing.slice(0, 3).map((id) => {
    const answer = ex.answers[id] || '미작성';
    return (
      ex.ids.indexOf(id) +
      1 +
      '번 ' +
      (answer.length > 60 ? answer.slice(0, 60) + '…' : answer) +
      (ex.marks[id] === undefined ? '' : ex.marks[id] ? ' (정답)' : ' (오답)') +
      (ex.flags.includes(id) ? ' ★' : '')
    );
  });
  return [
    new Date(ex.start).toLocaleString('ko-KR'),
    status,
    ex.mode === 'wrong' ? (ex.variant ? '새 동적 문제' : '원래 문제') : '',
    ex.end && ex.end !== other.end
      ? '제출 ' + new Date(ex.end).toLocaleString('ko-KR')
      : '',
    ex.rule && ex.rule !== other.rule ? rules[ex.rule] : '',
    ex.scope && canonical(ex.scope) !== canonical(other.scope)
      ? ex.scope.chapters.map((c) => c.slice(1)).join(', ') +
        '장 · ' +
        ex.scope.types.map((t) => types[t]).join(', ') +
        (ex.scope.live ? ' · 동적 문제만' : '')
      : '',
    ex.source && /^\d+$/.test(ex.source) && ex.source !== other.source
      ? ex.source + '회 기준'
      : '',
    ...sample,
    differing.length > 3 ? '외 ' + (differing.length - 3) + '문항' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((key) => [key, v[key]]),
        )
      : v,
  );
}

export function mergeBooks(
  current: RecordBook,
  file: RecordBook,
  catalog: Catalog,
  selected = allKeys(catalog),
  decisions: Decisions = {},
  replace = false,
) {
  const conflicts: Conflict[] = [];
  const protectedAttempts: string[] = [];

  const decide: Decide = (id, path, title, local, file, fallback = 'local') => {
    const allowBoth = fallback === 'both';
    const choice =
      decisions[id] === 'both' && !allowBoth
        ? fallback
        : (decisions[id] ?? fallback);
    conflicts.push({ id, path, title, local, file, choice, allowBoth });
    return choice;
  };

  const stats = {
    duplicateRounds: 0,
    duplicatePresets: 0,
    renamed: 0,
    activeConflicts: 0,
  };
  const history = { ...current.history };
  const exams = { ...current.exams };
  const presets = { ...current.presets };
  const reading = { ...current.reading };
  const results = { ...current.results };
  const orders = { ...current.orders };
  const incoming = new Set<string>();
  let dark = current.dark;

  if (selected.includes('dark') && dark !== file.dark) {
    const label = (v: boolean) => (v ? '다크 모드' : '라이트 모드');
    if (
      replace ||
      decide('dark', '', '화면 모드', label(dark), label(file.dark)) === 'file'
    ) {
      dark = file.dark;
    }
  }

  const chapters = { done: new Set<string>(), marks: new Set<string>() };

  function union(key: 'done' | 'marks') {
    const before = current[key].filter(
      (id) => !replace || !chapters[key].has(id),
    );
    return [
      ...new Set([
        ...before,
        ...file[key].filter((id) => chapters[key].has(id)),
      ]),
    ];
  }
  for (const { path, questions, chapters: units } of catalog) {
    const has = (field: keyof typeof fields) =>
      selected.includes(path + '/' + field);
    if (has('reading')) {
      const a = reading[path],
        b = file.reading?.[path];

      if (b) {
        reading[path] =
          !a || replace ? b : mergeReading(path, a, b, decide, units);
      } else if (replace) {
        delete reading[path];
      }
    }

    const bank = new Map(questions.map((q) => [q.id, q]));

    for (const { chapter } of questions) {
      if (has('done')) {
        chapters.done.add(chapter);
      }
      if (has('marks')) {
        chapters.marks.add(chapter);
      }
    }

    const resultIds = has('results')
      ? new Set([...Object.keys(current.results), ...Object.keys(file.results)])
      : [];

    for (const id of resultIds) {
      const template = lookup(bank, id);

      if (!template) {
        continue;
      }

      const q = id === template.id ? template : { ...template, id };
      const a = current.results[q.id],
        b = file.results[q.id];

      if (b === undefined) {
        if (replace) {
          delete results[q.id];
          delete orders[q.id];
        }

        continue;
      }
      if (
        replace ||
        a === undefined ||
        a === b ||
        decide(
          'result:' + q.id,
          path,
          q.chapter.slice(1) +
            '장 · ' +
            types[q.type] +
            ' · ' +
            (q.id.includes('~')
              ? replay(bank, q.id).prompt +
                ' · ' +
                (replay(bank, q.id).code ?? q.id)
              : q.prompt) +
            (q.statements ? ' ' + q.statements[0] : ''),
          a ? '정답' : '오답',
          b ? '정답' : '오답',
        ) === 'file'
      ) {
        if (replace || a !== b || orders[q.id] === undefined) {
          const seed = file.orders?.[q.id];

          if (seed !== undefined && !b) {
            orders[q.id] = seed;
          } else {
            delete orders[q.id];
          }
        }

        results[q.id] = b;

        if (replace || a !== b) {
          incoming.add(q.id);
        }
      }
    }
    if (has('presets')) {
      const incoming = file.presets?.[path] ?? [];

      if (replace) {
        presets[path] = incoming;
      } else {
        const merged = mergePresets(
          path,
          current.presets?.[path] ?? [],
          incoming,
          decide,
        );
        presets[path] = merged.saved;
        stats.duplicatePresets += merged.skipped;
        stats.renamed += merged.renamed;
      }
    }

    const withHistory = has('history'),
      withActive = has('exams');

    if (!withHistory && !withActive) {
      continue;
    }
    // A completed round can move as older records arrive. Compare the source
    // attempt's identity instead of the display number in each book.
    function sameAttempt(a: Attempt, b: Attempt) {
      function identity({ exam, book }: Attempt) {
        const origin = book.history?.[path]?.[Number(exam.source) - 1];
        return canonical({
          ...exam,
          source: origin ? roundKey(origin) : exam.source,
          flags: [...exam.flags].sort(),
        });
      }

      return identity(a) === identity(b);
    }

    const rounds = new Map<string, Attempt>();

    const sources = (included: boolean) =>
      !included ? [current] : replace ? [file] : [current, file];

    const chooseExam = (
      id: string,
      a: Exam,
      b: Exam,
      fallback: Choice = 'local',
    ) =>
      decide(
        id,
        path,
        modes[a.mode] +
          ' · ' +
          (id.startsWith('active')
            ? '진행 중인 시험'
            : id.startsWith('state')
              ? '완료 여부'
              : '회차별 기록'),
        describeExam(a, b),
        describeExam(b, a),
        fallback,
      );
    for (const book of sources(withHistory)) {
      for (const exam of book.history?.[path] ?? []) {
        const key = roundKey(exam);
        const previous = rounds.get(key);

        if (previous) {
          stats.duplicateRounds++;

          if (
            sameAttempt(previous, { exam, book }) ||
            chooseExam('round:' + path + key, previous.exam, exam) === 'local'
          ) {
            continue;
          }
        }

        rounds.set(key, { exam, book });
      }
    }

    const active = new Map<string, Attempt>();

    for (const mode of kinds) {
      const key = slot(path, mode);

      for (const book of sources(withActive)) {
        const exam = book.exams?.[key];

        if (!exam) {
          continue;
        }

        const identity = roundKey(exam);
        const finished = rounds.get(identity);

        if (finished) {
          // A partial restore cannot remove the other, unselected category.
          if (!withHistory || !withActive) {
            protectedAttempts.push(
              (path === '/springboot' ? 'SpringBoot' : 'JavaProject') +
                ' · ' +
                modes[mode],
            );

            if (!withHistory) {
              continue;
            }
          } else {
            const keepFinished =
              book === current
                ? chooseExam(
                    'state:' + path + identity,
                    exam,
                    finished.exam,
                    'file',
                  ) === 'file'
                : chooseExam(
                    'state:' + path + identity,
                    finished.exam,
                    exam,
                  ) === 'local';

            if (keepFinished) {
              continue;
            }
          }
        }

        const pending = active.get(key);

        if (pending) {
          if (sameAttempt(pending, { exam, book })) {
            continue;
          }

          stats.activeConflicts++;

          if (chooseExam('active:' + key, pending.exam, exam) === 'local') {
            continue;
          }
        }

        active.set(key, { exam, book });
      }
    }
    // Only the active attempt that actually wins its slot can supersede a completed copy.
    for (const { exam } of active.values()) {
      rounds.delete(roundKey(exam));
    }

    const ordered = [...rounds.values()];

    if (withHistory && !replace) {
      ordered.sort((a, b) => a.exam.end! - b.exam.end!);
    }

    const numbers = new Map(
      ordered.map(({ exam }, i) => [roundKey(exam), String(i + 1)]),
    );

    function remap({ exam, book }: Attempt) {
      if (!exam.source || !/^\d+$/.test(exam.source)) {
        return exam;
      }

      const original = book.history?.[path]?.[Number(exam.source) - 1];
      const source = original && numbers.get(roundKey(original));

      if (source) {
        return { ...exam, source };
      }

      // A retry can still resume from its saved question IDs without the source round.
      const { source: _, ...rest } = exam;
      return exam.mode === 'wrong' ? { ...rest, source: 'current' } : rest;
    }
    if (withHistory) {
      history[path] = ordered.map(remap);
    }
    for (const mode of kinds) {
      const key = slot(path, mode);
      const attempt = active.get(key);

      if (attempt) {
        exams[key] = remap(attempt);
      } else if (withActive) {
        delete exams[key];
      }
    }
  }
  // Source key order carries recency. Keep the order of unchanged local grades.
  for (const id of Object.keys(file.results)) {
    if (incoming.has(id)) {
      delete results[id];
      results[id] = file.results[id];
    }
  }

  const data: RecordBook = {
    ...(Object.keys(reading).length ? { reading } : {}),
    marks: union('marks'),
    done: union('done'),
    dark,
    ...(Object.keys(orders).length ? { orders } : {}),
    results,
    history,
    exams,
    presets,
  };
  return { data, stats, conflicts, protectedAttempts };
}
