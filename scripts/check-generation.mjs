import assert from 'node:assert/strict';
import {
  localItem,
  fingerprint,
  validItem,
} from '../src/features/generation/variants.ts';
import { prepare } from '../src/features/generation/prepare.ts';
import {
  baseId,
  generate,
  newVariants,
  replay,
  resolved,
} from '../src/features/questions/dynamic.ts';
import { grade } from '../src/features/questions/guide.ts';
import {
  createExam,
  customExam,
  examQuestions,
  recordExam,
  slot,
  mistakes,
  breakdown,
} from '../src/features/exams/exam.ts';
import {
  decodeBackup,
  encodeBackup,
  encodeSelection,
  mergeBooks,
} from '../src/features/backup/backup.ts';

const empty = { marks: [], done: [], dark: false, results: {} };
// Fixed previous-version records. A restored question must retain the saved
// wording as well as the original answer, even on an offline device.
const saved = {
  '/springboot': {
    id: 's8-1~h1:s17:66Gc6re47J24IOyLneuzhOyekOuhnCDsgqzsmqnsnpAg7KCV67O066W8IOydveyWtOyYpOq4sCDsnITtlbQg7JWE656YIOy9lOuTnOydmCDruYjsubjsl5Ag65Ok7Ja06rCIIOuplOyEnOuTnCDsnbTrpoTsnYA_',
    prompt:
      '로그인 식별자로 사용자 정보를 읽어오기 위해 아래 코드의 빈칸에 들어갈 메서드 이름은?',
    answer: 'loadUserByUsername',
  },
  '/javaproject': {
    id: 'j8-1~h1:s17:7Iuk7KCcIOyXlO2LsO2LsCDrjIDsi6Ag7ZSE66Gd7IucIOqwneyytOulvCDsobDtmoztlZjquLAg7JyE7ZW0IOyVhOuemCDsvZTrk5zsnZgg67mI7Lm47JeQIOuTpOyWtOqwiCDrqZTshJzrk5wg7J2066aE7J2EIOyTsOyLnOyYpC4',
    prompt:
      '실제 엔티티 대신 프록시 객체를 조회하기 위해 아래 코드의 빈칸에 들어갈 메서드 이름을 쓰시오.',
    answer: 'getReference',
  },
};

export function checkGeneration(revised) {
  for (const { path, active, questions } of revised) {
    const bank = new Map(questions.map((q) => [q.id, q]));
    const previous = saved[path];
    const legacy = replay(bank, previous.id);
    assert.equal(legacy.prompt, previous.prompt);
    assert.equal(legacy.solution, previous.answer);
    assert(grade(legacy, previous.answer));
    const random = prepare(
      createExam('random', active, 20, [], ''),
      path,
      questions,
      empty,
    );
    assert.equal(random.ids.length, 20);
    assert(random.ids.every((id) => /~h1:[ps]\d+$/.test(id)));

    for (const q of active) {
      for (const paired of [true, false]) {
        for (let i = 0; i < 8; i++) {
          const item = localItem(q, i * 52358731, paired);
          assert(validItem(item), item.id);
          assert.deepEqual(replay(bank, item.id), item);

          if (item.type !== 4) {
            assert(grade(item, item.solution) && !grade(item, '?'), item.id);
          }
        }
      }
    }

    const seen = new Set();
    let book = empty;

    for (let run = 0; run < 4; run++) {
      const full = createExam('full', active, 0, [], '');
      const ex = prepare(full, path, questions, book);
      assert.equal(ex.ids.length, active.length);

      for (const q of examQuestions(questions, ex)) {
        assert.equal(q.chapter, bank.get(baseId(q.id)).chapter);
        assert.equal(q.type, bank.get(baseId(q.id)).type);
        const key = fingerprint(q);
        assert(!seen.has(key), q.id);
        seen.add(key);
      }

      book = recordExam(book, path, 'full', {
        ...ex,
        start: run + 1,
        end: run + 2,
        marks: Object.fromEntries(ex.ids.map((id) => [id, false])),
      });
    }

    const custom = customExam(
      active,
      { chapters: [path[1] + '8'], types: [0, 1, 2, 3, 4] },
      8,
      undefined,
      'standard',
      {},
    );
    const ex = prepare(custom, path, questions, book);
    assert(ex.ids.every((id) => /~h1:[ps]\d+$/.test(id)));
    const variants = examQuestions(questions, ex);
    assert(
      variants.every(
        (q) => q.chapter === path[1] + '8' && !seen.has(fingerprint(q)),
      ),
    );
    const index = ex.ids.findIndex((id) => baseId(id) === baseId(previous.id));
    ex.ids[index < 0 ? 0 : index] = previous.id;
    const list = examQuestions(questions, ex);
    assert(list.some((q) => q.prompt === previous.prompt));
    ex.answers = Object.fromEntries(list.map((q) => [q.id, q.solution]));
    const current = recordExam(empty, path, 'custom', ex);
    const restored = decodeBackup(encodeBackup(current), revised).data.exams[
      slot(path, 'custom')
    ];
    assert.deepEqual(examQuestions(questions, restored), list);
    const completed = {
      ...ex,
      end: ex.start + 1000,
      marks: Object.fromEntries(ex.ids.map((id) => [id, false])),
    };
    const done = recordExam(current, path, 'custom', completed);
    const recovered = decodeBackup(encodeBackup(done), revised).data;
    const combined = mergeBooks(done, recovered, revised).data;
    assert.equal(combined.history[path].length, 1);
    assert.deepEqual(examQuestions(questions, combined.history[path][0]), list);
    assert.equal(breakdown(active, [completed], 'chapter').length, 1);
    const partial = decodeBackup(
      encodeSelection(done, revised, [path + '/results']),
      revised,
    ).data;
    const wrong = mistakes(active, [], partial.results, 'current');
    assert.deepEqual(new Set(wrong), new Set(ex.ids));
    const same = createExam(
      'wrong',
      active,
      0,
      wrong,
      'current',
      'standard',
      partial.results,
      { history: [completed] },
    );
    assert.equal(prepare(same, path, questions, done), same);
    assert.deepEqual(
      examQuestions(questions, same),
      same.ids.map((id) => list.find((q) => q.id === id)),
    );
    const retry = createExam(
      'wrong',
      active,
      0,
      wrong,
      'current',
      'standard',
      partial.results,
      { variant: true },
    );
    const fresh = prepare(retry, path, questions, done);
    assert(
      examQuestions(questions, fresh).every(
        (q) => !list.some((old) => fingerprint(old) === fingerprint(q)),
      ),
    );
    assert.equal(
      resolved(active, newVariants(active, wrong, partial.results)).length,
      list.length,
    );
    generate(
      active.filter((q) => q.dynamic),
      partial.results,
    );
    const tampered = structuredClone(done);
    tampered.results[previous.id.split(':').slice(0, 2).join(':') + ':8'] =
      true;
    assert.throws(() => decodeBackup(encodeBackup(tampered), revised));
  }

  console.log(
    'Local exams: random, full, custom, wrong answers, legacy prompts and backup round-trips verified for both courses',
  );
}
