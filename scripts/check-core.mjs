import { examFocus } from '../src/features/study/examFocus.ts';
import { essayExample } from '../src/features/questions/core/essays.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  coreCases,
  issueCore,
  coreSeed,
  renderCore,
  isCore,
} from '../src/features/questions/core/index.ts';
import { spring } from '../src/features/questions/core/spring.ts';
import { java } from '../src/features/questions/core/java.ts';
import { checkpoint } from '../src/features/reading/checkpoints.ts';
import { grade } from '../src/features/questions/guide.ts';
import { mastery, band } from '../src/features/questions/revision.ts';
import {
  baseId,
  lookup,
  replay,
  byTemplate,
  newVariants,
} from '../src/features/questions/dynamic.ts';
import {
  createExam,
  examQuestions,
  recordExam,
  slot,
  customExam,
  mistakes,
  draw,
  recommendations,
} from '../src/features/exams/exam.ts';
import { prepare } from '../src/features/generation/prepare.ts';
import {
  decodeBackup,
  encodeBackup,
  mergeBooks,
  encodeSelection,
} from '../src/features/backup/backup.ts';

function checkItem(item, points) {
  const { id, type, solution, why, options, statements, code } = item;
  assert(
    !/#[nN]|#age|#port|#oct|«|»|undefined|NaN|Gradle|IntelliJ|프로젝트 생성|JDK 설치/.test(
      JSON.stringify(item),
    ),
    id,
  );
  assert(solution && !/^\d+$/.test(solution), id);

  if (type === 4) {
    assert(code && solution.split('\n').length === 3, id);
    return;
  }

  assert(why.length > 10, id);

  if (options) {
    assert.equal(new Set(options).size, 5);
    assert.equal(options.length, 5);
    assert.deepEqual(
      options.filter((choice) => grade(item, choice)),
      [solution],
    );
  }
  if (type === 2) {
    const facts = new Set(points.map((p) => p[1]));
    const correct = statements.flatMap((s, i) =>
      facts.has(s) ? ['ㄱㄴㄷ'[i]] : [],
    );
    assert.equal(correct.join(', '), solution);
    assert.equal(new Set(statements).size, 3);

    for (const [i, s] of statements.entries()) {
      const [, truth] = points.find(
        ([, fact, trap]) => fact === s || trap === s,
      );
      assert(
        why.includes('ㄱㄴㄷ'[i] + (s === truth ? ' (O) ' : ' (X) ') + truth),
      );
    }
  }
  if (type === 1) {
    assert(code.includes('_____') && !code.includes('\\n'), id);
    assert(grade(item, solution), id);

    for (const alias of item.aliases ?? []) {
      assert(grade(item, alias), id);
    }

    assert(!grade(item, solution + 'x'), id);
  }
  if (type === 3) {
    for (const variant of solution.split('/')) {
      assert(grade(item, variant), id);
    }
  }

  assert(!grade(item, ''), id);
}

function checkStudyGuide(id, active, bank) {
  const { rows, title } = examFocus[id];
  assert(title && rows.length >= 4, id);
  const text = rows.flat().join(' ').toLowerCase().replaceAll(' ', '');

  for (const template of active) {
    if (template.type === 1 || template.type === 3) {
      // A vocabulary check supplements the manual topic and example review.
      for (const variant of [0, 1]) {
        const item = issueCore(template, variant);
        assert(
          item.solution
            .split('/')
            .some((answer) =>
              text.includes(answer.toLowerCase().replaceAll(' ', '')),
            ),
          id + ' ' + item.solution,
        );
      }
    }
    if (template.type !== 4) {
      assert(!lookup(bank, template.id + '~e2:1'));
      continue;
    }

    const example = essayExample(template);
    assert.equal(example.writing.length, 3);
    assert.equal(example.solution.split('\n').length, 3);

    for (const invalid of ['', '-1', '01', '1e2', '0.5', '4294967296', '1~2']) {
      assert(!lookup(bank, template.id + '~e2:' + invalid));
    }

    const solutions = new Set();

    for (const seed of [...Array(105).keys(), 0xffffffff]) {
      const current = issueCore(template, seed);
      const previous = renderCore(template, seed);
      assert.equal(current.code, previous.code);
      assert.equal(baseId(current.id), previous.id.split('~')[0]);
      assert.notEqual(previous.id, current.id);
      assert.deepEqual(replay(bank, current.id), current);
      assert.deepEqual(replay(bank, previous.id), previous);
      assert(!previous.writing);
      assert(!/NaN|undefined|«|»/.test(JSON.stringify(current)));
      assert.equal(new Set(current.writing).size, 3);
      assert(current.writing.every((guide) => guide.length >= 8));
      assert.equal(current.solution.split('\n').length, 3);
      solutions.add(current.solution);

      if (id === 's8') {
        assert(
          current.solution.includes(seed % 3 === 0 ? '거부된다' : '허용된다'),
        );
      }
      if (id === 'j8') {
        assert.equal(
          current.solution.includes('LazyInitializationException'),
          current.code.includes('em.close()'),
        );
      }
      if (id === 's12') {
        assert.equal(
          (current.solution.match(/\?/g) ?? []).length,
          seed % 3 === 2 ? 2 : 1,
        );
      }
      if (id === 'j3') {
        const age = Number(current.code.match(/DB 나이 (\d+)세/)[1]);
        assert(current.solution.includes(age + (seed % 3) + '세가 남는다'));
      }
    }

    assert(solutions.size >= 3, id);
  }
}

