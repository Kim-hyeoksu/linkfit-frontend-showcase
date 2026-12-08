# 코드 출처와 공개용 변경 범위

실제 `linkfit-web`의 현재 코드에서 추출했습니다. 원본 저장소의 URL, 운영용 환경 파일, 실사용자 데이터, 배포 설정은 포함하지 않습니다. 커뮤니티 SSR은 최근 작업한 구현이며 운영 적용 성과를 주장하지 않습니다.

| 공개 파일 | 원본 파일 | 처리 |
| --- | --- | --- |
| `src/shared/api/server.ts` | 동일 경로 | 서버 HTTP 요청·인증 헤더·캐시 정책 추출 |
| `src/features/auth/api/getServerSession.ts` | 동일 경로 | 인증 순서 유지, User 타입만 필요한 필드로 축소 |
| `src/app/community/page.tsx` | `src/app/(community)/community/page.tsx` | 요청별 QueryClient·하이드레이션 및 CommunitySession → AppShell 구성 유지 |
| `src/features/auth/ui/CommunitySession.tsx` | 동일 경로 | 원본 사용자별 Provider·Jotai·부모 캐시 동기화·토큰 정리 유지 |
| `src/entities/community/api/feedConfig.ts` | `src/entities/community/api/queryKeys.ts` | 페이지 크기·staleTime·키 공유, 기존 공개 예제와 충돌하지 않도록 키 구분 |
| `src/entities/community/api/getFeed.server.ts` | `src/entities/community/api/getPosts.server.ts` | 첫 페이지 조회와 응답 검사 유지, DTO 이름 축소 |
| `src/entities/community/api/feedQueries.ts` | `src/entities/community/api/queries.ts` | 목록 useInfiniteQuery 부분만 추출 |
| `src/app/community/CommunityFeed.tsx` | `src/app/(community)/community/CommunityFeed.tsx` | 목록·탭만 남기고 추가 페이지는 버튼으로 재현 |
| `src/shared/ui/AsyncBoundary.tsx` | 동일 경로 | 핵심 로직 유지, 장문 설명 주석 정리 |
| `src/shared/ui/ErrorBoundary.tsx` | 동일 경로 | 핵심 로직 유지, 장문 설명 주석 정리 |
| `src/app/visualization/page.tsx` | `src/app/(fullscreen)/exercises/history/[exerciseId]/page.tsx` | dynamic import 설정 추출, 공개 화면·데이터는 신규 |
| `src/widgets/exercise/ui/ExerciseHistoryChart.tsx` | 동일 경로 | 차트 로직 유지, 캔버스 높이 스타일을 독립 실행용으로 조정 |
| `tests/server-api.test.ts` | `src/shared/api/server.test.ts` | import 경로 변경 |
| `tests/server-session.test.ts` | `src/features/auth/api/getServerSession.test.ts` | import 경로 변경 |
| `tests/async-boundary.test.tsx` | `src/shared/ui/AsyncBoundary.test.tsx` | import·테스트 환경과 정리 처리 보완 |

## 공개 예제용 신규 코드

### 운동 기록 단계 추가

| 공개 파일 | 원본 | 처리 |
| --- | --- | --- |
| `src/entities/session/model/types.ts` | `entities/session/model/localSessionStorage.ts` | 임시 ID·삭제 표시·목표값·실제값 타입 추출, 종료 시각 보관 필드 추가 |
| `src/entities/session/model/localSessionStorage.ts` | 동일 경로 | 스토리지 주입, 완료 상태 편집 제한, 미완료 위치 계산으로 축약 |
| `src/entities/session/model/sessionAtoms.ts` | 동일 경로 | Jotai atomWithStorage 유지, 공개용 저장 키 사용 |
| `src/features/session-control/api/syncSession.ts` | 동일 경로 | 전송 필드·삭제 제외 유지, 로컬 데모 API 사용 |
| `src/features/session-control/model/finishSession.ts` | `widgets/plan/model/useSessionLogic.ts`의 종료 처리 | 종료·실패 보관 순서 추출, 종료 시각 유지·대기 기록 보호 가드 추가 |
| `src/features/session-control/ui/SessionDemo.tsx` | 위 원본 흐름 참고 | 공개용 신규 화면, 원본 UI 전체 복사 아님 |

