# 차트·근육 히트맵·Lottie의 모듈 분리

별도 시각화 데모 대신 원본 운동 기록 목록·상세·완료 화면을 실행합니다.

## 읽기 순서

1. [운동 기록 목록](../../src/app/exercises/history/page.tsx) · [기록 상세](../../src/app/exercises/history/[exerciseId]/page.tsx)
2. [ExerciseHistoryChart](../../src/widgets/exercise/ui/ExerciseHistoryChart.tsx): 날짜 정렬·볼륨/1RM 데이터셋·Chart.js와 줌 플러그인.
3. [운동 완료 페이지](../../src/app/workout/sessions/[sessionId]/complete/page.tsx): 근육별 볼륨 계산·히트맵 표시·운동 종료 축하 애니메이션.
4. [MuscleHeatmap](../../src/widgets/exercise/ui/MuscleHeatmap.tsx): 근육 비율·강도를 SVG에 표시.
5. [LottiePlayer](../../src/shared/ui/LottiePlayer.tsx): dotLottie React 플레이어 동적 로딩.
6. [가상 기록](../../scripts/visualization-fixtures.mjs) · [계약 테스트](../../tests/visualization-fixtures.test.ts)

## 직접 확인

- `/visualization`은 `/exercises/history/1`로 이동합니다. 원본 차트의 wheel 확대, 기록 날짜 정렬, 운동 설정을 확인합니다.
- 상세 기록 리스트의 기록을 누르면 원본 완료 화면에서 해당 기록의 근육 히트맵을 확인합니다. 직접 진입은 `/workout/sessions/900/complete`입니다.
- `/workout/plans/101`에서 운동 시작 → 현재 세트 완료 → 운동 종료 → 기록 저장을 누르면 원본 Lottie 축하 애니메이션 이후 완료 화면을 표시합니다.
- 지난 기록을 열 때는 축하 애니메이션을 표시하지 않습니다. 원본의 종료 직후 흐름에서만 표시합니다.
- `/exercises/history/3`은 기록이 없는 상태입니다. `/exercises/history`에서 운동을 선택할 수 있습니다.

## 로딩 경계

차트는 기록 상세에서 직접 파일 경로로 dynamic import합니다. Chart.js·hammerjs·줌 플러그인은 브라우저에서 실행합니다.

히트맵은 완료 페이지에서 `widgets/exercise/ui/MuscleHeatmap`을 직접 dynamic import합니다. 원본 완료 페이지의 공통 widgets barrel 경로를 개별 경로로 바꿔 차트까지 연결되는 의존성을 피했습니다. 원본 UI·데이터 처리 로직은 유지합니다.

LottiePlayer는 원본의 dotLottie 동적 import를 유지합니다. SDK가 제공하는 setWasmUrl로 같은 출처의 WASM 경로만 지정합니다. [자산 준비 스크립트](../../scripts/prepare-lottie.mjs)가 설치 패키지의 WASM·라이선스를 dev/build/start에서 복사합니다. JSON은 원본 `public/lottie/check-circle.json`을 사용하고, 런타임에 외부 CDN을 요구하지 않습니다.

차트·히트맵·Lottie가 각각 필요한 화면에서 로드되는지 빌드의 react-loadable-manifest와 Network를 대조합니다. 공통 청크는 공유될 수 있으므로 각 컴포넌트와 라이브러리의 전용 청크를 구분합니다.

## 원본과 차이

차트·히트맵·운동 기록 목록·수정 모달·SwipeToDelete는 원본 파일 그대로입니다. 운동 기록 상세의 1번 종목에는 시각화 성능 개선 블로그 링크를 추가했습니다. 기존 차트의 공개용 인라인 높이 보완과 표시 버튼 데모는 제거했습니다.

완료 페이지는 히트맵 import 경로만 직접 모듈 경로로 바꿨습니다. LottiePlayer에는 로컬 WASM 경로 설정만 추가했습니다. 운영 원본은 수정하지 않았습니다. 완료 화면에서 이동하는 캘린더 전체는 범위 밖이므로 안내 화면으로 연결합니다.

## 실행 캡처

[차트](../images/visualization-chart.png) · [근육 히트맵](../images/visualization-heatmap.png) · [Lottie](../images/visualization-lottie.png)

## 검증 범위

단위 테스트는 가상 이력의 정렬·페이지·볼륨·1RM 계약을 확인합니다. HTTP 통합은 기록 API·로컬 WASM 유효성·라이선스·JSON을 확인합니다. 실제 차트 확대, SVG 색상, Lottie 프레임과 청크 요청은 프로덕션 Chrome에서 별도로 확인합니다.

가상 기록·볼륨·1RM은 화면 입력 데이터입니다. 운영 성과나 새로 측정한 성능 수치가 아닙니다. 동적 import가 있다는 이유만으로 번들 감소율을 주장하지 않습니다. 기존 성능 측정 자료는 포트폴리오에 연결된 기술 블로그에서 확인합니다.
