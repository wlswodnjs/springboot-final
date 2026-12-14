import { useState, useId } from 'react';
import { CodeXml, ChevronDown, ChevronRight, ChevronLeft } from 'lucide-react';
import type { Chapter } from '../courses/catalog';
import { Code } from '../../shared/Code';

// Chapter 1 in the reader teaches HTTP and data access. Its textbook snippets
// only contain build configuration, so use examples for those topics here.
const network = [
  {
    lang: 'http',
    section: '호스트와 포트',
    body: 'GET /members/3 HTTP/1.1\nHost: school.test:8443\nAccept: application/json',
  },
  {
    lang: 'http',
    section: '회원 조회와 응답',
    body: 'GET /members/3 HTTP/1.1\nHost: school.test\n\nHTTP/1.1 200 OK\nContent-Type: application/json\n\n{"id":3,"name":"Jin"}',
  },
  {
    lang: 'sql',
    section: '전체 행과 서로 다른 이름',
    body: "-- (1, 'Kim'), (2, 'Kim'), (3, 'Lee')\nSELECT COUNT(*), COUNT(DISTINCT name)\nFROM members;\n-- 결과 3, 2",
  },
];

export function RelatedCode({
  ch,
  i,
  showName = false,
}: {
  ch: Chapter;
  i: number;
  showName?: boolean;
}) {
  const topic = ch.studyTopics[i];
  const refs = ch.topics[topic.index]?.refs;
  const count = refs?.length ?? 1;
  const [index, select] = useState(0);
  const [expanded, toggle] = useState(false);
  const panel = useId();
  const examples =
    expanded && refs ? ch.blocks.filter((b) => b.type === 'code') : [];
  const sample = expanded
    ? refs
      ? examples[refs[index] - 1]
      : network[i]
    : undefined;
  return (
    <div className="reader-related">
      <button
        aria-controls={panel}
        aria-expanded={expanded}
        className="reader-link"
        onClick={() => toggle(!expanded)}>
        <CodeXml size={16} />
        {showName ? topic.name : '관련 코드'}{' '}
        {count > 1 && <span>{count}개</span>}
        <ChevronDown size={14} />
      </button>
      <div id={panel} hidden={!expanded}>
        {sample && (
          <>
            {count > 1 && (
              <div className="reader-code-nav">
                <button
                  aria-label="이전 코드"
                  disabled={index === 0}
                  onClick={() => select(index - 1)}>
                  <ChevronLeft size={18} />
                </button>
                <select
                  aria-label={topic.name + ' 코드 선택'}
                  value={index}
                  onChange={(e) => select(+e.target.value)}>
                  {ch.topics[topic.index].refs.map((ref, k) => {
                    const b = examples[ref - 1];
                    return (
                      <option key={ref} value={k}>
                        {k + 1} / {count} · {b.section} ·{' '}
                        {b.lang?.toUpperCase()}
                      </option>
                    );
                  })}
                </select>
                <button
                  aria-label="다음 코드"
                  disabled={index === count - 1}
                  onClick={() => select(index + 1)}>
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
            {count === 1 && <strong>{sample.section}</strong>}
            <Code
              key={index}
              body={sample.body}
              lang={sample.lang}
              defaultWrap
            />
          </>
        )}
      </div>
    </div>
  );
}
