import type { Lesson } from './model';

export const spring: Record<string, Lesson> = {
  s1: {
    points: [
      [
        'HTTP 요청',
        '메서드는 요청 동작을, 경로는 대상 자원을 나타낸다.',
        '경로가 같으면 메서드가 달라도 요청의 의미는 같다.',
      ],
      [
        '주소와 포트',
        '같은 호스트에서 포트가 다르면 다른 서비스에 연결될 수 있다.',
        '같은 IP 주소에는 하나의 서비스만 실행할 수 있다.',
      ],
      [
        '데이터 식별',
        '기본 키는 테이블의 각 행을 유일하게 식별한다.',
        '기본 키는 서로 다른 두 행에서 중복될 수 있다.',
      ],
    ],
    first: {
      choose: [
        ['GET /posts/#n에서 글 번호만 교체한다. 바뀌는 부분은?', '경로'],
        [
          '/posts/#n을 조회하다가 같은 주소로 삭제를 요청한다. 바꿀 부분은?',
          'HTTP 메서드',
        ],
        '호스트',
        '포트',
        '응답 상태 코드',
        '글 번호는 경로의 일부다. 같은 글에도 GET과 DELETE로 다른 동작을 요청할 수 있다.',
      ],
      fill: [
        [
          '글 한 건을 조회하는 요청을 완성하시오.',
          '«GET» /posts/#n HTTP/1.1\nHost: blog.test',
          'GET은 지정한 자원의 표현을 요청한다.',
          'http',
        ],
        [
          '새 글을 등록하는 요청을 완성하시오.',
          '«POST» /posts HTTP/1.1\nHost: blog.test\nContent-Type: application/json\n\n{"title":"글 #n"}',
          '목록 주소에 새 글 데이터를 보내 등록할 때 POST를 쓴다.',
          'http',
        ],
      ],
    },
    recall: [
      [
        '같은 서버에서 80과 8#port처럼 접속할 서비스를 구별하는 번호는?',
        '포트/포트 번호/port',
      ],
      [
        '192.0.2.#oct처럼 네트워크에서 목적지를 지정하는 주소는?',
        'IP/IP 주소/IP address/IPv4',
      ],
      'IP 주소로 호스트를 찾고 포트 번호로 접속할 서비스를 구분한다.',
    ],
  },
  s2: {
    points: [
      [
        '빈 등록',
        '컴포넌트 스캔은 대상 패키지의 컴포넌트를 빈으로 등록한다.',
        'new로 생성한 모든 객체는 자동으로 스프링 빈이 된다.',
      ],
      [
        '의존성 주입',
        '생성자 주입은 객체가 사용할 의존 대상을 외부에서 전달받는 방식이다.',
        '생성자 주입에서는 서비스가 구현체를 직접 생성해야 한다.',
      ],
      [
        '자동 구성',
        '자동 구성은 클래스패스와 기존 빈 등의 조건에 따라 적용된다.',
        '스프링 부트는 의존성과 관계없이 모든 자동 구성을 적용한다.',
      ],
    ],
    first: {
      choose: [
        [
          '직접 수정할 수 없는 라이브러리 객체를 설정 클래스의 메서드 반환값으로 등록하려 한다. 사용할 애너테이션은?',
          '@Bean',
        ],
        [
          '직접 작성한 일반 클래스를 스캔 대상으로 표시할 가장 기본적인 애너테이션은?',
          '@Component',
        ],
        '@Autowired',
        '@Qualifier',
        '@Primary',
        '@Bean은 반환 객체를 등록하고 @Component는 클래스 자체를 스캔 대상으로 표시한다.',
      ],
      fill: [
        [
          '스프링 빈인 서비스의 필드에 컨테이너의 의존 객체를 주입하는 스프링 전용 애너테이션은?',
          '@Service class BlogService {\n    @«Autowired» Store store;\n    int limit = #n;\n}',
          '컨테이너가 타입에 맞는 빈을 찾아 전달한다.',
        ],
        [
          '자동 구성과 컴포넌트 스캔을 함께 활성화하는 부트 대표 애너테이션은?',
          '@«SpringBootApplication»\npublic class BlogApplication { /* 요청 처리 앱 #n */ }',
          '기본 설정, 자동 구성, 컴포넌트 스캔을 하나로 묶는다.',
        ],
      ],
    },
    recall: [
      [
        '제어의 역전 중 외부에서 필요한 객체를 넣어 주는 기법의 영문 약어는?',
        'DI',
      ],
      [
        '객체 생성과 연결의 제어권을 컨테이너에 넘기는 원칙의 영문 약어는?',
        'IoC',
      ],
      'IoC는 제어권이 바뀌는 원칙이고 DI는 이를 구현하는 대표적 방법이다.',
    ],
  },
  s3: {
    points: [
      [
        '계층별 책임',
        '서비스는 비즈니스 규칙을 처리하고 저장소는 데이터 접근을 맡는다.',
        '컨트롤러가 모든 데이터 접근 코드를 직접 구현해야 한다.',
      ],
      [
        'HTTP 응답',
        '@RestController는 반환값을 응답 본문으로 보낸다.',
        '@RestController의 문자열 반환값은 항상 뷰 이름이다.',
      ],
      [
        '요청 매핑',
        '같은 경로라도 HTTP 메서드가 다르면 별도 핸들러로 매핑할 수 있다.',
        '요청 매핑은 HTTP 메서드를 구별할 수 없다.',
      ],
    ],
    first: {
      choose: [
        [
          '회원 등록 전에 중복 가입 정책을 판단하고 저장을 지시하는 계층은?',
          'Service',
        ],
        [
          '회원 번호로 DB에서 회원을 조회하는 책임을 맡는 계층은?',
          'Repository',
        ],
        'Controller',
        'View',
        'DTO',
        '서비스는 업무 판단과 작업 순서를 담당하고 저장소는 실제 조회와 저장을 추상화한다.',
      ],
      fill: [
        [
          '서비스에서 모든 회원 조회를 위임할 때 저장소의 기본 CRUD 메서드를 완성하시오.',
          '// 현재 회원 #n명\nList<Member> members = repository.«findAll»();',
          '목록 조회는 저장소에 위임한다. findAll은 모든 회원을 목록으로 돌려준다.',
        ],
        [
          '컨트롤러에서 회원 목록을 GET 요청에 연결하시오.',
          '// GET /api/groups/#n/members\n@«GetMapping»("/api/groups/{id}/members")\nList<Member> members(@PathVariable("id") Long id) {\n    return service.findMembers(id);\n}',
          'GET 요청을 받은 컨트롤러가 경로의 식별자를 꺼내 서비스에 전달한다.',
        ],
      ],
    },
    recall: [
      ['@Controller와 @ResponseBody를 결합한 애너테이션은?', 'RestController'],
      [
        '일반 @Controller의 특정 메서드 반환값을 본문으로 보내는 애너테이션은?',
        'ResponseBody',
      ],
      '@ResponseBody를 클래스 수준으로 적용한 REST 컨트롤러에서는 메서드마다 반복할 필요가 없다.',
    ],
  },
  s4: {
    points: [
      [
        '테스트 생명주기',
        '@BeforeEach는 테스트 메서드를 실행할 때마다 앞서 실행된다.',
        '@BeforeAll은 각 테스트 직전에 반복 실행된다.',
      ],
      [
        '요청 검증',
        'MockMvc는 서버를 실제 포트에 띄우지 않고 MVC 요청을 검증할 수 있다.',
        'MockMvc는 실행 중인 외부 서버에만 요청할 수 있다.',
      ],
      [
        '테스트 구조',
        'given은 준비, when은 실행, then은 결과 검증 단계다.',
        'when 단계는 기대 결과와 실제 결과를 비교하는 단계다.',
      ],
    ],
    first: {
      choose: [
        [
          '각 테스트를 독립적으로 실행하기 위해 매번 실행 직전에 데이터를 준비하려면?',
          '@BeforeEach',
        ],
        [
          '다음 테스트에 영향을 주지 않도록 매 테스트 직후 데이터를 지우려면?',
          '@AfterEach',
        ],
        '@BeforeAll',
        '@AfterAll',
        '@Test',
        'Each는 테스트마다, All은 클래스 전체를 기준으로 한다. Before와 After는 실행 전후를 구분한다.',
      ],
      fill: [
        [
          'AssertJ로 실제 결과가 기대값과 같은지 검증하시오.',
          'assertThat(service.find(#nL).getId()).«isEqualTo»(#nL);',
          'assertThat에 실제 값을, isEqualTo에 기대값을 전달한다.',
        ],
        [
          'MockMvc로 HTTP 200 상태를 검증하는 is로 시작하는 메서드는?',
          'mockMvc.perform(get("/members/#n"))\n    .andExpect(status().«isOk»());',
          'isOk는 2xx 전체가 아닌 정확히 200을 기대한다.',
        ],
      ],
    },
    recall: [
      [
        'given–when–then 중 mockMvc.perform으로 동작을 실행하는 단계는?',
        'when',
      ],
      ['given–when–then 중 andExpect로 결과를 검증하는 단계는?', 'then'],
      '요청 실행과 기대 결과 검증을 분리하면 실패한 동작과 조건을 찾기 쉽다.',
    ],
  },
  s5: {
    points: [
      [
        'REST와 요청 데이터',
        '경로 변수와 JSON 본문은 서로 다른 위치에서 바인딩된다.',
        '@RequestBody는 경로의 식별자를 추출하는 용도다.',
      ],
      [
        '자원 변경',
        '트랜잭션 안에서 관리 중인 엔티티의 변경은 변경 감지로 반영될 수 있다.',
        '관리 중인 엔티티도 save를 매번 호출해야만 수정된다.',
      ],
      [
        '응답 설계',
        'DTO로 API의 입력과 출력 필드를 엔티티와 분리할 수 있다.',
        'REST 응답은 엔티티의 모든 필드를 노출해야 한다.',
      ],
    ],
    first: {
      choose: [
        [
          '새 글을 등록해 자원 생성 성공을 명시하는 상태 코드는?',
          '201 Created',
        ],
        [
          '글 #n을 조회했는데 존재하지 않는다. 자원 부재를 알리는 상태 코드는?',
          '404 Not Found',
        ],
        '400 Bad Request',
        '204 No Content',
        '500 Internal Server Error',
        '201은 자원 생성, 404는 요청 대상을 찾지 못한 경우를 나타낸다. 204는 성공했지만 본문이 없는 응답이다.',
      ],
      fill: [
        [
          '주소의 글 번호를 id로 받으시오.',
          '// DELETE /articles/#n\n@DeleteMapping("/articles/{id}")\nvoid delete(@«PathVariable»("id") Long id) { service.delete(id); }',
          '{id}에 해당하는 값을 경로에서 추출한다.',
        ],
        [
          'JSON 본문을 요청 DTO로 변환하시오.',
          '// {"title":"글 #n"}\n@PostMapping("/articles")\nArticle save(@«RequestBody» AddRequest dto) { return service.save(dto); }',
          '메시지 변환기가 본문의 JSON을 DTO로 읽는다.',
        ],
      ],
    },
    recall: [
      [
        '영속 상태인 글의 제목만 수정해도 커밋 시 UPDATE가 발생하는 원리는?',
        '변경 감지/dirty checking/더티 체킹',
      ],
      [
        '엔티티를 노출하지 않고 응답 필드만 골라 전달하는 객체의 영문 약어는?',
        'DTO',
      ],
      '엔티티는 변경 감지 대상이 될 수 있지만 응답 DTO는 전달할 데이터만 담는다.',
    ],
  },
  s6: {
    points: [
      [
        '템플릿 표현식',
        'th:text는 HTML 특수 문자를 이스케이프한다.',
        'th:text는 입력 문자열을 언제나 HTML 태그로 실행한다.',
      ],
      [
        '반복과 조건',
        'th:each로 순회하고 th:if로 표시할 항목을 고를 수 있다.',
        'th:if가 거짓이면 요소의 본문만 사라지고 태그는 항상 남는다.',
      ],
      [
        '모델과 뷰',
        '컨트롤러는 모델에 데이터를 담아 뷰에 전달할 수 있다.',
        '뷰 이름으로 반환한 문자열에는 모델의 모든 값이 포함되어야 한다.',
      ],
    ],
    first: {
      choose: [
        [
          '사용자 입력 <b>글 #n</b>를 태그까지 글자 그대로 보여 줄 속성은?',
          'th:text',
        ],
        [
          '신뢰할 수 있는 HTML 조각을 이스케이프하지 않고 본문에 넣는 속성은?',
          'th:utext',
        ],
        'th:each',
        'th:if',
        'th:href',
        'th:text는 특수 문자를 이스케이프한다. th:utext는 마크업으로 해석되므로 검증되지 않은 입력에는 위험하다.',
      ],
      fill: [
        [
          '모델의 글 목록을 한 건씩 순회하시오.',
          '<!-- posts에 글 #n건 -->\n<li th:«each»="p : ${posts}" th:text="${p.title}"></li>',
          'each가 각 원소에 대해 li를 반복 생성한다.',
          'html',
        ],
        [
          '조건이 참일 때만 요소를 남기시오.',
          '<span th:«if»="${views >= #n}">인기</span>',
          'if가 거짓이면 요소 전체를 렌더링하지 않는다.',
          'html',
        ],
      ],
    },
    recall: [
      [
        'Spring MVC에서 addAttribute로 뷰에 데이터를 넘기는 인터페이스는?',
        'Model/모델',
      ],
      [
        '일반적인 MVC 설정에서 뷰 이름을 반환하는 클래스에 붙이는 전용 애너테이션은?',
        'Controller',
      ],
      '@Controller 메서드가 Model에 값을 추가하고 뷰 이름을 반환하면 뷰가 그 값을 사용한다.',
    ],
  },
  s7: {
    points: [
      [
        '외부 설정 바인딩',
        '@Value로 개별 설정을 읽거나 공통 접두어의 설정을 타입이 있는 객체로 묶을 수 있다.',
        '@Value로는 설정 하나를 읽을 수 없다.',
      ],
      [
        '설정 우선순위',
        '기본 설정에서 명령행 인자는 같은 키의 설정 파일 값보다 우선한다.',
        '같은 키라면 기본 설정 파일이 명령행 인자보다 우선한다.',
      ],
      [
        '운영 상태 확인',
        'Actuator는 실행 중인 앱의 상태와 구성 정보를 제공한다.',
        'Actuator를 추가하면 모든 관리 정보가 항상 외부에 공개된다.',
      ],
    ],
    first: {
      choose: [
        ['설정 하나를 필드에 표현식으로 주입할 애너테이션은?', '@Value'],
        [
          'mail 아래의 host와 port를 설정 객체 하나에 묶을 애너테이션은?',
          '@ConfigurationProperties',
        ],
        '@Bean',
        '@Profile',
        '@Autowired',
        '@Value는 개별 값 주입에, @ConfigurationProperties는 같은 접두어 아래 여러 속성의 바인딩에 적합하다.',
      ],
      fill: [
        [
          'app.limit 속성이 없으면 #n을 사용하도록 구분 기호와 기본값을 함께 쓰시오.',
          '@Value("${app.limit«:#n»}") int limit;',
          '콜론과 기본값을 함께 지정하면 속성이 없어도 정해 둔 값을 사용할 수 있다.',
        ],
        [
          '같은 접두어를 가진 두 값을 설정 객체에 묶으시오.',
          '// mail.port=8#port, mail.host=blog.test\n@ConfigurationProperties(prefix = "«mail»")\npublic record Settings(int port, String host) {}',
          'mail 아래의 port와 host가 각 속성에 연결된다.',
        ],
      ],
    },
    recall: [
      [
        '개발과 운영 환경별로 설정을 구분하고 활성화하는 스프링 기능은?',
        '프로필/프로파일/profile/Spring Profile',
      ],
      [
        '여러 출처의 설정 값을 통합하여 getProperty로 조회하는 스프링 인터페이스는?',
        'Environment',
      ],
      '활성 프로필로 적용할 환경을 나누고 Environment에서 최종 속성을 읽는다.',
    ],
    extra: {
      choose: [
        [
          '운영 중 필요한 상태 정보만 제공하고 내부 설정은 감추려면?',
          '관리 엔드포인트의 HTTP 노출 범위를 제한한다',
        ],
        [
          '직접 등록한 빈 때문에 기본 빈이 만들어지지 않았다. 먼저 확인할 것은?',
          '자동 구성의 빈 존재 조건을 확인한다',
        ],
        '모든 관리 정보를 익명 공개한다',
        '애플리케이션의 모든 빈을 직접 생성한다',
        '기본 설정 파일을 모두 제거한다',
        '운영 정보의 공개 범위는 최소화한다. 자동 구성은 이미 같은 역할의 빈이 있으면 적용되지 않을 수 있다.',
      ],
      fill: [
        [
          '상태 확인만 HTTP 노출 대상으로 지정하시오.',
          'server.port=8#port\nmanagement.endpoints.web.exposure.include=«health»',
          'health는 상태 확인용이다. 필요한 항목만 지정하면 불필요한 관리 정보 노출을 줄일 수 있다.',
          'properties',
        ],
        [
          '등록된 요청 경로와 핸들러가 올바르게 연결됐는지 확인할 엔드포인트만 노출하시오.',
          'server.port=8#port\nmanagement.endpoints.web.exposure.include=«mappings»',
          'mappings로 요청과 핸들러의 연결을 진단할 수 있다. 실제 접근 권한도 별도로 제한해야 한다.',
          'properties',
        ],
      ],
    },
  },
  s8: {
    points: [
      [
        '인증과 인가',
        '로그인에 성공해도 필요한 권한이 없으면 접근이 거부될 수 있다.',
        '인증된 사용자는 별도 권한 검사 없이 모든 자원에 접근할 수 있다.',
      ],
      [
        '접근 규칙',
        '요청에 처음 매칭되는 인가 규칙이 적용된다.',
        '첫 인가 규칙에서 거부되면 다음 규칙이 다시 허용할 수 있다.',
      ],
      [
        '비밀번호 검증',
        '저장된 해시와 입력값의 일치 여부는 PasswordEncoder로 검증할 수 있다.',
        '비밀번호를 검증하려면 저장된 해시를 평문으로 복호화해야 한다.',
      ],
    ],
    first: {
      choose: [
        [
          '로그인한 일반 회원이 관리자 전용 글 #n 수정에서 거부됐다. 실패한 단계는?',
          '인가',
        ],
        ['가입된 회원이 틀린 비밀번호로 로그인했다. 실패한 단계는?', '인증'],
        '요청 역직렬화',
        '뷰 렌더링',
        '세션 만료 처리',
        '인증은 누구인지 판단하고 인가는 그 사용자가 요청한 행동을 해도 되는지 판단한다.',
      ],
      fill: [
        [
          '회원 가입 페이지를 비로그인 사용자에게도 허용하시오.',
          'auth.requestMatchers("/join/#n").«permitAll»();',
          'permitAll은 해당 요청에 인증을 요구하지 않는다.',
        ],
        [
          '특정 역할 없이 로그인만 요구하시오.',
          'auth.requestMatchers("/posts/#n").«authenticated»();',
          'authenticated는 인증된 사용자에게 허용한다.',
        ],
      ],
    },
    recall: [
      [
        '스프링 시큐리티에서 현재 사용자의 Authentication을 담는 컨텍스트의 클래스 또는 인터페이스 이름은?',
        'SecurityContext',
      ],
      [
        '로그인 과정에서 인증 요청을 받아 적절한 인증 제공자에게 위임하는 관리자 인터페이스는?',
        'AuthenticationManager',
      ],
      'AuthenticationManager는 인증 처리를 위임한다. 인증에 성공하면 그 결과를 SecurityContext에 저장해 이후 인가에서 참조한다.',
    ],
    extra: {
      choose: [
        [
          '같은 비밀번호를 BCrypt로 두 번 인코딩했는데 다른 값이 나왔다. 왜 그런가?',
          '인코딩마다 다른 솔트를 사용할 수 있다',
        ],
        [
          '로그인 비밀번호를 DB에서 복원할 수 없는 이유는?',
          '단방향 해시를 저장했다',
        ],
        '사용자 이름으로 비밀번호를 대체했다',
        '세션이 만료됐다',
        '해시가 HTTP 요청마다 자동 삭제된다',
        'BCrypt는 같은 입력도 솔트에 따라 다른 해시를 만들 수 있다. 원문을 복호화하는 대신 저장된 해시로 일치 여부를 검사한다.',
      ],
      fill: [
        [
          '가입 시 비밀번호를 해시로 바꾸시오.',
          '// 회원 #n\nString hash = encoder.«encode»(raw);',
          'encode 결과를 저장하고 원문은 보관하지 않는다.',
        ],
        [
          '로그인 시 평문과 저장된 해시를 검증하시오.',
          '// 회원 #n\nboolean ok = encoder.«matches»(raw, user.getPassword());',
          'matches에 평문과 저장 해시를 순서대로 전달한다.',
        ],
      ],
    },
  },
  s9: {
    points: [
      [
        'JWT 검증',
        '서명은 토큰 데이터가 변조됐는지 검증하는 데 쓰인다.',
        '서명된 JWT의 페이로드는 서명만으로 비밀이 보장된다.',
      ],
      [
        '재발급 조건',
        '액세스 토큰이 만료돼도 유효한 리프레시 토큰으로 재발급을 요청할 수 있다.',
        '리프레시 토큰은 만료된 뒤에도 무조건 사용할 수 있다.',
      ],
      [
        '인증 정보 전달',
        'Bearer 토큰을 검증한 뒤 인증 정보를 보안 컨텍스트에 넣는다.',
        'Authorization 헤더가 있으면 토큰 검증 없이 인증을 완료한다.',
      ],
    ],
    first: {
      choose: [
        [
          'JWT에서 사용자 식별자와 만료 시각 같은 클레임을 담는 부분은?',
          'Payload',
        ],
        ['클레임을 바꾼 토큰의 무결성을 확인할 때 검증할 부분은?', 'Signature'],
        'Header',
        'Cookie',
        'Session ID',
        '헤더는 알고리즘 등의 메타데이터, 페이로드는 클레임, 서명은 무결성 확인에 쓰인다.',
      ],
      fill: [
        [
          '만료 시각을 나타내는 표준 클레임을 쓰시오.',
          '{"sub":"user#n","«exp»":1800000000}',
          'exp는 이 시각부터 토큰을 만료된 것으로 보는 기준이다.',
          'json',
        ],
        [
          '토큰의 주체를 나타내는 표준 클레임을 쓰시오.',
          '{"«sub»":"user#n","exp":1800000000}',
          'sub는 토큰의 주체를 나타내며 만료 시각 exp와 역할이 다르다.',
          'json',
        ],
      ],
    },
    recall: [
      [
        '보호된 글 조회 요청마다 제시하는 단기 토큰은?',
        '액세스 토큰/엑세스 토큰/access token',
      ],
      [
        '단기 토큰 만료 후 새로 발급받기 위해 제시하는 장기 토큰은?',
        '리프레시 토큰/refresh token/갱신 토큰',
      ],
      '일반 API 접근과 재발급에 사용하는 토큰을 나누면 장기 토큰의 노출 기회를 줄일 수 있다.',
    ],
    extra: {
      choose: [
        [
          '요청에 토큰이 있지만 서명 검증에 실패했다. 안전한 처리는?',
          '인증 정보를 만들지 않는다',
        ],
        [
          '유효한 액세스 토큰으로 인증을 마쳤다. 이후 인가가 사용자 정보를 참조하려면?',
          '보안 컨텍스트에 인증 객체를 설정한다',
        ],
        '토큰 본문을 비밀번호로 사용한다',
        '모든 요청에 관리자 권한을 부여한다',
        '저장소의 전체 토큰을 삭제한다',
        '헤더 존재만으로는 신뢰할 수 없다. 검증을 통과한 경우에만 인증 객체를 설정하고 이후 권한을 확인한다.',
      ],
      fill: [
        [
          '인증 스킴을 완성하시오.',
          'GET /articles/#n HTTP/1.1\nAuthorization: «Bearer» <access-token>',
          'Bearer 뒤에 액세스 토큰을 넣는다.',
          'http',
        ],
        [
          'Bearer 자격 증명을 전달하는 표준 요청 헤더를 쓰시오.',
          'GET /articles/#n HTTP/1.1\n«Authorization»: Bearer <access-token>',
          'Authorization 헤더에서 스킴과 토큰을 읽어 검증한다.',
          'http',
        ],
      ],
    },
  },
  s10: {
    points: [
      [
        'OAuth 2.0 위임',
        '인가 코드 방식에서는 클라이언트가 코드를 토큰으로 교환한다.',
        '사용자 비밀번호를 외부 서비스에서 받아 직접 보관해야 한다.',
      ],
      [
        '서비스 토큰 갱신',
        '자체 토큰이 만료되면 재발급 성공 여부에 따라 재요청과 재로그인을 구분한다.',
        '재발급이 거부되어도 같은 토큰으로 무한 재시도해야 한다.',
      ],
      [
        '로그인 이후 처리',
        '외부 API용 토큰과 자체 서비스에서 발급한 토큰은 검증 주체와 용도가 다를 수 있다.',
        '외부 제공자 토큰은 모든 자체 서비스에서 자동으로 유효하다.',
      ],
    ],
    first: {
      choose: [
        [
          '사용자 동의 후 등록한 리다이렉트 주소로 전달되어 토큰과 교환되는 값은?',
          '인가 코드',
        ],
        [
          '인가 코드 교환 후 제공자의 보호된 사용자 정보 API에 제시하는 값은?',
          '제공자의 액세스 토큰',
        ],
        '사용자 비밀번호',
        '클라이언트 비밀값',
        '자체 서비스 세션 ID',
        '인가 코드는 교환용이고 제공자의 액세스 토큰은 허가받은 자원에 접근할 때 사용한다.',
      ],
      fill: [
        [
          '서버가 토큰을 바로 받지 않고 인가 코드를 요청하도록 응답 종류를 쓰시오.',
          'GET /authorize?client_id=app#n&response_type=«code» HTTP/1.1',
          '코드 방식에서는 인가 요청에 response_type=code를 넣고 반환된 코드를 토큰과 교환한다.',
          'http',
        ],
        [
          '동의가 끝나면 인가 코드를 돌려받을 등록된 주소를 지정하는 파라미터를 쓰시오.',
          'GET /authorize?client_id=app#n&response_type=code&«redirect_uri»=https%3A%2F%2Fblog.test%2Fcallback HTTP/1.1',
          'redirect_uri가 인가 응답을 받을 클라이언트의 위치다. 인가 서버에 등록된 리다이렉트 주소를 사용한다.',
          'http',
        ],
      ],
    },
    recall: [
      [
        'OAuth에서 자원 접근에 동의하는 사용자 역할은?',
        '자원 소유자/리소스 소유자/리소스 오너/resource owner',
      ],
      [
        '사용자의 허가를 받아 자원 접근을 요청하는 애플리케이션의 역할은?',
        '클라이언트/client',
      ],
      '사용자가 자원 소유자이고 대신 접근하는 애플리케이션이 클라이언트다.',
    ],
    extra: {
      choose: [
        [
          '자체 액세스 토큰 만료로 401을 받았고 재발급용 토큰이 남았다. 먼저 할 일은?',
          '재발급을 요청한다',
        ],
        [
          '재발급에 성공해 새 액세스 토큰을 받았다. 원래 글 조회를 마치려면?',
          '새 토큰으로 원래 요청을 다시 보낸다',
        ],
        '기존 토큰을 그대로 반복 전송한다',
        '인가 코드를 재사용한다',
        '제공자 비밀값을 브라우저로 전송한다',
        '만료된 자격 증명을 갱신한 다음 새 값으로 원래 작업을 재시도한다.',
      ],
      fill: [
        [
          'Spring Security에서 외부 제공자 로그인 흐름을 설정하시오.',
          '// 로그인 성공 후 글 #n으로 이동\nhttp.«oauth2Login»(login -> login.successHandler(handler));',
          'oauth2Login에 로그인 성공 후 실행할 핸들러를 연결한다.',
        ],
        [
          '인증 성공 뒤 자체 토큰을 발급하는 핸들러를 연결하시오.',
          '// 회원 #n의 로그인 성공 처리\nhttp.oauth2Login(login -> login.«successHandler»(handler));',
          '인증 성공 시 successHandler에서 자체 서비스 로그인 후속 처리를 수행한다.',
        ],
      ],
    },
  },
  s11: {
    points: [
      [
        '제목 검색',
        'Containing은 제목 중간에 있는 검색어도 찾는다.',
        'Containing은 제목 전체가 검색어와 일치할 때만 찾는다.',
      ],
      [
        '작성자와 권한',
        '글의 작성자는 서버가 인증한 사용자 정보로 정해야 한다.',
        '요청 본문의 작성자 이름만 믿고 수정 권한을 부여해도 된다.',
      ],
      [
        '조회수 변경',
        '쓰기 트랜잭션에서 관리 중인 글의 조회수를 변경하면 변경 감지 대상이 된다.',
        '화면에서 조회수만 증가시키면 DB에도 자동 저장된다.',
      ],
    ],
    first: {
      choose: [
        [
          '검색어가 없는 요청에서 전체 글 목록을 반환하려면?',
          '조건 없이 전체 조회',
        ],
        ['검색어가 제목 중간에 있어도 검색되게 하려면?', '제목 부분 일치 조회'],
        '제목 전체 일치 조회',
        '작성자 일치 조회',
        '제목 접두어만 조회',
        '검색어 유무에 따라 전체 조회와 부분 일치 조회를 분리하면 검색하지 않을 때에도 기존 목록을 보존할 수 있다.',
      ],
      fill: [
        [
          '제목 어느 위치에서나 검색어가 포함된 글을 찾는 교재의 키워드를 넣으시오.',
          'repository.findByTitle«Containing»("글 #n");',
          'Containing은 검색어 앞뒤로 다른 문자가 있어도 일치한다.',
        ],
        [
          '검색어가 없을 때 전체 글을 조회하는 기본 CRUD 메서드를 쓰시오.',
          '// 저장된 글 #n건\nList<Article> articles = repository.«findAll»();',
          '검색 조건이 없으면 전체 조회를 호출하고 조건이 있을 때만 검색 메서드를 사용한다.',
        ],
      ],
      aliases: {
        Containing: ['Contains', 'IsContaining'],
      },
    },
    recall: [
      [
        'Principal에서 로그인 사용자의 이름을 반환하는 메서드는?',
        'getName/principal.getName',
      ],
      [
        '글 수정 권한을 확인하려면 로그인 이름을 DB에 저장된 누구의 이름과 비교해야 하는가?',
        '글 작성자/작성자/게시글 작성자/author/기존 작성자',
      ],
      '서버가 인증한 사용자와 기존 글의 작성자를 비교해야 한다. 요청 본문에 담긴 작성자 이름은 신뢰할 수 없다.',
    ],
    extra: {
      choose: [
        [
          '글 상세 조회에서 조회수 변경까지 함께 반영할 서비스 메서드의 경계는?',
          '쓰기 가능한 트랜잭션',
        ],
        [
          '조회한 글의 조회수만 바꿨는데 커밋 때 UPDATE가 발생한 이유는?',
          '영속 엔티티의 변경 감지',
        ],
        'HTML 재렌더링',
        '요청 파라미터 바인딩',
        '클라이언트 캐시 삭제',
        '쓰기 트랜잭션에서 관리 객체를 수정하면 이전 상태와 비교해 변경을 반영한다.',
      ],
      fill: [
        [
          '조회와 증가를 하나의 쓰기 트랜잭션으로 묶으시오.',
          '@«Transactional»\npublic void view() { repository.findById(#nL).orElseThrow().increaseViewCount(); }',
          '서비스 호출에 트랜잭션을 적용해 조회한 객체의 변경이 커밋되도록 한다.',
        ],
        [
          '관리 중인 객체의 필드 변경을 커밋 전에 DB와 동기화하는 메서드를 쓰시오.',
          'Article a = em.find(Article.class, #nL);\na.increaseViewCount();\nem.«flush»();',
          'flush는 변경분을 SQL에 반영하지만 트랜잭션을 확정하지 않는다.',
        ],
      ],
    },
  },
  s12: {
    points: [
      [
        '매퍼 연결',
        'XML의 namespace와 구문 id로 매퍼 인터페이스와 메서드를 연결한다.',
        'XML 구문 id는 매퍼 메서드 이름과 무관하다.',
      ],
      [
        '동적 SQL',
        'where는 유효한 조건이 있을 때만 WHERE를 붙이고 맨 앞의 AND 또는 OR를 정리한다.',
        'where는 조건이 전혀 없어도 WHERE를 출력한다.',
      ],
      [
        'SQL 조건과 값 바인딩',
        '#{id}는 값을 SQL 파라미터로 바인딩한다.',
        '${id}는 항상 값을 안전한 파라미터로 바인딩한다.',
      ],
    ],
    first: {
      choose: [
        [
          '매퍼 XML에서 매퍼 인터페이스의 전체 이름을 지정할 속성은?',
          'namespace',
        ],
        ['같은 매퍼 안에서 호출할 메서드 이름과 일치시킬 구문 속성은?', 'id'],
        'resultType',
        'parameterType',
        'test',
        'namespace로 인터페이스를 찾고 구문 id로 메서드에 연결한다.',
      ],
      fill: [
        [
          '조회 결과 한 행을 User로 받을 타입 속성을 완성하시오.',
          '<select id="find" «resultType»="app.User">SELECT * FROM users WHERE id = #n</select>',
          'resultType은 조회한 행을 매핑할 타입이다.',
          'xml',
        ],
        [
          '조회 메서드와 XML의 연결이 실패했다. 인터페이스의 전체 이름을 지정해 연결하시오.',
          '// app.UserMapper.findById(#nL)\n<mapper namespace="«app.UserMapper»">\n  <select id="findById" resultType="app.User">\n    SELECT * FROM users WHERE id = #{id}\n  </select>\n</mapper>',
          'namespace는 인터페이스 전체 이름이고 id는 메서드 이름이다. 이 둘로 실행할 SQL을 찾는다.',
          'xml',
        ],
      ],
    },
    recall: [
      [
        '여러 if 중 실제 조건이 있을 때만 WHERE를 만들고 선행 AND를 정리하는 태그는?',
        'where',
      ],
      [
        'collection을 순회하며 IN 절에 여러 바인딩 항목을 만드는 태그는?',
        'foreach',
      ],
      'where는 조건절을 정리하고 foreach는 전달된 원소마다 SQL 조각을 생성한다.',
    ],
    extra: {
      choose: [
        [
          '사용자 검색어를 SQL 구조와 분리해 값으로 전달할 표현은?',
          '#{keyword}',
        ],
        [
          'SQL에 문자열을 직접 치환해 외부 입력을 그대로 넣으면 위험한 표현은?',
          '${keyword}',
        ],
        '@{keyword}',
        '*{keyword}',
        '&{keyword}',
        '#{}는 준비된 구문의 값으로 바인딩하고 ${}는 문자열 자체를 삽입한다.',
      ],
      fill: [
        [
          'id가 있을 때만 조건을 포함하도록 test를 받는 태그를 쓰시오. 두 빈칸은 같은 단어다.',
          '<!-- id = #n -->\n<«if» test="id != null">AND id = #{id}</«if»>',
          'if는 test가 참일 때만 해당 SQL을 생성한다.',
          'xml',
        ],
        [
          '여러 when 중 첫 일치 분기만 선택하는 상위 태그는? 두 빈칸은 같은 단어다.',
          '<!-- id = #n -->\n<«choose»><when test="id != null">id = #{id}</when><otherwise>active = 1</otherwise></«choose»>',
          'choose는 처음 일치한 when만 선택하고 해당 분기가 없으면 otherwise를 사용한다.',
          'xml',
        ],
      ],
    },
  },
};
