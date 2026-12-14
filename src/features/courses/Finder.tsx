import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { type Study } from '../records/useStudy';
import { courses, type Course } from './catalog';
import { plain } from './parser';
import { Mark } from './CourseNav';

export function Finder({
  bookmarks,
  study,
  close,
  current,
}: {
  bookmarks: boolean;
  study: Study;
  close: () => void;
  current?: Course;
}) {
  const [q, set] = useState('');
  const [filter, scope] = useState(current?.path || '');
  const term = q.trim().toLowerCase();
  const result = courses
    .filter((c) => !filter || c.path === filter)
    .flatMap((course) =>
      course.chapters.flatMap((ch) => {
        const base = { course, ch, path: course.path + '/' + ch.id, match: '' };

        if (bookmarks) {
          return study.marks.includes(ch.id) ? [base] : [];
        }
        if (!term) {
          return [base];
        }

        const results: (typeof base)[] = [];
        const guide = ch.guide;

        if (
          [
            ch.name,
            ch.takeaway,
            guide.hook,
            ch.focus.title,
            ...ch.focus.rows.flat(),
            guide.warning,
            ...ch.examples.flatMap((e) => [e.essay, e.code, ...e.steps]),
            ...guide.concepts.flat(),

            ...ch.cases.flatMap((c) => [c.name, c.fact, c.trap]),
          ]
            .join(' ')
            .toLowerCase()
            .includes(term)
        ) {
          results.push({ ...base, match: guide.hook });
        }

        ch.studyTopics.forEach((topic, t) => {
          if (
            (topic.name + ' ' + topic.tip + ' ' + topic.note)
              .toLowerCase()
              .includes(term)
          ) {
            results.push({
              ...base,
              match: topic.name + ' · ' + topic.tip,
              path: base.path + '#note' + t,
            });
          }
        });
        let section = '';
        ch.blocks.forEach((b, i) => {
          if (b.type === 'line') {
            return;
          }

          const body = b.alt || (b.type === 'code' ? b.body : plain(b.body));
          const at = body.toLowerCase().indexOf(term);

          if (at < 0) {
            return;
          }

          section = b.section;
          results.push({
            ...base,
            match:
              b.type === 'title'
                ? body
                : section + ' · ' + body.slice(Math.max(at - 18, 0), at + 66),
            path: base.path + '/book#b' + i,
          });
        });
        return results;
      }),
    );
  return (
    <Dialog title={bookmarks ? '북마크' : '학습 자료 검색'} onClose={close}>
      {!bookmarks && (
        <div className="mx-5 mt-4 flex items-center gap-3 rounded-xl border px-4 focus-within:border-primary">
          <Search size={18} />
          <input
            placeholder="단원명, 개념, 코드 검색"
            className="h-12 w-full bg-transparent outline-none!"
            value={q}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && result.length) {
                document.getElementById('first-result')?.click();
              }
            }}
          />
        </div>
      )}
      <div className="flex flex-wrap gap-1 px-4 py-3">
        {[{ name: '전체', path: '' }, ...courses].map((c) => (
          <Button
            key={c.path}
            size="sm"
            className="px-2.5 text-[13px]"
            variant={c.path === filter ? 'secondary' : 'ghost'}
            onClick={() => scope(c.path)}>
            {c.name}
          </Button>
        ))}
      </div>
      <div className="overflow-y-auto border-t p-3">
        {!result.length && (
          <div className="p-9 text-center text-sm text-muted-foreground">
            {bookmarks
              ? '저장한 단원이 없습니다. 단원의 북마크 아이콘을 눌러 보세요.'
              : '검색 결과가 없습니다. 다른 키워드를 입력해 보세요.'}
          </div>
        )}
        {result.map(({ course, ch, match, path }, i) => (
          <div
            key={path}
            className={
              course.theme + ' flex items-center rounded-xl hover:bg-muted'
            }>
            <Link
              id={i === 0 ? 'first-result' : undefined}
              className="min-w-0 flex-1 p-3"
              to={path}
              onClick={close}>
              <div className="text-xs font-bold text-primary">
                {course.name} · {ch.label}
              </div>
              <div className="mt-1 font-semibold">{ch.name}</div>
              {match && (
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {match}
                </p>
              )}
            </Link>
            {bookmarks && <Mark study={study} ch={ch} />}
          </div>
        ))}
      </div>
    </Dialog>
  );
}
