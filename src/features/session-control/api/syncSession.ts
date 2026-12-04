import type { LocalSessionData } from "@/entities/session/model/types";

// 삭제 항목을 제외한 종료 요청
export const buildSyncRequest = (session: LocalSessionData, endedAt = new Date().toISOString()) => ({
  planId: session.planId,
  startedAt: session.startedAt,
  endedAt: session.endedAt ?? endedAt,
  memo: session.memo,
  exercises: session.exercises.filter((ex) => !ex.isDeleted).map((ex) => ({
    tempId: ex.tempId,
    exerciseId: ex.exerciseId,
    orderIndex: ex.orderIndex,
    sets: ex.sets.filter((set) => !set.isDeleted).map((set) => ({
      tempId: set.tempId,
      setOrder: set.setOrder,
      targetReps: set.targetReps,
      targetWeight: set.targetWeight,
      targetRestSeconds: set.targetRestSeconds,
      reps: set.reps,
      weight: set.weight,
      rpe: set.rpe,
      restSeconds: set.restSeconds,
      status: set.status,
      completedAt: set.completedAt,
    })),
  })),
});

export type SyncSessionRequest = ReturnType<typeof buildSyncRequest>;

export const syncSession = async (session: LocalSessionData, fail = false) => {
  const response = await fetch("/api/demo/session-sync", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Demo-Fail": String(fail) },
    body: JSON.stringify(buildSyncRequest(session)),
  });
  if (!response.ok) throw new Error("데모 동기화 실패: 기록은 기기에 보관됩니다.");
  return response.json() as Promise<{ id: number; exerciseCount: number; setCount: number }>;
};
