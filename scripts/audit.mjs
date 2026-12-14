import assert from 'node:assert/strict';
import { renderV1 } from '../src/features/questions/dynamic-v1.ts';
import {
  renderReview,
  supportsReview,
} from '../src/features/questions/review-v1.ts';
import { resolved } from '../src/features/questions/dynamic.ts';

// Reconstruct inputs with exact integer arithmetic. Do not call the
// production model, infer, trace or its option/grading helpers.
function inputs(seed) {
  let x = BigInt(seed);
  return (min, max) => {
    x = (1664525n * x + 1013904223n) % 4294967296n;
    return min + Number((x * BigInt(max - min + 1)) >> 32n);
  };
}

const rows = (n) => Array.from({ length: n }, (_, i) => i);

const distinct = (list) => list.filter((x, i) => list.indexOf(x) === i).length;

function output(ch, read) {
  const n = read(3, 24),
    m = read(1, n - 1),
    v = read(0, 2);
  const indices = rows(n);
  return {
    s1: 8000 + 10 * n + m,
    s2: indices.reduce((t) => t + 100 * m, 0),
    s3: n,
    s4: n + m,
    s5: [201, 200, 200][v],
    s6: indices.filter((i) => (v ? i >= m : i < m)).length,
    s7: [10, m, n][v],
    s8: [true, false, true][v],
    s9: [true, false, true][v],
    s10: indices.reduce(
      (total, i) => total + ((v ? i < m : i >= m) ? 3 : 1),
      0,
    ),
    s11: n + m,
    s12: rows(m).flatMap(() => (v === 1 ? ['id', 'owner'] : ['id'])).length,
    j1: [true, false, true][v],
    j2: [n, 0, n][v],
    j3: v === 1 ? n : distinct(indices.map((i) => i % m)),
    j4: [false, true, false][v],
    j5: [m, n, m][v],
    j6: indices.flatMap(() => rows(m)).length,
    j7: indices.flatMap(() => (v ? ['book'] : ['item', 'book'])).length,
    j8: [m, 0, m][v],
    j9: indices.slice(1).length * m,
    j10: [n, n + m, n + m][v],
    j11: indices.reduce((t) => t + 1 + m + Number(v !== 1), 0),
  }[ch];
}

function gap(key, read) {
  read(13, 85);
  const n = read(4, 12),
    k = read(1, n - 1);
  read(2, 8);
  const i = read(0, 1),
    app = ['blog', 'shop'][read(0, 1)];
  const op = ['<', '>='];
  return {
    's1-2': ['getHost', 'getPort'],
    's2-0': ['basicFee', app + 'Fee'],
    's3-1': ['LessThan', 'GreaterThanEqual'],
    's4-0': ['BeforeAll', 'BeforeEach'],
    's5-1': ['POST', 'PUT'],
    's6-1': ['text', 'utext'],
    's7-1': ['blog', 'shop'],
    's8-1': ['USER', 'ADMIN'],
    's9-0': op,
    's10-1': ['removeItem', 'setItem'],
    's11-0': op,
    's12-1': ['==', '!='],
    'j1-0': ['flush', 'clear'],
    'j2-1': ['rollback', 'commit'],
    'j3-1': ['clear()', 'detach(a)'],
    'j4-1': ['false', 'true'],
    'j5-1': Array(2).fill(app + 'Team' + k),
    'j6-1': ['OneToMany', 'ManyToMany'],
    'j7-0': ['SINGLE_TABLE', 'JOINED'],
    'j8-0': ['EAGER', 'LAZY'],
    'j9-1': op,
    'j10-0': op,
    'j11-0': ['PERSIST', 'ALL'],
  }[key]?.[i];
}

