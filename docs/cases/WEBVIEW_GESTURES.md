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

일반 브라우저에는 ReactNativeWebView를 가짜로 설치하지 않습니다. 따라서 브라우저에서 네이티브 스크롤 제어가 검증된 것으로 보지 않습니다. iOS·Android의 제스처 충돌·당겨서 새로고침은 원본 앱에 연결한 실제 기기 검증이 필요합니다. 이 저장소는 네이티브 빌드 프로젝트 전체를 제공하지 않습니다.
