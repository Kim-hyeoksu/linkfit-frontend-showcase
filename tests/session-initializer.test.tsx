// @vitest-environment jsdom
import { createStore, Provider } from "jotai";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SessionInitializer } from "@/features/session/ui/SessionInitializer";
import { SyncPromptModal } from "@/features/session/ui/SyncPromptModal";
import { saveLocalSession, loadLocalSession } from "@/entities/session/model/localSessionStorage";
import { addToSyncQueue, getSyncQueueStatus } from "@/entities/session/model/syncQueue";
import { userState } from "@/entities/user/model/userState";
import type { User } from "@/entities/user/model/types";
import { ToastProvider } from "@/shared/ui/toast";
import { createDemoSession } from "./fixtures/session";
const mocked = vi.hoisted(() => ({ plan: vi.fn(), sync: vi.fn(), push: vi.fn(), pathname: "/community" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocked.push }), usePathname: () => mocked.pathname }));
vi.mock("@/entities/plan", async (original) => ({ ...await original<object>(), getPlanDetail: mocked.plan }));
vi.mock("@/features/session-control", () => ({ syncSession: mocked.sync }));
beforeEach(() => { localStorage.clear(); mocked.pathname = "/community"; mocked.plan.mockReset().mockResolvedValue({}); mocked.sync.mockReset().mockResolvedValue({ id: 1000 }); mocked.push.mockClear(); vi.spyOn(console,"warn").mockImplementation(()=>{}); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("원본 전역 초기화·미전송 안내", () => {
  it("12시간 경과 기록에서 원본 플랜 복귀 안내", async () => {
    saveLocalSession({ ...createDemoSession(), startedAt: new Date(Date.now()-13*3600000).toISOString() });
    render(<Provider><SessionInitializer /></Provider>);
    fireEvent.click(await screen.findByRole("button", { name: "인증/보러가기" }));
    expect(mocked.push).toHaveBeenCalledWith("/workout/plans/101");
    expect(loadLocalSession()).not.toBeNull();
  });
  it.each([404,503])("플랜 검증 %s일 때 404만 기록 삭제", async (status) => {
    saveLocalSession(createDemoSession()); mocked.plan.mockRejectedValue({ response: { status } });
    render(<Provider><SessionInitializer /></Provider>);
    await act(async () => { await Promise.resolve(); });
    expect(loadLocalSession() === null).toBe(status === 404);
  });
  it("세션 화면 밖 online 이벤트가 원본 큐를 재전송", async () => {
    addToSyncQueue(createDemoSession());
    render(<Provider><SessionInitializer /></Provider>);
    fireEvent(window, new Event("online"));
    await waitFor(() => expect(getSyncQueueStatus().pending).toBe(0));
    expect(mocked.sync).toHaveBeenCalledTimes(1);
  });
  it("로그인 사용자의 미전송 안내에서 수동 전송", async () => {
    addToSyncQueue(createDemoSession());
    const store=createStore(); store.set(userState,{id:1} as User);
    render(<Provider store={store}><ToastProvider><SyncPromptModal /></ToastProvider></Provider>);
    fireEvent.click(await screen.findByRole("button", { name: "지금 동기화" }));
    await waitFor(() => expect(getSyncQueueStatus().pending).toBe(0));
  });
});


describe("원본 초기화의 위젯 액션 전달", () => {
  it.each([["COMPLETE", "complete"], ["SKIP", "skip"]])("%s 수신 시 운동 화면으로 전달", async (nativeAction, action) => {
    saveLocalSession(createDemoSession());
    render(<Provider><SessionInitializer /></Provider>);
    await act(async () => { await Promise.resolve(); });
    fireEvent(window, new MessageEvent("message", { data: JSON.stringify({ type: "LIVE_ACTIVITY_ACTION", action: nativeAction }) }));
    expect(mocked.push).toHaveBeenCalledWith(`/workout/plans/101?action=${action}`);
  });
  it("운동 화면에서는 이동 없이 이벤트 전달, unmount 후 수신 해제", async () => {
    mocked.pathname = "/workout/plans/101"; saveLocalSession(createDemoSession());
    const listener = vi.fn(); window.addEventListener("widget-action", listener);
    const view = render(<Provider><SessionInitializer /></Provider>);
    await act(async () => { await Promise.resolve(); });
    const event = () => new MessageEvent("message", { data: { type: "LIVE_ACTIVITY_ACTION", action: "COMPLETE" } });
    try {
      fireEvent(window, event());
      expect(listener).toHaveBeenCalledTimes(1);
      expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe("complete");
      expect(mocked.push).not.toHaveBeenCalled();
      view.unmount(); fireEvent(window, event());
      expect(listener).toHaveBeenCalledTimes(1);
    } finally { window.removeEventListener("widget-action", listener); }
  });
  it("진행 중 기록이 없으면 위젯 액션 무시", () => {
    render(<Provider><SessionInitializer /></Provider>);
    fireEvent(window, new MessageEvent("message", { data: JSON.stringify({ type: "LIVE_ACTIVITY_ACTION", action: "COMPLETE" }) }));
    expect(mocked.push).not.toHaveBeenCalled();
  });
});
