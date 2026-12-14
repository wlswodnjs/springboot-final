import type { Block } from './parser';

export const titles: Record<string, string> = {
  s1: '웹 요청과 데이터베이스의 기초',
  j11: '주문 저장과 연관관계 전이',
};
export const skipTopics: Record<string, number[]> = {
  s1: [0],
  s3: [1],
  s4: [1],
  s10: [0],
  j1: [3],
  j2: [0],
  j11: [0],
};
export const takeaways: Record<string, string> = {
  s1: 'IP와 포트로 서비스를 찾고, 경로로 자원을 요청한다. 서버는 기본 키로 행을 구별한다.',
  s2: '컨테이너가 빈을 만들고 연결한다. 같은 타입의 후보가 여러 개면 주입 대상을 결정할 단서가 필요하다.',
  s3: '요청은 컨트롤러에서 서비스와 리포지토리로 내려가고, 조회 결과는 반대 순서로 돌아온다.',
  s4: '테스트마다 초기 상태를 만들고 응답 상태와 본문을 따로 검증한다.',
  s5: 'HTTP 메서드와 경로로 작업을 고른다. 등록은 새 행을 만들고 수정은 기존 관리 객체를 바꾼다.',
  s6: '컨트롤러가 모델과 뷰 이름을 정하면 템플릿이 조건과 반복을 계산해 HTML을 만든다.',
  s7: '같은 키는 우선순위가 높은 출처의 값이 적용된다. 키가 없을 때만 기본값을 쓴다.',
  s8: '인증은 사용자가 누구인지 확인한다. 인가는 그 사용자가 요청한 자원에 접근해도 되는지 판단한다.',
  s9: '액세스 토큰은 요청을 인증하고, 리프레시 토큰은 별도 검증을 거쳐 새 액세스 토큰을 발급받는 데 쓰인다.',
  s10: '제공자가 준 인가 코드를 토큰으로 교환한다. 서비스 로그인 뒤에 사용하는 자체 토큰과 구별한다.',
  s11: '작성자는 인증 정보로 결정하고 조회수는 상세 화면 요청에서만 올린다. 검색은 제목 조건을 적용한다.',
  s12: '매퍼 메서드가 SQL 문을 선택하고 동적 태그가 실제 인자에 맞춰 조건과 바인딩 자리를 만든다.',
  j1: 'JPA는 객체와 테이블의 차이를 매핑으로 연결한다. Hibernate는 그 명세를 구현한다.',
  j2: '매니저는 작업 단위로 사용한다. 영속화와 SQL 실행, 커밋은 서로 다른 시점에 일어날 수 있다.',
  j3: 'flush는 변경을 전송하고 clear는 관리를 해제한다. 커밋 전 변경은 롤백할 수 있다.',
  j4: '엔티티 선언에서 테이블, 열, 키, 제약을 읽으면 어떤 행을 저장할 수 있는지 예측할 수 있다.',
  j5: '데이터베이스의 외래 키는 주인 필드가 결정한다. 양방향 탐색을 위해 양쪽 메모리 상태도 맞춘다.',
  j6: '다중성과 외래 키 위치를 먼저 결정한다. 관계에 수량이나 가격이 붙으면 연결 엔티티로 표현한다.',
  j7: '상속 전략을 고르면 한 객체를 저장할 행 수와 조회 시 조인 방식이 달라진다.',
  j8: '로딩 전략은 연관 객체를 읽을 시점을, 전이와 고아 제거는 저장·삭제가 전달될 범위를 정한다.',
  j9: 'JPQL은 엔티티와 속성을 대상으로 한다. 행을 먼저 걸러 그룹을 만든 뒤 집계 조건을 검사한다.',
  j10: '저장소의 메서드 이름이나 선언한 쿼리로 조회 조건이 정해지고 반환 타입에 따라 결과를 처리한다.',
  j11: '주문이 소유하는 배송과 주문상품에만 저장을 전파한다. 여러 주문이 공유하는 회원과 상품은 독립적이다.',
};

export function parseNotes(raw: string) {
  return Object.fromEntries(
    raw
      .trim()
      .split(/^(?=[sj]\d+$)/m)
      .map((part) => {
        const [id, ...notes] = part.trim().split('\n');
        return [id, notes];
      }),
  );
}

export function sections(blocks: Block[]) {
  const heads = blocks.flatMap((b, i) =>
    b.type === 'title' && b.level! <= 2 ? [i] : [],
  );
  const starts =
    heads.length > 1
      ? heads
      : blocks.flatMap((b, i) =>
          b.type === 'title' && b.level! <= 3 ? [i] : [],
        );

  if (!starts.length) {
    starts.push(0);
  }

  return starts.map((at, i) => ({
    title: blocks[at].section,
    start: i === 0 ? 0 : at,
    end: starts[i + 1] ?? blocks.length,
  }));
}

export function parseTopics(raw: string) {
  return Object.fromEntries(
    raw
      .trim()
      .split(/^(?=[sj]\d+$)/m)
      .map((part) => {
        const [id, ...rows] = part.trim().split('\n');
        return [
          id,
          rows.map((row) => {
            const [refs, name, tip] = row.split('|');
            return { refs: refs.split(',').map(Number), name, tip };
          }),
        ];
      }),
  );
}

export const networkFlow = [
  [
    '요청할 서비스 찾기',
    'https://school.test:8443/members/3에서 school.test는 접속할 호스트, 8443은 서비스 포트다. 포트를 생략한 HTTPS 주소라면 기본값은 443이다.',
    '같은 호스트에서 포트만 바꾸면 다른 서비스로 연결될 수 있다.',
  ],
  [
    '자원 조회와 응답',
    'GET /members/3 요청을 받은 서버는 3번 회원을 조회하고 그 결과를 응답한다. 데이터베이스는 같은 이름의 회원도 기본 키로 구별한다.',
    '마지막 숫자 3은 서비스의 포트 번호가 아니라 회원 식별자다.',
  ],
  [
    '저장 방식 비교',
    'RDB는 행과 열에 데이터를 담고 키로 관계를 표현한다. SQL은 조회와 변경을 지시하는 언어다. NoSQL에는 문서나 키·값 등 여러 데이터 모델이 있다.',
    '이름이 같아도 서로 다른 행이다. COUNT(*)와 COUNT(DISTINCT name)의 결과를 비교한다.',
  ],
].map(([name, note, tip]) => ({ name, note, tip, index: -1 }));
