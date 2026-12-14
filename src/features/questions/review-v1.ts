import { essayCase } from './essay-v1.ts';
import type { Question } from './guide';
import { vary } from './revision.ts';

// A paired, related case for each original multiple-choice / recall prompt.
// A variant must exercise the source topic, even for pre-generator question IDs.
const contrasts: Record<string, [string, string]> = {
  's1-0': [
    '새 버전을 준비한 별도 환경으로 트래픽을 한 번에 바꾸는 배포 방식은?',
    '블루그린',
  ],
  's2-0': [
    '하위 패키지에서 컴포넌트를 탐색하는 어노테이션은?',
    '@ComponentScan',
  ],
  's3-0': ['저장소를 통해 데이터 접근을 담당하는 계층은?', '퍼시스턴스'],
  's4-0': ['모든 테스트가 끝나고 한 번 실행되는 것은?', '@AfterAll'],
  's5-0': ['정상 목록 조회의 HTTP 상태 코드는?', '200'],
  's6-0': [
    '타임리프에서 현재 선택 객체가 아닌 모델 변수 name을 읽는 표현식은?',
    '${name}',
  ],
  's7-0': [
    'HTTP 요청과 처리 메서드의 연결을 보는 경로는?',
    '/actuator/mappings',
  ],
  's7-extra-0-0': [
    'conditions 보고서의 unconditionalClasses가 나타내는 것은?',
    '무조건 적용되는 구성',
  ],
  's7-extra-1-0': [
    '실행 중 로그 레벨을 조회하는 엔드포인트는?',
    '/actuator/loggers',
  ],
  's8-0': ['사용자 본인임을 검증하는 과정은?', '인증'],
  's8-extra-0-0': [
    '로그아웃 성공 시 /articles로 이동시키는 설정은?',
    'logoutSuccessUrl("/articles")',
  ],
  's8-extra-1-0': [
    'authorizeHttpRequests에서 최종 접근 권한을 검사하는 필터는?',
    'AuthorizationFilter',
  ],
  's9-0': ['토큰 만료 시각을 나타내는 클레임은?', 'exp'],
  's9-extra-0-0': ['발급 시각과 사용 시작 시각을 순서대로 쓰면?', 'iat, nbf'],
  's9-extra-1-0': [
    'getHeader("Authorization")의 인자로 전달한 문자열은 무엇을 가리키는가?',
    'HTTP 헤더명',
  ],
  's10-0': ['표준 리프레시 토큰 교환의 grant_type은?', 'refresh_token'],
  's10-extra-0-0': ['요청할 권한 범위를 나타내는 인자는?', 'scope'],
  's10-extra-1-0': ['자신의 정보 사용에 동의하는 주체는?', '리소스 오너'],
  's11-0': ['제목이 인자와 정확히 같은 글을 찾는 메서드는?', 'findByTitle'],
  's11-extra-0-0': [
    '네 글을 한 번씩 상세 조회했다. 각 조회수의 증가량은?',
    '1',
  ],
  's11-extra-1-0': [
    '상세 화면을 열 때 저장된 숫자를 증가시키는 역할은?',
    '조회수 증가 메서드',
  ],
  's12-0': ['매퍼 인터페이스의 전체 경로에 대응하는 속성은?', 'namespace'],
  's12-extra-0-0': ['동적 if의 조건을 적는 속성은?', 'test'],
  's12-extra-1-0': ['JPQL에서 id라는 이름으로 바인딩하는 표현식은?', ':id'],
  'j1-0': [
    '인터페이스만 작성해도 JPA 저장소 구현을 제공하는 기술은?',
    'Spring Data JPA',
  ],
  'j3-0': ['매니저를 유지하고 모든 관리 객체를 분리하는 호출은?', 'em.clear()'],
  'j4-0': ['열거형 저장 방식을 지정하는 어노테이션은?', '@Enumerated'],
  'j5-0': [
    '주인 필드 team이 @JoinColumn(name="TEAM_ID")로 매핑된 실제 열은?',
    'TEAM_ID',
  ],
  'j6-0': [
    '연결 테이블에서 주인 자신을 참조하는 열을 지정하는 속성은?',
    'joinColumns',
  ],
  'j7-0': ['엔티티로 직접 JPQL 조회 대상이 되게 하는 선언은?', '@Entity'],
  'j7-extra-0-0': [
    'JOINED에서 두 하위 타입의 테이블은 어떻게 분리되는가?',
    '구체 자식마다 별도 테이블을 둔다',
  ],
  'j7-extra-1-0': [
    '복합 키를 필드 하나로 묶어 엔티티에 선언하는 방법은?',
    '@EmbeddedId',
  ],
  'j8-0': [
    '부모를 persist할 때 새 자식의 저장만 전파하려면?',
    'cascade = PERSIST',
  ],
  'j8-extra-0-0': [
    '지연 컬렉션 orders를 초기화할 필요가 없는 회원 수정 예시는?',
    '회원의 이름 변경',
  ],
  'j8-extra-1-0': ['삭제 연산만 전파하는 상수는?', 'CascadeType.REMOVE'],
  'j9-0': [
    'getSingleResult로 행이 없는 비집계 조회를 실행하면?',
    'NoResultException',
  ],
  'j9-extra-0-0': [
    '빈 집합에서 COUNT와 COALESCE(SUM(m.age),0)의 반환값은?',
    '0과 0',
  ],
  'j9-extra-1-0': [
    '연관 팀이 없는 회원도 남기는 기본 조인 방식은?',
    'LEFT JOIN',
  ],
  'j10-0': [
    '@Query에 JPQL을 직접 넣을 때 nativeQuery의 기본값은?',
    'nativeQuery = false',
  ],
  'j10-extra-0-0': ['문자열이 김으로 끝나는 이름의 예는?', '민수김'],
  'j10-extra-1-0': [
    '이름 기반 JPQL 바인딩에 쓰는 매개변수 선언은?',
    '@Param("name")',
  ],
  'j11-extra-1-0': [
    '주문이 소유하고 저장과 삭제를 함께 전파하는 대상은?',
    '배송과 주문상품',
  ],
  's1-3': ['더 이상 사용을 권장하지 않는 API에 붙이는 것은?', '@Deprecated'],
  's2-3': ['공통 관심사를 분리하는 관점 지향 프로그래밍의 약자는?', 'AOP'],
  's3-3': ['ID로 하나만 조회하는 JpaRepository 메서드명은?', 'findById'],
  's4-3': ['JSON 요청 본문을 인자로 읽는 어노테이션은?', '@RequestBody'],
  's5-3': ['변경 내용을 DB에 동기화하는 매니저 메서드명은?', 'flush'],
  's6-3': ['마지막 수정 시각을 기록하는 어노테이션은?', '@LastModifiedDate'],
  's7-3': [
    '설정 속성을 접두어별로 묶어 선언하는 어노테이션은?',
    '@ConfigurationProperties',
  ],
  's7-extra-0-3': ['빈 목록을 확인하는 Actuator 경로는?', '/actuator/beans'],
  's7-extra-1-3': [
    '조건이 일치해 적용된 구성의 보고서 항목은?',
    'Positive matches',
  ],
  's8-3': [
    '현재 SecurityContext에 접근하는 기본 클래스는?',
    'SecurityContextHolder',
  ],
  's8-extra-0-3': [
    'PasswordEncoder에서 평문과 저장된 해시를 비교하는 메서드명은?',
    'matches',
  ],
  's8-extra-1-3': [
    'ProviderManager가 구현하는 인증 관리 인터페이스는?',
    'AuthenticationManager',
  ],
  's9-3': [
    '교재의 필터가 인증 정보를 넣기 위해 SecurityContext에서 호출하는 메서드명은?',
    'setAuthentication',
  ],
  's9-extra-0-3': ['JWT 발급자를 나타내는 클레임은?', 'iss'],
  's9-extra-1-3': ['JWT의 주체를 나타내는 클레임은?', 'sub'],
  's10-3': [
    '교재에서 새 액세스 토큰 발급을 요청하는 POST 경로는?',
    '/api/token',
  ],
  's10-extra-0-3': [
    'Duration에서 초 단위의 값을 꺼내는 get으로 시작하는 메서드명은?',
    'getSeconds',
  ],
  's10-extra-1-3': [
    '인가 코드 흐름의 인가 요청에서 response_type 값은?',
    'code',
  ],
  's11-3': ['서비스로 넘긴 인증 이름을 담는 교재 Article 필드는?', 'author'],
  's11-extra-0-3': [
    '빈 검색어와 공백 문자열을 한 번에 검사하는 String 메서드명은?',
    'isBlank',
  ],
  's11-extra-1-3': ['조회수를 저장하는 교재의 DB 컬럼명은?', 'view_count'],
  's12-3': [
    '동적 조회에서 WHERE를 붙이고 앞의 AND를 정리하는 태그는?',
    'where',
  ],
  's12-extra-0-3': ['XML에서 메서드명과 맞추는 select 속성은?', 'id'],
  's12-extra-1-3': ['choose 내부에서 조건식을 검사하는 자식 태그는?', 'when'],
  'j1-3': ['자바 ORM 표준 명세의 약자는?', 'JPA'],
  'j3-3': ['스냅샷과 비교한 변경을 DB와 동기화하는 메서드명은?', 'flush'],
  'j4-3': ['주문상품이 참조하는 교재의 상품 엔티티명은?', 'Item'],
  'j5-3': ['연관관계의 역방향에서 주인 필드를 가리키는 속성은?', 'mappedBy'],
  'j6-3': [
    '한 팀에 회원 여러 명이 속할 때 회원에서 팀으로 가는 매핑은?',
    '@ManyToOne',
  ],
  'j7-3': ['엔티티의 복합 키 필드에 붙이는 어노테이션은?', '@EmbeddedId'],
  'j7-extra-0-3': [
    '상속에서 타입 식별 열의 이름을 지정하는 어노테이션은?',
    '@DiscriminatorColumn',
  ],
  'j7-extra-1-3': [
    '복합 키 클래스를 엔티티의 분리된 식별자 필드에 대응시키는 선언은?',
    '@IdClass',
  ],
  'j8-3': [
    '존재하는 엔티티의 참조를 얻을 수 있는 EntityManager 메서드명은?',
    'getReference',
  ],
  'j8-extra-0-3': [
    '실제 접근 시점까지 로딩을 미루도록 요청하는 FetchType 상수는?',
    'LAZY',
  ],
  'j8-extra-1-3': ['부모 삭제 연산만 전파하는 CascadeType 상수는?', 'REMOVE'],
  'j9-3': ['QueryDSL에서 최대 결과 수를 제한하는 메서드명은?', 'limit'],
  'j9-extra-0-3': [
    'getSingleResult에 두 행이 일치하면 발생하는 예외는?',
    'NonUniqueResultException',
  ],
  'j9-extra-1-3': [
    '연관 결과가 없는 왼쪽 행도 유지하는 외부 조인의 첫 키워드는?',
    'LEFT',
  ],
  'j10-3': [
    '목록 반환에서 결과가 없을 때 빈 목록을 받는 대표 인터페이스는?',
    'List',
  ],
  'j10-extra-0-3': [
    'Member.findByEmail을 이름으로 찾을 때 저장소 메서드명은?',
    'findByEmail',
  ],
  'j10-extra-1-3': [
    '이메일이 null인 경우를 지정하는 Is로 시작하는 키워드는?',
    'IsNull',
  ],
  'j11-3': [
    '이름에 검색어가 포함되는 회원을 찾는 Containing 방식 메서드는?',
    'findByNameContaining',
  ],
  'j11-extra-0-3': [
    '기본 저장소의 PK가 long이면 두 번째 제네릭 인자는?',
    'Long',
  ],
  'j11-extra-1-3': ['수동 트랜잭션에서 변경을 확정하는 메서드명은?', 'commit'],
};
// A fresh code fragment for each fill-in prompt. #N, #M and #KEY are bound for the draw.
const gaps: Record<string, [string, string, string, string, string?]> = {
  's2-1': [
    '@_____ Store#N store;',
    '해당 타입의 빈을 필드에 자동 주입한다. 스프링 전용 어노테이션을 쓰시오.',
    'Autowired',
    '스프링이 타입으로 후보를 찾고 의존 객체를 주입한다.',
  ],
  's3-1': [
    '@_____("/groups/#N/members")',
    '조회하는 GET 요청에만 매핑한다.',
    'GetMapping',
    'GET 전용 매핑은 @GetMapping이다.',
  ],
  's4-1': [
    'result.andExpect(_____("$[#N].name").value("#KEY"));',
    'JSON 경로로 응답 필드를 검증하는 MockMvc 메서드를 쓰시오.',
    'jsonPath',
    '경로는 배열 인덱스와 name 속성을 가리킨다.',
  ],
  's5-1': [
    '@PostMapping("/articles/#N/comments")\nvoid add(@_____ CommentRequest dto) {}',
    'JSON 본문을 DTO로 역직렬화한다.',
    'RequestBody',
    '경로 변수와 달리 요청 본문을 읽는 인자에 붙인다.',
  ],
  's6-1': [
    '<li th:_____="row : \${items#N}" th:text="\${row.name}"></li>',
    '아이템마다 li를 반복한다.',
    'each',
    'th:each는 목록의 항목을 반복 변수에 바인딩한다.',
    'html',
  ],
  's7-1': [
    '@_____("\${shop#N.price:#M}") int price;',
    '단일 프로퍼티를 기본값과 함께 주입한다.',
    'Value',
    '@Value가 키를 찾고 누락된 경우 콜론 뒤 값을 쓴다.',
  ],
  's7-extra-0-1': [
    '@ConfigurationProperties(prefix = "shop#N")\nrecord Limits(int price) {}\n// shop#N.price=#M, shop#M.price=#N\n// limits.price() = _____',
    '접두어와 일치하는 설정값을 숫자로 쓰시오.',
    '#M',
    'shop#N에 속한 price를 바인딩한다.',
  ],
  's7-extra-1-1': [
    'management.endpoints.web.exposure._____=health,info,metrics\n# 요청 #N건',
    '나열한 엔드포인트를 웹 노출 목록에 넣는다.',
    'include',
    'include가 노출할 엔드포인트를 지정한다.',
    'properties',
  ],
  's8-1': [
    'UserDetails u = service._____("#KEY@test.local");',
    'UserDetailsService가 로그인 식별자로 사용자 정보를 읽는 메서드는?',
    'loadUserByUsername',
    '로그인 폼의 식별자로 사용자를 찾고 UserDetails를 반환한다.',
  ],
  's8-extra-0-1': [
    'auth.requestMatchers("/#KEY/**")._____();',
    '인증 여부에 관계없이 허용한다.',
    'permitAll',
    '해당 패턴에 일치하는 요청을 공개한다.',
  ],
  's8-extra-1-1': [
    'http.logout(l -> l.logoutSuccessUrl("/#KEY")._____(true));',
    '로그아웃 시 세션을 무효화한다.',
    'invalidateHttpSession',
    '성공 후 이동할 주소와 기존 세션의 무효화 설정은 별개다.',
  ],
  's9-1': [
    'if (provider.validToken(jwt#N)) context._____(auth#N);',
    'SecurityContext에 인증 객체를 넣는 메서드는?',
    'setAuthentication',
    '검증 성공 시 해당 요청의 컨텍스트에 인증을 기록한다.',
  ],
  's9-extra-0-1': [
    'Duration d = Duration.ofHours(#N);\n// d.toMinutes() = _____',
    '토큰 수명을 분 단위로 환산하시오.',
    '#MIN',
    '시간에 60을 곱하면 분이다.',
  ],
  's9-extra-1-1': [
    '// Bearer token#N\nString value = request.getHeader("_____");',
    'Bearer 자격 증명을 담는 표준 HTTP 요청 헤더의 관례적 이름을 쓰시오.',
    'Authorization',
    '헤더에서 값을 읽은 뒤 Bearer 접두어를 분리한다.',
  ],
  's10-1': [
    'String token#N = tokenProvider.generateToken(user, REFRESH_TOKEN_DURATION);\n_____(request, response, token#N);',
    '교재의 성공 핸들러에서 리프레시 토큰을 쿠키에 넣는 도우미는?',
    'addRefreshTokenToCookie',
    '새 값을 쿠키로 전달하는 단계는 DB 저장 단계와 구분한다.',
  ],
  's10-extra-0-1': [
    '// /api/#KEY 에서 JWT 인증\nhttp.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy._____));',
    '인증 상태를 세션에 보관하거나 세션에서 읽지 않는 정책은?',
    'STATELESS',
    '각 요청에 전달된 토큰으로 인증 정보를 구성한다.',
  ],
  's10-extra-1-1': [
    'http._____(jwtFilter#N, UsernamePasswordAuthenticationFilter.class);',
    '폼 로그인 필터보다 앞에 토큰 필터를 등록하는 메서드는?',
    'addFilterBefore',
    '두 번째 인자로 기준 필터 클래스를 지정한다.',
  ],
  's11-1': [
    '@_____\npublic void addViews#N(long id) {\n    Article a = repository.findById(id).orElseThrow();\n    a.increaseViewCount();\n}',
    '서비스 메서드 전체를 쓰기 트랜잭션으로 처리해 변경 감지로 저장한다.',
    'Transactional',
    '서비스 트랜잭션 안에서 조회한 관리 객체의 변경이 플러시된다.',
  ],
  's11-extra-0-1': [
    '@RequestParam(name="#KEY", required=_____) String term',
    '검색어를 생략해도 요청을 받는다.',
    'false',
    '필수 입력 검사를 해제하면 누락된 문자열 인자는 기본적으로 null이다.',
  ],
  's11-extra-1-1': [
    '// 열 이름은 view_count_#N\n@Column(name="_____") int views;',
    '지정된 열에 조회수를 매핑한다.',
    'view_count_#N',
    'name에는 DB의 물리 열 이름을 쓴다.',
  ],
  's12-1': [
    '<_____>\n  <if test="n != null"> AND age >= #{n}</if>\n</_____>\n<!-- n = #N -->',
    '조건이 있을 때 WHERE를 붙이고 선두 AND를 제거한다. 두 칸에 공통인 태그명은?',
    'where',
    '조건이 없으면 절 전체를 생략한다.',
    'xml',
  ],
  's12-extra-0-1': [
    '<foreach collection="ids#N" item="i" _____=",">#{i}</foreach>',
    '원소 사이에만 쉼표를 넣는 속성은?',
    'separator',
    '반복 항목 사이에만 구분자를 넣는다.',
    'xml',
  ],
  's12-extra-1-1': [
    '@_____\ninterface Member#NMapper { Member findById(long id); }',
    'MyBatis 매퍼 인터페이스 표시용 어노테이션은?',
    'Mapper',
    '인터페이스를 통해 매핑된 SQL을 호출한다.',
  ],
  'j1-1': [
    'Member m = em._____(Member.class, #NL);',
    '존재하지 않는 키이면 null을 반환하는 기본 조회 메서드는?',
    'find',
    '엔티티 타입과 식별자로 조회하며 행이 없으면 null이다.',
  ],
  'j2-1': [
    'Member m = new Member(); m.setId("#KEY");\nem._____(m);',
    '새 인스턴스 자체를 영속 상태로 등록한다.',
    'persist',
    'persist는 인자로 전달한 객체를 관리한다.',
  ],
  'j3-1': [
    'Member m = em.find(Member.class,#NL);\nm.setAge(#M);\nem._____();\nem.clear();',
    '활성 트랜잭션에서 clear 전에 관리 객체의 변경을 DB에 반영하는 메서드는?',
    'flush',
    'flush로 SQL을 보낸 뒤 분리한다. 커밋은 별도다.',
  ],
  'j4-1': [
    '@Entity @_____(name="ORDERS_#N")\nclass Purchase { @Id Long id; }',
    '엔티티와 다른 물리 테이블 이름을 지정한다.',
    'Table',
    '@Table은 기본 테이블을 지정한다.',
  ],
  'j5-1': [
    '// Member의 주인 필드명은 group#N\n@OneToMany(mappedBy="_____") List<Member> members;',
    '역방향 매핑이 참조할 값을 쓰시오.',
    'group#N',
    '외래 키 컬럼명이 아니라 주인 쪽 필드명이다.',
  ],
  'j6-1': [
    '@ManyToMany @_____(name="LINK_#N")\nSet<Item> items;',
    '연결 테이블 이름을 지정한다.',
    'JoinTable',
    '두 엔티티를 연결하는 별도 테이블을 지정한다.',
  ],
  'j7-1': [
    '@Inheritance(strategy=InheritanceType._____)\n// Book #N권을 저장해 Item과 Book에 총 #DOUBLE행 생성',
    '부모와 자식에 한 행씩 쓰는 전략은?',
    'JOINED',
    '공통 속성과 하위 타입 속성을 나누어 저장한다.',
  ],
  'j7-extra-0-1': [
    '@_____(name="id", column=@Column(name="KEY_#N"))',
    '상위 클래스에서 물려받은 기본 속성의 열 매핑을 바꾼다.',
    'AttributeOverride',
    '자바 필드명은 유지하고 매핑을 재정의한다.',
  ],
  'j7-extra-1-1': [
    '// @EmbeddedId의 부모 키 필드는 parent#N\n@MapsId("_____") @ManyToOne Parent parent;',
    '부모 연관과 공유할 키 속성을 지정한다.',
    'parent#N',
    '@MapsId에는 임베디드 키의 속성명을 쓴다.',
  ],
  'j8-1': [
    'Member m=em._____(Member.class,#NL);',
    '프록시를 반환할 수 있는 EntityManager의 참조 조회 메서드를 쓰시오.',
    'getReference',
    '별도 조회 없이 참조를 얻을 수 있다. 실제 초기화 시점은 구현과 상태에 의존한다.',
  ],
  'j8-extra-0-1': [
    '@ManyToOne(fetch=FetchType._____) Team team#N;',
    '팀을 실제 사용할 때까지 조회를 미루도록 요청한다.',
    'LAZY',
    'LAZY는 지연 로딩을 요청하는 힌트다.',
  ],
  'j8-extra-1-1': [
    '@OneToMany(cascade=CascadeType._____) List<Child> children#N;',
    '부모 삭제 연산만 전파한다.',
    'REMOVE',
    '부모를 삭제하면 자식에도 remove가 전파된다.',
  ],
  'j9-1': [
    'query.selectFrom(m).join(m.team,t)._____().limit(#N).fetch();',
    'QueryDSL에서 팀을 한 번에 초기화하는 페치 조인 메서드는?',
    'fetchJoin',
    '조인 직후 페치 조인임을 명시한다.',
  ],
  'j9-extra-0-1': [
    'query.setFirstResult(_____).setMaxResults(#M);',
    '#N번째 페이지의 시작 위치는? 첫 페이지는 1이다.',
    '#OFFSET',
    '이미 건너뛴 페이지 수에 페이지 크기를 곱한다.',
  ],
  'j9-extra-1-1': [
    'query.offset(#N)._____(#M).fetch();',
    'QueryDSL에서 반환 건수의 상한을 지정한다.',
    'limit',
    'offset은 건너뛸 수, limit은 최대 결과 수다.',
  ],
  'j10-1': [
    'List<Member> findByName_____(String name);\n// 검색어 "#KEY"가 이름 어디에 있어도 일치',
    'Contain으로 시작하는 메서드 키워드의 -ing 형태를 쓰시오.',
    'Containing',
    '포함 검색은 앞과 뒤에 다른 문자가 있어도 일치한다.',
  ],
  'j10-extra-0-1': [
    '// Member#N의 @Id는 Long id\ninterface Repo extends JpaRepository<Member#N, _____> {}',
    'ID 타입을 지정한다.',
    'Long',
    '엔티티의 식별자 타입과 같은 타입을 사용한다.',
  ],
  'j10-extra-1-1': [
    '@Query("select m from Member m where m.name = :p#N")\nList<Member> search(@Param("_____") String v);',
    '이름 기반 파라미터를 연결한다.',
    'p#N',
    '쿼리의 콜론은 매개변수 이름에 포함하지 않는다.',
  ],
  'j11-1': [
    '@OneToMany(cascade=CascadeType._____) List<OrderItem> items#N;',
    '모든 영속성 연산을 전파할 상수는?',
    'ALL',
    '저장과 삭제를 포함한 전체 전이 연산이 적용된다.',
  ],
  'j11-extra-1-1': [
    '// OrderItem의 주인 필드는 order#N\n@OneToMany(mappedBy="_____") List<OrderItem> items;',
    '연결할 주인 필드명을 쓰시오.',
    'order#N',
    '주문상품의 참조 필드가 FK를 관리한다.',
  ],
};

