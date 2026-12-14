import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Download,
  Upload,
  FileJson,
  CircleAlert,
  CircleCheck,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Dialog } from '@/shared/ui/dialog';
import {
  encodeSelection,
  decodeBackup,
  mergeBooks,
  resetRecords,
} from './backup';
import { backupCourses as courses } from '../courses/catalog';
import type { Study, RecordBook } from '../records/useStudy';
import { allKeys, categories, fields, type Decisions } from './transfer';
import { RecordPicker, ConflictPicker, counts } from './BackupOptions';

type Preview = ReturnType<typeof decodeBackup> & { filename: string };

const keys = allKeys(courses);
const learningKeys = keys.filter((k) => k !== 'dark');

function Summary({
  book,
  incoming,
  selected,
}: {
  book: RecordBook;
  incoming: RecordBook;
  selected: string[];
}) {
  const stats = courses.map((c) => ({
    course: c,
    before: counts(book, c.path),
    after: counts(incoming, c.path),
  }));
  return (
    <>
      {selected.some((k) => k !== 'dark') && (
        <table className="backup-table">
          <caption className="sr-only">복원 전후 과목별 기록</caption>
          <thead>
            <tr>
              <th scope="col">학습 항목</th>
              {courses.map((c) => (
                <th scope="col" key={c.path}>
                  {c.name.split(' ')[0]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories
              .filter((field) =>
                courses.some((c) => selected.includes(c.path + '/' + field)),
              )
              .map((field) => (
                <tr key={field}>
                  <th scope="row">{fields[field]}</th>
                  {stats.map(({ course, before, after }) => (
                    <td key={course.path}>
                      {selected.includes(course.path + '/' + field) ? (
                        <span className="backup-diff">
                          <span>{before[field]}</span>
                          <ArrowRight aria-label="복원 후" size={13} />
                          <strong>{after[field]}</strong>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">유지</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      )}
      {selected.includes('dark') && (
        <p className="mt-3 text-sm">
          화면 모드 · {book.dark ? '다크' : '라이트'} →{' '}
          <strong className="text-primary">
            {incoming.dark ? '다크' : '라이트'}
          </strong>
        </p>
      )}
    </>
  );
}

export function Backup({ study }: { study: Study }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview>();
  const [confirmation, confirm] = useState<RecordBook>();
  const [undo, setUndo] = useState<{
    before: RecordBook;
    after: RecordBook;
    reset?: boolean;
  }>();
  const [resetKeys, setResetKeys] = useState<string[]>([]);
  const [resetTarget, askReset] = useState<RecordBook>();
  const [resetOpen, setResetOpen] = useState(
    () => window.location.hash === '#reset',
  );
  const [busy, loading] = useState(false);
  const [dragging, drag] = useState(false);
  const [error, fail] = useState('');
  const [notice, notify] = useState('');
  const current = study.book;
  const [merge, setMerge] = useState(true);
  const [exportKeys, setExportKeys] = useState(keys);
  const [selected, select] = useState<string[]>([]);
  const [decisions, decide] = useState<Decisions>({});
  useEffect(() => {
    decide({});
  }, [current]);
  const plan = useMemo(
    () =>
      preview &&
      mergeBooks(current, preview.data, courses, selected, decisions, !merge),
    [current, preview, selected, decisions, merge],
  );
  const next = plan?.data;
  const comparison = useRef<HTMLDivElement>(null);
  const errorText = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (preview) {
      comparison.current?.scrollIntoView({ block: 'start' });
    }
  }, [preview]);
  useEffect(() => {
    if (error) {
      errorText.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [error]);

  function download(selection: string[]) {
    fail('');

    try {
      const now = new Date();
      const data = encodeSelection(current, courses, selection, now);
      const url = URL.createObjectURL(
        new Blob([data], { type: 'application/json;charset=utf-8' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download =
        'SpringBoot-Final-' +
        now
          .toISOString()
          .replaceAll(':', '-')
          .replace(/\.\d+Z$/, 'Z') +
        '.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      notify('다운로드를 요청했습니다. 브라우저의 다운로드 목록을 확인하세요.');
    } catch {
      fail(
        '파일을 내보내지 못했습니다. 브라우저의 다운로드 설정을 확인하세요.',
      );
    }
  }

  async function read(files: FileList | null) {
    if (!files?.length || busy) {
      return;
    }

    const file = files[0];
    setPreview(undefined);
    fail('');

    if (!undo || undo.after !== current) {
      notify('');
    }

    loading(true);

    try {
      if (files.length !== 1) {
        throw new Error('백업 파일을 한 개만 선택하세요.');
      }
      if (file.size > 32 * 1024 * 1024) {
        throw new Error('32MB 이하의 JSON 백업 파일을 선택하세요.');
      }

      const parsed = decodeBackup(await file.text(), courses);
      setMerge(true);
      select(parsed.selection);
      decide({});
      setPreview({ ...parsed, filename: file.name });
    } catch (err) {
      fail(
        err instanceof Error && !(err instanceof DOMException)
          ? err.message
          : '파일을 열지 못했습니다. 기기에 저장한 파일을 다시 선택하세요.',
      );
    } finally {
      loading(false);
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    drag(false);
    void read(event.dataTransfer.files);
  }

  function restore() {
    confirm(undefined);

    if (!next || !selected.length) {
      return;
    }
    if (confirmation !== current) {
      fail('다른 창에서 기록이 바뀌었습니다. 비교 내용을 다시 확인하세요.');
      return;
    }
    if (!study.restore(next)) {
      fail(
        '기록을 저장하지 못했습니다. 현재 기록은 유지됩니다. 브라우저의 저장 권한과 여유 공간을 확인하세요.',
      );
      return;
    }

    setUndo({ before: current, after: next });
    setPreview(undefined);
    fail('');
    notify(
      (merge ? '선택한 기록을 병합했습니다.' : '선택한 기록을 덮어썼습니다.') +
        ' 이 화면에서 다른 변경을 하기 전까지 되돌릴 수 있습니다.',
    );
    window.scrollTo(0, 0);
  }

  function reset() {
    askReset(undefined);

    if (!resetTarget || !resetKeys.length) {
      return;
    }
    if (resetTarget !== current) {
      fail('다른 창에서 기록이 바뀌었습니다. 초기화할 항목을 다시 확인하세요.');
      return;
    }

    const after = resetRecords(current, courses, resetKeys);

    if (!study.restore(after)) {
      fail('초기화하지 못했습니다. 브라우저 저장 권한을 확인하세요.');
      return;
    }

    setUndo({ before: current, after, reset: true });
    setResetKeys([]);
    setResetOpen(false);
    setPreview(undefined);
    fail('');
    notify(
      '선택한 학습 기록을 초기화했습니다. 페이지를 떠나거나 다른 기록을 변경하기 전까지 되돌릴 수 있습니다.',
    );
    window.scrollTo(0, 0);
  }

  function revert() {
    if (!undo || undo.after !== current) {
      return;
    }
    if (!study.restore(undo.before)) {
      fail(
        '이전 기록을 저장하지 못했습니다. 저장 공간을 확인하고 다시 시도하세요.',
      );
      return;
    }

    fail('');
    setUndo(undefined);
    notify(
      undo.reset
        ? '초기화 전의 학습 기록을 복구했습니다.'
        : '복원하기 전의 기록으로 돌아갔습니다.',
    );
  }

  return (
    <main className="wrap page max-w-[820px] backup-page">
      <nav className="crumbs" aria-label="현재 위치">
        <Link to="/">홈</Link>
        <ChevronRight size={14} />
        백업 및 복원
      </nav>
      <div className="backup-heading">
        <h1>학습 기록 백업 및 복원</h1>
        <div className="flex gap-4">
          <a
            className="text-sm font-medium text-primary hover:underline"
            href="#restore">
            파일에서 복원 ↓
          </a>
          <a
            href="#reset"
            className="text-sm font-medium text-primary hover:underline"
            onClick={() => setResetOpen(true)}>
            학습 기록 초기화 ↓
          </a>
        </div>
      </div>
      <p className="mt-2 mb-6 text-muted-foreground">
        과목별로 옮길 기록을 고르고 다른 기기에서 이어서 공부하세요.
      </p>
      {(notice || undo?.after === current) && (
        <div className="backup-status mb-5" role="status">
          <CircleCheck size={19} />
          <p>{notice}</p>
          {undo?.after === current && (
            <Button variant="outline" size="sm" onClick={revert}>
              <RotateCcw />
              {undo.reset ? '초기화 취소' : '복원 취소'}
            </Button>
          )}
        </div>
      )}
      <Card className="report">
        <div className="backup-heading">
          <h2>이 기기의 기록</h2>
          <Button
            disabled={!exportKeys.length}
            onClick={() => download(exportKeys)}>
            <Download />
            JSON 내보내기
          </Button>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          백업할 항목을 선택하세요. 과목 이름을 누르면 해당 과목 전체를
          선택하거나 해제합니다.
        </p>
        <RecordPicker
          book={current}
          available={keys}
          selected={exportKeys}
          update={setExportKeys}
          action="백업"
        />
      </Card>
      <Card id="restore" className="report mt-5">
        <h2>파일에서 복원</h2>
        <p className="mt-2 mb-5 text-sm text-muted-foreground">
          다른 기기에서 이 페이지를 열고 백업 파일을 선택하세요. 모든 처리는
          브라우저 안에서 이루어집니다.
        </p>
        <input
          ref={input}
          hidden
          type="file"
          accept=".json,application/json"
          aria-label="JSON 백업 파일"
          onChange={(e) => {
            void read(e.currentTarget.files);
            e.currentTarget.value = '';
          }}
        />
        {preview && plan && next ? (
          <div ref={comparison}>
            <div className="backup-file">
              <FileJson className="text-primary" size={26} />
              <div className="min-w-0 grow">
                <strong>{preview.filename}</strong>
                <p className="text-sm text-muted-foreground">
                  {new Date(preview.exportedAt).toLocaleString('ko-KR')} 백업
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => input.current?.click()}>
                파일 변경
              </Button>
            </div>
            <h3 className="mt-6 text-lg font-semibold">복원할 기록</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              아래 수치는 파일에 담긴 기록입니다. 선택하지 않은 항목은 이 기기에
              그대로 남습니다.
            </p>
            <RecordPicker
              book={preview.data}
              available={preview.selection}
              selected={selected}
              update={select}
              action="복원"
            />
            <h3 className="mt-6 text-lg font-semibold">복원 방식</h3>
            <div className="rule-buttons" role="group" aria-label="복원 방식">
              <button
                type="button"
                aria-pressed={merge}
                onClick={() => setMerge(true)}>
                병합
              </button>
              <button
                type="button"
                aria-pressed={!merge}
                onClick={() => setMerge(false)}>
                덮어쓰기
              </button>
            </div>
            {merge ? (
              <>
                <p className="text-sm leading-relaxed">
                  선택한 진도와 북마크는 합칩니다. 과목별로 시작 시각이 같은
                  회독은 하나로 합치고, 읽기 위치와 이해도, 확인 문제 답변이
                  다르면 직접 고를 수 있습니다. 같은 과목에서 시험 종류와 시작
                  시각이 같은 회차, 출제 조건이 같은 맞춤 설정은 하나만
                  남깁니다.
                </p>
                <p className="mt-2 text-sm font-medium text-primary">
                  중복 제외 · 모의고사 {plan.stats.duplicateRounds}회 · 맞춤
                  설정 {plan.stats.duplicatePresets}개
                </p>
                <ConflictPicker
                  items={plan.conflicts}
                  decisions={decisions}
                  update={decide}
                />
              </>
            ) : (
              <p className="text-sm leading-relaxed">
                선택한 항목을 파일 내용으로 교체합니다. 선택한 항목의 파일
                기록이 비어 있으면 해당 항목의 기존 기록도 지워집니다.
              </p>
            )}
            {plan.protectedAttempts.length > 0 && (
              <p className="mt-4 text-sm" role="status">
                {plan.protectedAttempts.join(', ')}에 같은 시험이 있어 선택하지
                않은 이 기기의 기록을 유지합니다. 완료한 시험과 진행 중 시험을
                모두 선택하면 두 상태를 함께 비교할 수 있습니다.
              </p>
            )}
            <h3 className="mt-6 text-lg font-semibold">복원 미리보기</h3>
            {selected.length ? (
              <>
                <p className="mt-1 text-sm text-muted-foreground">
                  현재 기록 →{' '}
                  <span className="text-primary">
                    {merge ? '병합 후' : '덮어쓰기 후'}
                  </span>
                </p>
                <Summary book={current} incoming={next} selected={selected} />
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                복원할 항목을 하나 이상 선택하세요.
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setPreview(undefined);
                  fail('');
                }}>
                취소
              </Button>
              <Button
                disabled={!selected.length}
                onClick={() => confirm(current)}>
                <Upload />
                복원하기
              </Button>
            </div>
          </div>
        ) : (
          <button
            className={'drop-area' + (dragging ? ' dragging' : '')}
            disabled={busy}
            onClick={() => input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              drag(true);
            }}
            onDragLeave={() => drag(false)}
            onDrop={drop}>
            <Upload size={24} />
            <strong>{busy ? '파일 확인 중…' : 'JSON 파일 선택'}</strong>
            <span>파일을 여기로 끌어와도 됩니다.</span>
          </button>
        )}
        {error && (
          <p
            ref={errorText}
            role="alert"
            className="mt-4 flex gap-2 text-sm text-red-600 dark:text-red-400">
            <CircleAlert size={18} className="shrink-0" />
            {error}
          </p>
        )}
      </Card>
      <Card id="reset" className="report mt-5">
        <div className="backup-heading">
          <h2>학습 기록 초기화</h2>
          <Button
            variant="outline"
            aria-expanded={resetOpen}
            onClick={() => setResetOpen((v) => !v)}>
            {resetOpen ? '접기' : '초기화 범위 선택'}
          </Button>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          이 브라우저에서 선택한 기록만 지웁니다. 화면 모드와 이미 내려받은 백업
          파일은 유지됩니다.
        </p>
        {resetOpen && (
          <>
            <RecordPicker
              action="초기화"
              available={learningKeys}
              book={current}
              selected={resetKeys}
              update={setResetKeys}
            />
            <p className="mt-3 text-sm text-muted-foreground">
              오답 노트를 초기화하면 정답 기록과 개념 숙달도도 초기화됩니다.
              회차별 성적은 완료한 시험을 지울 때 초기화됩니다.
            </p>
            <div className="flex flex-wrap gap-2 justify-end mt-5">
              <Button variant="outline" onClick={() => download(keys)}>
                <Download />
                전체 백업
              </Button>
              <Button
                className="bg-red-600 text-white"
                disabled={!resetKeys.length}
                onClick={() => askReset(current)}>
                선택 항목 초기화
              </Button>
            </div>
          </>
        )}
      </Card>
      {resetTarget && (
        <Dialog
          title="선택한 기록을 초기화할까요?"
          onClose={() => askReset(undefined)}>
          <div className="p-6 overflow-auto">
            <p>아래 {resetKeys.length}개 항목의 기존 기록을 삭제합니다.</p>
            <ul className="space-y-3 my-5">
              {courses.map((c) => {
                const selected = categories.filter((f) =>
                  resetKeys.includes(c.path + '/' + f),
                );
                return (
                  selected.length > 0 && (
                    <li key={c.path}>
                      <strong>{c.name}</strong>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {selected
                          .map(
                            (f) => fields[f] + ' ' + counts(current, c.path)[f],
                          )
                          .join(' · ')}
                      </p>
                    </li>
                  )
                );
              })}
            </ul>
            <p className="text-sm">
              페이지를 떠나거나 새로고침하면 취소할 수 없습니다.
            </p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => download(keys)}>
              <Download />
              현재 기록 전체 내보내기
            </Button>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => askReset(undefined)}>
                취소
              </Button>
              <Button className="bg-red-600 text-white" onClick={reset}>
                초기화하기
              </Button>
            </div>
          </div>
        </Dialog>
      )}
      {preview && confirmation && (
        <Dialog
          title={merge ? '학습 기록을 병합할까요?' : '현재 기록을 덮어쓸까요?'}
          onClose={() => confirm(undefined)}>
          <div className="p-6 leading-relaxed overflow-auto">
            <p className="wrap-anywhere">
              <strong>{preview.filename}</strong> 파일을 사용합니다. 선택한{' '}
              {selected.length}개 항목을 {merge ? '병합합니다.' : '덮어씁니다.'}{' '}
              나머지 기록은 유지됩니다.
            </p>
            <ul className="mt-3 text-sm space-y-2 text-muted-foreground">
              {courses.map((c) => {
                const list = categories.filter((f) =>
                  selected.includes(c.path + '/' + f),
                );
                return (
                  list.length > 0 && (
                    <li key={c.path}>
                      <strong>{c.name.split(' ')[0]}</strong> ·{' '}
                      {list.map((f) => fields[f]).join(', ')}
                    </li>
                  )
                );
              })}
              {selected.includes('dark') && (
                <li>화면 모드 · {next?.dark ? '다크' : '라이트'}</li>
              )}
            </ul>
            {merge && !!plan?.conflicts.length && (
              <p className="mt-3 text-sm">
                충돌 {plan.conflicts.length}건은 미리보기에서 선택한 기록을
                적용합니다.
              </p>
            )}
            {!merge && (
              <p className="mt-3 text-sm">
                선택한 항목 중 파일에 없는 기존 기록은 삭제됩니다.
              </p>
            )}
            <Button
              className="my-4"
              variant="outline"
              onClick={() => download(keys)}>
              <Download />
              현재 기록 전체 내보내기
            </Button>
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="outline" onClick={() => confirm(undefined)}>
                취소
              </Button>
              <Button onClick={restore}>
                {merge ? '병합하고 복원' : '교체하고 복원'}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </main>
  );
}
