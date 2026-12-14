import { ReadingEntry } from '../reading/ReadingEntry';
import { mistakes } from '../exams/exam';
import { mastery } from '../questions/revision';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DatabaseBackup,
  ChartNoAxesCombined,
  Timer,
  CodeXml,
  ChevronRight,
  CheckCircle,
  BookmarkCheck,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  LibraryBig,
  NotebookPen,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Progress } from '@/shared/ui/progress';
import { type Study } from '../records/useStudy';
import { courses } from './catalog';
import { Mark, Crumbs, type Props } from './CourseNav';

function progress({ course, study }: Props) {
  const n = course.chapters.filter((x) => study.done.includes(x.id)).length;
  return { n, percent: Math.round((n / course.chapters.length) * 100) };
}

export function Home({ study }: { study: Study }) {
  return (
    <main className="landing wrap">
      <div className="text-center">
        <p className="semester">대림대학교 · 3학년 2학기</p>
        <h1>기말고사 대비 노트</h1>
      </div>
      <div className="subject-grid">
        {courses.map((course) => {
          const { percent } = progress({ course, study });
          return (
            <Link
              key={course.path}
              className={'subject ' + course.theme}
              to={course.path}>
              <img src={'/' + course.theme + '.png'} alt="" />
              <div className="subject-text">
                <h2>{course.name}</h2>
                <p>
                  {course.chapters.length}개 단원<span>·</span>핵심 문제{' '}
                  {course.questions.length}개
                </p>
                <span className="study-link">
                  학습하기 <ChevronRight size={17} />
                </span>
              </div>
              <div className="course-meter">
                <span>읽기 진도</span>
                <strong>{percent}%</strong>
                <Progress
                  aria-label={course.name + ' 읽기 진도'}
                  value={percent}
                />
              </div>
            </Link>
          );
        })}
        <Link to="/exam" className="subject">
          <img src="/exam.png" alt="" />
          <div className="subject-text">
            <h2>모의고사</h2>
            <p>
              랜덤<span>·</span>전체<span>·</span>오답<span>·</span>맞춤
            </p>
            <span className="study-link">
              시험 선택하기 <ChevronRight size={17} />
            </span>
          </div>
          <div className="exam-summary">
            <span>
              응시 완료{' '}
              <strong>
                {courses.reduce(
                  (n, c) => n + (study.history?.[c.path]?.length ?? 0),
                  0,
                )}
                회
              </strong>
            </span>
            <span>
              진행 중{' '}
              <strong>
                {Object.values(study.exams ?? {}).filter(Boolean).length}회
              </strong>
            </span>
          </div>
        </Link>
      </div>
      <div className="home-tools">
        <Link to="/history">
          <ChartNoAxesCombined size={18} />
          성적 분석
        </Link>
        <Link to="/backup">
          <DatabaseBackup size={17} />
          백업 및 복원
        </Link>
        <Link to="/backup#reset">
          <RotateCcw size={16} />
          기록 초기화
        </Link>
      </div>
      {!study.failed && (
        <div className="saved">
          <CheckCircle size={15} />
          학습 기록은 이 브라우저에 자동 저장됩니다.
        </div>
      )}
    </main>
  );
}

