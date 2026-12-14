import { checkpoint } from './checkpoints';
import { AnswerReview } from './Checkpoint';
import { useCallback, useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  List,
  Plus,
  RotateCcw,
  BookOpen,
  ClipboardCheck,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Progress } from '@/shared/ui/progress';
import type { Props } from '../courses/CourseNav';
import {
  currentPass,
  labels,
  modes,
  reviewTopics,
  startPass,
  updatePass,
  type Mode,
  type Pass,
  type Reading,
} from './reading';
import { stories } from './content';
import { ReadingChapter, type Change } from './ReadingChapter';
import { useReadingProgress } from './useReadingProgress';
import './reading.css';

type ReaderProps = Props & { history: Reading; pass: Pass; change: Change };

export function ReadingPage({ course, study }: Props) {
  const [first] = useState(() => startPass());
  const history = study.reading?.[course.path] ?? first;
  const pass = currentPass(history)!;
  const { saveReading } = study;
  const change = useCallback<Change>(
    (fn) => {
      saveReading(course.path, (previous) => {
        const data = previous ?? first;

        if (
          data.active !== pass.start ||
          currentPass(data)?.mode !== pass.mode
        ) {
          return previous;
        }

        return updatePass(data, pass.start, fn);
      });
    },
    [saveReading, course.path, pass.start, pass.mode, first],
  );
  return (
    <Reader
      key={pass.start + pass.mode}
      course={course}
      study={study}
      pass={pass}
      history={history}
      change={change}
    />
  );
}

