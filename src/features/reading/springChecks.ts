import type { Scenario } from './checkpoints.ts';

export const springChecks: Record<string, Scenario> = {
  s1(n, v) {
    const path = '/api/articles/' + n,
      port = 8000 + n;
    const next = [path + '0', path, path][v];
    const method = v === 2 ? 'DELETE' : 'GET';
    const target = v === 1 ? port + 1 : port;
    const names = ['대상 글 번호', '서버 포트', 'HTTP 메서드'];
    return {
      question: '두 HTTP 요청에서 바뀐 항목은 무엇일까?',
      lang: 'http',
      code: `GET ${path} HTTP/1.1\nHost: blog.test:${port}\n\n${method} ${next} HTTP/1.1\nHost: blog.test:${target}`,
      options: [names[v], names[(v + 1) % 3], names[(v + 2) % 3]],
      reason: [
        `경로 마지막 값이 ${n}에서 ${n}0으로 바뀌었다. GET과 포트 ${port}는 같다.`,
        `Host의 포트가 ${port}에서 ${target}으로 바뀌었다. 글 번호 ${n}과 GET은 같다.`,
        `글 번호 ${n}과 포트 ${port}는 같다. 조회를 뜻하는 GET이 삭제를 요청하는 DELETE로 바뀌었다.`,
      ][v],
    };
  },

  s2(n, v) {
    const a = 'local' + n,
      b = 'cloud' + (n + 1);
    return {
      question: 'Store 빈이 아래 두 개뿐이다. 단일 생성자에 주입되는 빈은?',
      code: `@Bean ${v !== 2 ? '@Primary' : ''}
Store ${a}() { return new LocalStore(); }
@Bean
Store ${b}() { return new CloudStore(); }

// @Service 클래스의 생성자
BlogService(${v === 0 ? '' : '@Qualifier("' + (v === 1 ? b : 'missing' + n) + '") '}Store store) {
    this.store = store;
}`,
      options:
        v === 0
          ? [a, b, '주입 실패']
          : v === 1
            ? [b, a, '주입 실패']
            : ['주입 실패', a, b],
      reason: [
        `Store 후보가 둘이고 별도 한정자가 없다. 기본 후보로 표시된 ${a}가 주입된다.`,
        `@Qualifier가 ${b}로 후보를 제한한다. 다른 빈의 @Primary는 그 제한을 무시할 수 없다.`,
        `missing${n}에 맞는 빈이 없다. 필수 생성자 인자를 해결하지 못한다.`,
      ][v],
    };
  },

  s3(n, v) {
    const min = n + v;
    return {
      question:
        '@RestController에서 다음 목록을 JSON으로 응답한다. 응답 본문은?',
      code: `@GetMapping("/member-ids")
List<Integer> ids() {
    return List.of(${n}, ${n + 1}).stream()
        .filter(id -> id >= ${min})
        .toList();
}`,
      options: [
        JSON.stringify([n, n + 1].filter((x) => x >= min)),
        JSON.stringify(v === 0 ? [n + 1] : [n, n + 1]),
        v === 2 ? 'null' : v === 0 ? JSON.stringify([n]) : '[]',
      ],
      reason: `${min} 이상인 값이 ${2 - v}개다. 목록은 JSON 배열이 되므로 ${v === 2 ? '결과가 없어도 null이 아닌 []가 반환된다.' : '해당 값만 원래 순서로 배열에 담긴다.'}`,
    };
  },

  s4(n, v) {
    const i = n % 2,
      actual = n + i,
      wanted = actual + (v === 1 ? 1 : 0);
    return {
      question: 'MockMvc 검증을 순서대로 실행하면 처음 실패하는 지점은?',
      code: `// 실제 상태 ${v === 2 ? 201 : 200}, 본문 [{"id":${n}},{"id":${n + 1}}]
mockMvc.perform(get("/members"))
    .andExpect(status().isOk())
    .andExpect(jsonPath("$[${i}].id").value(${wanted}));`,
      options:
        v === 2
          ? ['상태 검증', '본문 검증', '모두 통과']
          : v === 1
            ? ['본문 검증', '상태 검증', '모두 통과']
            : ['모두 통과', '상태 검증', '본문 검증'],
      reason:
        v === 2
          ? 'isOk()는 200을 기대한다. 201도 성공 상태지만 이 검증에서 실패하므로 본문 검증까지 가지 않는다.'
          : `200 검증을 통과한다. 배열은 0부터 세므로 인덱스 ${i}의 id는 ${actual}이다. 기대값 ${wanted}와 ${actual === wanted ? '같다.' : '다르다.'}`,
    };
  },

  s5(n, v) {
    const delta = 1 + (n % 7);
    return {
      question: '활성 트랜잭션에서 실행했다. 정상 커밋 뒤 DB의 조회수는?',
      code: `Article a = em.find(Article.class, ${n}L);
// 현재 조회수 ${n}
${v === 1 ? 'em.detach(a);\n' : ''}a.setViews(${n + delta});
${v === 2 ? 'em.flush();\nem.detach(a);\n' : ''}a.setViews(${n + delta * 2});
tx.commit();`,
      options: [
        String([n + delta * 2, n, n + delta][v]),
        String([n, n + delta, n][v]),
        String([n + delta, n + delta * 2, n + delta * 2][v]),
      ],
      reason: [
        `관리 상태에서 두 번 수정했다. 커밋 시 변경 감지로 최종 값 ${n + delta * 2}이 반영된다.`,
        `변경 전에 detach로 분리했다. 두 변경 모두 추적되지 않아 ${n}이 유지된다.`,
        `flush로 ${n + delta}을 전송한 뒤 분리했다. 두 번째 변경은 추적되지 않고 먼저 보낸 변경은 커밋된다.`,
      ][v],
    };
  },

  s6(n, v) {
    const list = [n, n + 1, n + 2],
      limit = n + 1 + v;
    return {
      lang: 'html',
      question: 'Thymeleaf가 렌더링한 결과에서 li 요소는 몇 개일까?',
      code: `<!-- ids = [${list.join(', ')}] -->
<ul>
  <li th:each="id : \${ids}"
      th:if="\${id ge ${limit}}" th:text="\${id}"></li>
</ul>`,
      options: [String(2 - v) + '개', '3개', String((3 - v) % 3) + '개'],
      reason: `세 값을 순회하며 ${limit} 이상만 남긴다. ${v === 2 ? '모든 값이 조건을 만족하지 못한다.' : '남는 값은 ' + list.slice(v + 1).join(', ') + '이다.'} 따라서 li는 ${2 - v}개다.`,
    };
  },

  s7(n, v) {
    const routes = ['conditions', 'mappings', 'beans'];
    const goals = [
      `Report${n}AutoConfiguration의 적용 조건과 불일치 이유`,
      `/reports/${n} 경로를 처리하는 컨트롤러 메서드`,
      `reportService${n} 빈의 타입과 의존 관계`,
    ];
    return {
      lang: 'properties',
      question:
        goals[v] + '를 확인하려 한다. 접근 권한이 있을 때 요청할 경로는?',
      code: `management.endpoints.web.base-path=/ops${n}
management.endpoints.web.exposure.include=${routes.join(',')}`,
      options: [0, 1, 2].map((i) => `/ops${n}/${routes[(i + v) % 3]}`) as [
        string,
        string,
        string,
      ],
      reason: `관리 경로는 /ops${n}이다. conditions는 자동 구성 조건, mappings는 요청 매핑, beans는 등록 빈을 보여 주므로 ${routes[v]}를 선택한다.`,
    };
  },

  s8(n, v) {
    const role = ['ADMIN', 'EDITOR', 'STAFF'][n % 3];
    return {
      question:
        '로그인한 사용자가 아래 GET 요청을 보냈다. 첫 번째로 일치하는 인가 규칙의 결과는?',
      code: `// 보유 권한은 ROLE_${v === 1 ? role : 'USER'} 하나
// GET /posts/${n}/${v === 2 ? 'view' : 'edit'}
http.authorizeHttpRequests(auth -> auth
    .requestMatchers("/posts/*/edit")
        .hasRole("${role}")
    .anyRequest().authenticated());`,
      options:
        v === 0
          ? [
              '권한 부족으로 거부',
              '역할 조건으로 허용',
              '일반 인증 조건으로 허용',
            ]
          : v === 1
            ? [
                '역할 조건으로 허용',
                '권한 부족으로 거부',
                '일반 인증 조건으로 허용',
              ]
            : [
                '일반 인증 조건으로 허용',
                '역할 조건으로 허용',
                '권한 부족으로 거부',
              ],
      reason:
        v === 2
          ? `/posts/${n}/view는 edit 규칙과 다르다. 이미 로그인했으므로 마지막 authenticated()를 만족한다.`
          : `첫 규칙이 /posts/${n}/edit에 일치한다. ROLE_${role} 권한이 ${v === 1 ? '있어 허용된다.' : '없어 거부된다. 뒤 규칙을 다시 평가하지 않는다.'}`,
    };
  },

  s9(n, v) {
    const exp = n + 2,
      now = v === 1 ? exp : n;
    return {
      question:
        '서명 검증을 통과한 리프레시 토큰이다. 만료 시각과 저장 여부를 검사한 결과는?',
      code: `// 시간 단위는 초, 허용 오차 없음
long now = ${now}, exp = ${exp};
boolean stored = ${v !== 2};
if (now >= exp) return "EXPIRED";
if (!stored) return "MISSING";
return "ISSUED";`,
      options:
        v === 0
          ? ['ISSUED', 'MISSING', 'EXPIRED']
          : v === 1
            ? ['EXPIRED', 'ISSUED', 'MISSING']
            : ['MISSING', 'ISSUED', 'EXPIRED'],
      reason:
        v === 1
          ? `현재 시각 ${now}이 exp와 같아 첫 조건에서 만료된다.`
          : `${now} < ${exp}이므로 아직 유효하다. ${v === 2 ? '저장된 토큰이 없어 재발급을 거절한다.' : '저장소 확인도 통과해 새 토큰을 발급한다.'}`,
    };
  },

  s10(n, v) {
    const first = v === 0 ? 200 : 401,
      refresh = v === 1 ? 403 : 200;
    return {
      lang: 'javascript',
      question: 'send는 호출마다 HTTP 요청을 한 번만 보낸다. 전체 요청 횟수는?',
      code: `// 최초 조회 상태 ${first}, 재발급 요청 시 상태 ${refresh}
const path = "/api/articles/${n}";
const res = await send("GET", path);
if (res.status === 401) {
    const token = await send("POST", "/api/token");
    if (token.status === 200) await send("GET", path);
}`,
      options: [v + 1, ((v + 1) % 3) + 1, ((v + 2) % 3) + 1].map(
        (x) => x + '회',
      ) as [string, string, string],
      reason: [
        `${n}번 글의 최초 조회가 200이므로 재발급 없이 한 번으로 끝난다.`,
        '최초 조회 401에 이어 재발급을 요청한다. 재발급이 403이라 다시 조회하지 않아 두 번이다.',
        '최초 조회, 재발급 성공, 원래 경로 재조회 순서로 총 세 번이다.',
      ][v],
    };
  },

  s11(n, v) {
    const key = '글' + n;
    return {
      question:
        '등록된 제목이 아래 세 개뿐이다. 저장소가 반환하는 글은 몇 건일까?',
      code: `// 제목 목록 ["${key}", "새 ${key}", "${key} 안내"]
repository.findByTitle${['', 'StartingWith', 'Containing'][v]}("${key}");`,
      options: [v + 1, ((v + 1) % 3) + 1, ((v + 2) % 3) + 1].map(
        (x) => x + '건',
      ) as [string, string, string],
      reason: [
        `동등 비교이므로 제목 전체가 ‘${key}’인 한 건만 일치한다.`,
        `‘${key}’로 시작하는 첫 번째와 세 번째 제목이 일치한다.`,
        `제목 안에 ‘${key}’가 어느 위치에 있어도 된다. 세 건 모두 일치한다.`,
      ][v],
    };
  },

  s12(n, v) {
    const id = v === 1 ? 'null' : String(n + 100),
      score = v === 0 ? 'null' : String(n);
    return {
      lang: 'xml',
      question: 'MyBatis가 만든 SQL의 물음표에 순서대로 바인딩되는 값은?',
      code: `<!-- id = ${id}, score = ${score} -->
SELECT * FROM users
<where>
  <if test="id != null">id = #{id}</if>
  <if test="score != null">AND score >= #{score}</if>
</where>`,
      options:
        v === 2
          ? [id + ' → ' + score, score + ' → ' + id, '바인딩 없음']
          : [v === 0 ? id : score, '바인딩 없음', id + ' → ' + score],
      reason: [
        `id 조건만 남는다. 첫 자리에 ${id}만 바인딩한다.`,
        `score 조건만 남고 where가 앞의 AND를 제거한다. 값은 ${score} 하나다.`,
        `두 if가 모두 참이다. SQL에 등장하는 순서대로 ${id}, ${score}를 바인딩한다.`,
      ][v],
    };
  },
};
