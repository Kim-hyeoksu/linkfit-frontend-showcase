import { v4 as uuidv4 } from "uuid";

/**
 * 로컬 세션 세트 데이터
 */
export interface LocalSessionSet {
  tempId: string; // 클라이언트 임시 ID
  id?: number; // 서버 ID (동기화 후 존재)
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

/**
 * 로컬 세션 운동 데이터
 */
export interface LocalSessionExercise {
  tempId: string; // 클라이언트 임시 ID (uuid)
  sessionExerciseId?: number; // 서버 ID (동기화 후 존재)
  exerciseId: number;
  exerciseName: string;
  bodyPart: string;
  exerciseImagePath?: string;
  orderIndex: number;
  targetSets: number;
  targetReps: number;
  targetWeight: number;
  targetRestSeconds: number;
  equipment: string;
  sets: LocalSessionSet[];
  isDeleted: boolean;
  isSessionOnly?: boolean;
}

/**
 * 로컬 세션 전체 데이터
 */
export interface LocalSessionData {
  sessionId: number | null; // 서버에서 받은 세션 ID (없으면 임시 ID)
  planId: number;
  planTitle?: string; // 로컬 세션 복원용 플랜 제목
  startedAt: string;
  status: "IN_PROGRESS" | "COMPLETED" | "DISCARDED";
  exercises: LocalSessionExercise[];
  memo: string;
  isSynced: boolean; // 서버와 동기화 여부
}

const LOCAL_SESSION_KEY = "local_session_data";

/**
 * 로컬 세션 로드
 */
export const loadLocalSession = (): LocalSessionData | null => {
  try {
    const data = localStorage.getItem(LOCAL_SESSION_KEY);
    if (!data) return null;
    return JSON.parse(data) as LocalSessionData;
  } catch (error) {
    console.error("Failed to load local session:", error);
    return null;
  }
};

/**
 * 로컬 세션 저장
 */
export const saveLocalSession = (data: LocalSessionData): void => {
  try {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Failed to save local session:", error);
  }
};

/**
 * 로컬 세션 정리
 */
export const clearLocalSession = (): void => {
  try {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  } catch (error) {
    console.error("Failed to clear local session:", error);
  }
};

/**
 * 세트 업데이트
 */
export const updateLocalSet = (
  exerciseTempId: string,
  setTempId: string,
  updates: Partial<LocalSessionSet>,
): void => {
  const session = loadLocalSession();
  if (!session) return;

  const exercise = session.exercises.find((ex) => ex.tempId === exerciseTempId);
  if (!exercise) return;

  const setIndex = exercise.sets.findIndex((s) => s.tempId === setTempId);
  if (setIndex === -1) return;

  exercise.sets[setIndex] = { ...exercise.sets[setIndex], ...updates };
  saveLocalSession(session);
};

/**
 * 세트 추가
 */
export const addLocalSet = (
  exerciseTempId: string,
  set: Omit<LocalSessionSet, "tempId">,
): void => {
  const session = loadLocalSession();
  if (!session) return;

  const exercise = session.exercises.find((ex) => ex.tempId === exerciseTempId);
  if (!exercise) return;

  const newSet: LocalSessionSet = {
    ...set,
    tempId: uuidv4(),
  };

  exercise.sets.push(newSet);
  saveLocalSession(session);
};

/**
 * 세트 삭제 (Soft Delete)
 */
export const deleteLocalSet = (
  exerciseTempId: string,
  setTempId: string,
): void => {
  const session = loadLocalSession();
  if (!session) return;

  const exercise = session.exercises.find((ex) => ex.tempId === exerciseTempId);
  if (!exercise) return;

  const setIndex = exercise.sets.findIndex((s) => s.tempId === setTempId);
  if (setIndex === -1) return;

  // Soft delete - 마크만 하고 실제 삭제하지 않음
  exercise.sets[setIndex].isDeleted = true;
  saveLocalSession(session);
};

/**
 * 운동 추가
 */
export const addLocalExercise = (
  exercise: Omit<LocalSessionExercise, "tempId">,
): void => {
  const session = loadLocalSession();
  if (!session) return;

  const newExercise: LocalSessionExercise = {
    ...exercise,
    tempId: uuidv4(),
  };

  session.exercises.push(newExercise);
  saveLocalSession(session);
};

/**
 * 운동 삭제 (Soft Delete)
 */
export const deleteLocalExercise = (exerciseTempId: string): void => {
  const session = loadLocalSession();
  if (!session) return;

  const exercise = session.exercises.find((ex) => ex.tempId === exerciseTempId);
  if (!exercise) return;

  // Soft delete - 마크만 하고 실제 삭제하지 않음
  exercise.isDeleted = true;
  saveLocalSession(session);
};

/**
 * 운동 업데이트
 */
export const updateLocalExercise = (
  exerciseTempId: string,
  updates: Partial<LocalSessionExercise>,
): void => {
  const session = loadLocalSession();
  if (!session) return;

  const exerciseIndex = session.exercises.findIndex(
    (ex) => ex.tempId === exerciseTempId,
  );
  if (exerciseIndex === -1) return;

  session.exercises[exerciseIndex] = {
    ...session.exercises[exerciseIndex],
    ...updates,
  };
  saveLocalSession(session);
};
