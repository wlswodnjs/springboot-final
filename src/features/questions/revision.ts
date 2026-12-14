import type { Question } from './guide';

type Results = Record<string, boolean>;

const combinations = [
  'ㄱ',
  'ㄴ',
  'ㄷ',
  'ㄱ, ㄴ',
  'ㄱ, ㄷ',
  'ㄴ, ㄷ',
  'ㄱ, ㄴ, ㄷ',
];

export function parseCases(input: string, offsetId = 0) {
  return Object.fromEntries(
    input
      .trim()
      .split(/\n\n+/)
      .map((part) => {
        const [head, ...rows] = part
          .split('\n')
          .map((line) => line.split('|').map((v) => v.replaceAll('\\n', '\n')));
        const [chapter, a, b, c, extraTrue, extraFalse] = head;

        if (
          head.length !== 6 ||
          rows.length !== 2 ||
          rows.some((r) => r.length !== 12)
        ) {
          throw Error('사례 형식 ' + chapter);
        }

        const cases = rows.map((row, index) => {
          const [
            name,
            prompt,
            fact,
            trap,
            short,
            lang,
            raw,
            fill,
            essay,
            ...steps
          ] = row;
          const [recall, answer, reason] = short.split('~');
          const id = chapter + '-case-' + (index + offsetId);
          const blank = raw.match(/«([^»]+)»/)![1];
          const code = raw.replace(/[«»]/g, '').replaceAll('_____', blank);
          const other = rows[1 - index];
          const offset =
            Number(chapter.slice(1)) + (chapter[0] === 'j' ? 3 : 0);
          const mask = 1 + ((offset * 2 + index) % 7);
          const pairs = [
            [fact, trap],
            [other[2], other[3]],
            [extraTrue, extraFalse],
          ];
          const statements = pairs.map(([yes, no], i) =>
            mask & (1 << i) ? yes : no,
          );
          const solution = ['ㄱ', 'ㄴ', 'ㄷ']
            .filter((_, i) => mask & (1 << i))
            .join(', ');
          const choices = combinations.filter((v) => v !== solution);
          const questions: Question[] = [
            {
              prompt,
              options: [name, other[0], a, b, c],
              solution: name,
              why: fact + ' ' + other[2],
            },
            {
              prompt: fill,
              code: raw.replace(/«[^»]+»/, '_____'),
              lang,
              solution: blank,
              why: steps.join(' '),
            },
            {
              prompt: '다음 설명 중 옳은 것을 모두 고르시오.',
              statements,
              options: [
                solution,
                ...[
                  ...choices.slice(offset % 6),
                  ...choices.slice(0, offset % 6),
                ].slice(0, 4),
              ],
              solution,
              why: pairs.map(([yes], i) => 'ㄱㄴㄷ'[i] + ' ' + yes).join(' '),
            },
            { prompt: recall, solution: answer, why: reason },
            { prompt: essay, code, lang, solution: steps.join('\n'), why: '' },
          ].map((q, type) => ({
            ...q,
            chapter,
            id: id + '-' + type,
            type,
            concept: id,
          }));
          return { id, name, fact, trap, code, lang, essay, steps, questions };
        });
        return [chapter, cases] as const;
      }),
  );
}

export function mastery(questions: Question[], results: Results) {
  const correct = questions.filter((q) => results[q.id] === true);
  const missed = questions.some((q) => results[q.id] === false);
  const passed =
    new Set(correct.map((q) => q.type)).size >= 2 &&
    correct.some((q) => q.type === 1 || q.type === 4) &&
    !missed;
  return {
    correct: new Set(correct.map((q) => q.type)).size,
    passed,
    label: passed
      ? '숙달'
      : missed
        ? '복습 필요'
        : correct.length
          ? '연습 중'
          : '시작 전',
  };
}

export const bands = ['핵심 개념', '코드 응용', '세부 확인'];
// Retain the original labels on archived questions in reviews.
const detailIds = new Set([
  's1-3',
  's2-3',
  's3-3',
  's4-3',
  's6-3',
  's7-0',
  's7-3',
  's7-extra-0-3',
  's7-extra-1-0',
  's7-extra-1-3',
  's8-extra-0-3',
  's8-extra-1-3',
  's9-0',
  's9-3',
  's9-extra-0-1',
  's9-extra-0-3',
  's9-extra-1-3',
  's10-1',
  's10-3',
  's10-extra-0-3',
  's10-extra-1-3',
  's11-extra-0-3',
  's11-extra-1-1',
  's11-extra-1-3',
  's12-extra-0-3',
  's12-extra-1-3',
  'j1-3',
  'j2-0',
  'j2-3',
  'j4-3',
  'j5-3',
  'j6-0',
  'j6-3',
  'j7-3',
  'j7-extra-0-3',
  'j7-extra-1-3',
  'j8-3',
  'j8-extra-0-3',
  'j9-3',
  'j9-extra-0-3',
  'j10-extra-0-3',
  'j10-extra-1-3',
  'j11-0',
  'j11-3',
  'j11-extra-0-3',
]);

export function band(q: Question) {
  if (detailIds.has(q.id)) {
    return 2;
  }
  if (q.type === 4 || (q.type === 1 && (!q.concept || q.dynamic))) {
    return 1;
  }

  return 0;
}

// New questions have permanent IDs. Reorder only presentation, never the answer values.
export function vary(q: Question, seed: number): Question {
  if (!q.options) {
    return q;
  }

  let state = seed >>> 0;

  for (const char of q.id) {
    state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0;
  }

  const options = q.options.slice();

  for (let i = options.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  return { ...q, options, shuffleSeed: seed >>> 0 };
}

// Last graded IDs move to the tail, including corrections of older mistakes.
export function withGrades(results: Results, updates: Results) {
  const next = { ...results };

  for (const [id, ok] of Object.entries(updates)) {
    delete next[id];
    next[id] = ok;
  }

  return next;
}

export function recentIds(results: Results, chapter: string) {
  return new Set(
    Object.keys(results)
      .filter((id) => id[0] === chapter[0])
      .slice(-10),
  );
}

export function practiceQueue(
  pool: Question[],
  results: Results,
  previous?: Question,
  orders?: Record<string, number>,
) {
  const seed = Date.now();
  const recent = recentIds(results, pool[0]?.chapter ?? '');
  const mixed = pool
    .map((q) => ({
      q,
      rank:
        Math.random() -
        (q.dynamic ? 0.45 : 0) +
        (recent.has(q.id) ? 10 : 0) +
        (results[q.id] === true ? 2 : 0) +
        (band(q) === 2 ? 0.8 : 0),
    }))
    .sort((a, b) => a.rank - b.rank);
  const queue: Question[] = [];

  while (mixed.length) {
    const last = queue.at(-1) ?? previous;
    const i = mixed.findIndex(
      ({ q }) =>
        q.id !== last?.id &&
        (!q.concept || q.concept !== last?.concept) &&
        (!q.series || q.series !== last?.series),
    );
    // A focused concept can contain both a fixed and a generated item of the same type.
    const differentType =
      i < 0 ? mixed.findIndex(({ q }) => q.type !== last?.type) : i;
    const other =
      differentType < 0
        ? mixed.findIndex(({ q }) => q.id !== last?.id)
        : differentType;
    const [{ q }] = mixed.splice(Math.max(0, other), 1);
    const order = orders ? orders[q.id] : seed;
    queue.push(q.dynamic || order === undefined ? q : vary(q, order));
  }

  return queue;
}
