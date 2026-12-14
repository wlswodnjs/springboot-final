import {
  coreSeed,
  isCore,
  renderCore,
  issueCore,
  instanceSeed,
  instanceId,
} from './core/index.ts';
import { parseVariant, replayVariant } from '../generation/variants.ts';
import { renderReview, supportsReview } from './review-v1.ts';
import { examinable } from './syllabus.ts';
import type { Question } from './guide';
import { renderV1 } from './dynamic-v1.ts';

type Grades = Record<string, boolean>;

export function templates(concept: string, name: string): Question[] {
  const chapter = concept.split('-')[0];
  return [0, 1, 2, 3, 4].map((type) => ({
    chapter,
    type,
    concept,
    dynamic: true,
    id: concept.replace('-case-', '-v1-') + '-' + type,
    prompt: name,
    solution: '',
    why: '',
  }));
}

export function traceSlot(chapter: string): Question {
  return {
    chapter,
    series: chapter + '-trace',
    dynamic: true,
    type: 1,
    id: chapter + '-v1-trace',
    prompt: '실행 결과 예측',
    solution: '',
    why: '',
  };
}

export function baseId(id: string) {
  return id.split('~', 1)[0];
}

// The catalog contains one slot per concept and format. Only instances are saved.
export function lookup(bank: Map<string, Question>, id: string) {
  const q = bank.get(baseId(id));

  if (!q) {
    return;
  }
  if (id.includes('~e2:')) {
    const seed = instanceSeed(id);
    return isCore(q) &&
      q.type === 4 &&
      Number.isInteger(seed) &&
      seed >= 0 &&
      seed <= 0xffffffff &&
      id === instanceId(q, seed)
      ? q
      : undefined;
  }
  if (id.includes('~h1:')) {
    return !isCore(q) && parseVariant(q, id) ? q : undefined;
  }
  if (!q.dynamic) {
    if (id === q.id) {
      return q;
    }

    const seed = Number(id.slice(q.id.length + 4));

    if (
      Number.isInteger(seed) &&
      seed >= 0 &&
      seed <= 0xffffffff &&
      id === q.id + '~r1:' + seed &&
      examinable(q) &&
      supportsReview(q)
    ) {
      return q;
    }

    return;
  }

  const seed = Number(id.slice(q.id.length + 1));

  if (
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    id !== q.id + '~' + seed
  ) {
    return;
  }

  return q;
}

export function replay(bank: Map<string, Question>, id: string) {
  const q = lookup(bank, id);

  if (!q) {
    throw Error('저장된 문제 번호를 확인할 수 없습니다.');
  }
  if (id.includes('~h1:')) {
    return replayVariant(q, id);
  }
  if (id.includes('~r1:')) {
    return renderReview(q, Number(id.split(':')[1]));
  }
  if (isCore(q)) {
    return id.includes('~e2:')
      ? issueCore(q, instanceSeed(id))
      : renderCore(q, instanceSeed(id));
  }

  return q.dynamic ? renderV1(q, Number(id.split('~')[1])) : q;
}

export function resolved(pool: Question[], ids: string[]) {
  const bank = new Map(pool.map((q) => [q.id, q]));
  return ids.map((id) => replay(bank, id));
}

// Any unresolved instance keeps its template in review. Most recent use sets order.
export function byTemplate(results: Grades) {
  const summary: Grades = {};

  for (const [id, right] of Object.entries(results)) {
    const key = baseId(id);
    const ok = right && summary[key] !== false;
    delete summary[key];
    summary[key] = ok;
  }

  return summary;
}

export function gradedIds(pool: Question[], results: Grades) {
  const bank = new Map(pool.map((q) => [q.id, q]));
  return Object.keys(results).filter((id) => lookup(bank, id));
}

// Keep a bounded set of recently shown snippets per slot. A binary question
// must not always alternate its answer, even when the input changes.
const shown = new Map<string, string[]>();

function recentDraws(results: Grades) {
  const recent = new Map<string, string>();

  for (const id of Object.keys(results)) {
    if (id.includes('~')) {
      recent.set(baseId(id), id);
    }
  }

  return recent;
}

