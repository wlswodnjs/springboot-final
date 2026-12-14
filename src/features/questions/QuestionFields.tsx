import { EssayPlan } from './EssaySteps';
import { type Question } from './guide';
import { Code } from '../../shared/Code';

export function Prompt({ q }: { q: Question }) {
  return (
    <>
      {q.dynamic && (
        <span className="mt-4 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {q.id.includes('~h1:') ? '새 변형 문제' : '동적 문제'}
        </span>
      )}
      <h2 className="my-5 text-[21px] font-bold leading-snug tracking-tight">
        {q.prompt}
      </h2>
      {q.code && <Code body={q.code} lang={q.lang} defaultWrap={q.dynamic} />}
      {q.clues && (
        <ol className="mb-5 whitespace-pre-wrap space-y-2 rounded-xl bg-muted p-4 leading-relaxed">
          {q.clues.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
      {q.statements && (
        <div className="mb-5 space-y-3 rounded-xl bg-muted p-5 leading-relaxed">
          {q.statements.map((s, i) => (
            <div key={s} className="flex gap-2">
              <strong>{'ㄱㄴㄷ'[i]}.</strong>
              {s}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function Fields({
  q,
  answer,
  set,
  shown = false,
}: {
  q: Question;
  answer: string;
  set: (s: string) => void;
  shown?: boolean;
}) {
  const essay = q.type === 4;
  return (
    <>
      <Prompt q={q} />
      {q.options ? (
        <div className="space-y-2">
          {q.options.map((o, i) => (
            <label
              className={
                'option ' +
                (shown && q.solution === o
                  ? 'correct'
                  : answer === o
                    ? shown
                      ? 'wrong'
                      : 'picked'
                    : '')
              }
              key={o}>
              <input
                type="radio"
                name={q.id}
                className="sr-only"
                disabled={shown}
                checked={answer === o}
                onChange={() => set(o)}
              />
              <span>{i + 1}</span>
              {o}
            </label>
          ))}
        </div>
      ) : essay ? (
        <>
          <EssayPlan q={q} />
          <label htmlFor={'essay-' + q.id}>내 답안</label>
          <p className="mt-1 mb-2 text-sm text-muted-foreground">
            {q.writing
              ? '위 세 항목에 한 문장씩 답해 보세요. 근거가 되는 코드나 값도 함께 쓰세요.'
              : '코드의 초기 상태, 처리 과정, 최종 결과를 순서대로 적어 보세요.'}
          </p>
          <textarea
            id={'essay-' + q.id}
            aria-label="서술형 답안"
            value={answer}
            readOnly={shown}
            onChange={(e) => set(e.target.value)}
            rows={6}
            placeholder={
              q.writing
                ? '1. 첫 번째 판단과 근거\n2. 코드에서 확인한 과정\n3. 최종 결과와 이유'
                : '답안을 입력하세요.'
            }
          />
        </>
      ) : (
        <input
          aria-label="정답"
          autoComplete="off"
          spellCheck="false"
          className="answer"
          value={answer}
          readOnly={shown}
          onChange={(e) => set(e.target.value)}
          placeholder={
            q.id.includes('~h1:p')
              ? '첫 답 | 별도 사례의 숫자'
              : q.dynamic && /^\d+$/.test(q.solution)
                ? '숫자만 입력'
                : q.type === 1
                  ? '빈칸에 들어갈 코드 입력 (대소문자 구분)'
                  : '답을 입력하세요.'
          }
        />
      )}
    </>
  );
}

export function solution(q: Question) {
  return q.type !== 3 || q.solution.startsWith('/')
    ? q.solution
    : q.solution.split('/').join(' 또는 ');
}

export function freshPath(q: Question) {
  return '?range=' + q.chapter + '&review=' + encodeURIComponent(q.id);
}
