import type { Question } from './guide';

type Trace = [
  prompt: string,
  code: string,
  result: string | number,
  why: string,
  lang?: string,
];

// Freeze the parameters behind each saved ID. Append new rows instead of changing
// the meaning of a question already stored in an exam or a backup.
const samples = [
  { n: 2, m: 3, name: 'first', v: 0 },
  { n: 4, m: 5, name: 'second', v: 1 },
  { n: 7, m: 2, name: 'last', v: 2 },
];

export function trace(
  chapter: string,
  { n, m, name: x, v }: (typeof samples)[number],
): Trace {
  switch (chapter) {
    case 's1':
      return [
        '서버 주소에서 같은 호스트의 서비스를 구분하는 포트를 찾아 빈칸에 숫자만 쓰시오.',
        `GET http://localhost:${8080 + n}/members/${m}\nserver.port=_____`,
        8080 + n,
        '호스트 뒤 콜론과 경로 앞 슬래시 사이가 포트다. 끝 숫자는 회원 키다.',
        'txt',
      ];
    case 's2':
      return [
        'record의 접근자를 따라 예상 출력값을 채우시오.',
        `record Item(String name, int price) {}\nItem ${x} = new Item("tea", ${n}00);\nSystem.out.println(${x}.price() * ${m}); // _____`,
        n * 100 * m,
        'price()가 단가를 반환한다. 단가에 수량을 곱한다.',
      ];
    case 's3':
      return [
        '초기 행 외에 다른 회원이 없다. 서비스가 findAll 결과를 그대로 반환할 때 목록 크기는?',
        `-- data.sql\nINSERT INTO member(id, name) VALUES ${Array.from({ length: n }, (_, i) => '(' + (m + i) + ", 'M" + i + "')").join(', ')};\n-- memberService.findAll().size() = _____`,
        n,
        '식별자의 크기가 아닌 INSERT된 행의 개수를 센다.',
        'sql',
      ];
    case 's4':
      return [
        '각 테스트가 한 번씩 실행된다. 클래스 실행이 끝난 후 count 값을 채우시오.',
        `static int count;\n@BeforeAll static void start() { count = ${m}; }\n@BeforeEach void setup() { count++; }\n// @Test 메서드 ${n}개, 본문에서는 count를 변경하지 않음\n// 최종 count = _____`,
        n + m,
        'BeforeAll이 초기값을 한 번 설정하고 BeforeEach가 테스트 수만큼 증가시킨다.',
      ];
    case 's5':
      return [
        '교재의 글 API에서 아래 요청이 성공했을 때의 응답 상태 코드 숫자를 채우시오.',
        `${['POST /api/articles', 'GET /api/articles/' + n, 'PUT /api/articles/' + n][v]} HTTP/1.1\n${v === 1 ? '' : 'Content-Type: application/json\\n\\n{"title":"' + x + '","content":"test"}\\n'}\nHTTP/1.1 _____`.replaceAll(
          '\\n',
          '\n',
        ),
        v === 0 ? 201 : 200,
        v === 0
          ? '등록은 자원 생성 성공을 알린다.'
          : '기존 자원에 대한 정상 요청이다.',
        'http',
      ];
    case 's6':
      return [
        '모델에 글이 ' + n + '개 있다. 렌더링 후 생성되는 li 개수를 채우시오.',
        `<ul>\n  <li th:each="a : \${articles}" th:text="\${a.title}"></li>\n</ul>\n<!-- li 개수 = _____ -->`,
        n,
        '반복 대상인 articles 원소 하나당 li 한 개가 만들어진다.',
        'html',
      ];
    case 's7':
      return [
        '별도 설정이 없는 부트 앱의 아래 실행 조건에서 주입되는 숫자는?',
        `// application.properties: ${v === 0 ? '설정 없음' : 'shop.size=' + m}\n// 실행 인자: ${v === 2 ? '--shop.size=' + n : '없음'}\n@Value("\${shop.size:10}") int ${x}; // _____`,
        [10, m, n][v],
        '명령행 인자, 설정 파일, 자리표시자 기본값 순으로 먼저 존재하는 값을 사용한다.',
      ];
    case 's8':
      return [
        '익명 사용자가 요청한다. 경로 규칙상 인증 없이 허용되면 true, 아니면 false를 채우시오.',
        `auth.requestMatchers("/signup", "/login").permitAll()\n    .anyRequest().authenticated();\n// GET ${['/signup', '/articles', '/login'][v]} 허용 = _____`,
        String(v !== 1),
        '공개된 두 경로만 permitAll에 해당하며 나머지는 인증을 요구한다.',
      ];
    case 's9':
      return [
        '서명 등 다른 조건은 정상이고 시간 오차 허용은 없다. 현재 시각이 만료 전이면 true다. 빈칸을 채우시오.',
        `long exp = 1000 + ${n};\nlong now = 1000 + ${v === 1 ? n : m};\nboolean valid = now < exp; // _____`,
        String(v !== 1 && m < n),
        '만료 시각과 같거나 더 늦으면 유효 기간이 끝났다.',
      ];
    case 's10':
      return [
        '각 요청은 최초 401을 받고, 재발급 성공 후 딱 한 번 재시도해 성공한다. 재발급 호출을 포함한 전체 HTTP 요청 수는?',
        `for (let i=0; i<${n}; i++) {\n  const res = await send();\n  if (res.status === 401) { await refresh(); await send(); }\n}\n// 총 요청 수 = _____`,
        n * 3,
        '각 반복에서 최초 요청, 재발급, 원래 요청 재시도의 세 번이 발생한다.',
        'javascript',
      ];
    case 's11':
      return [
        '초기 조회수는 ' +
          n +
          '이다. 매번 트랜잭션이 커밋된다. 마지막 조회수를 채우시오.',
        `for (int i=0; i<${m}; i++) service.findAndCount(id);\nservice.findById(id); // 증가 없는 API 조회\n// viewCount = _____`,
        n + m,
        '상세 화면 조회만 증가시킨다. 마지막 단건 API 조회는 값을 그대로 읽는다.',
      ];
    case 's12':
      return [
        'ids에 ' +
          n +
          '개의 값이 있다. 아래 동적 SQL이 만든 바인딩 자리표시자 ?의 개수는?',
        `<foreach collection="ids" item="k" open="(" close=")" separator=",">\n  #{k}\n</foreach>\n<!-- ? 개수 = _____ -->`,
        n,
        'foreach의 본문은 원소마다 한 번 실행된다. 구분자는 별도의 바인딩 값을 만들지 않는다.',
        'xml',
      ];
    case 'j1':
      return [
        '같은 회원 행을 읽으며 DAO는 호출마다 새 객체를 만든다. 빈 컨텍스트에서 참조 비교 결과를 채우시오.',
        `Member a = ${v === 1 ? 'dao.load' : 'em.find'}(${v === 1 ? '' : 'Member.class, '}"m${n}");\nMember b = ${v === 1 ? 'dao.load' : 'em.find'}(${v === 1 ? '' : 'Member.class, '}"m${n}");\nSystem.out.println(a == b); // _____`,
        String(v !== 1),
        '같은 컨텍스트는 같은 키의 관리 객체를 재사용한다. 매번 새로 생성한 두 객체는 참조가 다르다.',
      ];
    case 'j2':
      return [
        '빈 테이블에서 시작하며 직접 부여한 키는 모두 다르다. 작업 종료 후 새 매니저로 조회한 행 수는?',
        `tx.begin();\nfor (int i=0; i<${n}; i++) em.persist(new Member("m"+i));\ntx.${v === 1 ? 'rollback' : 'commit'}();\n// 행 수 = _____`,
        v === 1 ? 0 : n,
        '커밋한 등록만 확정된다. 롤백하면 이번 작업이 추가한 행은 남지 않는다.',
      ];
    case 'j3':
      return [
        '빈 1차 캐시, 2차 캐시 없음, 연관 조회 없음, 모두 존재하는 회원이다. SELECT 횟수는?',
        `for (int i=0; i<${n}; i++) {\n  em.find(Member.class, "m" + (i % ${m}));\n  ${v === 1 ? 'em.clear();' : '// 컨텍스트 유지'}\n}\n// SELECT = _____`,
        v === 1 ? n : Math.min(n, m),
        '캐시가 유지되면 처음 보는 키마다 한 번만 조회한다. 매번 clear하면 매번 캐시가 비어 있다.',
      ];
    case 'j4':
      return [
        '테이블에 기존 행이 하나 있다. 아래 행을 추가하면 복합 유일성 제약 위반인가? true 또는 false로 답하시오.',
        `UNIQUE (shop_id, product_id)\n-- 기존 (${n}, ${m})\n-- 추가 (${v === 2 ? n + 1 : n}, ${v === 0 ? m + 1 : m})\n-- 위반 여부 = _____`,
        String(v === 1),
        '두 열이 동시에 같아야 조합이 중복된다.',
        'sql',
      ];
    case 'j5':
      return [
        '기존 팀 ID는 ' +
          n +
          '이고 새 팀 ID는 ' +
          m +
          '이다. Member.team이 주인이다. 플러시 후 회원 FK 값은?',
        `${v === 1 ? '' : 'member.setTeam(nextTeam);'}\n${v === 0 ? '' : 'nextTeam.getMembers().add(member);'}\nem.flush();\n// TEAM_ID = _____`,
        v === 1 ? n : m,
        '역방향 목록만 고치면 기존 외래 키가 유지된다. 주인 필드를 바꿔야 DB에 반영된다.',
      ];
    case 'j6':
      return [
        '저장된 회원 ' +
          n +
          '명이 각각 서로 다른 상품 ' +
          m +
          '개씩 새로 연결한다. 빈 다대다 연결 테이블에 추가되는 행 수는?',
        `for (Member member : members) {\n    member.getProducts().addAll(products);\n}\nem.flush(); // 연결 행 _____개`,
        n * m,
        '연관관계 주인에서 회원과 상품의 조합 하나마다 연결 행이 하나 생긴다.',
      ];
    case 'j7':
      return [
        '구체 타입 Book과 부모 Item 두 단계만 있다. 책 ' +
          n +
          '권 저장에 필요한 총 데이터 행 수는?',
        `@Inheritance(strategy = InheritanceType.${['JOINED', 'SINGLE_TABLE', 'TABLE_PER_CLASS'][v]})\n@Entity abstract class Item { @Id Long id; }\n@Entity class Book extends Item { String author; }\n// 저장 행 수 = _____`,
        v === 0 ? n * 2 : n,
        'JOINED는 부모와 자식 두 행, 나머지 두 전략에서는 이 예제의 책 한 권에 한 행이 필요하다.',
      ];
    case 'j8':
      return [
        '주문상품 ' +
          n +
          '개가 연결된 주문에서 ' +
          Math.min(n, m) +
          '개를 목록에서 뺐다. 양쪽 관계를 해제하며 자식 FK는 null 허용이다. 플러시 때 고아 제거로 삭제되는 자식 수는?',
        `@OneToMany(mappedBy="order", orphanRemoval=${v !== 1})\nList<OrderItem> items;\n// DELETE 대상 _____개`,
        v === 1 ? 0 : Math.min(n, m),
        '부모를 삭제하지 않아도 orphanRemoval이 켜져 있으면 분리된 전용 자식들이 삭제된다.',
      ];
    case 'j9':
      return [
        '정렬된 결과가 충분하다. 페이지 크기 ' +
          m +
          '일 때 ' +
          n +
          '페이지를 얻기 위한 0부터 시작하는 위치를 채우시오.',
        `query.setFirstResult(_____)\n     .setMaxResults(${m});`,
        (n - 1) * m,
        '첫 위치는 앞 페이지 수에 페이지당 행 수를 곱한 값이다.',
      ];
    case 'j10':
      return [
        'DB에는 이름이 Kim인 회원 ' +
          n +
          '명과 Kimchi인 회원 ' +
          m +
          '명만 있다. 반환 목록의 크기는?',
        `List<Member> ${x} = repository.findByName${['', 'Containing', 'StartingWith'][v]}("Kim");\nSystem.out.println(${x}.size()); // _____`,
        v === 0 ? n : n + m,
        '기본 이름 검색은 정확히 일치해야 한다. 두 이름 모두 Kim을 포함하며 Kim으로 시작한다.',
      ];
    case 'j11':
      return [
        '주문 ' +
          n +
          '개에 각각 새 배송 하나와 주문상품 ' +
          m +
          '개가 있다. 회원은 이미 저장됐다. 신규 INSERT 대상 행 수는?',
        `// Order.items와 Order.delivery 모두 cascade = ALL\norderRepository.saveAll(orders);\norderRepository.flush(); // 신규 행 _____개`,
        n * (m + 2),
        '주문 한 건마다 주문 자체와 배송, 그리고 주문상품 수만큼 새 행이 생긴다.',
      ];
    default:
      throw Error(chapter);
  }
}

export function predictions(chapter: string): Question[] {
  return samples.map((sample, i) => {
    const [prompt, code, value, why, lang = 'java'] = trace(chapter, sample);
    return {
      chapter,
      id: chapter + '-trace-' + i,
      prompt,
      code,
      lang,
      solution: String(value),
      why,
      type: 1,
      series: chapter + '-trace',
    };
  });
}