`demoSession.ts`, `/sessions`, `/api/demo/session-sync`, 새 운동 기록 테스트는 공개용 신규 코드입니다. 온라인 이벤트 연결은 원본 `shared/utils/networkMonitor.ts`의 이벤트 방식에 맞췄습니다. 큐 저장 오류를 호출자에게 전달하는 보완은 공개용으로만 적용했습니다. 자세한 차이는 [운동 기록 사례](cases/SESSION_SYNC.md)를 참고합니다.

### 웹뷰 제스처 단계 추가

| 공개 파일 | 원본 파일 | 처리 |
| --- | --- | --- |
| `src/widgets/plan/ui/ReorderableExerciseItem.tsx` | `linkfit-web/src/widgets/plan/ui/PlanClient.tsx`, `src/entities/exercise/ui/ExerciseCard.tsx` | Reorder·수동 핸들·400ms 클릭 억제 추출, 포인터 시작 시 메시지·취소·이탈·언마운트 해제는 공개용 보완 |
| `src/shared/webview/gesturePolicy.ts` | `linkfit_reactnative/App.tsx` | 드래그·최상단·모달·새로고침 상태의 제어 조건 추출, 메시지 검증은 공개용 추가 |
| `native/gesture-shell/GestureWebView.tsx` | `linkfit_reactnative/App.tsx` | 제스처 수신·스크롤·새로고침만 추출, 로딩·오류 초기화 및 RefreshControl 조건부 렌더링 적용 |
| `src/shared/hooks/useGestureScrollBridge.ts` | 원본 앱의 스크롤 위치 주입 스크립트 참고 | 브라우저 데모용 React 훅으로 신규 구성 |

`/gestures`, `GestureDemo`, 관련 테스트와 패널은 공개용 신규 코드입니다. 원본 앱 전체와 실제 기기 동작을 재현한 것으로 보지 않습니다.

### 원본 컴포넌트·스타일 직접 적용

| 공개 파일 | 원본 | 변경 범위 |
| --- | --- | --- |
| `src/entities/exercise/ui/ExerciseCard.tsx` | 동일 경로 | 원본 JSX·className 유지. 타입 import 분리, 운영 이미지 주소 제외, 입력·버튼 접근성 속성 및 드래그 핸들 클릭 전파 차단 추가 |
| `src/entities/exercise/model/originalTypes.ts` | `src/entities/exercise/model/types.ts` | 원본 타입 복사 |
| `src/shared/ui/Header.tsx` | 동일 경로 | JSX·className·동작 유지, 설명 주석 정리 |
| `src/app/globals.css` | 동일 경로 | 전역 스타일 유지, 별도 쇼케이스 안내 CSS import 추가 |
| `src/features/session-control/ui/LocalExerciseCard.tsx` | 공개용 어댑터 | 임시 ID·로컬 편집을 원본 ExerciseCard props에 연결 |
| `src/shared/ui/ShowcaseShell.tsx` | `widgets/app-shell/ui/AppShell.tsx` | 커뮤니티 외 예제의 공통 프레임. 커뮤니티는 별도의 원본 AppShell 사용 |
| `src/shared/ui/ServiceNav.tsx` | `shared/ui/BottomNavBar.tsx` | 원본 내비게이션 JSX·클래스·아이콘 라이브러리 유지, 데모 경로와 메뉴만 교체 |

원본 `PlanClient.tsx`의 헤더·목록·운동 추가 버튼 클래스와 `CommunityFeed.tsx`의 헤더·탭·게시글 클래스를 사용합니다. 폰트는 원본 `public/fonts/PretendardVariable.ttf`를 next/font/local로 로드합니다. 별도로 그린 로고와 운동 카드 CSS는 제거했습니다. 전체 운영 화면·기능이 그대로 이식됐다는 의미는 아닙니다.

