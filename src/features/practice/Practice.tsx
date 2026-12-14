import { EssayAnswer } from '../questions/EssaySteps';
import { isCore } from '../questions/core';
import { Fields, solution, freshPath } from '../questions/QuestionFields';
import {
  baseId,
  newVariants,
  generate,
  lookup,
  resolved,
  replay,
} from '../questions/dynamic';
import { practiceQueue, mastery, band, bands } from '../questions/revision';
import { candidates, mistakes, originalOrders } from '../exams/exam';
import { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  BookOpen,
  ClipboardCheck,
  XCircle,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Progress } from '@/shared/ui/progress';
import { types, grade, type Question } from '../questions/guide';
import { Crumbs, type Props } from '../courses/CourseNav';

function Problem({
  q,
  submit,
  advance,
  reroll,
  last,
}: {
  q: Question;
  submit: (v: boolean) => void;
  advance: () => void;
  reroll?: () => void;
  last: boolean;
}) {
  const [answer, set] = useState(''),
    [shown, reveal] = useState(false),
    [ok, judge] = useState<boolean>();
  const essay = q.type === 4;
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (shown) {
      feedback.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [shown, ok]);

  function record(pass: boolean) {
    judge(pass);
    submit(pass);
  }

  const solutions = solution(q);
  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();

          if (shown || (!essay && !answer.trim())) {
            return;
          }

          reveal(true);

          if (!essay) {
            record(grade(q, answer));
          }
        }}>
        <Fields q={q} answer={answer} set={set} shown={shown} />
        {!shown && (
          <div className="mt-6 flex justify-end">
            <Button disabled={!essay && !answer.trim()} type="submit">
              {essay ? '모범 답안 보기' : '정답 확인'}
              <ClipboardCheck />
            </Button>
          </div>
        )}
      </form>
      {shown && (
        <>
          <div
            ref={feedback}
            role="status"
            className={
              'feedback ' + (ok === undefined ? '' : ok ? 'correct' : 'wrong')
            }>
            <strong className="mb-2 flex items-center gap-2">
              {ok === undefined ? (
                '모범 답안'
              ) : ok ? (
                <>
                  <CheckCircle2 size={18} />
                  정답입니다
                </>
              ) : (
                <>
                  <XCircle size={18} />
                  다시 복습해 보세요
                </>
              )}
            </strong>
            {essay ? (
              <EssayAnswer q={q} />
            ) : (
              <>
                <div className="mb-1 font-bold">{solutions}</div>
                <p>{q.why}</p>
              </>
            )}
          </div>
          {ok !== undefined && (
            <div className="mt-4">
              {reroll ? (
                <Button onClick={reroll} variant="outline">
                  <RotateCcw />새 조건으로 다시 풀기
                </Button>
              ) : (
                <Button asChild variant="outline">
                  <Link to={freshPath(q)}>
                    <RotateCcw />새 조건으로 다시 풀기
                  </Link>
                </Button>
              )}
            </div>
          )}
          {ok !== undefined && isCore(q) && (
            <Link
              className="mt-4 inline-flex text-sm text-primary"
              to={
                '?range=' +
                q.chapter +
                '&concept=' +
                q.concept +
                '&from=' +
                q.id
              }>
              같은 개념을 다른 유형으로 연습하기 →
            </Link>
          )}
          {ok === undefined ? (
            <div className="mt-6">
              <p className="mb-3 text-sm text-muted-foreground">
                표현이 달라도 세 항목의 근거와 결론이 모두 맞으면 정답으로
                기록하세요.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={() => record(false)}>
                  오답으로 기록
                </Button>
                <Button onClick={() => record(true)}>정답으로 기록</Button>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex justify-end">
              <Button onClick={advance}>
                {last ? '결과 보기' : '다음 문제'}
                <ArrowRight />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function Practice({ course, study }: Props) {
  const [search, setSearch] = useSearchParams();
  const range = search.get('range') || 'all',
    type = search.get('type') || (search.has('series') ? '4' : 'all');
  const concept = search.get('concept');
  const focus = course.chapters
    .flatMap((c) => c.cases)
    .find((c) => c.id === concept);
  const recent = range !== 'wrong' && search.has('recent');
  const bank = new Map(course.reviewPool.map((q) => [q.id, q]));
  const [queue, change] = useState(() => {
    const review = search.get('review') ?? '';

    if (review && lookup(bank, review)) {
      return resolved(
        course.reviewPool,
        newVariants(course.reviewPool, [review], study.results),
      );
    }
    if (range === 'wrong') {
      const ids = mistakes(course.reviewPool, [], study.results, 'current');
      const wrong = resolved(course.reviewPool, ids);
      const orders = originalOrders(
        ids,
        study.history?.[course.path] ?? [],
        'current',
        study.orders,
      );
      return practiceQueue(
        wrong.filter((q) => type === 'all' || q.type === Number(type)),
        study.results,
        undefined,
        orders,
      );
    }

    const pool = course.questions.filter(
      (q) =>
        (!focus || q.concept === focus.id) &&
        (type === 'all' || q.type === Number(type)) &&
        (range === 'all' ||
          range === q.chapter ||
          (range === 'later' && Number(q.chapter.slice(1)) > 6) ||
          (range === 'early' && Number(q.chapter.slice(1)) <= 6)),
    );
    const from = search.get('from') ?? '';
    const previous = lookup(bank, from) ? replay(bank, from) : undefined;
    const practice =
      focus && previous && type === 'all'
        ? pool.filter((item) => item.type !== previous.type)
        : pool;
    const items = practiceQueue(
      candidates(practice, recent ? 'recent' : 'standard', study.summary),
      study.summary,
      bank.get(baseId(from)),
    );
    return generate(items, study.results, previous);
  });

  function toggle(key: string) {
    const next = new URLSearchParams(search);
    next.delete('review');

    if (next.has(key)) {
      next.delete(key);
    } else {
      next.set(key, '1');
    }

    setSearch(next);
  }

  const [pos, go] = useState(0),
    [missed, miss] = useState<Question[]>([]),
    [session, restart] = useState(0);
  const q = queue[pos];
  const chapter = course.chapters.find((c) => c.id === q?.chapter);

  function next() {
    go(pos + 1);
    document.querySelector('.reading')?.scrollIntoView({ block: 'start' });
  }

  function reroll() {
    const [extra] = resolved(
      course.reviewPool,
      newVariants(course.reviewPool, [q.id], study.results),
    );
    change([...queue.slice(0, pos + 1), extra, ...queue.slice(pos + 1)]);
    next();
  }

  function start(items: Question[], retry = false) {
    const previous = queue[pos] ?? queue.at(-1);

    if (
      !retry &&
      range !== 'wrong' &&
      items.every((q) => q.id.includes('~r1:'))
    ) {
      change(
        resolved(
          course.reviewPool,
          newVariants(
            course.reviewPool,
            items.map((q) => q.id),
            study.results,
          ),
        ),
      );
    } else if (retry || range === 'wrong') {
      change(practiceQueue(items, study.results, previous));
    } else {
      const next = practiceQueue(
        items.map((item) => bank.get(baseId(item.id))!),
        study.summary,
        previous && bank.get(baseId(previous.id)),
      );
      change(generate(next, study.results, previous));
    }

    go(0);
    miss([]);
    restart(session + 1);
    document.querySelector('.reading')?.scrollIntoView({ block: 'start' });
  }

  return (
    <main className="wrap page max-w-[820px]">
      <Crumbs course={course} title="문제 풀이" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1>{range === 'wrong' ? '오답 노트' : '문제 풀이'}</h1>
        {range === 'wrong' ? (
          <Button asChild variant="outline">
            <Link to={course.path + '/exam?mode=wrong&source=current'}>
              오답 모의고사
            </Link>
          </Button>
        ) : (
          <span className="text-sm text-muted-foreground">
            조건이 바뀌는 핵심 문제 · 서술형은 직접 채점
          </span>
        )}
      </div>
      <div className="mb-5 flex gap-2">
        <select
          aria-label="출제 범위"
          className="min-w-0 flex-1"
          value={range}
          onChange={(e) =>
            setSearch({
              range: e.target.value,
              type,
            })
          }>
          <option value="all">전체 단원</option>
          <option value="later">7장 이후</option>
          <option value="early">1~6장</option>
          <option value="wrong">오답 노트</option>
          {course.chapters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label} · {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="문제 유형"
          value={type}
          onChange={(e) => {
            const params = new URLSearchParams(search);
            params.delete('series');
            params.delete('review');
            params.set('type', e.target.value);
            setSearch(params);
          }}>
          <option value="all">전체 유형</option>
          {types.map((t, i) => (
            <option key={t} value={i}>
              {t}
            </option>
          ))}
        </select>
      </div>
      {range === 'wrong' && (
        <p className="mb-4 text-sm text-muted-foreground">
          동적 문제는 틀렸을 때의 코드와 조건을 그대로 보여 줍니다.
        </p>
      )}
      {range !== 'wrong' && (
        <div className="mb-5 flex items-center flex-wrap gap-x-5 gap-y-3 text-sm">
          {focus ? (
            <span className="flex items-center gap-2 font-semibold">
              개념별 변형 연습 · {mastery(focus.questions, study.summary).label}
              <button
                className="text-primary"
                onClick={() => toggle('concept')}>
                범위 해제
              </button>
            </span>
          ) : (
            <span className="font-semibold">
              {search.has('review') ? '오답 변형 연습' : '단원별 핵심 문제'}
            </span>
          )}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={recent}
              onChange={() => toggle('recent')}
            />
            최근 10문항 제외
          </label>
          {queue.length > 1 && pos === 0 && (
            <button
              className="text-primary font-medium ml-auto"
              onClick={() => start(queue)}>
              다시 섞기
            </button>
          )}
        </div>
      )}
      <Card className="reading">
        {q && chapter ? (
          <>
            <div className="mb-4 flex items-center justify-between gap-2 text-sm font-bold text-primary">
              <span>
                {chapter.label} · {chapter.name}
              </span>
              <span className="shrink-0">
                {pos + 1} / {queue.length}
              </span>
            </div>
            <Progress
              aria-label="문제 풀이 진행"
              value={(100 * (pos + 1)) / queue.length}
            />
            <div className="mt-6 flex items-center justify-between">
              <span className="rounded-lg bg-accent px-3 py-1.5 text-sm font-bold text-primary">
                {types[q.type]} · {bands[band(q)]}
              </span>
              <Link
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
                target="_blank"
                rel="noopener"
                to={course.path + '/' + q.chapter}>
                <BookOpen size={15} />
                개념 보기 ↗
              </Link>
            </div>
            <Problem
              key={session + '-' + q.id}
              q={q}
              last={pos === queue.length - 1}
              submit={(ok) => {
                study.save(q.id, ok, q.shuffleSeed);

                if (!ok) {
                  miss([...missed, q]);
                }
              }}
              advance={next}
              reroll={range === 'wrong' ? undefined : reroll}
            />
          </>
        ) : (
          <div className="py-6 text-center">
            <ClipboardCheck className="mx-auto mb-4 text-primary" size={42} />
            {queue.length ? (
              <>
                <h2 className="text-2xl font-bold">
                  {queue.length}문제 중 {queue.length - missed.length}문제 정답
                </h2>
                {focus && (
                  <p className="mt-3">
                    {focus.name} ·{' '}
                    {mastery(focus.questions, study.summary).label}
                  </p>
                )}
                <div className="my-6 flex flex-wrap justify-center gap-2">
                  <Button variant="outline" onClick={() => start(queue)}>
                    <RotateCcw />
                    다시 풀기
                  </Button>
                  {missed.length > 0 && (
                    <Button onClick={() => start(missed, true)}>
                      오답 {missed.length}개 다시 풀기
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <>
                <h2 className="text-xl font-bold">
                  {range === 'wrong'
                    ? '선택한 범위에 오답이 없습니다.'
                    : '조건에 맞는 문제가 없습니다.'}
                </h2>
                <Button
                  className="my-6"
                  onClick={() => setSearch({ range: 'all', type })}>
                  전체 단원에서 풀기
                </Button>
              </>
            )}
            <Link
              className="block text-sm text-muted-foreground"
              to={course.path}>
              단원 목록으로 돌아가기
            </Link>
          </div>
        )}
      </Card>
    </main>
  );
}
