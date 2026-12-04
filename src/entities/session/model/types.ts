export interface LocalSessionSet {
  tempId: string;
  id?: number;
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
  isDeleted: boolean;
}

export interface LocalSessionExercise {
  tempId: string;
  sessionExerciseId?: number;
  exerciseId: number;
  exerciseName: string;
  bodyPart: string;
  orderIndex: number;
  targetSets: number;
  targetReps: number;
  targetWeight: number;
  targetRestSeconds: number;
  equipment: string;
  sets: LocalSessionSet[];
  isDeleted: boolean;
}

export interface LocalSessionData {
  sessionId: number | null;
  planId: number;
  planTitle?: string;
  startedAt: string;
  endedAt?: string;
  status: "IN_PROGRESS" | "COMPLETED" | "DISCARDED";
  exercises: LocalSessionExercise[];
  memo: string;
  isSynced: boolean;
}

export interface PendingSync {
  id: string;
  sessionData: LocalSessionData;
  createdAt: string;
  retryCount: number;
}

export interface SyncQueueState {
  pending: PendingSync[];
}
