import { useState, useRef, useEffect } from 'react';
import { Copy, Check, WrapText } from 'lucide-react';
import hljs from 'highlight.js/lib/core';
import properties from 'highlight.js/lib/languages/properties';
import java from 'highlight.js/lib/languages/java';
import sql from 'highlight.js/lib/languages/sql';
import xml from 'highlight.js/lib/languages/xml';
import javascript from 'highlight.js/lib/languages/javascript';
import groovy from 'highlight.js/lib/languages/groovy';
import yaml from 'highlight.js/lib/languages/yaml';
import json from 'highlight.js/lib/languages/json';
import bash from 'highlight.js/lib/languages/bash';
import 'highlight.js/styles/github-dark.css';

for (const [key, lang] of Object.entries({
  java,
  sql,
  properties,
  jpql: sql,
  xml,
  html: xml,
  javascript,
  groovy,
  yaml,
  json,
  bash,
  shell: bash,
})) {
  hljs.registerLanguage(key, lang);
}

const cache = new Map<string, string>();

export function Code({
  body,
  lang = 'java',
  defaultWrap = false,
  defer = false,
}: {
  body: string;
  lang?: string;
  defaultWrap?: boolean;
  defer?: boolean;
}) {
  const [wrap, setWrap] = useState(defaultWrap),
    [copied, setCopied] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const [visible, show] = useState(
    !defer || typeof IntersectionObserver === 'undefined',
  );
  useEffect(() => {
    if (visible || !box.current) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          show(true);
          observer.disconnect();
        }
      },
      { rootMargin: '500px' },
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [visible]);
  const key = lang + '\n' + body;

  if (visible && !cache.has(key) && hljs.getLanguage(lang)) {
    // Repeated practice generates new inputs indefinitely.
    if (cache.size >= 500) {
      cache.delete(cache.keys().next().value!);
    }

    cache.set(key, hljs.highlight(body, { language: lang }).value);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setCopied('복사됨');
    } catch {
      setCopied('직접 선택해 복사하세요');
    }

    window.setTimeout(() => setCopied(''), 2000);
  }

  return (
    <div ref={box} className="code-box">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-xs font-semibold text-slate-300">
        <span>{lang.toUpperCase()}</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            title="줄 바꿈"
            aria-label="줄 바꿈"
            aria-pressed={wrap}
            className={wrap ? 'text-sky-300' : 'hover:text-white'}
            onClick={() => setWrap(!wrap)}>
            <WrapText size={16} />
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 py-1 hover:text-white"
            onClick={copy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied || '복사'}
          </button>
        </div>
      </div>
      <pre
        className={
          wrap ? 'whitespace-pre-wrap wrap-anywhere' : 'whitespace-pre'
        }>
        {cache.has(key) ? (
          <code dangerouslySetInnerHTML={{ __html: cache.get(key)! }} />
        ) : (
          <code>{body}</code>
        )}
      </pre>
    </div>
  );
}
