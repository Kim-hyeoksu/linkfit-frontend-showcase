# 목록·상세·댓글 SSR과 캐시 경계

## 기존 포함·누락 범위

목록 첫 페이지의 서버 인증·하이드레이션은 이미 포함돼 있었습니다. 원본에 있는 상세 페이지의 게시글·댓글 병렬 조회, 두 Query 캐시 초기화와 상세 화면 이동은 빠져 있었습니다.

이번 단계에서 `/community/[id]`, 상세·댓글 서버 로더와 브라우저 쿼리를 추가하고 목록에서 상세로 이동하도록 연결했습니다.

## 읽기 순서

1. [목록](../../src/app/community/page.tsx) · [상세](../../src/app/community/[id]/page.tsx): 인증 → 요청별 QueryClient → HydrationBoundary.
2. [서버 인증](../../src/features/auth/api/getServerSession.ts): HttpOnly 쿠키 → 갱신 → 사용자·프로필 확인.
3. [서버 HTTP](../../src/shared/api/server.ts): no-store, 타임아웃, 필요한 인증 헤더만 전달.
4. [상세 로더](../../src/entities/community/api/getPostDetail.server.ts): Promise.all로 게시글과 댓글 첫 페이지 조회.
5. [공유 키·staleTime](../../src/entities/community/api/feedConfig.ts) · [클라이언트 쿼리](../../src/entities/community/api/detailQueries.ts).
6. [상세 화면](../../src/app/community/[id]/CommunityDetail.tsx) · [사용자별 Provider](../../src/features/auth/ui/CommunitySession.tsx).

## 서버 캐시와 브라우저 캐시

| 대상 | 정책 | 의미 |
| --- | --- | --- |
| 서버 API fetch | `cache: no-store` | 사용자별 응답을 서버 공유 캐시에 저장하지 않음 |
| 목록·상세 HTML | `force-dynamic` | 개인화 페이지를 요청 시 렌더링 |
| 서버 QueryClient | 요청마다 생성 | 다른 요청·사용자의 데이터를 같은 인스턴스로 공유하지 않음 |
| 브라우저 QueryClient | 사용자 ID를 key로 Provider 분리 | 원본 CommunitySession으로 Jotai·부모 캐시 동기화, 사용자 변경 시 이전 캐시·토큰 정리 |
| 목록·상세·댓글 Query | 서로 다른 키, 30초 staleTime | 서버 데이터를 초기 재사용하고 댓글만 갱신 가능 |

서버의 no-store와 브라우저의 30초 staleTime은 서로 다른 층의 정책입니다. 서버를 30초 동안 캐시한다는 의미가 아닙니다.

## 병렬 조회와 오류 처리

인증 후 독립적인 게시글·댓글 요청을 함께 시작합니다. 단위 테스트는 두 응답을 모두 보류한 상태에서도 두 요청이 시작되는지 확인합니다. 실제 응답 시간이 특정 비율로 줄었다는 성능 측정은 아닙니다. 인증·사용자 조회는 앞에서 순차 수행하므로 SSR의 TTFB가 항상 좋아진다고 가정하지 않습니다.

잘못된 ID는 인증·API 호출 전에 404로 처리합니다. 없는 게시글은 404, 인증 만료는 로그인, 미완성 프로필은 온보딩, 백엔드 장애는 재시도 화면으로 분기합니다. 댓글 조회가 실패하면 빈 댓글로 숨기지 않고 상세 페이지의 장애 분기로 전달합니다.

## 공개용 변경

- 원본 `community/[id]/page.tsx`의 인증·병렬 조회·요청별 QueryClient·오류 분기를 추출했습니다. 병렬 조회 자체는 별도 로더로 분리했습니다.
- 원본 상세·댓글 화면의 클래스를 사용하되 읽기 전용으로 축약했습니다. 외부 프로필 이미지는 가상 아이콘으로 대체하고, 작성·삭제·좋아요·답글은 제외했습니다.
- 목록·상세 DTO는 필요한 필드만 남겼습니다. 기존 독립 낙관적 업데이트 사례와 충돌하지 않게 공개 SSR 전용 키를 사용합니다.
- 데모 인증·API와 ‘댓글만 새로고침’·‘서버에서 다시 조회’ 도구는 공개용 코드입니다.
- 같은 URL에서 사용자별 캐시 혼합을 검증하기 위해 모의 상세 API는 A·B에게 다른 가상 본문·댓글을 반환합니다. 실제 서비스의 공개 게시글 권한 규칙을 재현하는 기능은 아닙니다.
- 원본 CommunitySession → AppShell → HydrationBoundary 연결과 사용자 상태·부모 캐시 동기화를 유지합니다. AppShell의 매칭 모달·역할별 메뉴·운동 FAB도 포함합니다. [원본과 공개용 어댑터](APP_SHELL.md)를 구분합니다. 예제 로그인은 전체 페이지 이동이며, 같은 루트에서 사용자가 바뀌는 분기는 컴포넌트 테스트로 확인합니다.

## 직접 확인

1. `/login`에서 사용자 A를 선택하고 목록의 첫 게시글을 엽니다.
2. 상세 본문과 댓글 3건을 확인합니다. 페이지 소스에도 두 데이터가 들어 있습니다.
3. DevTools Fetch/XHR에서 상세·댓글의 초기 추가 GET이 없는지 확인합니다.
4. 구현 확인 도구의 ‘댓글만 새로고침’을 누르면 댓글 경로만 재요청됩니다. 브라우저 메모리 토큰이 없으면 최초 갱신에 401·인증 갱신·재시도 요청이 추가될 수 있습니다.
5. 사용자 B를 선택한 뒤 같은 `/community/100`을 열면 B의 본문·댓글만 표시됩니다.

## 검증 범위

- [서버 로더 테스트](../../tests/community-detail-server.test.ts): 병렬 시작, 잘못된 응답, 한쪽 실패 전달.
- [하이드레이션 테스트](../../tests/community-detail.test.tsx): 초기 중복 조회 방지, 댓글만 갱신, 실패 시 기존 댓글 유지·재시도, stale 캐시 재조회.
- [HTTP 통합 테스트](../../tests/community-ssr.smoke.mjs): JavaScript 없이 받은 최초 HTML, 같은 상세 URL의 A→B→A 격리·토큰 비노출, 요청 수·404·인증·장애 분기.
- 프로덕션 Chrome: 목록→상세 이동과 초기 요청 수, 댓글만 갱신, 전체 페이지 계정 전환, 320·390·1024px의 루트 배치 확인.

HTTP 테스트는 브라우저 하이드레이션이나 실제 운영 WebView 쿠키 전달을 대신하지 않습니다. SSR·LCP·TTFB의 기존 측정 결과와 이번 재현 테스트는 별도 자료입니다.
