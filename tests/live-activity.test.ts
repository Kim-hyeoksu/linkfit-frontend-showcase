import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NativeModules, Platform } from "react-native";
import { LiveActivity } from "../native/shared/lib/live-activity";

const manager = NativeModules.LiveActivityManager;
beforeEach(() => { Platform.OS = "ios"; manager.checkAuthorization = undefined; });
afterEach(() => vi.restoreAllMocks());
describe("원본 RN Live Activity 래퍼의 네이티브 경계", () => {
  it("시작 시 운동·세트·전체 진행 정보를 원래 인자 순서로 전달", () => {
    const start = vi.spyOn(manager, "startActivity");
    LiveActivity.start("스쿼트", 3, 2, 10, 42.5, 120, 9, 4);
    expect(start).toHaveBeenCalledExactlyOnceWith("스쿼트", 3, 2, 10, 42.5, 120, 9, 4);
  });
  it("휴식 종료 타임스탬프는 밀리초 그대로 전달", () => {
    const update = vi.spyOn(manager, "updateActivity");
    LiveActivity.update("스쿼트", 3, 2, 10, 40, 1770000060000, true, 120, 9, 4);
    expect(update).toHaveBeenCalledExactlyOnceWith("스쿼트", 3, 2, 10, 40, 1770000060000, true, 120, 9, 4);
  });
  it("휴식 종료 시각이 없으면 0으로 전달", () => {
    const update = vi.spyOn(manager, "updateActivity");
    LiveActivity.update("스쿼트", 3, 2, 10, 40, undefined, false, 120, 9, 4);
    expect(update).toHaveBeenCalledExactlyOnceWith("스쿼트", 3, 2, 10, 40, 0, false, 120, 9, 4);
  });
  it("iOS 종료 요청을 네이티브 모듈로 전달", () => {
    const end = vi.spyOn(manager, "endActivity"); LiveActivity.end();
    expect(end).toHaveBeenCalledTimes(1);
  });
  it("Android에서는 iOS 모듈을 호출하지 않고 권한 false 반환", () => {
    Platform.OS = "android";
    const start = vi.spyOn(manager, "startActivity"), update = vi.spyOn(manager, "updateActivity"), end = vi.spyOn(manager, "endActivity"), callback = vi.fn();
    LiveActivity.start("스쿼트", 3, 2, 10, 40, 120, 9, 4);
    LiveActivity.update("스쿼트", 3, 2, 10, 40, 1000, true, 120, 9, 4);
    LiveActivity.end(); LiveActivity.checkAuthorization(callback);
    expect(start).not.toHaveBeenCalled(); expect(update).not.toHaveBeenCalled(); expect(end).not.toHaveBeenCalled(); expect(callback).toHaveBeenCalledWith(false);
  });
  it.each([true, false])("네이티브 권한 %s를 호출자에게 반환", (enabled) => {
    manager.checkAuthorization = (callback) => callback(enabled);
    const callback = vi.fn(); LiveActivity.checkAuthorization(callback);
    expect(callback).toHaveBeenCalledWith(enabled);
  });
  it("권한 조회 메서드가 없으면 false 반환", () => {
    const callback = vi.fn(); LiveActivity.checkAuthorization(callback);
    expect(callback).toHaveBeenCalledWith(false);
  });
});
