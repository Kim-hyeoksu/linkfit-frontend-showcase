"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { ExerciseCard } from "@/entities/exercise/ui/ExerciseCard";
import { toOriginalExercise } from "@/entities/exercise/model/toOriginalExercise";
import type { ClientExercise } from "@/entities/exercise/model/types";
import { postMessageToNative } from "@/shared/utils/webview-bridge";

export const DRAG_CLICK_GUARD_MS = 400;

export interface ReorderableExerciseItemProps {
  exercise: ClientExercise;
  isCurrent: boolean;
  onCardClick: (exerciseId: number) => void;
  onToggleSet: (exerciseId: number, setId: number) => void;
}

export function ReorderableExerciseItem({ exercise, isCurrent, onCardClick, onToggleSet }: ReorderableExerciseItemProps) {
  const dragControls = useDragControls();
  const [dragging, setDragging] = useState(false);
  const wasDragged = useRef(false);
  const nativeLocked = useRef(false);
  const releaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const releaseNative = useCallback(() => {
    if (!nativeLocked.current) return;
    nativeLocked.current = false;
    postMessageToNative("DRAG_END");
  }, []);

  const finishDrag = useCallback(() => {
    releaseNative();
    setDragging(false);
    if (!wasDragged.current) return;
    if (releaseTimer.current) clearTimeout(releaseTimer.current);
    releaseTimer.current = setTimeout(() => {
      wasDragged.current = false;
      releaseTimer.current = null;
    }, DRAG_CLICK_GUARD_MS);
  }, [releaseNative]);

  useEffect(() => {
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
    window.addEventListener("blur", finishDrag);
    return () => {
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
      window.removeEventListener("blur", finishDrag);
      if (releaseTimer.current) clearTimeout(releaseTimer.current);
      releaseNative();
    };
  }, [finishDrag, releaseNative]);

  return <Reorder.Item
    value={exercise}
    as="li"
    dragControls={dragControls}
    dragListener={false}
    onDragStart={() => {
      if (releaseTimer.current) clearTimeout(releaseTimer.current);
      wasDragged.current = true;
      setDragging(true);
    }}
    onDragEnd={finishDrag}
    dragPropagation={false}
    dragTransition={{ power: 0.1, timeConstant: 100 }}
    whileDrag={{ scale: 1.015, zIndex: 999, boxShadow: "0 8px 24px rgba(0, 0, 0, 0.1)" }}
    className="w-full rounded-[24px]"
    style={{ transform: "translateZ(0)", backfaceVisibility: "hidden" }}
    data-testid={`exercise-card-${exercise.sessionExerciseId}`}
    onPointerDownCapture={(event) => {
      const target = event.target as Element;
      if (event.button !== 0 || target.closest("button")?.getAttribute("aria-label") !== `${exercise.exerciseName} 순서 변경`) return;
      if (!nativeLocked.current) {
        nativeLocked.current = true;
        postMessageToNative("DRAG_START");
      }
    }}
  >
    <ExerciseCard
      exercise={toOriginalExercise(exercise)}
      sets={toOriginalExercise(exercise).sets}
      isCurrent={isCurrent}
      currentExerciseId={isCurrent ? exercise.sessionExerciseId : 0}
      currentExerciseSetId={0}
      isDraggableMode
      dragControls={dragControls}
      isDragging={dragging}
      wasDraggedRef={wasDragged}
      onClickExercise={onCardClick}
      onClickHistory={() => { window.location.href = "/visualization"; }}
      onClickSetCheckBtn={(id, set) => onToggleSet(id, set.id)}
      addSets={() => {}}
      onUpdateSet={() => {}}
      onDeleteSet={() => {}}
      onDeleteExercise={() => {}}
    />
  </Reorder.Item>;
}
