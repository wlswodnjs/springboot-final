import { checkReadings } from './reading.ts';
import { lookup, replay } from '../questions/dynamic.ts';
import { allKeys, mergeBooks, type Catalog } from './transfer.ts';
import type { RecordBook } from '../records/useStudy';
import type { Question } from '../questions/guide';
import { modes, rules, slot, type Mode, type Scope } from '../exams/exam.ts';

type Dict = Record<string, unknown>;

const empty: RecordBook = { marks: [], done: [], results: {}, dark: false };

export { mergeBooks };
const format = 'springboot-final';
const version = 1;

export function encodeBackup(book: RecordBook, now = new Date()) {
  const {
    marks,
    done,
    results,
    dark,
    exams = {},
    history = {},
    presets = {},
  } = book;
  return JSON.stringify({
    format,
    version,
    exportedAt: now.toISOString(),
    data: {
      marks,
      done,
      results,
      dark,
      exams,
      history,
      presets,
      orders: book.orders,
      reading: book.reading ?? {},
    },
  });
}

function object(value: unknown): value is Dict {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function valid(
  condition: unknown,
  message = '백업 데이터가 손상되었거나 필요한 항목이 없습니다.',
): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function only(value: unknown, keys: string[]): asserts value is Dict {
  const accepted = new Set(keys);
  valid(object(value) && Object.keys(value).every((key) => accepted.has(key)));
}

function unique(
  value: unknown,
  allowed: Set<string>,
): asserts value is string[] {
  valid(
    Array.isArray(value) &&
      value.every((key) => typeof key === 'string' && allowed.has(key)) &&
      new Set(value).size === value.length,
    '단원 또는 문제 목록이 현재 교재와 맞지 않습니다.',
  );
}

function checkScope(scope: unknown, pool: Question[]): asserts scope is Scope {
  only(scope, ['chapters', 'types', 'live']);
  valid(scope.live === undefined || scope.live === true);
  unique(scope.chapters, new Set(pool.map((q) => q.chapter)));
  const types = new Set(pool.map((q) => q.type));
  valid(
    scope.chapters.length &&
      Array.isArray(scope.types) &&
      scope.types.length &&
      scope.types.every((t) => types.has(t)) &&
      new Set(scope.types).size === scope.types.length,
    '출제 범위와 문제 유형을 확인할 수 없습니다.',
  );
}

function inScope(q: Question, scope: Scope) {
  return (
    (!scope.live || !!q.dynamic) &&
    scope.chapters.includes(q.chapter) &&
    scope.types.includes(q.type)
  );
}

function timestamp(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 8640000000000000
  );
}

function checkOrders(value: unknown, ids: string[]) {
  if (value === undefined) {
    return;
  }

  only(
    value,
    ids.filter((id) => !id.includes('~')),
  );
  valid(
    Object.values(value).every(
      (v) =>
        typeof v === 'number' &&
        Number.isSafeInteger(v) &&
        v >= 0 &&
        v < 4294967296,
    ),
  );
}

