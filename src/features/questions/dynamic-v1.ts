import { trace } from './predictions.ts';
// Version 1 is a replay format. Keep its random draws, formulas and choices stable.
// New incompatible templates must use a different ID version.
import type { Question } from './guide';
import { vary } from './revision.ts';

type Fact = [label: string, value: number];
// Reverse exercises: hide an operation and give an observable constraint that
// distinguishes the alternatives. The second slot in each chapter tests output.
type Gap = [
  prompt: string,
  code: string,
  answer: string,
  reason: string,
  lang?: string,
];

function random(seed: number) {
  return (min: number, max: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + Math.floor((seed / 4294967296) * (max - min + 1));
  };
}

function scenario(
  context: string,
  code: string,
  first: Fact,
  second: Fact,
  final: Fact,
  why: string,
  lang = 'java',
) {
  return { context, code, first, second, final, why, lang };
}

function model(key: string, roll: ReturnType<typeof random>) {
  const n = roll(4, 14),
    m = roll(2, 9),
    k = roll(1, n - 1),
    a = roll(15, 88),
    b = roll(2, 10);
  const on = roll(0, 1) === 1,
    alt = roll(0, 1) === 1;
  const values = Array.from({ length: m + 2 }, () => roll(1, n + 4));
  const op = on ? '>=' : '<';

  const matches = (x: number) => (on ? x >= k : x < k);

  const hits = values.filter(matches).length;
  const list = values.join(', ');
  const app = alt ? 'shop' : 'blog';

  switch (key) {
    case 's1-2': {
      const web = 8000 + a,
        admin = 9000 + b;
      const ports = values.map((x) => (x < k ? web : admin));
      const target = on ? web : admin;
      return scenario(
        '두 서비스가 같은 호스트에서 실행 중이다. URI 하나가 요청 한 건이다.',
        ports
          .map((port, i) => `GET http://school.test:${port}/${app}/${i + a}`)
          .join('\n'),
        ['전체 요청 수', values.length],
        ['서로 다른 자원 경로 수', values.length],
        [
          target + ' 포트에 전달되는 요청 수',
          ports.filter((v) => v === target).length,
        ],
        '호스트 뒤의 포트를 비교한다. 그 뒤의 경로와 식별자는 연결할 포트를 바꾸지 않는다.',
        'http',
      );
    }
    case 's1-3': {
      const names = values.map((x) => 'M' + (x % k));
      const selected = names.filter((_, i) => (on ? i >= k : i < k));
      return scenario(
        '아래 회원 목록에서 id는 기본 키이고 name은 중복될 수 있다.',
        `-- (id, name): ${names.map((name, i) => '(' + (i + a) + ", '" + name + "')").join(', ')}\nSELECT COUNT(DISTINCT name) FROM member WHERE id ${op} ${a + k};`,
        ['전체 행 수', names.length],
        ['조건을 통과한 행 수', selected.length],
        ['조회한 이름의 가짓수', new Set(selected).size],
        '기본 키에 조건을 적용한 뒤, 남은 행의 이름 중 같은 값은 한 번만 센다.',
        'sql',
      );
    }
    case 's1-0': {
      const port = roll(8000, 8999),
        db = roll(3300, 3399);
      const ports = values.map((x) => (x <= k ? port : x % 2 ? db : port + 1));
      const dest = on ? port : port + 1;
      return scenario(
        '같은 호스트에서 두 웹 서버와 DB가 실행 중이다. 목록 순서대로 각 항목에 한 번씩 요청을 보낸다. 네트워크 오류는 없다.',
        `# application.properties (${app})\nserver.port=${dest}\n# 다른 웹 서버: ${on ? port + 1 : port}, DB: ${db}\n# 요청 포트 순서: ${ports.join(', ')}`,
        ['전체 요청 수', ports.length],
        ['DB 포트로 보낸 요청 수', ports.filter((x) => x === db).length],
        [
          '해당 앱의 웹 서버로 전달되는 요청 수',
          ports.filter((x) => x === dest).length,
        ],
        '같은 호스트에서도 서비스는 포트로 구분한다. server.port와 일치하는 요청만 센다.',
        'properties',
      );
    }
    case 's1-1': {
      const test = on ? 'testCompileClasspath' : 'compileClasspath';
      return scenario(
        '기본 Java 플러그인만 사용한다. 각 묶음의 직접 의존성은 서로 다르며 전이 의존성은 없다.',
        `plugins { id 'java' }\ndependencies {\n    implementation fileTree('core') // ${n}개 JAR\n    ${alt ? 'compileOnly' : 'runtimeOnly'} fileTree('extra') // ${m}개 JAR\n    testImplementation fileTree('tests') // ${a}개 JAR\n}\n// 대상: ${test}`,
        ['대상에서 core JAR 수', n],
        ['대상에서 tests JAR 수', on ? a : 0],
        ['대상 구성에 포함된 위 세 묶음의 JAR 수', n + (on ? a : alt ? m : 0)],
        'testCompileClasspath는 implementation과 testImplementation을 포함한다. 주 코드의 compileOnly는 주 코드 컴파일에만 쓰이고 runtimeOnly는 컴파일에서 제외된다.',
        'groovy',
      );
    }
    case 's2-0': {
      const cost = on ? a : b;
      return scenario(
        '별도 설정 없이 두 빈 중 하나를 생성자로 주입한다. 다른 후보나 @Qualifier는 없다.',
        `interface Fee { int price(); }\n${on ? '@Primary ' : ''}@Component class LocalFee implements Fee {\n    public int price(){ return ${a}; }\n}\n${on ? '' : '@Primary '}@Component class RemoteFee implements Fee {\n    public int price(){ return ${b}; }\n}\n@Service class Bill {\n    final Fee fee;\n    Bill(Fee fee){ this.fee = fee; }\n    int total(){ return fee.price() * ${n} ${alt ? '+ ' + m : '- ' + k}; }\n}`,
        ['Fee 구현 빈 수', 2],
        ['주입된 빈의 단가', cost],
        ['total() 반환값', cost * n + (alt ? m : -k)],
        '동일 타입의 두 후보 중 @Primary 빈이 선택된다. 그 빈의 단가에 수량을 곱하고 마지막 조정을 반영한다.',
      );
    }
    case 's2-1': {
      const base = on ? a : b;
      return scenario(
        '사용자 구성을 먼저 읽고 자동 구성을 적용한다. 등록된 Limit 빈 하나를 사용한다.',
        `// 사용자 설정: ${on ? '활성' : '비활성'}\n@Bean Limit custom(){ return new Limit(${a}); }\n// 자동 구성\n@Bean @ConditionalOnMissingBean(Limit.class)\nLimit fallback(){ return new Limit(${b}); }\n// 서비스\nint total = limit.value() * ${m} ${alt ? '+ ' + n : ''};`,
        ['생성된 fallback 빈 수', on ? 0 : 1],
        ['limit.value() 반환값', base],
        ['total 값', base * m + (alt ? n : 0)],
        '사용자 빈이 있으면 같은 타입의 기본 빈은 등록되지 않는다. 실제 빈의 값을 식에 대입한다.',
      );
    }
    case 's3-0': {
      const price = a * 100,
        cut = on ? n >= m : n > m,
        sum = n * price;
      return scenario(
        '컨트롤러가 요청 수량을 그대로 서비스에 전달한다. 할인은 주문당 한 번만 적용한다.',
        `// GET /orders?qty=${n}\n// Controller\nreturn service.total(qty);\n// Service\nint total(int qty) {\n    int sum = qty * ${price};\n    return qty ${on ? '>=' : '>'} ${m} ? sum - ${b * 100} : sum;\n}`,
        ['할인 전 금액', sum],
        ['반영된 할인액', cut ? b * 100 : 0],
        ['컨트롤러가 반환하는 금액', sum - (cut ? b * 100 : 0)],
        '수량을 조건과 비교한다. 참이면 서비스에서 할인액을 한 번 차감하고 거짓이면 원래 금액을 반환한다.',
      );
    }
    case 's3-1':
      return scenario(
        '아래 목록은 저장된 모든 회원의 포인트다. 컨트롤러는 서비스가 반환한 목록을 그대로 응답한다.',
        `// point: [${list}]\n// Repository\nList<Member> findByPoint${on ? 'GreaterThanEqual' : 'LessThan'}(int p);\n// Service\nreturn repository.findByPoint${on ? 'GreaterThanEqual' : 'LessThan'}(${k})\n    .stream().limit(${b}).toList();`,
        ['전체 회원 수', values.length],
        ['리포지토리 조회 건수', hits],
        ['응답에 담긴 회원 수', Math.min(hits, b)],
        `리포지토리가 point ${op} ${k} 조건을 적용한 뒤 서비스가 최대 ${b}건까지 남긴다.`,
      );
    case 's4-0': {
      const per = b + (on ? m : 0);
      return scenario(
        '테스트는 순차 실행되고 모두 성공한다. 각 테스트 본문은 count를 같은 양만큼 늘린다.',
        `static int count = 0;\n@${on ? 'BeforeEach' : 'BeforeAll'} ${on ? '' : 'static '}void init(){ count += ${m}; }\n// @Test 메서드 ${n}개: 각각 count += ${b}; 실행\n@AfterEach void finish(){ count += ${k}; }`,
        ['init 호출 수', on ? n : 1],
        ['finish 호출 수', n],
        ['모든 테스트 종료 후 count', n * (per + k) + (on ? 0 : m)],
        'BeforeAll은 클래스에서 한 번, BeforeEach와 AfterEach는 테스트마다 한 번 실행된다. 본문의 증가량도 더한다.',
      );
    }
    case 's4-1': {
      const i = roll(0, values.length - 1);
      return scenario(
        'MockMvc가 검사하는 JSON 배열은 주어진 순서의 객체들로 구성된다. 각 객체에는 score가 있다.',
        `// score 순서: [${list}]\nmockMvc.perform(get("/${app}/scores"))\n    .andExpect(status().isOk())\n    .andExpect(jsonPath("$[${i}].score").value(expected));`,
        ['배열 길이', values.length],
        ['가리키는 원소의 순번(1부터)', i + 1],
        ['테스트가 통과할 expected 값', values[i]],
        'JSONPath의 대괄호 안은 0부터 시작하는 인덱스다. 해당 위치의 score와 기대값을 비교한다.',
      );
    }
    case 's5-0': {
      const created = alt ? hits : values.length - hits;
      return scenario(
        '글 목록을 조회하거나 글을 등록한다. 등록은 매번 새 행을 만들고 조회는 데이터를 변경하지 않는다. 요청은 모두 성공한다.',
        `// 기존 글 ${a}개\nfor (int v : new int[]{${list}}) {\n    if (v ${op} ${k}) ${alt ? 'postArticle(v)' : 'getArticles()'};\n    else ${alt ? 'getArticles()' : 'postArticle(v)'};\n}`,
        ['전체 요청 수', values.length],
        ['201 응답 수', created],
        ['마지막 글 목록의 크기', a + created],
        'POST /api/articles의 201 응답마다 글이 하나 늘어난다. GET은 목록을 읽기만 한다.',
      );
    }
    case 's5-1': {
      const id = on ? k : k + 1;
      return scenario(
        '아래 두 글은 모두 존재한다. PUT은 해당 글의 제목과 내용을 교체하고 id는 유지한다. 각 요청은 별도 트랜잭션에서 성공한다.',
        `PUT /api/articles/${k}\n{"title":"${app}", "content":"${a}"}\nPUT /api/articles/${k + 1}\n{"title":"new", "content":"${b}"}\nPUT /api/articles/${id}\n{"title":"edited", "content":"${n + 100}"}\nGET /api/articles/${k}`,
        ['수정 요청 수', 3],
        ['마지막 수정 대상 id', id],
        ['GET 응답의 content에 적힌 숫자', on ? n + 100 : a],
        '같은 id의 마지막 PUT이 이전 내용을 덮는다. 다른 id의 요청은 조회 대상에 영향을 주지 않는다.',
        'http',
      );
    }
    case 's6-0':
      return scenario(
        'scores는 아래 숫자 목록이고 tags에는 중복 없는 문자열이 들어 있다. 최종 HTML을 기준으로 센다.',
        `<!-- scores = [${list}], tags 크기 = ${b} -->\n<div th:each="s : \${scores}" th:if="\${s ${on ? 'ge' : 'lt'} ${k}}">\n    <span th:each="tag : \${tags}" th:text="\${tag}"></span>\n</div>`,
        ['외부 반복 횟수', values.length],
        ['남은 div 수', hits],
        ['생성된 span 수', hits * b],
        'th:each로 꺼낸 원소마다 th:if를 적용한다. 조건을 통과한 수에 안쪽 목록 크기를 곱한다.',
        'html',
      );
    case 's6-1': {
      const raw = alt ? m : n;
      return scenario(
        '각 목록에 같은 신뢰된 HTML 문자열이 들어 있다. 렌더링 후 실제 DOM에 생성된 요소만 센다.',
        `<!-- 항목 하나 = "<em>${app}${a}</em>". left 크기 ${n}, right 크기 ${m} -->\n<p th:each="x : \${left}" th:${alt ? 'text' : 'utext'}="\${x}"></p>\n<p th:each="x : \${right}" th:${alt ? 'utext' : 'text'}="\${x}"></p>`,
        ['전체 p 수', n + m],
        ['이스케이프되는 항목 수', n + m - raw],
        ['실제 em 요소 수', raw],
        'th:text는 태그 문자를 이스케이프한다. th:utext로 출력된 태그만 실제 요소가 된다.',
        'html',
      );
    }
    case 's7-0': {
      const limit = on ? a : alt ? n : b;
      return scenario(
        '기본 Spring Boot 설정 순서를 사용하며 아래 이외의 속성 공급원은 없다.',
        `// 파일: ${alt ? app + '.size=' + n : '설정 없음'}\n// 실행 인자: ${on ? '--' + app + '.size=' + a : '없음'}\n@Value("\${${app}.size:${b}}") int size;\nint capacity(){ return size * ${m}; }`,
        ['명시적으로 지정한 속성 값의 개수', Number(on) + Number(alt)],
        ['주입된 size', limit],
        ['capacity() 반환값', limit * m],
        '명령행에 키가 있으면 그 값을 쓰고, 없으면 파일을 확인한다. 둘 다 없을 때만 콜론 뒤 기본값을 쓴다.',
      );
    }
    case 's7-1': {
      const limit = on ? a : b;
      return scenario(
        '설정 프로퍼티 등록이 끝났으며 두 접두어에 모두 값이 있다.',
        `// shop.price=${a}, shop.qty=${n}\n// blog.price=${b}, blog.qty=${m}\n@ConfigurationProperties("${on ? 'shop' : 'blog'}")\nrecord Plan(int price, int qty){\n    int bill(){ return price * qty ${alt ? '+ ' + k : ''}; }\n}`,
        ['바인딩된 price', limit],
        ['바인딩된 qty', on ? n : m],
        ['bill() 결과', limit * (on ? n : m) + (alt ? k : 0)],
        '지정된 접두어 아래의 두 키를 같은 객체에 바인딩한다. 두 값을 곱한 후 코드에 명시된 조정만 반영한다.',
      );
    }
    case 's8-0': {
      return scenario(
        '로그인 시도는 모두 독립적이다. 아래 예제에서 사용자 조회와 암호 일치가 모두 성공한 경우에만 Authentication을 반환한다.',
        `// 시도별 사용자 번호: [${list}]\n// 모든 사용자가 존재하며 ${on ? '번호가 ' + k + ' 이상' : '번호가 ' + k + ' 미만'}이면 암호가 일치한다.\nfor (int id : ids) {\n    try {\n        manager.authenticate(tokenFor(id));\n        success++;\n    } catch (AuthenticationException e) { failure++; }\n}`,
        ['전체 인증 시도 수', values.length],
        ['인증 실패 수', values.length - hits],
        ['인증 성공 수', hits],
        '암호가 일치한 경우만 성공 경로로 진행된다. 같은 사용자의 반복 시도도 각각 센다.',
      );
    }
    case 's8-1': {
      const member = alt ? 'ADMIN' : 'USER',
        required = on ? 'ADMIN' : 'USER';
      return scenario(
        '모든 GET 요청은 인증되었고 각 사용자는 역할 하나만 가진다. 다른 제약은 없다.',
        `auth.requestMatchers("/${app}/**").hasRole("${required}")\n    .anyRequest().${alt ? 'permitAll' : 'denyAll'}();\n// GET /${app}/list : ROLE_${member} ${n}건, ROLE_${alt ? 'USER' : 'ADMIN'} ${m}건\n// GET /home : ${b}건`,
        ['첫 규칙으로 허용된 요청 수', member === required ? n : m],
        ['나머지 경로의 허용 수', alt ? b : 0],
        ['총 허용 요청 수', (member === required ? n : m) + (alt ? b : 0)],
        '첫 일치 규칙에서 역할을 검사한다. 해당 경로에서 거부된 요청은 anyRequest로 넘어가지 않는다.',
      );
    }
    case 's9-0': {
      const exp = a + k,
        times = values.map((x) => x + a),
        valid = times.filter((x) => x < exp).length;
      return scenario(
        '서명 검증은 통과했다. 허용 시간 오차는 0이고 만료 시각부터는 토큰을 사용할 수 없다.',
        `long issuedAt = ${a}L;\nlong exp = issuedAt + ${k};\nlong[] requests = {${times.join(', ')}};\n// 시각 단위는 모두 초. 각 요청에서 같은 토큰을 검증한다.`,
        ['만료 시각', exp],
        ['만료로 거부된 요청 수', times.length - valid],
        ['유효한 요청 수', valid],
        '발급 시각에 유효 기간을 더한다. 요청 시각이 exp보다 작은 원소만 유효하며 같은 시각은 제외한다.',
      );
    }
    case 's9-1': {
      const active = values.filter((x) => x < k).length;
      const valid = values.filter((x) => x < k && x % 2 === Number(on)).length;
      return scenario(
        '서명은 모두 정상이다. 각 토큰은 한 번만 사용하고, 유효 기간과 저장 여부를 모두 검사한다.',
        `// 토큰별 발급 후 경과 시간(분): [${list}]\n// DB에는 경과 시간이 ${on ? '홀수' : '짝수'}인 토큰만 남았다.\nif (age < ${k} && repository.existsByToken(token)) {\n    issueAccessToken();\n}`,
        ['미만료 토큰 수', active],
        ['미만료 중 DB에 없는 토큰 수', active - valid],
        ['발급된 액세스 토큰 수', valid],
        '만료 기준 미만인 항목을 고른 후 저장소에 남은 항목만 재발급한다. 두 조건은 AND로 연결된다.',
      );
    }
    case 's10-0': {
      const codes = values.map((x) => (x % k) + a);
      return scenario(
        '서로 다른 인가 코드는 각각 최초 교환만 성공한다. 모든 코드가 유효하며 아래 순서대로 요청한다.',
        `for (int code : new int[]{${codes.join(', ')}}) {\n    if (provider.exchange(code)) {\n        fetchUserInfo();\n    }\n}`,
        ['토큰 교환 요청 수', codes.length],
        ['재사용으로 거절된 요청 수', codes.length - new Set(codes).size],
        ['사용자 정보 요청 수', new Set(codes).size],
        '인가 코드는 한 번만 교환된다. 중복 코드를 빼고 서로 다른 코드의 개수를 센다.',
      );
    }
    case 's10-1': {
      const retry = values.filter(
        (x) => matches(x) && x % 2 === Number(alt),
      ).length;
      return scenario(
        '클라이언트는 최초 401일 때만 토큰을 갱신하고 갱신 성공 시 한 번 재시도한다. send와 refresh는 각각 HTTP 요청 한 건이다.',
        `for (const id of [${list}]) {\n  const res = await send(id); // id ${op} ${k}이면 401, 나머지 200\n  if (res.status === 401 && await refresh(id)) {\n    await send(id);\n  }\n}\n// refresh는 id가 ${alt ? '홀수' : '짝수'}일 때만 성공`,
        ['갱신 요청 수', hits],
        ['재시도 수', retry],
        ['총 HTTP 요청 수', values.length + hits + retry],
        '모든 최초 요청에 401 건수만큼 갱신 요청을 더하고, 그중 갱신에 성공한 건수만큼 재시도를 더한다.',
        'javascript',
      );
    }
    case 's11-0':
      return scenario(
        '각 반복에서 상세 조회 서비스가 독립 트랜잭션으로 같은 관리 대상 글의 조회수를 1 올린다. 나머지는 조회만 한다.',
        `// 초기 조회수 ${a}\nfor (int v : new int[]{${list}}) {\n    if (v ${op} ${k}) service.findAndCount(id);\n    else service.findById(id);\n}`,
        ['전체 조회 수', values.length],
        ['변경이 반영된 트랜잭션 수', hits],
        ['최종 조회수', a + hits],
        '관리 엔티티를 변경한 상세 요청이 커밋될 때 변경 감지로 반영된다. 단순 조회는 증가시키지 않는다.',
      );
    case 's11-1':
      return scenario(
        '로그인한 사용자의 이름은 실제 글 작성자와 비교한다. 요청에 실린 author 값은 검증에 사용하지 않는다.',
        `// principal.getName() = "user${a}"\n// DB 작성자가 user${a}인 글 ${n}개, user${b}인 글 ${m}개\n// 요청 author = "user${alt ? a : b}"\nfor (Article article : articles) {\n    if (${on ? '' : '!'}principal.getName().equals(article.getAuthor())) {\n        count++;\n    }\n}`,
        ['전체 글 수', n + m],
        ['본인 글 수', n],
        ['0부터 시작한 count의 최종 값', on ? n : m],
        '작성자 비교에는 인증 주체의 이름을 쓴다. equals 앞에 !가 붙으면 본인 글이 아닌 항목을 센다.',
      );
    case 's12-0': {
      const result = values.filter(
        (x) => (!on || x >= k) && (!alt || x <= b),
      ).length;
      return scenario(
        '각 행의 price 값은 주어진 순서와 같다. 다른 조건은 없다.',
        `<!-- price = [${list}], low=${on ? k : 'null'}, high=${alt ? b : 'null'} -->\nSELECT * FROM product\n<where>\n  <if test="low != null">AND price &gt;= #{low}</if>\n  <if test="high != null">AND price &lt;= #{high}</if>\n</where>`,
        ['생성된 가격 비교 조건 수', Number(on) + Number(alt)],
        ['WHERE 키워드 수', Number(on || alt)],
        ['조회되는 행 수', result],
        'where는 내용이 없으면 절 전체를 생략하며 첫 AND를 제거한다. 활성화된 모든 조건을 만족하는 행을 센다.',
        'xml',
      );
    }
    case 's12-1': {
      const less = values.filter((x) => x < b).length;
      return scenario(
        '다음 MyBatis SQL 조각에서 첫 번째로 일치한 분기만 사용한다.',
        `<!-- qty = [${list}], low=${on ? k : 'null'}, max=${alt ? b : 'null'} -->\nSELECT * FROM item WHERE\n<choose>\n  <when test="low != null">qty &gt;= #{low}</when>\n  <when test="max != null">qty &lt; #{max}</when>\n  <otherwise>1=1</otherwise>\n</choose>`,
        ['null이 아닌 인자 수', Number(on) + Number(alt)],
        ['출력 SQL의 바인딩 변수 수', Number(on || alt)],
        ['조회되는 행 수', on ? hits : alt ? less : values.length],
        'low가 있으면 첫 when에서 끝난다. 없으면 max를 검사하고 둘 다 없을 때는 모든 행을 반환한다.',
        'xml',
      );
    }
    case 'j1-0': {
      const ids = values.map((x) => a + (x % k));
      const unique = new Set(ids).size;
      return scenario(
        '모든 회원이 존재한다. 빈 영속성 컨텍스트에서 시작하고 2차 캐시와 연관 조회는 없다.',
        `for (long id : new long[]{${ids.join(', ')}}) {\n    em.find(Member.class, id);\n    ${on ? 'em.clear();' : '// 같은 컨텍스트 유지'}\n}`,
        ['find 호출 수', ids.length],
        ['서로 다른 회원 키 수', unique],
        ['회원 SELECT 실행 횟수', on ? ids.length : unique],
        '1차 캐시가 유지되면 같은 키는 다시 조회하지 않는다. clear를 매번 호출하면 다음 조회는 다시 DB에 접근한다.',
      );
    }
    case 'j1-1':
      return scenario(
        'Hibernate가 Member와 Team을 각각 한 테이블에 매핑한다. 모든 키는 직접 부여했고 변경 감지 외 추가 SQL은 없다. 각 회원은 한 팀에 속한다.',
        `// 기존 팀 ${a}개, 기존 회원 ${n}명. 모두 관리 상태\n@ManyToOne @JoinColumn(name="TEAM_ID") Team team;\nfor (int i=0; i<${k}; i++) {\n    members.get(i).setTeam(${on ? 'differentTeam' : 'members.get(i).getTeam()'});\n}\nem.flush(); // differentTeam은 모든 대상의 기존 팀과 다름`,
        ['연관관계를 설정한 회원 수', k],
        ['변경된 팀 엔티티 수', 0],
        ['TEAM_ID가 실제로 변경된 회원 행 수', on ? k : 0],
        '매핑된 참조가 다른 팀으로 바뀐 회원만 외래 키 값이 바뀐다. 기존 팀을 다시 대입하면 값이 같다.',
      );
    case 'j2-0': {
      const times = on ? n * m : n;
      return scenario(
        '팩토리는 앱 시작 시 하나만 만든다. 처리한 매니저는 즉시 닫는다. 각 작업은 정상 종료된다.',
        `EntityManagerFactory emf = Persistence.createEntityManagerFactory("${app}");\nfor (int i=0; i<${n}; i++) {\n    ${on ? 'for (int j=0; j<' + m + '; j++) {' : '// 일괄 처리'}\n        EntityManager em = emf.createEntityManager();\n        process(em);\n        em.close();\n    ${on ? '}' : ''}\n}\nemf.close();`,
        ['생성한 팩토리 수', 1],
        ['process 호출 수', times],
        ['EntityManager.close() 호출 수', times],
        '팩토리는 루프 밖에서 공유한다. createEntityManager가 실행될 때마다 새 매니저를 얻어 한 번씩 닫는다.',
      );
    }
    case 'j2-1':
      return scenario(
        '매 반복은 독립 트랜잭션이다. 모든 회원 키는 새 값이고 기존 행은 삭제하지 않는다.',
        `// 시작 시 ${a}행\nfor (int v : new int[]{${list}}) {\n    tx.begin();\n    em.persist(newMember());\n    em.flush();\n    if (v ${op} ${k}) tx.commit();\n    else tx.rollback();\n    em.clear();\n}`,
        ['flush 호출 수', values.length],
        ['커밋된 등록 수', hits],
        ['마지막 트랜잭션 종료 후 DB의 회원 행 수', a + hits],
        '플러시만으로 결과가 확정되지 않는다. 커밋한 트랜잭션의 등록만 초기 행 수에 더한다.',
      );
    case 'j3-0': {
      const total = on ? n : k;
      return scenario(
        '기존 회원을 모두 관리하고 있다. 각 수정은 서로 다른 회원의 값을 한 번씩 변경한다. 변경 감지와 커밋은 정상이다.',
        `// 활성 트랜잭션\nfor (int i=0; i<${k}; i++) members.get(i).setPoint(${a});\nem.flush();\n${on ? '// 관리 상태 유지' : 'em.clear();'}\nfor (int i=${k}; i<${n}; i++) members.get(i).setPoint(${b});\ntx.commit();`,
        ['첫 플러시로 반영한 회원 수', k],
        ['첫 플러시 뒤 코드에서 수정한 객체 수', n - k],
        ['커밋 후 DB 값이 변경된 회원 수', total],
        'flush 자체는 객체를 분리하지 않는다. clear 이후에는 분리된 객체를 바꿔도 변경 감지가 일어나지 않는다.',
      );
    }
    case 'j3-1':
      return scenario(
        '직접 부여하는 고유한 키를 쓴다. persist 시점에는 INSERT가 실행되지 않으며 자동 플러시를 일으키는 조회도 없다.',
        `tx.begin();\nfor (int i=0; i<${a}; i++) em.persist(newMember());\n${on ? 'em.flush();' : '// 아직 flush하지 않음'}\nem.clear();\nfor (int i=0; i<${n}; i++) em.persist(newMember());\ntx.commit();`,
        ['clear 직후 관리 객체 수', 0],
        ['첫 묶음에서 DB로 전송된 INSERT 수', on ? a : 0],
        ['커밋 후 추가된 행 수', (on ? a : 0) + n],
        'clear는 미전송 변경을 버리지만 이미 플러시한 SQL을 롤백하지 않는다. 이후 등록한 두 번째 묶음은 커밋 시 반영된다.',
      );
    case 'j4-0': {
      const ids = values.map((x) => (x % k) + a);
      const pairs = ids.map((x, i) => [on ? i % 2 : 0, x].join(':'));
      return scenario(
        '빈 테이블에 각 행을 별도 트랜잭션으로 삽입한다. 기본 키는 매번 다르고 유일성 제약 위반만 실패한다.',
        `@Table(uniqueConstraints=@UniqueConstraint(columnNames={"SHOP","CODE"}))\n// (SHOP, CODE) 순서\n// ${pairs.map((pair) => '(' + pair.replace(':', ', ') + ')').join(' ')}`,
        ['전체 시도 수', ids.length],
        ['서로 다른 CODE 수', new Set(ids).size],
        ['등록에 성공하는 행 수', new Set(pairs).size],
        'CODE 한 열만으로 비교하지 않고 SHOP과 CODE의 쌍이 처음 등장할 때만 등록된다.',
      );
    }
    case 'j4-1': {
      const sizes = values.map((x) => (x === values[0] ? null : x));
      const pass = sizes.filter((x) => (x === null ? on : x <= k)).length;
      return scenario(
        '생성한 VARCHAR 길이를 초과하면 DB가 거절한다. 각 저장은 독립적이고 ASCII 문자열과 null만 사용한다.',
        `@Column(length=${k}, nullable=${on})\nString label;\n// 입력별 길이(null은 값 자체가 null):\n// [${sizes.map((x) => x ?? 'null').join(', ')}]`,
        ['null 입력 수', sizes.filter((x) => x === null).length],
        ['길이 초과 입력 수', sizes.filter((x) => x !== null && x > k).length],
        ['등록 성공 건수', pass],
        '길이가 제한과 같으면 저장된다. null은 길이 비교와 별개로 nullable 설정을 따른다.',
      );
    }
    case 'j5-0':
      return scenario(
        '회원 전원이 기존 팀에 속하며 next는 다른 팀이다. 연관관계 편의 메서드는 없고 주인은 Member.team이다.',
        `// 회원별 점수 [${list}]\nfor (Member member : members) {\n    if (member.getPoint() ${op} ${k}) member.setTeam(next);\n    else next.getMembers().add(member);\n}\nem.flush();`,
        ['주인 필드 변경 수', hits],
        ['역방향 목록에만 추가한 회원 수', values.length - hits],
        ['DB에 기존 팀 키가 남아 있는 회원 수', values.length - hits],
        '회원의 team 참조를 교체해야 외래 키가 바뀐다. 역방향 목록에만 추가한 회원의 외래 키는 유지된다.',
      );
    case 'j5-1':
      return scenario(
        '팀에 속한 회원을 모두 읽었다. orphanRemoval은 꺼져 있고 FK는 null을 허용한다. 양방향 자동 동기화는 없다.',
        `@OneToMany(mappedBy="team") List<Member> members;\n// 현재 ${n}명\nfor (int i=0; i<${k}; i++) {\n    Member member = members.remove(0);\n    ${on ? 'member.setTeam(null);' : '// 목록만 수정'}\n}\nem.flush(); em.clear();`,
        ['메모리 목록에서 뺀 회원 수', k],
        ['주인 쪽 참조를 해제한 수', on ? k : 0],
        ['DB에서 팀을 다시 조회했을 때 소속 회원 수', on ? n - k : n],
        'mappedBy 목록은 외래 키를 관리하지 않는다. 주인 참조까지 해제해야 다시 조회한 목록에서 빠진다.',
      );
    case 'j6-0': {
      const lockers = values.map((x) => a + (x % k)),
        unique = new Set(lockers).size;
      return scenario(
        '사물함은 모두 존재한다. 빈 회원 테이블에 한 회원씩 독립적으로 저장하고 중복된 FK는 거절한다.',
        `@OneToOne @JoinColumn(name="LOCKER_ID", unique=true)\nLocker locker;\n// 회원별 희망 LOCKER_ID: [${lockers.join(', ')}]`,
        ['저장 시도 수', lockers.length],
        ['배정된 사물함 수', unique],
        ['중복 배정으로 실패한 회원 수', lockers.length - unique],
        '일대일 제약으로 한 사물함 키를 처음 요청한 회원만 성공한다. 전체 요청 수에서 서로 다른 사물함 수를 뺀다.',
      );
    }
    case 'j6-1':
      return scenario(
        '모든 회원의 상품 집합이 비어 있다. 회원이 주인이고 상품은 서로 다르며 이미 저장되어 있다.',
        `@ManyToMany Set<Product> products;\n// 회원 ${n}명, 상품 ${m}개\nfor (int i=0; i<${n}; i++) {\n    if (i ${op} ${k}) {\n        members.get(i).getProducts().addAll(items);\n        members.get(i).getProducts().add(items.get(0));\n    }\n}\nem.flush();`,
        ['조건에 맞는 회원 수', on ? n - k : k],
        ['선택한 회원 한 명의 최종 상품 수', m],
        ['연결 테이블의 새 행 수', (on ? n - k : k) * m],
        '인덱스는 0부터 시작한다. 같은 상품을 Set에 다시 더해도 중복되지 않으며 조합 하나가 연결 행 하나다.',
      );

    case 'j7-0': {
      const books = n + (on ? k : 0);
      return scenario(
        'Item은 추상 클래스이고 자식은 Book과 Album뿐이다. 추가로 저장할 목록도 함께 반영한다.',
        `@Entity @Inheritance(strategy=InheritanceType.JOINED)\nabstract class Item { @Id Long id; }\n// 신규 Book ${n}권, Album ${m}장\n// 추가 ${on ? 'Book' : 'Album'} ${k}건, 서로 다른 키`,
        ['BOOK 테이블의 새 행 수', books],
        ['ITEM 테이블의 새 행 수', n + m + k],
        ['세 테이블의 신규 행 수 합계', 2 * (n + m + k)],
        'JOINED에서는 각 구체 객체가 부모와 해당 자식 테이블에 한 행씩 저장된다.',
      );
    }
    case 'j7-1':
      return scenario(
        '두 하위 타입의 전용 필드는 자기 타입에서만 값을 가진다. 삭제는 정상 완료된다.',
        `@Entity @Inheritance(strategy=InheritanceType.SINGLE_TABLE)\nabstract class Item { @Id Long id; }\n@Entity class Book extends Item { String author; }\n@Entity class Album extends Item { String artist; }\n// 초기 Book ${n}권, Album ${a}장. ${on ? 'Book' : 'Album'} ${k}건 삭제`,
        ['남은 Book 수', n - (on ? k : 0)],
        ['남아 있는 전체 행 수', n + a - k],
        ['author가 NULL인 행 수', a - (on ? 0 : k)],
        '모든 타입을 같은 테이블에 저장한다. author는 Book 전용이므로 Album 행에만 NULL이다.',
      );
    case 'j8-0': {
      const ids = values.map((x) => (x % k) + a);
      const used = ids.slice(0, b);
      return scenario(
        '회원 목록은 한 번에 읽었다. 팀은 미초기화 프록시로 시작한다. 같은 세션을 사용하며 배치 로딩과 2차 캐시는 없다.',
        `@ManyToOne(fetch=FetchType.LAZY) Team team;\n// 순서대로 각 회원의 팀 키: [${ids.join(', ')}]\nmembers.stream().limit(${b}).forEach(member -> {\n    member.getTeam().getName();\n    ${on ? 'member.getTeam().getName();' : '// 한 번만 읽음'}\n});`,
        ['getName 호출 수', used.length * (on ? 2 : 1)],
        ['초기화한 서로 다른 팀 수', new Set(used).size],
        ['회원 조회를 포함한 총 SELECT 수', 1 + new Set(used).size],
        '접근한 회원들의 팀 키 중 첫 접근마다 한 번만 로딩한다. 같은 팀을 재사용하는 호출은 추가 SELECT를 일으키지 않는다.',
      );
    }
    case 'j8-1':
      return scenario(
        '이 예제의 실행 계획을 그대로 따른다. 팀은 모두 다르며 1차 캐시가 비어 있고 배치 조회는 없다.',
        `@ManyToOne(fetch=FetchType.EAGER) Team team;\n// 회원 ${a}명 조회. ${on ? '팀까지 JOIN 한 번으로 로딩' : '회원 SELECT 후 팀마다 별도 SELECT'}\nfor (int i=0; i<${k}; i++) members.get(i).getTeam().getName();`,
        ['반복문 전에 로딩된 팀 수', a],
        ['반복문에서 추가된 SELECT 수', 0],
        ['총 SELECT 횟수', on ? 1 : 1 + a],
        'EAGER는 연관 대상을 미리 준비하지만 SQL 한 번을 보장하지 않는다. 제시한 실행 계획의 팀 조회 수만 더한다.',
      );
    case 'j9-0': {
      const selected = values.filter(matches);
      return scenario(
        '각 숫자는 회원 한 명의 point다. NULL은 없다.',
        `-- point = [${list}], p = ${k}\nSELECT COUNT(${alt ? 'DISTINCT ' : ''}m.point) FROM Member m\nWHERE m.point ${op} :p`,
        ['필터링 전 회원 수', values.length],
        ['WHERE 통과 행 수', hits],
        ['JPQL 집계 결과', alt ? new Set(selected).size : hits],
        'WHERE부터 적용한다. COUNT 안에 DISTINCT가 있으면 통과한 값 중 중복을 제거한 뒤 센다.',
        'jpql',
      );
    }
    case 'j9-1': {
      const group = values.filter(matches);
      return scenario(
        '배열의 항목 하나가 한 팀의 인원 수다. 인원 수가 같아도 서로 다른 팀이다.',
        `-- 팀별 인원 = [${list}], p = ${k}\nSELECT m.team.id, COUNT(m) FROM Member m\nGROUP BY m.team.id\nHAVING COUNT(m) ${op} :p`,
        ['HAVING 적용 전 그룹 수', values.length],
        ['탈락한 팀 수', values.length - hits],
        ['최종 결과 목록의 행 수', group.length],
        '팀 키로 묶은 다음 HAVING으로 그룹 인원 수를 비교한다. 결과의 행 수는 통과한 팀 수다.',
        'jpql',
      );
    }
    case 'j10-0': {
      const count = values.filter((x) => matches(x) && x <= a - 10).length;
      return scenario(
        '각 점수는 한 회원의 값이다. 저장소 메서드에 전달한 값이 파라미터에 바인딩된다.',
        `// point: [${list}], p=${k}\n@Query("select m from Member m where m.point ${op} :p and m.point <= ${a - 10}")\nList<Member> search(@Param("p") int point);`,
        ['전체 회원 수', values.length],
        ['첫 조건을 통과하는 수', hits],
        ['검색 결과의 크기', count],
        '이름이 같은 파라미터에 인자를 대입하고 AND 양쪽을 모두 만족하는 회원만 남긴다.',
      );
    }
    case 'j10-1': {
      const count = values.filter((x) => matches(x) && x !== b).length;
      return scenario(
        '메서드에 별도의 @Query는 없다. Member.byPoint라는 이름으로 등록된 JPQL을 실행한다.',
        `// point: [${list}]\n@NamedQuery(name="Member.byPoint",\n    query="select m from Member m where m.point ${op} ?1 and m.point <> ?2")\n@Entity class Member { /* 생략 */ }\n// repository.byPoint(${k}, ${b})`,
        ['첫 조건만 통과한 회원 수', hits],
        ['그중 두 번째 조건으로 제외된 회원 수', hits - count],
        ['최종 회원 수', count],
        '위치 파라미터는 1부터 시작한다. ?1과 먼저 비교한 뒤 ?2와 같은 값은 제외한다.',
      );
    }
    case 'j11-0': {
      const total = values.reduce((sum, x) => sum + x, 0);
      return scenario(
        '신규 주문마다 신규 배송 하나와 여러 신규 주문상품이 있다. 회원과 상품은 기존 데이터다. 주문을 persist한다.',
        `@OneToMany(mappedBy="order", cascade=CascadeType.ALL)\nList<OrderItem> items;\n@OneToOne(cascade=CascadeType.${on ? 'PERSIST' : 'ALL'}) Delivery delivery;\n// 주문별 주문상품 수: [${list}]`,
        ['저장되는 배송 수', values.length],
        ['저장되는 주문상품 수', total],
        ['신규 행 수 합계', total + values.length * 2],
        'ALL과 PERSIST 모두 등록을 전파한다. 주문과 배송은 각각 주문 수만큼, 주문상품은 주어진 수의 합만큼 추가된다.',
      );
    }
    case 'j11-1':
      return scenario(
        '주문 목록을 SELECT 한 번으로 조회한다. 배송은 모두 다르며 프록시 지연 로딩이 적용된다. 배치 조회와 2차 캐시는 없다.',
        `@OneToOne(fetch=FetchType.LAZY) Delivery delivery;\n// 각 주문 금액 [${list}]\nfor (Order order : orders) {\n    if (order.getAmount() ${op} ${k}) order.getDelivery().getAddress();\n}`,
        ['조회된 주문 수', values.length],
        ['초기화된 배송 수', hits],
        ['총 SELECT 횟수', hits + 1],
        '조건을 통과한 주문에서만 배송의 일반 속성에 접근한다. 주문 목록 조회 한 번에 개별 배송 조회 수를 더한다.',
      );
    default:
      throw Error('지원하지 않는 생성 규칙입니다.');
  }
}

