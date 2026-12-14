import { renderV1 } from '../questions/dynamic-v1.ts';
import { renderReview, supportsReview } from '../questions/review-v1.ts';
import { vary } from '../questions/revision.ts';
import { examinable } from '../questions/syllabus.ts';
import type { Question } from '../questions/guide';

function normalize(s: string) {
  return s.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
}

export function fingerprint(q: Question) {
  // Ignore shuffled paired questions, labelled matching keys and reordered statements.
  let code = q.code;

  if (code?.startsWith('① ') && code.includes('\n② ')) {
    code = code.slice(2).split('\n② ').sort().join('\n');
  }
  if (
    q.type === 3 &&
    !q.concept &&
    code?.startsWith('1. ') &&
    code.includes('\n\n')
  ) {
    code = code
      .split('\n\n')[0]
      .split('\n')
      .map((s) => s.replace(/^\d+\. /, ''))
      .sort()
      .join('\n');
  }

  const work = [
    code,
    ...(q.clues ?? []),
    ...[...(q.statements ?? [])].sort(),
  ].filter(Boolean);
  return normalize(
    JSON.stringify([q.type, ...(work.length ? work : [q.prompt])]),
  );
}

function exercise(base: Question, seed: number) {
  if (base.concept || base.series) {
    return renderV1({ ...base, dynamic: true }, seed);
  }

  return renderReview(base, seed);
}

// For a topic with few distinct prompts, add a second independently scored
// application from that chapter. Merely reshuffling distractors isn't new work.
function paired(q: Question, seed: number): Question {
  const index =
    q.concept?.slice(-1) ?? String((q.chapter === 's1' ? 2 : 0) + (seed % 2));
  const other = renderV1(
    {
      id: q.chapter + '-v1-' + index + '-3',
      chapter: q.chapter,
      concept: q.chapter + '-case-' + index,
      type: 3,
      dynamic: true,
      prompt: '',
      solution: '',
      why: '',
    },
    (seed ^ 0x85ebca6b) >>> 0,
  );
  const prompt =
    q.prompt +
    ' 이어서 별도 사례의 결과도 ' +
    (q.options
      ? '함께 고르시오.'
      : q.type === 4
        ? '설명하시오.'
        : '첫 답 뒤에 | 기호로 구분해 쓰시오.');
  const clues = [
    ...(q.clues ?? []),
    '별도 사례 · ' + other.prompt + '\n' + other.code,
  ];
  const solution =
    q.solution +
    (q.type === 4 ? '\n별도 사례 · ' + other.why : ' | ' + other.solution);
  const why = q.type === 4 ? '' : q.why + '\n별도 사례 · ' + other.why;

  if (!q.options) {
    return { ...q, prompt, solution, why, clues };
  }

  const wrong = q.options.filter((x) => x !== q.solution);
  return vary(
    {
      ...q,
      prompt,
      solution,
      why,
      clues,
      options: [
        solution,
        q.solution + ' | ' + (+other.solution + 1),
        wrong[0] + ' | ' + other.solution,
        wrong[1] + ' | ' + (+other.solution + 2),
        wrong[2] + ' | ' + other.solution,
      ],
    },
    seed,
  );
}

export function localItem(
  base: Question,
  seed: number,
  pair = false,
): Question {
  const q = exercise(base, seed);
  const item = pair ? paired(q, seed) : q;
  return {
    ...item,
    id: base.id + '~h1:' + (pair ? 'p' : 's') + seed,
    dynamic: true,
  };
}

export function validItem(q: Question) {
  if (!q.code && !q.statements?.length && !q.clues?.length) {
    return false;
  }
  if (
    !q.prompt.trim() ||
    !q.solution.trim() ||
    !(q.type === 4 ? q.solution : q.why).trim() ||
    /undefined|NaN|#(N|KEY|MIN|M|DOUBLE|OFFSET)\b/.test(JSON.stringify(q))
  ) {
    return false;
  }
  if (q.type === 0 || q.type === 2) {
    if (
      !q.options ||
      q.options.length !== 5 ||
      new Set(q.options.map(normalize)).size !== 5 ||
      !q.options.includes(q.solution)
    ) {
      return false;
    }
    if (q.type === 2 && q.statements?.length !== 3) {
      return false;
    }
  }
  if (q.type === 1 && !q.code?.includes('_____')) {
    return false;
  }

  return q.type !== 4 || q.solution.trim().length > 15;
}

// Older h1 IDs can include a saved prompt. Validate it only during replay.
function validStem(text: unknown): text is string {
  return (
    typeof text === 'string' &&
    text.length >= 18 &&
    text.length <= 175 &&
    text.trim() === text &&
    /[가-힣]/.test(text) &&
    !/[<>\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]|https?:|정답은|정답\s*[:：]|해설\s*[:：]|API.?키|Gradle|IntelliJ|pom\.xml|Maven|프로젝트 생성|JDK 설치/i.test(
      text,
    )
  );
}

function validSavedPrompt(item: Question, text: unknown) {
  if (!validStem(text)) {
    return false;
  }
  if (normalize(text) === normalize(item.prompt)) {
    return false;
  }
  if (
    item.id.includes('~h1:p') &&
    !item.options &&
    item.type !== 4 &&
    !text.includes('|')
  ) {
    return false;
  }
  // A rewrite may change the narrative but cannot invent or omit prompt quantities.
  const numbers = (s: string) => s.match(/\d+/g)?.sort().join('/') ?? '';
  if (numbers(text) !== numbers(item.prompt)) {
    return false;
  }

  const source = [
    item.prompt,
    item.code,
    item.statements?.join(' '),
    item.clues?.join(' '),
  ]
    .join(' ')
    .toLowerCase();

  if (
    (text.match(/[A-Za-z][A-Za-z0-9_]*/g) ?? []).some(
      (t) => !source.includes(t.toLowerCase()),
    )
  ) {
    return false;
  }
  if (
    item.solution.length >= 3 &&
    !source.includes(item.solution.toLowerCase()) &&
    text.toLowerCase().includes(item.solution.toLowerCase())
  ) {
    return false;
  }

  return true;
}

export function parseVariant(base: Question, id: string) {
  if (
    !examinable(base) ||
    (!base.concept && !base.series && !supportsReview(base))
  ) {
    return;
  }

  const m = /^~h1:([ps])(0|[1-9]\d{0,9})(?::([A-Za-z0-9_-]{1,700}))?$/.exec(
    id.slice(base.id.length),
  );

  if (!m || +m[2] > 0xffffffff) {
    return;
  }

  return { seed: +m[2], paired: m[1] === 'p', encoded: m[3] };
}

export function replayVariant(base: Question, id: string) {
  const parts = parseVariant(base, id);

  if (!parts) {
    throw Error('알 수 없는 출제 버전입니다.');
  }

  const item = localItem(base, parts.seed, parts.paired);

  if (!validItem(item)) {
    throw Error('문제를 재현할 수 없습니다.');
  }
  if (!parts.encoded) {
    return item;
  }

  const bytes = atob(parts.encoded.replaceAll('-', '+').replaceAll('_', '/'));
  const text = new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(bytes, (c) => c.charCodeAt(0)),
  );
  const canonical = btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

  if (canonical !== parts.encoded || !validSavedPrompt(item, text)) {
    throw Error('문제 데이터가 손상되었습니다.');
  }

  return { ...item, id, prompt: text };
}
