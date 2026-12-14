import { Review, clock } from './Review';
import { examinable } from '../questions/syllabus';
import { FocusLink, ScopeInfo } from './CustomExam';
import { useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import {
  ChartNoAxesCombined,
  ChevronRight,
  Check,
  RotateCcw,
  CircleCheck,
  CircleX,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { type Course } from '../courses/catalog';
import { Analysis } from '../history/History';
import { examQuestions, slot, score, modes, mistakes, type Exam } from './exam';
import { types, type Question } from '../questions/guide';
import { freshPath } from '../questions/QuestionFields';
import { Crumbs, type Props } from '../courses/CourseNav';

export function RoundResult({ course, study }: Props) {
  const round = Number(useParams().round);
  const history = study.history?.[course.path] ?? [];
  const exam = history[round - 1];

  if (!exam) {
    return <Navigate to={course.path + '/history'} replace />;
  }

  const list = examQuestions(course.archive, exam);
  return (
    <main className="wrap page max-w-[820px]">
      <Crumbs course={course} title="모의고사 결과" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h1>
          {round}회 · {modes[exam.mode]}
          {exam.mode === 'wrong'
            ? exam.variant
              ? ' · 새 동적 문제'
              : ' · 원래 문제'
            : ''}
        </h1>
        <Button variant="outline" asChild>
          <Link to={course.path + '/exam?mode=' + exam.mode}>
            <RotateCcw />
            {study.exams?.[slot(course.path, exam.mode)]
              ? '이어서 풀기'
              : '새 시험'}
          </Link>
        </Button>
      </div>
      <Result
        key={exam.start}
        course={course}
        exam={exam}
        list={list}
        round={round}
      />
    </main>
  );
}

function Result({
  exam,
  course,
  list,
  round,
}: {
  round: number;
  exam: Exam;
  course: Course;
  list: Question[];
}) {
  const eligibleMisses = mistakes(course.reviewPool, [exam], {}, '1').length;
  const [wrongOnly, filter] = useState(false);

  const correct = (qs: Question[]) => qs.filter((q) => exam.marks[q.id]).length;

  return (
    <>
      <Card className="reading text-center">
        <strong className="text-[52px] font-semibold tracking-tight text-primary">
          {score(exam)}점
        </strong>
        <p>
          {list.length}문항 중 {correct(list)}문항 정답 · 소요 시간{' '}
          {clock(exam.end! - exam.start)}
        </p>
        <ScopeInfo course={course} exam={exam} />
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {exam.scope && (
            <Button variant="outline" asChild>
              <Link to={course.path + '/exam?mode=custom&repeat=' + round}>
                같은 조건으로 다시 풀기
              </Link>
            </Button>
          )}
          <Button variant="outline" asChild>
            <Link to={course.path + '/history'}>
              <ChartNoAxesCombined />
              성적 분석
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={course.path + '/practice?range=wrong'}>
              과목 오답 노트
            </Link>
          </Button>
          {eligibleMisses > 0 && (
            <Button asChild>
              <Link to={course.path + '/exam?mode=wrong&source=' + round}>
                이번 오답 {eligibleMisses}문항 재시험
              </Link>
            </Button>
          )}
        </div>
      </Card>
      <FocusLink course={course} exams={[exam]} focus={String(round)} />
      <details className="review mt-4">
        <summary>
          <strong>이번 회차 단원별 · 유형별 정답률</strong>
          <ChevronDown className="ml-auto" />
        </summary>
        <Analysis course={course} exams={[exam]} />
      </details>
      <div className="mt-8 mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">문항별 해설</h2>
        <Button
          size="sm"
          aria-pressed={wrongOnly}
          variant={wrongOnly ? 'secondary' : 'outline'}
          onClick={() => filter(!wrongOnly)}>
          {wrongOnly && <Check />}오답만 보기
        </Button>
      </div>
      {wrongOnly && correct(list) === list.length && (
        <p>모든 문제를 맞혔습니다.</p>
      )}
      {list.map((q, i) => {
        const ok = exam.marks[q.id],
          chapter = course.chapters.find((c) => c.id === q.chapter)!;
        return wrongOnly && ok ? null : (
          <details className="review" key={q.id}>
            <summary>
              {ok ? (
                <CircleCheck aria-label="정답" className="text-emerald-600" />
              ) : (
                <CircleX aria-label="오답" className="text-red-500" />
              )}
              <div>
                <strong>
                  {i + 1}번 · {types[q.type]}
                </strong>
                <p className="text-sm text-muted-foreground">
                  {chapter.label} · {chapter.name}
                </p>
              </div>
              <ChevronDown className="ml-auto" />
            </summary>
            <div className="reading border-t">
              <Review q={q} answer={exam.answers[q.id]} />
              {examinable(q) && (
                <div className="mt-4">
                  <Button variant="outline" asChild>
                    <Link to={course.path + '/practice' + freshPath(q)}>
                      <RotateCcw />새 조건으로 다시 풀기
                    </Link>
                  </Button>
                </div>
              )}
              <Link
                className="mt-4 inline-flex items-center text-sm text-primary"
                to={course.path + '/' + chapter.id}>
                단원 복습하기
                <ChevronRight size={16} />
              </Link>
            </div>
          </details>
        );
      })}
    </>
  );
}
