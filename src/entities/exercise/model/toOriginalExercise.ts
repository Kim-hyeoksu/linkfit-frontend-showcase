import type { ClientExercise } from "./types";
import type { ClientExercise as OriginalExercise } from "./originalTypes";

export function toOriginalExercise(exercise: ClientExercise): OriginalExercise {
  return {
    ...exercise, targetReps: 10, targetWeight: 40, targetSets: exercise.sets.length,
    targetRestSeconds: 60, restSeconds: 60, equipment: "barbell",
    sets: exercise.sets.map((set) => ({ ...set, targetReps: set.reps, targetWeight: set.weight, targetRestSeconds: 60, restSeconds: 60 })),
  };
}