function simulate(key, read) {
  const n = read(4, 14),
    m = read(2, 9),
    k = read(1, n - 1),
    a = read(15, 88),
    b = read(2, 10),
    on = !!read(0, 1),
    alt = !!read(0, 1);
  const points = rows(m + 2).map(() => read(1, n + 4));

  const selected = (x) => x < k !== on;

  const L = points.length,
    passed = points.filter(selected),
    H = passed.length,
    F = L - H;
  const ids = points.map((x) => x % k),
    U = distinct(ids);

  const count = (fn) => points.filter(fn).length;

  const flags = [on, alt].filter(Boolean).length;
  const unit = on ? a : b;

  switch (key) {
    case 's1-2':
      return [L, L, count((x) => (on ? x < k : x >= k))];
    case 's1-3': {
      const names = ids.filter((_, i) => selected(i));
      return [L, names.length, distinct(names)];
    }
    case 's2-0':
      return [2, unit, rows(n).reduce((t) => t + unit, alt ? m : -k)];
    case 's2-1':
      return [+!on, unit, rows(m).reduce((t) => t + unit, alt ? n : 0)];
    case 's3-0': {
      const bill = n * a * 100,
        discount = n > m || (n === m && on) ? b * 100 : 0;
      return [bill, discount, bill - discount];
    }
    case 's3-1':
      return [L, H, passed.slice(0, b).length];
    case 's4-0': {
      let calls = 0,
        total = 0;

      for (let i = 0; i < n; i++) {
        if (!i || on) {
          calls++;
          total += m;
        }

        total += b;
        total += k;
      }

      return [calls, n, total];
    }
    case 's4-1': {
      const i = read(0, L - 1);
      return [L, i + 1, points[i]];
    }
    case 's5-0': {
      const added = count((x) => selected(x) === alt);
      return [L, added, a + added];
    }
    case 's5-1': {
      const articles = { [k]: a, [k + 1]: b },
        id = k + Number(!on);
      articles[id] = n + 100;
      return [3, id, articles[k]];
    }
    case 's6-0':
      return [L, H, passed.flatMap(() => rows(b)).length];
    case 's6-1':
      return [n + m, alt ? n : m, alt ? m : n];
    case 's7-0': {
      const val = [on && a, alt && n, b].find(Boolean);
      return [flags, val, val * m];
    }
    case 's7-1': {
      const [price, qty] = on ? [a, n] : [b, m];
      return [price, qty, qty * price + Number(alt) * k];
    }
    case 's8-0':
    case 'j9-1':
      return [L, F, H];
    case 's8-1': {
      const allow = on === alt ? n : m,
        home = alt ? b : 0;
      return [allow, home, allow + home];
    }
    case 's9-0': {
      const expired = count((x) => x + a >= a + k);
      return [a + k, expired, L - expired];
    }
    case 's9-1': {
      const eligible = points.filter((x) => x < k),
        fail = eligible.filter((x) => Boolean(x % 2) !== on).length;
      return [eligible.length, fail, eligible.length - fail];
    }
    case 's10-0':
      return [L, L - U, U];
    case 's10-1': {
      const requests = points.flatMap((x) =>
        !selected(x)
          ? ['send']
          : Boolean(x % 2) === alt
            ? ['send', 'refresh', 'retry']
            : ['send', 'refresh'],
      );
      return [H, requests.filter((s) => s === 'retry').length, requests.length];
    }
    case 's11-0':
    case 'j2-1':
      return [L, H, passed.reduce((t) => t + 1, a)];
    case 's11-1':
      return [n + m, n, on ? n : m];
    case 's12-0':
      return [
        flags,
        +!!flags,
        L - count((x) => (on && x < k) || (alt && x > b)),
      ];
    case 's12-1':
      return [flags, +!!flags, count((x) => (on ? x >= k : !alt || x < b))];
    case 'j1-0': {
      const cache = new Set();
      let reads = 0;

      for (const id of ids) {
        if (!cache.has(id)) {
          reads++;
        }

        cache.add(id);

        if (on) {
          cache.clear();
        }
      }

      return [L, U, reads];
    }
    case 'j1-1':
      return [k, 0, on ? k : 0];
    case 'j2-0': {
      const calls = rows(n).flatMap(() => (on ? rows(m) : [0])).length;
      return [1, calls, calls];
    }
    case 'j3-0':
      return [k, n - k, rows(n).filter((i) => i < k || on).length];
    case 'j3-1':
      return [0, on ? a : 0, n + (on ? a : 0)];
    case 'j4-0':
      return [L, U, distinct(ids.map((id, i) => 2 * id + (on ? i % 2 : 0)))];
    case 'j4-1': {
      const missing = count((x) => x === points[0]),
        long = count((x) => x !== points[0] && x > k);
      return [missing, long, L - long - (on ? 0 : missing)];
    }
    case 'j5-0':
      return [H, F, F];
    case 'j5-1':
      return [k, on ? k : 0, rows(n).filter((i) => i >= k || !on).length];
    case 'j6-0':
      return [L, U, L - U];
    case 'j6-1': {
      const users = rows(n).filter(selected);
      return [users.length, m, users.flatMap(() => rows(m)).length];
    }
    case 'j7-0': {
      const books = n + Number(on) * k,
        albums = m + Number(!on) * k;
      return [books, books + albums, n + m + k + books + albums];
    }
    case 'j7-1': {
      const books = n - Number(on) * k,
        albums = a - Number(!on) * k;
      return [books, books + albums, albums];
    }
    case 'j8-0': {
      const visits = ids.slice(0, b).flatMap((id) => (on ? [id, id] : [id]));
      return [visits.length, distinct(visits), 1 + distinct(visits)];
    }
    case 'j8-1':
      return [a, 0, on ? 1 : a + 1];
    case 'j9-0':
      return [L, H, alt ? distinct(passed) : H];
    case 'j10-0':
      return [L, H, passed.filter((x) => x + 10 <= a).length];
    case 'j10-1': {
      const excluded = passed.filter((x) => x === b).length;
      return [H, excluded, H - excluded];
    }
    case 'j11-0':
      return [
        L,
        points.flatMap(rows).length,
        points.flatMap((x) => ['order', 'delivery', ...rows(x)]).length,
      ];
    case 'j11-1':
      return [L, H, H + 1];
    default:
      throw Error(key);
  }
}

