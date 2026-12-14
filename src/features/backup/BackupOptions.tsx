import { gradedIds } from '../questions/dynamic';
import { useEffect, useRef } from 'react';
import { backupCourses as courses } from '../courses/catalog';
import {
  categories,
  fields,
  type Conflict,
  type Decisions,
  type Choice,
} from './transfer';
import type { RecordBook } from '../records/useStudy';

export function counts(book: RecordBook, path: string) {
  const course = courses.find((c) => c.path === path)!;
  const ids = gradedIds(course.questions, book.results);
  const chapters = new Set(course.chapters.map((ch) => ch.id));
  return {
    reading: (book.reading?.[path]?.rounds.length ?? 0) + '회독',
    done:
      book.done.filter((id) => chapters.has(id)).length + ' / ' + chapters.size,
    marks: book.marks.filter((id) => chapters.has(id)).length + '개',
    results:
      ids.filter((id) => book.results[id] === false).length +
      ' / ' +
      ids.length,
    history: (book.history?.[path]?.length ?? 0) + '회',
    exams:
      Object.entries(book.exams ?? {}).filter(
        ([k, v]) => v && (k === path || k.startsWith(path + '/')),
      ).length + '건',
    presets: (book.presets?.[path]?.length ?? 0) + '개',
  };
}

function SelectGroup({
  keys,
  selected,
  update,
  label,
}: {
  keys: string[];
  selected: string[];
  update: (keys: string[]) => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const count = keys.filter((k) => selected.includes(k)).length;
  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = count > 0 && count < keys.length;
    }
  }, [count, keys.length]);
  return (
    <label>
      <input
        type="checkbox"
        ref={ref}
        disabled={!keys.length}
        checked={!!keys.length && count === keys.length}
        onChange={(e) =>
          update(
            e.target.checked
              ? [...new Set([...selected, ...keys])]
              : selected.filter((k) => !keys.includes(k)),
          )
        }
      />
      {label}
    </label>
  );
}

export function RecordPicker({
  book,
  available,
  selected,
  update,
  action,
}: {
  book: RecordBook;
  available: string[];
  selected: string[];
  update: (keys: string[]) => void;
  action: string;
}) {
  const columns = courses.map((c) => ({
    name: c.name.split(' ')[0],
    path: c.path,
    values: counts(book, c.path),
    keys: available.filter((k) => k.startsWith(c.path + '/')),
  }));
  const props = { selected, update };

  const toggle = (key: string) =>
    update(
      selected.includes(key)
        ? selected.filter((k) => k !== key)
        : [...selected, key],
    );

  return (
    <fieldset className="record-picker">
      <legend className="sr-only">{action}할 기록</legend>
      <table className="backup-table">
        <thead>
          <tr>
            <th scope="col">
              <SelectGroup {...props} keys={available} label="전체 선택" />
            </th>
            {columns.map((c) => (
              <th key={c.path} scope="col">
                <SelectGroup {...props} keys={c.keys} label={c.name} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {categories.map((field) => (
            <tr key={field}>
              <th scope="row">{fields[field]}</th>
              {columns.map((c) => {
                const key = c.path + '/' + field;
                return (
                  <td key={key}>
                    {available.includes(key) ? (
                      <label>
                        <input
                          type="checkbox"
                          checked={selected.includes(key)}
                          onChange={() => toggle(key)}
                          aria-label={
                            action + ' ' + c.name + ' ' + fields[field]
                          }
                        />
                        {c.values[field]}
                      </label>
                    ) : (
                      <span
                        className="text-muted-foreground"
                        aria-label="파일에 없음">
                        —
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap justify-between items-center gap-2 mt-3 text-sm">
        {available.includes('dark') && (
          <label>
            <input
              type="checkbox"
              checked={selected.includes('dark')}
              onChange={() => toggle('dark')}
            />
            화면 모드 · {book.dark ? '다크' : '라이트'}
          </label>
        )}
        <span className="text-primary font-medium" role="status">
          {selected.length} / {available.length}개 선택
        </span>
      </div>
      <p className="text-sm text-muted-foreground mt-3">
        오답 노트는 오답 수 / 채점한 문제 수로 표시합니다. 정답 기록과 시험에
        작성한 답안도 해당 항목에 포함됩니다.
      </p>
    </fieldset>
  );
}

export function ConflictPicker({
  items,
  decisions,
  update,
}: {
  items: Conflict[];
  decisions: Decisions;
  update: (value: Decisions) => void;
}) {
  function all(choice: Choice) {
    update({
      ...decisions,
      ...Object.fromEntries(items.map((item) => [item.id, choice])),
    });
  }
  if (!items.length) {
    return null;
  }

  return (
    <section className="conflict-picker">
      <h3 className="text-lg font-semibold">충돌한 기록 {items.length}건</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        각 항목에서 남길 기록을 선택하세요.{' '}
        {items.some((i) => i.allowBoth) &&
          '같은 이름의 설정을 둘 다 보관하면 새 이름에 번호가 붙습니다.'}
      </p>
      <div className="flex flex-wrap gap-4 mt-3 text-primary text-sm font-medium">
        <button type="button" onClick={() => all('local')}>
          모두 이 기기
        </button>
        <button type="button" onClick={() => all('file')}>
          모두 백업 파일
        </button>
        <button
          className="text-muted-foreground"
          type="button"
          onClick={() => update({})}>
          기본 선택으로
        </button>
      </div>
      <div className="conflicts">
        {items.map((item) => (
          <fieldset key={item.id}>
            <legend>
              {item.path && (
                <span className="text-primary">
                  {
                    courses
                      .find((c) => c.path === item.path)
                      ?.name.split(' ')[0]
                  }{' '}
                  ·{' '}
                </span>
              )}
              {item.title}
            </legend>
            <div>
              {(['local', 'file', 'both'] as const).map((choice) => {
                if (choice === 'both' && !item.allowBoth) {
                  return null;
                }

                const label =
                  choice === 'local'
                    ? '이 기기'
                    : choice === 'file'
                      ? '백업 파일'
                      : '둘 다 보관';
                return (
                  <label key={choice}>
                    <span>
                      <input
                        type="radio"
                        name={item.id}
                        checked={item.choice === choice}
                        onChange={() =>
                          update({ ...decisions, [item.id]: choice })
                        }
                        aria-label={label}
                      />
                      {label}
                    </span>
                    {choice !== 'both' && <small>{item[choice]}</small>}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>
      <p className="text-sm font-medium text-primary mt-3" aria-live="polite">
        이 기기 {items.filter((i) => i.choice === 'local').length}건 · 백업 파일{' '}
        {items.filter((i) => i.choice === 'file').length}건 · 둘 다{' '}
        {items.filter((i) => i.choice === 'both').length}건
      </p>
    </section>
  );
}
