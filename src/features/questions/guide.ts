export type Question = {
  id: string;
  chapter: string;
  dynamic?: boolean;
  clues?: string[];
  writing?: string[];
  aliases?: string[];
  shuffleSeed?: number;
  concept?: string;
  series?: string;
  type: number;
  prompt: string;
  options?: string[];
  statements?: string[];
  solution: string;
  why: string;
  code?: string;
  lang?: string;
};

export const types = [
  '5지선다',
  '코드 빈칸',
  'ㄱ · ㄴ · ㄷ',
  '서답형',
  '서술형',
];

function choices(answer: string, distractors: string[], offset: number) {
  const result = distractors.filter((d) => d !== answer).slice(0, 4);
  result.splice(offset % 5, 0, answer);
  return result;
}

export function parseGuides(input: string, extra: string) {
  const sets = extra
    .trim()
    .split(/\n\n+/)
    .map((part) =>
      part
        .split('\n')
        .map((row) =>
          row
            .split('|')
            .map((v) => v.replaceAll('¦', '|').replaceAll('\\n', '\n')),
        ),
    );
  return input
    .trim()
    .split(/\n\n+/)
    .map((page) => {
      const lines = page.split('\n').map((l) => l.split('|'));

      if (lines.map((l) => l.length).join() !== '2,2,2,2,1,2,5,7,5,3') {
        throw Error('Check guide ' + lines[0][0]);
      }

      const [
        [id, hook],
        ,
        ,
        ,
        [warning],
        [lang, sample],
        [fill, essay, ...steps],
        [mc, correct, ...others],
        [mask, ...statements],
        [short, solution, why],
      ] = lines;
      const concepts = lines.slice(1, 4);
      const snippet = sample.replaceAll('\\n', '\n');
      const blank = snippet.match(/«([^»]+)»/)![1];
      const code = snippet.replace(/[«»]/g, '');
      const order = Number(id.slice(1)) + (id[0] === 's' ? 0 : 7);
      const letters = ['ㄱ', 'ㄴ', 'ㄷ'];
      const combo = letters.filter((_, i) => mask[i] === '1').join(', ');
      const mcWhy = others.pop()!,
        groupWhy = statements.pop()!;
      const combos = [
        'ㄱ',
        'ㄴ',
        'ㄷ',
        'ㄱ, ㄴ',
        'ㄱ, ㄷ',
        'ㄴ, ㄷ',
        'ㄱ, ㄴ, ㄷ',
      ];
      const items: Omit<Question, 'id' | 'chapter' | 'type'>[] = [
        {
          prompt: mc,
          options: choices(correct, others, order * 3 + 1),
          solution: correct,
          why: mcWhy,
        },
        {
          prompt: fill,
          code: snippet
            .replace(/«[^»]+»/, '_____')
            .replace('</where>', '</_____>')
            .replace(
              'cascade = CascadeType.ALL',
              'cascade = CascadeType._____',
            ),
          lang,
          solution: blank,
          why: steps.join(' '),
        },
        {
          prompt: '다음 설명 중 옳은 것만을 모두 고른 것은?',
          statements,
          options: choices(
            combo,
            [...combos.slice(order % 7), ...combos.slice(0, order % 7)],
            order * 2 + 1,
          ).sort((a, b) => combos.indexOf(a) - combos.indexOf(b)),
          solution: combo,
          why: groupWhy,
        },
        { prompt: short, solution, why },
        { prompt: essay, code, lang, solution: steps.join('\n'), why: '' },
      ];
      const questions = items.map((q, type) => ({
        ...q,
        type,
        chapter: id,
        id: id + '-' + type,
      }));
      sets
        .filter((rows) => rows[0][0] === id)
        .forEach((rows, index) => {
          if (rows.map((r) => r.length).join() !== '1,7,4,6,3,6') {
            throw Error('Check questions ' + id);
          }

          const [
            ,
            [mc, right, a, b, c, d, reason],
            [lang, fill, snippet, explain],
            [group, mask, x, y, z, comment],
            [short, answer, why],
            [essayLang, essay, code, ...steps],
          ] = rows;
          const blank = snippet.match(/«([^»]+)»/)![1];
          const combination = letters
            .filter((_, i) => mask[i] === '1')
            .join(', ');
          const offset = order * 3 + index * 2;
          const more: typeof items = [
            {
              prompt: mc,
              solution: right,
              options: choices(right, [a, b, c, d], offset),
              why: reason,
            },
            {
              prompt: fill,
              code: snippet.replace(/«[^»]+»/, '_____'),
              lang,
              solution: blank,
              why: explain,
            },
            {
              prompt: group,
              statements: [x, y, z],
              solution: combination,
              why: comment,
              options: choices(
                combination,
                [...combos.slice(offset % 7), ...combos.slice(0, offset % 7)],
                0,
              ).sort((a, b) => combos.indexOf(a) - combos.indexOf(b)),
            },
            { prompt: short, solution: answer, why },
            {
              prompt: essay,
              code,
              lang: essayLang,
              solution: steps.join('\n'),
              why: '',
            },
          ];
          more.forEach((q, type) =>
            questions.push({
              ...q,
              type,
              chapter: id,
              id: id + '-extra-' + index + '-' + type,
            }),
          );
        });
      return {
        id,
        hook,
        concepts,
        warning,
        code,
        lang,
        steps,
        essay,
        questions,
      };
    });
}

export function grade(q: Question, response: string) {
  if (q.id.includes('~h1:p') && (q.type === 1 || q.type === 3)) {
    const separator = q.solution.lastIndexOf(' | ');
    const split = response.lastIndexOf('|');

    if (
      split < 0 ||
      response.slice(split + 1).trim() !== q.solution.slice(separator + 3)
    ) {
      return false;
    }

    return grade(
      {
        ...q,
        id: q.id.replace('~h1:p', '~h1:s'),
        solution: q.solution.slice(0, separator),
      },
      response.slice(0, split).trim(),
    );
  }
  if (q.type === 3 && q.id.includes('~h1:') && !q.concept) {
    return (
      q.solution.replaceAll(' ', '') ===
      response.toUpperCase().replace(/[\s,→]/g, '')
    );
  }
  if (q.type === 3 && q.id.includes('~r1:')) {
    return q.solution === response.toUpperCase().replace(/[\s,→]/g, '');
  }
  if (q.dynamic && q.type === 3 && !q.id.includes('-core1-')) {
    return q.solution === response.trim();
  }
  if (q.dynamic && q.type === 1) {
    const answer = response.trim();

    if (q.aliases?.includes(answer)) {
      return true;
    }
    if (q.code?.includes('@_____')) {
      return q.solution === answer.replace(/^@/, '');
    }
    if (q.solution.endsWith(')')) {
      return q.solution === answer.replace(/\s*([()])\s*/g, '$1');
    }

    return q.solution === answer;
  }
  if (q.options) {
    return q.solution === response;
  }
  const norm = (s: string) =>
    s
      .trim()
      .replace(/^@/, '')
      .replace(/\(\)$/, '')
      .replace(/^(?:principal|em|memberRepository)\./, '')
      .replace(/^<(\w+)>$/, '$1')
      .replace(/ /g, '');
  if (q.type === 1) {
    return norm(q.solution) === norm(response);
  }

  const acceptable = q.solution.startsWith('/')
    ? [q.solution]
    : q.solution.split('/');
  return acceptable.some(
    (a) => norm(a).toLowerCase() === norm(response).toLowerCase(),
  );
}
