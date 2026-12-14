import { checkCore } from './check-core.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { parse, plain } from '../src/features/courses/parser.ts';
import chapters from '../materials/index.json' with { type: 'json' };
import { parseGuides, grade } from '../src/features/questions/guide.ts';
import {
  draw,
  breakdown,
  complete,
  createExam,
  migrate,
  mistakes,
  recordExam,
  score,
  slot,
  customExam,
  eligible,
  recommendations,
  candidates,
  editPreset,
  examQuestions,
  originalOrders,
} from '../src/features/exams/exam.ts';
import {
  parseTopics,
  parseNotes,
  sections,
} from '../src/features/courses/topics.ts';
import { createHash } from 'node:crypto';
import sizes from '../materials/sizes.json' with { type: 'json' };
import {
  decodeBackup,
  encodeBackup,
  mergeBooks,
  encodeSelection,
  resetRecords,
} from '../src/features/backup/backup.ts';
import {
  replaceBook,
  storageKey,
} from '../src/features/records/persistence.ts';
import { allKeys } from '../src/features/backup/transfer.ts';
import {
  parseCases,
  mastery,
  band,
  vary,
  practiceQueue,
  withGrades,
  recentIds,
} from '../src/features/questions/revision.ts';
import { predictions } from '../src/features/questions/predictions.ts';
import {
  traceSlot,
  templates,
  generate,
  resolved,
  baseId,
  byTemplate,
  newVariants,
} from '../src/features/questions/dynamic.ts';
import { renderV1 } from '../src/features/questions/dynamic-v1.ts';
import { examinable } from '../src/features/questions/syllabus.ts';
import { audit, auditRetries } from './audit.mjs';
import { checkReader } from './check-reading.mjs';
import { checkGeneration } from './check-generation.mjs';

const firstPreset = {
  name: '빈칸 복습',
  scope: { chapters: ['s7'], types: [1] },
  size: 2,
  rule: 'unseen',
};
const javaPreset = {
  ...firstPreset,
  scope: { chapters: ['j9'], types: [1] },
  rule: 'priority',
};
const secondPreset = {
  ...firstPreset,
  name: '서술 연습',
  scope: { chapters: ['s8'], types: [4] },
};
const wider = {
  ...firstPreset,
  scope: { chapters: ['s7', 's8'], types: [1, 2] },
};
const fixtures = {
  legacyAttempt(a, b, c) {
    return {
      ids: [a, b, c],
      start: 1,
      end: 5,
      answers: { [a]: 'answer' },
      flags: [a],
      position: 1,
      marks: { [a]: true, [b]: false, [c]: false },
    };
  },

  unfinishedAttempt(old, id) {
    return {
      ...old,
      ids: [id],
      marks: {},
      position: 0,
      flags: [],
      answers: { [id]: '답안' },
    };
  },

  partialRetry(retry, b) {
    return { ...retry, end: retry.start + 1000, marks: { [b]: true } };
  },

  completedRetry(partial, b, c) {
    return { ...partial, marks: { [b]: true, [c]: false } };
  },

  backup(presets, id) {
    return {
      ...presets,
      marks: ['s7', 'j9'],
      dark: true,
      done: ['s1', 'j10'],
      results: { ...presets.results, [id]: false },
    };
  },

  withExam(localBook, key, activeNew) {
    return {
      ...localBook,
      exams: { ...localBook.exams, [key]: activeNew },
    };
  },
};

let images = 0,
  code = 0;

for (const ch of chapters) {
  const raw = fs
    .readFileSync('materials/' + ch.id + '.md', 'utf8')
    .slice(0, -1);
  assert.equal(raw.length, ch.chars, ch.id);
  const blocks = parse(ch.id, raw);
  const samples = blocks.filter((b) => b.type === 'code');
  assert.equal(samples.length, ch.code);
  assert.equal(blocks.filter((b) => b.type === 'image').length, ch.images);

  for (const b of blocks) {
    if (b.type === 'image') {
      const png = fs.readFileSync('public' + b.body);
      assert.equal(png.subarray(-8, -4).toString(), 'IEND', b.body);
      images++;
    }
    if (b.type === 'table') {
      assert(b.rows.length && b.rows.every((r) => r.length > 0));
    }
    if (b.type === 'code') {
      assert(raw.includes(b.body));
      code++;
    }
  }
}

console.log(
  chapters.length,
  'chapters /',
  code,
  'code blocks /',
  images,
  'images',
);
const guides = ['springboot', 'javaproject'].flatMap((k) =>
  parseGuides(
    fs.readFileSync('materials/' + k + '.txt', 'utf8'),
    fs.readFileSync('materials/' + k + '-extra.txt', 'utf8'),
  ),
);
assert.deepEqual(
  guides.map((g) => g.id),
  chapters.map((c) => c.id),
);

for (const g of guides) {
  const perType = Number(g.id.slice(1)) >= 7 ? 3 : 1;

  for (let i = 0; i < 5; i++) {
    assert.equal(g.questions.filter((q) => q.type === i).length, perType);
  }
  for (const q of g.questions) {
    assert(q.solution.trim() && q.prompt.trim());

    if (q.type === 1) {
      assert(q.code.includes('_____') && !q.code.includes('«'));
    }
    if (q.type === 4) {
      assert(q.code && q.solution.split('\n').length === 3);
    }
    if (q.options) {
      assert.equal(new Set(q.options).size, 5);
      assert(q.options.includes(q.solution));
    }
    if (q.type !== 4) {
      assert(
        grade(
          q,
          q.type !== 3 || q.solution.startsWith('/')
            ? q.solution
            : q.solution.split('/')[0],
        ),
      );
      assert(!grade(q, '___wrong'));
    }
  }
}

const questions = guides.flatMap((g) => g.questions);
assert.equal(new Set(questions.map((q) => q.id)).size, 225);

