import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { syncSession, type SyncSessionRequest } from "@/features/session-control/api/syncSession";
import { api } from "@/shared/api";
import { createDemoSession, createDemoExercise } from "./fixtures/session";

vi.mock("@/shared/api", () => ({ api: { post: vi.fn() } }));
beforeEach(() => { vi.resetAllMocks(); vi.useFakeTimers(); vi.setSystemTime(new Date("2026-01-01T00:10:00Z")); });
afterEach(() => vi.useRealTimers());

function fixture() {
  const session = createDemoSession();
  session.startedAt = "2026-01-01T00:00:00Z";
  session.memo = "가상 운동 메모";
  session.status = "COMPLETED";
  const first = { ...createDemoExercise(0), tempId: "exercise-1" };
  first.sets = [
    { ...first.sets[0], tempId: "set-1", status: "COMPLETED", weight: 62.5, reps: 8, rpe: 7, completedAt: "2026-01-01T00:01:00Z" },
    { ...first.sets[1], tempId: "deleted-set", isDeleted: true },
  ];
  const removed = { ...createDemoExercise(1), tempId: "deleted-exercise", isDeleted: true };
  const last = { ...createDemoExercise(2), tempId: "exercise-3" };
  last.sets[0].tempId = "set-3";
  last.sets[1].tempId = "set-4";
  session.exercises = [first, removed, last];
  return session;
}

describe("원본 syncSession의 실제 전송 요청", () => {
  it("삭제 운동·세트를 제외하고 임시 ID·순서·기록값을 한 요청에 담되 로컬 원본 보존", async () => {
    const session = fixture();
    const snapshot = structuredClone(session);
    const serverResponse = { id: 1000, planId: 101 };
    vi.mocked(api.post).mockResolvedValue({ data: serverResponse });

    expect(await syncSession(session)).toBe(serverResponse);
    expect(api.post).toHaveBeenCalledTimes(1);
    const [path, body] = vi.mocked(api.post).mock.calls[0];
    expect(path).toBe("/api/sessions/sync");
    const payload = body as SyncSessionRequest;
    expect(payload).toEqual({
      planId: 101, startedAt: session.startedAt, endedAt: "2026-01-01T00:10:00.000Z", memo: session.memo,
      exercises: [
        {
          tempId: "exercise-1", exerciseId: 1, orderIndex: 0,
          sets: [{ tempId: "set-1", setOrder: 1, targetReps: 10, targetWeight: 40,
            targetRestSeconds: 60, reps: 8, weight: 62.5, rpe: 7, restSeconds: 60,
            status: "COMPLETED", completedAt: "2026-01-01T00:01:00Z" }],
        },
        {
          tempId: "exercise-3", exerciseId: 3, orderIndex: 2,
          sets: [
            { tempId: "set-3", setOrder: 1, targetReps: 10, targetWeight: 40,
              targetRestSeconds: 60, reps: 10, weight: 40, rpe: 0, restSeconds: 60,
              status: "NOT_STARTED", completedAt: undefined },
            { tempId: "set-4", setOrder: 2, targetReps: 10, targetWeight: 40,
              targetRestSeconds: 60, reps: 10, weight: 40, rpe: 0, restSeconds: 60,
              status: "NOT_STARTED", completedAt: undefined },
          ],
        },
      ],
    });
    expect(payload.exercises.map((exercise) => exercise.tempId)).toEqual(["exercise-1", "exercise-3"]);
    expect(payload.exercises[0].sets.map((set) => set.tempId)).toEqual(["set-1"]);
    expect(JSON.stringify(payload)).not.toContain("isDeleted");
    expect(session).toEqual(snapshot);
  });

  it("전송 실패를 호출자에게 전달하고 재시도용 원본은 유지", async () => {
    const session = fixture();
    const snapshot = structuredClone(session);
    const failure = new Error("offline");
    vi.mocked(api.post).mockRejectedValue(failure);
    await expect(syncSession(session)).rejects.toBe(failure);
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(session).toEqual(snapshot);
  });
});
