import type { Reading } from '../reading/reading';
import { byTemplate } from '../questions/dynamic';
import { withGrades } from '../questions/revision';
import { replaceBook, storageKey } from './persistence';
import {
  editPreset,
  type Preset,
  migrate,
  recordExam,
  type Exam,
  type Mode,
  type Records,
} from '../exams/exam';
import { useCallback, useMemo, useEffect, useRef, useState } from 'react';

export type RecordBook = Records & {
  marks: string[];
  done: string[];
  dark: boolean;
  reading?: Record<string, Reading>;
};
export type Study = ReturnType<typeof useStudy>;

function readBook(): RecordBook {
  try {
    const stored = localStorage.getItem(storageKey);

    if (stored) {
      return migrate(JSON.parse(stored));
    }
  } catch {}

  return { marks: [], done: [], results: {}, dark: false };
}

export function useStudy() {
  const [book, set] = useState(readBook);
  const [failed, report] = useState(false);
  // Avoid echoing changes from other tabs or writing a committed restore twice.
  const committed = useRef<RecordBook | null>(null);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === storageKey) {
        const incoming = readBook();
        committed.current = incoming;
        set(incoming);
      }
    };

    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', book.dark);

    try {
      if (committed.current !== book) {
        committed.current = replaceBook(localStorage, book);
      }

      report(false);
    } catch {
      report(true);
    }
  }, [book]);
  const saveReading = useCallback(
    (path: string, change: (r: Reading | undefined) => Reading | undefined) => {
      set((b) => {
        const old = b.reading?.[path];
        const next = change(old);
        return !next || next === old
          ? b
          : { ...b, reading: { ...b.reading, [path]: next } };
      });
    },
    [],
  );

  function toggle(key: 'done' | 'marks', id: string) {
    set((b) => ({
      ...b,
      [key]: b[key].includes(id)
        ? b[key].filter((x) => x !== id)
        : [...b[key], id],
    }));
  }

  function save(id: string, ok: boolean, seed?: number) {
    set((b) => {
      const orders = { ...b.orders };

      if (!ok && !id.includes('~') && seed !== undefined) {
        orders[id] = seed;
      } else {
        delete orders[id];
      }

      return { ...b, orders, results: withGrades(b.results, { [id]: ok }) };
    });
  }

  function saveExam(path: string, mode: Mode, exam?: Exam) {
    set((b) => recordExam(b, path, mode, exam));
  }

  function updatePreset(path: string, name: string, next?: Preset) {
    set((b) => editPreset(b, path, name, next));
  }

  function restore(next: RecordBook) {
    try {
      committed.current = replaceBook(localStorage, next);
      set(next);
      report(false);
      return true;
    } catch {
      return false;
    }
  }

  return {
    ...book,
    summary: useMemo(() => byTemplate(book.results), [book.results]),
    book,
    restore,
    saveReading,
    toggle,
    save,
    saveExam,
    updatePreset,
    failed,
    theme: () => set((b) => ({ ...b, dark: !b.dark })),
  };
}
