import { createHash } from 'node:crypto';
import { checkQuiz } from './check-quiz.mjs';
import {
  coreCases,
  instanceSeed,
  issueCore,
} from '../src/features/questions/core/index.ts';
import {
  checkpoint,
  readingEssay,
} from '../src/features/reading/checkpoints.ts';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { parse, plain } from '../src/features/courses/parser.ts';
import { networkFlow, skipTopics } from '../src/features/courses/topics.ts';
import {
  parseReadings,
  currentPass,
  startPass,
  updatePass,
  reviewTopics,
  reviewChapters,
} from '../src/features/reading/reading.ts';
import {
  encodeBackup,
  encodeSelection,
  decodeBackup,
  mergeBooks,
  resetRecords,
} from '../src/features/backup/backup.ts';

function essayTemplate(chapter) {
  return coreCases(chapter)
    .flatMap((item) => item.questions)
    .find((q) => q.type === 4);
}

function checkEssays(story) {
  const template = essayTemplate(story.id);
  let previous;
  const variants = new Set();

  for (let seed = 0; seed < 1000; seed++) {
    const pass = { quiz: { version: 2, seed } };
    const q = readingEssay(pass, template);
    const issued = instanceSeed(q.id);
    const variant = issued % 3;
    variants.add(variant);
    assert.deepEqual(q, issueCore(template, issued));
    assert.equal(q.writing.length, 3);
    assert.equal(q.solution.split('\n').length, 3);
    assert(!/undefined|NaN/.test(JSON.stringify(q)));
    assert.notEqual(q.code, checkpoint(pass, story).code, story.id);

    if (previous) {
      assert.notEqual(variant, instanceSeed(previous.id) % 3, story.id);
      assert.notEqual(q.code, previous.code, story.id);
    }

    previous = q;
  }

  assert.equal(variants.size, 3);
}

