import { Review, clock } from './Review';
import { ScopeInfo } from './CustomExam';
import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Flag, Timer } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Dialog } from '@/shared/ui/dialog';
import { Progress } from '@/shared/ui/progress';
import { examQuestions, modes, complete, type Exam } from './exam';
import { grade, types } from '../questions/guide';
import { Fields } from '../questions/QuestionFields';
import { Crumbs, type Props } from '../courses/CourseNav';

type ExamProps = Props & { exam: Exam };

function Elapsed({ start }: { start: number }) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const id = window.setInterval(() => set(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="flex items-center gap-2 tabular-nums">
      <Timer size={17} />
      {clock(now - start)}
    </span>
  );
}

export function Attempt({ course, exam, study }: ExamProps) {
  const [dialog, show] = useState<'submit' | 'reset'>();
  const { ids, answers, position, flags, marks } = exam;
  const list = useMemo(
    () => examQuestions(course.archive, exam),
    [course, exam.ids, exam.optionSeed, exam.orders],
  );
  const q = list[position],
    marked = flags.includes(q.id);
  const filled = ids.filter((id) => answers[id]?.trim()).length;
  const pending = list.filter((q) => q.type === 4 && marks[q.id] === undefined);
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(Math.floor(position / 20));

  function update(data: Partial<Exam>, move = false) {
    const next = { ...exam, ...data };
    study.saveExam(course.path, exam.mode, next);

    if (complete(next)) {
      navigate(
        course.path +
          '/history/' +
          ((study.history?.[course.path]?.length ?? 0) + 1),
        {
          replace: true,
        },
      );
    }
    if (move) {
      window.scrollTo(0, 0);
    }
  }

  function submit() {
    const auto: Record<string, boolean> = {};

    for (const item of list) {
      const answer = answers[item.id] || '';

      if (!answer.trim()) {
        auto[item.id] = false;
      } else if (item.type !== 4) {
        auto[item.id] = grade(item, answer);
      }
    }

    show(undefined);
    update({ end: Date.now(), marks: auto }, true);
  }

  function jump(i: number) {
    setSheet(Math.floor(i / 20));
    update({ position: i }, true);
  }

  return (
    <main
      className={
        'wrap page ' + (exam.end ? 'max-w-[820px]' : 'max-w-[1080px]')
      }>
      <Crumbs course={course} title="모의고사" />
      <div className="mb-6 flex items-center justify-between gap-2">
        <h1>{!exam.end ? modes[exam.mode] : '서술형 채점'}</h1>
        {!exam.end ? (
          <Elapsed start={exam.start} />
        ) : (
          <span>{pending.length}문항 남음</span>
        )}
      </div>
      <ScopeInfo exam={exam} course={course} />
      {exam.mode === 'wrong' && (
        <div className="mb-4 flex flex-wrap gap-2 items-center justify-between text-sm">
          <strong>{exam.variant ? '새 동적 문제' : '원래 문제 그대로'}</strong>
          {!exam.end && (
            <Link
              className="text-primary"
              to={
                course.path +
                '/exam?mode=wrong&configure=1&source=' +
                exam.source
              }>
              복습 방식 변경
            </Link>
          )}
        </div>
      )}
      {!exam.end ? (
        <div className="exam-grid">
          <Card className="reading min-w-0">
            <div className="flex items-center gap-3">
              <strong className="text-primary">
                {position + 1} / {ids.length}
              </strong>
              <span className="text-sm text-muted-foreground">
                {types[q.type]}
              </span>
              <Button
                size="sm"
                variant={marked ? 'secondary' : 'ghost'}
                aria-pressed={marked}
                className="ml-auto"
                onClick={() =>
                  update({
                    flags: marked
                      ? flags.filter((id) => id !== q.id)
                      : [...flags, q.id],
                  })
                }>
                <Flag fill={marked ? 'currentColor' : 'none'} />
                다시 보기
              </Button>
            </div>
            <Fields
              key={q.id}
              q={q}
              answer={answers[q.id] || ''}
              set={(v) => update({ answers: { ...answers, [q.id]: v } })}
            />
            <div className="mt-8 flex justify-between">
              <Button
                variant="outline"
                onClick={() => jump(position - 1)}
                disabled={!position}>
                <ChevronLeft />
                이전
              </Button>
              {position === list.length - 1 ? (
                <Button onClick={() => show('submit')}>제출하기</Button>
              ) : (
                <Button onClick={() => jump(position + 1)}>
                  다음
                  <ChevronRight />
                </Button>
              )}
            </div>
          </Card>
          <Card className="p-6">
            <div className="mb-3 flex justify-between">
              <strong>답안지</strong>
              <span className="text-sm text-muted-foreground">
                {filled} / {list.length} 작성
              </span>
            </div>
            <Progress
              value={(filled * 100) / list.length}
              aria-label="답안 작성률"
            />
            {ids.length > 20 && (
              <div className="mt-4 flex items-center justify-between">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="이전 번호"
                  disabled={sheet === 0}
                  onClick={() => setSheet(sheet - 1)}>
                  <ChevronLeft />
                </Button>
                <select
                  className="sheet-pick"
                  aria-label="문항 번호 범위"
                  value={sheet}
                  onChange={(e) => setSheet(Number(e.target.value))}>
                  {Array.from(
                    { length: Math.ceil(ids.length / 20) },
                    (_, n) => (
                      <option key={n} value={n}>
                        {20 * n + 1}~{Math.min(20 * n + 20, ids.length)}번
                      </option>
                    ),
                  )}
                </select>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="다음 번호"
                  disabled={(sheet + 1) * 20 >= ids.length}
                  onClick={() => setSheet(sheet + 1)}>
                  <ChevronRight />
                </Button>
              </div>
            )}
            <div className="my-5 grid grid-cols-5 gap-2">
              {ids.map((id, i) =>
                Math.floor(i / 20) !== sheet ? null : (
                  <button
                    key={id}
                    aria-label={
                      i +
                      1 +
                      '번 ' +
                      (answers[id]?.trim() ? '작성' : '미작성') +
                      (flags.includes(id) ? ' 다시 보기' : '')
                    }
                    aria-current={i === position ? 'step' : undefined}
                    className={
                      'number ' + (answers[id]?.trim() ? 'filled' : '')
                    }
                    onClick={() => jump(i)}>
                    {i + 1}
                    {flags.includes(id) && <i />}
                  </button>
                ),
              )}
            </div>
            <div className="mb-5 flex justify-between text-sm text-muted-foreground">
              <span>미작성 {ids.length - filled}</span>
              <span className="flex items-center gap-2">
                <i className="flag-dot" />
                다시 보기 {flags.length}
              </span>
            </div>
            <Button className="w-full" onClick={() => show('submit')}>
              시험 제출
            </Button>
            <Button asChild variant="ghost" className="mt-2 w-full">
              <Link to={'/exam?mode=' + exam.mode}>나중에 이어 풀기</Link>
            </Button>
            {exam.mode === 'custom' && (
              <Button variant="ghost" className="w-full" asChild>
                <Link to={course.path + '/exam?mode=custom&focus=all'}>
                  저장한 설정 보기
                </Link>
              </Button>
            )}
            <button
              className="mx-auto mt-3 block text-xs text-muted-foreground underline"
              onClick={() => show('reset')}>
              시험 다시 설정
            </button>
          </Card>
        </div>
      ) : (
        <Card className="reading">
          <strong className="text-primary">
            {list.indexOf(pending[0]) + 1}번 · 서술형
          </strong>
          <Review q={pending[0]} answer={answers[pending[0].id]} />
          <p className="mt-5 text-sm text-muted-foreground">
            표현이 달라도 세 항목의 근거와 결론이 모두 맞으면 정답으로
            채점하세요.
          </p>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            {[false, true].map((ok) => (
              <Button
                key={String(ok)}
                variant={ok ? 'default' : 'outline'}
                onClick={() =>
                  update({ marks: { ...marks, [pending[0].id]: ok } }, true)
                }>
                {ok ? '정답' : '오답'}으로 기록
              </Button>
            ))}
          </div>
        </Card>
      )}
      {dialog && (
        <Dialog
          title={
            dialog === 'submit'
              ? '답안을 제출할까요?'
              : '새 모의고사를 준비할까요?'
          }
          onClose={() => show(undefined)}>
          <div className="p-6 leading-relaxed">
            {dialog === 'submit' ? (
              <>
                <strong>
                  미작성 {ids.length - filled}문항 · 다시 보기 {flags.length}
                  문항
                </strong>
                <p className="mt-2">
                  빈 답안은 오답으로 처리됩니다. 제출하면 답을 바꿀 수 없습니다.
                </p>
              </>
            ) : (
              <p>
                진행 중인 시험과 미완료 답안만 삭제됩니다. 회차별 성적과 오답
                노트는 유지됩니다.
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => show(undefined)}>
                취소
              </Button>
              <Button
                onClick={() => {
                  if (dialog === 'submit') {
                    submit();
                  } else {
                    study.saveExam(course.path, exam.mode);
                    window.scrollTo(0, 0);
                  }
                }}>
                {dialog === 'submit' ? '제출 확정' : '새 시험 준비'}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </main>
  );
}
