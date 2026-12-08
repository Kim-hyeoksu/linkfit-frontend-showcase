# 원본 운동 기록 화면과 동기화

별도 운동 데모 대신 실제 `PlanClient`와 `useSessionLogic`을 실행합니다.

## 읽기 순서

1. [PlanClient](../../src/widgets/plan/ui/PlanClient.tsx): 실제 입력·세트 완료·추가/삭제·종료 확인 UI.
2. [useSessionLogic](../../src/widgets/plan/model/useSessionLogic.ts): 플랜별 복원·임시 ID·휴식·편집·종료·폐기.
3. [localSessionStorage](../../src/entities/session/model/localSessionStorage.ts): 원본 데이터 저장·변경.
4. [syncSession](../../src/features/session-control/api/syncSession.ts): 삭제 항목을 제외한 요청 생성과 전송.
5. [syncQueue](../../src/entities/session/model/syncQueue.ts): 최신 실패 기록 보관·7일 만료·재전송.
6. [SessionInitializer](../../src/features/session/ui/SessionInitializer.tsx) · [SyncPromptModal](../../src/features/session/ui/SyncPromptModal.tsx): 복원 확인·온라인 및 수동 재전송.

## 실행

`/workout/plans/101`에서 운동을 시작하고 무게·횟수·완료 상태를 바꾼 뒤 새로고침합니다. 저장된 기록과 휴식 상태를 복원합니다. 종료 시 확인 창의 ‘기록 저장’을 누르면 원본 동기화 API를 호출하고 플랜에도 변경 사항을 반영합니다.

실패 시나리오는 홈의 ‘가상 서버 설정’에서 켭니다. 종료 후 `sync_queue`에 기록이 들어가는지 확인하고, 실패 설정을 끈 뒤 브라우저 Online 이벤트 또는 로그인 사용자 미전송 안내로 재전송합니다.

원본 저장 키는 `local_session_data`, `sessionState`, `sessionReturnUrl`, `sync_queue`입니다. 편집 단계에서도 ‘플랜에도 반영’하는 운동 추가는 플랜 API를 호출할 수 있습니다. 세션 저장 `/api/sessions/sync`와 플랜 반영 `/api/plans/101`을 구분합니다.

## 검증과 한계

[실제 훅 테스트](../../tests/session-workflow.test.tsx)는 원본 훅의 편집·재진입 복원·종료·캐시 무효화·실패 큐 이동을 확인합니다. [큐 테스트](../../tests/sync-queue.test.ts)는 최신 1개 보관·전송 실패 횟수·성공 정리·만료를 확인합니다.

스토리지 예외 처리·최신 큐 하나 보관 등 원본의 정책을 유지합니다. 여러 탭·서버 중복 저장 멱등성·무제한 기록 보존은 보장하지 않습니다. 플랜 반영 실패에 대한 별도 큐도 없습니다. 가상 서버 데이터는 메모리에만 있고 실제 DB·푸시로 연결되지 않습니다.
