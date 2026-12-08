# 네이티브 연동 원본 코드

웹에서 실행하는 코드와 실제 앱의 수신 코드를 연결해 읽기 위한 원본 발췌입니다. 별도 reference 폴더나 브라우저용 네이티브 구현은 두지 않습니다.

| 경로 | 역할 |
| --- | --- |
| [App.tsx](App.tsx) | RN WebView 메시지 수신, 스크롤/새로고침 제어, Live Activity 호출·이벤트 반환 |
| [shared/lib/live-activity/index.ts](shared/lib/live-activity/index.ts) | iOS NativeModules 호출 래퍼 |
| [ios/FirstProject/LiveActivityManager.m](ios/FirstProject/LiveActivityManager.m) | Swift 모듈의 React Native 노출 선언 |
| [ios/FirstProject/LiveActivityManager.swift](ios/FirstProject/LiveActivityManager.swift) | ActivityKit 시작·갱신·종료와 액션 이벤트 |
| [ios/FirstProject/WorkoutAttributes.swift](ios/FirstProject/WorkoutAttributes.swift) | 앱·위젯 타깃이 함께 사용하는 상태 타입 |
| [ios/FirstProject/AppDelegate.swift](ios/FirstProject/AppDelegate.swift) | 앱 부트스트랩·action 딥링크 |
| [ios/WorkoutWidget/WorkoutWidgetLiveActivity.swift](ios/WorkoutWidget/WorkoutWidgetLiveActivity.swift) | 잠금 화면·Dynamic Island·딥링크 버튼, 별도 Intent 정의 |
| [ios/WorkoutWidget/WorkoutWidgetBundle.swift](ios/WorkoutWidget/WorkoutWidgetBundle.swift) | 실제 활성 위젯 진입점 |

모두 `linkfit_reactnative`의 동일 경로 파일을 내용 변경 없이 가져왔습니다. 이전 `ios/WorkoutAttributes.swift` 중복 정의는 제외하고 Xcode 프로젝트가 실제 참조하는 `FirstProject/WorkoutAttributes.swift`를 사용합니다.

## 실행 범위

루트 Next.js는 native 파일을 import하지 않습니다. RN 래퍼만 테스트에서 직접 import하며, NativeModules/Platform은 테스트 전용 경계 모킹입니다. root에 react-native 런타임을 설치하지 않습니다.

이 저장소만으로 모바일 앱을 빌드할 수는 없습니다. RN 앱의 다른 의존 모듈·푸시 초기화·Xcode 프로젝트·CocoaPods·서명·Firebase 설정 전체를 포함하지 않습니다. SDK 검사는 `npm run check:native`로 수행합니다. 위젯/공유 타입 타입 검사와 RN 연결부 구문 검사이며 전체 앱 빌드가 아닙니다.

실제 앱 구성 시 App/Widget Extension 양쪽에 같은 App Group(`group.com.kidstone.linkfit.app`), 앱 Info.plist의 Live Activities 지원, 두 타깃의 공유 Attributes 소스 연결, 위젯 번들 및 커스텀 폰트 설정, linkfit URL scheme이 필요합니다. 그룹 식별자는 비밀 값이 아니며, 실제 앱 식별·권한 설정에 맞춰 사용해야 합니다. AppDelegate 전체의 네이티브 import는 원본 RN 의존성 구성을 요구합니다.

상세 흐름·테스트·한계: [Live Activity](../docs/cases/LIVE_ACTIVITY.md) · [웹뷰 제스처](../docs/cases/WEBVIEW_GESTURES.md).