export function checkReader(revised, chapters, topics) {
  const catalog = revised.map((c) => ({
    ...c,
    chapters: chapters
      .filter((ch) => ch.id[0] === c.path[1])
      .map(({ id }) => ({
        id,
        studyTopics:
          id === 's1'
            ? networkFlow
            : topics[id].filter((_, i) => !skipTopics[id]?.includes(i)),
      })),
  }));

  for (const course of catalog) {
    const text = fs.readFileSync(
      'materials/reading' + course.path + '.txt',
      'utf8',
    );
    const stories = parseReadings(text);
    const signature = createHash('sha256');
    const entries = text.trim().split(/\r?\n\r?\n/);
    assert.equal(entries.length, course.chapters.length);
    assert.deepEqual(
      Object.keys(stories),
      course.chapters.map((c) => c.id),
    );

    for (const [i, story] of Object.values(stories).entries()) {
      checkQuiz(story, signature);
      checkEssays(story);
      assert.equal(
        story.choices[story.answer],
        entries[i].split(/\r?\n/)[6].split('|')[1],
      );
      assert(
        story.code.includes('\n') && !story.code.includes('\\${'),
        story.id,
      );
      assert.equal(new Set(story.flow).size, story.flow.length);
      assert(!/<br\s*\/?>/i.test(JSON.stringify(story)));
      const blocks = parse(
        story.id,
        fs.readFileSync('materials/' + story.id + '.md', 'utf8'),
      );

      for (const block of blocks.filter((b) => b.type !== 'code')) {
        assert(
          !/<\/?(?:br|b|i|u|span|code)(?:\s[^>]*)?\/?>|^>\s+/i.test(
            plain(block.body),
          ),
          story.id,
        );
      }
      if (story.id === 's12') {
        assert(
          blocks.some(
            (b) =>
              b.notice && plain(b.body).startsWith('매퍼의 역할 \nMyBatis'),
          ),
        );
      }
    }

    // Freeze the question text, answer order and explanations for old saves.
    const saved = {
      '/springboot':
        '1e02b2fe0c60cc1ae14ac952335e42f75a38fee47e009451563453143e7139e8',
      '/javaproject':
        '1abc9ed49ce685dde914f4c1ad468448cc49eec6a7de04e2e2c4f2592140c6ee',
    };
    assert.equal(
      signature.digest('hex'),
      saved[course.path],
      'Preserve saved quiz versions when adding new generators',
    );
  }

  const spring = '/springboot',
    java = '/javaproject',
    scope = [spring + '/reading'];
  const base = { done: ['s1'], marks: ['j7'], results: {}, dark: false };
  const first = updatePass(startPass(undefined, 100), 100, (p) => ({
    ...p,
    mode: 'final',
    position: { chapter: 's8', part: 'essay', offset: 0.42 },
    essays: {
      s8: '경로와 일치하는 첫 규칙을 고른다.\n회원의 권한을 비교한다.',
    },
    done: ['s7'],
    ratings: { 's8.0': 'hard', 's8.1': 'again', 's7.0': 'good' },
    answers: { s8: 0 },
  }));
  const history = startPass(first, 200);
  const course = catalog.find((c) => c.path === spring);
  assert.equal(reviewTopics(course, currentPass(first)).length, 2);
  assert.deepEqual(reviewChapters(course, currentPass(first)), ['s8']);
  assert.equal(reviewTopics(course, currentPass(history)).length, 0);
  const book = {
    ...base,
    reading: { [spring]: history, [java]: startPass(undefined, 300) },
  };
  const full = decodeBackup(encodeBackup(book), catalog);
  assert.deepEqual(full.data.reading, book.reading);
  assert.deepEqual(
    mergeBooks(book, full.data, catalog).data.reading,
    book.reading,
  );
  const sample = parseReadings(
    fs.readFileSync('materials/reading/springboot.txt', 'utf8'),
  ).s8;
  const replay = checkpoint(currentPass(first), sample);
  assert.deepEqual(
    checkpoint(full.data.reading[spring].rounds[0], sample),
    replay,
  );
  assert.notEqual(checkpoint(currentPass(history), sample).code, replay.code);
  const template = essayTemplate('s8');
  assert.deepEqual(
    readingEssay(full.data.reading[spring].rounds[0], template),
    readingEssay(currentPass(first), template),
  );
  const alternate = structuredClone(book);
  alternate.reading[spring].rounds[0].essays = {
    s8: '다른 답안',
    s9: '서명과 만료를 확인한다.',
  };
  const essayMerge = mergeBooks(book, alternate, catalog, scope);
  assert.equal(essayMerge.conflicts.length, 1);
  assert.deepEqual(essayMerge.data.reading[spring].rounds[0].essays, {
    ...currentPass(first).essays,
    s9: '서명과 만료를 확인한다.',
  });
  assert.deepEqual(
    mergeBooks(book, alternate, catalog, scope, {
      [essayMerge.conflicts[0].id]: 'file',
    }).data.reading,
    alternate.reading,
  );
  const oldBook = structuredClone(book);
  delete oldBook.reading[spring].rounds[0].essays;
  delete oldBook.reading[spring].rounds[0].quiz;
  const oldData = decodeBackup(encodeBackup(oldBook), catalog).data;
  const oldPass = oldData.reading[spring].rounds[0];
  assert.equal(oldPass.answers.s8, 0);
  assert.equal(checkpoint(oldPass, sample).reason, sample.reason);
  const mixed = mergeBooks(book, oldData, catalog, scope);
  assert.equal(mixed.conflicts.length, 1);
  assert.deepEqual(mixed.data.reading[spring], history);
  const fileChoice = mergeBooks(book, oldData, catalog, scope, {
    [mixed.conflicts[0].id]: 'file',
  });
  assert.deepEqual(fileChoice.data.reading, oldData.reading);
  const partial = decodeBackup(encodeSelection(book, catalog, scope), catalog);
  assert.deepEqual(partial.data.reading, { [spring]: history });
  const reset = resetRecords(book, catalog, scope);
  assert.deepEqual(reset.reading, { [java]: book.reading[java] });
  assert.deepEqual(reset.done, base.done);
  assert.deepEqual(reset.marks, base.marks);
  assert.deepEqual(
    mergeBooks(reset, partial.data, catalog, scope, {}, true).data.reading,
    book.reading,
  );
  const legacy = JSON.parse(encodeBackup(base));
  delete legacy.data.reading;
  const old = decodeBackup(JSON.stringify(legacy), catalog);
  assert.deepEqual(
    mergeBooks(book, old.data, catalog, old.selection, {}, true).data.reading,
    book.reading,
  );
  const changed = updatePass(first, 100, (p) => ({
    ...p,
    done: ['s8'],
    ratings: { 's8.0': 'good' },
    answers: { s8: 1 },
    position: { chapter: 's9', part: 'intro', offset: 0 },
  }));
  const incoming = { ...base, reading: { [spring]: changed } };
  const preview = mergeBooks(book, incoming, catalog, scope);
  assert.equal(preview.conflicts.length, 4);
  assert.equal(preview.data.reading[spring].active, 200);
  const choices = Object.fromEntries(
    preview.conflicts.map((c) => [c.id, 'file']),
  );
  const merged = mergeBooks(book, incoming, catalog, scope, choices).data;
  assert.equal(merged.reading[spring].rounds.length, 2);
  assert.deepEqual(currentPass(merged.reading[spring]), {
    ...currentPass(changed),
    done: ['s7', 's8'],
    ratings: { ...currentPass(first).ratings, 's8.0': 'good' },
  });

  for (const patch of [
    { ratings: { 'j1.0': 'good' } },
    { ratings: { 's1.99': 'hard' } },
    { answers: { s8: 3 } },
    { essays: { j8: '다른 과목' } },
    { essays: { s8: '  ' } },
    { essays: { s8: '가'.repeat(3001) } },
    { essays: { s8: 1 } },
    { essays: null },
    { position: { chapter: 's1', part: 'intro', offset: 0 } },
    { position: { chapter: 's7', part: 'intro', offset: 2 } },
    { mode: 'constructor' },
    { quiz: { version: 3, seed: 123 } },
    { quiz: { version: 1, seed: -1 } },
    { quiz: { version: 1, seed: 1.5 } },
    { quiz: null },
    { done: ['s1', 's1'] },
  ]) {
    const data = updatePass(first, 100, (p) => ({ ...p, ...patch }));
    assert.throws(() =>
      decodeBackup(
        encodeBackup({ ...base, reading: { [spring]: data } }),
        catalog,
      ),
    );
  }

  console.log(
    '23,000 guided essays and 23,000 reading questions, prior versions, inline text, rounds, selective restore, legacy backups and conflicts verified',
  );
}