for (const course of ['j', 's']) {
  const pool = questions.filter((q) => q.chapter.startsWith(course));
  assert.equal(pool.length, course === 'j' ? 105 : 120);

  for (const size of [10, 20, 30]) {
    const variants = new Set();

    for (let i = 0; i < 100; i++) {
      const ids = draw(pool, size);
      variants.add(ids.join());
      assert.equal(new Set(ids).size, size);
      const picked = pool.filter((q) => ids.includes(q.id));
      assert.equal(
        new Set(picked.map((q) => q.chapter)).size,
        (course === 'j' ? 5 : 6) + Math.min(6, (size * 3) / 10),
      );
      assert(picked.every((q) => q.id.startsWith(course)));
      assert.equal(
        picked.filter((q) => Number(q.chapter.slice(1)) >= 7).length,
        (size * 7) / 10,
      );

      for (let type = 0; type < 5; type++) {
        assert.equal(picked.filter((q) => q.type === type).length, size / 5);
      }
      for (const q of picked) {
        assert(
          !(ids.includes(q.chapter + '-1') && ids.includes(q.chapter + '-4')),
        );
      }
    }

    assert(variants.size > 1);
  }
}

console.log('225 legacy practice questions / 600 baseline draws checked');
const topics = parseTopics(fs.readFileSync('materials/topics.txt', 'utf8'));

for (const c of chapters) {
  const refs = topics[c.id].flatMap((t) => t.refs).sort((a, b) => a - b);
  assert.deepEqual(
    refs,
    Array.from({ length: c.code }, (_, n) => n + 1),
    c.id,
  );
}

console.log(
  Object.values(topics).flat().length,
  'topics, each original code block included once',
);
const captions = Object.fromEntries(
  fs
    .readFileSync('materials/captions.txt', 'utf8')
    .trim()
    .split('\n')
    .map((r) => {
      const [id, ...cols] = r.split('|');
      return [id, cols];
    }),
);

