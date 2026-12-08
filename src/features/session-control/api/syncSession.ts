import { api } from "@/shared/api";
import type { LocalSessionData, ActiveSessionDto } from "@/entities/session";

/**
 * 세션 동기화 요청 타입
 */
export interface SyncSessionRequest {
  planId: number;
  ptScheduleId?: number; // PT일정 매핑 ID 추가
  startedAt: string;
  endedAt: string;
  memo: string;
  exercises: SyncSessionExercise[];
}

export interface SyncSessionExercise {
  tempId: string;
  exerciseId: number;
  orderIndex: number;
  sets: SyncSessionSet[];
}

export interface SyncSessionSet {
  tempId: string;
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
}

/**
 * 로컬 세션 데이터를 서버로 한 번에 동기화
 * @returns 생성된 세션 전체 정보 (ActiveSessionDto)
 */
export const syncSession = async (
  sessionData: LocalSessionData,
): Promise<ActiveSessionDto> => {
  // 삭제되지 않은 운동만 필터링
  const activeExercises = sessionData.exercises
    .filter((ex) => !ex.isDeleted)
    .map((ex) => ({
      tempId: ex.tempId,
      exerciseId: ex.exerciseId,
      orderIndex: ex.orderIndex,
      sets: ex.sets
        .filter((set) => !set.isDeleted)
        .map((set) => ({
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
    }));

  const requestBody: SyncSessionRequest = {
    planId: sessionData.planId,
    startedAt: sessionData.startedAt,
    endedAt: new Date().toISOString(),
    memo: sessionData.memo,
    exercises: activeExercises,
  };

  const response = await api.post<ActiveSessionDto>(
    "/api/sessions/sync",
    requestBody,
  );

  return response.data;
};