function checkChapter(id, bank, signature) {
  const groups = coreCases(id);
  const active = groups.flatMap((c) => c.questions);
  checkStudyGuide(id, active, bank);
  const late = Number(id.slice(1)) > 6;
  assert.deepEqual(
    active.map((q) => q.type),
    late ? [0, 1, 2, 3, 4, 0, 1] : [0, 1, 2, 3, 4],
  );
  const lesson = (id.startsWith('j') ? java : spring)[id];

  for (const group of groups) {
    const grades = Object.fromEntries(group.questions.map((q) => [q.id, true]));
    assert(mastery(group.questions, grades).passed);
    grades[group.questions.at(-1).id] = false;
    assert(!mastery(group.questions, grades).passed);
  }
  for (const q of active) {
    assert(isCore(q) && q.dynamic && band(q) !== 2);
    assert(!lookup(bank, q.id) && !lookup(bank, q.id + '~h1:s0'));
    const contents = new Set(),
      answers = new Set(),
      positions = new Set();

    for (const seed of [...Array(105).keys(), 4294967295]) {
      const item = renderCore(q, seed);
      assert.deepEqual(replay(bank, item.id), item);
      checkItem(item, lesson.points);
      contents.add(JSON.stringify([item.prompt, item.code, item.statements]));
      answers.add(item.solution);

      if (item.options) {
        positions.add(item.options.indexOf(item.solution));
      }

      signature.update(JSON.stringify(item));
    }

    const prior = renderCore(q, 0xffffffff);
    const next = renderCore(
      q,
      coreSeed(q, 0xffffffff, (id) => id === q.id + '~0', prior.id),
    );
    assert.notDeepEqual(
      [prior.prompt, prior.code, prior.statements],
      [next.prompt, next.code, next.statements],
    );
    assert(contents.size >= 2 && answers.size >= 2, q.id);

    if (q.type === 2) {
      assert.equal(answers.size, 7);
    }
    if (q.type === 0 || q.type === 2) {
      assert.equal(positions.size, 5);
    }
  }

  let previous;

  for (let seed = 0; seed < 1000; seed++) {
    const pass = { quiz: { version: 2, seed } };
    const check = checkpoint(pass, { id });
    assert.equal(new Set(check.choices).size, 3);
    assert(check.choices[check.answer] && check.reason.length > 10);
    assert.notEqual(previous, check.code);
    assert.deepEqual(checkpoint(structuredClone(pass), { id }), check);
    signature.update(JSON.stringify(check));
    previous = check.code;
  }
}

