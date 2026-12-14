export type Block = {
  type: 'title' | 'text' | 'image' | 'code' | 'table' | 'line';
  body: string;
  section: string;
  level?: number;
  lang?: string;
  rows?: string[][];
  notice?: boolean;
  alt?: string;
  size?: number[];
};

// Some original fences are all marked Java, including XML, configuration and SQL.
// Only change the syntax label. Keep the bytes within the fences as supplied.
const syntax: Record<string, Record<number, string>> = {
  s3: { 1: 'groovy', 2: 'txt' },
  s4: { 7: 'txt', 8: 'txt', 9: 'txt', 11: 'txt' },
  s5: { 1: 'txt', 9: 'yaml', 16: 'sql' },
  s6: { 3: 'groovy', 21: 'html' },
  s7: {
    1: 'properties',
    3: 'properties',
    7: 'properties',
    10: 'properties',
    13: 'groovy',
    14: 'json',
    15: 'properties',
    16: 'json',
    17: 'properties',
    18: 'json',
    19: 'properties',
    20: 'json',
    22: 'json',
  },
  s8: { 1: 'groovy' },
  s9: { 1: 'json', 2: 'groovy', 3: 'yaml' },
  s10: { 5: 'http', 8: 'groovy', 19: 'html', 30: 'javascript' },
  s12: { 15: 'xml', 16: 'xml', 17: 'xml', 18: 'xml' },
  j1: { 12: 'txt', 17: 'shell' },
  j2: { 19: 'txt', 20: 'txt' },
  j4: { 3: 'xml', 4: 'xml', 5: 'sql', 8: 'sql', 15: 'txt' },
  j7: { 1: 'txt' },
  j8: { 17: 'sql' },
  j9: {
    4: 'jpql',
    8: 'jpql',
    14: 'sql',
    15: 'sql',
    16: 'sql',
    17: 'sql',
    18: 'jpql',
    20: 'jpql',
    21: 'jpql',
    22: 'jpql',
    23: 'jpql',
    25: 'jpql',
    26: 'jpql',
    27: 'jpql',
    28: 'jpql',
    29: 'jpql',
    31: 'jpql',
    39: 'sql',
  },
};

export function plain(s: string) {
  return s
    .replace(/^>\s+/, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?(?:code|b|i|u|span)(?: [^>]*)?>/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\\([^\w\s]|_)/g, '$1');
}

export function parse(id: string, source: string) {
  const blocks: Block[] = [];
  let section = '들어가기',
    img = 0,
    notice = false;
  const parts = source.split('```');

  if (parts.length % 2 !== 1) {
    throw Error(id + ' 코드 경계 오류');
  }

  parts.forEach((part, i) => {
    if (i % 2) {
      const [lang, ...lines] = part.split('\n');
      blocks.push({
        type: 'code',
        lang: syntax[id]?.[(i + 1) / 2] || lang.trim() || 'txt',
        body: lines.slice(0, -1).join('\n'),
        section,
      });
      return;
    }

    const lines = part
      .replace(
        /<h([234])[^>]*>\s*([^\n]+)\n<\/h\1>/g,
        (_, level, value) => '#'.repeat(Number(level)) + ' ' + value,
      )
      .replace(/<li>\s*\n\s*/g, '- ')
      .replace(/<bookmark source="(.*?)" \/>/g, '[$1]($1)')
      .split('\n');

    for (let n = 0; n < lines.length; n++) {
      let s = lines[n].trim();

      if (!s) {
        continue;
      }
      if (/^<(callout|quote)\b/.test(s)) {
        notice = true;
        continue;
      }
      if (/^<\/(callout|quote)>/.test(s)) {
        notice = false;
        continue;
      }
      if (/^<(table-of-contents|\/?(?:ul|li|ol|p|toggle)(?:[ >]))/.test(s)) {
        continue;
      }
      if (/^<image /.test(s)) {
        blocks.push({
          type: 'image',
          section,
          body: '/textbook/' + id + '-' + img++ + '.png',
        });
        continue;
      }
      if (/^<table[ >]/.test(s)) {
        let tab = s;

        while (++n < lines.length) {
          tab += '\n' + lines[n];

          if (lines[n].includes('</table>')) {
            break;
          }
        }

        const rows = [...tab.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) =>
          [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) =>
            c[1].replace(/<\/?p(?: \/)?>/g, '').trim(),
          ),
        );
        blocks.push({
          type: 'table',
          section,
          rows,
          body: rows.flat().join(' '),
        });
        continue;
      }
      if (s.startsWith('|') && s.endsWith('|')) {
        const rows: string[][] = [];

        do {
          const cells = lines[n]
            .trim()
            .slice(1, -1)
            .split('|')
            .map((v) => v.trim());

          if (!cells.every((v) => /^:?-+:?$/.test(v))) {
            rows.push(cells);
          }
        } while (/^\s*\|.*\|\s*$/.test(lines[++n] || ''));

        n--;
        blocks.push({
          type: 'table',
          section,
          rows,
          body: rows.flat().join(' '),
        });
        continue;
      }

      const heading = s.match(/^(#{1,5}) (.+)/);

      if (heading) {
        section = plain(heading[2]);
        blocks.push({
          type: 'title',
          section,
          body: section,
          level: heading[1].length,
        });
        continue;
      }
      if (s === '---') {
        if (blocks.length) {
          blocks.push({ type: 'line', section, body: '' });
        }

        continue;
      }

      blocks.push({
        type: 'text',
        section,
        body: s.replace(/^>\s+/, ''),
        notice: notice || /^>\s+/.test(s),
        level: Math.floor(lines[n].search(/\S/) / 2),
      });
    }
  });
  return blocks;
}
