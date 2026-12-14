import { ReadingPage } from '../features/reading/ReadingPage';
import { Backup } from '../features/backup/BackupPage';
import { History } from '../features/history/History';
import { ExamLobby } from '../features/exams/ExamLobby';
import { RoundResult } from '../features/exams/Result';
import { useEffect, useState, useRef } from 'react';
import { Link, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { DatabaseBackup, Search, Bookmark, Moon, Sun } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { useStudy } from '../features/records/useStudy';
import { courses } from '../features/courses/catalog';
import { Lesson } from '../features/study/Lesson';
import { Practice } from '../features/practice/Practice';
import { Finder } from '../features/courses/Finder';
import { Home, Overview } from '../features/courses/CoursePages';

const navIcon = 'text-foreground hover:text-primary';

export function App() {
  const location = useLocation(),
    study = useStudy();
  const previousPath = useRef('');
  const isBackup = location.pathname === '/backup';
  const isHistory = location.pathname.includes('/history');
  const current = courses.find((c) => location.pathname.startsWith(c.path));
  const [dialog, show] = useState<'search' | 'bookmarks' | null>(null);
  useEffect(() => {
    const open = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        show('search');
      }
    };

    window.addEventListener('keydown', open);
    return () => window.removeEventListener('keydown', open);
  }, []);
  useEffect(() => {
    show(null);
    document.title =
      'SpringBoot-Final · ' +
      (isBackup
        ? '백업 및 복원'
        : isHistory
          ? '성적 분석'
          : location.pathname.endsWith('/exam')
            ? '모의고사'
            : current?.name || '기말고사 대비 노트');

    if (location.pathname.endsWith('/reading')) {
      document.title += ' · 전체 흐름 학습';
      previousPath.current = location.pathname;
      return;
    }

    const target = document.getElementById(location.hash.slice(1));

    if (target) {
      target.scrollIntoView();
    } else if (
      !location.pathname.endsWith('/exam') ||
      previousPath.current !== location.pathname
    ) {
      window.scrollTo(0, 0);
    }

    previousPath.current = location.pathname;
  }, [location, current]);
  return (
    <div className={current?.theme || 'home'}>
      <header className="site-head">
        <div className="wrap flex h-full items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="brand flex items-center gap-2">
              <img src="/logo.svg" width="29" alt="" />
              SpringBoot-Final
            </Link>
          </div>
          <nav className="main-links" aria-label="주요 메뉴">
            {[
              ['/', '홈'],
              ['/springboot', 'SpringBoot'],
              ['/javaproject', 'JavaProject'],
              ['/exam', '모의고사'],
              [(current?.path || '') + '/history', '성적 분석'],
            ].map(([to, label]) => (
              <Link
                to={to}
                key={to}
                aria-current={
                  (
                    isBackup
                      ? false
                      : isHistory
                        ? to.endsWith('/history')
                        : location.pathname.endsWith('/exam')
                          ? to === '/exam'
                          : (current?.path || '/') === to
                  )
                    ? 'page'
                    : undefined
                }>
                {label}
              </Link>
            ))}
          </nav>
          <nav className="flex items-center gap-1 sm:gap-2">
            <Button
              variant="ghost"
              size="icon"
              className={navIcon}
              onClick={() => show('search')}
              title="검색 (⌘K 또는 Ctrl+K)"
              aria-label="검색">
              <Search />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={navIcon}
              onClick={() => show('bookmarks')}
              title="북마크"
              aria-label="북마크">
              <Bookmark />

              {study.marks.length > 0 && (
                <span className="text-primary">{study.marks.length}</span>
              )}
            </Button>

            <Button
              asChild
              variant="ghost"
              size="icon"
              className={isBackup ? 'text-primary' : navIcon}>
              <Link to="/backup" aria-label="백업 및 복원" title="백업 및 복원">
                <DatabaseBackup />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={navIcon}
              aria-label={study.dark ? '라이트 모드' : '다크 모드'}
              onClick={study.theme}>
              {study.dark ? <Sun /> : <Moon />}
            </Button>
          </nav>
        </div>
      </header>
      {study.failed && (
        <p role="alert" className="p-3 text-center">
          브라우저 저장 공간을 사용할 수 없어 이 창에서만 기록됩니다.
        </p>
      )}
      <Routes>
        <Route path="/backup" element={<Backup study={study} />} />
        <Route
          path="/history"
          element={
            <Navigate
              to={
                (
                  courses.find((c) => study.history?.[c.path]?.length) ??
                  courses[0]
                ).path + '/history'
              }
              replace
            />
          }
        />
        <Route path="/exam" element={<ExamLobby study={study} />} />
        <Route path="/" element={<Home study={study} />} />
        {courses.map((c) => (
          <Route key={c.path} path={c.path}>
            <Route
              path="history"
              element={<History course={c} study={study} />}
            />
            <Route
              path="history/:round"
              element={<RoundResult course={c} study={study} />}
            />
            <Route
              path="exam"
              element={<ExamLobby study={study} course={c} />}
            />
            <Route
              path="reading"
              element={<ReadingPage key={c.path} course={c} study={study} />}
            />
            <Route index element={<Overview course={c} study={study} />} />
            <Route
              path="practice"
              element={<Practice key={location.key} course={c} study={study} />}
            />
            <Route
              path=":id/:tab?"
              element={
                <Lesson key={location.pathname} course={c} study={study} />
              }
            />
          </Route>
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {dialog && (
        <Finder
          bookmarks={dialog === 'bookmarks'}
          close={() => show(null)}
          study={study}
          current={current}
        />
      )}
    </div>
  );
}
