import { v4 as uuidv4 } from "uuid";
import type { LocalSessionData, LocalSessionExercise, LocalSessionSet } from "./types";

export const LOCAL_SESSION_KEY = "showcase_local_session_data";

export const loadLocalSession = (storage: Storage = localStorage): LocalSessionData | null => {
  const raw = storage.getItem(LOCAL_SESSION_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as LocalSessionData;
};

export const saveLocalSession = (data: LocalSessionData, storage: Storage = localStorage): void => {
  storage.setItem(LOCAL_SESSION_KEY, JSON.stringify(data));
};

export const clearLocalSession = (storage: Storage = localStorage): void => {
  storage.removeItem(LOCAL_SESSION_KEY);
};

const editSession = (edit: (session: LocalSessionData) => void, storage: Storage): void => {
  const session = loadLocalSession(storage);
  if (!session || session.status !== "IN_PROGRESS") return;
  edit(session);
  saveLocalSession(session, storage);
};

export const updateLocalSet = (
  exerciseId: string, setId: string, updates: Partial<LocalSessionSet>, storage: Storage = localStorage,
): void => editSession((session) => {
  const set = session.exercises.find((ex) => ex.tempId === exerciseId)?.sets.find((s) => s.tempId === setId);
  if (set) Object.assign(set, updates);
}, storage);

export const addLocalSet = (
  exerciseId: string, set: Omit<LocalSessionSet, "tempId">, storage: Storage = localStorage,
): void => editSession((session) => {
  session.exercises.find((ex) => ex.tempId === exerciseId)?.sets.push({ ...set, tempId: uuidv4() });
}, storage);

export const deleteLocalSet = (exerciseId: string, setId: string, storage: Storage = localStorage): void => {
  updateLocalSet(exerciseId, setId, { isDeleted: true }, storage);
};

export const addLocalExercise = (
  exercise: Omit<LocalSessionExercise, "tempId">, storage: Storage = localStorage,
): void => editSession((session) => {
  session.exercises.push({ ...exercise, tempId: uuidv4() });
}, storage);

export const deleteLocalExercise = (exerciseId: string, storage: Storage = localStorage): void => {
  editSession((session) => {
    const exercise = session.exercises.find((ex) => ex.tempId === exerciseId);
    if (exercise) exercise.isDeleted = true;
  }, storage);
};

// 미완료 위치 복원
export const getResumePosition = (session: LocalSessionData) => {
  for (const exercise of session.exercises.filter((ex) => !ex.isDeleted)) {
    const set = exercise.sets.find((s) => !s.isDeleted && s.status !== "COMPLETED");
    if (set) return { exerciseTempId: exercise.tempId, setTempId: set.tempId };
  }
  return null;
};
