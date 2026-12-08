# Linkfit Frontend Showcase

운동 기록·루틴 관리와 피트니스 커뮤니티를 제공하는 **Linkfit**의 프론트엔드 핵심 구현을 살펴보는 저장소입니다. 실제 서비스 코드에서 추출한 부분과 공개용 재현 코드를 함께 제공합니다.

**운영 서비스:** [App Store](https://apps.apple.com/kr/app/%EB%A7%81%ED%81%AC%ED%95%8F/id6769776257) · [Google Play](https://play.google.com/store/apps/details?id=com.link_fit.app) · [웹에서 이용하기](https://linkfit-web-1qpi.vercel.app/login)

아래 화면과 실행 예제는 **가상 데이터·로컬 모의 API**를 사용합니다. 실제 계정이나 앱 설치 없이 구현을 검토할 수 있으며, 운영 서버에는 연결하지 않습니다. 공개 코드의 출처·변경 범위는 [SOURCE_MAP](docs/SOURCE_MAP.md)에 구분했습니다.

## 실행하지 않고 먼저 살펴보기

| 운동 기록 편집·복원 | 게시글·댓글 SSR | 웹뷰 제스처 |
| --- | --- | --- |
| <img src="docs/images/sessions.png" alt="가상 운동 기록의 세트 입력·완료 화면" width="180" /> | <img src="docs/images/community-detail.png" alt="서버에서 렌더링한 가상 게시글과 댓글" width="180" /> | <img src="docs/images/gestures.png" alt="원본 운동 카드와 오른쪽 드래그 핸들" width="180" /> |

쇼케이스의 실제 실행 화면입니다. 웹뷰 화면은 브라우저 예제이며 실제 iOS·Android 제스처 검증 자료와 구분합니다. [앱 다운로드 링크가 있는 루트 화면](docs/images/home.png)도 볼 수 있습니다.

## 관심 있는 사례부터 읽기

| 사례·확인할 설계 | 핵심 코드 | 검증·상세 설명 |
| --- | --- | --- |
| **운동 기록 보존:** 편집은 로컬에 저장하고 종료할 때 전송. 삭제 항목 제외, 실패 기록 보관·재시도 | [로컬 저장](src/entities/session/model/localSessionStorage.ts) → [종료 처리](src/features/session-control/model/finishSession.ts) → [재전송 큐](src/entities/session/model/syncQueue.ts) · [원본 FAB 전체](src/widgets/floating/ActiveSessionFAB.tsx) | [워크플로 테스트](tests/session-workflow.test.ts) · [설명](docs/cases/SESSION_SYNC.md) |
| **목록·상세 SSR:** 서버 인증 후 첫 HTML에 데이터 포함. 상세·댓글 병렬 조회, 초기 중복 조회 방지 | [목록 페이지](src/app/community/page.tsx) · [상세 페이지](src/app/community/[id]/page.tsx) → [병렬 로더](src/entities/community/api/getPostDetail.server.ts) → [클라이언트 쿼리](src/entities/community/api/detailQueries.ts) | [병렬 조회 테스트](tests/community-detail-server.test.ts) · [캐시 테스트](tests/community-detail.test.tsx) · [설명](docs/cases/COMMUNITY_SSR.md) |
| **웹·네이티브 경계:** 드래그 후 클릭 억제와 시작·종료 메시지, 네이티브 스크롤 제어 조건 | [드래그 연결](src/widgets/plan/ui/ReorderableExerciseItem.tsx) → [메시지 정책](src/shared/webview/gesturePolicy.ts) → [React Native 수신부](native/gesture-shell/GestureWebView.tsx) | [컴포넌트 테스트](tests/gesture-card.test.tsx) · [설명](docs/cases/WEBVIEW_GESTURES.md) |
| **시각화 모듈 분리:** 화면과 Chart.js·브라우저 전용 플러그인의 의존성 분리 | [dynamic import](src/app/visualization/page.tsx) → [실제 차트 컴포넌트](src/widgets/exercise/ui/ExerciseHistoryChart.tsx) | [코드·확인 순서](docs/cases/VISUALIZATION.md) |
| **위젯 단위 오류 복구:** Suspense·ErrorBoundary·Query 재시도 연결 | [AsyncBoundary](src/shared/ui/AsyncBoundary.tsx) → [사용 화면](src/app/async-boundary/page.tsx) | [테스트](tests/async-boundary.test.tsx) · [설명](docs/cases/ASYNC_BOUNDARY.md) |

추가 코드: [401 갱신 요청 조정](src/shared/api/axios.ts) · [좋아요 낙관적 업데이트](src/entities/community/api/optimisticLike.ts) · [useFunnel](src/shared/hooks/useFunnel.tsx). 이 파일들은 독립 코드·테스트 사례이며 위 실행 화면에 모든 기능이 연결된 것은 아닙니다.

## 원본 AppShell 구조 확인

커뮤니티 목록·상세는 원본과 같이 **CommunitySession → AppShell → HydrationBoundary**로 연결합니다. AppShell 안에는 진행 중 운동 FAB·역할별 BottomNavBar·Suspense 안의 GlobalMatchingModal이 있습니다.

[CommunitySession](src/features/auth/ui/CommunitySession.tsx) → [AppShell](src/widgets/app-shell/ui/AppShell.tsx) → [GlobalMatchingModal](src/features/matching/ui/GlobalMatchingModal.tsx) · [경계·어댑터 설명](docs/cases/APP_SHELL.md) · [검증](tests/community-session.test.tsx)

서버에서 초기화한 사용자 캐시를 매칭 모달이 재사용하는지, 사용자 변경 시 Jotai·부모 캐시·메모리 토큰을 동기화하는지 살펴볼 수 있습니다. 원본의 인증·캐시 구조를 유지하고, 운영 API와 스토리지 연결은 공개용 어댑터로 구분합니다. FAB는 원본 전체 파일을 사용하며, AppShell이 호출하는 SSR 경계는 이름으로 명시했습니다.

### ActiveSessionFAB 전체 코드

[원본 전체 파일](src/widgets/floating/ActiveSessionFAB.tsx)은 `linkfit-web`과 바이트 단위로 동일합니다. 표시 조건·경과 시간 갱신·타이머 정리·atom → localStorage → planId 복귀 우선순위와 JSX·스타일을 모두 포함합니다.

실행 연결은 [AppShell](src/widgets/app-shell/ui/AppShell.tsx) → [공개용 마운트 경계](src/widgets/floating/ActiveSessionFABBoundary.tsx) → 원본 FAB입니다. [floating/index.ts](src/widgets/floating/index.ts)는 두 컴포넌트를 각자 이름으로 export하며 서로 바꿔 내보내지 않습니다. 원본의 session import는 [데이터 연결부](src/entities/session/index.ts)를 통해 공개 예제 저장소를 읽습니다. [원본·어댑터 차이](docs/cases/APP_SHELL.md#activesessionfab-원본-전체와-실행-경계)를 참고합니다.

## 직접 실행하기

Node.js **20.19 이상**이 필요합니다. 운영 환경 변수나 실제 로그인이 필요하지 않습니다.

```bash
npm ci
npm run dev
```

**[http://127.0.0.1:3000](http://127.0.0.1:3000)**에서 시작합니다. 모의 백엔드와 Next.js가 함께 실행되고 `Ctrl+C`로 함께 종료됩니다. 포트 변경 예: `PORT=3100 npm run dev`.

| 경로 | 확인 순서 |
| --- | --- |
| `/` | 실제 앱 다운로드·운영 웹 접근, 공개 예제 선택 |
| `/sessions` | 운동 시작 → 값 편집·완료·삭제 → 새로고침 → 종료. 구현 확인 도구에서 실패·재전송 시도 |
| `/login` → `/community` → 게시글 선택 | A·B 사용자 선택 → 첫 목록 → 상세·댓글 → 댓글만 새로고침 |
| `/community/100` | 로그인 후 직접 진입해 상세·댓글의 최초 HTML과 브라우저 API 요청 확인 |
| `/gestures` | 오른쪽 핸들로 순서 변경 → 드래그 후 클릭 억제 확인 → 구현 확인 도구에서 메시지 확인 |
| `/async-boundary` | 첫 요청 실패 → 다시 시도 → 실패한 위젯 복구 |
| `/visualization` | 차트 열기 → 모듈 로딩·차트·줌 동작 확인 |

SSR 캐시는 두 층으로 구분합니다. **서버 HTTP와 개인화 HTML은 `no-store`**, **브라우저 Query 캐시는 30초 `staleTime`**으로 초기 데이터를 재사용합니다. 요청별 서버 QueryClient와 사용자별 Provider를 사용합니다. A·B 전환은 전체 페이지 이동을 통해 재현합니다.

## 검증

```bash
npm test
npm run type-check
npm run build
npm run test:ssr
```

- 단위·컴포넌트 테스트: 편집·복원·실패 처리, 병렬 요청 시작, 하이드레이션 재사용, 댓글만 갱신·오류 복구. AppShell 초기 사용자 조회 재사용·이전 사용자 캐시 정리·모달 연계·FAB hydration도 검증.
- `test:ssr`: 빌드된 앱과 로컬 모의 백엔드로 목록·상세·댓글 HTML, 같은 상세 URL의 A → B → A 격리, 토큰 비노출, 404·인증·장애 분기 확인. 기본 3175 포트는 `SSR_TEST_PORT`로 변경합니다.
- 프로덕션 브라우저 확인: 목록→상세 이동 시 초기 조회 API 중복 없음, 댓글만 갱신, 계정 전환, 원본 카드 상호작용, 스토어 배지·링크, 모바일 배치.

프로덕션 실행은 `npm run build` 후 `npm start`입니다. 개발 서버에서 스타일이 적용되지 않을 때는 서버 재시작과 개발 캐시를 확인합니다. `localhost`에 다른 프로젝트가 실행 중일 수 있으므로 표시된 `127.0.0.1` 주소를 사용합니다.

## 원본과 공개 예제의 경계

- `ExerciseCard`·`Header`·전역 CSS는 원본 코드와 클래스를 사용하며, 로컬 데이터 연결은 어댑터로 분리했습니다.
- SSR은 최근 추가한 기술 검증 사례입니다. 이 저장소의 검증이 운영 성능 개선율을 의미하지 않습니다. 성능 측정 자료는 포트폴리오의 해당 블로그에서 별도로 설명합니다.
- 상세 예제는 게시글·댓글 조회만 제공합니다. 원본의 작성·삭제·좋아요·답글 기능 전체를 옮기지 않았습니다.
- React Native 수신부는 추출한 컴포넌트입니다. 이 저장소만으로 모바일 앱을 빌드하거나 실제 OS 제스처를 검증할 수는 없습니다.
- 테스트는 정해진 시나리오를 검증합니다. 모든 장애에서의 데이터 보존이나 무중단·0ms 반응을 보장하는 자료는 아닙니다.
- [스토어 배지 출처](public/badges/README.md)는 코드 라이선스와 별도로 명시했습니다.

김혁수 · Linkfit Frontend
