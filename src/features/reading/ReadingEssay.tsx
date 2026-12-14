import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Code } from '../../shared/Code';
import type { Chapter } from '../courses/catalog';
import { EssayAnswer, EssayPlan } from '../questions/EssaySteps';
import { readingEssay } from './checkpoints';
import { essayLimit, type Pass } from './reading';
import type { Change } from './ReadingChapter';

export function ReadingEssay({
  ch,
  pass,
  change,
}: {
  ch: Chapter;
  pass: Pass;
  change?: Change;
}) {
  const q = readingEssay(
    pass,
    ch.guide.questions.find((item) => item.type === 4)!,
  );
  const answer = pass.essays?.[ch.id];
  const [draft, write] = useState('');
  const [preview, reveal] = useState(false);
  const solved = !!answer || preview;

  function submit() {
    if (!draft.trim() || !change) {
      return;
    }

    change((p) =>
      p.essays?.[ch.id]
        ? p
        : {
            ...p,
            essays: { ...p.essays, [ch.id]: draft.trim() },
          },
    );
  }

  return (
    <div className="reader-essay">
      <h4>{q.prompt}</h4>
      <Code body={q.code!} lang={q.lang} defaultWrap defer />
      {answer ? (
        <div className="reader-written">
          <strong>이번 회독에 제출한 답안</strong>
          <p>{answer}</p>
        </div>
      ) : (
        change && (
          <>
            <EssayPlan q={q} />
            <label>
              내 답안
              <textarea
                value={draft}
                rows={4}
                maxLength={essayLimit}
                onChange={(e) => write(e.target.value)}
                placeholder="위 질문에 순서대로 한 문장씩 답해 보세요."
              />
            </label>
            <p className="lesson-help">
              제출하면 첫 답안이 이번 회독에 저장됩니다. 모범 답안과 직접 비교해
              보세요.
            </p>
            <div className="reader-actions">
              <Button onClick={submit} disabled={!draft.trim()}>
                답안 제출하기
              </Button>
              <button
                className="reader-link"
                aria-expanded={preview}
                onClick={() => reveal(!preview)}>
                {preview ? '모범 답안 접기' : '작성 없이 모범 답안 보기'}{' '}
                <ChevronDown size={16} />
              </button>
            </div>
          </>
        )
      )}
      {solved && (
        <div className="reader-solution">
          <h4>항목별 모범 답안</h4>
          <EssayAnswer q={q} />
        </div>
      )}
    </div>
  );
}
