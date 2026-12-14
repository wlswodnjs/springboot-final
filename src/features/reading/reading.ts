import type { Course } from '../courses/catalog';

export type Mode = keyof typeof modes;
export type Rating = keyof typeof labels;
export type Position = { chapter: string; part: string; offset: number };
export type Pass = {
  start: number;
  mode: Mode;
  position?: Position;
  done: string[];
  ratings: Record<string, Rating>;
  // Missing on pre-generator rounds, whose answers refer to the original stories.
  quiz?: { version: 1 | 2; seed: number };
  answers: Record<string, number>;
  essays?: Record<string, string>;
};
export type Reading = { active: number; rounds: Pass[] };
export type Story = ReturnType<typeof parseReadings>[string];

export const modes = {
  all: '전체 학습',
  core: '핵심 복습',
  code: '코드 집중',
  final: '기말 집중',
} as const;
export const labels = {
  good: '이해 완료',
  again: '다시 읽기',
  hard: '이해 부족',
} as const;

export const essayLimit = 3000;

export function startPass(history?: Reading, now = Date.now()): Reading {
  const rounds = history?.rounds ?? [];
  const start = Math.max(now, (rounds.at(-1)?.start ?? 0) + 1);
  const lastSeed = rounds.findLast((r) => r.quiz)?.quiz?.seed;
  const seed = lastSeed === undefined ? start % 1000000 : (lastSeed + 1) >>> 0;
  return {
    active: start,
    rounds: [
      ...rounds,
      {
        start,
        mode: 'all',
        done: [],
        ratings: {},
        answers: {},
        quiz: { version: 2, seed },
      },
    ],
  };
}

export function currentPass(history?: Reading) {
  return history?.rounds.find((r) => r.start === history.active);
}

export function updatePass(
  history: Reading,
  start: number,
  change: (pass: Pass) => Pass,
) {
  const index = history.rounds.findIndex((r) => r.start === start);

  if (index < 0) {
    return history;
  }

  const next = change(history.rounds[index]);

  if (history.rounds[index] === next) {
    return history;
  }

  return { ...history, rounds: history.rounds.with(index, next) };
}

export function topicKey(id: string, i: number) {
  return id + '.' + i;
}

export function reviewTopics(course: Course, pass?: Pass) {
  return course.chapters.flatMap((ch) =>
    ch.studyTopics.flatMap((topic, i) => {
      const key = topicKey(ch.id, i);
      const rating = pass?.ratings[key];
      return rating === 'again' || rating === 'hard'
        ? [{ ch, topic, key, rating }]
        : [];
    }),
  );
}

export function reviewChapters(course: Course, pass?: Pass) {
  return [...new Set(reviewTopics(course, pass).map((r) => r.ch.id))];
}

export function parseReadings(source: string) {
  return Object.fromEntries(
    source
      .trim()
      .split(/\r?\n\r?\n/)
      .map((section) => {
        const lines = section.split(/\r?\n/).map((s) => s.split('|'));
        const [
          [id, title],
          [intro],
          flow,
          [lang, raw],
          steps,
          comparison,
          [question, correct, b, c, reason],
          [bridge],
        ] = lines;

        if (
          lines.length !== 8 ||
          [2, 1, flow.length, 2, 3, 4, 5, 1].some(
            (n, i) => lines[i].length !== n,
          ) ||
          lines.flat().some((v) => !v.trim()) ||
          flow.length < 3 ||
          new Set([correct, b, c]).size !== 3
        ) {
          throw Error('읽기 원고 확인 · ' + id);
        }

        const choices = [b, c];
        const answer = (Number(id.slice(1)) + (id.startsWith('j') ? 2 : 0)) % 3;
        choices.splice(answer, 0, correct);
        return [
          id,
          {
            id,
            title,
            intro,
            flow,
            lang,
            code: raw.replaceAll('\\n', '\n'),
            steps,
            comparison,
            question,
            answer,
            choices,
            reason,
            bridge,
          },
        ] as const;
      }),
  );
}
