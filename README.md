# Linkfit Frontend Showcase

운동 기록·루틴 관리와 피트니스 커뮤니티 서비스 **Linkfit**의 프론트엔드 구현을 확인하는 저장소입니다.

**운영 서비스:** [App Store](https://apps.apple.com/kr/app/%EB%A7%81%ED%81%AC%ED%95%8F/id6769776257) · [Google Play](https://play.google.com/store/apps/details?id=com.link_fit.app) · [웹에서 이용하기](https://linkfit-web-1qpi.vercel.app/login)

**원본 운동·커뮤니티 화면과 훅을 바탕으로 예제를 구성하고, API 응답은 로컬 가상 서버에서 제공합니다.** 원본 열람본과 별도 데모 구현을 중복 보관하지 않습니다. 실제 계정·운영 서버·운영 환경 파일은 필요하지 않습니다. 수록 범위와 일부 조정 사항은 [SOURCE_MAP](docs/SOURCE_MAP.md)에 정리했습니다.

실행 화면: [원본 운동 기록](docs/images/sessions.png) · [커뮤니티](docs/images/community-detail.png) · [차트](docs/images/visualization-chart.png) · [히트맵](docs/images/visualization-heatmap.png) · [Lottie](docs/images/visualization-lottie.png)

## 포트폴리오 주요 사례

홈의 주요 카드 01~05는 포트폴리오의 링크핏 사례 순서와 같습니다. 02는 웹뷰 제스처와 iOS Live Activity의 전용 안내로 연결되며, 03은 낙관적 업데이트 안내에서 좋아요·운동 삭제·신체 기록 삭제를 선택하고, 04는 SSR 로그인 안내에서 일반 회원 A와 트레이너 B를 비교합니다. 좋아요와 SSR은 커뮤니티 구현을 함께 사용합니다.

| 순서·사례 | 읽기 순서 | 확인 자료 |
| --- | --- | --- |
| **01 운동 기록의 로컬 저장·복원과 일괄 동기화** | [PlanClient](src/widgets/plan/ui/PlanClient.tsx) → [useSessionLogic](src/widgets/plan/model/useSessionLogic.ts) → [로컬 저장](src/entities/session/model/localSessionStorage.ts) → [동기화 API](src/features/session-control/api/syncSession.ts) · [실패 큐](src/entities/session/model/syncQueue.ts) | [훅 테스트](tests/session-workflow.test.tsx) · [전송 테스트](tests/session-sync-request.test.ts) · [큐 테스트](tests/sync-queue.test.ts) · [설명](docs/cases/SESSION_SYNC.md) |
| **02 웹뷰 상호작용과 상태 연동** · [안내 화면](src/app/webview-integration/page.tsx) | [PlanClient의 드래그](src/widgets/plan/ui/PlanClient.tsx) · [ExerciseCard](src/entities/exercise/ui/ExerciseCard.tsx) → [브리지](src/shared/utils/webview-bridge.ts) → [RN 수신](native/App.tsx) → [Swift 모듈](native/ios/FirstProject/LiveActivityManager.swift) · [위젯](native/ios/WorkoutWidget/WorkoutWidgetLiveActivity.swift) | [브리지 테스트](tests/webview-bridge.test.ts) · [RN 래퍼 테스트](tests/live-activity.test.ts) · [제스처 설명](docs/cases/WEBVIEW_GESTURES.md) · [Live Activity 설명](docs/cases/LIVE_ACTIVITY.md) |
| **03 좋아요·삭제의 낙관적 업데이트** | [좋아요 훅](src/entities/community/api/queries.ts) · [운동 삭제 훅](src/entities/exercise/api/queries.ts) · [신체 기록 화면](src/app/body-metrics/history/page.tsx) · [신체 기록 훅](src/entities/user/api/queries.ts) | [좋아요 테스트](tests/optimistic-update.test.tsx) · [운동 삭제 테스트](tests/exercise-delete.test.tsx) · [신체 기록 삭제 테스트](tests/body-metric-delete.test.tsx) · [설명](docs/cases/OPTIMISTIC_LIKE.md) |
| **04 커뮤니티 목록·상세 SSR과 Hydration** | [목록 페이지](src/app/community/page.tsx) · [상세 페이지](src/app/community/[id]/page.tsx) → [서버 조회](src/entities/community/api/getPostDetail.server.ts) → [CommunitySession](src/features/auth/ui/CommunitySession.tsx) · [AppShell](src/widgets/app-shell/ui/AppShell.tsx) | [서버 테스트](tests/community-detail-server.test.ts) · [캐시 테스트](tests/community-detail.test.tsx) · [HTTP 통합 검사](tests/community-ssr.smoke.mjs) · [SSR 설명](docs/cases/COMMUNITY_SSR.md) · [공통 UI 설명](docs/cases/APP_SHELL.md) |
| **05 시각화 모듈 분리와 초기 리소스 개선** | [원본 상세의 dynamic import](src/app/exercises/history/[exerciseId]/page.tsx) → [차트](src/widgets/exercise/ui/ExerciseHistoryChart.tsx) · [완료 페이지](src/app/workout/sessions/[sessionId]/complete/page.tsx) → [히트맵](src/widgets/exercise/ui/MuscleHeatmap.tsx) · [Lottie](src/shared/ui/LottiePlayer.tsx) | [기록 데이터 테스트](tests/visualization-fixtures.test.ts) · [설명](docs/cases/VISUALIZATION.md) |

실행 없이 설명 → 화면·훅 → 테스트 순서로 읽어도 됩니다. 성능 수치의 측정 자료는 포트폴리오에 연결된 기술 블로그를 참고합니다.

## 추가 사례

포트폴리오 주요 5개 사례와 별도로 제공하는 공통 구현입니다. 기존 오류 복구 예제의 경로와 동작은 유지합니다.

| 추가 사례 | 코드·확인 자료 |
| --- | --- |
| 페이지 일부의 오류 격리·재시도 | [실행 화면](src/app/async-boundary/page.tsx) · [AsyncBoundary](src/shared/ui/AsyncBoundary.tsx) · [복구 테스트](tests/async-boundary.test.tsx) · [설명](docs/cases/ASYNC_BOUNDARY.md) |
| 401 토큰 갱신 요청 조정 | [axios](src/shared/api/axios.ts) · [테스트](tests/token-refresh.test.ts) |
| useFunnel | [훅](src/shared/hooks/useFunnel.tsx) · [테스트](tests/use-funnel.test.tsx) |

오류 복구 사례의 ‘위젯’은 페이지 안의 데이터 표시 영역이며 iOS Live Activity와는 별개입니다.

## 직접 실행

Node.js **20.19 이상**이 필요합니다. Lottie의 WASM·라이선스는 설치 패키지에서 dev/build/start 시 자동 준비합니다.

```bash
npm ci
npm run dev
```

**[http://127.0.0.1:3000](http://127.0.0.1:3000)**에 접속합니다. 가상 서버와 Next.js가 함께 실행되고 `Ctrl+C`로 함께 종료됩니다. 포트 변경 예: `PORT=3100 npm run dev`.

| 경로 | 확인 순서 |
| --- | --- |
| `/` | 앱·웹 링크, 사례 선택, ‘가상 서버 설정’에서 세션 저장 실패 켜기·끄기 |
| `/workout/plans/101` | 원본 화면의 운동 시작 → 입력·완료·세트 추가/삭제 → 새로고침 → 운동 종료·기록 저장 |
| `/webview-integration` | 웹뷰 제스처의 브라우저 체험, 앱의 스크롤 제어, iPhone Live Activity 확인 방법 |
| 같은 운동 화면의 수정 모드 | 운동 추가·필터·운동 생성·기본값 변경·드래그 순서 변경·수정 저장 |
| `/login` → `/community` → 게시글 | 일반 회원 A·트레이너 B 로그인, SSR·역할별 메뉴·무한 스크롤·좋아요·댓글·답글·삭제 |
| `/visualization` → `/exercises/history/1` | 원본 운동 기록 화면의 차트·줌·정렬·설정 확인 |
| `/exercises/history` | 운동 종목 관리에서 직접 추가한 운동의 삭제를 확인하거나 기록을 엽니다. 3번 운동은 빈 기록 상태 |
| `/workout/sessions/900/complete` | 가상 완료 기록의 근육 히트맵. Lottie는 실제 운동 종료 흐름에서 확인 |
| `/optimistic-update` | 좋아요·운동 삭제·신체 기록 삭제 예제를 선택. 신체 기록의 2026-01-08 항목으로 실패 후 복원 확인 |
| `/async-boundary` | 추가 사례: 첫 요청 실패 후 해당 데이터 영역만 재시도 |

이전 `/sessions`·`/gestures` 주소는 원본 운동 화면으로 이동합니다. 실제 운동 기록과 드래그는 같은 원본 화면에 있습니다.

### 커뮤니티에서 확인하는 역할별 동작

`/login`에서 일반 회원 A 또는 트레이너 B를 선택합니다. A·B별 가상 게시글은 서버 데이터 격리를 구분하기 위한 예시입니다. B에는 회원관리 메뉴가 표시되며, 로그인 페이지의 ‘트레이너 매칭 모달 예제’에서 수락·회원 정보 저장·거절을 확인할 수 있습니다. `/workout/plans/101`에서 운동을 시작하고 커뮤니티로 이동하면 RUNNING 버튼으로 진행 중인 운동에 복귀합니다.

- SSR 페이지는 서버에서 인증과 첫 데이터를 준비합니다.
- CommunitySession은 전달받은 사용자 정보를 클라이언트 상태에 연결하고 사용자별 캐시를 관리합니다.
- AppShell은 커뮤니티 목록·상세에서 게시글·댓글 영역을 감싸고 하단 메뉴·매칭 모달·운동 복귀 UI를 배치합니다.

최초 진입에서 `/api/users/me` 추가 호출을 억제하는 것은 사용자 정보 재사용의 결과입니다. A·B 버튼은 페이지 전체를 이동하므로 같은 화면에서의 계정 전환 시 캐시 정리는 별도 테스트로 확인합니다. [구조·확인 순서·수록 범위](docs/cases/APP_SHELL.md).

### 좋아요 선반영·실패 복원

가상 사용자로 로그인한 뒤 커뮤니티 목록·상세 하단의 ‘좋아요 재현 설정’에서 **좋아요 응답 1초 지연**과 **좋아요 실패 시뮬레이션**을 켜고 끌 수 있습니다. 커뮤니티의 실제 하트 UI에서 응답 전 선반영·실패 후 복원을 확인합니다. 고정 지연은 재현용이며 운영 성능 수치가 아닙니다. [구현과 확인 순서](docs/cases/OPTIMISTIC_LIKE.md).

### 실패·재전송 확인

1. 홈의 **가상 서버 설정**에서 세션 저장 실패를 켭니다.
2. 운동을 시작하고 세트를 기록한 뒤 **운동 종료 → 기록 저장**을 누릅니다.
3. 브라우저 저장소의 `sync_queue`에 완료 기록이 보관되는지 확인합니다.
4. 홈에서 실패를 끄고 브라우저의 Offline → Online 전환으로 재전송을 확인합니다. 가상 사용자로 로그인했다면 미전송 안내에서도 수동 동기화할 수 있습니다.

원본의 `local_session_data`, `sessionState`, `sessionReturnUrl`, `sync_queue` 키를 사용합니다. 편집은 로컬에 저장되지만, 운동 추가 시 ‘플랜에도 반영’ 옵션 등은 플랜 API를 호출할 수 있습니다. **모든 편집에서 요청이 없거나 종료 시 전체 요청이 단 한 번이라는 의미는 아닙니다.** Network의 `/api/sessions/sync`와 `/api/plans/101`을 구분해 확인합니다.

## 검증

```bash
npm test
npm run type-check
npm run build
npm run test:ssr
```

테스트는 실제 세션 훅·큐·브리지, 커뮤니티 캐시, 삭제 선반영과 실패 복원을 검증합니다. `test:ssr`는 빌드된 앱과 가상 서버를 함께 실행해 커뮤니티 SSR, 운동·신체 기록 API, 시각화 자산을 확인합니다. 기본 3175 포트는 `SSR_TEST_PORT`로 변경합니다. 프로덕션 실행은 빌드 후 `npm start`입니다.

브라우저에서는 운동 기록, 카드 순서 변경, 드래그 직후 클릭 억제를 체험할 수 있습니다. 블로그의 Android `ACTION_DOWN` 처리는 드래그 시작 메시지가 도착하기 전에 핸들 위의 첫 터치를 감지해 당겨서 새로고침을 막는 구현입니다. 이 처리는 쇼케이스에 수록되어 있지 않으며, 네이티브 스크롤 제어와 Live Activity는 실제 앱과 기기에서 확인합니다. [웹뷰 제스처 블로그](https://velog.io/@rlagurtn1/React-Native-WebView%EC%97%90%EC%84%9C-%EC%B9%B4%EB%93%9C-%EB%93%9C%EB%9E%98%EA%B7%B8%EC%99%80-%EB%8B%B9%EA%B2%A8%EC%84%9C-%EC%83%88%EB%A1%9C%EA%B3%A0%EC%B9%A8%EC%9D%B4-%EC%B6%A9%EB%8F%8C%ED%95%98%EB%8A%94-%EB%AC%B8%EC%A0%9C-%ED%95%B4%EA%B2%B0%ED%95%98%EA%B8%B0). 네이티브 수신 코드는 [native/App.tsx](native/App.tsx)에 있으며, 이 저장소는 모바일 빌드 프로젝트 전체를 제공하지 않습니다. 브라우저에서 네이티브 브리지 부재 로그가 나올 수 있습니다.

가상 서버 데이터는 프로세스 메모리에 있으며 재시작 시 초기화됩니다. 실제 계정·DB·푸시 전송과 분리돼 있습니다. 커뮤니티 목록·상세는 원본 화면·쿼리를 사용하며, 게시글 작성·수정은 안내 화면입니다. 댓글 삭제 수량을 보정한 두 파일은 SOURCE_MAP에 명시했습니다. 차트·히트맵·Lottie는 원본 기록/완료 화면에 연결했습니다. 캘린더 등 서비스 전체를 이식한 것은 아닙니다. 성능 측정 자료는 포트폴리오의 각 기술 블로그 링크를 참고합니다.

[스토어 배지 출처](public/badges/README.md) · [Lottie WASM·라이선스 안내](public/wasm/README.md)

네이티브 코드의 SDK 검사(macOS·Xcode 필요): `npm run check:native`. 위젯 타입 검사·Swift 연결부 구문 검사만 수행하며, 실제 기기에서의 동작 확인은 [Live Activity 문서](docs/cases/LIVE_ACTIVITY.md)를 참고합니다.
