import { renderEssay } from '../questions/core/essays.ts';
import type { Question } from '../questions/guide';
import { coreChecks } from './coreChecks.ts';
import type { Pass, Story } from './reading.ts';
import { springChecks } from './springChecks.ts';
import { javaChecks } from './javaChecks.ts';

export type Check = Pick<
  Story,
  'question' | 'choices' | 'answer' | 'reason'
> & { code?: string; lang?: string };
export type Scenario = (
  n: number,
  variant: number,
) => {
  question: string;
  code: string;
  lang?: string;
  options: [string, string, string];
  reason: string;
};

// Saved passes reference this version. Keep v1 immutable when adding future versions.
const v1: Record<string, Scenario> = { ...springChecks, ...javaChecks };

function scenario(seed: number, id: string) {
  const salt = Number(id.slice(1)) + (id.startsWith('j') ? 12 : 0);
  // Each step advances by one or two, never reusing the preceding condition.
  const phase = seed + salt * 13;
  const variant = (phase + Math.floor(phase / (4 + (salt % 7)))) % 3;
  return { salt, variant };
}

// Reading essays v1. Preserve this mapping for saved rounds, including pre-quiz rounds.
// Use the next condition so a multiple-choice answer cannot give away this exercise.
export function readingEssay(pass: Pass, template: Question) {
  const seed = pass.quiz?.seed ?? pass.start % 1000000;
  const { salt, variant } = scenario(seed, template.chapter);
  const group = (seed * 53 + salt * 17) % 2303;
  return renderEssay(template, group * 3 + ((variant + 1) % 3));
}

export function checkpoint(pass: Pass, story: Story): Check {
  if (!pass.quiz) {
    return {
      question: story.question,
      choices: story.choices,
      answer: story.answer,
      reason: story.reason,
    };
  }

  const { seed } = pass.quiz;
  const { salt, variant } = scenario(seed, story.id);
  const n = 10 + ((seed * 73 + salt * 41) % 997);
  const {
    question,
    code,
    lang = 'java',
    options,
    reason,
  } = (pass.quiz.version === 2 ? coreChecks : v1)[story.id](n, variant);
  const [correct, ...choices] = options;
  // A separate mix prevents the position of the answer from revealing the scenario.
  const order = Math.imul(seed ^ (salt * 131), 0x9e3779b1) >>> 0;
  const answer = (order >>> 16) % 3;

  if (order & 0x100) {
    choices.reverse();
  }

  choices.splice(answer, 0, correct);
  return { question, code, lang, choices, answer, reason };
}
