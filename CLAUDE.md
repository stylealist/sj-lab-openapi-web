# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

sj-lab 저장소를 넘나드는 작업의 총괄 기준 저장소는 `C:\developer\workspace\sj-lab`입니다.
전체 구조·API 계약은 그 저장소의 `docs/system-architecture.md`, 로컬 포트·기동 순서는 `docs/dev-environment.md`를 봅니다.

## 프로젝트 개요

공개 API 활용 페이지입니다. React 18 + Webpack(빌드 도구 구성은 `sj-lab-hub`와 같음), 라우터 없음,
스타일은 전부 인라인 style 객체(`xxxStyle`, 파일 하단 배치)입니다. 운영은 `sj-lab.co.kr/openapi/`,
로컬은 4100 포트입니다.

## 반드시 지킬 것

- **화면은 서버의 카탈로그(`GET /open-api/catalog`)로 그립니다.** API 목록·설명·파라미터·예시를 이 저장소에
  하드코딩하지 말 것 — 문서와 실제가 어긋납니다. 새 API가 늘면 `sj-lab-openapi`의 `api-catalog.json`만 고치면
  이 페이지에 자동으로 나타납니다.
- **API 호출 주소는 두 가지입니다.** 실제 호출은 `getApiBaseUrl()`(로컬은 빈 문자열 → webpack 프록시),
  화면·샘플 코드에 보여 주는 주소는 `getPublicBaseUrl()`(로컬도 `http://localhost:8100/open-api`)입니다.
  **화면에 프록시 주소(4100)를 보여 주지 말 것** — 밖에서 그 주소로는 부를 수 없습니다.
- **로컬 CORS는 webpack 프록시로 해결합니다**(`devServer.proxy`의 `/open-api`). 게이트웨이 CORS 목록에
  4100을 추가하는 방식으로 바꾸지 말 것 — 운영에는 없는 오리진입니다. 백엔드만 따로 띄워 확인할 때는
  `OPENAPI_PROXY_TARGET`으로 대상을 바꿉니다.
- **로그인 게이트 스크립트는 `public/index.html` 안에 인라인으로 유지할 것.** `HtmlWebpackPlugin`이 템플릿을
  그대로 복사하므로 별도 `public/*.js`는 `npm run build` 결과에 포함되지 않습니다. 같은 로직이 `sj-lab-hub`의
  `public/index.html`, `sj-lab-mapservice`의 `js/auth-gate.js`에도 있습니다 — **셋 중 하나를 고치면 나머지도 고칠 것.**
- **발급받은 키를 브라우저에 저장하지 말 것.** 화면 상태(`App.js`의 `apiKey`)로만 들고 있습니다 — `localStorage`에 넣으면 같은 브라우저를 쓰는 다른 사람에게 그대로 남습니다.
- 키 영역은 `GET /keys/status`의 `ready`가 참일 때만 목록·발급을 보여 줍니다. 준비되지 않은 환경에서 발급 버튼을 눌러도 503만 나오므로 상태 확인을 건너뛰지 말 것.
- 인라인 style 객체에서 `border`와 `borderColor`를 섞어 쓰지 말 것. 선택 상태를 `...baseStyle` 위에 덮어쓸 때
  `borderColor`만 바꾸면 React가 "shorthand 충돌" 경고를 냅니다 — 항상 `border` 한 줄로 덮어씁니다(2026-09-29 실제 발생).
- **헤더의 허브 버튼(`hubLinkStyle`)은 `sj-lab-mapservice`의 `.hub-link`(`css/components/header.css`)와 같은 모양으로
  맞춰 둡니다**(2×2 격자 아이콘 + "허브" 라벨 + 알약 모양, 2026-09-30). 한쪽 모양을 바꾸면 다른 쪽도 고칠 것 —
  두 사이트를 오갈 때 같은 자리의 같은 버튼으로 보여야 합니다. 이 저장소는 인라인 style 객체만 쓰므로 `:hover`를
  쓸 수 없어 `isHubHovered` 상태로 대신합니다. 화면이 좁을 때 라벨을 숨기는 mapservice의 미디어 쿼리는 없습니다.
