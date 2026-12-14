type Pair<T> = [T, T];
type Contrast = [name: string, fact: string, trap: string];
type Case = [prompt: string, answer: string];
type Task = {
  aliases?: Record<string, string[]>;
  choose: [...Pair<Case>, string, string, string, string];
  fill: Pair<[prompt: string, code: string, why: string, lang?: string]>;
};
export type Lesson = {
  points: [Contrast, Contrast, Contrast];
  first: Task;
  recall: [...Pair<Case>, why: string];
  extra?: Task;
};
