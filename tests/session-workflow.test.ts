// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import {
  addLocalExercise, addLocalSet, deleteLocalExercise, deleteLocalSet,
  getResumePosition, loadLocalSession, saveLocalSession, updateLocalSet,
} from "@/entities/session/model/localSessionStorage";
import { loadSyncQueue, processSyncQueue, SYNC_QUEUE_KEY } from "@/entities/session/model/syncQueue";
import { buildSyncRequest, syncSession } from "@/features/session-control/api/syncSession";
import { createDemoExercise, createDemoSession, createDemoSet } from "@/features/session-control/model/demoSession";
import { finishSession } from "@/features/session-control/model/finishSession";

describe("운동 기록 로컬 편집·복원과 종료 동기화", () => {
  beforeEach(() => {
    localStorage.clear();
    saveLocalSession(createDemoSession());
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("편집·추가 내용과 임시 ID를 기기에서 다시 읽으며 API를 호출하지 않음", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const exercise = loadLocalSession()!.exercises[0];
    updateLocalSet(exercise.tempId, exercise.sets[0].tempId, { weight: 65, reps: 8 });
    addLocalSet(exercise.tempId, createDemoSet(3));
    addLocalExercise(createDemoExercise(1));
    const restored = loadLocalSession()!;
    expect(restored.exercises[0].sets[0]).toMatchObject({ weight: 65, reps: 8 });
    expect(restored.exercises[0].sets).toHaveLength(3);
    expect(new Set(restored.exercises[0].sets.map((set) => set.tempId)).size).toBe(3);
    expect(restored.exercises[1].tempId).not.toBe(exercise.tempId);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("완료·삭제된 항목을 제외한 첫 미완료 위치를 복원", () => {
    const exercise = loadLocalSession()!.exercises[0];
    updateLocalSet(exercise.tempId, exercise.sets[0].tempId, { status: "COMPLETED" });
    expect(getResumePosition(loadLocalSession()!)).toEqual({ exerciseTempId: exercise.tempId, setTempId: exercise.sets[1].tempId });
    deleteLocalSet(exercise.tempId, exercise.sets[1].tempId);
    expect(getResumePosition(loadLocalSession()!)).toBeNull();
  });

  it("로컬 삭제 표시는 남기고 전송할 때 운동·세트를 제외", () => {
    const exercise = loadLocalSession()!.exercises[0];
    deleteLocalSet(exercise.tempId, exercise.sets[1].tempId);
    addLocalExercise(createDemoExercise(1));
    deleteLocalExercise(loadLocalSession()!.exercises[1].tempId);
    const restored = loadLocalSession()!;
    expect(restored.exercises[0].sets[1].isDeleted).toBe(true);
    expect(restored.exercises[1].isDeleted).toBe(true);
    const request = buildSyncRequest(restored);
    expect(request.exercises).toHaveLength(1);
    expect(request.exercises[0].sets).toHaveLength(1);
    expect(request.exercises[0].sets[0]).not.toHaveProperty("isDeleted");
  });

  it("종료 API 성공을 기다린 후에만 진행 기록을 정리", async () => {
    let resolve!: () => void;
    const sync = vi.fn(() => new Promise<void>((done) => { resolve = done; }));
    const completing = finishSession(sync);
    expect(loadLocalSession()!.status).toBe("COMPLETED");
    expect(sync).toHaveBeenCalledTimes(1);
    resolve();
    await expect(completing).resolves.toBe("synced");
    expect(loadLocalSession()).toBeNull();
    expect(loadSyncQueue().pending).toHaveLength(0);
  });

  it("실패 기록을 보관하고 종료 일시를 유지한 채 재전송", async () => {
    await finishSession(vi.fn().mockRejectedValue(new Error("네트워크 실패")));
    expect(loadLocalSession()).toBeNull();
    const pending = loadSyncQueue().pending[0];
    expect(pending.sessionData.status).toBe("COMPLETED");
    const sync = vi.fn().mockResolvedValue({ id: 101 });
    await processSyncQueue(sync);
    expect(buildSyncRequest(sync.mock.calls[0][0]).endedAt).toBe(pending.sessionData.endedAt);
    expect(loadSyncQueue().pending).toHaveLength(0);
  });

  it("대기열 저장에 실패하면 완료된 진행 기록을 삭제하지 않음", async () => {
    const setItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key, value) {
      if (key === SYNC_QUEUE_KEY) throw new Error("저장 용량 초과");
      setItem.call(this, key, value);
    });
    await expect(finishSession(vi.fn().mockRejectedValue(new Error("네트워크 실패"))))
      .rejects.toThrow("저장 용량 초과");
    expect(loadLocalSession()!.status).toBe("COMPLETED");
  });

  it("기존 대기 기록이 있으면 새 종료 요청으로 덮어쓰지 않음", async () => {
    await finishSession(vi.fn().mockRejectedValue(new Error("네트워크 실패")));
    const pending = loadSyncQueue().pending[0];
    saveLocalSession(createDemoSession());
    const sync = vi.fn();
    await expect(finishSession(sync)).rejects.toThrow("기존 전송 대기");
    expect(loadSyncQueue().pending[0].id).toBe(pending.id);
    expect(sync).not.toHaveBeenCalled();
  });

  it("완료 상태의 기록은 편집하지 않음", () => {
    const session = loadLocalSession()!;
    saveLocalSession({ ...session, status: "COMPLETED" });
    updateLocalSet(session.exercises[0].tempId, session.exercises[0].sets[0].tempId, { reps: 99 });
    expect(loadLocalSession()!.exercises[0].sets[0].reps).toBe(10);
  });

  it("종료 HTTP 요청은 삭제 항목을 제외해 1회 전송", async () => {
    const session = loadLocalSession()!;
    deleteLocalSet(session.exercises[0].tempId, session.exercises[0].sets[1].tempId);
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 101 }) });
    vi.stubGlobal("fetch", fetch);
    await syncSession(loadLocalSession()!);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toBe("/api/demo/session-sync");
    expect(JSON.parse(fetch.mock.calls[0][1].body).exercises[0].sets).toHaveLength(1);
  });
});
