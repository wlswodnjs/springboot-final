import { FocusList, TopicNote, ExamReview } from '../study/GuideSections';
import { ReadingEssay } from './ReadingEssay';
import { Checkpoint } from './Checkpoint';
import { RelatedCode } from './RelatedCode';
import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  CodeXml,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { Code } from '../../shared/Code';
import type { Chapter } from '../courses/catalog';
import { Button } from '@/shared/ui/button';
import { Mark, type Props } from '../courses/CourseNav';
import { stories } from './content';
import { labels, topicKey, type Pass, type Rating } from './reading';

export type Change = (fn: (pass: Pass) => Pass) => void;
type ChapterProps = Props & {
  ch: Chapter;
  pass: Pass;
  change: Change;
  next?: Chapter;
  jump: (id: string, part?: string) => void;
};

function RatingButtons({
  value,
  onChange,
}: {
  value?: Rating;
  onChange: (v: Rating) => void;
}) {
  return (
    <div className="reader-rate" role="group" aria-label="주제 이해도">
      {(['good', 'again', 'hard'] as const).map((k) => {
        const Icon =
          k === 'good' ? CheckCircle2 : k === 'again' ? RotateCcw : AlertCircle;
        return (
          <button
            key={k}
            data-rating={k}
            aria-pressed={value === k}
            onClick={() => onChange(k)}>
            <Icon size={14} />
            {labels[k]}
          </button>
        );
      })}
    </div>
  );
}

function Topic({
  ch,
  i,
  pass,
  change,
}: {
  ch: Chapter;
  i: number;
  pass: Pass;
  change: Change;
}) {
  const topic = ch.studyTopics[i],
    key = topicKey(ch.id, i);

  function rate(v: Rating) {
    change((r) => {
      const ratings = { ...r.ratings };

      if (ratings[key] === v) {
        delete ratings[key];
      } else {
        ratings[key] = v;
      }

      return { ...r, ratings };
    });
  }

  return (
    <section data-part={i} className="reader-topic">
      <h4>{topic.name}</h4>
      <div className="exam-guide">
        <TopicNote
          note={pass.mode === 'core' ? undefined : topic.note}
          tip={topic.tip}
        />
      </div>
      <div className="reader-topic-foot">
        <RatingButtons value={pass.ratings[key]} onChange={rate} />
        <RelatedCode ch={ch} i={i} />
      </div>
    </section>
  );
}

function FurtherExample({ example }: { example: Chapter['examples'][number] }) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        {'name' in example ? example.name + ' · ' : ''}
        {example.essay}
        <ChevronDown size={17} />
      </summary>
      {open && (
        <>
          <Code lang={example.lang} body={example.code} defaultWrap defer />
          <ol className="reader-steps">
            {example.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </>
      )}
    </details>
  );
}