export function renderV1(q: Question, seed: number): Question {
  const roll = random(seed);

  if (q.series) {
    return prediction(q, seed, roll);
  }

  const key = q.chapter + '-' + q.concept!.slice(-1);
  const gap = q.type === 1 ? infer(key, roll) : undefined;

  if (gap) {
    const [prompt, code, solution, why, lang = 'java'] = gap;
    return { ...q, id: q.id + '~' + seed, prompt, code, solution, why, lang };
  }

  const { context, code, first, second, final, why, lang } = model(key, roll);
  const [label, value] = final;
  const facts = [first, second, final];

  const explain = ([key, num]: Fact) => key + ' = ' + num;

  const steps = [explain(first) + ' · ' + explain(second), why, explain(final)];
  const last = label.charCodeAt(label.length - 1);
  const finalConsonant =
    last >= 44032 && last <= 55203 && (last - 44032) % 28 !== 0;
  const question = label + (finalConsonant ? '은' : '는') + ' 얼마인가?';
  const base = {
    ...q,
    id: q.id + '~' + seed,
    code,
    lang,
    why: steps.join(' '),
    solution: String(value),
  };

  if (q.type === 4) {
    return {
      ...base,
      prompt:
        context +
        ' ' +
        label +
        (finalConsonant ? '을' : '를') +
        ' 구하고 입력부터 결과까지의 과정을 설명하시오.',
      solution: steps.join('\n'),
      why: '',
    };
  }
  if (q.type === 3) {
    return { ...base, prompt: context + ' ' + question + ' 숫자만 쓰시오.' };
  }
  if (q.type === 1) {
    const line = label + ' = _____';
    const note =
      lang === 'xml' || lang === 'html'
        ? '<!-- ' + line + ' -->'
        : (lang === 'properties'
            ? '# '
            : lang === 'jpql' || key === 's1-3'
              ? '-- '
              : '// ') + line;
    return {
      ...base,
      code: code + '\n' + note,
      prompt: context + ' 실행 결과의 빈칸에 들어갈 숫자를 쓰시오.',
    };
  }
  if (q.type === 2) {
    const mask = roll(1, 7);

    const letters = (bits: number) =>
      ['ㄱ', 'ㄴ', 'ㄷ'].filter((_, i) => bits & (1 << i)).join(', ');

    const solution = letters(mask);
    const verdict = facts
      .map((_, i) => 'ㄱㄴㄷ'[i] + (mask & (1 << i) ? ' O' : ' X'))
      .join(' · ');
    const statements = facts.map(([key, num], i) =>
      explain([
        key,
        mask & (1 << i) ? num : num === 0 || roll(0, 1) ? num + 1 : num - 1,
      ]),
    );
    const rest = Array.from({ length: 7 }, (_, i) => letters(i + 1)).filter(
      (v) => v !== solution,
    );
    const options = [solution];

    while (options.length < 5) {
      options.push(...rest.splice(roll(0, rest.length - 1), 1));
    }

    return vary(
      {
        ...base,
        why: verdict + ' — ' + base.why,
        prompt: context + ' 다음 중 옳은 것을 모두 고르시오.',
        statements,
        options,
        solution,
      },
      seed,
    );
  }

  const near = new Set([value]);

  for (const num of [
    first[1],
    second[1],
    value + 1,
    value - 1,
    value + roll(2, 4),
    value + 5,
    value + 6,
  ]) {
    if (num >= 0 && near.size < 5) {
      near.add(num);
    }
  }

  return vary(
    {
      ...base,
      prompt: context + ' ' + question,
      options: Array.from(near, String),
    },
    seed,
  );
}