### ③ 상세 SSR·병렬 조회 추가

| 공개 파일 | 원본 파일 | 처리 |
| --- | --- | --- |
| `src/app/community/[id]/page.tsx` | `src/app/(community)/community/[id]/page.tsx` | 인증·요청별 QueryClient·캐시 초기화·오류 분기 추출, 원본의 Promise.all 부분을 로더로 분리 |
| `src/entities/community/api/getPostDetail.server.ts` | 동일 경로 | 게시글·댓글 서버 조회 및 응답 확인 유지, 공개 DTO에 맞춘 검사 추가 |
| `src/entities/community/api/detailQueries.ts` | `src/entities/community/api/queries.ts` | 상세·댓글 useQuery만 추출, 공유 키·30초 staleTime 사용 |
| `src/app/community/[id]/CommunityDetail.tsx` | `src/app/(community)/community/[id]/CommunityDetail.tsx`, `_components/CommentThreadItem.tsx` | 본문·댓글 조회 화면과 원본 클래스 추출. 작성·삭제·좋아요·답글 제외, 프로필 아이콘·진단 도구는 공개용 |

모의 상세·댓글 API, 서버 로더·컴포넌트 테스트, HTTP 격리 검증 확장은 공개용 신규 코드입니다. 루트의 다운로드 링크는 사용자가 제공한 운영 주소이며, [공식 배지 출처](../public/badges/README.md)를 별도로 남겼습니다. README 화면은 가상 데이터로 실행한 쇼케이스 캡처입니다.

### AppShell 인증 경계 복원

| 공개 파일 | 원본 | 처리 |
| --- | --- | --- |
| `src/widgets/app-shell/ui/AppShell.tsx` | 동일 경로 | 원본 구조 유지, FAB의 공개용 마운트 경계 호출을 이름으로 명시 |
| `src/shared/ui/BottomNavBar.tsx` | 동일 경로 | 역할별 메뉴·경로·스타일 유지 |
| `src/features/matching/ui/GlobalMatchingModal.tsx` | 동일 경로 | 원본 이벤트·모달·처리 흐름 유지, import 경로·공개 저장 키 조정 |
| `src/widgets/floating/ActiveSessionFAB.tsx` | 동일 경로 | 원본 전체 파일과 바이트 단위로 동일. import·주석·저장 키·표시·시간·복귀·UI 모두 보존 |
| `src/shared/ui/ConfirmModal.tsx`, `src/shared/ui/toast` | 동일 경로 | 원본 UI·동작 유지, 설명 주석 정리 |
| `src/entities/user/api` | 동일 경로·queries.ts | 사용자 조회와 매칭 관련 API·쿼리만 추출 |
| `src/app/providers.tsx` | 동일 경로 | Query·Jotai·Toast 중첩 유지, 서비스 초기화·FCM 제외 |

`ActiveSessionFABBoundary`, session barrel의 데이터 연결, `loadSessionForShell`, 가상 매칭 API와 범위 밖 화면 안내는 공개용 신규 코드입니다. floating barrel은 원본과 경계를 각각 export하고, AppShell에서 경계 이름을 명시합니다. [원본과 어댑터 차이](cases/APP_SHELL.md)를 참고합니다.

### 기존 데모 코드

- `scripts/mock-backend.mjs`: 가상 사용자, 정해진 실패·페이지 응답.
- `scripts/run-demo.mjs`: 로컬 모의 API와 Next.js 동시 실행·종료.
- `/demo/login`, `/api/[...path]`, `/api/demo/widget`: 재현용 쿠키·프록시·첫 실패 시나리오.
- 홈·가입 안내·비동기 경계 데모 화면과 CSS.
- `tests/community-feed.test.tsx`, `tests/community-ssr.smoke.mjs`: 축약한 공개 예제 검증.

기존 공개 저장소의 동기화 큐·브리지·제스처·useFunnel·낙관적 업데이트 파일은 유지했습니다. 공개 저장소의 추출 코드와 운영 코드를 동일한 완제품으로 보지 않도록 구분합니다.
