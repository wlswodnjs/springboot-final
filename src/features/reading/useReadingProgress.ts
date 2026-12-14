import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { Position, Pass } from './reading';
import type { Change } from './ReadingChapter';

const readingLine = (bar: Element) => bar.getBoundingClientRect().bottom + 16;

function jumpTo(position: Position) {
  const chapter = document.getElementById(position.chapter);

  if (!chapter) {
    return;
  }

  const node =
    Array.from(chapter.querySelectorAll<HTMLElement>('[data-part]')).find(
      (el) => el.dataset.part === position.part,
    ) ?? chapter;
  const rect = node.getBoundingClientRect();
  const top =
    position.part === 'intro' && position.offset === 0
      ? chapter.getBoundingClientRect().top
      : rect.top + position.offset * rect.height;
  const line = readingLine(document.querySelector('.reader-bar')!);
  window.scrollTo(0, Math.max(0, window.scrollY + top - line));
}

// Persist a logical block and a relative offset, not device-specific page pixels.
export function useReadingProgress(pass: Pass, first: string, change: Change) {
  const [progress, setProgress] = useState({
    id: pass.position?.chapter ?? first,
    percent: 0,
  });
  const initial = useRef(pass.position);
  const jump = useCallback(
    (chapter: string, part = 'intro') => jumpTo({ chapter, part, offset: 0 }),
    [],
  );
  useLayoutEffect(() => {
    const articles = Array.from(
      document.querySelectorAll<HTMLElement>('.reader-chapter'),
    );
    const bar = document.querySelector<HTMLElement>('.reader-bar')!;
    const restore = history.scrollRestoration;
    history.scrollRestoration = 'manual';

    if (initial.current) {
      jumpTo(initial.current);
    } else {
      window.scrollTo(0, 0);
    }

    // On a cold load the web font can change the height of all preceding chapters.
    const y = window.scrollY;
    let mounted = true;

    if (initial.current && document.fonts.status === 'loading') {
      document.fonts.ready.then(() => {
        if (mounted && initial.current && Math.abs(window.scrollY - y) < 2) {
          jumpTo(initial.current);
          scroll();
        }
      });
    }

    let timer = 0,
      frame = 0;
    let pending: Position | undefined;

    const commit = () => {
      window.clearTimeout(timer);
      const position = pending;

      if (!position) {
        return;
      }

      pending = undefined;
      change((p) =>
        p.position?.chapter === position.chapter &&
        p.position.part === position.part &&
        p.position.offset === position.offset
          ? p
          : { ...p, position },
      );
    };

    const measure = () => {
      const line = readingLine(bar);
      const chapter =
        articles.findLast(
          (node) => node.getBoundingClientRect().top <= line + 12,
        ) ?? articles[0];
      const parts = Array.from(
        chapter.querySelectorAll<HTMLElement>('[data-part]'),
      );
      const part =
        parts.findLast((el) => el.getBoundingClientRect().top <= line + 1) ??
        parts[0];
      const block = part.getBoundingClientRect();
      const rect = chapter.getBoundingClientRect();
      const offset =
        Math.round(
          Math.max(
            0,
            Math.min(1, (line - block.top) / Math.max(1, block.height)),
          ) * 10000,
        ) / 10000;
      const percent = Math.max(
        0,
        Math.min(
          100,
          Math.round(
            (100 * (line - rect.top)) /
              Math.max(1, rect.height - window.innerHeight + line),
          ),
        ),
      );
      const id = chapter.id;
      setProgress((prev) =>
        prev.id === id && prev.percent === percent ? prev : { id, percent },
      );
      pending = { chapter: id, part: part.dataset.part!, offset };
    };

    const scroll = () => {
      window.cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
      window.clearTimeout(timer);
      timer = window.setTimeout(commit, 240);
    };

    const flush = () => {
      measure();
      flushSync(commit);
    };

    const visibility = () => {
      if (document.hidden) {
        flush();
      }
    };

    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', visibility);
    measure();
    timer = window.setTimeout(commit, 240);
    return () => {
      mounted = false;
      history.scrollRestoration = restore;
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', visibility);
      window.cancelAnimationFrame(frame);
      commit();
    };
  }, [change]);
  return { ...progress, jump };
}