export const ReadingChapter = memo(function ReadingChapter({
  course,
  study,
  ch,
  pass,
  change,
  next,
  jump,
}: ChapterProps) {
  const story = stories[ch.id],
    base = course.path + '/' + ch.id,
    done = pass.done.includes(ch.id);
  const full = pass.mode === 'all' || pass.mode === 'final';
  const quiz = course.path + '/practice?range=' + ch.id;
  const sections = [
    ...(pass.mode === 'code'
      ? []
      : [
          ['concepts', '핵심 개념'],
          ['0', pass.mode === 'core' ? '시험 포인트' : '작동 과정'],
        ]),
    ...(pass.mode === 'core' ? [] : [['example', '코드로 따라가기']]),
    ['essay', '서술형 연습'],
    ...(pass.mode === 'code' ? [] : [['compare', '시험 전 점검']]),
    ['check', '이해도 확인'],
  ];

  function complete() {
    change((p) => ({
      ...p,
      done: done ? p.done.filter((id) => id !== ch.id) : [...p.done, ch.id],
    }));
  }

  return (
    <article className="reader-chapter" id={ch.id} aria-label={story.title}>
      <header data-part="intro">
        <div className="reader-label">
          <span>{ch.label}</span>
          {ch.name}
          <Mark ch={ch} study={study} />
        </div>
        <h2>{story.title}</h2>
        <p className="reader-lead">{full ? story.intro : ch.takeaway}</p>
        <ol className="reader-flow" aria-label="처리 순서">
          {story.flow.map((stage, i) => (
            <li key={stage}>
              {i > 0 && <ChevronRight size={15} />}
              {stage}
            </li>
          ))}
        </ol>
        <nav className="reader-sections" aria-label={ch.name + ' 학습 순서'}>
          {sections.map(([part, name], i) => (
            <button key={part} onClick={() => jump(ch.id, part)}>
              <b>{i + 1}</b>
              {name}
            </button>
          ))}
        </nav>
      </header>
      {pass.mode !== 'code' && (
        <>
          <section className="reader-concepts exam-guide" data-part="concepts">
            <div className="lesson-question">
              <h3>{ch.guide.hook}</h3>
              {full && <p>{ch.takeaway}</p>}
            </div>
            <h4>{ch.focus.title}</h4>
            <FocusList ch={ch} />
          </section>
          <div className="reader-topics">
            <h3>
              {pass.mode === 'core'
                ? '주제별 시험 포인트'
                : '주제별로 작동 과정 따라가기'}
            </h3>
            {ch.studyTopics.map((_, i) => (
              <Topic key={i} ch={ch} i={i} pass={pass} change={change} />
            ))}
          </div>
        </>
      )}
      {pass.mode !== 'core' && (
        <section data-part="example" className="reader-example">
          <h3>
            <CodeXml size={22} /> 코드로 따라가기
          </h3>
          <Code lang={story.lang} body={story.code} defaultWrap defer />
          <ol className="reader-steps">
            {story.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          {pass.mode === 'code' && (
            <div className="reader-samples">
              <div className="reader-kicker">주제별 관련 코드</div>
              {ch.studyTopics.map((_, i) => (
                <RelatedCode key={i} ch={ch} i={i} showName />
              ))}
            </div>
          )}
        </section>
      )}
      <section data-part="essay">
        <h3>서술형 연습</h3>
        <ReadingEssay ch={ch} pass={pass} change={change} />
        {pass.mode !== 'core' && (
          <div className="reader-more">
            <div className="reader-kicker">다른 코드 예제와 모범 답안</div>
            {ch.examples.map((example, i) => (
              <FurtherExample key={i} example={example} />
            ))}
          </div>
        )}
      </section>
      {pass.mode !== 'code' && (
        <section data-part="compare" className="reader-compare">
          <h3>시험 전 점검</h3>
          <dl>
            {[0, 2].map((i) => (
              <div key={i}>
                <dt>{story.comparison[i]}</dt>
                <dd>{story.comparison[i + 1]}</dd>
              </div>
            ))}
          </dl>
          <div className="exam-guide">
            <ExamReview ch={ch} quiz={quiz} study={study} />
          </div>
        </section>
      )}
      <Checkpoint pass={pass} id={ch.id} change={change} />
      <footer data-part="end">
        <div className="reader-actions">
          <Button
            variant={done ? 'secondary' : 'default'}
            onClick={complete}
            aria-pressed={done}>
            {done ? <CheckCircle2 /> : <Circle />}
            {done ? '이번 회독 완료됨' : '이 단원 읽기 완료'}
          </Button>
          <Link className="reader-link" to={base + '/book'}>
            <BookOpen size={16} />
            교재 전체
          </Link>
          <Link className="reader-link" to={quiz}>
            핵심 문제 풀기 <ArrowRight size={15} />
          </Link>
        </div>
        <div className="reader-bridge">
          <div className="reader-kicker">
            {next ? '다음 단원으로 이어 보기' : '처음부터 끝까지 설명해 보기'}
          </div>
          <p>{story.bridge}</p>
          {next && (
            <button className="reader-next" onClick={() => jump(next.id)}>
              {next.label} · {stories[next.id].title}
              <ArrowRight size={17} />
            </button>
          )}
        </div>
      </footer>
    </article>
  );
});
