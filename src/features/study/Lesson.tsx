import { Book } from './Book';
import { Guide } from './Guide';
import { guideNav } from './GuideSections';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CodeXml,
  FilePenLine,
  List,
  NotebookText,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Dialog } from '@/shared/ui/dialog';
import { Crumbs, Mark, type Props } from '../courses/CourseNav';

export function Lesson({ course, study }: Props) {
  const { id, tab = 'guide' } = useParams();
  const ch = course.chapters.find((c) => c.id === id);
  const [menu, setMenu] = useState(false);

  if (!ch || !['guide', 'book', 'code'].includes(tab)) {
    return <Navigate replace to={course.path} />;
  }

  const base = course.path + '/' + ch.id,
    done = study.done.includes(ch.id);
  const quiz = course.path + '/practice?range=' + ch.id;
  const next = course.chapters[course.chapters.indexOf(ch) + 1];
  const toc =
    tab === 'book'
      ? ch.blocks
          .map((b, i) => ({ name: b.section, id: i, b }))
          .filter((x) => x.b.type === 'title' && x.b.level! <= 3)
      : [];
  const navigation = (
    <div className="toc">
      {tab === 'guide' && (
        <>
          <strong>핵심 정리 목차</strong>
          {guideNav.map(([id, label]) => (
            <Link to={'#' + id} key={id} onClick={() => setMenu(false)}>
              {label}
            </Link>
          ))}
          <hr className="my-4" />
        </>
      )}
      {tab === 'code' && (
        <>
          <strong>코드 주제</strong>
          {ch.topics.map((topic, t) => (
            <Link key={t} to={'#topic' + t} onClick={() => setMenu(false)}>
              {topic.name}
            </Link>
          ))}
          <hr className="my-4" />
        </>
      )}
      {toc.length > 0 && (
        <>
          <strong>이 단원의 목차</strong>
          {toc.map((x) => (
            <Link to={'#b' + x.id} key={x.id} onClick={() => setMenu(false)}>
              {x.name}
            </Link>
          ))}
          <hr className="my-4" />
        </>
      )}
      <strong>전체 단원</strong>
      {course.chapters.map((c) => (
        <Link
          key={c.id}
          className={id === c.id ? 'active' : ''}
          onClick={() => setMenu(false)}
          to={course.path + '/' + c.id + (tab === 'guide' ? '' : '/' + tab)}>
          <span>
            {study.done.includes(c.id) ? <Check size={14} /> : c.label}
          </span>
          {c.name}
        </Link>
      ))}
    </div>
  );
  return (
    <main className="wrap page">
      <Crumbs course={course} title={ch.label} />
      <div className="lesson">
        <aside className="sidebar">{navigation}</aside>
        {menu && (
          <Dialog title="학습 목차" onClose={() => setMenu(false)}>
            <div className="overflow-auto p-4">{navigation}</div>
          </Dialog>
        )}
        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-bold text-primary">{ch.label}</span>
            <div className="flex items-center">
              <Button
                className="lg:hidden"
                size="sm"
                variant="ghost"
                onClick={() => setMenu(true)}>
                <List />
                목차
              </Button>
              <Mark study={study} ch={ch} />
              <Button
                size="sm"
                variant={done ? 'secondary' : 'outline'}
                aria-pressed={done}
                onClick={() => study.toggle('done', ch.id)}>
                <CheckCircle2 />
                {done ? '읽기 완료됨' : '읽기 완료'}
              </Button>
            </div>
          </div>
          <h1>{ch.name}</h1>
          <nav className="tabs">
            {[
              ['guide', '핵심 정리', NotebookText],
              ['book', '교재 전체', BookOpen],
              ['code', '코드 모음', CodeXml],
              ['quiz', '문제 풀이', FilePenLine],
            ].map(([value, label, Icon]) => (
              <Link
                key={String(value)}
                className={tab === value ? 'active' : ''}
                to={
                  value === 'guide'
                    ? base
                    : value === 'quiz'
                      ? quiz
                      : base + '/' + String(value)
                }>
                <Icon size={17} />
                {String(label)}
              </Link>
            ))}
          </nav>
          <Card className="reading">
            {tab === 'guide' ? (
              <Guide
                key={ch.id}
                ch={ch}
                base={base}
                study={study}
                quiz={quiz}
              />
            ) : (
              <Book ch={ch} base={base} onlyCode={tab === 'code'} />
            )}
          </Card>
          <div className="mt-6 flex flex-wrap justify-between gap-2">
            <Button variant="outline" asChild>
              <Link to={course.path}>
                <ArrowLeft />
                단원 목록
              </Link>
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="secondary">
                <Link to={quiz}>단원 문제 풀기</Link>
              </Button>
              <Button
                asChild
                onClick={() => {
                  if (!done) {
                    study.toggle('done', ch.id);
                  }
                }}>
                <Link to={next ? course.path + '/' + next.id : course.path}>
                  {done ? '' : '읽기 완료하고 '}
                  {next ? '다음 단원' : '목록으로'}
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