export function generate(
  pool: Question[],
  results: Grades,
  previous?: Question,
) {
  const recent = recentDraws(results);
  return pool.map((q) =>
    q.dynamic ? drawInstance(q, results, recent, previous) : q,
  );
}

function drawInstance(
  q: Question,
  results: Grades,
  recent: Map<string, string>,
  previous?: Question,
) {
  const seen = shown.get(q.id) ?? [];
  const persisted = recent.get(q.id);
  const last = persisted ? replay(new Map([[q.id, q]]), persisted) : undefined;
  const prior =
    previous &&
    (baseId(previous.id) === q.id || (q.series && previous.series === q.series))
      ? previous
      : last;
  const seeds = crypto.getRandomValues(new Uint32Array(64));

  if (isCore(q)) {
    const seed = coreSeed(
      q,
      seeds[0],
      (id) => id in results,
      prior?.id ?? seen[0],
    );
    const next = issueCore(q, seed);
    shown.set(q.id, [next.id]);
    return next;
  }

  let selected: Question | undefined;

  for (const seed of seeds) {
    const next = renderV1(q, seed);

    if (
      next.id in results ||
      next.id === prior?.id ||
      prior?.code === next.code ||
      last?.code === next.code
    ) {
      continue;
    }
    if (seen.includes(next.code!)) {
      selected ??= next;
      continue;
    }

    selected = next;

    if (!prior || next.solution !== prior.solution || seeds[0] % 3 === 0) {
      break;
    }
  }
  if (!selected) {
    // Deterministic fallback for repeated entropy values.
    let seed = seeds[0];

    do {
      selected = renderV1(q, (seed = (seed + 2654435761) >>> 0));
    } while (
      selected.id in results ||
      selected.code === prior?.code ||
      selected.code === last?.code
    );
  }

  shown.set(q.id, [selected.code!, ...seen.slice(0, 5)]);
  return selected;
}

export function issueIds(pool: Question[], ids: string[], results: Grades) {
  const bank = new Map(pool.map((q) => [q.id, q]));
  return generate(
    ids.map((id) => bank.get(id)!),
    results,
  ).map((q) => q.id);
}

// Each source instance produces one new instance. Passing a different
// variant never clears a mistake recorded against the original ID.
function content(q: Question) {
  return JSON.stringify([q.prompt, q.code, q.statements, q.options, q.clues]);
}

export function newVariants(
  pool: Question[],
  sources: string[],
  grades: Grades,
) {
  const bank = new Map(pool.map((q) => [q.id, q]));
  const taken = {
    ...grades,
    ...Object.fromEntries(sources.map((id) => [id, false])),
  };
  const recent = recentDraws(grades);
  const used = new Set<string>();
  return sources.map((id) => {
    const src = replay(bank, id);
    const base = bank.get(baseId(id))!;
    const slot = base.dynamic
      ? base
      : pool.find(
          (q) =>
            q.dynamic &&
            (base.series
              ? q.series === base.series
              : base.concept &&
                q.concept === base.concept &&
                q.type === base.type),
        );
    let fresh: Question;

    if (slot) {
      fresh = drawInstance(slot, taken, recent, src);
    } else {
      if (!supportsReview(base)) {
        throw Error('이 개념의 변형 문항이 없습니다.');
      }

      const latest = recent.get(base.id);
      const avoid = new Set([content(src)]);

      if (latest) {
        avoid.add(content(replay(bank, latest)));
      }

      let seed = crypto.getRandomValues(new Uint32Array(1))[0];

      for (let i = 0; ; i++) {
        fresh = renderReview(base, seed);
        const signature = content(fresh);

        if (
          !(fresh.id in taken) &&
          signature !== content(src) &&
          (i > 60 || (!avoid.has(signature) && !used.has(signature)))
        ) {
          used.add(signature);
          break;
        }

        seed = (seed + 2654435761) >>> 0;
      }
    }

    recent.set(baseId(fresh.id), fresh.id);
    taken[fresh.id] = false;
    return fresh.id;
  });
}
