import type { Scenario } from './checkpoints.ts';

export const javaChecks: Record<string, Scenario> = {
  j1(n, v) {
    const id = v === 1 ? n + 1 : n;
    return {
      question:
        '조회할 회원이 모두 DB에 존재한다. a와 b의 참조 비교 결과와 이유는?',
      code: `Member a = em.find(Member.class, ${n}L);
${v === 2 ? 'em.clear();\n' : ''}Member b = em.find(Member.class, ${id}L);
System.out.println(a == b);`,
      options:
        v === 0
          ? [
              'true · 같은 관리 객체',
              'false · 다른 식별자',
              'false · 영속성 컨텍스트 초기화',
            ]
          : v === 1
            ? [
                'false · 다른 식별자',
                'true · 같은 관리 객체',
                'false · 영속성 컨텍스트 초기화',
              ]
            : [
                'false · 영속성 컨텍스트 초기화',
                'true · 같은 관리 객체',
                'false · 다른 식별자',
              ],
      reason: [
        `같은 영속성 컨텍스트 안에서 회원 ${n}을 두 번 찾으면 첫 번째 관리 객체를 재사용한다.`,
        `${n}번과 ${id}번은 식별자가 다르므로 서로 다른 객체다.`,
        `clear가 기존 회원 ${n}을 준영속 상태로 바꿨다. 다시 조회하면 같은 행이라도 새 관리 객체를 얻는다.`,
      ][v],
    };
  },

  j2(n, v) {
    const count = (n % 6) + 2;
    return {
      question:
        '초기 테이블은 비어 있고 예외는 없다. 트랜잭션 종료 후 신규 회원은 몇 명 남을까?',
      code: `tx.begin();
for (int i = 0; i < ${count}; i++) {
    em.persist(new Member(${n}L + i));
}
em.flush();
${v === 2 ? `em.remove(em.find(Member.class, ${n}L));\n` : ''}tx.${v === 0 ? 'rollback' : 'commit'}();`,
      options: [
        v === 0 ? '0' : String(v === 1 ? count : count - 1),
        v === 0 ? String(count) : '0',
        String(v === 2 ? count : count - 1),
      ],
      reason: [
        `flush가 INSERT ${count}건을 전송해도 롤백하면 확정된 행은 0개다.`,
        `${count}건의 INSERT를 전송한 뒤 정상 커밋해 모두 확정한다.`,
        `${count}명을 저장한 후 ${n}번 회원 한 명을 삭제하고 커밋한다. ${count} − 1 = ${count - 1}명이다.`,
      ][v],
    };
  },

  j3(n, v) {
    const age = 18 + (n % 55);
    return {
      question:
        '한 트랜잭션 안에서 별도 자동 플러시는 없다. 커밋 후 DB에 남는 나이는?',
      code: `Member m = em.find(Member.class, ${n}L);
// DB 나이 ${age}세
m.setAge(${age + 1});
${['em.clear();', 'em.flush();\nem.clear();', 'em.flush();'][v]}
m.setAge(${age + 2});
tx.commit();`,
      options: [
        String(age + v),
        String(age + ((v + 1) % 3)),
        String(age + ((v + 2) % 3)),
      ],
      reason: [
        `전송 전에 clear가 일어나 첫 변경이 사라진다. 이후 변경도 추적하지 않아 ${age}세다.`,
        `flush에서 ${age + 1}세가 반영된다. clear 이후의 변경은 추적하지 않는다.`,
        `flush만으로는 관리가 끝나지 않는다. 마지막 ${age + 2}세까지 변경 감지로 반영한다.`,
      ][v],
    };
  },

  j4(n, v) {
    const key = v === 0 ? n : n + 1;
    return {
      question:
        '매핑대로 생성한 테이블에 기존 주문이 한 건 있다. 아래 신규 행을 SQL로 삽입한다면?',
      code: `@Id Long id;
@Enumerated(EnumType.STRING)
@Column(unique = ${v === 1})
OrderStatus status;

// 기존 행 (${n}, 'CANCEL')
// 신규 행 (${key}, 'CANCEL')`,
      options:
        v === 0
          ? ['기본 키 중복', '상태 유일성 위반', '삽입 성공']
          : v === 1
            ? ['상태 유일성 위반', '기본 키 중복', '삽입 성공']
            : ['삽입 성공', '상태 유일성 위반', '기본 키 중복'],
      reason: [
        `기존 주문과 같은 기본 키 ${n}을 다시 넣을 수 없다. 상태 열은 중복을 허용한다.`,
        `${n}과 ${key}는 다른 키지만 status에 unique가 적용되어 CANCEL을 다시 쓸 수 없다.`,
        `기본 키가 다르고 상태 열의 유일성 제약도 없다. CANCEL은 여러 주문이 공유할 수 있다.`,
      ][v],
    };
  },

  j5(n, v) {
    return {
      question:
        'Order.member가 외래 키의 주인이고 null을 허용한다. 단순 setter만 사용할 때 새 주문의 MEMBER_ID는?',
      code: `Member a = em.find(Member.class, ${n}L);
Member b = em.find(Member.class, ${n + 1}L);
Order order = new Order(); // member는 null
a.getOrders().add(order); // mappedBy = "member"
${v === 0 ? '' : `order.setMember(${v === 1 ? 'a' : 'b'});\n`}em.persist(order);
em.flush();`,
      options:
        v === 0
          ? ['null', String(n), String(n + 1)]
          : [String(n + v - 1), 'null', String(n + 2 - v)],
      reason:
        v === 0
          ? '역방향 목록에만 추가했다. 주인 필드가 비어 있어 외래 키도 null이다.'
          : `외래 키는 order.member의 값으로 정한다. ${v === 1 ? 'a' : 'b'}를 지정했으므로 ${n + v - 1}이 저장된다. ${v === 2 ? '메모리의 a.orders와 일치하지 않으므로 양쪽 참조도 맞춰야 한다.' : ''}`,
    };
  },

  j6(n, v) {
    const types = (n % 5) + 2,
      qty = 2 + v;
    return {
      question:
        '서로 다른 기존 상품에 대해 반복한다. 새 OrderItem 행은 모두 몇 개인가?',
      code: `// items.size() == ${types}, 주문 번호 ${n}
for (Item item : items) {
    for (int i = 0; i < ${v + 1}; i++) {
        em.persist(new OrderItem(order, item, ${qty}));
    }
}
// 마지막 인자는 수량, 행별 ID 자동 생성
// 주문과 상품 조합에 중복 제한 없음`,
      options: [
        String(types * (v + 1)),
        String(types * (v + 1) * qty),
        String(types * (v + 1) + 1),
      ],
      reason: `상품 ${types}종에 각각 ${v + 1}행을 추가하므로 ${types * (v + 1)}행이다. 수량 ${qty}는 각 행의 필드다. 주문 자체는 세지 않는다.`,
    };
  },

  j7(n, v) {
    const books = (n % 31) + 1,
      albums = Math.floor(n / 31) + 2,
      total = books + albums;
    const strategy = ['JOINED', 'SINGLE_TABLE', 'TABLE_PER_CLASS'][v];
    return {
      question:
        '아래 상속 전략에서 새 상품을 모두 저장한다. 상품 관련 테이블에 추가되는 전체 행 수는?',
      code: `@Entity
@Inheritance(strategy = InheritanceType.${strategy})
abstract class Item { @Id Long id; }
@Entity class Book extends Item {}
@Entity class Album extends Item {}
// Book ${books}개, Album ${albums}개 (ID는 모두 다름)`,
      options: [
        String(v === 0 ? total * 2 : total),
        String(v === 0 ? total : total * 2),
        String(books),
      ],
      reason:
        `상품은 ${books} + ${albums} = ${total}개다. ` +
        [
          `JOINED는 부모에 ${total}행, 자식 테이블에 합계 ${total}행을 추가해 총 ${total * 2}행이다.`,
          `한 테이블에 구분 열로 타입을 표시하므로 총 ${total}행이다.`,
          `각 구체 타입 테이블에만 행이 생긴다. 추상 부모에 별도 행은 없으므로 총 ${total}행이다.`,
        ][v],
    };
  },

  j8(n, v) {
    const remove = (n % 29) + 1,
      size = remove + 1 + Math.floor(n / 29);
    return {
      question:
        '관리 중인 기존 주문에서 양쪽 관계를 끊는다. 플러시하면 주문상품 중 몇 행이 삭제될까?',
      code: `@OneToMany(mappedBy = "order", orphanRemoval = ${v !== 1})
List<OrderItem> lines;

// 기존 종속 자식 ${size}개, 외래 키 null 허용
for (int i = 0; i < ${remove}; i++) {
    OrderItem line = lines.remove(0);
    line.setOrder(null);
}
em.flush();`,
      options: [
        v === 1 ? '0' : String(remove),
        v === 1 ? String(remove) : '0',
        String(size),
      ],
      reason:
        v === 1
          ? `${remove}개 관계가 끊겨도 고아 제거가 꺼져 있다. 외래 키를 비우고 자식 행은 유지한다.`
          : `고아 제거가 켜져 있어 관계에서 제외한 ${remove}개만 삭제한다. 나머지 ${size - remove}개와 부모는 유지한다.`,
    };
  },

  j9(n, v) {
    const a = (n % 4) + 2,
      limit = a + v;
    return {
      lang: 'jpql',
      question:
        'WHERE를 통과한 주문 수가 주석과 같다. 집계 쿼리의 결과 행 수는?',
      code: `-- 회원별 주문 수 [${a - 1}, ${a}, ${a + 1}, ${a + 2}]
SELECT o.member.id, COUNT(o)
FROM Purchase o
WHERE o.total >= ${n * 100}
GROUP BY o.member.id
HAVING COUNT(o) >= ${limit}`,
      options: [String(3 - v), '4', String(v)],
      reason: `회원별로 묶은 다음 ${limit}건 이상인 그룹만 남긴다. 조건에 맞는 주문 수는 ${[a - 1, a, a + 1, a + 2].slice(v + 1).join(', ')}이며 그룹당 한 행이므로 결과는 ${3 - v}행이다.`,
    };
  },

  j10(n, v) {
    const key = ['진', '민', '서', '현', '우'][n % 5] + n;
    const names = [key, key + '수', '유' + key];
    const method = [
      'findByName',
      'findByNameEndingWith',
      'findByNameContaining',
    ][v];
    return {
      question: '아래 세 회원만 있을 때 반환되는 목록의 크기는?',
      code: `// 이름 목록 [${names.join(', ')}]
List<Member> ${method}(String name);
// repository.${method}("${key}")`,
      options: [
        String(v + 1),
        String(((v + 1) % 3) + 1),
        String(((v + 2) % 3) + 1),
      ],
      reason: [
        `동등 비교는 전체 이름이 ${key}인 한 명만 찾는다.`,
        `${key}로 끝나는 ${key}, 유${key} 두 명이 일치한다.`,
        `${key}가 포함된 이름을 찾으므로 세 명 모두 일치한다.`,
      ][v],
    };
  },

  j11(n, v) {
    const orders = 2 + (n % 4),
      lines = (n % 5) + 2,
      delivery = v === 0 ? 0 : 1,
      children = v === 2 ? 1 : lines;
    const sum = orders * (1 + delivery + children);
    return {
      question:
        '주문과 새 배송, 주문상품에 PERSIST 전이가 설정되어 있다. 신규 행 합계는?',
      code: `// 회원과 상품은 이미 저장된 상태다.
// 주문마다 배송은 선택 사항이며 각 자식은 별개다.
for (int i = 0; i < ${orders}; i++) {
    Order order = new Order(member);
${delivery ? '    order.setDelivery(new Delivery());\n' : ''}    for (int k = 0; k < ${children}; k++) {
        order.addLine(new OrderItem(item, ${n}));
    }
    em.persist(order);
}
em.flush();`,
      options: [String(sum), String(sum - orders), String(sum + orders)],
      reason: `주문 하나당 주문 1행, 배송 ${delivery}행, 주문상품 ${children}행이다. ${orders} × (1 + ${delivery} + ${children}) = ${sum}행이다. 수량과 기존 회원·상품은 추가 행 수에 더하지 않는다.`,
    };
  },
};
