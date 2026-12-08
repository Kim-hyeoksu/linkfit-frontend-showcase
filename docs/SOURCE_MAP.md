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
- 완료 페이지는 원본 데이터 복원·요약·기록 UI를 사용합니다. 이번 범위에 없는 Lottie·근육 히트맵 import와 표시만 제외합니다.
- `index.ts`는 수록한 기능만 export합니다. `originalTypes.ts`는 동일한 원본 타입 파일을 다시 export해 중복 타입 정의를 피합니다.
- `ActiveSessionFABBoundary`는 기존 hydration 검증에 따라 마운트 후 원본 FAB를 표시합니다. 원본 파일을 재작성하지 않습니다.
- 홈·서비스 접근 링크·가상 서버 설정·범위 밖 메뉴 안내는 검토 편의를 위한 코드입니다.

## 기존 SSR·시각화 사례

커뮤니티는 원본 인증·요청별 QueryClient·CommunitySession → AppShell → HydrationBoundary 구성을 유지합니다. 공개용 사용자·게시글·댓글 DTO와 화면은 해당 사례를 검토할 범위로 축소돼 있습니다. 상세의 병렬 조회는 로더로 분리했습니다. 작성·답글 등 서비스 전체 기능은 포함하지 않습니다.

차트는 원본 Chart.js 구현을 기반으로 독립 실행 높이를 조정했습니다. AsyncBoundary·ErrorBoundary는 원본 로직을 유지하고 설명 주석을 정리했습니다. 가상 서버·쿠키 로그인·테스트 실행기는 운영 서버를 요구하지 않도록 구성했습니다.

원본에 없던 큐 보호·스토리지 예외 전파·재전송 중복 방지 등을 원본 기능으로 추가하지 않습니다. 테스트가 검증하는 시나리오와 모든 장애에서의 데이터 보존 보장을 구분합니다.
