# 코드 수록 범위

실행하는 파일을 곧바로 읽습니다. 원본 전체를 따로 복사한 열람 폴더나 동일 기능을 재작성한 데모 화면은 두지 않습니다.

## 원본 그대로 실행

`linkfit-web`의 다음 파일은 내용 변경 없이 사용합니다.

- `widgets/plan/ui/PlanClient.tsx`: 실제 화면과 내부 드래그 항목.
- `widgets/plan/model/useSessionLogic.ts`, `usePlanLogic.ts`, `normalize.ts`.
- `entities/session/model/localSessionStorage.ts`, `sessionAtoms.ts`, `syncQueue.ts`, `types.ts`.
- `entities/exercise/ui/ExerciseCard.tsx`, `ExerciseList.tsx`, `Timer.tsx`, `ExerciseHistoryBottomSheet.tsx`, 운동 타입·API·쿼리.
- `features/session-control/api/syncSession.ts`, `deleteSession.ts`.
- `features/session/ui/SessionInitializer.tsx`, `SyncPromptModal.tsx`.
- `features/exercise/create-exercise/ui/CreateExerciseModal.tsx`.
- 플랜·세션·프로그램 API/타입·쿼리: 원본 훅의 의존성을 유지.
- `shared/utils/webview-bridge.ts`, `networkMonitor.ts`, `FormatTime.ts`, `shared/hooks/useDisablePullToRefresh.ts`.
- `shared/ui/Header.tsx`, `Modal.tsx`, `BottomSheet.tsx`, `widgets/floating/ActiveSessionFAB.tsx`.

`native/App.tsx`는 원본 React Native 진입점입니다. 웹 빌드에서는 import하지 않습니다. 이 저장소만으로 모바일 앱을 빌드할 수는 없습니다.

## 공개 실행을 위한 연결

- API 함수의 경로·요청·응답 처리는 유지하고, `scripts/workout-backend.mjs`가 원본 `/api/plans`, `/api/exercises`, `/api/sessions` 계약에 맞춘 가상 응답을 제공합니다. 프록시 `src/app/api/[...path]/route.ts`는 허용한 경로만 로컬 서버로 전달합니다.
- `src/app/providers.tsx`에서 원본 SessionInitializer·SyncPromptModal을 연결합니다. FCM 초기화는 제외합니다.
- `src/app/workout/plans/[planId]/page.tsx`는 원본 일반 운동 페이지를 사용하며, 미수록 `SimpleRecordClient`의 간편 기록 모드 분기를 제외합니다. 저장된 세션의 SSR 재진입에서 hydration 불일치를 재현해, 페이지 진입점에서 마운트 후 원본 화면을 표시합니다. 화면·세션 훅 자체는 변경하지 않습니다.
- 완료 페이지는 원본 Lottie·근육 히트맵을 포함한 전체 화면을 사용합니다. 히트맵 import만 공통 barrel에서 개별 파일 경로로 바꿨습니다.
- `index.ts`는 수록한 기능만 export합니다. `originalTypes.ts`는 동일한 원본 타입 파일을 다시 export해 중복 타입 정의를 피합니다.
- `ActiveSessionFABBoundary`는 기존 hydration 검증에 따라 마운트 후 원본 FAB를 표시합니다. 원본 파일을 재작성하지 않습니다.
- 홈·서비스 접근 링크·가상 서버 설정·범위 밖 메뉴 안내는 검토 편의를 위한 코드입니다.

## 원본 커뮤니티 통합

커뮤니티 페이지·목록·상세·댓글 스레드·포맷터와 entities/community의 API·쿼리·DTO를 연결했습니다. 원본 25개 파일 중 아래 두 파일의 삭제 수량 처리만 보정했습니다. 그 외 23개 파일은 원본과 바이트 단위로 동일합니다.

- `app/community/[id]/CommunityDetail.tsx`: 최상위 댓글 페이지의 totalElements와 답글 포함 게시글 commentCount를 나눠 갱신.
- `app/community/[id]/_components/utils/commentHelpers.ts`: 부모 삭제 시 미로딩 답글 수 반영.

