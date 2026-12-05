"use client";

import { ExerciseCard } from "@/entities/exercise/ui/ExerciseCard";
import type { ClientExercise } from "@/entities/exercise/model/originalTypes";
import type { LocalSessionExercise } from "@/entities/session/model/types";

interface Props {
  exercise: LocalSessionExercise;
  id: number;
  current: boolean;
  nextSetId: string | null;
  editable: boolean;
  onSelect: (id: number) => void;
  onUpdate: (setTempId: string, values: { weight: number; reps: number }) => void;
  onToggle: (setTempId: string) => void;
  onDeleteSet: (setTempId: string) => void;
  onDeleteExercise: () => void;
  onAddSet: () => void;
}

export function LocalExerciseCard({ exercise, id, current, nextSetId, editable, onSelect, onUpdate, onToggle, onDeleteSet, onDeleteExercise, onAddSet }: Props) {
  const sets = exercise.sets.map((set, index) => ({ ...set, id: index + 1, sessionExerciseId: id })).filter((set) => !set.isDeleted);
  const data: ClientExercise = { ...exercise, sessionExerciseId: id, restSeconds: exercise.targetRestSeconds, sets };
  const tempId = (setId: number) => exercise.sets[setId - 1].tempId;
  return <div>
    <ExerciseCard exercise={data} sets={sets} isCurrent={current} currentExerciseId={current ? id : 0}
      currentExerciseSetId={exercise.sets.findIndex((set) => set.tempId === nextSetId) + 1}
      isSessionStarted={editable} onClickExercise={onSelect} onClickHistory={() => { window.location.href = "/visualization"; }}
      onUpdateSet={(_, setId, values) => onUpdate(tempId(setId), values)}
      onClickSetCheckBtn={(_, set) => { if (editable) onToggle(tempId(set.id)); }}
      addSets={onAddSet} onDeleteSet={(_, setId) => onDeleteSet(tempId(setId))} onDeleteExercise={onDeleteExercise}
    />
    {exercise.sets.filter((set) => !set.isDeleted && set.tempId === nextSetId).map((set) => <span key={set.tempId} className="sr-only">{set.setOrder}세트 · 다음 진행 위치</span>)}
  </div>;
}
