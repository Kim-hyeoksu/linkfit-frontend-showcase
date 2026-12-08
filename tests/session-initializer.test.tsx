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
const mocked = vi.hoisted(() => ({ plan: vi.fn(), sync: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocked.push }), usePathname: () => "/community" }));
vi.mock("@/entities/plan", async (original) => ({ ...await original<object>(), getPlanDetail: mocked.plan }));
vi.mock("@/features/session-control", () => ({ syncSession: mocked.sync }));
beforeEach(() => { localStorage.clear(); mocked.plan.mockReset().mockResolvedValue({}); mocked.sync.mockReset().mockResolvedValue({ id: 1000 }); mocked.push.mockClear(); vi.spyOn(console,"warn").mockImplementation(()=>{}); });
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
