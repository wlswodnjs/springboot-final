import { mastery } from '../questions/revision';
import { FocusLink } from '../exams/CustomExam';
import { Link, useSearchParams } from 'react-router-dom';
import { BarChart3, ChevronRight, RotateCcw } from 'lucide-react';
import { Card } from '@/shared/ui/card';
import { Button } from '@/shared/ui/button';
import { Progress } from '@/shared/ui/progress';
import { Crumbs, type Props } from '../courses/CourseNav';
import { courses, type Course } from '../courses/catalog';
import { types } from '../questions/guide';
import { breakdown, mistakes, modes, score, type Exam } from '../exams/exam';

type Round = { exam: Exam; round: number; points: number };

function date(ms: number) {
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(ms);
}

export function Analysis({ course, exams }: { course: Course; exams: Exam[] }) {
  return (
    <div className="analysis-grid">
      {(['chapter', 'type'] as const).map((group) => {
        const rows = breakdown(course.archive, exams, group);
        return (
          <Card className="report" key={group}>
            <h2>{group === 'chapter' ? '단원별' : '유형별'} 정답률</h2>
            <p className="mt-1 mb-5 text-sm text-muted-foreground">
              정답률이 낮은 순서 · 정답 수 / 출제 수
            </p>
            {rows.map(({ key, right, total, rate }) => {
              const chapter = course.chapters.find((c) => c.id === key);
              const name = chapter
                ? chapter.label + ' · ' + chapter.name
                : types[Number(key)];
              return (
                <Link
                  className="stat-row"
                  key={key}
                  to={
                    chapter
                      ? course.path + '/' + chapter.id
                      : course.path + '/practice?type=' + key
                  }>
                  <span>
                    {name} <ChevronRight size={13} className="inline" />
                  </span>
                  <small>
                    {right} / {total}
                  </small>
                  <Progress value={rate * 100} aria-label={name + ' 정답률'} />
                  <strong>{Math.round(rate * 100)}%</strong>
                </Link>
              );
            })}
          </Card>
        );
      })}
    </div>
  );
}

function delta(value: number) {
  return value === 0 ? '변동 없음' : (value > 0 ? '+' : '') + value + '점';
}

