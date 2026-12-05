import { describe, expect, it } from "vitest";
import { applyGestureMessage, getGestureControls, INITIAL_GESTURE_STATE, parseGestureMessage } from "@/shared/webview/gesturePolicy";

describe("네이티브 제스처 수신 정책", () => {
  it("드래그 동안 스크롤·새로고침을 막고 종료 시 복원", () => {
    const dragging = applyGestureMessage(INITIAL_GESTURE_STATE, { type: "DRAG_START" });
    expect(getGestureControls(dragging)).toEqual({ scrollEnabled: false, refreshEnabled: false });
    expect(getGestureControls(applyGestureMessage(dragging, { type: "DRAG_END" })))
      .toEqual({ scrollEnabled: true, refreshEnabled: true });
  });

  it("드래그 종료가 모달·스크롤 위치에 의한 새로고침 제한을 해제하지 않음", () => {
    let state = applyGestureMessage(INITIAL_GESTURE_STATE, { type: "SCROLL_POSITION", isAtTop: false });
    state = applyGestureMessage(state, { type: "MODAL_STATE", isOpen: true });
    state = applyGestureMessage(state, { type: "DRAG_START" });
    state = applyGestureMessage(state, { type: "DRAG_END" });
    expect(getGestureControls(state)).toEqual({ scrollEnabled: true, refreshEnabled: false });
    state = applyGestureMessage(state, { type: "SCROLL_POSITION", isAtTop: true });
    expect(getGestureControls(state).refreshEnabled).toBe(false);
    state = applyGestureMessage(state, { type: "MODAL_STATE", isOpen: false });
    expect(getGestureControls(state).refreshEnabled).toBe(true);
  });

  it("새로고침 중에는 스크롤·새로고침을 다시 허용하지 않음", () => {
    expect(getGestureControls({ ...INITIAL_GESTURE_STATE, refreshing: true }))
      .toEqual({ scrollEnabled: false, refreshEnabled: false });
  });

  it.each([
    { type: "DRAG_START" }, { type: "DRAG_END" },
    { type: "MODAL_STATE", isOpen: true }, { type: "SCROLL_POSITION", isAtTop: false },
  ])("웹 브리지의 최상위 필드 메시지 해석: %j", (message) => {
    expect(parseGestureMessage(JSON.stringify({ ...message, platform: "ios" }))).toEqual(message);
  });

  it.each(["깨진 JSON", "null", "[]", '"DRAG_START"', '{"type":"UNKNOWN"}',
    '{"type":"MODAL_STATE","isOpen":"false"}', '{"type":"SCROLL_POSITION"}'])
  ("비정상 메시지 무시: %s", (raw) => {
    expect(parseGestureMessage(raw)).toBeNull();
  });
});
