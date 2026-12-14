import type { Question } from './guide';

// Old attempts and backups resolve against the archive, never the current syllabus.
const retired = new Set([
  's1-1',
  's1-4',
  's3-2',
  's10-2',
  'j2-0',
  'j2-3',
  'j4-2',
  'j11-0',
  'j11-extra-0-0',
  'j11-extra-0-1',
  'j11-extra-0-2',
]);

export function examinable(q: Pick<Question, 'id'>) {
  const id = q.id.split('~')[0];
  return (
    !retired.has(id) && !/^s1-(?:case-[01]-|v1-[01]-|trace-|v1-trace)/.test(id)
  );
}
