import { useEffect } from "react";
import { postMessageToNative } from "@/shared/utils/webview-bridge";

export function useGestureScrollBridge(enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let previous: boolean | undefined;
    const onScroll = () => {
      const isAtTop = window.scrollY <= 2;
      if (isAtTop === previous) return;
      previous = isAtTop;
      postMessageToNative("SCROLL_POSITION", { isAtTop });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enabled]);
}
