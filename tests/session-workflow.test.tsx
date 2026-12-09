// @vitest-environment jsdom
import { createStore, Provider } from "jotai";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionLogic } from "@/widgets/plan/model/useSessionLogic";
import { normalizeExercises } from "@/widgets/plan/model/normalize";
import { loadLocalSession, saveLocalSession } from "@/entities/session/model/localSessionStorage";
import { getSyncQueueStatus } from "@/entities/session/model/syncQueue";
import type { PlanDetailDto } from "@/entities/plan/model/types";
import { ToastProvider } from "@/shared/ui/toast";

import { sessionStateAtom } from "@/entities/session/model/sessionAtoms";
import { createDemoSession, createDemoExercise } from "./fixtures/session";

const mocked = vi.hoisted(() => ({ sync: vi.fn(), plan: vi.fn(), params: { planId: "101" }, search: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ useParams: () => mocked.params, useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), useSearchParams: () => mocked.search }));
vi.mock("@/features/session-control", () => ({ syncSession: mocked.sync }));
vi.mock("@/entities/plan", async (original) => ({ ...await original<object>(), updatePlan: mocked.plan }));
const plan: PlanDetailDto = { id: 101, userId: 1, programId: 10, programName: "가상 프로그램", programType: "PERSONAL", day: 1, weekDay: 1, weekNumber: 1, title: "전신 스트렝스", createdAt: "2026-01-01", exerciseCount: 1, totalVolume: 800,
  exercises: [{ exerciseId: 1, exerciseName: "스쿼트", bodyPart: "legs", exerciseImagePath: "", orderIndex: 0, targetSets: 2, targetReps: 10, targetWeight: 40, targetRestSeconds: 60, sets: [1,2].map((id) => ({ id, setOrder: id, reps: 10, weight: 40, restSeconds: 60 })) }] };