보정은 실제 백엔드 조회 계약과 두 개의 실패하는 회귀 테스트를 근거로 적용했습니다. 운영 원본은 수정하지 않았습니다. 상세한 근거는 [SSR 사례](cases/COMMUNITY_SSR.md)를 참고합니다.

`scripts/community-backend.mjs`는 사용자별 가상 게시글·좋아요·댓글·답글·삭제·권한 응답을 제공합니다. 서버·클라이언트 모두 원본 queryKeys를 사용합니다. 별도 feed/detail 쿼리와 낙관적 업데이트 구현은 제거했습니다. 사용자 DTO에는 원본 상세 화면이 읽는 profileImage 필드를 추가했습니다. 아바타는 원본의 로컬 앱 아이콘을 가상 데이터로 제공합니다.

원본 목록·상세의 좋아요가 같은 queries.ts에 있어 선반영·실패 복원도 함께 연결했습니다. AppShell의 CommunityMockControls는 커뮤니티 목록·상세 안에서 지연·503을 재현하는 설정 패널입니다. 원본 화면·쿼리 파일에는 도구를 삽입하지 않습니다. 게시글 작성·수정 페이지 전체는 이 단계의 범위 밖이며 안내 화면으로 연결합니다.

## 시각화 사례

차트·운동 기록 목록·운동 수정 모달·SwipeToDelete는 원본 파일 그대로 실행합니다. 운동 기록 상세의 1번 종목에 기술 블로그 링크를 추가했습니다. 기존 차트의 인라인 높이 보완과 별도 표시 버튼 예제는 제거했습니다. scripts/visualization-fixtures.mjs가 최근 12개 가상 완료 기록과 원본 운동별 이력 응답을 제공합니다. MuscleHeatmap과 애니메이션 JSON도 원본 그대로 사용합니다. LottiePlayer에는 외부 CDN 대신 설치 패키지의 로컬 WASM 경로 설정만 추가했습니다. scripts/prepare-lottie.mjs가 dev/build/start에서 WASM과 라이선스를 생성하며, 생성 파일은 Git에서 제외합니다. AsyncBoundary·ErrorBoundary는 원본 로직을 유지하고 설명 주석을 정리했습니다. 가상 서버·쿠키 로그인·테스트 실행기는 운영 서버를 요구하지 않도록 구성했습니다.

원본에 없던 큐 보호·스토리지 예외 전파·재전송 중복 방지 등을 원본 기능으로 추가하지 않습니다. 테스트가 검증하는 시나리오와 모든 장애에서의 데이터 보존 보장을 구분합니다.

## Live Activity 네이티브 경로

native/App.tsx에 더해 RN 래퍼, Swift 모듈·Objective-C 노출 선언, 활성 WorkoutAttributes, AppDelegate, 실제 WidgetBundle·Live Activity 위젯을 원본 그대로 수록했습니다. 전체 목록과 미수록 의존성은 [native/README](../native/README.md), 경로·타입 단위·기기 검증 한계는 [Live Activity 설명](cases/LIVE_ACTIVITY.md)에 정리했습니다. root 웹 런타임에 네이티브 모킹은 추가하지 않습니다. 테스트에서만 react-native를 경계 모킹하고 원본 래퍼를 직접 호출합니다.

## 신체 기록 삭제

목록·기간 필터·차트·스와이프 삭제와 확인 UI는 운영 신체 기록 화면에서 가져왔습니다. 쇼케이스에서는 헤더 돌아가기 목적지를 낙관적 업데이트 안내 페이지로 지정하고, 기록 추가 버튼을 빼고 가상 응답 안내를 추가했습니다. 차트와 조회·삭제 API 함수는 원본 파일을 사용합니다. 삭제 훅에서는 원본 API의 `false` 결과를 예외로 바꿔 실패 시 스냅샷 복원이 실행되도록 조정했습니다. API는 사용자별 메모리 가상 데이터에 연결합니다. [실행·테스트 안내](cases/OPTIMISTIC_LIKE.md).
