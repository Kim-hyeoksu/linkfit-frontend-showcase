import { v4 as uuidv4 } from "uuid";
import type { LocalSessionData, LocalSessionExercise, LocalSessionSet } from "@/entities/session/model/localSessionStorage";

export const createDemoSet = (order: number): Omit<LocalSessionSet, "tempId"> => ({
  setOrder: order, targetReps: 10, targetWeight: 40, targetRestSeconds: 60,
  reps: 10, weight: 40, rpe: 0, restSeconds: 60, status: "NOT_STARTED", isDeleted: false,
});

export const createDemoExercise = (order: number): Omit<LocalSessionExercise, "tempId"> => ({
  exerciseId: order + 1, exerciseName: order === 0 ? "스쿼트" : `추가 운동 ${order}`,
  bodyPart: "하체", orderIndex: order, targetSets: 2, targetReps: 10, targetWeight: 40,
  targetRestSeconds: 60, equipment: "바벨", isDeleted: false,
  sets: [1, 2].map((index) => ({ ...createDemoSet(index), tempId: uuidv4() })),
});

export const createDemoSession = (): LocalSessionData => ({
  sessionId: null, planId: 101, planTitle: "가상 운동 기록", startedAt: new Date().toISOString(),
  status: "IN_PROGRESS", memo: "", isSynced: false,
  exercises: [{ ...createDemoExercise(0), tempId: uuidv4() }],
});
