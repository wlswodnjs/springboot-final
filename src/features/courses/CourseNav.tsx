import { Bookmark, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
import type { Study } from '../records/useStudy';
import type { Course, Chapter } from './catalog';

export type Props = { course: Course; study: Study };

export function Mark({ study, ch }: { study: Study; ch: Chapter }) {
  const marked = study.marks.includes(ch.id);
  return (
    <Button
      variant="ghost"
      size="icon"
      className={marked ? 'text-primary' : 'text-muted-foreground'}
      aria-label={ch.name + (marked ? ' 북마크 해제' : ' 북마크 추가')}
      aria-pressed={marked}
      onClick={() => study.toggle('marks', ch.id)}>
      <Bookmark fill={marked ? 'currentColor' : 'none'} />
    </Button>
  );
}

export function Crumbs({ course, title }: { course: Course; title?: string }) {
  return (
    <div className="crumbs">
      <Link to="/">과목 선택</Link>
      <ChevronRight size={14} />
      <Link to={course.path}>{course.name}</Link>
      {title && (
        <>
          <ChevronRight size={14} />
          <span>{title}</span>
        </>
      )}
    </div>
  );
}
