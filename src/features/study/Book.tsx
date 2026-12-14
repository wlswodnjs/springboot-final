import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, ExternalLink, Maximize2 } from 'lucide-react';
import { Code } from '../../shared/Code';
import { Dialog } from '@/shared/ui/dialog';
import { type Block } from '../courses/parser';
import type { Chapter } from '../courses/catalog';

// Only interpret the inline formatting used by the imported lessons.
// Literal generics and XML mapper tags must stay visible.
function Inline({ text }: { text: string }) {
  // Tokenize only the formatting supported in the source, including nested breaks.
  const tokens = text.split(
    /(<\/?(?:code|b|u|i|span)(?: [^>]*)?>|<br\s*\/?>|\[[^\]]+\]\(https?:\/\/[^)]+\))/gi,
  );
  let at = 0;

  function read(parent?: string): ReactNode[] {
    const nodes: ReactNode[] = [];

    while (at < tokens.length) {
      const key = at;
      const part = tokens[at++];

      if (!part) {
        continue;
      }

      const tag = part.match(/^<(\/?)(code|b|u|i|span|br)\b[^>]*>$/i);
      const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);

      if (tag) {
        const name = tag[2].toLowerCase();

        if (tag[1]) {
          if (name === parent) {
            break;
          }

          continue;
        }
        if (name === 'br') {
          nodes.push(<br key={key} />);
          continue;
        }

        const Element =
          name === 'code'
            ? 'code'
            : name === 'u'
              ? 'u'
              : name === 'i'
                ? 'i'
                : 'strong';
        nodes.push(<Element key={key}>{read(name)}</Element>);
      } else if (link) {
        nodes.push(
          <a key={key} href={link[2]} target="_blank" rel="noopener noreferrer">
            <Inline text={link[1]} />
          </a>,
        );
      } else {
        nodes.push(part.replace(/\\([^\w\s]|_)/g, '$1'));
      }
    }

    return nodes;
  }

  return read();
}

function SourceBlock({ b, expand }: { b: Block; expand: (v: string) => void }) {
  switch (b.type) {
    case 'line':
      return <hr />;
    case 'code':
      return <Code body={b.body} lang={b.lang} />;
    case 'table':
      return (
        <div className="overflow-x-auto">
          <table>
            <tbody>
              {b.rows!.map((r, i) => (
                <tr key={i}>
                  {r.map((cell, j) => (
                    <td key={j}>
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'image':
      return (
        <figure className="my-6">
          <button
            className="figure"
            onClick={() => expand(b.body)}
            aria-label={b.alt + ' 그림 확대'}>
            <img
              loading="lazy"
              width={b.size?.[0]}
              height={b.size?.[1]}
              src={b.body}
              alt={b.alt}
            />
            <Maximize2 size={17} />
          </button>
          <figcaption className="mt-2 text-center text-sm text-muted-foreground">
            {b.alt}
          </figcaption>
        </figure>
      );
    case 'title':
      return b.level! <= 2 ? (
        <h2>{b.body}</h2>
      ) : b.level === 3 ? (
        <h3>{b.body}</h3>
      ) : (
        <h4>{b.body}</h4>
      );
    default: {
      const bullet = b.body.startsWith('- ');
      return (
        <p
          className={(b.notice ? 'callout ' : '') + (bullet ? 'bullet' : '')}
          style={{ marginLeft: Math.min(3, b.level || 0) * 13 }}>
          <Inline text={bullet ? b.body.slice(2) : b.body} />
        </p>
      );
    }
  }
}

function ZoomImage({ src }: { src: string }) {
  const [full, zoom] = useState(false);
  return (
    <button
      className={
        'block mx-auto ' + (full ? 'cursor-zoom-out' : 'cursor-zoom-in')
      }
      onClick={() => zoom(!full)}
      aria-label={full ? '화면에 맞추기' : '원본 크기로 보기'}>
      <img
        className={full ? 'max-w-none' : 'max-h-[72vh] object-contain'}
        src={src}
        alt="교재 그림"
      />
    </button>
  );
}

export function Book({
  ch,
  base,
  onlyCode,
}: {
  ch: Chapter;
  base: string;
  onlyCode: boolean;
}) {
  const [img, expand] = useState(''),
    [choice, filter] = useState({ lang: '', key: '' });
  const { key } = useLocation();
  const lang = choice.key === key ? choice.lang : '';
  const languages = new Set(
    ch.blocks.filter((b) => b.type === 'code').map((b) => b.lang),
  );
  const examples = ch.blocks
    .map((b, i) => ({ b, i }))
    .filter((x) => x.b.type === 'code');
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        {onlyCode ? (
          <select
            aria-label="코드 언어"
            value={lang}
            onChange={(e) => filter({ lang: e.target.value, key })}>
            <option value="">전체 코드 ({ch.code})</option>
            {[...languages].map((l) => (
              <option key={l} value={l}>
                {l!.toUpperCase()}
              </option>
            ))}
          </select>
        ) : (
          <span>
            교재 원문 · 코드 {ch.code}개 · 그림 {ch.images}개
          </span>
        )}
        <a
          className="flex items-center gap-1 hover:text-primary"
          href={ch.url}
          target="_blank"
          rel="noreferrer">
          Notion 원본
          <ExternalLink size={14} />
        </a>
      </div>
      {img && (
        <Dialog
          title={ch.blocks.find((b) => b.body === img)?.alt || '교재 그림'}
          wide
          onClose={() => expand('')}>
          <div className="overflow-auto bg-white">
            <ZoomImage src={img} />
          </div>
        </Dialog>
      )}
      {!onlyCode && (
        <details className="mb-5 rounded-xl bg-muted px-4 py-2.5 text-sm">
          <summary className="font-semibold">원문을 읽기 전에</summary>
          <p className="mt-2">
            교재의 버전 차이와 오탈자는 원문대로 두었습니다. 코드 상단의 언어와
            그림 설명은 학습용으로 보완했습니다.
          </p>
          <p className="mt-1">{ch.guide.warning}</p>
        </details>
      )}
      <article className="textbook">
        {onlyCode
          ? ch.topics.map((topic, t) => {
              const matches = topic.refs
                .map((n) => examples[n - 1])
                .filter(({ b }) => !lang || lang === b.lang);

              if (!matches.length) {
                return null;
              }

              return (
                <section id={'topic' + t} key={t}>
                  <h2>{topic.name}</h2>
                  <p className="callout">{topic.tip}</p>
                  {matches.map(({ b, i }, index) => (
                    <div key={i}>
                      <Link className="context" to={base + '/book#b' + i}>
                        <span>
                          {String(index + 1).padStart(2, '0')} · {b.section}
                        </span>
                        교재에서 보기 <ChevronRight size={14} />
                      </Link>
                      <Code body={b.body} lang={b.lang} />
                    </div>
                  ))}
                </section>
              );
            })
          : ch.blocks.map((b, i) => (
              <div id={'b' + i} key={i}>
                <SourceBlock b={b} expand={expand} />
              </div>
            ))}
      </article>
    </>
  );
}
