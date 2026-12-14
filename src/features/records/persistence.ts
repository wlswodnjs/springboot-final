import type { RecordBook } from './useStudy';

export const storageKey = 'devnote-v1';

// A single storage write keeps the previous value intact on quota errors.
export function replaceBook(
  storage: Pick<Storage, 'setItem'>,
  next: RecordBook,
) {
  storage.setItem(storageKey, JSON.stringify(next));
  return next;
}
