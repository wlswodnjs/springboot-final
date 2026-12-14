import { BookOpen, ChevronRight, LibraryBig } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Props } from '../courses/CourseNav';
import { currentPass } from './reading';
import './reading.css';

export function ReadingEntry({ course, study }: Props) {
  const history = study.reading?.[course.path],
    pass = currentPass(history);
  const ch = course.chapters.find((c) => c.id === pass?.position?.chapter);
  return (
    <nav className="reading-entry" aria-label="학습 방식">
      <Link to="#chapters">
        <LibraryBig />
        <div>
          <strong>챕터별 학습</strong>
          <span>필요한 단원을 골라 개념과 예제를 복습하세요.</span>
        </div>
        <ChevronRight />
      </Link>
      <Link to={course.path + '/reading'}>
        <BookOpen />
        <div>
          <strong>전체 흐름 학습</strong>
          <span>
            {pass && history
              ? history.rounds.indexOf(pass) +
                1 +
                '회독 · ' +
                (ch ? ch.label + '부터 이어 읽기' : '이어서 읽기')
              : course.theme === 'spring'
                ? '블로그를 만들며 첫 요청부터 MyBatis까지 따라가세요.'
                : '쇼핑몰의 회원 등록부터 주문 저장까지 따라가세요.'}
          </span>
        </div>
        <ChevronRight />
      </Link>
    </nav>
  );
}
