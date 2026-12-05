// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useGestureScrollBridge } from "@/shared/hooks/useGestureScrollBridge";

afterEach(() => { cleanup(); delete window.ReactNativeWebView; vi.restoreAllMocks(); });

it("최상단 여부가 바뀔 때만 메시지를 보내고 언마운트 시 리스너 해제", () => {
  const postMessage = vi.fn();
  window.ReactNativeWebView = { postMessage };
  vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
  const view = renderHook(() => useGestureScrollBridge());
  expect(JSON.parse(postMessage.mock.calls[0][0])).toMatchObject({ type: "SCROLL_POSITION", isAtTop: true });
  window.dispatchEvent(new Event("scroll"));
  expect(postMessage).toHaveBeenCalledTimes(1);
  vi.spyOn(window, "scrollY", "get").mockReturnValue(120);
  window.dispatchEvent(new Event("scroll"));
  expect(JSON.parse(postMessage.mock.calls[1][0]).isAtTop).toBe(false);
  view.unmount();
  vi.spyOn(window, "scrollY", "get").mockReturnValue(0);
  window.dispatchEvent(new Event("scroll"));
  expect(postMessage).toHaveBeenCalledTimes(2);
});