const initial = normalizeExercises(plan);
const clients: QueryClient[] = [];
function mount() {
  const store = createStore();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); clients.push(client);
  const view = renderHook(() => useSessionLogic(plan, initial), { wrapper: ({ children }) => <QueryClientProvider client={client}><Provider store={store}><ToastProvider>{children}</ToastProvider></Provider></QueryClientProvider> });
  return { ...view, client, store };
}
beforeEach(() => { localStorage.clear(); mocked.sync.mockReset().mockResolvedValue({ id: 1000 }); mocked.plan.mockReset().mockResolvedValue({}); vi.spyOn(console, "log").mockImplementation(() => {}); vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { cleanup(); clients.splice(0).forEach((client) => client.clear()); vi.restoreAllMocks(); });

describe("원본 useSessionLogic 실행", () => {
  it("운동 시작·값 편집·세트 완료는 로컬 저장, 훅 재진입 시 복원", async () => {
    const view = mount();
    await act(async () => view.result.current.handleStartWorkout());
    await waitFor(() => expect(view.result.current.isSessionStarted).toBe(true));
    const exercise = view.result.current.exercises[0];
    act(() => view.result.current.handleUpdateSet(exercise.sessionExerciseId, exercise.sets[0].id, { weight: 75, reps: 8 }));
    await act(async () => view.result.current.toggleSetCompletion(exercise.sessionExerciseId, view.result.current.exercises[0].sets[0]));
    expect(loadLocalSession()?.exercises[0].sets[0]).toMatchObject({ weight: 75, reps: 8, status: "COMPLETED" });
    expect(mocked.sync).not.toHaveBeenCalled();
    view.unmount();
    const restored = mount();
    await waitFor(() => expect(restored.result.current.isSessionStarted).toBe(true));
    expect(restored.result.current.exercises[0].sets[0].weight).toBe(75);
    expect(restored.result.current.exercises[0].sets[0].status).toBe("COMPLETED");
  });

  it("종료 시 기록 전송·플랜 반영·캐시 무효화·로컬 정리", async () => {
    const view = mount();
    view.client.setQueryData(["exercise", "list"], []);
    await act(async () => view.result.current.handleStartWorkout());
    await act(async () => { await view.result.current.handleSave(); });
    expect(mocked.sync).toHaveBeenCalledTimes(1);
    expect(mocked.plan).toHaveBeenCalledTimes(1);
    expect(view.client.getQueryState(["exercise", "list"])?.isInvalidated).toBe(true);
    expect(view.client.getQueryData(["sessions", "current"])).toBeNull();
    expect(loadLocalSession()).toBeNull();
  });

  it("동기화 실패는 원본 큐로 이동하고 플랜 반영은 시도", async () => {
    mocked.sync.mockRejectedValueOnce(new Error("offline"));
    const view = mount();
    await act(async () => view.result.current.handleStartWorkout());
    await act(async () => { await view.result.current.handleSave(); });
    expect(getSyncQueueStatus().pending).toBe(1);
    expect(getSyncQueueStatus().items[0].sessionData.status).toBe("COMPLETED");
    expect(mocked.plan).toHaveBeenCalledTimes(1);
    expect(loadLocalSession()).toBeNull();
  });

  it("삭제 세트는 로컬에서 삭제 표시 후 화면에서 제외", async () => {
    const view = mount();
    await act(async () => view.result.current.handleStartWorkout());
    const exercise = view.result.current.exercises[0];
    await act(async () => view.result.current.handleDeleteSet(exercise.sessionExerciseId, exercise.sets[0].id));
    expect(loadLocalSession()?.exercises[0].sets[0].isDeleted).toBe(true);
    expect(view.result.current.exercises[0].sets).toHaveLength(1);
  });
});


describe("원본 운동 훅의 위젯 액션", () => {
  it("완료 액션은 현재 세트를 완료하고 휴식 중 재완료는 무시, 스킵은 휴식 종료", async () => {
    const view = mount();
    await act(async () => view.result.current.handleStartWorkout());
    await waitFor(() => expect(view.result.current.isSessionStarted).toBe(true));
    await act(async () => window.dispatchEvent(new CustomEvent("widget-action", { detail: "complete" })));
    await waitFor(() => expect(view.result.current.isResting).toBe(true));
    expect(loadLocalSession()?.exercises[0].sets.filter((set) => set.status === "COMPLETED")).toHaveLength(1);
    await act(async () => window.dispatchEvent(new CustomEvent("widget-action", { detail: "complete" })));
    expect(loadLocalSession()?.exercises[0].sets.filter((set) => set.status === "COMPLETED")).toHaveLength(1);
    await act(async () => window.dispatchEvent(new CustomEvent("widget-action", { detail: "skip" })));
    await waitFor(() => expect(view.result.current.isResting).toBe(false));
    expect(view.result.current.remainingRestSeconds).toBe(0);
    expect(mocked.sync).not.toHaveBeenCalled();
  });
});


describe("원본 로컬 세션의 재진입 복원", () => {
  it("새 상태 저장소에서도 절대 휴식 시각과 첫 미완료 위치를 복원하고 삭제 항목 제외", async () => {
    const now = Date.parse("2026-01-01T00:02:00Z");
    const clock = vi.spyOn(Date, "now").mockReturnValue(now);
    const completed = { ...createDemoExercise(0), tempId: "completed-exercise", sessionExerciseId: 201 };
    completed.sets = completed.sets.map((set, index) => ({ ...set, id: 2010 + index, status: "COMPLETED" }));
    const ongoing = { ...createDemoExercise(1), tempId: "ongoing-exercise", sessionExerciseId: 202 };
    ongoing.sets = [
      { ...ongoing.sets[0], id: 2020, status: "COMPLETED" },
      { ...ongoing.sets[1], id: 2021, isDeleted: true },
      { ...ongoing.sets[1], tempId: "active-set", id: 2022, setOrder: 3, weight: 62.5, reps: 8, status: "IN_PROGRESS" },
    ];
    const removed = { ...createDemoExercise(2), tempId: "deleted-exercise", sessionExerciseId: 203, isDeleted: true };
    saveLocalSession({ ...createDemoSession(), startedAt: new Date(now - 120000).toISOString(), exercises: [removed, completed, ongoing] });
    const restEndTime = now + 60000;
    localStorage.setItem("sessionState", JSON.stringify({ isResting: true, restEndTime }));

    const first = mount();
    await waitFor(() => expect(first.result.current.isResting).toBe(true));
    expect(first.result.current.remainingRestSeconds).toBe(60);
    first.unmount();

    clock.mockReturnValue(now + 35000);
    const restored = mount();
    expect(restored.store).not.toBe(first.store);
    await waitFor(() => expect(restored.result.current.isResting).toBe(true));
    expect(restored.store.get(sessionStateAtom)).toEqual({ isResting: true, restEndTime });
    expect(restored.result.current.remainingRestSeconds).toBe(25);
    expect(restored.result.current.isSessionStarted).toBe(true);
    expect(restored.result.current.totalExerciseMs).toBe(155000);
    expect(restored.result.current.currentExerciseId).toBe(202);
    expect(restored.result.current.currentExerciseSetId).toBe(2022);
    expect(restored.result.current.exercises.map((exercise) => exercise.sessionExerciseId)).toEqual([201, 202]);
    expect(restored.result.current.exercises[1].sets.map((set) => set.id)).toEqual([2020, 2022]);
    expect(restored.result.current.exercises[1].sets[1]).toMatchObject({ weight: 62.5, reps: 8, status: "IN_PROGRESS" });
    expect(mocked.sync).not.toHaveBeenCalled();
    expect(mocked.plan).not.toHaveBeenCalled();
  });
});