export function audit(pool) {
  const slots = pool.filter((q) => q.dynamic);
  const seeds = rows(100).map((i) =>
    i === 99 ? 0xffffffff : Math.imul(i, 2654435761) >>> 0,
  );

  for (const slot of slots) {
    for (const seed of seeds) {
      const q = renderV1(slot, seed),
        read = inputs(seed),
        key = q.concept?.replace('-case-', '-');
      const answer = q.series
        ? output(q.chapter, read)
        : q.type === 1
          ? gap(key, read)
          : undefined;

      if (answer !== undefined) {
        assert.equal(q.solution, String(answer), q.id);
        assert(q.why && q.code.includes('_____'));
        continue;
      }

      const facts = simulate(key, read);
      const explanation = q.type === 4 ? q.solution : q.why;
      const values = Array.from(
        explanation.matchAll(/ = (\d+)(?=\s|$)/g),
        (m) => Number(m[1]),
      );
      assert.deepEqual(values, facts, q.id + ' ' + explanation);

      if (q.type === 2) {
        const correct = q.statements.flatMap((s, i) =>
          Number(s.split(' = ').at(-1)) === facts[i] ? ['ㄱㄴㄷ'[i]] : [],
        );
        assert.equal(q.solution, correct.join(', '), q.id);

        for (const letter of 'ㄱㄴㄷ') {
          assert(
            q.why.includes(letter + (correct.includes(letter) ? ' O' : ' X')),
          );
        }
      } else if (q.type !== 4) {
        assert.equal(q.solution, String(facts[2]), q.id);
      }
    }
  }

  console.log(
    slots.length * seeds.length,
    'active questions independently checked including explanation values',
  );
}

