import { Fragment } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Chapter } from '../courses/catalog';
import type { Props } from '../courses/CourseNav';
import { mastery } from '../questions/revision';
import './guide.css';

export const guideNav = [
  ['overview', '핵심 개념'],
  ['flow', '작동 과정'],
  ['examples', '서술형 연습'],
  ['compare', '시험 전 점검'],
];

function paragraphs(note: string) {
  const sentences = note.split(/(?<=다\.)\s+/);
  const result: string[] = [];

  for (let i = 0; i < sentences.length; i += 2) {
    result.push(sentences.slice(i, i + 2).join(' '));
  }

  return result;
}

function Text({ value }: { value: string }) {
  return (
    <>
      {value
        .split(
          /(<[a-z]+>[^<>]+<\/[a-z]+>|[#$]\{[^}]+\}|@[a-zA-Z]+(?:\([^)]*\))?|[a-zA-Z][\w]*[.:][a-zA-Z][\w.]*|[a-zA-Z][\w]*\([^)]*\)|[a-zA-Z]+<[a-zA-Z, ]+>)/g,
        )
        .map((part, i) =>
          i % 2 ? (
            <code key={i}>{part}</code>
          ) : (
            <Fragment key={i}>{part}</Fragment>
          ),
        )}
    </>
  );
}

export function FocusList({ ch }: { ch: Chapter }) {
  const g = ch.guide;
  return (
    <>
      <dl className="focus-list">
        {ch.focus.rows.map(([term, rule, example]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>
              <p>
                <Text value={rule} />
              </p>
              <p className="focus-example">
                <Text value={example} />
              </p>
            </dd>
          </div>
        ))}
      </dl>
      <details className="lesson-basics">
        <summary>
          기초 개념 다시 보기 <ChevronDown size={17} />
        </summary>
        <dl>
          {g.concepts.map(([name, text]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                <Text value={text} />
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </>
  );
}

export function TopicNote({ note, tip }: { note?: string; tip: string }) {
  return (
    <>
      {note &&
        paragraphs(note).map((part, k) => (
          <p key={k}>
            <Text value={part} />
          </p>
        ))}
      <div className="tip">
        <strong>시험 포인트</strong> <Text value={tip} />
      </div>
    </>
  );
}

export function ExamReview({
  ch,
  quiz,
  study,
}: {
  ch: Chapter;
  quiz: string;
  study: Props['study'];
}) {
  const g = ch.guide;
  return (
    <>
      <aside className="tip">
        <strong>혼동 주의</strong> <Text value={g.warning} />
      </aside>
      <p className="lesson-help">
        아래 설명이 왜 틀렸는지 생각해 보세요. 항목을 누르면 올바른 설명이
        나옵니다.
      </p>
      {ch.cases.map((item) => {
        const status = mastery(item.questions, study.summary);
        return (
          <div key={item.id} className="lesson-review">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3>{item.name}</h3>
              <Link className="lesson-more" to={quiz + '&concept=' + item.id}>
                {status.passed && <CheckCircle2 size={15} />}
                {status.label} · {status.correct}/{item.questions.length} 유형
                연습 <ArrowRight size={14} />
              </Link>
            </div>
            <details>
              <summary>
                <span>틀린 설명</span>
                {item.trap}
                <ChevronDown size={16} />
              </summary>
              <p>
                <b>바른 설명</b> {item.fact}
              </p>
            </details>
          </div>
        );
      })}
      <p className="lesson-help">
        코드 빈칸 또는 서술형을 포함해 두 유형 이상을 맞히고 남은 오답을
        해결하면 해당 개념을 숙달합니다.
      </p>
    </>
  );
}