function infer(key: string, roll: ReturnType<typeof random>): Gap | undefined {
  const a = roll(13, 85),
    n = roll(4, 12),
    k = roll(1, n - 1),
    m = roll(2, 8);
  const on = !!roll(0, 1),
    op = on ? '>=' : '<';
  const app = roll(0, 1) ? 'shop' : 'blog';
  const low = a - k,
    high = a + n;

  switch (key) {
    case 's1-2':
      return [
        `주석의 값이 출력되도록 호스트와 포트 중 올바른 URI 접근자 이름을 쓰시오.`,
        `URI uri = URI.create("https://${app}.test:${8000 + a}/members/${n}");\nSystem.out.println(uri._____()); // ${on ? 8000 + a : app + '.test'}`,
        on ? 'getPort' : 'getHost',
        'getHost는 호스트 이름을, getPort는 명시된 포트 번호를 반환한다.',
      ];
    case 's1-1':
      return [
        `${app} 모듈의 새 라이브러리는 ${on ? '주 코드와 테스트에서 모두' : '테스트에서만'} 컴파일과 실행에 필요하다. implementation과 testImplementation 중 알맞은 구성을 쓰시오.`,
        `plugins { id 'java' }\ndependencies {\n    _____ files('libs/${app}-${n}.${m}.jar')\n}`,
        on ? 'implementation' : 'testImplementation',
        'implementation은 주 코드에서 쓰며 테스트에도 전달된다. 테스트 전용은 testImplementation이다.',
        'groovy',
      ];
    case 's2-0':
      return [
        `두 Fee 빈은 각각 하나다. 청구액이 ${(on ? a : m) * n}일 때 @Qualifier에 들어갈 빈 이름을 쓰시오.`,
        `@Bean Fee ${app}Fee() { return () -> ${a}; }\n@Bean Fee basicFee() { return () -> ${m}; }\n// 생성자\nBill(@Qualifier("_____") Fee fee) {\n    total = fee.price() * ${n};\n}`,
        on ? app + 'Fee' : 'basicFee',
        `청구액을 수량 ${n}으로 나누면 단가가 ${on ? a : m}이다. 해당 값을 반환하는 빈의 기본 이름은 @Bean 메서드 이름이다.`,
      ];
    case 's3-1':
      return [
        '저장소의 반환 결과를 보고 메서드 이름의 빈칸을 채우시오. LessThan과 GreaterThanEqual 중 선택한다.',
        `// point: [${low}, ${a}, ${high}]\nList<Member> findByPoint_____(int p);\n// p = ${a}, 결과 point: [${on ? a + ', ' + high : low}]`,
        on ? 'GreaterThanEqual' : 'LessThan',
        `기준값 ${a}과 같은 회원은 GreaterThanEqual에는 포함되고 LessThan에는 포함되지 않는다.`,
      ];
    case 's4-0':
      return [
        `각 테스트가 한 번씩 성공했고 최종 count가 ${(on ? n : 1) * m + n * k}이다. BeforeEach 또는 BeforeAll 중 어노테이션 이름을 쓰시오.`,
        `@TestInstance(TestInstance.Lifecycle.PER_CLASS)\nclass ExampleTest {\n    int count;\n    @_____ void init(){ count += ${m}; }\n    // 테스트 메서드 ${n}개가 각각 count += ${k}; 실행\n}`,
        on ? 'BeforeEach' : 'BeforeAll',
        `본문 증가량 ${n * k}을 제외하면 init으로 ${(on ? n : 1) * m} 늘었다. 한 번에 ${m}씩 증가하므로 호출 횟수는 ${on ? n : 1}회다.`,
      ];
    case 's5-1':
      return [
        `교재의 글 API에서 ${on ? '기존 글의 제목과 내용을 교체했다' : '서버가 새 글에 식별자를 부여했다'}. 빈칸에 요청 메서드를 대문자로 쓰시오.`,
        `_____ /api/articles${on ? '/' + a : ''} HTTP/1.1\nContent-Type: application/json\n\n{"title":"${app}${m}", "content":"v${k}"}\n\nHTTP/1.1 ${on ? '200 OK' : '201 Created'}`,
        on ? 'PUT' : 'POST',
        '컬렉션에 POST하면 서버가 식별자를 정해 새 자원을 만든다. 교재는 식별자가 있는 글을 PUT으로 교체한다.',
        'http',
      ];
    case 's6-1':
      return [
        `렌더링한 DOM에서 실제 em 요소가 ${on ? n : 0}개다. 빈칸에 text 또는 utext를 쓰시오.`,
        `<!-- names에는 "<em>${app}${a}</em>" 형식의 문자열 ${n}개가 있다. -->\n<p th:each="name : \${names}" th:_____="\${name}"></p>`,
        on ? 'utext' : 'text',
        'text는 태그를 이스케이프하고 utext는 신뢰된 마크업을 실제 요소로 렌더링한다.',
        'html',
      ];
    case 's7-1':
      return [
        `바인딩 결과 total()은 ${(on ? a : m) * n}이다. 설정 접두어를 쓰시오.`,
        `// shop.cost=${a}, blog.cost=${m}\n@ConfigurationProperties("_____")\nrecord Price(int cost){\n    int total(){ return cost * ${n}; }\n}`,
        on ? 'shop' : 'blog',
        `가격은 ${on ? a : m}이므로 이 값을 가진 cost 키의 접두어를 지정한다.`,
      ];
    case 's8-1':
      return [
        `사용자는 역할을 하나씩만 갖는다. 총 ${on ? a : m}건이 허용됐다. 빈칸에 ADMIN 또는 USER 중 하나를 쓰시오.`,
        `auth.requestMatchers("/${app}/**").hasRole("_____")\n    .anyRequest().denyAll();\n// GET /${app}/list: ROLE_ADMIN ${a}건, ROLE_USER ${m}건\n// GET /other: ROLE_ADMIN ${k}건`,
        on ? 'ADMIN' : 'USER',
        '다른 경로는 전부 거부된다. 허용 건수와 같은 역할을 찾아 ROLE_ 접두어를 뺀다.',
      ];
    case 's9-0':
      return [
        '만료 시각부터는 유효하지 않다. 메서드가 의미하는 조건에 맞춰 < 또는 >= 중 하나를 쓰시오.',
        `boolean ${on ? 'expired' : 'valid'}(long now) {\n    long exp = ${a}L + ${k};\n    return now _____ exp;\n}\n// now = ${a + k}일 때 결과: ${on}`,
        on ? '>=' : '<',
        `exp는 ${a + k}이며 이 시각과 같으면 만료다. 만료 여부는 >=, 유효 여부는 <로 검사한다.`,
      ];
    case 's10-1':
      return [
        `로그인 후 브라우저의 access_token 값이 ${on ? '"' + app + a + '"로 갱신됐다' : '사라졌다'}. 빈칸에 들어갈 Storage 메서드는?`,
        `const token = "${app}${a}";\n// 기존 값 "old${n}"\nlocalStorage._____("access_token"${on ? ', token' : ''});`,
        on ? 'setItem' : 'removeItem',
        'setItem은 키와 값을 받아 저장한다. removeItem은 키에 해당하는 항목을 삭제한다.',
        'javascript',
      ];
    case 's11-0': {
      const limit = n === k * 2 ? n + 1 : n;
      return [
        `기존 조회수는 ${a}, 처리 후 조회수는 ${a + (on ? limit - k : k)}이다. findAndCount만 1씩 증가시킨다. 빈칸에 >= 또는 <를 쓰시오.`,
        `for (int i=0; i<${limit}; i++) {\n    if (i _____ ${k}) service.findAndCount(id);\n    else service.findById(id);\n}`,
        op,
        `0부터 ${limit - 1}까지 ${k} 미만은 ${k}회, 나머지는 ${limit - k}회다. 증가량과 같은 분기를 고른다.`,
      ];
    }
    case 's12-1':
      return [
        'id와 name을 모두 넘긴 경우 생성되는 SQL을 보고, 첫 when의 test에 들어갈 비교 연산자를 == 또는 != 중에서 고르시오.',
        `<!-- id=${a}, name="${app}${k}" -->\n<choose>\n  <when test="id _____ null">id = #{id}</when>\n  <otherwise>name = #{name}</otherwise>\n</choose>\n<!-- SQL: ${on ? 'id' : 'name'} = ? -->`,
        on ? '!=' : '==',
        'id에 값이 있으므로 != null이면 첫 분기가 실행된다. == null이면 otherwise로 이동한다.',
        'xml',
      ];
    case 'j1-0':
      return [
        `빈 컨텍스트에서 같은 키를 반복 조회했다. 회원 SELECT가 ${on ? n : 1}회였다. clear와 flush 중 메서드 이름을 쓰시오. 2차 캐시와 추가 조회는 없다.`,
        `tx.begin();\nfor(int i=0; i<${n}; i++) {\n    em.find(Member.class, ${a}L);\n    em._____();\n}\ntx.commit();`,
        on ? 'clear' : 'flush',
        'clear는 1차 캐시를 비운다. flush만 실행하면 관리 객체를 계속 재사용한다.',
      ];
    case 'j2-1':
      return [
        `독립적으로 처리한 트랜잭션 이후 DB에 ${on ? a + n : a}행이 남았다. commit과 rollback 중 알맞은 메서드는?`,
        `// 초기 ${a}행. 새 회원의 키는 모두 다르다.\ntx.begin();\nfor (int i=0; i<${n}; i++) em.persist(newMember());\nem.flush();\ntx._____();`,
        on ? 'commit' : 'rollback',
        'flush로 전송한 SQL도 rollback하면 취소된다. commit해야 행이 추가된 상태가 확정된다.',
      ];
    case 'j3-1':
      return [
        `두 회원을 조회한 뒤 b의 관리 여부를 검사했다. 빈칸에는 detach(a) 또는 clear()를 쓰시오.`,
        `Member a = em.find(Member.class, ${a}L);\nMember b = em.find(Member.class, ${high}L);\nem._____;\nSystem.out.println(em.contains(b)); // ${on}`,
        on ? 'detach(a)' : 'clear()',
        'detach(a)는 a만 분리한다. clear()는 b까지 포함해 모두 분리한다.',
      ];
    case 'j4-1':
      return [
        `생성된 DDL에서 길이 제한 이외에는 이 설정만 적용된다. NULL 입력 ${n}건이 모두 ${on ? '성공' : '실패'}했다. 자바 논리값으로 쓰시오.`,
        `@Column(name="${app.toUpperCase()}_NAME", length=${a}, nullable=_____)\nString name;`,
        String(on),
        'nullable=false로 DDL을 만들면 NOT NULL 제약이 생긴다. true면 NULL을 허용한다.',
      ];
    case 'j5-1':
      return [
        `팀의 역방향 목록을 매핑한다. 회원 ${n}명이 TEAM_ID=${a}인 팀에 속한다. mappedBy에 들어갈 값을 쓰시오.`,
        `// Member: TEAM_ID=${a}인 회원 ${n}명\n@ManyToOne @JoinColumn(name="TEAM_ID")\nTeam ${app}Team${k};\n// Team\n@OneToMany(mappedBy="_____")\nList<Member> members;`,
        app + 'Team' + k,
        'mappedBy에는 물리적인 외래 키 열 이름 대신 주인 쪽 자바 속성명을 지정한다.',
      ];
    case 'j6-1':
      return [
        `회원 ${n}명에게 상품 ${m}개씩을 연결한다. 같은 상품은 ${on ? '여러 회원에게 동시에 연결될 수 있다' : '한 회원에게만 연결할 수 있다'}. ManyToMany와 OneToMany 중 다중성에 맞는 이름을 쓰시오.`,
        `// Member ${n}명, 회원당 ${m}개 상품\n@_____\nSet<Product> ${app}Items;`,
        on ? 'ManyToMany' : 'OneToMany',
        '회원 한 명이 여러 상품을 가진다. 반대편에서도 여러 회원을 가질 수 있으면 다대다 관계다.',
      ];
    case 'j7-0':
      return [
        `Book ${n}권과 Album ${m}장을 새로 저장했더니 모든 테이블에 총 ${(n + m) * (on ? 2 : 1)}행이 추가됐다. JOINED와 SINGLE_TABLE 중 전략을 쓰시오.`,
        `// persist: Book ${n}권, Album ${m}장\n@Entity @Inheritance(strategy=InheritanceType._____)\nabstract class Item { @Id Long id; }\n@Entity class Book extends Item {}\n@Entity class Album extends Item {}`,
        on ? 'JOINED' : 'SINGLE_TABLE',
        `객체는 ${n + m}개다. JOINED는 객체당 두 행, SINGLE_TABLE은 한 행을 저장한다.`,
      ];
    case 'j8-0':
      return [
        `서로 다른 팀을 가진 회원 ${a}명을 읽었다. 프록시가 정상 작동하며 팀 정보를 ${on ? '처음 접근한 ' + n + '개만 그때 로딩한다' : '회원 반환 전에 전부 준비한다'}. 전략을 쓰시오.`,
        `@ManyToOne(fetch=FetchType._____) Team team;\n// 회원 ${a}명 중 아래 ${n}명만 팀 이름을 읽는다.\nmembers.stream().limit(${n}).forEach(m -> m.getTeam().getName());`,
        on ? 'LAZY' : 'EAGER',
        'LAZY는 실제 접근까지 로딩을 미룰 수 있다. EAGER는 회원을 반환할 때 팀도 준비한다.',
      ];
    case 'j9-1':
      return [
        `팀별 인원이 ${low}, ${a}, ${high}명이다. 그룹 결과가 ${on ? 2 : 1}행일 때 빈칸에 >= 또는 <를 쓰시오.`,
        `SELECT m.team.id, COUNT(m) FROM Member m\nGROUP BY m.team.id\nHAVING COUNT(m) _____ ${a}`,
        op,
        'HAVING은 팀별 인원 수를 비교한다. 기준과 같은 팀은 >= 쪽에 포함된다.',
        'jpql',
      ];
    case 'j10-0':
      return [
        `검색 결과의 point가 [${on ? a + ', ' + high : low}]이다. 빈칸에 >= 또는 <를 쓰시오.`,
        `// 저장된 point: [${low}, ${a}, ${high}]\n@Query("select m from Member m where m.point _____ :p order by m.point")\nList<Member> search(@Param("p") int p);\n// search(${a})`,
        op,
        '이름이 같은 파라미터가 비교 기준이다. 경계값을 포함하는지 확인한다.',
      ];
    case 'j11-0':
      return [
        `주문 ${n}건을 저장한 뒤 모두 삭제했다. 주문마다 신규 상품 항목 ${m}개를 함께 저장했고 삭제 후 ${on ? 0 : n * m}개가 남았다. ALL과 PERSIST 중 알맞은 상수는?`,
        `// 주문 ${n}개, 주문상품 ${n * m}개\n// 외래 키 제약과 DB 연쇄 삭제는 없고 orphanRemoval은 false다.\n@OneToMany(mappedBy="order", cascade=CascadeType._____)\nList<OrderItem> items;`,
        on ? 'ALL' : 'PERSIST',
        '두 설정 모두 저장을 전파한다. 삭제까지 전파하는 설정은 ALL이다.',
      ];
  }
}

