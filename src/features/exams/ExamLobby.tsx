import { useStartExam } from './useStartExam';
import { examinable } from '../questions/syllabus';
import { Attempt } from './Attempt';
import { resolved } from '../questions/dynamic';
import { ExamOptions } from './ExamOptions';
import { CustomExam } from './CustomExam';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChartNoAxesCombined,
  Shuffle,
  ClipboardList,
  SlidersHorizontal,
  ChevronRight,
  RotateCcw,
  CircleCheck,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Dialog } from '@/shared/ui/dialog';
import { courses, type Course } from '../courses/catalog';
import {
  candidates,
  type Rule,
  slot,
  modes,
  mistakes,
  createExam,
  type Mode,
  type Exam,
} from './exam';
import { types } from '../questions/guide';
import type { Study } from '../records/useStudy';

const modeDetails = {
  random: {
    icon: Shuffle,
    help: '7장 이후를 중심으로 10·20·30문항을 뽑습니다.',
  },
  full: { icon: ClipboardList, help: '전 단원의 핵심 문제를 순서대로 풉니다.' },
  wrong: {
    icon: RotateCcw,
    help: '오답 노트나 지난 시험에서 틀린 문제를 다시 풉니다.',
  },
  custom: {
    icon: SlidersHorizontal,
    help: '취약점 추천을 받거나 단원, 유형, 문항 수를 직접 정합니다.',
  },
};

function status(ex: Exam | undefined, subtitle: string) {
  if (!ex) {
    return subtitle;
  }

  return ex.end
    ? '서술형 채점하기'
    : '이어서 풀기 · ' +
        Object.values(ex.answers).filter((v) => v.trim()).length +
        ' / ' +
        ex.ids.length;
}

function ExamMenu({ study }: { study: Study }) {
  return (
    <main className="wrap page max-w-[850px]">
      <nav className="crumbs" aria-label="현재 위치">
        <Link to="/">홈</Link>
        <ChevronRight size={14} />
        모의고사
      </nav>
      <div className="flex items-center justify-between gap-3">
        <h1>모의고사</h1>
        <Button variant="outline" asChild>
          <Link to="/history">
            <ChartNoAxesCombined />
            성적 분석
          </Link>
        </Button>
      </div>
      <p className="mt-2 text-muted-foreground">
        시험 방식을 선택한 뒤 응시할 과목을 골라 주세요.
      </p>
      <div className="mode-menu">
        {(Object.keys(modes) as Mode[]).map((mode) => {
          const { icon: Icon, help } = modeDetails[mode];
          const active = courses.filter(
            (c) => study.exams?.[slot(c.path, mode)],
          );
          return (
            <Link key={mode} to={'/exam?mode=' + mode}>
              <Icon className="text-primary" size={28} strokeWidth={1.7} />
              <div>
                <h2>{modes[mode]}</h2>
                <p>{help}</p>
                {active.length > 0 && (
                  <span className="mt-2 block text-sm font-medium text-primary">
                    진행 중 ·{' '}
                    {active.map((c) => c.name.split(' ')[0]).join(', ')}
                  </span>
                )}
              </div>
              <ChevronRight className="mode-arrow" size={20} />
            </Link>
          );
        })}
      </div>
    </main>
  );
}