function Reader({ course, study, history, pass, change }: ReaderProps) {
  const [dialog, open] = useState<'toc' | 'review' | 'round' | null>(null);
  const [reviewStart, showAnswers] = useState<number>();
  const reviewIndex = history.rounds.findIndex((r) => r.start === reviewStart);
  const chapters = course.chapters.filter(
    (ch) => pass.mode !== 'final' || ch.later,
  );
  const { id, percent, jump } = useReadingProgress(
    pass,
    chapters[0].id,
    change,
  );
  const current = chapters.find((ch) => ch.id === id) ?? chapters[0];
  const number = history.rounds.indexOf(pass) + 1;
  const completed = chapters.filter((ch) => pass.done.includes(ch.id)).length;
  const weak = reviewTopics(course, pass);
  const tocRef = useRef<HTMLDivElement>(null);
  const mobileRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const panel = dialog === 'toc' ? mobileRef.current : tocRef.current;
      const item = panel?.querySelector<HTMLElement>(
        '[aria-current="location"]',
      );

      if (panel && item) {
        const top =
          item.getBoundingClientRect().top - panel.getBoundingClientRect().top;

        if (top < 0 || top + item.offsetHeight > panel.clientHeight) {
          panel.scrollTop += top - panel.clientHeight / 2;
        }
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [current.id, dialog]);

  function setMode(mode: Mode, chapter?: string, part = 'intro') {
    const target =
      chapter ??
      (mode === 'final' && !current.later
        ? course.chapters.find((ch) => ch.later)!.id
        : current.id);

    if (mode === pass.mode) {
      return;
    }

    change((p) => ({
      ...p,
      mode,
      position: { chapter: target, part, offset: 0 },
    }));
  }

  function selectPass(start?: number) {
    const now = Date.now();
    study.saveReading(course.path, (previous) => {
      const data = previous ?? history;
      return start ? { ...data, active: start } : startPass(data, now);
    });
    open(null);
  }

  function go(chapter: string, part = 'intro') {
    open(null);

    if (
      (pass.mode === 'code' && part !== 'intro') ||
      (pass.mode === 'final' && !chapters.some((ch) => ch.id === chapter))
    ) {
      setMode('all', chapter, part);
    } else {
      requestAnimationFrame(() => jump(chapter, part));
    }
  }

  const toc = (mobile = false) => (
    <div className="reader-menu">
      <div className="reader-menu-title">
        <strong>{course.name}</strong>
        <span>
          {completed} / {chapters.length} 완료
        </span>
      </div>
      <Progress
        value={(100 * completed) / chapters.length}
        aria-label="이번 회독 단원 완료율"
      />
      <div className="reader-list" ref={mobile ? mobileRef : tocRef}>
        {chapters.map((ch) => (
          <button
            key={ch.id}
            aria-current={ch.id === current.id ? 'location' : undefined}
            onClick={() => go(ch.id)}>
            <span>
              {pass.done.includes(ch.id) ? (
                <Check size={16} aria-label="완료" />
              ) : (
                ch.label.replace('CH ', '')
              )}
            </span>
            {ch.name}
          </button>
        ))}
      </div>
      <button className="reader-tool" onClick={() => open('review')}>
        <RotateCcw size={16} />
        복습할 주제 <b>{weak.length}</b>
        <ChevronRight size={16} />
      </button>
      <button className="reader-tool" onClick={() => open('round')}>
        <BookOpen size={16} />
        회독 관리 <b>{number}회독</b>
        <ChevronRight size={16} />
      </button>
    </div>
  );

  return (
    <main className="reader">
      <div className="reader-bar">
        <div className="wrap">
          <Link
            className="reader-back"
            to={course.path}
            aria-label="과목으로 돌아가기">
            <ArrowLeft size={18} />
            <span>{course.name.split(' ')[0]}</span>
          </Link>
          <h1 className="reader-bar-title">전체 흐름 학습</h1>
          <button className="reader-mobile" onClick={() => open('toc')}>
            <List size={18} />
            목차
          </button>
          <div className="reader-modes" role="group" aria-label="읽기 모드">
            {(Object.keys(modes) as Mode[]).map((k) => (
              <button
                key={k}
                aria-pressed={pass.mode === k}
                onClick={() => setMode(k)}>
                {modes[k]}
              </button>
            ))}
          </div>
          <select
            aria-label="읽기 모드"
            value={pass.mode}
            onChange={(e) => setMode(e.target.value as Mode)}>
            {Object.entries(modes).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <span className="reader-here">
            {current.label} · {percent}%
          </span>
        </div>
        <div
          className="reader-line"
          aria-label={current.label + ' 읽기 위치'}
          role="progressbar"
          aria-valuenow={percent}>
          <div style={{ width: percent + '%' }} />
        </div>
      </div>
      <div className="wrap reader-layout">
        <aside className="reader-aside" aria-label="전체 흐름 학습 목차">
          {toc()}
        </aside>
        <div className="reader-body">
          {chapters.map((ch, i) => (
            <ReadingChapter
              key={ch.id}
              course={course}
              study={study}
              pass={pass}
              change={change}
              ch={ch}
              next={chapters[i + 1]}
              jump={jump}
            />
          ))}
          <div className="reader-finish">
            <div className="reader-kicker">
              {number}회독 · {modes[pass.mode]}
            </div>
            <h2>
              {completed === chapters.length
                ? '선택한 범위를 모두 읽었습니다'
                : '여기까지의 학습을 정리해 보세요'}
            </h2>
            <p>
              읽기 완료 {completed} / {chapters.length}개 단원 · 회독 전체에서
              복습할 주제 {weak.length}개
            </p>
            <div className="reader-actions">
              <Button onClick={() => open('review')}>복습할 주제 보기</Button>
              <Button variant="outline" onClick={() => open('round')}>
                회독 관리
              </Button>
              <Button variant="outline" asChild>
                <Link to={course.path + '/exam'}>
                  모의고사 <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
      {dialog && (
        <Dialog
          title={
            dialog === 'toc'
              ? '학습 목차'
              : dialog === 'review'
                ? '복습할 주제'
                : '회독 관리'
          }
          onClose={() => {
            open(null);
            showAnswers(undefined);
          }}>
          {dialog === 'toc' ? (
            toc(true)
          ) : (
            <div className="reader-dialog" key={reviewStart ?? dialog}>
              {dialog === 'round' && reviewIndex >= 0 ? (
                <AnswerReview
                  course={course}
                  pass={history.rounds[reviewIndex]}
                  number={reviewIndex + 1}
                  onBack={() => showAnswers(undefined)}
                />
              ) : (
                <>
                  {dialog === 'review' ? (
                    <>
                      <p>
                        {weak.length
                          ? '다시 읽기와 이해 부족으로 표시한 주제입니다. 주제를 누르면 본문으로 이동합니다.'
                          : '주제 아래에서 ‘다시 읽기’ 또는 ‘이해 부족’을 선택하면 여기에 모입니다.'}
                      </p>
                      {weak.map(({ ch, topic, key, rating }) => (
                        <button
                          className="reader-review"
                          key={key}
                          onClick={() => go(ch.id, key.split('.')[1])}>
                          <small>
                            {ch.label} · {labels[rating]}
                          </small>
                          <strong>{topic.name}</strong>
                          <span>{topic.tip}</span>
                        </button>
                      ))}
                      {weak.length > 0 && (
                        <Button asChild className="mt-5">
                          <Link
                            to={
                              course.path + '/exam?mode=custom&focus=reading'
                            }>
                            <ClipboardCheck />이 단원으로 맞춤 모의고사
                          </Link>
                        </Button>
                      )}
                    </>
                  ) : (
                    <>
                      <p>
                        새 회독에서는 같은 개념을 다른 코드와 조건으로
                        확인합니다. 회독을 누르면 이어 읽고, 문제와 답변
                        보기에서는 그때의 이해도 확인 문제와 첫 답변, 서술형
                        답안과 모범 답안을 확인할 수 있습니다.
                      </p>
                      {history.rounds.map((r, i) => {
                        const count = Object.keys(r.answers).length;
                        const essays = Object.keys(r.essays ?? {}).length;
                        const correct = Object.entries(r.answers).filter(
                          ([id, v]) => checkpoint(r, stories[id]).answer === v,
                        ).length;
                        return (
                          <div key={r.start} className="reader-round">
                            <button
                              className="reader-review"
                              aria-pressed={r.start === pass.start}
                              onClick={() => selectPass(r.start)}>
                              <strong>
                                {i + 1}회독 · {modes[r.mode]}{' '}
                                {r.start === pass.start ? '· 현재' : ''}
                              </strong>
                              <span>
                                {new Date(r.start).toLocaleDateString('ko-KR')}{' '}
                                시작 · 완료 {r.done.length}/
                                {course.chapters.length}개 단원 · 이해도 확인{' '}
                                {correct}/{count} 정답 · 서술형 {essays}개 제출
                              </span>
                              {r.position && (
                                <small>
                                  이어 읽기 ·{' '}
                                  {stories[r.position.chapter].title}
                                </small>
                              )}
                            </button>
                            {count + essays > 0 && (
                              <button
                                className="reader-link"
                                aria-label={i + 1 + '회독 문제와 답변 보기'}
                                onClick={() => showAnswers(r.start)}>
                                문제와 답변 보기 <ChevronRight size={16} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                      <Button className="mt-5" onClick={() => selectPass()}>
                        <Plus />새 회독 시작
                      </Button>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </Dialog>
      )}
    </main>
  );
}
