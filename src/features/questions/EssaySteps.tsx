import type { Question } from './guide';
import './essay.css';

export function EssayPlan({ q }: { q: Question }) {
  if (!q.writing) {
    return null;
  }

  return (
    <div className="essay-plan">
      <h3>답안 작성 순서</h3>
      <ol className="steps">
        {q.writing.map((step, i) => (
          <li key={step}>
            <strong>{i + 1}</strong>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function EssayAnswer({ q }: { q: Question }) {
  return (
    <ol className="steps essay-key">
      {q.solution.split('\n').map((answer, i) => (
        <li key={i}>
          <strong>{i + 1}</strong>
          <div>
            {q.writing && <b>{q.writing[i]}</b>}
            <p>{answer}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
