// src/entities/plan/api/types.ts
export type PlanDetailDto = {
  id: number;
  userId: number;
  programId: number;
  programName: string;
  programType?: "PERSONAL" | "SHARED" | "POPULAR" | string | null;
  day: number;
  weekNumber: number;
  weekDay: number;
  title: string;
  description?: string;
  createdAt: string; // ISO
  exerciseCount: number;
  totalVolume: number;
  exercises: PlanDetailExerciseDto[];
};

export type PlanDetailExerciseDto = {
  exerciseId: number;
  sessionExerciseId?: number;
  exerciseName: string;
  targetSets: number;
  targetReps: number;
  targetWeight: number;
  targetRestSeconds: number;
  orderIndex: number;
  bodyPart: string;
  exerciseImagePath: string;
  equipment?: string;
  category?: string;
  sets: PlanDetailSetDto[];
};

export type PlanDetailSetDto = {
  id: number;
  sessionExerciseId?: number;
  setOrder: number;
  reps: number;
  weight: number;
  restSeconds: number;
  completedAt?: string;
};

// 플랜 생성/수정 요청용 Set 타입
export type PlanRequestSetDto = {
  id?: number;
  setOrder: number;
  targetReps: number;
  targetWeight: number;
  targetRestSeconds: number;
};

// 플랜 생성/수정 요청용 Exercise 타입
export type PlanRequestExerciseDto = {
  exerciseId: number;
  exerciseName: string;
  exerciseImagePath: string;
  bodyPart: string;
  orderIndex: number;
  sets: PlanRequestSetDto[];
  targetSets: number;
  targetReps: number;
  targetWeight: number;
  targetRestSeconds: number;
};

// 플랜 목록 조회 시 운동 정보 포함
export type PlanWithExercisesDto = {
  id: number;
  userId: number;
  programId: number;
  programName: string;
  weekNumber: number;
  day: number;
  title: string;
  description?: string;
  createdAt: string;
  exerciseCount: number;
  totalVolume: number;
  isRecent?: boolean;
  exercises: PlanRequestExerciseDto[];
};

export type PlanListItemResponse = {
  id: number;
  day: number;
  title: string;
  exerciseCount: number;
  totalVolume: number;
  programId: number;
  weekNumber: number;
  isRecent?: boolean;
};
export interface PlanListResponse {
  programId: number;
  programName: string | null;
  maxWeekNumber: number | null;
  plans: PlanWithExercisesDto[];
  lastExercisedPlanId: number | null;
  programType: string;
}