export function auditRetries(pool) {
  const sources = pool.filter(supportsReview);
  const letters = ['ㄱ', 'ㄴ', 'ㄷ'];

  for (const q of sources) {
    const outputs = new Set();

    for (let t = 0; t < 100; t++) {
      const seed = t === 99 ? 0xffffffff : (t * 104729) >>> 0;
      const item = renderReview(q, seed);
      const first = q.solution.startsWith('/')
        ? q.solution
        : q.solution.split('/')[0];
      assert.deepEqual(resolved([q], [item.id]), [item]);
      outputs.add(
        JSON.stringify([item.code, item.clues, item.options, item.statements]),
      );

      if (item.options) {
        assert(
          item.options.includes(item.solution) &&
            new Set(item.options).size === 5,
        );
      }
      if (q.type === 0) {
        const i = item.code.startsWith('① ' + q.prompt + '\n') ? 0 : 1;
        assert.equal(item.solution.split(' → ')[i], q.solution, q.id);
        assert(item.why.includes(q.solution));
      } else if (q.type === 1) {
        assert(
          item.code.includes('_____') &&
            !/undefined|NaN|#(MIN|KEY|DOUBLE|OFFSET|N|M)/.test(item.code),
          q.id,
        );

        if (q.id === 's9-extra-0-1') {
          assert.equal(
            +item.solution,
            Number(item.code.match(/ofHours\((\d+)\)/)[1]) * 60,
          );
        }
        if (q.id === 'j9-extra-0-1') {
          assert.equal(
            +item.solution,
            (parseInt(item.prompt) - 1) *
              Number(item.code.match(/setMaxResults\((\d+)\)/)[1]),
          );
        }
        if (q.id === 's10-1') {
          assert(item.code.includes('_____(request, response, token'));
        }
        if (['j1-1', 'j3-1', 'j8-1'].includes(q.id)) {
          assert(/Member\.class,\s*\d+L/.test(item.code));
        }
      } else if (q.type === 2) {
        const errors = [];

        for (const [i, text] of item.statements.entries()) {
          const j = q.statements.indexOf(text.slice(0, -5));
          assert(j >= 0, q.id);
          const truth = q.solution.includes(letters[j]);

          if (truth !== text.endsWith('[O]')) {
            errors.push(letters[i]);
          }

          assert(item.why.includes(letters[i] + (truth ? ' O' : ' X')));
        }

        assert.equal(item.solution, errors.join(', '), q.id);
      } else if (q.type === 3) {
        const [questions, legend] = item.code.split('\n\n');
        const index = questions.startsWith('1. ' + q.prompt + '\n') ? 0 : 1;
        assert(
          legend.split('\n').includes(item.solution[index] + '. ' + first),
          q.id,
        );
        assert(
          item.solution.length === 2 && item.solution[0] !== item.solution[1],
        );
      } else {
        assert(
          item.clues[0].startsWith('추가 조건') &&
            item.solution.startsWith(q.solution + '\n추가 조건'),
        );
        const nums = Array.from(item.clues[0].matchAll(/\d+/g), (m) =>
          Number(m[0]),
        );
        const extra = item.solution.split('\n').at(-1);
        const [a, b] = nums;

        if (
          [
            'j5-4',
            'j8-extra-1-4',
            's3-4',
            's11-4',
            's7-extra-1-4',
            'j6-4',
            'j11-4',
          ].includes(q.id)
        ) {
          const expected = {
            'j5-4': b,
            'j8-extra-1-4': a - b,
            's3-4': a - b,
            's11-4': a + b,
            's7-extra-1-4': a + b + b,
            'j6-4': a * b,
            'j11-4': a * (nums[2] + 2),
          }[q.id];
          assert(
            extra.match(/\d+/g).map(Number).includes(expected),
            item.id + ' ' + extra,
          );
        }
      }
    }

    assert(outputs.size > 1, q.id);
  }

  console.log(
    sources.length * 100,
    'fixed-question variants checked for replay, answer mapping and format',
  );
}
