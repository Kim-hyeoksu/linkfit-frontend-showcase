// @vitest-environment jsdom
import { Provider } from "jotai";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { SessionDemo } from "@/features/session-control/ui/SessionDemo";
import { loadLocalSession } from "@/entities/session/model/localSessionStorage";
import { loadSyncQueue } from "@/entities/session/model/syncQueue";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));

describe("공개용 운동 기록 화면", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });
  const sync = () => vi.fn().mockResolvedValue({ id: 101, exerciseCount: 1, setCount: 2 });

  it("화면 재진입 시 값·미완료 위치·휴식 종료 시각·복귀 경로 복원", async () => {
    const synchronize = sync();
    const view = render(<Provider><SessionDemo synchronize={synchronize} /></Provider>);
    fireEvent.click(await screen.findByRole("button", { name: "가상 운동 시작" }));
    fireEvent.change(screen.getByLabelText("스쿼트 1세트 무게"), { target: { value: "70" } });
    fireEvent.click(screen.getByRole("button", { name: "1세트 완료" }));
    fireEvent.click(screen.getByRole("button", { name: "휴식 60초 시작" }));
    const rest = localStorage.getItem("showcase_session_state");
    view.unmount();
    render(<Provider><SessionDemo synchronize={synchronize} /></Provider>);
    await waitFor(() => expect((screen.getByLabelText("스쿼트 1세트 무게") as HTMLInputElement).value).toBe("70"));
    expect(screen.getByText("2세트 · 다음 진행 위치")).toBeDefined();
    await waitFor(() => expect(screen.getByText(/복귀 경로: \/sessions/)).toBeDefined());
    expect(localStorage.getItem("showcase_session_state")).toBe(rest);
    expect(synchronize).not.toHaveBeenCalled();
  });

  it("종료 중 중복 클릭에도 1회 전송", async () => {
    let resolve!: (value: { id: number; exerciseCount: number; setCount: number }) => void;
    const synchronize = vi.fn(() => new Promise<{ id: number; exerciseCount: number; setCount: number }>((done) => { resolve = done; }));
    render(<Provider><SessionDemo synchronize={synchronize} /></Provider>);
    fireEvent.click(await screen.findByRole("button", { name: "가상 운동 시작" }));
    const finish = screen.getByRole("button", { name: "운동 종료·일괄 동기화" });
    fireEvent.click(finish);
    fireEvent.click(finish);
    expect(synchronize).toHaveBeenCalledTimes(1);
    resolve({ id: 101, exerciseCount: 1, setCount: 2 });
    await screen.findByText(/동기화 성공:/);
    expect(loadLocalSession()).toBeNull();
  });

  it("실패 보관 후 온라인 이벤트에서 재전송", async () => {
    const synchronize = sync().mockRejectedValueOnce(new Error("네트워크 실패"));
    render(<Provider><SessionDemo synchronize={synchronize} /></Provider>);
    fireEvent.click(await screen.findByRole("button", { name: "가상 운동 시작" }));
    fireEvent.click(screen.getByRole("button", { name: "운동 종료·일괄 동기화" }));
    await screen.findByText(/종료 기록을 재전송 대기열/);
    expect(loadSyncQueue().pending).toHaveLength(1);
    fireEvent(window, new Event("online"));
    await screen.findByText(/재전송 성공:/);
    expect(loadSyncQueue().pending).toHaveLength(0);
    expect(synchronize).toHaveBeenCalledTimes(2);
  });

  it("손상된 로컬 기록은 오류를 안내하고 명시적 초기화 제공", async () => {
    localStorage.setItem("showcase_local_session_data", "깨진 JSON");
    render(<Provider><SessionDemo synchronize={sync()} /></Provider>);
    expect(await screen.findByRole("alert")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "데모 초기화" }));
    fireEvent.click(screen.getByRole("button", { name: "가상 운동 시작" }));
    expect(await screen.findByText(/복원된 기록:/)).toBeDefined();
  });
});