function checkExam(value: unknown, pool: Question[], activeMode?: Mode) {
  only(value, [
    'mode',
    'source',
    'optionSeed',
    'variant',
    'orders',
    'scope',
    'rule',
    'ids',
    'flags',
    'position',
    'answers',
    'marks',
    'start',
    'end',
  ]);
  valid(
    value.optionSeed === undefined ||
      (typeof value.optionSeed === 'number' &&
        Number.isSafeInteger(value.optionSeed) &&
        value.optionSeed >= 0 &&
        value.optionSeed < 4294967296),
  );
  const {
    mode,
    source,
    scope,
    rule,
    ids,
    flags,
    position,
    answers,
    marks,
    start,
    end,
  } = value;
  valid(
    typeof mode === 'string' &&
      Object.hasOwn(modes, mode) &&
      (!activeMode || mode === activeMode),
  );
  valid(
    value.variant === undefined || (mode === 'wrong' && value.variant === true),
  );
  valid(
    rule === undefined ||
      (typeof rule === 'string' && Object.hasOwn(rules, rule)),
  );
  valid(source === undefined || typeof source === 'string');
  const bank = new Map(pool.map((q) => [q.id, q]));
  valid(Array.isArray(ids));
  const questions = new Map<string, Question>();

  for (const id of ids) {
    const item = typeof id === 'string' && lookup(bank, id);
    valid(item, '단원 또는 문제 목록이 현재 교재와 맞지 않습니다.');
    questions.set(id, id.includes('~h1:') ? replay(bank, id) : item);
  }

  unique(ids, new Set(questions.keys()));

  if (value.variant) {
    valid(ids.every((id) => id.includes('~')));
  }

  valid(
    ids.length &&
      typeof position === 'number' &&
      Number.isInteger(position) &&
      position >= 0 &&
      position < ids.length,
  );
  unique(flags, new Set(ids));
  checkOrders(value.orders, ids);

  if (mode === 'custom') {
    checkScope(scope, pool);
    valid(ids.every((id) => inScope(questions.get(id)!, scope)));
  } else {
    valid(scope === undefined);
  }

  only(answers, ids);
  only(marks, ids);
  valid(
    Object.values(answers).every((v) => typeof v === 'string') &&
      Object.values(marks).every((v) => typeof v === 'boolean'),
    '모의고사 답안 또는 채점 기록이 올바르지 않습니다.',
  );

  for (const [id, answer] of Object.entries(answers)) {
    if (!answer || !id.includes('~')) {
      continue;
    }

    const options = replay(bank, id).options;
    valid(
      !options || options.includes(String(answer)),
      '동적 문제의 보기와 저장된 답안이 맞지 않습니다.',
    );
  }

  valid(timestamp(start));

  if (end === undefined) {
    valid(activeMode && !Object.keys(marks).length);
  } else {
    valid(timestamp(end));
    const pending = ids.filter((id) => marks[id] === undefined);
    valid(
      activeMode
        ? pending.length > 0 &&
            pending.every(
              (id) =>
                questions.get(id)!.type === 4 &&
                (answers[id] as string | undefined)?.trim(),
            )
        : !pending.length,
      '모의고사의 완료 상태와 채점 기록이 일치하지 않습니다.',
    );
  }
}

function checkBook(
  data: unknown,
  catalog: Catalog,
): asserts data is RecordBook {
  only(data, [
    'marks',
    'done',
    'results',
    'dark',
    'exams',
    'history',
    'presets',
    'orders',
    'reading',
  ]);
  checkReadings(data.reading, catalog);
  const { marks, done, results, dark, exams, history, presets } = data;
  const all = catalog.flatMap((c) => c.questions);
  const chapters = new Set(all.map((q) => q.chapter));
  unique(marks, chapters);
  unique(done, chapters);
  valid(typeof dark === 'boolean');
  const bank = new Map(all.map((q) => [q.id, q]));
  valid(
    object(results) &&
      Object.keys(results).every(
        (id) => lookup(bank, id) && (!id.includes('~h1:') || replay(bank, id)),
      ),
  );
  valid(
    Object.values(results).every((v) => typeof v === 'boolean'),
    '문제별 정오답 기록을 읽을 수 없습니다.',
  );
  checkOrders(
    data.orders,
    Object.keys(results).filter((id) => results[id] === false),
  );
  const paths = catalog.map((c) => c.path);
  const kinds = Object.keys(modes) as Mode[];
  only(
    exams,
    paths.flatMap((path) => kinds.map((k) => slot(path, k))),
  );
  only(history, paths);
  only(presets, paths);

  for (const { path, questions } of catalog) {
    const rounds = history[path] === undefined ? [] : history[path];
    valid(Array.isArray(rounds));

    for (const round of rounds) {
      checkExam(round, questions);
    }
    for (const kind of kinds) {
      const exam = exams[slot(path, kind)];

      if (exam !== undefined) {
        checkExam(exam, questions, kind);
        valid(
          !rounds.some(
            (r) => r.start === (exam as Dict).start && r.mode === kind,
          ),
          '완료된 시험이 진행 중인 시험과 중복됩니다.',
        );
      }
    }

    const saved = presets[path] === undefined ? [] : presets[path];
    valid(Array.isArray(saved));
    const names = new Set<string>();

    for (const item of saved) {
      only(item, ['name', 'scope', 'size', 'rule']);
      const { name, scope, size, rule } = item;
      valid(
        typeof name === 'string' &&
          name.trim() &&
          name.length <= 50 &&
          !names.has(name),
        '맞춤 설정의 이름이 없거나 중복됩니다.',
      );
      names.add(name);
      checkScope(scope, questions);
      valid(
        typeof rule === 'string' &&
          Object.hasOwn(rules, rule) &&
          typeof size === 'number' &&
          Number.isInteger(size) &&
          size > 0 &&
          size <= questions.filter((q) => inScope(q, scope)).length,
        '맞춤 설정의 문항 수 또는 출제 방식이 올바르지 않습니다.',
      );
    }
  }
}

