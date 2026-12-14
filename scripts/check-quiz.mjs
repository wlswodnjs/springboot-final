import assert from 'node:assert/strict';
import { checkpoint } from '../src/features/reading/checkpoints.ts';

// Derive the answer from the displayed input, without consulting the generator's
// variant, answer position, or numerical seed.
function expected(id, { question, code }) {
  const nums = code.match(/\d+/g).map(Number);
  const [a, b, c, d, e, f] = nums;

  switch (id) {
    case 's1':
      return code.includes('DELETE')
        ? 'HTTP 메서드'
        : a !== e
          ? '대상 글 번호'
          : '서버 포트';
    case 's2':
      return code.includes('missing')
        ? '주입 실패'
        : code.includes('Qualifier')
          ? 'cloud' + b
          : 'local' + a;
    case 's3':
      return JSON.stringify([a, b].filter((x) => x >= c));
    case 's4':
      return a !== 200
        ? '상태 검증'
        : [b, c][d] !== e
          ? '본문 검증'
          : '모두 통과';
    case 's5':
      return !code.includes('.detach') ? d : code.includes('.flush') ? c : b;
    case 's6':
      return [a, b, c].filter((x) => x >= d).length + '개';
    case 's7':
      return (
        '/ops' +
        a +
        '/' +
        (question.includes('불일치')
          ? 'conditions'
          : question.includes('컨트롤러')
            ? 'mappings'
            : 'beans')
      );
    case 's8':
      return code.includes('/view')
        ? '일반 인증 조건으로 허용'
        : code.includes('hasRole("' + code.match(/ROLE_(\w+)/)[1] + '")')
          ? '역할 조건으로 허용'
          : '권한 부족으로 거부';
    case 's9':
      return a >= b
        ? 'EXPIRED'
        : code.includes('= false')
          ? 'MISSING'
          : 'ISSUED';
    case 's10':
      return (a === 401 ? (b === 200 ? 3 : 2) : 1) + '회';
    case 's11':
      return (
        (code.includes('Containing')
          ? 3
          : code.includes('StartingWith')
            ? 2
            : 1) + '건'
      );
    case 's12':
      return nums.join(' → ');
    case 'j1':
      return a !== b
        ? 'false · 다른 식별자'
        : code.includes('clear')
          ? 'false · 영속성 컨텍스트 초기화'
          : 'true · 같은 관리 객체';
    case 'j2':
      return code.includes('rollback')
        ? 0
        : b - Number(code.includes('remove'));
    case 'j3':
      return !code.includes('.clear') ? d : code.includes('.flush') ? c : b;
    case 'j4':
      return a === b
        ? '기본 키 중복'
        : code.includes('unique = true')
          ? '상태 유일성 위반'
          : '삽입 성공';
    case 'j5':
      return code.includes('.setMember(a)')
        ? a
        : code.includes('.setMember(b)')
          ? b
          : 'null';
    case 'j6':
      return a * d;
    case 'j7':
      return (a + b) * (code.includes('JOINED') ? 2 : 1);
    case 'j8':
      return code.includes('orphanRemoval = true') ? c : 0;
    case 'j9':
      return [a, b, c, d].filter((x) => x >= f).length;
    case 'j10':
      return code.includes('Containing')
        ? 3
        : code.includes('EndingWith')
          ? 2
          : 1;
    case 'j11':
      return b * (1 + d + Number(code.includes('setDelivery')));
    default:
      assert.fail(id);
  }
}

export function checkQuiz(story, signature) {
  const legacy = checkpoint({}, story);
  assert.deepEqual(legacy, {
    question: story.question,
    answer: story.answer,
    choices: story.choices,
    reason: story.reason,
  });
  signature.update(JSON.stringify(legacy));
  const samples = new Set();
  const slots = new Set();
  let previous;

  for (let seed = 0; seed < 1000; seed++) {
    const pass = { quiz: { version: 1, seed } };
    const q = checkpoint(pass, story);
    assert.equal(
      q.choices[q.answer],
      String(expected(story.id, q)),
      JSON.stringify(q),
    );
    assert.equal(q.choices.length, 3);
    assert.equal(new Set(q.choices).size, 3);
    assert(q.reason.length > 12 && !/NaN|undefined/.test(JSON.stringify(q)));
    assert.notEqual(q.code, previous);
    assert.deepEqual(checkpoint(JSON.parse(JSON.stringify(pass)), story), q);
    signature.update(JSON.stringify(q));
    samples.add(q.code);
    slots.add(q.answer);
    previous = q.code;
  }

  assert(samples.size >= 997, story.id);
  assert.equal(slots.size, 3);
}
