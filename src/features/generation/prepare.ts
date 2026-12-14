import {
  isCore,
  coreSeed,
  instanceSeed,
  instanceId,
} from '../questions/core/index.ts';
import type { Exam } from '../exams/exam';
import type { RecordBook } from '../records/useStudy';
import type { Question } from '../questions/guide';
import { baseId, lookup, replay } from '../questions/dynamic.ts';
import { fingerprint, localItem, validItem } from './variants.ts';

export function prepare(
  draft: Exam,
  path: string,
  archive: Question[],
  book: RecordBook,
): Exam {
  if (draft.mode === 'wrong' && !draft.variant) {
    return draft;
  }

  const bank = new Map(archive.map((q) => [q.id, q]));
  const hasLegacy = draft.ids.some((id) => {
    const item = lookup(bank, id);

    if (!item) {
      throw Error('기존 단원을 찾을 수 없습니다.');
    }

    return !isCore(item);
  });
  const latest = new Map<string, string>();
  const used = new Set<string>();
  const prior = new Set([
    ...Object.keys(book.results),
    ...(book.history?.[path] ?? []).flatMap((e) => e.ids),
    ...Object.entries(book.exams ?? {})
      .filter(([key]) => key.startsWith(path))
      .flatMap(([, e]) => e?.ids ?? []),
  ]);

  for (const id of prior) {
    const template = lookup(bank, id);

    if (template && isCore(template)) {
      latest.set(template.id, id);
    }
    if (!template || !hasLegacy || isCore(template)) {
      continue;
    }

    used.add(fingerprint(replay(bank, id)));
  }

  const ids = draft.ids.map((id) => {
    const base = bank.get(baseId(id));

    if (!base) {
      throw Error('기존 단원을 찾을 수 없습니다.');
    }
    if (isCore(base)) {
      // Another unfinished exam or a restored history may have no grades yet.
      // On a wrong-answer retry the source case already determined the variant.
      const initial = instanceSeed(id);
      const previous = draft.variant ? undefined : latest.get(base.id);
      const seed = coreSeed(
        base,
        initial,
        (candidate) => prior.has(candidate),
        previous,
      );
      const key = instanceId(base, seed);
      prior.add(key);
      return key;
    }

    let seed = crypto.getRandomValues(new Uint32Array(1))[0];

    for (
      let attempt = 0;
      attempt < 120;
      attempt++, seed = (seed + 2654435761) >>> 0
    ) {
      const item = localItem(base, seed, attempt >= 32);
      const key = fingerprint(item);

      if (used.has(key) || !validItem(item)) {
        continue;
      }

      used.add(key);
      return item.id;
    }

    throw Error(
      '새 조건을 충분히 만들지 못했습니다. 출제 범위를 넓히거나 다시 시도해 주세요.',
    );
  });
  return { ...draft, ids, start: Date.now() };
}