export function Overview({ course, study }: Props) {
  const [group, filter] = useState(0);
  const { n, percent } = progress({ course, study });
  const masteryCounts = course.chapters.map(
    (ch) =>
      ch.cases.filter((c) => mastery(c.questions, study.summary).passed).length,
  );
  const wrong = mistakes(
    course.reviewPool,
    [],
    study.results,
    'current',
  ).length;
  const chapters = course.chapters.filter(
    (c) => group === 0 || (group === 1 ? c.later : !c.later),
  );
  const path =
    course.path + '/practice?range=' + ['all', 'later', 'early'][group];
  return (
    <main className="wrap page max-w-[990px]">
      <Crumbs course={course} />
      <div className="course-banner art">
        <div className="relative z-1 w-full max-w-[365px]">
          <h1>{course.name}</h1>
          <div className="mb-2 mt-5 flex justify-between text-sm font-semibold">
            <span>
              읽기 완료 {n} / {course.chapters.length}
            </span>
            <span className="text-primary">{percent}%</span>
          </div>
          <Progress value={percent} aria-label="읽기 진도" />
          <Link
            className="mt-3 flex items-center gap-1 text-sm font-semibold text-primary"
            to={course.path + '/history'}>
            핵심 숙달{' '}
            {
              masteryCounts.filter(
                (n, i) => n === course.chapters[i].cases.length,
              ).length
            }{' '}
            / {course.chapters.length} · 숙달도 <ChevronRight size={15} />
          </Link>
        </div>
        <img src={'/' + course.theme + '.png'} alt="" />
      </div>
      <ReadingEntry course={course} study={study} />
      <div
        id="chapters"
        className="overview-actions my-7 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto flex items-center gap-2 text-xl font-bold max-sm:w-full max-sm:pb-2">
          <LibraryBig size={21} />
          단원별 학습
        </h2>
        <Button variant="outline" asChild>
          <Link to={course.path + '/history'}>
            <ChartNoAxesCombined />
            성적 분석
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to={course.path + '/practice?range=wrong'}>
            <RotateCcw />
            오답 노트 {wrong}
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to={course.path + '/exam'}>
            <Timer />
            모의고사
          </Link>
        </Button>
        <Button asChild>
          <Link to={path}>
            <ClipboardCheck />
            문제 풀이
          </Link>
        </Button>
      </div>
      <div className="flex gap-1.5 pb-4">
        {['전체', '7장 이후', '1~6장'].map((v, i) => (
          <Button
            key={i}
            variant={group === i ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => filter(i)}
            aria-pressed={i === group}>
            {v}
          </Button>
        ))}
      </div>
      <Card className="divide-y overflow-hidden">
        {chapters.map((ch) => (
          <div key={ch.id} className="chapter-row">
            <Link
              to={course.path + '/' + ch.id}
              className="flex min-w-0 flex-1 items-center gap-4 py-5 max-sm:gap-3">
              <span className="chapter-label">
                {study.done.includes(ch.id) ? (
                  <CheckCircle2 size={21} />
                ) : (
                  ch.label
                )}
              </span>
              <span>
                <strong>{ch.name}</strong>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {ch.guide.hook}
                </span>
                <span className="text-xs font-medium text-primary">
                  {masteryCounts[course.chapters.indexOf(ch)] ===
                  ch.cases.length
                    ? '핵심 숙달'
                    : '개념 숙달 ' +
                      masteryCounts[course.chapters.indexOf(ch)] +
                      ' / ' +
                      ch.cases.length}
                </span>
              </span>
            </Link>
            <Link
              className="hidden items-center gap-1 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-primary md:flex"
              to={course.path + '/' + ch.id + '/code'}>
              <CodeXml size={16} />
              코드 {ch.code}개
            </Link>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground max-sm:hidden"
              asChild>
              <Link
                to={course.path + '/practice?range=' + ch.id}
                aria-label={ch.name + ' 문제 풀이'}>
                <NotebookPen />
                {ch.guide.questions.length}문제
              </Link>
            </Button>
            <Mark ch={ch} study={study} />
            <Link
              className="p-2 max-sm:hidden"
              aria-label={ch.name + ' 열기'}
              to={course.path + '/' + ch.id}>
              <ChevronRight size={17} />
            </Link>
          </div>
        ))}
      </Card>
      {study.marks.some((id) => course.chapters.some((c) => c.id === id)) && (
        <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <BookmarkCheck size={16} />
          저장한 단원은 상단 북마크에서 다시 볼 수 있어요.
        </div>
      )}
    </main>
  );
}