export function checkCore(legacy, oldBook) {
  const catalog = legacy.map(({ path, questions, active }) => {
    const chapters = [...new Set(active.map((q) => q.chapter))];
    const core = chapters.flatMap((id) =>
      coreCases(id).flatMap((group) => group.questions),
    );
    return {
      path,
      chapters,
      core,
      review: [...core, ...active],
      questions: [...core, ...questions],
    };
  });
  const legacyCopy = decodeBackup(encodeBackup(oldBook), catalog);
  assert.deepEqual(
    legacyCopy.data,
    decodeBackup(encodeBackup(oldBook), legacy).data,
  );

  for (const { path, chapters, core, review, questions } of catalog) {
    const bank = new Map(questions.map((q) => [q.id, q]));
    const signature = createHash('sha256');
    assert.equal(bank.size, questions.length);
    assert.equal(core.length, path === '/springboot' ? 72 : 65);

    for (const id of chapters) {
      checkChapter(id, bank, signature);
    }

    const digest = signature.digest('hex');
    // Existing IDs and saved reading answers must keep their original meaning.
    const saved = {
      '/springboot':
        'c8136b820114a8303d118aa9b95f4b977ccec1829422a1e7b5ebbb032cd50cf8',
      '/javaproject':
        'e817a46d51b7ccdb1ca0fafa2867eee60bb13ddb62347b554f61564254092f6a',
    };
    assert.equal(
      digest,
      saved[path],
      'Preserve core1 and reading v2 when adding new generators',
    );
    console.log(path, core.length, 'core items and saved versions verified');

    for (const size of [10, 20, 30]) {
      for (let i = 0; i < 100; i++) {
        const ids = draw(core, size);
        const selected = ids.map((id) => bank.get(id));
        assert.equal(new Set(ids).size, size);
        assert.equal(
          selected.filter((q) => Number(q.chapter.slice(1)) >= 7).length,
          size * 0.7,
        );
        assert.equal(
          new Set(selected.map((q) => q.chapter)).size,
          Math.min(6, size * 0.3) + Math.min(chapters.length - 6, size * 0.7),
        );

        for (let type = 0; type < 5; type++) {
          assert.equal(
            selected.filter((q) => q.type === type).length,
            size / 5,
          );
        }
      }
    }

    const blank = { results: {}, done: [], marks: [], dark: false };
    const exam = prepare(
      createExam('full', core, 20, [], ''),
      path,
      questions,
      blank,
    );
    assert.deepEqual(
      exam.ids.map(baseId),
      core.map((q) => q.id),
    );
    const list = examQuestions(questions, exam);
    const essays = list.filter((q) => q.type === 4);
    assert.equal(essays.length, chapters.length);
    assert(essays.every((q) => q.writing?.length === 3));
    const first = essays[0];
    const old = renderCore(bank.get(baseId(first.id)), 7);
    const mixed = {
      ...exam,
      ids: [first.id, old.id],
      answers: { [first.id]: '새 답안', [old.id]: '이전 답안' },
    };
    const resumed = recordExam(blank, path, 'full', mixed);
    const restoredExam = decodeBackup(encodeBackup(resumed), catalog).data
      .exams[slot(path, 'full')];
    assert.deepEqual(restoredExam.answers, mixed.answers);
    assert.deepEqual(examQuestions(questions, restoredExam), [first, old]);
    const [newId] = newVariants(review, [old.id], {});
    assert(replay(bank, newId).writing);
    assert.notEqual(replay(bank, newId).code, old.code);
    const parallel = prepare(exam, path, questions, {
      ...blank,
      exams: { [path]: exam },
    });
    assert(parallel.ids.every((id) => !exam.ids.includes(id)));
    const marks = Object.fromEntries(exam.ids.map((id) => [id, false]));
    const answers = Object.fromEntries(
      list.map((q) => [q.id, q.solution.split('/')[0]]),
    );
    const round = { ...exam, answers, marks, end: exam.start + 10 };
    const book = recordExam({ ...blank, results: marks }, path, 'full', round);
    assert.equal(Object.keys(byTemplate(book.results)).length, core.length);
    assert.throws(() => createExam('full', core, 10, [], '', 'unseen', marks));
    const next = prepare(
      createExam('full', core, 10, [], '', 'standard', marks),
      path,
      questions,
      book,
    );

    for (const [i, q] of examQuestions(questions, next).entries()) {
      assert(!(q.id in marks));
      const old = list[i];
      assert.notDeepEqual(
        [q.code, q.statements, q.prompt],
        [old.code, old.statements, old.prompt],
      );
    }

    const original = review.find((q) => !q.dynamic);
    const wrongIds = [original.id, ...exam.ids];
    const results = { ...marks, [original.id]: false };
    assert.deepEqual(
      new Set(mistakes(review, [], results, 'current')),
      new Set(wrongIds),
    );
    const exact = createExam(
      'wrong',
      review,
      10,
      wrongIds,
      'current',
      'standard',
      results,
    );
    assert.equal(prepare(exact, path, questions, book), exact);
    assert.deepEqual(new Set(exact.ids), new Set(wrongIds));
    const retry = createExam(
      'wrong',
      review,
      10,
      wrongIds,
      'current',
      'standard',
      results,
      { variant: true },
    );
    const fresh = prepare(retry, path, questions, book);
    assert(fresh.ids.every((id) => !wrongIds.includes(id)));
    assert.equal(new Set(fresh.ids).size, wrongIds.length);

    for (const id of newVariants(review, exam.ids, marks)) {
      const q = replay(bank, id);
      const old = list.find((item) => baseId(item.id) === baseId(id));
      assert.notDeepEqual(
        [q.code, q.statements, q.prompt],
        [old.code, old.statements, old.prompt],
      );
    }

    const weak = recommendations(questions, [
      { ids: [original.id], marks: { [original.id]: false } },
    ]);
    const custom = customExam(core, weak, 1);
    assert(isCore(replay(bank, custom.ids[0])));
    const active = recordExam({ ...book, results }, path, 'wrong', fresh);
    const restored = decodeBackup(encodeBackup(active), catalog).data;
    assert.deepEqual(
      examQuestions(questions, restored.exams[slot(path, 'wrong')]),
      examQuestions(questions, fresh),
    );
    assert.deepEqual(examQuestions(questions, restored.history[path][0]), list);
    assert.equal(mergeBooks(restored, restored, catalog).conflicts.length, 0);
    const subset = decodeBackup(
      encodeSelection(active, catalog, [path + '/results']),
      catalog,
    );
    assert.deepEqual(subset.data.results, results);
  }

  console.log(
    '137 core items, 23 guides, 2,438 essay cases, 23,000 reading cases, 600 draws, mastery, mixed retries and restore verified',
  );
}
