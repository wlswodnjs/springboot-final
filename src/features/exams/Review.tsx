import { EssayAnswer } from '../questions/EssaySteps';
import { type Question } from '../questions/guide';
import { Fields, Prompt, solution } from '../questions/QuestionFields';

export function clock(ms: number) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(sec / 60), sec % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

export function Review({ q, answer }: { q: Question; answer?: string }) {
  return (
    <>
      {q.options ? (
        <Fields q={q} shown answer={answer || ''} set={() => {}} />
      ) : (
        <Prompt q={q} />
      )}
      <div className="my-4 rounded-xl bg-muted p-4">
        <strong className="block text-sm">내 답안</strong>
        <p className="whitespace-pre-wrap">{answer?.trim() || '미작성'}</p>
      </div>
      <strong className="text-primary">
        {q.type === 4 ? '모범 답안' : '정답'}
      </strong>
      {q.type === 4 ? (
        <EssayAnswer q={q} />
      ) : (
        <>
          <p className="font-semibold">{solution(q)}</p>
          <p>{q.why}</p>
        </>
      )}
    </>
  );
}