export function ExamLobby({
  study,
  course,
}: {
  study: Study;
  course?: Course;
}) {
  const [params, setParams] = useSearchParams();
  const [replace, confirm] = useState(false);
  const { startExam, startError } = useStartExam(course, study);
  const mode =
    (Object.keys(modes) as Mode[]).find((k) => k === params.get('mode')) ??
    'random';
  const focus = params.get('focus') || 'all';
  const repeat = Number(params.get('repeat'));
  const size = [10, 20, 30].find((n) => n === Number(params.get('size'))) ?? 20;
  const history = course ? (study.history?.[course.path] ?? []) : [];
  const exam = course && study.exams?.[slot(course.path, mode)];
  const requested = params.get('source');
  const source =
    requested === 'all' ||
    requested === 'current' ||
    (requested && history[Number(requested) - 1])
      ? requested
      : exam?.source || 'current';
  const ids =
    course && mode === 'wrong'
      ? mistakes(course.reviewPool, history, study.results, source)
      : [];
  const [variant, setVariant] = useState(false);
  const [option, setOption] = useState<Rule>('standard');

  if (!course && !params.has('mode') && !params.has('size')) {
    return <ExamMenu study={study} />;
  }

  const rule =
    mode === 'wrong' && (option === 'unseen' || option === 'recent')
      ? 'standard'
      : option;
  const pool =
    mode === 'wrong'
      ? resolved(course?.reviewPool ?? [], ids)
      : (course?.questions ?? []);
  const grades = mode === 'wrong' ? study.results : study.summary;
  const available = candidates(pool, rule, grades);
  const count =
    mode === 'random' ? Math.min(size, available.length) : available.length;
  const adjusted =
    available.length !== pool.length ||
    (rule === 'priority' && pool.some((q) => grades[q.id] === false));
  const path = (course?.path ?? '') + '/exam';

  if (
    course &&
    exam &&
    (mode !== 'wrong' ||
      (exam.source === source && !params.has('configure'))) &&
    !(mode === 'custom' && (params.has('focus') || repeat))
  ) {
    return (
      <Attempt course={course} study={study} exam={exam} key={exam.start} />
    );
  }
  function start() {
    if (course && count && mode !== 'custom') {
      const created = createExam(
        mode,
        mode === 'wrong' ? course.reviewPool : pool,
        size,
        ids,
        source,
        rule,
        study.results,
        { variant, history, orders: study.orders },
      );
      confirm(false);

      if (startExam(created)) {
        if (params.has('configure')) {
          setParams({ mode, source }, { replace: true });
        }

        window.scrollTo(0, 0);
      }
    }
  }

  return (
    <main className="wrap page max-w-[790px]">
      <div className="crumbs">
        <Link to="/">홈</Link>
        <ChevronRight size={14} />
        <Link to="/exam">모의고사</Link>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{modes[mode]}</h1>
        <Button variant="outline" asChild>
          <Link to={(course?.path ?? '') + '/history'}>
            <ChartNoAxesCombined />
            성적 분석
          </Link>
        </Button>
      </div>
      <div className="segmented exam-modes my-6">
        {Object.entries(modes).map(([k, v]) => (
          <Link
            key={k}
            to={path + '?mode=' + k + '&size=' + size}
            aria-current={k === mode ? 'page' : undefined}>
            {v.split(' ')[0]}
          </Link>
        ))}
      </div>
      <Card className="reading">
        <h2 className="text-xl">시험 과목</h2>
        <div className="my-4 grid gap-3 sm:grid-cols-2">
          {courses.map((c) => {
            const wrong = mistakes(
              c.reviewPool,
              [],
              study.results,
              'current',
            ).length;
            return (
              <Link
                to={c.path + '/exam?mode=' + mode + '&size=' + size}
                key={c.path}
                className="course-pick"
                aria-current={c === course ? 'page' : undefined}>
                <img src={'/' + c.theme + '.png'} alt="" />
                <div>
                  <strong>{c.name}</strong>
                  <small>
                    {status(
                      study.exams?.[slot(c.path, mode)],
                      mode === 'custom'
                        ? '취약점 추천 · 직접 구성'
                        : mode === 'full'
                          ? '전체 ' + c.questions.length + '문항'
                          : mode === 'wrong'
                            ? '오답 노트 ' + wrong + '문항'
                            : '전 범위 · 7장 이후 70%',
                    )}
                  </small>
                </div>
                {c === course ? (
                  <CircleCheck size={18} className="ml-auto text-primary" />
                ) : (
                  <ChevronRight className="ml-auto" size={16} />
                )}
              </Link>
            );
          })}
        </div>
        {mode === 'custom' ? (
          course ? (
            <CustomExam
              key={course.path + ':' + focus + ':' + repeat}
              course={course}
              study={study}
              focus={focus}
              repeat={repeat}
            />
          ) : (
            <p className="mt-6 rounded-xl bg-muted p-5 text-[15px]">
              과목을 선택해 성적 분석을 바탕으로 추천받거나 단원과 문제 유형,
              문항 수를 직접 지정하세요.
            </p>
          )
        ) : (
          <>
            {mode === 'random' && (
              <>
                <h2 className="mt-8 text-xl">문항 수</h2>
                <div className="my-4 grid grid-cols-3 gap-2">
                  {[10, 20, 30].map((n) => (
                    <button
                      key={n}
                      className="size-pick"
                      aria-pressed={n === size}
                      onClick={() =>
                        setParams(
                          { size: String(n) },
                          { replace: true, preventScrollReset: true },
                        )
                      }>
                      {n}문항
                    </button>
                  ))}
                </div>
              </>
            )}
            {course && mode === 'wrong' && (
              <>
                <h2 className="mt-7 text-xl">오답 범위</h2>
                <select
                  className="mt-3 w-full"
                  aria-label="오답 범위"
                  value={source}
                  onChange={(e) =>
                    setParams(
                      { mode, source: e.target.value, configure: '1' },
                      { replace: true },
                    )
                  }>
                  <option value="current">오답 노트 · 최근에 틀린 문제</option>
                  <option value="all">누적 오답 · 모든 모의고사</option>
                  {history
                    .map((r, i) => (
                      <option key={i} value={i + 1}>
                        {i + 1}회 · {modes[r.mode]} · 오답{' '}
                        {
                          r.ids.filter(
                            (id) => !r.marks[id] && examinable({ id }),
                          ).length
                        }
                        문항
                      </option>
                    ))
                    .reverse()}
                </select>
                <fieldset className="mt-6">
                  <legend className="font-semibold text-[19px]">
                    오답 복습 방식
                  </legend>
                  <div className="grid sm:grid-cols-2 gap-3 mt-3">
                    {[false, true].map((v) => (
                      <label
                        key={String(v)}
                        className={
                          'rounded-2xl border p-4 cursor-pointer ' +
                          (v === variant ? 'border-primary bg-accent' : '')
                        }>
                        <span className="flex gap-2 items-center font-semibold">
                          <input
                            type="radio"
                            name="wrong-mode"
                            checked={v === variant}
                            onChange={() => setVariant(v)}
                            aria-label={v ? '새 동적 문제' : '원래 문제 그대로'}
                          />
                          {v ? '새 동적 문제' : '원래 문제 그대로'}
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {v
                            ? '같은 개념과 유형으로 새 문제를 만듭니다. 원래 오답은 남습니다.'
                            : '틀렸던 문제를 다시 풉니다. 맞히면 오답 노트에서 빠집니다.'}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            {course && (
              <ExamOptions
                pool={pool}
                results={grades}
                rule={rule}
                setRule={setOption}
                wrongOnly={mode === 'wrong'}
              />
            )}
            <div className="my-6 rounded-2xl bg-muted p-5 text-[15px] leading-relaxed">
              {course && !count && rule === 'unseen' ? (
                <strong>
                  미풀이 문제가 없습니다. 다른 출제 방식을 선택하세요.
                </strong>
              ) : mode === 'random' && adjusted ? (
                <>
                  <strong>
                    {count < size
                      ? '남은 ' + count + '문항만 출제'
                      : '총 ' + count + '문항'}
                  </strong>
                  <p>
                    선택한 출제 방식을 우선합니다. 7장 이후 70%와 유형별 비율은
                    출제 가능한 문제에 따라 달라질 수 있습니다.
                  </p>
                </>
              ) : mode === 'random' ? (
                <>
                  <strong>
                    1~6장 {(size * 3) / 10}문항 · 7장 이후 {(size * 7) / 10}문항
                  </strong>
                  <p>
                    {types.join(', ')}을 각각 {size / 5}문항씩 풉니다.
                  </p>
                  <p className="mt-1">
                    단원별 핵심 개념과 코드 적용 문제로 구성합니다.
                  </p>
                </>
              ) : mode === 'full' ? (
                <>
                  <strong>
                    {course
                      ? new Set(available.map((q) => q.chapter)).size +
                        '개 단원 · 총 ' +
                        count +
                        '문항'
                      : '과목별 전체 문제'}
                  </strong>
                  <p>
                    {adjusted
                      ? rule === 'unseen'
                        ? '아직 채점하지 않은 문제만 단원 순서대로 풉니다.'
                        : rule === 'recent'
                          ? '최근 채점 문항을 빼고 단원 순서대로 풉니다.'
                          : '최근 오답을 먼저 풀고 나머지 문제를 단원 순서대로 풉니다.'
                      : '선택한 과목의 핵심 문제를 1장부터 마지막 단원까지 순서대로 한 번씩 풉니다.'}
                  </p>
                </>
              ) : (
                <>
                  <strong>
                    {!course
                      ? '틀렸던 문제만 모아 다시 풀기'
                      : count
                        ? '오답 ' +
                          count +
                          '문항 · ' +
                          (rule === 'priority'
                            ? '최근 오답 우선'
                            : '무작위 순서')
                        : '선택한 범위에 오답이 없습니다.'}
                  </strong>
                  <p>
                    {!course
                      ? '과목을 선택하면 오답 노트, 누적 오답 또는 특정 회차에서 문제를 고를 수 있습니다.'
                      : source === 'current'
                        ? '연습과 시험에서 마지막 채점 결과가 오답인 문제를 모았습니다.'
                        : source === 'all'
                          ? '모의고사에서 한 번이라도 틀린 문제를 중복 없이 모았습니다.'
                          : source +
                            '회에서 틀리거나 답하지 않은 문제만 다시 풉니다.'}
                  </p>
                </>
              )}
              {course && mode === 'wrong' && (
                <p className="mt-2 font-medium">
                  {variant
                    ? '새 동적 문제로 출제합니다.'
                    : '원래 문제 그대로 출제합니다.'}
                </p>
              )}
              <p className="mt-2 text-muted-foreground">
                시간 제한은 없습니다.{' '}
                {study.failed
                  ? '이 창에서만 진행 상태를 유지합니다.'
                  : '답안은 자동 저장되며 창을 닫아도 시간은 계속 흐릅니다.'}{' '}
                제출 후 서술형은 직접 채점합니다.
              </p>
            </div>
            {startError}
            {exam && (
              <Link
                className="mb-4 block text-center text-sm text-primary"
                to={path + '?mode=wrong'}>
                진행 중인 오답 모의고사로 돌아가기
              </Link>
            )}
            <Button
              className="w-full"
              disabled={!course || !count}
              onClick={() => (exam ? confirm(true) : start())}>
              {!course
                ? '과목을 선택하세요'
                : !count
                  ? '출제할 문제가 없습니다'
                  : '모의고사 시작'}
            </Button>
          </>
        )}
      </Card>
      {replace && exam && (
        <Dialog
          title="진행 중인 오답 시험을 교체할까요?"
          onClose={() => confirm(false)}>
          <div className="p-6">
            <p>
              기존 오답 시험의 미완료 답안과 채점 상태가 사라집니다. 완료한
              기록은 유지됩니다.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => confirm(false)}>
                취소
              </Button>
              <Button onClick={start}>새 시험 시작</Button>
            </div>
          </div>
        </Dialog>
      )}
    </main>
  );
}