export function renderReview(q: Question, seed: number): Question {
  const id = q.id + '~r1:' + seed;
  const base = { ...q, id, dynamic: true };
  const n = 11 + (seed % 76),
    m = 2 + (Math.floor(seed / 79) % 8);

  if (q.type === 1) {
    const bindings: Record<string, string> = {
      N: String(n),
      M: String(m),
      MIN: String(n * 60),
      DOUBLE: String(n * 2),
      OFFSET: String((n - 1) * m),
      KEY: 'item' + n,
    };
    const [code, prompt, solution, why, lang = 'java'] = gaps[q.id].map((t) =>
      t!.replace(/#(OFFSET|DOUBLE|MIN|KEY|N|M)/g, (_, key) => bindings[key]),
    );
    return { ...base, code, prompt, solution, why, lang };
  }
  if (q.type === 2) {
    // The task is to correct a new student's O/X marks, not to repeat the old mask.
    const choices = ['ㄱ', 'ㄴ', 'ㄷ'];
    const order = vary(
      { ...base, options: ['0', '1', '2'] },
      seed,
    ).options!.map(Number);
    const mask = 1 + (seed % 7);
    const actual = order.map((i) => q.solution.includes(choices[i]));
    const marked = actual.map((yes, i) => yes !== !!(mask & (1 << i)));
    const context: Record<string, string> = {
      'j8-extra-0-2': '별도 fetch 설정이 없다고 가정한다. ',
      's10-extra-0-2': '교재의 구글 로그인 성공 직후를 기준으로 한다. ',
      's10-extra-1-2': '교재의 JWT 로그아웃 흐름을 기준으로 한다. ',
      's11-extra-1-2': '과제의 제목 검색 요구사항을 기준으로 한다. ',
      'j11-extra-1-2': '교재의 주문 저장 테스트를 기준으로 한다. ',
    };
    const statements = order.map(
      (j, i) => q.statements![j] + '  [' + (marked[i] ? 'O' : 'X') + ']',
    );

    const label = (v: number) =>
      choices.filter((_, i) => v & (1 << i)).join(', ');

    const solution = label(mask);
    const others = vary(
      {
        ...base,
        options: [1, 2, 3, 4, 5, 6, 7].filter((i) => i !== mask).map(label),
      },
      seed,
    ).options!;
    return vary(
      {
        ...base,
        prompt:
          (context[q.id] ?? '') +
          '각 진술 뒤에 학생이 O(참) 또는 X(거짓)를 표시했다. 학생이 잘못 판단한 항목을 모두 고르시오.',
        statements,
        solution,
        options: [solution, ...others.slice(0, 4)],
        why:
          '올바른 판정은 ' +
          actual.map((v, i) => choices[i] + ' ' + (v ? 'O' : 'X')).join(', ') +
          '이다. ' +
          q.why,
      },
      seed,
    );
  }
  if (q.type === 4) {
    const [task, answer] = essayCase(q.id, n, m, !!(seed & 128));
    return {
      ...base,
      prompt: q.prompt,
      clues: ['추가 조건 · ' + task],
      solution: q.solution + '\n추가 조건 · ' + answer,
    };
  }

  const [next, term] = contrasts[q.id];
  const first =
    q.type === 3 && !q.solution.startsWith('/')
      ? q.solution.split('/')[0]
      : q.solution;

  const pair = (a: string, b: string) =>
    seed % 2 ? a + ' → ' + b : b + ' → ' + a;

  const prompts = seed % 2 ? [q.prompt, next] : [next, q.prompt];
  const solution = pair(first, term);
  const answers = seed % 2 ? [first, term] : [term, first];
  const why =
    prompts
      .map((prompt, i) => i + 1 + '. ' + prompt + ' ' + answers[i])
      .join(' ') +
    ' ' +
    q.why;

  if (q.type === 3) {
    const labels = vary(
      { ...base, options: ['A', 'B', 'C', 'D', 'E', 'F'] },
      seed,
    ).options!;
    const order = seed & 2 ? [0, 1] : [1, 0];
    return {
      ...base,
      prompt:
        '각 질문에 해당하는 용어의 기호를 순서대로 붙여 쓰시오. 예를 들어 첫 답이 A, 두 번째가 B라면 AB로 쓴다.',
      code:
        prompts.map((x, i) => i + 1 + '. ' + x).join('\n') +
        '\n\n' +
        order.map((i) => labels[i] + '. ' + answers[i]).join('\n'),
      lang: 'txt',
      solution: labels[0] + labels[1],
      why: labels[0] + ' → ' + labels[1] + ' · ' + why,
    };
  }

  const wrong = vary(
    { ...base, options: q.options!.filter((v) => v !== first && v !== term) },
    seed,
  ).options!;
  return vary(
    {
      ...base,
      prompt: '두 상황에 맞는 답을 순서대로 연결한 것은?',
      lang: 'txt',
      code: '① ' + prompts[0] + '\n② ' + prompts[1],
      solution,
      why,
      options: [
        solution,
        pair(term, first),
        pair(wrong[0], term),
        pair(first, wrong[1]),
        pair(wrong[2], wrong[0]),
      ],
    },
    seed,
  );
}

export function supportsReview(q: Question) {
  return (
    !q.dynamic &&
    !q.concept &&
    !q.series &&
    (q.type === 1
      ? Object.hasOwn(gaps, q.id)
      : q.type === 0 || q.type === 3
        ? Object.hasOwn(contrasts, q.id)
        : true)
  );
}
