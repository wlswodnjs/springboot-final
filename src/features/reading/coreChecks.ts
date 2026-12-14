import type { Scenario } from './checkpoints';
import { javaChecks } from './javaChecks.ts';
import { springChecks } from './springChecks.ts';

export const coreChecks: Record<string, Scenario> = {
  ...springChecks,
  ...javaChecks,
  s2(n, v) {
    const name = 'store' + n;
    return {
      question: 'Store 빈 하나가 등록되어 있다. Blog에는 어떤 객체가 전달될까?',
      code: `// 컨테이너에 등록된 Store 빈 이름: ${name}
class Blog {
    private final Store store;
    Blog(Store store) { this.store = store; }
}
${['// Blog도 @Component로 스캔되어 단일 생성자로 생성된다.', 'Blog blog = new Blog(new Store());', 'Blog blog = new Blog(null);'][v]}`,
      ...outcome(
        v,
        [
          '컨테이너가 등록한 Store 주입',
          '직접 생성한 별도 Store 사용',
          '저장소가 null로 남음',
        ],
        [
          '스프링이 Blog를 관리하며 단일 생성자의 Store 의존성을 해결한다. 후보가 하나이므로 등록된 빈을 전달한다.',
          '코드가 두 객체를 직접 생성한다. 생성자에 전달한 Store는 등록된 빈과 다른 객체다.',
          '직접 호출한 생성자에 null을 넘겼다. 이 객체의 의존성을 컨테이너가 자동으로 채우지 않는다.',
        ],
      ),
    };
  },

  s5(n, v) {
    const before = '원본' + n,
      after = '수정' + n;
    return {
      question:
        '저장소에서 조회한 글은 관리 상태다. 서비스의 쓰기 트랜잭션을 정상 커밋하면 DB 제목은 어떻게 될까?',
      code: `// DB 제목 "${before}", update는 엔티티의 title 필드를 변경
@Transactional
public void edit() {
    Article article = repository.findById(${n}L).orElseThrow();
    String title = "${after}";
    ${['article.update(title);', 'title = "임시";', 'article.update(title);\n    article.update("최종");'][v]}
}`,
      ...outcome(
        v,
        [after, before, '최종'],
        [
          '관리 중인 글 자체를 수정했다. 추가 save가 없어도 커밋 과정에서 변경이 반영된다.',
          '지역 변수만 바꿨다. 관리 중인 글은 바뀌지 않아 갱신 대상이 아니다.',
          '글의 제목이 두 번 바뀐다. 커밋할 때 마지막 엔티티 상태인 최종이 반영된다.',
        ],
      ),
    };
  },

  s6(n, v) {
    const limit = n + v;
    return {
      lang: 'html',
      question: '어떤 항목이 어떤 순서로 출력될까?',
      code: `<!-- ids = [${n}, ${n + 1}] -->
<li th:each="id : \${ids}" th:if="\${id >= ${limit}}" th:text="\${id}"></li>`,
      ...outcome(
        v,
        [n + ' → ' + (n + 1), String(n + 1), '출력 없음'],
        [
          '두 값 모두 기준 이상이다. 순회 순서대로 두 요소에 각 값을 출력한다.',
          '첫 번째 원소는 조건에 맞지 않아 요소 전체가 제외된다. 두 번째 값만 출력한다.',
          '두 값 모두 기준보다 작다. 조건을 만족하는 원소가 없어 li도 남지 않는다.',
        ],
      ),
    };
  },

  j10(n, v) {
    const name = '진' + n;
    const method = [
      'findByName',
      'findByNameStartingWith',
      'findByNameContaining',
    ][v];
    return {
      question: '아래 회원만 존재한다. 순서에 관계없이 어떤 회원이 조회될까?',
      code: `// 이름 목록 [${name}, ${name}수, 유${name}]
List<Member> ${method}(String name);
// repository.${method}("${name}")`,
      ...outcome(
        v,
        [name, name + ', ' + name + '수', '세 명 모두'],
        [
          '속성에 조건 키워드가 없으므로 이름 전체가 인자와 일치해야 한다.',
          '검색어로 시작하면 뒤에 글자가 더 있어도 일치한다. 세 번째 이름은 다른 글자로 시작한다.',
          '검색어가 이름 어디에 들어 있어도 일치하므로 위치에 상관없이 전부 반환한다.',
        ],
      ),
    };
  },

  s3(n, v) {
    const path = '/members/' + n;
    return {
      question:
        '기본 MVC 설정에서 해당 경로에 아래 메서드만 있다. 요청이 어떻게 처리될까?',
      code: `// ${v === 2 ? 'POST' : 'GET'} ${path}
@${v === 1 ? 'Controller' : 'RestController'}
class Members {
    @GetMapping("${path}")
    String show() { return "profile"; }
}`,
      ...outcome(
        v,
        [
          '본문에 profile 반환',
          'profile 뷰 이름 반환',
          '405 Method Not Allowed',
        ],
        [
          'GET 매핑에 일치하고 @RestController가 문자열을 응답 본문에 그대로 쓴다.',
          'GET 매핑이 실행된다. @ResponseBody가 없는 일반 컨트롤러에서 문자열은 뷰 이름으로 해석된다.',
          '경로는 맞지만 POST 요청을 받을 메서드가 없다. 컨트롤러 본문이 실행되기 전에 메서드 불일치로 거절된다.',
        ],
      ),
    };
  },

  s7(n, v) {
    return {
      question:
        '다른 설정이 없고 명령행 속성이 활성화되어 있다. app.limit의 최종 값과 출처는?',
      code: `# application.properties
app.limit=${n}
# application-prod.properties
app.limit=${n + 10}
# 실행
java -jar app.jar --spring.profiles.active=${v === 0 ? 'dev' : 'prod'}${v === 2 ? ' --app.limit=' + (n + 20) : ''}`,
      lang: 'properties',
      ...outcome(
        v,
        [n + ' · 기본 파일', n + 10 + ' · prod 파일', n + 20 + ' · 명령행'],
        [
          'dev에서는 prod 전용 파일을 사용하지 않아 기본값이 남는다.',
          'prod를 활성화하면 같은 위치의 기본 파일보다 prod 전용 값이 우선한다.',
          '명령행에서 같은 키를 지정했으므로 두 파일보다 명령행 인자가 우선한다.',
        ],
      ),
    };
  },

  s10(n, v) {
    return {
      question:
        '제공자 로그인 후 자체 서비스에서 글을 요청했다. 마지막에 실행되는 동작은?',
      lang: 'javascript',
      code: `const path = "/articles/${n}";
const res = await get(path, access); // ${v === 0 ? 200 : 401}
if (res.status === 401) {
    const token = await refresh(); // 호출 시 ${v === 1 ? '실패하여 null' : '새 토큰 반환'}
    if (token) await get(path, token);
    else login();
}`,
      ...outcome(
        v,
        ['최초 조회로 종료', '로그인 화면으로 이동', '새 토큰으로 글 재조회'],
        [
          '최초 응답이 200이므로 갱신 조건이 거짓이다.',
          '401로 갱신을 시도하지만 토큰을 얻지 못해 login을 호출한다.',
          '401 후 갱신에 성공한다. 새 토큰을 받아 같은 경로에 다시 요청한다.',
        ],
      ),
    };
  },

  s11(n, v) {
    const user = 'user' + n,
      other = 'user' + (n + 1);
    return {
      question:
        '기존 글의 작성자가 아래와 같다. 수정 요청을 허용하는가? 판단에 사용하는 값은?',
      code: `// 인증 이름: ${user}, 요청 본문의 author: ${v === 0 ? user : other}
// DB의 article.author: ${v === 1 ? user : other}
if (!article.getAuthor().equals(principal.getName())) {
    throw new AccessDeniedException("작성자만 수정 가능");
}
article.update(dto.getTitle());`,
      ...outcome(
        v,
        [
          '거부 · 로그인 이름과 본문만 일치',
          '허용 · 로그인 이름과 기존 작성자가 일치',
          '거부 · 본문과 기존 작성자만 일치',
        ],
        [
          '본문에 자신의 이름을 넣어도 저장된 작성자는 다른 사람이다. 비교에 실패해 수정 전에 중단된다.',
          '기존 글의 작성자가 인증된 이름과 같다. 본문의 author는 비교하지 않으므로 제목을 변경한다.',
          '본문에 실제 작성자의 이름을 넣어도 인증된 사용자와 기존 작성자가 달라 거부된다.',
        ],
      ),
    };
  },

  j2(n, v) {
    return {
      question:
        '새 회원을 저장 중이다. 예외가 없을 때 코드 종료 시점의 트랜잭션과 데이터 상태는?',
      code: `tx.begin();
em.persist(new Member(${n}L));
em.flush();
${['tx.rollback();', 'tx.commit();', '// 여기서 상태 확인'][v]}`,
      ...outcome(
        v,
        ['저장 취소', '저장 확정', 'SQL 전송 후 아직 미확정'],
        [
          'INSERT를 보냈어도 롤백이 변경을 취소한다.',
          '플러시로 INSERT를 전송하고 커밋으로 확정한다.',
          '플러시만 수행했다. 아직 트랜잭션이 열려 있어 롤백할 수 있다.',
        ],
      ),
    };
  },

  j6(n, v) {
    return {
      question:
        '주문과 상품은 다대다 관계다. 주문마다 같은 상품의 수량을 다르게 기록하려면 이 설계가 적절한가?',
      code: `// 주문 A는 상품 ${n}을 2개, 주문 B는 같은 상품을 5개 구매
// 각 주문에는 다른 상품도 함께 포함될 수 있다.
class ${['Item', 'Order', 'OrderItem'][v]} {
    ${['Long itemId;', 'Long orderId;', 'Order order; Item item;'][v]}
    int quantity;
}`,
      ...outcome(
        v,
        [
          '부적절 · 상품별로 수량 하나만 저장',
          '부적절 · 주문 전체에 수량 하나만 저장',
          '적절 · 주문과 상품 연결마다 수량 저장',
        ],
        [
          '공유 상품에 값을 저장하면 두 주문이 같은 필드를 공유해 각 수량을 구별할 수 없다.',
          '한 주문 안의 여러 상품에 대해 서로 다른 수량을 기록할 수 없다.',
          '연결 객체가 주문과 상품을 함께 참조한다. 같은 상품이라도 주문별로 별도의 수량을 가질 수 있다.',
        ],
      ),
    };
  },

  j7(n, v) {
    return {
      question:
        '도서 한 권을 저장했다. 이름과 저자 정보는 어느 테이블에 기록될까?',
      code: `@Entity @Inheritance(strategy = InheritanceType.${['JOINED', 'SINGLE_TABLE', 'TABLE_PER_CLASS'][v]})
abstract class Item { @Id Long id; String name; }
@Entity class Book extends Item { String author; }
// 새 Book의 id = ${n}`,
      ...outcome(
        v,
        [
          'Item에 이름, Book에 저자',
          'Item에 이름과 저자',
          'Book에 이름과 저자',
        ],
        [
          '공통 필드는 부모 테이블에, 전용 필드는 같은 키의 자식 테이블에 저장한다.',
          '계층 전체를 부모의 한 테이블에 담고 구분 열로 타입을 식별한다.',
          '추상 부모의 공통 속성을 구체 클래스 테이블에 포함한다.',
        ],
      ),
    };
  },

  j8(n, v) {
    return {
      question:
        '기본 Hibernate 설정에서 아직 초기화되지 않은 프록시다. 이름을 읽는 시점과 실행 결과는?',
      code: `// 존재하는 회원, 기존 컨텍스트에 로드되지 않음
Member m = em.getReference(Member.class, ${n}L);
${['', 'm.getName();\n', 'em.close();\n'][v]}System.out.println(m.getName());`,
      ...outcome(
        v,
        [
          '출력 시 초기화 후 성공',
          '출력 전에 초기화되어 성공',
          '초기화 실패 · LazyInitializationException',
        ],
        [
          '열린 컨텍스트에서 출력할 때 처음으로 일반 속성을 읽으므로 회원을 조회해 프록시를 초기화한다.',
          '앞선 getName 호출이 프록시를 초기화한다. 출력에서는 이미 로드한 값을 읽는다.',
          '미초기화 상태로 컨텍스트를 닫았다. 프록시가 이름을 읽을 수 없으므로 닫기 전에 필요한 속성을 로드하거나 DTO로 옮겨야 한다.',
        ],
      ),
    };
  },

  j11(n, v) {
    return {
      question:
        '주문에서 배송과 주문상품으로만 ALL 전이를 설정했다. 기존 회원과 상품은 관리 중이며 양방향 연결은 편의 메서드가 처리한다. 새 저장 대상은?',
      code: `Order order = new Order(member);
${v !== 1 ? 'order.setDelivery(new Delivery());\n' : ''}${v !== 0 ? 'order.addOrderItem(new OrderItem(item, ' + n + '));\n' : ''}em.persist(order);
em.flush();`,
      ...outcome(
        v,
        ['주문과 배송', '주문과 주문상품', '주문, 배송, 주문상품'],
        [
          '연결된 새 자식은 배송뿐이다. 주문상품이 없으면 전이할 대상도 없다.',
          '주문상품으로 저장이 전파된다. 배송은 연결되지 않았고 상품은 기존 객체다.',
          '두 관계 모두 새 객체가 있어 저장이 전파된다. 기존 회원과 상품은 새로 저장하지 않는다.',
        ],
      ),
    };
  },
};

// These cases drive both the reading checks and the three-part written answers.
// A saved ID encodes the version and seed. Keep earlier versions reproducible.
function outcome(
  v: number,
  answers: [string, string, string],
  reasons: [string, string, string],
) {
  const options: [string, string, string] = [
    answers[v],
    answers[(v + 1) % 3],
    answers[(v + 2) % 3],
  ];
  return { options, reason: reasons[v] };
}