- 응답 본문은 `prettyPrint()`가 길이를 잘라 보여 줍니다(기본 20,000자). 이 상한을 없애면 큰 GeoJSON에서
  브라우저가 멈춥니다.
- 소개 · 저장소 문의 화면의 저장소 목록과 인프라 링크는 손으로 관리한다. 저장소가 늘거나 주소가 바뀌면 이 두 곳과 sj-lab-mapservice 의 같은 화면을 함께 고칠 것. 없는 주소는 넣지 말 것.
- 검증은 `npm start` 후 브라우저(또는 헤드리스)로 직접 확인합니다. 테스트 프레임워크는 없습니다.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `src/App.js` | 헤더 · 사이드바(API 목록) · 본문 배치, 카탈로그 로딩 |
| `src/components/AboutPage.js` | 소개 — 숫자 지표 · 파이프라인 단계 · 기능 설명 · 기술 스택 |
| `src/components/ContactPage.js` | 저장소 · 문의 — 만든 사람 · GitHub 저장소 목록 · 이메일 · 인프라 링크 |
| `src/components/ApiDetail.js` | 고른 API의 설명 · 파라미터 표 · 실행해 보기 · 응답 |
| `src/components/CodeSamples.js` | curl / JavaScript / Python 샘플 코드 |
| `src/components/KeyPanel.js` | 내 API 키 — 발급·목록·사용량·폐기, 실행에 쓸 키 고르기 |
| `src/api.js` | 주소 계산, 호출, 크기·시간 측정, 보기 좋게 출력 |
| `public/index.html` | 로그인 게이트(인라인) + 초기 로딩 화면 |
| `public/favicon.svg` | 허브 OpenAPI 카드와 같은 딥 네이비 블루 그라데이션. 카드 색을 바꾸면 같이 고칠 것 |

## 현재 범위와 남은 작업

- **문서 + 실행해 보기 + 샘플 코드 + 내 API 키**까지입니다. 남은 것은 허브 카드 열기와 배포입니다.
- 허브(`sj-lab-hub`)의 OpenAPI 카드는 아직 `isAvailable: false`입니다. 배포 단계에서 엽니다.

## 모바일 + 웹 둘 다 (2026-12-03 사용자 지정)

**앞으로 이 저장소에 만드는 모든 화면은 휴대폰과 데스크톱 양쪽에서 쓸 수 있어야 합니다.**
"나중에 반응형을 입힌다" 로 미루지 말 것 — 뒤에 붙이면 이미 자리를 잡은 요소들이 서로
밀어내 고칠 곳이 훨씬 많아집니다(2026-12-02~03 에 부동산·허브·지도·API 센터를 한꺼번에
고치며 확인).

### 기준

- **좁은 화면의 경계는 760px** 입니다. sj-lab 프론트 **네 곳이 모두 같은 값**을 씁니다
  (허브 · 부동산 · API 센터는 `src/useIsPhone.js`, 지도는 `css/layouts/mobile.css`).
  한 곳만 다르게 두면 "어디서는 폰 모양인데 어디서는 아니다" 가 되어 설명할 수 없습니다.
- `<meta name="viewport" content="width=device-width, initial-scale=1.0">` 가 있어야 합니다.

### 받아들일 수 있는 상태

1. **가로로 넘치지 않을 것** — `document.documentElement.scrollWidth` 가
   `clientWidth` 보다 크면 브라우저가 화면 전체를 축소해 글자가 읽히지 않습니다.
   이것이 가장 자주 생기는 고장이고, 대개 **머리말의 단추들**이 원인입니다.