export function resetRecords(
  book: RecordBook,
  catalog: Catalog,
  selected: string[],
) {
  unique(selected, new Set(allKeys(catalog).filter((k) => k !== 'dark')));
  valid(selected.length, '초기화할 항목을 선택하세요.');
  return mergeBooks(book, empty, catalog, selected, {}, true).data;
}

export function encodeSelection(
  book: RecordBook,
  catalog: Catalog,
  selection: string[],
  now = new Date(),
) {
  const keys = allKeys(catalog);
  unique(selection, new Set(keys));
  valid(selection.length, '내보낼 학습 항목을 선택하세요.');

  if (selection.length === keys.length) {
    return encodeBackup(book, now);
  }

  const { data } = mergeBooks(empty, book, catalog, selection, {}, true);
  return JSON.stringify({
    format,
    version: 2,
    exportedAt: now.toISOString(),
    selection,
    data: { ...data, dark: selection.includes('dark') ? data.dark : undefined },
  });
}

export function decodeBackup(text: string, catalog: Catalog) {
  let file: unknown;

  try {
    file = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error(
      'JSON 파일을 읽을 수 없습니다. 파일이 손상되지 않았는지 확인하세요.',
    );
  }

  valid(
    object(file) && file.format === format,
    'SpringBoot-Final에서 내보낸 백업 파일을 선택하세요.',
  );
  valid(
    file.version === version || file.version === 2,
    '이 버전의 백업을 지원하지 않습니다. 같은 버전의 앱에서 복원하세요.',
  );
  const partial = file.version === 2;
  only(file, [
    'format',
    'version',
    'exportedAt',
    'data',
    ...(partial ? ['selection'] : []),
  ]);
  const { exportedAt } = file;
  // Full backups made before the reader cannot replace its history.
  const includesReading =
    object(file.data) && Object.hasOwn(file.data, 'reading');
  const selection = partial
    ? file.selection
    : allKeys(catalog).filter(
        (k) => includesReading || !k.endsWith('/reading'),
      );
  unique(selection, new Set(allKeys(catalog)));
  valid(selection.length, '백업에 선택된 항목이 없습니다.');
  let data = file.data;

  if (!selection.includes('dark')) {
    valid(object(data) && !Object.hasOwn(data, 'dark'));
    data = { ...data, dark: false };
  }

  valid(
    typeof exportedAt === 'string' &&
      Number.isFinite(Date.parse(exportedAt)) &&
      new Date(exportedAt).toISOString() === exportedAt,
  );
  checkBook(data, catalog);

  if (data.reading && Object.keys(data.reading).length === 0) {
    delete data.reading;
  }

  valid(
    Object.keys(data.reading ?? {}).every((path) =>
      selection.includes(path + '/reading'),
    ),
    '선택 범위 밖의 전체 흐름 학습 기록이 있습니다.',
  );

  if (partial) {
    const filtered = mergeBooks(empty, data, catalog, selection, {}, true).data;
    valid(
      filtered.done.length === data.done.length &&
        filtered.marks.length === data.marks.length &&
        Object.keys(filtered.results).length ===
          Object.keys(data.results).length &&
        [data.history, data.presets, data.exams].every((group, i) =>
          Object.keys(group!).every((k) =>
            Object.hasOwn(
              [filtered.history, filtered.presets, filtered.exams][i]!,
              k,
            ),
          ),
        ),
      '파일의 선택 범위와 실제 기록이 일치하지 않습니다.',
    );
    return { exportedAt, data: filtered, selection };
  }

  return { exportedAt, data, selection };
}
