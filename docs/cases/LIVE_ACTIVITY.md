# 웹·RN·iOS Live Activity 상태 전달

운동 화면의 원본 훅에서 RN 래퍼·Swift ActivityKit·잠금 화면 위젯까지 연결되는 코드를 수록했습니다. 별도 브라우저용 Live Activity 화면이나 가짜 네이티브 런타임을 만들지 않습니다.

## 읽기 순서

1. [useSessionLogic](../../src/widgets/plan/model/useSessionLogic.ts): 운동 시작·세트 완료·휴식·운동 종료 시 상태 전송, widget-action 수신.
2. [webview-bridge](../../src/shared/utils/webview-bridge.ts): LIVE_ACTIVITY_START / UPDATE / END 메시지, Android 메시지 분기.
3. [RN App](../../native/App.tsx): handleWebViewMessage, LiveActivity.update, LIVE_ACTIVITY_ACTION 이벤트 구독.
4. [RN 래퍼](../../native/shared/lib/live-activity/index.ts) → [Objective-C 노출 선언](../../native/ios/FirstProject/LiveActivityManager.m) → [Swift 모듈](../../native/ios/FirstProject/LiveActivityManager.swift).
5. [공유 상태](../../native/ios/FirstProject/WorkoutAttributes.swift) → [위젯·딥링크 버튼](../../native/ios/WorkoutWidget/WorkoutWidgetLiveActivity.swift) → [위젯 진입점](../../native/ios/WorkoutWidget/WorkoutWidgetBundle.swift).
6. [AppDelegate](../../native/ios/FirstProject/AppDelegate.swift): linkfit://action/... 딥링크 수신.
7. [SessionInitializer](../../src/features/session/ui/SessionInitializer.tsx): RN 메시지를 운동 화면 이벤트 또는 action URL로 전달.

## 전달 경로

```text
운동 훅 → WebView postMessage → RN App → LiveActivity 래퍼
       → Swift ActivityKit → 공유 ContentState → 잠금 화면·Dynamic Island

잠금 화면·Dynamic Island의 Link 버튼
       → linkfit://action/complete 또는 linkfit://action/skip
       → AppDelegate → LiveActivityManager.handleExternalAction
       → LIVE_ACTIVITY_ACTION 이벤트 → RN WebView.postMessage
       → SessionInitializer → widget-action 또는 ?action=complete/skip
       → 운동 훅
```

현재 잠금 화면과 Dynamic Island의 완료·건너뛰기 버튼은 `Link(destination:)`로 딥링크를 엽니다. AppDelegate는 URL의 마지막 경로를 COMPLETE/SKIP으로 변환하고 액션 ID를 생성한 뒤, 생성된 LiveActivityManager가 있으면 이벤트 전달을 시도합니다. 같은 액션과 ID를 App Group UserDefaults에도 백업합니다.

모듈 초기화에서 앱 활성화 알림을 구독하고, 앱 활성화 시 `checkSharedDefaults`가 백업된 액션 ID를 확인해 이벤트 전달을 시도합니다. 이는 수신 준비 시점에 대비한 경로이며, 웹뷰가 준비되기 전 발생한 이벤트의 전달 성공이나 정확히 한 번 처리를 보장하지는 않습니다.

같은 위젯 파일에는 `CompleteSetIntent`·`SkipSetIntent`도 정의돼 있습니다. 이 Intent의 `perform`은 App Group에 액션과 ID를 기록하지만, 현재 버튼에는 `Button(intent:)`로 연결돼 있지 않습니다. 따라서 현재 버튼 동작을 Intent 실행 경로로 설명하지 않습니다. 운동 데이터 변경은 반환된 액션을 받은 웹의 운동 훅에서 처리합니다.

- `restEndTime`은 웹·RN에서 epoch 밀리초로 전달하고 Swift에서 1,000으로 나눠 Date로 변환합니다. `totalTime`은 경과 초입니다.
- RN은 휴식 종료까지 60초를 초과하면 1초 간격으로 갱신하고, 남은 시간이 60초 이하면 해당 interval을 중단합니다. 위젯은 절대 종료 시각을 이용한 표시를 사용합니다. RN 타이머의 백그라운드 실행을 보장한다는 의미는 아닙니다.
- 위젯 COMPLETE는 휴식 중이 아닐 때 현재 세트를 완료하고, SKIP은 휴식 중일 때 휴식을 종료합니다. 진행 중 세션이 없으면 초기화 수신부에서 무시합니다.