for (const c of chapters) {
  const input = fs.readFileSync('materials/' + c.id + '.md');
  assert.equal(createHash('sha256').update(input).digest('hex'), c.sha256);
  assert.equal(captions[c.id]?.length || 0, c.images, c.id);
  const blocks = parse(c.id, input.toString());

  for (const b of blocks) {
    if (b.type === 'image') {
      assert(sizes[b.body].every((n) => n > 0));
    }
  }

  const cells = blocks
    .filter((b) => b.type === 'table')
    .flatMap((b) => b.rows)
    .flat();
  assert(cells.length >= (input.toString().match(/<td>/g) || []).length);
}
for (const ch of chapters) {
  const raw = fs.readFileSync('materials/' + ch.id + '.md', 'utf8');
  const blocks = parse(ch.id, raw);
  const words = blocks
    .filter((b) => b.type !== 'code')
    .map((b) => plain(b.body))
    .join('')
    .replace(/\s+/g, '');
  const parts = raw.split('\x60\x60\x60');
  const originals = parts
    .filter((_, i) => i % 2)
    .map((p) => p.slice(p.indexOf('\n') + 1, p.lastIndexOf('\n')));
  assert.deepEqual(
    blocks.filter((b) => b.type === 'code').map((b) => b.body),
    originals,
  );

  for (const line of parts
    .filter((_, i) => i % 2 === 0)
    .join('\n')
    .split('\n')) {
    const value = line.trim().replace(/^#+ /, '');

    if (
      !value ||
      /^<[^<>]+>$/.test(value) ||
      value === '<td></td>' ||
      value === '---'
    ) {
      continue;
    }

    const cells =
      value.startsWith('|') && value.endsWith('|') ? value.split('|') : [value];

    for (const cell of cells) {
      if (!/^ *:?-+:? *$/.test(cell)) {
        assert(
          words.includes(plain(cell).replace(/\s+/g, '')),
          ch.id + ' missing ' + cell,
        );
      }
    }
  }
}

console.log('Original text, code, table cells and captions verified');
const springPath = '/springboot',
  javaPath = '/javaproject';
const springPool = questions.filter((q) => q.id.startsWith('s'));
const javaPool = questions.filter((q) => q.id.startsWith('j'));

for (const pool of [springPool, javaPool]) {
  const full = createExam('full', pool, 20, [], '');
  assert.deepEqual(
    full.ids,
    pool.map((q) => q.id),
  );
  assert.equal(new Set(full.ids).size, pool.length);
  assert(!complete(full));
}

const a = springPool[0].id,
  b = springPool[1].id,
  c = springPool[5].id;
const old = fixtures.legacyAttempt(a, b, c);
const oldJava = fixtures.unfinishedAttempt(old, javaPool[4].id);
const initial = migrate({
  exams: { [springPath]: old, [javaPath]: oldJava },
  results: { ...old.marks },
  done: ['s1'],
});
assert.equal(initial.history[springPath].length, 1);
assert.equal(initial.history[springPath][0].mode, 'random');
assert(!initial.history[javaPath]);
assert.equal(initial.exams[javaPath].answers[javaPool[4].id], '답안');
assert.deepEqual(migrate(initial), initial);
assert.equal(score(initial.history[springPath][0]), 33);
const full = createExam('full', springPool, 20, [], '');
let saved = recordExam(initial, springPath, 'full', full);
const wrong = mistakes(
  springPool,
  saved.history[springPath],
  saved.results,
  '1',
);
assert.deepEqual(wrong, [b, c]);
const retry = createExam('wrong', springPool, 20, wrong, '1');
assert.deepEqual(new Set(retry.ids), new Set([b, c]));
assert.deepEqual(retry.answers, {});
saved = recordExam(saved, springPath, 'wrong', retry);
const partial = fixtures.partialRetry(retry, b);
saved = recordExam(saved, springPath, 'wrong', partial);
assert.equal(saved.history[springPath].length, 1);
assert.equal(saved.results[b], false);
const second = fixtures.completedRetry(partial, b, c);
saved = recordExam(saved, springPath, 'wrong', second);
assert.deepEqual(saved, recordExam(saved, springPath, 'wrong', second));
assert.equal(saved.history[springPath].length, 2);
assert.equal(saved.exams[slot(springPath, 'full')], full);
assert.equal(saved.exams[slot(springPath, 'wrong')], undefined);
assert.deepEqual(saved.done, ['s1']);
assert.equal(saved.history[springPath][0].marks[b], false);
const rounds = saved.history[springPath];
assert.deepEqual(mistakes(springPool, rounds, saved.results, 'all'), [b, c]);
assert.deepEqual(mistakes(springPool, rounds, saved.results, 'current'), [c]);
assert.deepEqual(mistakes(springPool, rounds, saved.results, '2'), [c]);
assert.deepEqual(mistakes(javaPool, rounds, saved.results, 'all'), []);
assert.deepEqual(breakdown(springPool, rounds, 'chapter'), [
  { key: 's2', right: 0, total: 2, rate: 0 },
  { key: 's1', right: 2, total: 3, rate: 2 / 3 },
]);
assert.deepEqual(breakdown(springPool, rounds, 'type'), [
  { key: 0, right: 1, total: 3, rate: 1 / 3 },
  { key: 1, right: 1, total: 2, rate: 0.5 },
]);
assert.throws(() => createExam('wrong', javaPool, 20, [], 'current'));
console.log(
  'Full exams, score history, migration, resume, retries and breakdowns verified',
);
assert.deepEqual(recommendations(springPool, rounds), {
  chapters: ['s2', 's1'],
  types: [0, 1],
});
assert.deepEqual(recommendations(springPool, []), { chapters: [], types: [] });
assert.deepEqual(
  recommendations(springPool, [
    { ...old, marks: { [a]: true, [b]: true, [c]: true } },
  ]),
  {
    chapters: [],
    types: [],
  },
);

for (const pool of [springPool, javaPool]) {
  const prefix = pool[0].id[0];
  const scope = { chapters: [prefix + '7', prefix + '9'], types: [1, 3] };
  const options = eligible(pool, scope);
  assert.equal(options.length, 12);
  assert.equal(eligible(pool, { ...scope, chapters: [] }).length, 0);
  assert.equal(eligible(pool, { ...scope, types: [] }).length, 0);
  const tests = Array.from({ length: 30 }, () =>
    customExam(pool, scope, 7, 'random'),
  );
  assert(new Set(tests.map((t) => t.ids.join())).size > 1);

  for (const exam of tests) {
    assert.equal(exam.ids.length, 7);
    assert.equal(new Set(exam.ids).size, 7);
    const picked = options.filter((q) => exam.ids.includes(q.id));
    assert.equal(picked.length, 7);
    assert.deepEqual(
      new Set(picked.map((q) => q.chapter)),
      new Set(scope.chapters),
    );
    assert.deepEqual(new Set(picked.map((q) => q.type)), new Set(scope.types));
    assert.deepEqual(exam.scope, scope);
    assert.equal(exam.mode, 'custom');
  }
  for (const n of [0, 13, 2.5, NaN]) {
    assert.throws(() => customExam(pool, scope, n));
  }

  assert.equal(customExam(pool, scope, 1).ids.length, 1);
  assert.equal(customExam(pool, scope, 12).ids.length, 12);
  const weak = recommendations(pool, [
    { ids: pool.map((q) => q.id), marks: {} },
  ]);
  assert.equal(weak.chapters.length, 3);
  assert.equal(weak.types.length, 2);
  const submitted = {
    ...tests[0],
    marks: Object.fromEntries(tests[0].ids.map((id) => [id, false])),
    end: Date.now(),
  };
  const stored = recordExam({ results: {} }, prefix, 'custom', submitted);
  assert.deepEqual(stored.history[prefix][0].scope, scope);
  assert.equal(stored.history[prefix][0].source, 'random');
}

console.log(
  'Custom recommendations, limits, sampling and saved scope verified',
);
let presets = editPreset(saved, springPath, firstPreset.name, firstPreset);
presets = editPreset(presets, javaPath, javaPreset.name, javaPreset);
presets = editPreset(presets, springPath, secondPreset.name, secondPreset);
presets = migrate(JSON.parse(JSON.stringify(presets)));
assert.deepEqual(presets.presets[springPath], [secondPreset, firstPreset]);
presets = editPreset(presets, springPath, firstPreset.name, {
  ...firstPreset,
  size: 1,
});
assert.equal(presets.presets[springPath].length, 2);
assert.equal(presets.presets[springPath][0].size, 1);
presets = editPreset(presets, springPath, firstPreset.name);
assert.deepEqual(presets.presets[javaPath], [javaPreset]);
assert.deepEqual(presets.presets[springPath], [secondPreset]);
assert.deepEqual(presets.history, saved.history);

for (const pool of [springPool, javaPool]) {
  const scope = {
    chapters: [...new Set(pool.map((q) => q.chapter))],
    types: [0, 1, 2, 3, 4],
  };

  for (const ratio of [0, 0.12, 0.66, 0.96, 1]) {
    for (const size of [10, 20, 30]) {
      const results = Object.fromEntries(
        pool
          .filter(() => Math.random() < ratio)
          .map((q) => [q.id, Math.random() < 0.6]),
      );
      const missed = pool.filter((q) => results[q.id] === false);
      const remaining = candidates(pool, 'unseen', results);

      for (const mode of ['random', 'full', 'custom']) {
        const make = (rule, n) =>
          mode === 'custom'
            ? customExam(pool, scope, n, undefined, rule, results)
            : createExam(mode, pool, n, [], '', rule, results);

        const priority = make('priority', size);
        assert.equal(priority.ids.length, mode === 'full' ? pool.length : size);
        assert.equal(new Set(priority.ids).size, priority.ids.length);
        const limit = Math.min(priority.ids.length, missed.length);
        assert(
          priority.ids.slice(0, limit).every((id) => results[id] === false),
        );
        assert(priority.ids.slice(limit).every((id) => results[id] !== false));

        if (!remaining.length) {
          assert.throws(() => make('unseen', size));
          continue;
        }

        const count = Math.min(size, remaining.length);
        const unseen = make('unseen', mode === 'custom' ? count : size);
        assert.equal(unseen.rule, 'unseen');
        assert.equal(
          unseen.ids.length,
          mode === 'full' ? remaining.length : count,
        );
        assert.equal(new Set(unseen.ids).size, unseen.ids.length);
        assert(unseen.ids.every((id) => results[id] === undefined));
      }
    }
  }
}

console.log(
  'Named course settings, unseen question filtering and wrong answer priority verified',
);
const catalog = [
  { path: springPath, questions: springPool },
  { path: javaPath, questions: javaPool },
];
const snapshot = fixtures.backup(presets, javaPool[0].id);
const when = new Date('2026-12-13T12:00:00.000Z');
const encoded = encodeBackup(snapshot, when);
const decoded = decodeBackup(encoded, catalog);
assert.equal(decoded.exportedAt, when.toISOString());
assert.deepEqual(decoded.data, JSON.parse(JSON.stringify(snapshot)));
assert.equal(encodeBackup(decoded.data, when), encoded);
const blank = decodeBackup(
  encodeBackup({ marks: [], done: [], dark: false, results: {} }),
  catalog,
);
assert.deepEqual(blank.data.history, {});
assert.equal(decoded.data.exams[javaPath].answers[javaPool[4].id], '답안');

for (const input of ['', '[', '{}', 'null', '[]', '{"format":"other"}']) {
  assert.throws(() => decodeBackup(input, catalog));
}
for (const damage of [
  (f) => {
    f.version = 2;
  },
  (f) => {
    f.exportedAt = 'invalid';
  },
  (f) => {
    delete f.data.history;
  },
  (f) => {
    f.data.marks = ['s50'];
  },
  (f) => {
    f.data.done = ['j9', 'j9'];
  },
  (f) => {
    f.data.results[a] = 'false';
  },
  (f) => {
    f.data.history[springPath][0].ids[0] = javaPool[1].id;
  },
  (f) => {
    f.data.history[springPath][0].answers[a] = null;
  },
  (f) => {
    delete f.data.history[springPath][0].marks[a];
  },
  (f) => {
    f.data.exams[javaPath].position = 100;
  },
  (f) => {
    f.data.exams[javaPath].flags.push(a);
  },
  (f) => {
    f.data.exams[javaPath].marks = { [javaPool[4].id]: false };
  },
  (f) => {
    f.data.presets[javaPath][0].size = 1000;
  },
  (f) => {
    f.data.presets[springPath][0].scope.chapters = ['j7'];
  },
  (f) => {
    f.data.presets[javaPath][0].rule = 'unknown';
  },
  (f) => {
    f.data.results = JSON.parse('{"__proto__":{}}');
  },
]) {
  const invalid = JSON.parse(encoded);
  damage(invalid);
  assert.throws(() => decodeBackup(JSON.stringify(invalid), catalog));
}

let storedBook = JSON.stringify(blank.data);
assert.throws(() =>
  replaceBook(
    {
      setItem() {
        throw new Error('QuotaExceededError');
      },
    },
    decoded.data,
  ),
);
assert.equal(storedBook, JSON.stringify(blank.data));
replaceBook(
  {
    setItem(k, v) {
      assert.equal(k, storageKey);
      storedBook = v;
    },
  },
  decoded.data,
);
assert.deepEqual(JSON.parse(storedBook), decoded.data);
console.log(
  'Backup round trip, incomplete grading, invalid files and storage failures verified',
);
const localBook = structuredClone(decoded.data);
const transfer = structuredClone(blank.data);
const firstRound = localBook.history[springPath][0];
localBook.presets[springPath].push(wider);
transfer.history[springPath] = [
  { ...firstRound, start: 2, end: 4 },
  firstRound,
  { ...second, start: 9, end: 15, source: '1' },
];
transfer.history[javaPath] = [
  { ...localBook.exams[javaPath], end: 6, marks: { [javaPool[4].id]: true } },
];
transfer.exams[slot(springPath, 'wrong')] = {
  ...retry,
  start: 22,
  source: '2',
};
transfer.exams[slot(springPath, 'full')] = { ...full, start: 23 };
transfer.done = ['s1', 's7'];
transfer.marks = ['s7', 's8'];
transfer.results = { [a]: false, [javaPool[4].id]: true };
transfer.presets[springPath] = [
  {
    ...wider,
    name: '다른 이름',
    scope: { chapters: ['s8', 's7'], types: [2, 1] },
  },
  firstPreset,
  { ...secondPreset, name: '다른 이름 2' },
];
const importedBook = decodeBackup(encodeBackup(transfer), catalog).data;
const originalState = JSON.stringify([localBook, importedBook]);
const { data: combined, stats } = mergeBooks(localBook, importedBook, catalog);
assert.deepEqual(stats, {
  duplicateRounds: 1,
  duplicatePresets: 2,
  renamed: 1,
  activeConflicts: 1,
});
assert.deepEqual(combined.done, ['s1', 'j10', 's7']);
assert.deepEqual(combined.marks, ['s7', 'j9', 's8']);
assert.equal(combined.dark, true);
assert.equal(combined.results[a], true);
assert.equal(combined.results[javaPool[4].id], true);
assert.equal(combined.history[springPath].length, 4);
assert.equal(combined.history[javaPath].length, 1);
assert.equal(combined.history[springPath][2].source, '1');
assert.equal(combined.history[springPath][3].source, '2');
assert.equal(combined.exams[slot(springPath, 'wrong')].source, '2');
assert.equal(combined.exams[javaPath], undefined);
assert.deepEqual(
  combined.exams[slot(springPath, 'full')],
  localBook.exams[slot(springPath, 'full')],
);
assert.deepEqual(combined.presets[springPath], [
  secondPreset,
  wider,
  { ...firstPreset, name: firstPreset.name + ' (2)' },
]);
assert.deepEqual(combined.presets[javaPath], [javaPreset]);
assert.deepEqual(mergeBooks(combined, importedBook, catalog).data, combined);
assert.deepEqual(mergeBooks(combined, localBook, catalog).data, combined);
assert.deepEqual(decodeBackup(encodeBackup(combined), catalog).data, combined);
assert.equal(JSON.stringify([localBook, importedBook]), originalState);
console.log(
  'Repeated merges, preset conflicts, active exams and round references verified',
);
const allFields = allKeys(catalog);
assert.deepEqual(decoded.selection, allFields);
assert.equal(encodeSelection(snapshot, catalog, allFields, when), encoded);
assert.throws(() => encodeSelection(snapshot, catalog, []));
assert.throws(() => encodeSelection(snapshot, catalog, ['/wrong/done']));
const subset = ['/springboot/marks', '/javaproject/results'];
const limited = JSON.parse(encodeSelection(localBook, catalog, subset));
assert.deepEqual(limited.selection, subset);
assert.deepEqual(limited.data.marks, ['s7']);
assert.deepEqual(limited.data.results, { [javaPool[0].id]: false });
assert.deepEqual(limited.data.done, []);
assert(!('dark' in limited.data));

for (const field of ['history', 'exams', 'presets']) {
  assert.deepEqual(limited.data[field], {});
}
for (const mutate of [
  (f) => f.data.done.push('s7'),
  (f) => f.data.marks.push('j1'),
  (f) => (f.data.results[a] = true),
  (f) => (f.data.dark = true),
  (f) => (f.data.history = localBook.history),
  (f) => f.selection.push('/other/marks'),
  (f) => f.selection.push(f.selection[0]),
  (f) => (f.selection = []),
]) {
  const invalid = structuredClone(limited);
  mutate(invalid);
  assert.throws(() => decodeBackup(JSON.stringify(invalid), catalog));
}
for (const key of allFields) {
  const partial = decodeBackup(
    encodeSelection(localBook, catalog, [key]),
    catalog,
  );
  assert.deepEqual(partial.selection, [key]);

  for (const replace of [true, false]) {
    const plan = mergeBooks(
      importedBook,
      partial.data,
      catalog,
      partial.selection,
      {},
      replace,
    );
    decodeBackup(encodeBackup(plan.data), catalog);

    for (const other of allFields.filter((k) => k !== key)) {
      const pick = (book) =>
        JSON.parse(encodeSelection(book, catalog, [other])).data;

      assert.deepEqual(
        pick(plan.data),
        pick(importedBook),
        key + ' affected ' + other,
      );
    }
  }
}

const erased = mergeBooks(
  localBook,
  blank.data,
  catalog,
  ['/springboot/done'],
  {},
  true,
);
assert.deepEqual(erased.data.done, ['j10']);
assert.deepEqual(erased.data.marks, localBook.marks);
const conflictBook = structuredClone(localBook);
conflictBook.results[a] = false;
conflictBook.results[c] = true;
conflictBook.dark = false;
conflictBook.history[springPath][0].answers[a] = '변경';
conflictBook.exams[javaPath].answers[javaPool[4].id] = '다른 답';
conflictBook.presets[springPath][0].size = 1;
const differences = mergeBooks(localBook, conflictBook, catalog).conflicts;
assert.equal(differences.length, 6);
const preferFile = Object.fromEntries(differences.map((i) => [i.id, 'file']));
const preferLocal = Object.fromEntries(differences.map((i) => [i.id, 'local']));
const remotePlan = mergeBooks(
  localBook,
  conflictBook,
  catalog,
  allFields,
  preferFile,
);
assert.equal(remotePlan.data.dark, false);
assert.deepEqual(remotePlan.data.results, conflictBook.results);
assert.deepEqual(
  remotePlan.data.history[springPath],
  conflictBook.history[springPath],
);
assert.deepEqual(remotePlan.data.exams, conflictBook.exams);
assert.equal(remotePlan.data.presets[springPath].length, 2);
assert.equal(
  remotePlan.data.presets[springPath].find((x) => x.name === secondPreset.name)
    .size,
  1,
);
const localPlan = mergeBooks(
  localBook,
  conflictBook,
  catalog,
  allFields,
  preferLocal,
);
assert.deepEqual(localPlan.data.results, localBook.results);
assert.deepEqual(
  localPlan.data.history[springPath],
  localBook.history[springPath],
);
assert.deepEqual(localPlan.data.presets, localBook.presets);
assert.deepEqual(localPlan.data.exams, localBook.exams);
const mixed = mergeBooks(localBook, conflictBook, catalog, allFields, {
  ['result:' + a]: 'file',
});
assert.equal(mixed.data.results[a], false);
assert.equal(mixed.data.results[c], false);
assert.equal(mixed.data.presets[springPath].length, 3);
assert.equal(mergeBooks(localBook, localBook, catalog).conflicts.length, 0);
const keepPending = mergeBooks(localBook, importedBook, catalog, allFields, {
  'state:/javaprojectrandom:1': 'local',
});
assert.equal(keepPending.data.history[javaPath].length, 0);
assert.deepEqual(keepPending.data.exams[javaPath], localBook.exams[javaPath]);
assert.equal(
  mergeBooks(localBook, importedBook, catalog, [javaPath + '/history'])
    .protectedAttempts.length,
  1,
);
const retryOnly = decodeBackup(
  encodeSelection(importedBook, catalog, [springPath + '/exams']),
  catalog,
);
assert.equal(retryOnly.data.exams[slot(springPath, 'wrong')].source, 'current');
assert.deepEqual(retryOnly.data.history, {});
console.log(
  'Partial exports, all field boundaries, mixed conflict choices and protected attempts verified',
);

const sourceText = (name) =>
  fs.readFileSync('materials/' + name + '.txt', 'utf8');

const newCatalog = catalog.map(({ path, questions: original }, i) => {
  const course = i ? 'java' : 'spring';
  const cases = parseCases(sourceText(course + '-cases'));
  const notes = parseNotes(sourceText(course + '-notes'));
  const pool = [];

  for (const ch of chapters.filter((c) => c.id[0] === course[0])) {
    const blocks = parse(
      ch.id,
      fs.readFileSync('materials/' + ch.id + '.md', 'utf8'),
    );
    assert.deepEqual(
      sections(blocks).flatMap((s) => blocks.slice(s.start, s.end)),
      blocks,
    );
    assert.equal(notes[ch.id].length, topics[ch.id].length);
    assert(notes[ch.id].every((t) => t.length >= 40));
    assert.equal(cases[ch.id].length, 2);
    const variants = predictions(ch.id);
    assert.equal(variants.length, 3);
    assert(new Set(variants.map((q) => q.solution)).size > 1, ch.id);
    pool.push(...original.filter((q) => q.chapter === ch.id), ...variants);

    for (const item of cases[ch.id]) {
      const qs = item.questions;
      assert.deepEqual(
        qs.map((q) => q.type),
        [0, 1, 2, 3, 4],
      );
      assert(!item.code.includes('_____'));
      assert(qs[3].why.trim() && !qs[3].prompt.includes('~'));

      for (const previous of qs) {
        assert.notEqual(practiceQueue(qs, {}, previous)[0].id, previous.id);
      }

      assert(qs[1].code.replaceAll('_____', qs[1].solution) === item.code);
      const grades = { [qs[0].id]: true, [qs[3].id]: true };
      assert(!mastery(qs, grades).passed);
      grades[qs[1].id] = true;
      assert(mastery(qs, grades).passed);
      grades[qs[2].id] = false;
      assert(!mastery(qs, grades).passed);
      pool.push(...qs);
    }
  }

  assert.equal(pool.length, i ? 248 : 276);
  assert.equal(new Set(pool.map((q) => q.id)).size, pool.length);

  for (const q of pool) {
    assert(q.id.startsWith(course[0]) && q.solution.trim() && q.prompt.trim());

    if (q.type === 1) {
      assert(q.code.includes('_____') && !q.code.includes('«'));
    }
    if (q.type === 4) {
      assert(q.code && q.solution.split('\n').length === 3);
    } else {
      assert(
        grade(
          q,
          q.type === 3 && !q.solution.startsWith('/')
            ? q.solution.split('/')[0]
            : q.solution,
        ),
      );
      assert(!grade(q, '___wrong'));
    }
    if (q.options) {
      assert.equal(new Set(q.options).size, 5);
      assert(q.options.includes(q.solution));
      const shuffled = vary(q, 2000);
      assert.deepEqual(shuffled, vary(q, 2000));
      assert.deepEqual(new Set(shuffled.options), new Set(q.options));
      assert(grade(shuffled, q.solution));
    }
  }
  for (const size of [10, 20, 30]) {
    for (let i = 0; i < 100; i++) {
      const ids = draw(pool, size);
      const picked = pool.filter((q) => ids.includes(q.id));
      assert.equal(picked.length, size);
      assert.equal(
        picked.filter((q) => Number(q.chapter.slice(1)) >= 7).length,
        size * 0.7,
      );

      for (let t = 0; t < 5; t++) {
        assert.equal(picked.filter((q) => q.type === t).length, size / 5);
      }

      assert.equal(new Set(ids).size, size);
    }
  }

  const grades = Object.fromEntries(pool.slice(0, 15).map((q) => [q.id, true]));
  const corrected = withGrades(grades, { [pool[0].id]: false });
  const recent = recentIds(corrected, pool[0].chapter);
  assert.equal(recent.size, 10);
  assert(recent.has(pool[0].id));
  const random = createExam('random', pool, 20, [], '', 'recent', corrected);
  assert(random.ids.every((id) => !recent.has(id)));
  const scope = {
    chapters: [...new Set(pool.map((q) => q.chapter))],
    types: [0, 1, 2, 3, 4],
  };
  const custom = customExam(pool, scope, 15, undefined, 'recent', corrected);
  assert(custom.ids.every((id) => !recent.has(id)));
  const queue = practiceQueue(pool, corrected);
  assert.equal(new Set(queue.map((q) => q.id)).size, pool.length);
  assert(!recent.has(queue[0].id));
  return { path, questions: pool };
});
assert.deepEqual(decodeBackup(encoded, newCatalog).data, decoded.data);
const activeNew = createExam(
  'full',
  newCatalog[0].questions,
  20,
  [],
  '',
  'standard',
);
const seedBook = fixtures.withExam(
  localBook,
  slot(springPath, 'full'),
  activeNew,
);
const restoredSeed = decodeBackup(encodeBackup(seedBook), newCatalog).data;
assert.equal(
  restoredSeed.exams[slot(springPath, 'full')].optionSeed,
  activeNew.optionSeed,
);
const resetOne = resetRecords(seedBook, newCatalog, [springPath + '/marks']);
assert.deepEqual(resetOne.marks, ['j9']);
assert.deepEqual(resetOne.history, seedBook.history);
assert.deepEqual(resetOne.results, seedBook.results);
assert.deepEqual(resetOne.exams, seedBook.exams);
const resetAll = resetRecords(
  seedBook,
  newCatalog,
  allFields.filter((k) => k !== 'dark'),
);
assert(resetAll.dark);
assert.equal(
  resetAll.done.length +
    resetAll.marks.length +
    Object.keys(resetAll.results).length,
  0,
);
assert.equal(Object.keys(resetAll.exams).length, 0);
assert.deepEqual(Object.values(resetAll.presets).flat(), []);
assert.deepEqual(Object.values(resetAll.history).flat(), []);
assert.throws(() => resetRecords(seedBook, newCatalog, []));
assert.throws(() => resetRecords(seedBook, newCatalog, ['dark']));
decodeBackup(encodeBackup(resetAll), newCatalog);
console.log(
  '524 questions / 23 standalone guides / 46 concepts / 69 predictions / 600 balanced draws / selective resets verified',
);
// Pin the versioned replay inputs. A new algorithm needs a new id, not a
// changed answer for an existing attempt.
const replayDigest = createHash('sha256');
const expandedCatalog = newCatalog.map(({ path, questions }, i) => {
  const cases = parseCases(sourceText(i ? 'java-cases' : 'spring-cases'));
  const slots = Object.values(cases)
    .flat()
    .flatMap((c) => templates(c.id, c.name))
    .concat(Object.keys(cases).map(traceSlot));
  assert.equal(slots.length, i ? 121 : 132);

  for (const template of slots) {
    const answers = new Set(),
      samples = new Set();

    for (let i = 0; i < 100; i++) {
      const seed = Math.imul(i, 2654435761) >>> 0;
      const q = renderV1(template, seed);
      replayDigest.update(
        JSON.stringify([
          q.id,
          q.code,
          q.prompt,
          q.options,
          q.statements,
          q.solution,
        ]),
      );
      assert(q.code.length && !/undefined|NaN/.test(JSON.stringify(q)), q.id);
      assert(!q.code.includes('«') && !q.code.includes('${on?'));
      assert.deepEqual(resolved([template], [q.id]), [q]);

      if (q.type === 1) {
        assert(q.code.includes('_____'));
      }
      if (q.options) {
        assert.equal(new Set(q.options).size, 5);
        assert(q.options.includes(q.solution));
      }
      if (q.type === 2) {
        const expected = q.statements
          .map((s, j) =>
            q.why.includes(s + ' ') || q.why.endsWith(s) ? 'ㄱㄴㄷ'[j] : '',
          )
          .filter(Boolean);
        assert.equal(expected.join(', '), q.solution, q.id);
      }
      if (q.type !== 4) {
        assert(grade(q, q.solution));
        assert(!grade(q, '987654321'));
      } else {
        assert.equal(q.solution.split('\n').length, 3);
      }

      samples.add(q.code);
      answers.add(q.solution);
    }

    assert(samples.size >= 10, template.id);
    assert(answers.size >= 2, template.id);
    const original = generate([template], {})[0];
    const fresh = generate([template], { [original.id]: false }, original)[0];
    assert.notEqual(original.code, fresh.code, template.id);
  }

  return { path, questions: [...questions, ...slots] };
});
assert.equal(
  replayDigest.digest('hex'),
  '56b4b0ad44eead6a78c42166c317df4bbf1a1bea7a243877c52e6e91235f4813',
  'v1 saved questions must replay unchanged',
);
assert.deepEqual(decodeBackup(encoded, expandedCatalog).data, decoded.data);
let liveBook = structuredClone(blank.data);

for (const { path, questions: pool } of expandedCatalog) {
  const slots = pool.filter((q) => q.dynamic);
  const all = createExam('full', pool, 10, [], '');
  assert.equal(all.ids.length, pool.length);
  assert.equal(
    examQuestions(pool, all).filter((q) => q.dynamic).length,
    slots.length,
  );

  for (const size of [10, 20, 30]) {
    for (const source of [slots, pool]) {
      const random = createExam('random', source, size, [], '');
      const list = examQuestions(pool, random);
      assert.equal(
        list.filter((q) => +q.chapter.slice(1) >= 7).length,
        size * 0.7,
      );

      for (let t = 0; t < 5; t++) {
        assert.equal(list.filter((q) => q.type === t).length, size / 5);
      }

      assert(list.some((q) => q.dynamic));
    }
  }

  const template = slots[0];
  const focused = pool.filter((q) => q.concept === template.concept);
  assert.equal(focused.length, 10);

  for (const prior of focused) {
    assert.notEqual(practiceQueue(focused, {}, prior)[0].type, prior.type);
  }

  const scope = { chapters: [template.chapter], types: [0], live: true };
  const preset = { name: '동적 연습', scope, size: 2, rule: 'standard' };
  liveBook = editPreset(liveBook, path, preset.name, preset);
  const active = customExam(pool, scope, 2);
  const [q] = examQuestions(pool, active);
  active.answers[q.id] = q.options[1];
  liveBook = recordExam(liveBook, path, 'custom', active);
  const corrupt = structuredClone(liveBook);
  corrupt.exams[slot(path, 'custom')].answers[q.id] = '잘못된 보기';
  assert.throws(() => decodeBackup(encodeBackup(corrupt), expandedCatalog));
  const old = generate([template], {})[0];
  const changed = generate([template], { [old.id]: false }, old)[0];
  assert.notEqual(old.id, changed.id);
  assert.notEqual(old.code, changed.code);
  const grades = { [old.id]: false, [changed.id]: true };
  assert.equal(byTemplate(grades)[template.id], false);
  assert(!candidates(slots, 'recent', byTemplate(grades)).includes(template));
  assert(!candidates(slots, 'unseen', byTemplate(grades)).includes(template));
  const finished = {
    ...all,
    end: all.start + 100,
    marks: Object.fromEntries(all.ids.map((id) => [id, !id.includes('~')])),
  };
  liveBook = recordExam(liveBook, path, 'full', finished);
  liveBook.results = withGrades(liveBook.results, grades);
  const history = liveBook.history[path];
  assert.equal(
    breakdown(pool, history, 'type').reduce((n, v) => n + v.total, 0),
    pool.length,
  );
  const missed = mistakes(pool, history, liveBook.results, 'current');
  assert(missed.includes(old.id) && !missed.includes(changed.id));
  const wrongFromExam = mistakes(pool, history, liveBook.results, '1');
  assert.equal(wrongFromExam.length, slots.length);
  assert.deepEqual(
    wrongFromExam,
    mistakes(pool, history, liveBook.results, 'all'),
  );
  const repeat = createExam('wrong', pool, 10, missed, 'current');
  assert.deepEqual(
    examQuestions(pool, repeat).find((q) => q.id === old.id),
    old,
  );
  liveBook = recordExam(liveBook, path, 'wrong', repeat);
}

const liveCopy = decodeBackup(encodeBackup(liveBook), expandedCatalog).data;

for (const { path, questions: pool } of expandedCatalog) {
  for (const mode of ['custom', 'wrong']) {
    const key = slot(path, mode);
    assert.deepEqual(
      examQuestions(pool, liveCopy.exams[key]),
      examQuestions(pool, liveBook.exams[key]),
    );
  }

  const completed = liveCopy.history[path][0];
  assert.deepEqual(
    examQuestions(pool, completed),
    examQuestions(pool, liveBook.history[path][0]),
  );
  const subset = decodeBackup(
    encodeSelection(liveBook, expandedCatalog, [
      path + '/results',
      path + '/presets',
    ]),
    expandedCatalog,
  );
  assert.equal(subset.data.presets[path][0].scope.live, true);
  assert(Object.keys(subset.data.results).every((id) => id[0] === path[1]));
  assert.deepEqual(
    resetRecords(subset.data, expandedCatalog, [path + '/results']).results,
    {},
  );
  const id = completed.ids.find((id) => id.includes('~'));
  const other = { ...liveCopy, results: { [id]: true } };
  const merged = mergeBooks(
    liveCopy,
    other,
    expandedCatalog,
    [path + '/results'],
    {
      ['result:' + id]: 'file',
    },
  );
  assert.equal(merged.conflicts.length, 1);
  assert.equal(merged.data.results[id], true);

  for (const suffix of [
    '',
    '~',
    '~0.25',
    '~4294967296',
    '~01',
    '~-1',
    '~2~3',
  ]) {
    const bad = { ...liveCopy, results: { [baseId(id) + suffix]: false } };
    assert.throws(() => decodeBackup(encodeBackup(bad), expandedCatalog));
  }
}

assert.equal(
  mergeBooks(liveCopy, liveCopy, expandedCatalog).conflicts.length,
  0,
);
console.log(
  '253 dynamic templates / 25,300 cases / saved draws, retries, statistics and selective backups verified',
);
const revised = expandedCatalog.map(({ path, questions }) => {
  const network = parseCases(sourceText('network-cases'), 2).s1;
  const archive =
    path === springPath
      ? [
          ...questions,
          ...network.flatMap((c) => [
            ...c.questions,
            ...templates(c.id, c.name),
          ]),
          { ...traceSlot('s1'), id: 's1-v2-trace' },
        ]
      : questions;
  return { path, questions: archive, active: archive.filter(examinable) };
});
assert.deepEqual(decodeBackup(encodeBackup(liveBook), revised).data, liveCopy);

for (const { path, questions: archive, active } of revised) {
  const full = createExam('full', active, 20, [], '');
  const originals = examQuestions(archive, full);
  const marks = Object.fromEntries(full.ids.map((id) => [id, false]));
  const history = [{ ...full, end: full.start + 1, marks }];
  assert.equal(new Set(full.ids).size, active.length);
  assert.equal(mistakes(active, history, marks, 'all').length, active.length);
  assert(
    !originals.some((q) =>
      /Gradle|IntelliJ|Maven|pom\.xml|프로젝트 생성|JDK 설치/i.test(
        q.prompt + ' ' + q.code,
      ),
    ),
  );
  const identical = createExam(
    'wrong',
    active,
    20,
    full.ids,
    '1',
    'standard',
    marks,
    { history },
  );
  assert.deepEqual(
    identical.orders,
    originalOrders(full.ids, history, 'current'),
  );
  const originalMap = new Map(originals.map((q) => [q.id, q]));

  for (const q of examQuestions(archive, identical)) {
    assert.deepEqual(q, originalMap.get(q.id));
  }

  const ret = createExam(
    'wrong',
    active,
    20,
    full.ids,
    'current',
    'standard',
    marks,
    { variant: true },
  );
  const variants = examQuestions(archive, ret);
  assert.equal(new Set(ret.ids).size, active.length);
  assert(ret.variant);

  const signature = (items) =>
    items
      .map(
        (q) =>
          q.chapter +
          ':' +
          q.type +
          ':' +
          (q.concept || q.series || baseId(q.id)),
      )
      .sort();

  assert.deepEqual(signature(variants), signature(originals));
  let before = originals;

  for (let i = 0; i < 8; i++) {
    const next = resolved(
      archive,
      newVariants(
        active,
        before.map((q) => q.id),
        marks,
      ),
    );

    for (const [j, q] of next.entries()) {
      assert(q.dynamic && !(q.id in marks) && q.id !== before[j].id, q.id);
      assert(
        q.solution &&
          (q.type === 4 || q.why) &&
          !/undefined|NaN|#(KEY|MIN|N|M|OFFSET|DOUBLE)/.test(JSON.stringify(q)),
        q.id,
      );

      if (q.options) {
        assert(
          new Set(q.options).size === 5 && q.options.includes(q.solution),
          JSON.stringify(q),
        );
      }
      if (q.type === 1) {
        assert(q.code.includes('_____'), q.id);
      }
      if (q.type !== 4) {
        assert(grade(q, q.solution) && !grade(q, '???'), q.id);
      }
    }

    before = next;
  }

  ret.answers[variants[0].id] = variants[0].solution;
  let book = recordExam(
    {
      ...structuredClone(blank.data),
      results: marks,
      orders: identical.orders,
    },
    path,
    'wrong',
    ret,
  );

  const recover = () => decodeBackup(encodeBackup(book), revised).data;

  assert.deepEqual(
    examQuestions(archive, recover().exams[slot(path, 'wrong')]),
    variants,
  );
  const finished = {
    ...ret,
    end: ret.start + 100,
    marks: Object.fromEntries(ret.ids.map((id) => [id, true])),
  };
  book = recordExam(book, path, 'wrong', finished);
  book.results = withGrades(book.results, finished.marks);
  const copy = recover();
  assert.deepEqual(examQuestions(archive, copy.history[path][0]), variants);
  assert.deepEqual(
    new Set(mistakes(active, [], copy.results, 'current')),
    new Set(full.ids),
  );
  assert.deepEqual(
    mergeBooks(copy, copy, revised).data.history[path],
    copy.history[path],
  );
  const partial = decodeBackup(
    encodeSelection(copy, revised, [path + '/results']),
    revised,
  ).data;
  assert.equal(
    Object.keys(partial.results).length,
    Object.keys(copy.results).length,
  );
  assert.deepEqual(partial.results, copy.results);
  assert.deepEqual(partial.orders, copy.orders);
  const rid = ret.ids.find((id) => id.includes('~r1:'));
  const incoming = { ...copy, results: { ...copy.results, [rid]: false } };
  const merged = mergeBooks(copy, incoming, revised, [path + '/results'], {
    ['result:' + rid]: 'file',
  });
  assert.equal(merged.conflicts.length, 1);
  assert.equal(merged.data.results[rid], false);
  assert.equal(merged.data.results[baseId(rid)], false);
  const cleared = resetRecords(copy, revised, [path + '/results']);
  assert.deepEqual(cleared.orders ?? {}, {});
  assert.deepEqual(cleared.results, {});
  assert.deepEqual(cleared.history, copy.history);
  assert.throws(() =>
    decodeBackup(
      encodeBackup({ ...book, orders: { [full.ids[0]]: -2 } }),
      revised,
    ),
  );
  console.log(
    path,
    active.length,
    'exact & regenerated retries / backup and history verified',
  );
}

audit(revised.flatMap((c) => c.active));
auditRetries(revised.flatMap((c) => c.active));
checkReader(revised, chapters, topics);
checkGeneration(revised);
checkCore(revised, liveBook);