function prediction(
  q: Question,
  seed: number,
  roll: ReturnType<typeof random>,
): Question {
  const n = roll(3, 24),
    m = roll(1, n - 1),
    v = roll(0, 2),
    extra = roll(25, 98);
  const name = ['entry', 'target', 'item'][v] + extra;
  const [prompt, original, value, why, lang = 'java'] = trace(q.chapter, {
    n,
    m,
    name,
    v,
  });
  let code = original,
    solution = String(value),
    text = prompt,
    reason = why;

  // Make the scenario visible in the snippet even when the textbook puts
  // parameters only in the prompt.
  if (q.id === 's1-v2-trace') {
    return {
      ...q,
      id: q.id + '~' + seed,
      prompt: '요청이 도착하는 TCP 포트 번호를 쓰시오.',
      code: `URI uri = URI.create("http://${name}.test:${8000 + n * 10 + m}/members/${extra}");\nSystem.out.println(uri.getPort()); // _____`,
      solution: String(8000 + n * 10 + m),
      why: '호스트 뒤의 콜론 다음에 명시된 포트를 쓴다. 마지막 숫자는 회원 식별자다.',
      lang: 'java',
    };
  }
  switch (q.chapter) {
    case 's6':
      text = '렌더링 후 실제로 만들어지는 li 요소의 개수를 쓰시오.';
      code = `<!-- articles 크기: ${n} -->\n<ul>\n  <li th:each="a, row : \${articles}" th:if="\${row.index ${v ? 'ge' : 'lt'} ${m}}" th:text="\${a.title}"></li>\n</ul>\n<!-- li 개수 = _____ -->`;
      solution = String(v ? n - m : m);
      reason = `인덱스는 0부터 ${n - 1}까지다. ${m} 미만은 ${m}개, 그 이상은 ${n - m}개다.`;
      break;
    case 's8': {
      const path = `/articles/${n}`;
      code = `auth.requestMatchers("${path}", "/signup").permitAll()\n    .anyRequest().authenticated();\n// GET ${[path, '/articles/' + m, '/signup'][v]} 허용 = _____`;
      break;
    }
    case 's10':
      text =
        '처음 401인 경우만 재발급 후 한 번 재시도한다. 갱신과 재시도는 모두 성공한다. HTTP 요청 총수를 쓰시오.';
      code = `for (let i=0; i<${n}; i++) {\n  const res = await send(i); // i ${v ? '<' : '>='} ${m}이면 401, 나머지는 200\n  if (res.status === 401) { await refresh(); await send(i); }\n}\n// 요청 수 = _____`;
      solution = String(n + 2 * (v ? m : n - m));
      reason = `기본 요청 ${n}번에 401 응답 ${v ? m : n - m}건마다 갱신과 재시도 두 번이 추가된다.`;
      break;
    case 's12': {
      const pair = v === 1;
      text = '아래 foreach로 생성되는 바인딩 자리표시자 ?의 개수를 쓰시오.';
      code = `<!-- ids = [${Array.from({ length: m }, (_, i) => i + extra).join(', ')}] -->\n<foreach collection="ids" item="id" separator=" OR ">\n  (id = #{id}${pair ? ' AND owner = #{owner}' : ''})\n</foreach>\n<!-- ? 개수 = _____ -->`;
      solution = String(m * (pair ? 2 : 1));
      reason = `반복 횟수는 ${m}회이며 한 회마다 #{} 표현식 ${pair ? 2 : 1}개를 처리한다.`;
      break;
    }
    case 'j5':
      code = `// member.team.id = ${n}, nextTeam.id = ${m}\n` + code;
      break;
    case 'j6':
      text =
        '회원이 연관관계의 주인이다. 중복은 없으며 상품은 모두 저장되어 있다. 새 연결 행 수는?';
      code = `// members 크기 ${n}, products 크기 ${extra}\nfor (Member member : members) {\n    member.getProducts().addAll(products.subList(0, ${m}));\n}\nem.flush(); // 연결 행 _____개`;
      reason = `subList의 끝 인덱스는 제외한다. ${n}명에게 ${m}개씩 연결한다.`;
      break;
    case 'j7':
      code = `// 신규 Book ${n}권 저장\n` + code;
      break;
    case 'j8':
      code = `// items.size() = ${n}, ${m}개 제거 후 양쪽 관계 해제\n` + code;
      break;
    case 'j11':
      text =
        '각 주문의 회원과 상품은 기존 데이터다. 주문상품과 배송은 새 엔티티이며 모두 저장 전이된다. 전체 신규 행 수는?';
      code = `// 주문 ${n}건, 건당 주문상품 ${m}개, 배송 ${v === 1 ? 0 : 1}개\norderRepository.saveAll(orders);\norderRepository.flush(); // 신규 행 _____개`;
      solution = String(n * (m + (v === 1 ? 1 : 2)));
      reason = `주문 자체 1행에 주문상품 ${m}행과 배송 ${v === 1 ? 0 : 1}행을 더하고 주문 수를 곱한다.`;
  }

  return {
    ...q,
    id: q.id + '~' + seed,
    prompt: text,
    code,
    solution,
    why: reason,
    lang,
  };
}
