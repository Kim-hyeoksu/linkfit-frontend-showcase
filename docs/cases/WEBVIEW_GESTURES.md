# 원본 운동 화면의 웹뷰 제스처

별도 제스처 데모를 두지 않고 실제 운동 화면에서 드래그를 확인합니다.

## 읽기 순서

1. [PlanClient](../../src/widgets/plan/ui/PlanClient.tsx) 내부 `ReorderableExerciseItem`: 실제 Reorder.Item·핸들·드래그 시작/종료.
2. [ExerciseCard](../../src/entities/exercise/ui/ExerciseCard.tsx): 카드 펼침·핸들·클릭 억제.
3. [webview-bridge](../../src/shared/utils/webview-bridge.ts): 원본 메시지·요청/응답·타임아웃.
4. [native/App.tsx](../../native/App.tsx): 원본 네이티브 메시지 수신·ScrollView·RefreshControl 제어.

## 확인

홈의 02번은 `/webview-integration`으로 연결됩니다. ‘카드 드래그 체험’을 선택하면 원본 운동 화면으로 이동합니다. [안내 화면 코드](../../src/app/webview-integration/page.tsx).

`/workout/plans/101`에서 ‘수정’ 또는 ‘운동 시작’ 후 접힌 카드의 핸들을 끌어 순서를 바꿉니다. 펼쳐진 카드의 핸들은 카드 제목 옆 화살표를 눌러 접으면 표시됩니다. 드래그 이후 카드 클릭과 입력이 어떻게 처리되는지 확인합니다. 원본은 실제 onDragStart에서 DRAG_START를 보내고 종료 시 DRAG_END를 보냅니다. 이전 예제의 pointerdown 선행 전송·이탈 시 추가 해제 로직은 제거했습니다.

[브리지 테스트](../../tests/webview-bridge.test.ts)는 메시지 계약·요청 응답·타임아웃·구독 해제를 검증합니다. 실제 드래그는 프로덕션 Chrome에서도 별도로 확인합니다.

**브라우저 체험 범위**는 카드 순서 변경과 드래그 직후 클릭 억제입니다. 앱의 스크롤과 당겨서 새로고침 동작은 실제 기기에서 확인합니다.

**블로그의 Android 구현**은 드래그 시작 메시지보다 먼저 시작할 수 있는 새로고침 제스처를 `ACTION_DOWN`에서 제어합니다. 첫 터치가 드래그 핸들 영역에 있으면 당겨서 새로고침을 막습니다. 이 처리는 쇼케이스에 수록되어 있지 않습니다. [웹뷰 제스처 블로그](https://velog.io/@rlagurtn1/React-Native-WebView%EC%97%90%EC%84%9C-%EC%B9%B4%EB%93%9C-%EB%93%9C%EB%9E%98%EA%B7%B8%EC%99%80-%EB%8B%B9%EA%B2%A8%EC%84%9C-%EC%83%88%EB%A1%9C%EA%B3%A0%EC%B9%A8%EC%9D%B4-%EC%B6%A9%EB%8F%8C%ED%95%98%EB%8A%94-%EB%AC%B8%EC%A0%9C-%ED%95%B4%EA%B2%B0%ED%95%98%EA%B8%B0).
