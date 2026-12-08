export interface Program {
  id: number;
  programName: string;
  categoryName?: string;
  period: string;
  weeks: number;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  likeCount: number;
  isRecent?: boolean;
  programType?: "PERSONAL" | "SHARED" | "POPULAR";
}

export interface ProgramPlanSetCreateRequest {
  setOrder: number;
  targetReps: number;
  targetWeight: number;
  targetRestSeconds: number;
}

export interface ProgramPlanExerciseCreateRequest {
  exerciseId: number;
  orderIndex: number;
  targetSets: number;
  targetReps: number;
  targetWeight: number;
  targetRestSeconds: number;
  sets: ProgramPlanSetCreateRequest[];
}

export interface ProgramPlanCreateRequest {
  title: string;
  day: number;
  weekNumber: number;
  description: string;
  exercises: ProgramPlanExerciseCreateRequest[];
}

export interface ProgramCreateRequest {
  categoryId: number;
  programName: string;
  description: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "";
  programType: "PERSONAL";
  status: "DRAFT";
  plans: ProgramPlanCreateRequest[];
}

export interface ProgramUpdateRequest {
  categoryId: number;
  programName: string;
  description: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "";
  programType: "PERSONAL";
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  plans: ProgramPlanCreateRequest[];
}

export interface ProgramPlanMetadata {
  id: number;
  userId: number;
  programId: number;
  programName: string;
  weekNumber: number;
  day: number;
  title: string;
  description: string;
  createdAt: string;
  exerciseCount: number;
  totalVolume: number;
  isRecent?: boolean;
}

export interface ProgramDetailResponse {
  id: number;
  categoryId: number;
  categoryName?: string;
  createdUserId: number;
  programName: string;
  description: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  programType: "PERSONAL" | "SHARED" | "POPULAR";
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  likeCount?: number;
  useCount: number;
  weeks: number;
  isRecent?: boolean;
  createdAt: string;
  updatedAt: string;
  plans?: ProgramPlanMetadata[];
  maxWeekNumber?: number;
  lastExercisedPlanId?: number | null;
}