function Trend({ rows, path }: { rows: Round[]; path: string }) {
  const last = rows.at(-1)!,
    previous = rows.at(-2);
  const shown = rows.slice(-10);

  const x = (i: number) =>
    shown.length === 1 ? 50 : (i * 100) / (shown.length - 1);

  return (
    <Card className="report">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>점수 변화</h2>
        <span className="text-sm text-muted-foreground">
          최근 {shown.length}회 · 100점 만점
        </span>
      </div>
      <div className="scores">
        <div>
          최근 점수<strong>{last.points}점</strong>
        </div>
        <div>
          직전 대비
          <strong>
            {previous ? delta(last.points - previous.points) : '—'}
          </strong>
        </div>
        <div>
          평균 점수
          <strong>
            {Math.round(rows.reduce((n, r) => n + r.points, 0) / rows.length)}점
          </strong>
        </div>
        <div>
          최고 점수<strong>{Math.max(...rows.map((r) => r.points))}점</strong>
        </div>
      </div>
      <div
        className="plot-scroll"
        ref={(el) => {
          if (el) {
            el.scrollLeft = el.scrollWidth;
          }
        }}>
        <div className="plot" style={{ minWidth: (shown.length - 1) * 54 }}>
          {[0, 50, 100].map((n) => (
            <div className="guide-line" key={n} style={{ bottom: n + '%' }}>
              <span>{n}</span>
            </div>
          ))}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none">
            <polyline
              points={shown
                .map((r, i) => x(i) + ',' + (100 - r.points))
                .join(' ')}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {shown.map((r, i) => (
            <Link
              key={r.round}
              className="score-point"
              to={path + '/' + r.round}
              style={{ left: x(i) + '%', bottom: r.points + '%' }}
              aria-label={r.round + '회 ' + r.points + '점 상세 결과'}>
              <b>{r.points}점</b>
            </Link>
          ))}
          {shown.map((r, i) => (
            <span
              key={r.round}
              className="plot-label"
              style={{ left: x(i) + '%' }}>
              {r.round}회
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}

export function History({ course, study }: Props) {
  const [params, change] = useSearchParams();
  const mode = params.get('mode') || 'all';
  const history = study.history?.[course.path] ?? [];
  const rows = history
    .map((exam, index) => ({ exam, round: index + 1, points: score(exam) }))
    .filter((r) => mode === 'all' || r.exam.mode === mode);
  const missed = mistakes(course.reviewPool, history, study.results, 'all');
  const path = course.path + '/history';
  const concepts = course.chapters.flatMap((ch) =>
    ch.cases.map((c) => ({ ch, c, ...mastery(c.questions, study.summary) })),
  );
  const passed = concepts.filter((c) => c.passed).length;
  return (
    <main className="wrap page max-w-[960px]">
      <Crumbs course={course} title="성적 분석" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>성적 분석</h1>
        <div className="flex gap-2">
          {!!missed.length && (
            <Button variant="outline" asChild>
              <Link to={course.path + '/exam?mode=wrong&source=all'}>
                <RotateCcw />
                누적 오답 {missed.length}문항
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link to={course.path + '/exam'}>모의고사</Link>
          </Button>
        </div>
      </div>
      <div className="report-filters">
        <div className="segmented">
          {courses.map((c) => (
            <Link
              key={c.path}
              to={c.path + '/history'}
              aria-current={course === c ? 'page' : undefined}>
              {c.name}
            </Link>
          ))}
        </div>
        <select
          aria-label="시험 종류"
          value={mode}
          onChange={(e) => change({ mode: e.target.value }, { replace: true })}>
          <option value="all">모든 시험</option>
          {Object.entries(modes).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <Card className="report mb-5">
        <details>
          <summary className="font-semibold text-lg">
            개념별 숙달도 · {passed} / {concepts.length}
          </summary>
          <p className="mt-3 mb-4 text-sm text-muted-foreground">
            새 핵심 문항의 채점 결과를 반영합니다. 이전 시험은 회차별 성적과
            취약점 분석에 유지됩니다. 개념별로 코드 빈칸 또는 서술형을 포함한
            2개 이상 유형을 맞히고 남은 오답을 해결하세요.
          </p>
          {concepts.map(({ ch, c, label, correct }) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-3 border-t py-3 text-sm">
              <Link
                to={course.path + '/' + ch.id + '#compare'}
                className="hover:underline">
                <span className="text-muted-foreground">{ch.label} · </span>
                {c.name}
              </Link>
              <Link
                className="flex shrink-0 items-center gap-1 font-medium text-primary"
                to={
                  course.path + '/practice?range=' + ch.id + '&concept=' + c.id
                }>
                {label} · {correct}/{c.questions.length}
                <ChevronRight size={14} />
              </Link>
            </div>
          ))}
        </details>
        <Progress
          className="mt-3"
          aria-label="개념별 숙달도"
          value={(100 * passed) / concepts.length}
        />
      </Card>
      {rows.length ? (
        <>
          <Trend rows={rows} path={path} />
          <div className="mt-9 mb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">취약점 분석</h2>
              <Link
                className="text-sm font-medium text-primary"
                to={{ search: params.toString(), hash: '#rounds' }}>
                회차별 기록 {rows.length}개 보기 ↓
              </Link>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              선택한 시험 {rows.length}회에서 미작성은 오답으로 집계했습니다.
              단원을 누르면 개념으로, 유형을 누르면 연습 문제로 이동합니다.
            </p>
          </div>
          <FocusLink
            course={course}
            exams={rows.map((r) => r.exam)}
            focus={mode}
          />
          <Analysis exams={rows.map((r) => r.exam)} course={course} />
          <Card id="rounds" className="report mt-5">
            <h2 className="mb-3">회차별 기록</h2>
            {rows
              .slice()
              .reverse()
              .map(({ round, exam, points }) => (
                <Link className="round-row" key={round} to={path + '/' + round}>
                  <div>
                    <strong>
                      {round}회 · {modes[exam.mode]}
                      {exam.mode === 'wrong'
                        ? exam.variant
                          ? ' · 새 동적 문제'
                          : ' · 원래 문제'
                        : ''}
                    </strong>
                    <p>
                      {date(exam.end!)} · {exam.ids.length}문항
                    </p>
                  </div>
                  <strong className="ml-auto text-primary">{points}점</strong>
                  <ChevronRight size={16} />
                </Link>
              ))}
          </Card>
        </>
      ) : (
        <Card className="reading text-center">
          <BarChart3 size={36} className="mx-auto mb-4 text-primary" />
          <h2 className="text-xl">
            {history.length
              ? '선택한 종류의 기록이 없습니다.'
              : '아직 채점이 끝난 시험이 없습니다.'}
          </h2>
          <p className="my-4 text-muted-foreground">
            서술형까지 채점하면 회차별 점수와 단원별·유형별 정답률을 볼 수
            있습니다.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" asChild>
              <Link to={course.path + '/exam?mode=custom&focus=all'}>
                맞춤 모의고사 직접 구성
              </Link>
            </Button>
            <Button asChild>
              <Link
                to={
                  course.path +
                  '/exam?mode=' +
                  (mode === 'all' ? 'random' : mode)
                }>
                모의고사 보기
              </Link>
            </Button>
          </div>
        </Card>
      )}
    </main>
  );
}
