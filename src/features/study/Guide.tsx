import { EssayAnswer, EssayPlan } from '../questions/EssaySteps';
import { essayExample } from '../questions/core/essays';
import { RelatedCode } from '../reading/RelatedCode';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Code } from '../../shared/Code';
import type { Chapter } from '../courses/catalog';
import type { Props } from '../courses/CourseNav';
import { FocusList, ExamReview, TopicNote, guideNav } from './GuideSections';

type GuideProps = {
  ch: Chapter;
  base: string;
  study: Props['study'];
  quiz: string;
};

function Heading({ step, title }: { step: number; title?: string }) {
  const [id, label] = guideNav[step - 1];
  return (
    <h2 id={id} className="lesson-heading">
      <span>0{step}</span>
      {title ?? label}
    </h2>
  );
}

export function Guide({ ch, base, study, quiz }: GuideProps) {
  const g = ch.guide;
  const topics = ch.studyTopics;
  const examples = ch.examples;
  const [selected, choose] = useState(0);
  const sample = examples[selected - 1];
  const written = essayExample(g.questions.find((q) => q.type === 4)!);
  return (
    <article className="exam-guide">
      <div className="lesson-question">
        <h2>{g.hook}</h2>
        <p>{ch.takeaway}</p>
      </div>
      <nav aria-label="핵심 정리 순서">
        {guideNav.map(([id, name], i) => (
          <Link key={id} to={'#' + id}>
            <b>{i + 1}</b>
            {name}
          </Link>
        ))}
      </nav>
      <Heading step={1} title={ch.focus.title} />
      <FocusList ch={ch} />
      <Heading step={2} title="주제별로 작동 과정 따라가기" />
      <ol className="lesson-flow">
        {topics.map(({ name, note, tip, index }, i) => (
          <li key={i} id={'note' + i}>
            <h3>{name}</h3>
            <TopicNote note={note} tip={tip} />
            <div className="topic-links">
              <RelatedCode ch={ch} i={i} />
              {index >= 0 && (
                <Link className="lesson-more" to={base + '/code#topic' + index}>
                  코드 모음에서 보기 <ArrowRight size={14} />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
      <Heading step={3} />
      <p className="lesson-help">
        {selected === 0
          ? '아래 세 질문에 한 문장씩 답해 본 뒤 모범 답안과 비교하세요.'
          : '제시된 코드에서 결과를 결정하는 줄을 찾고, 그 이유를 설명해 보세요.'}
      </p>
      <div
        className="lesson-samples"
        role="group"
        aria-label="서술형 예제 선택">
        <button onClick={() => choose(0)} aria-pressed={selected === 0}>
          답안 작성 연습
        </button>
        {examples.map((item, i) => (
          <button
            key={i}
            onClick={() => choose(i + 1)}
            aria-pressed={selected === i + 1}>
            {'name' in item ? item.name : '대표 예제'}
          </button>
        ))}
      </div>
      <section key={selected}>
        {selected === 0 ? (
          <>
            <h3>{written.prompt}</h3>
            <Code body={written.code!} lang={written.lang} defaultWrap />
            <EssayPlan q={written} />
            <details className="lesson-solution">
              <summary>
                항목별 모범 답안 <ChevronDown size={18} />
              </summary>
              <EssayAnswer q={written} />
              <Link className="lesson-more" to={quiz + '&type=4'}>
                서술형 문제로 연습하기 <ArrowRight size={14} />
              </Link>
            </details>
          </>
        ) : (
          <>
            <h3>{sample.essay}</h3>
            <Code body={sample.code} lang={sample.lang} defaultWrap />
            <details className="lesson-solution">
              <summary>
                단계별 모범 답안 <ChevronDown size={18} />
              </summary>
              <ol className="steps">
                {sample.steps.map((step, i) => (
                  <li key={i}>
                    <strong>{i + 1}</strong>
                    {step}
                  </li>
                ))}
              </ol>
            </details>
          </>
        )}
      </section>
      <Heading step={4} />
      <ExamReview ch={ch} quiz={quiz} study={study} />
      <div className="mt-5 flex flex-wrap gap-2">
        <Button asChild>
          <Link to={quiz}>
            핵심 {ch.guide.questions.length}문제 풀기 <ArrowRight />
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to={quiz + '&type=4'}>코드 흐름 서술하기</Link>
        </Button>
      </div>
    </article>
  );
}