2. **무엇도 화면 밖에 숨지 않을 것** — 각 요소의 `getBoundingClientRect().right` 가
   화면 폭 안에 있어야 합니다(일부러 가로로 미는 상자 안은 예외).
3. **옆칸(패널·목록)은 폰에서 옆칸이 아닙니다** — 화면을 덮는 창이거나 위아래로 세웁니다.
   폭을 반만 쓰면 둘 다 못 씁니다.
4. **데스크톱이 그대로일 것** — 폰을 고치다 큰 화면을 깨뜨리는 일이 실제로 있었습니다.

### 확인 방법

헤드리스 브라우저로 **360 · 390 · 430 · 768 · 1500** 다섯 폭에서 위 1·2를 재고,
폰과 데스크톱 화면을 캡처해 눈으로 봅니다. 콘솔 오류 0건도 함께 확인합니다.

### 폰에서 API 목록은 왼쪽 서랍이다 (2026-12-03)

**큰 화면과 같은 쪽(왼쪽)** 이어야 같은 화면으로 읽힙니다. 처음에는 목록을 본문 위로 올려
위아래로 세웠는데 **자리가 달라 헷갈린다**는 지적을 받았습니다. 300px 고정 + `sticky` 를
그대로 두는 것도 안 됩니다 — 본문이 90px 밖에 남지 않습니다.

- `sidebarDrawerStyle(open, headerHeight)` — `position: fixed`, 왼쪽에서 `transform` 으로
  밀어 넣고 뺍니다. **기본은 접힘**입니다(목록이 덮은 채로 열리면 정작 볼 설명이 안 보입니다).
- **`top` 은 머리말 높이를 재서 넣습니다**(`ResizeObserver`). 머리말이 폰에서 두 줄이라
  숫자로 적을 수 없습니다.
- **손잡이는 접었을 때 화면 왼쪽 가장자리에 남아야 합니다.** 서랍을 따라 밖으로 내보내면
  누를 수가 없습니다(지도·부동산에서 같은 함정을 겪었습니다).
- **API 를 고르면 서랍을 닫습니다** — 열어 둔 채로는 고른 API 설명이 안 보입니다.
- 뒤는 막(`drawerScrimStyle`)으로 덮고, 눌러서 닫을 수 있게 합니다.
- **머리말의 가로 스크롤 막대는 아래 선에서 띄웁니다.** 막대는 스크롤 상자의 아래 끝에
  그려지므로 상자 자신에 여백을 줘도 따라 내려옵니다 — **머리말의 아래 안쪽 여백**을 늘립니다.
- 파라미터 표는 **표만** 가로로 미는 상자에 둡니다(화면 전체가 밀리지 않게).

## 접속 기록 (2026-12-18)

로그인 확인 코드가 사이트를 열 때 한 번 `sj-lab-admin` 의 `POST /admin/visits` 로 알린다(관리자 페이지 "접속 현황" 탭).
보내는 것은 사이트 이름(`site`) · 주소 경로 · 폰 여부뿐이고, 결과와 상관없이 화면에는 영향이 없다.

- **같은 코드가 다섯 사이트(허브 · 지도 · 임장 노트 · API 센터 · 관리자)에 있다.** 보내는 `site` 값과 로컬 주소만 다르다 — 한쪽을 고치면 나머지도 고칠 것.
- **`DOMContentLoaded` 뒤에 보낸다.** 이 코드는 `<meta name="viewport">` 보다 먼저 돌아, 그 시점에는 폰도 폭을 980px 로 봐서 폰 여부가 늘 거짓이었다(2026-12-18 실측).
- 경로에는 쿼리 · 해시를 싣지 않는다(해시에 출입증이 실려 오는 순간이 있다). 서버도 한 번 더 잘라 낸다.
- 로컬에서는 dev server 프록시(`/admin/visits` → 8100, Origin 을 뗀다)로 보낸다. 게이트웨이 CORS 목록에 이 포트를 넣지 않는다.
