import { renderEssay } from './essays.ts';
import type { Question } from '../guide';
import { vary } from '../revision.ts';
import { coreChecks } from '../../reading/coreChecks.ts';
import { java } from './java.ts';
import { spring } from './spring.ts';
import type { Lesson } from './model';

const lessons: Record<string, Lesson> = { ...spring, ...java };
const principles: Record<string, string> = {
  s1: 'HTTP 요청에서 메서드, 자원 경로, 호스트와 포트를 나누어 비교한다.',
  s3: 'HTTP 메서드와 경로로 핸들러를 정한 뒤 반환값을 본문으로 쓸지 뷰 이름으로 해석할지 판단한다.',
  s4: 'MockMvc의 andExpect 검증은 호출한 순서대로 진행하며 첫 실패에서 중단된다.',
  s7: '같은 위치에서는 활성 프로필의 설정이 기본 파일에 우선하고 명령행 인자가 두 파일보다 우선한다.',
  s9: '서명 외에 만료 시각과 서버에 저장된 리프레시 토큰의 일치 여부도 확인해야 한다.',
  j3: '플러시는 관리 상태의 변경을 동기화하고 clear는 모든 엔티티를 관리 대상에서 분리한다.',
  j4: '기본 키는 중복될 수 없고 일반 열은 별도의 유일성 제약을 확인해야 한다.',
  j5: '외래 키는 주인인 Order.member의 값을 기준으로 기록한다.',
  j7: '상속 전략에 따라 공통 속성과 자식 전용 속성을 저장하는 테이블이 달라진다.',
};

const combinations = [
  'ㄱ',
  'ㄴ',
  'ㄱ, ㄴ',
  'ㄷ',
  'ㄱ, ㄷ',
  'ㄴ, ㄷ',
  'ㄱ, ㄴ, ㄷ',
];

export function coreCases(chapter: string) {
  const lesson = lessons[chapter];
  return lesson.points
    .slice(0, lesson.extra ? 3 : 2)
    .map(([name, fact, trap], index) => {
      const id = chapter + '-core1-' + index;
      const questions: Question[] = (index === 1 ? [2, 3, 4] : [0, 1]).map(
        (type) => ({
          chapter,
          type,
          id: id + '-' + type,
          concept: id,
          dynamic: true,
          prompt: name,
          solution: '',
          why: '',
        }),
      );
      return { name, fact, trap, id, questions };
    });
}

export function isCore(q: Question) {
  return !!q.concept?.includes('-core1-');
}

function statements(lesson: Lesson, seed: number) {
  const mask = 1 + (seed % 7);
  const offset = Math.floor(seed / 7) % 3;
  const points = lesson.points.map((_, i) => lesson.points[(i + offset) % 3]);
  const solution = combinations[mask - 1];
  const options = combinations.filter((_, i) =>
    [0, 1, 2, 3, 4].includes(
      (i + 1 - mask + 7 + (Math.floor(seed / 21) % 5)) % 7,
    ),
  );
  return {
    prompt: '다음 설명 중 옳은 것만을 모두 고른 것은?',
    solution,
    options,
    statements: points.map(([, fact, trap], i) =>
      mask & (1 << i) ? fact : trap,
    ),
    why: points
      .map(
        ([, fact], i) =>
          'ㄱㄴㄷ'[i] + (mask & (1 << i) ? ' (O) ' : ' (X) ') + fact,
      )
      .join(' '),
  };
}

// Numeric IDs belong to the original release, including its essay wording.
export function instanceId(q: Question, seed: number) {
  return q.id + (q.type === 4 ? '~e2:' : '~') + seed;
}

export function instanceSeed(id?: string) {
  return Number(id?.split('~')[1]?.replace(/^e2:/, ''));
}

export function issueCore(q: Question, seed: number) {
  return q.type === 4 ? renderEssay(q, seed) : renderCore(q, seed);
}

// A case index describes the decision the learner must make, independently
// of the generated numbers and display order.
export function coreSeed(
  q: Question,
  initial: number,
  taken: (id: string) => boolean,
  previous?: string,
) {
  const period = q.type === 2 ? 21 : q.type === 4 ? 3 : 2;
  const avoid = instanceSeed(previous) % period;
  let seed = initial;

  while (seed % period === avoid) {
    seed = (seed + 1) >>> 0;
  }

  // Preserve the chosen case when an unfinished exam already owns its ID.
  const selected = seed % period;

  while (taken(instanceId(q, seed))) {
    seed = seed + period > 0xffffffff ? selected : seed + period;
  }

  return seed;
}

// Persist only the template ID and seed. Text, choices and solutions are replayed together.
export function renderCore(q: Question, seed: number): Question {
  const lesson = lessons[q.chapter];
  const task = q.concept!.endsWith('-2') ? lesson.extra! : lesson.first;
  const n = 10 + (Math.floor(seed / 7) % 987);
  const v = seed % 2;

  const fill = (text: string) =>
    text
      .replaceAll('#n', String(n))
      .replaceAll('#port', String(100 + (n % 900)))
      .replaceAll('#oct', String(1 + (n % 254)))
      .replaceAll('#age', String(18 + (n % 43)));

  const item = { ...q, id: q.id + '~' + seed };

  if (q.type === 0) {
    const [a, b, c, d, e, why] = task.choose;
    const [prompt, solution] = v ? b : a;
    return vary(
      {
        ...item,
        prompt: fill(prompt),
        solution,
        options: [a[1], b[1], c, d, e],
        why,
      },
      seed,
    );
  }
  if (q.type === 1) {
    const [prompt, sample, why, lang = 'java'] = task.fill[v];
    const snippet = fill(sample);
    const solution = snippet.match(/«([^»]+)»/)![1];
    const code = snippet.replaceAll('«' + solution + '»', '_____');
    return {
      ...item,
      prompt: fill(prompt),
      code,
      lang,
      solution,
      why,
      aliases: task.aliases?.[solution],
    };
  }
  if (q.type === 2) {
    return vary({ ...item, ...statements(lesson, seed) }, seed);
  }
  if (q.type === 3) {
    const [a, b, why] = lesson.recall;
    const [prompt, solution] = v ? b : a;
    return { ...item, prompt: fill(prompt), solution, why };
  }

  const {
    question,
    code,
    options,
    lang = 'java',
    reason,
  } = coreChecks[q.chapter](n, seed % 3);
  const principle = principles[q.chapter] ?? lesson.points[1][1];
  return {
    ...item,
    prompt:
      question +
      (q.chapter === 'j8'
        ? ' 프록시 초기화 과정을 설명하고, 실패한다면 해결 방법도 제시하시오.'
        : ' 코드의 처리 순서에 따라 근거를 서술하시오.'),
    code,
    lang,
    solution: [principle, reason, '결과 · ' + options[0]].join('\n'),
  };
}
