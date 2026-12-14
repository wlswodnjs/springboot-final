import {
  essayLimit,
  labels,
  modes,
  topicKey,
  type Reading,
  type Pass,
} from '../reading/reading.ts';
import type { Catalog, Decide } from './transfer';

const parts: Record<string, string> = {
  intro: '도입',
  concepts: '핵심 개념',
  example: '코드로 따라가기',
  essay: '서술형 연습',
  compare: '시험 전 점검',
  check: '이해도 확인',
  end: '단원 마무리',
};

function object(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}

function check(x: unknown): asserts x {
  if (!x) {
    throw Error(
      '전체 흐름 학습의 회독, 읽기 위치 또는 이해도 기록을 확인할 수 없습니다.',
    );
  }
}

function stamp(x: unknown): x is number {
  return (
    typeof x === 'number' &&
    Number.isSafeInteger(x) &&
    x > 0 &&
    x <= 8640000000000000
  );
}

export function checkReadings(data: unknown, catalog: Catalog) {
  if (data === undefined) {
    return;
  }

  check(object(data));

  for (const [path, history] of Object.entries(data)) {
    const course = catalog.find((c) => c.path === path);
    check(
      course &&
        object(history) &&
        Object.keys(history).every((k) => ['active', 'rounds'].includes(k)),
    );
    const ids = new Set(course.questions.map((q) => q.chapter));

    const validTopic = (key: string) => {
      const [id, n] = key.split('.');
      const limit =
        course.chapters?.find((ch) => ch.id === id)?.studyTopics.length ?? 100;
      return (
        ids.has(id) &&
        Number.isInteger(+n) &&
        +n >= 0 &&
        +n < limit &&
        key === topicKey(id, +n)
      );
    };

    check(Array.isArray(history.rounds) && stamp(history.active));
    let last = 0;

    for (const r of history.rounds) {
      check(
        object(r) &&
          Object.keys(r).every((k) =>
            [
              'start',
              'position',
              'mode',
              'done',
              'ratings',
              'answers',
              'essays',
              'quiz',
            ].includes(k),
          ),
      );
      check(stamp(r.start) && r.start > last);
      last = r.start;
      check(typeof r.mode === 'string' && Object.hasOwn(modes, r.mode));
      check(
        Array.isArray(r.done) &&
          r.done.every((id) => ids.has(id)) &&
          new Set(r.done).size === r.done.length,
      );
      check(
        object(r.ratings) &&
          Object.entries(r.ratings).every(
            ([key, value]) =>
              validTopic(key) &&
              typeof value === 'string' &&
              Object.hasOwn(labels, value),
          ),
      );
      check(
        object(r.answers) &&
          Object.entries(r.answers).every(
            ([key, value]) =>
              ids.has(key) &&
              typeof value === 'number' &&
              [0, 1, 2].includes(value),
          ),
      );

      if (r.essays !== undefined) {
        check(
          object(r.essays) &&
            Object.entries(r.essays).every(
              ([id, value]) =>
                ids.has(id) &&
                typeof value === 'string' &&
                value.trim().length > 0 &&
                value.length <= essayLimit,
            ),
        );
      }
      if (r.quiz !== undefined) {
        check(
          object(r.quiz) &&
            Object.keys(r.quiz).every((k) => k === 'seed' || k === 'version') &&
            (r.quiz.version === 1 || r.quiz.version === 2) &&
            typeof r.quiz.seed === 'number' &&
            Number.isSafeInteger(r.quiz.seed) &&
            r.quiz.seed >= 0 &&
            r.quiz.seed <= 0xffffffff,
        );
      }

      const pos = r.position;

      if (pos !== undefined) {
        check(
          object(pos) &&
            Object.keys(pos).every((k) =>
              ['chapter', 'part', 'offset'].includes(k),
            ),
        );
        check(
          typeof pos.chapter === 'string' &&
            ids.has(pos.chapter) &&
            (r.mode !== 'final' || Number(pos.chapter.slice(1)) >= 7),
        );
        check(
          typeof pos.part === 'string' &&
            (Object.hasOwn(parts, pos.part) ||
              validTopic(pos.chapter + '.' + pos.part)),
        );
        check(
          typeof pos.offset === 'number' && pos.offset >= 0 && pos.offset <= 1,
        );
      }
    }

    check(history.rounds.some((r) => r.start === history.active));
  }
}

