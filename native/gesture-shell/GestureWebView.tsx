import React, { useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import {
  applyGestureMessage, getGestureControls, INITIAL_GESTURE_STATE, parseGestureMessage,
} from "../../src/shared/webview/gesturePolicy";

export function GestureWebView({ uri }: { uri: string }) {
  const webView = useRef<WebView>(null);
  const [state, setState] = useState(INITIAL_GESTURE_STATE);
  const controls = getGestureControls(state);

  const onMessage = (event: WebViewMessageEvent) => {
    const message = parseGestureMessage(event.nativeEvent.data);
    if (message) setState((previous) => applyGestureMessage(previous, message));
  };

  const resetPageState = () => setState(INITIAL_GESTURE_STATE);

  return <ScrollView
    contentContainerStyle={styles.container}
    scrollEnabled={controls.scrollEnabled}
    refreshControl={controls.refreshEnabled || state.refreshing ? <RefreshControl
      refreshing={state.refreshing}
      enabled={controls.refreshEnabled}
      onRefresh={() => {
        if (!controls.refreshEnabled || !webView.current) return;
        setState((previous) => ({ ...previous, refreshing: true }));
        webView.current.reload();
      }}
    /> : undefined}
  >
    <WebView
      ref={webView}
      source={{ uri }}
      onMessage={onMessage}
      style={styles.webView}
      onLoadStart={() => setState((previous) => ({ ...INITIAL_GESTURE_STATE, refreshing: previous.refreshing }))}
      onLoadEnd={() => setState((previous) => ({ ...previous, refreshing: false }))}
      onError={resetPageState}
      onHttpError={resetPageState}
      javaScriptEnabled
      domStorageEnabled
      overScrollMode="never"
      injectedJavaScriptBeforeContentLoaded={SCROLL_BRIDGE_SCRIPT}
    />
  </ScrollView>;
}

// 원본 App.tsx의 스크롤 위치 전달
export const SCROLL_BRIDGE_SCRIPT = `
  (function () {
    var previous;
    function report() {
      var isAtTop = window.scrollY <= 2;
      if (previous === isAtTop) return;
      previous = isAtTop;
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SCROLL_POSITION', isAtTop: isAtTop }));
    }
    window.addEventListener('scroll', report, { passive: true });
    document.addEventListener('DOMContentLoaded', report);
    window.addEventListener('pagehide', function () {
      window.removeEventListener('scroll', report);
      document.removeEventListener('DOMContentLoaded', report);
    }, { once: true });
    report();
  })();
  true;
`;

const styles = StyleSheet.create({
  container: { flex: 1 },
  webView: { flex: 1 },
});
