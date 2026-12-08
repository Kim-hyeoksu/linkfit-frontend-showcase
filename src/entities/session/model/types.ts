export interface StartSessionRequest {
  planId: number;
  sessionDate?: string; // YYYY-MM-DD
  memo?: string;
}
export interface SessionSet {
  id: number;
  sessionExerciseId?: number;
  setOrder: number;
  targetReps?: number;
  targetWeight?: number;
  targetRestSeconds?: number;
  reps: number;
  weight: number;
  rpe?: number;
  restSeconds: number;
  status?: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
  completedAt?: string;
}

// src/entities/session/api/types.ts
export type ActiveSessionDto = {
  id: number;
  planId: number;
  programId: number;
  programName: string;
  userId: number;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
  sessionDate: string; // YYYY-MM-DD
  startedAt?: string;
  endedAt?: string;
  totalDurationSeconds: number;
  // 세션의 총 운동 볼륨 (kg)
  totalVolume?: number;
  memo: string | null;
  exercises: SessionExerciseDto[];
};

export type SessionExerciseDto = {
  sessionExerciseId: number;
  exerciseId: number;
  exerciseName: string;
  orderIndex: number;
  targetSets: number;
  targetReps: number;
  targetWeight: number;
  targetRestSeconds: number;
  bodyPart: string;
  exerciseImagePath: string;
  equipment?: string;
  category?: string;
  targetMuscles?: Record<string, number>;
  completedVolume: number;
  sets: SessionSetDto[];
};

export type SessionSetDto = {
  id: number;
  sessionExerciseId: number;
  setOrder: number;
  targetReps: number;
  targetWeight: number;
  targetRestSeconds: number;

  reps: number;
  weight: number;
  rpe: number;
  restSeconds: number;

  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
  completedAt?: string;
};