export function mergeReading(
  path: string,
  a: Reading,
  b: Reading,
  decide: Decide,
  units: Catalog[number]['chapters'],
): Reading {
  const unit = (id: string) => units?.find((ch) => ch.id === id);

  const label = (id: string) => unit(id)?.label ?? id.toUpperCase();

  const section = (id: string, part: string) =>
    parts[part] ?? unit(id)?.studyTopics[+part]?.name ?? '주제 ' + (+part + 1);

  const rounds = new Map(a.rounds.map((r) => [r.start, r]));

  const date = (start: number) => new Date(start).toLocaleString('ko-KR');

  const describe = (r: Pass) =>
    modes[r.mode] +
    ' · ' +
    (r.position ? label(r.position.chapter) : '처음') +
    ' · 완료 ' +
    r.done.length +
    '개';

  const prefix = 'reading:' + path + ':';

  for (const incoming of b.rounds) {
    const local = rounds.get(incoming.start);

    if (!local) {
      rounds.set(incoming.start, incoming);
      continue;
    }

    const key = prefix + local.start + ':';
    const title = date(local.start) + ' 시작 · ';
    const left = local.position,
      right = incoming.position;
    const conflict =
      local.mode !== incoming.mode ||
      left?.chapter !== right?.chapter ||
      left?.part !== right?.part ||
      left?.offset !== right?.offset;

    const position = (r: Pass) =>
      describe(r) +
      (r.position
        ? ' · ' +
          section(r.position.chapter, r.position.part) +
          ' ' +
          Math.round(100 * r.position.offset) +
          '%'
        : '');

    const takeFile =
      conflict &&
      (!left ||
        (!!right &&
          decide(
            key + 'position',
            path,
            title + '읽기 위치',
            position(local),
            position(incoming),
          ) === 'file'));
    const ratings = { ...local.ratings };
    let answers = { ...local.answers };
    let essays = { ...local.essays };

    for (const [topic, v] of Object.entries(incoming.ratings)) {
      const old = ratings[topic];
      const [id, num] = topic.split('.');

      if (
        !old ||
        old === v ||
        decide(
          key + topic,
          path,
          title + label(id) + ' ' + section(id, num),
          labels[old],
          labels[v],
        ) === 'file'
      ) {
        ratings[topic] = v;
      }
    }

    // A selection index is only meaningful together with its own question set.
    let quiz = local.quiz;

    if (
      local.quiz?.seed !== incoming.quiz?.seed ||
      local.quiz?.version !== incoming.quiz?.version
    ) {
      const describeSet = (r: Pass) =>
        (r.quiz ? '동적 문제 ' + r.quiz.seed : '기존 문제') +
        ' · 제출 ' +
        Object.keys(r.answers).length +
        '개 · 서술형 ' +
        Object.keys(r.essays ?? {}).length +
        '개';

      const takeQuiz =
        decide(
          key + 'quiz',
          path,
          title + '문제와 답변 묶음',
          describeSet(local),
          describeSet(incoming),
        ) === 'file';

      if (takeQuiz) {
        quiz = incoming.quiz;
        answers = { ...incoming.answers };
        essays = { ...incoming.essays };
      }
    } else {
      for (const [id, answer] of Object.entries(incoming.essays ?? {})) {
        const previous = essays[id];

        if (
          !previous ||
          previous === answer ||
          decide(
            key + 'essay:' + id,
            path,
            title + label(id) + ' 서술형 답안',
            previous,
            answer,
          ) === 'file'
        ) {
          essays[id] = answer;
        }
      }
      for (const [id, v] of Object.entries(incoming.answers)) {
        const old = answers[id];

        if (
          old === undefined ||
          old === v ||
          decide(
            key + id,
            path,
            title + label(id) + ' 이해도 확인',
            old + 1 + '번',
            v + 1 + '번',
          ) === 'file'
        ) {
          answers[id] = v;
        }
      }
    }

    const merged = { ...(takeFile ? incoming : local) };

    if (Object.keys(essays).length) {
      merged.essays = essays;
    } else {
      delete merged.essays;
    }
    if (quiz) {
      merged.quiz = quiz;
    } else {
      delete merged.quiz;
    }

    rounds.set(local.start, {
      ...merged,
      ratings,
      answers,
      done: [...new Set([...local.done, ...incoming.done])],
    });
  }

  const active =
    a.active === b.active ||
    decide(
      prefix + 'active',
      path,
      '이어서 읽을 회독',
      date(a.active),
      date(b.active),
    ) === 'local'
      ? a.active
      : b.active;
  return {
    active,
    rounds: [...rounds.values()].sort((x, y) => x.start - y.start),
  };
}
