# React Native 제스처 수신 예제

원본 Linkfit 앱의 제스처 수신 부분을 추출한 컴포넌트입니다. 독립 실행 가능한 RN 프로젝트는 아닙니다. 루트 Next.js 앱에 React Native 패키지를 설치하지 않습니다.

## 적용

기존 React Native 앱에 GestureWebView와 공유 `gesturePolicy.ts`를 함께 옮기고 import 경로를 맞춥니다. 원본의 참고 버전은 React 19.1.0, React Native 0.80.1, react-native-webview 13.15.0입니다.

```tsx
<GestureWebView uri={showcaseUrl + '/gestures'} />
```

`showcaseUrl`은 기기에서 접근할 수 있는 테스트 서버 주소를 전달합니다. 기본 로컬 실행기는 127.0.0.1에만 바인딩하므로 실제 기기 접근에는 별도 개발용 네트워크 설정이 필요합니다.

웹이 DRAG_START·DRAG_END·MODAL_STATE·SCROLL_POSITION을 보내면 수신부에서 상태와 ScrollView·RefreshControl 제어 조건을 갱신합니다. 네이티브 스크롤 위치 주입 스크립트와 데모 웹의 훅은 동일한 상태 메시지를 보낼 수 있으며 중복 수신해도 같은 상태로 처리합니다.

## 검증 범위

루트 타입 검사와 Next 빌드는 `src`를 대상으로 합니다. 이 TSX를 모바일 앱에 통합한 빌드나 실제 기기 검증을 대신하지 않습니다. 공유 정책은 루트 단위 테스트에서 검증합니다. 이번 작업에서는 원본 앱에 설치된 React Native·WebView 타입을 연결한 임시 TypeScript 설정으로 이 컴포넌트의 별도 타입 검사도 통과했습니다. 모바일 빌드와 기기 실행 결과는 아닙니다. 실제 iOS·Android에서 카드 드래그, 당겨서 새로고침, 모달 표시, 화면 이탈과 로딩 실패를 별도로 확인해야 합니다.