## 이 저장소에서 검증하는 것

```bash
npm test
npm run type-check
npm run check:native
```

- [RN 경계 테스트](../../tests/live-activity.test.ts): 원본 TS 래퍼의 인자 순서·시간 단위 유지·휴식 시각 미지정·iOS 종료·Android 호출 억제·권한 반환. 테스트에서만 react-native NativeModules/Platform을 대체합니다. 웹 실행에 RN 패키지나 가짜 브리지를 주입하지 않습니다.
- [초기화 테스트](../../tests/session-initializer.test.tsx): 위젯 완료/스킵 메시지의 페이지 이동, 현재 화면의 이벤트 전달·구독 해제, 진행 중 세션이 없는 경우.
- [운동 훅 테스트](../../tests/session-workflow.test.tsx): 실제 원본 훅에서 완료→휴식→휴식 중 재완료 억제→스킵 동작.
- `check:native`: macOS·Xcode iPhoneSimulator SDK 필요. 공유 Attributes·위젯·WidgetBundle을 SDK로 타입 검사하고, React에 의존하는 Manager·AppDelegate는 구문만 검사합니다. 앱 전체 빌드·서명·OS 동작 검증은 포함하지 않습니다.

## 기기에서 확인할 것

홈의 02번에서 `/webview-integration`을 열면 웹뷰 제스처와 Live Activity의 확인 방법을 각각 볼 수 있습니다. [안내 화면 코드](../../src/app/webview-integration/page.tsx).

이 저장소는 독립 RN 앱 프로젝트가 아닙니다. 실제 앱에서 아래 순서로 확인해야 합니다.

1. iOS Live Activities 허용/미허용 상태에서 운동 시작, 위젯 표시 여부 확인.
2. 무게·횟수·세트 완료 시 잠금 화면과 Dynamic Island 반영, 60초 전후 휴식 표시 확인.
3. 위젯 완료/스킵 후 현재 운동 화면·다른 화면·백그라운드 복귀에서 대상 세트와 휴식 상태 확인.
4. 운동 종료·재시작·앱 재실행에서 이전 Activity와 타이머 상태, 중복 액션 여부 확인.

App/Widget 양쪽에 같은 App Group 권한, ActivityKit 지원 설정과 Widget Extension 타깃 연결이 필요합니다. 원본 프로젝트의 활성 공유 타입은 `ios/FirstProject/WorkoutAttributes.swift`이며, 루트 ios의 오래된 동명 파일은 중복 수록하지 않습니다. 전체 Xcode 프로젝트·서명 정보·Firebase 설정·폰트 자산은 포함하지 않습니다. 타깃 구성은 [네이티브 안내](../../native/README.md)를 참고합니다.

## 원본 코드에서 확인된 한계

코드 열람과 검증 범위를 구분하기 위해 원본을 수정하지 않고 기록합니다.

- Android의 FOREGROUND_SERVICE_START/UPDATE/END 수신은 현재 로그 출력만 합니다. iOS ActivityKit 구현을 Android에도 제공한다고 설명하지 않습니다.
- RN의 UPDATE는 기존 갱신 interval을 정리하지만 END 처리 및 컴포넌트 해제 시 해당 interval 정리는 확인되지 않습니다.
- Swift는 일부 액션 경로에서 ID를 비교하지만, Activity 추적 루프의 ID와 모듈의 ID 보관 범위가 달라 전체 경로의 중복 실행 방지를 보장하지 않습니다.
- Swift ContentState의 무게는 Int이며 전달받은 Double을 정수로 변환합니다. 소수점 무게까지 동일하게 표시된다고 보장하지 않습니다.
- 웹 UPDATE 타입은 Partial을 허용하지만 RN은 전체 필드를 기대합니다. 현재 운동 훅의 호출은 전체 필드를 보내며, 임의의 부분 메시지에 대한 네이티브 유효성 검증은 없습니다.
- SessionInitializer는 알 수 없는 액션을 skip으로 분류하고, 메시지 효과의 의존성에 pathname이 없습니다. 같은 컴포넌트가 유지되는 경로 이동에서는 이전 pathname을 참조할 가능성이 있어 기기 재진입 검증이 필요합니다.
- 웹에서 메시지를 전송했다는 사실은 ActivityKit 요청 성공이나 위젯 반영 완료를 의미하지 않습니다. 모든 전달 실패·앱 종료에서의 복구를 보장하지 않습니다.
