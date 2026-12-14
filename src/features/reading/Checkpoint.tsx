import { ReadingEssay } from './ReadingEssay';
import { useState } from 'react';
import { Check, RotateCcw, ArrowLeft } from 'lucide-react';
import { Code } from '../../shared/Code';
import type { Course } from '../courses/catalog';
import type { Change } from './ReadingChapter';
import type { Pass } from './reading';
import { stories } from './content';
import { checkpoint } from './checkpoints';

export function Checkpoint({
  pass,
  id,
  change,
}: {
  pass: Pass;
  id: string;
  change?: Change;
}) {
  const q = checkpoint(pass, stories[id]);
  const original = pass.answers[id];
  const [practice, retry] = useState<number | null>();
  const selected = practice === undefined ? original : practice;
  const answered = selected != null;

  function choose(i: number) {
    if (!change) {
      return;
    }
    if (original !== undefined) {
      retry(i);
      return;
    }

    change((p) =>
      p.answers[id] !== undefined
        ? p
        : { ...p, answers: { ...p.answers, [id]: i } },
    );
  }

  return (
    <section className="reader-check" data-part="check">
      <div className="reader-kicker">
        이해도 확인 · {pass.quiz ? '회독별 문제' : '기존 문제'}
      </div>
      <h3>{q.question}</h3>
      {q.code && <Code lang={q.lang} body={q.code} defaultWrap defer />}
      {practice !== undefined && (
        <div className="reader-practice">
          다시 풀기 중입니다. 처음 제출한 답은 그대로 유지됩니다.
          <button className="reader-link" onClick={() => retry(undefined)}>
            첫 답변 보기
          </button>
        </div>
      )}
      {q.choices.map((option, i) => (
        <button
          className="reader-choice"
          key={i}
          disabled={answered || !change}
          aria-pressed={selected === i}
          data-result={
            answered
              ? i === q.answer
                ? 'right'
                : selected === i
                  ? 'wrong'
                  : ''
              : undefined
          }
          onClick={() => choose(i)}>
          <span>{i + 1}</span>
          {option}
          {answered && i === q.answer && <Check size={18} aria-label="정답" />}
        </button>
      ))}
      <div aria-live="polite">
        {answered && (
          <div className="reader-feedback">
            <strong>
              {selected === q.answer ? '정답입니다' : '오답입니다'} · 내 답{' '}
              {selected + 1}번 · 정답 {q.answer + 1}번
            </strong>
            <p>{q.reason}</p>
            {change && (
              <button className="reader-link" onClick={() => retry(null)}>
                <RotateCcw size={14} />
                다시 풀기
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function AnswerReview({
  course,
  pass,
  number,
  onBack,
}: {
  course: Course;
  pass: Pass;
  number: number;
  onBack: () => void;
}) {
  const answered = course.chapters.filter(
    (ch) => pass.answers[ch.id] !== undefined || pass.essays?.[ch.id],
  );
  const [index, select] = useState(0);
  const ch = answered[index] ?? answered[0];
  return (
    <div className="reader-history">
      <button className="reader-link" onClick={onBack}>
        <ArrowLeft size={16} /> 회독 목록
      </button>
      <h3>{number}회독 · 제출한 답변</h3>
      {ch && (
        <>
          <select
            aria-label="확인할 문제"
            value={ch.id}
            onChange={(e) =>
              select(answered.findIndex((c) => c.id === e.target.value))
            }>
            {answered.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} · {c.name} ·{' '}
                {pass.answers[c.id] === undefined
                  ? ''
                  : checkpoint(pass, stories[c.id]).answer ===
                      pass.answers[c.id]
                    ? '정답'
                    : '오답'}
                {pass.essays?.[c.id] &&
                  (pass.answers[c.id] === undefined ? '서술형' : ' · 서술형')}
              </option>
            ))}
          </select>
          {pass.essays?.[ch.id] && (
            <section className="reader-check">
              <h3>서술형 연습</h3>
              <ReadingEssay key={ch.id} ch={ch} pass={pass} />
            </section>
          )}
          {pass.answers[ch.id] !== undefined && (
            <Checkpoint key={ch.id} id={ch.id} pass={pass} />
          )}
        </>
      )}
    </div>
  );
}
