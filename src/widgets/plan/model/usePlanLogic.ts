import { useState } from "react";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { updatePlan, type PlanDetailDto } from "@/entities/plan";
import { PLAN_QUERY_KEYS } from "@/entities/plan/api/queries";
import type { ClientExercise, ClientSet, Exercise } from "@/entities/exercise";
import type { ActiveSessionDto } from "@/entities/session";

export const usePlanLogic = (
  initialPlanDetail: PlanDetailDto | ActiveSessionDto,
  setExercises: React.Dispatch<React.SetStateAction<ClientExercise[]>>,
) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editedTitle, setEditedTitle] = useState(
    (initialPlanDetail as PlanDetailDto)?.title || "",
  );
  const [editedDescription, setEditedDescription] = useState(
    (initialPlanDetail as PlanDetailDto)?.description || "",
  );

  const queryClient = useQueryClient();
  const params = useParams();
  const routePlanId = params?.planId ? Number(params.planId) : null;

  const handleUpdatePlan = async (
    exercises: ClientExercise[],
    showToast?: (message: string, type: "success" | "error") => void,
  ) => {
    setIsUpdating(true);
    try {
      // PlanDetailDto 타입인지 확인 (간단한 체크)
      const planDetail = initialPlanDetail as PlanDetailDto;

      const planUpdatePayload = {
        title: editedTitle.trim() || planDetail.title,
        description: editedDescription,
        day: planDetail.day,
        weekNumber: planDetail.weekNumber,
        weekDay: planDetail.weekDay,
        exercises: exercises.map((exercise, index) => ({
          exerciseId: exercise.exerciseId,
          orderIndex: index,
          targetReps: exercise.targetReps || 0,
          targetSets: exercise.sets.length,
          targetWeight: exercise.targetWeight || 0,
          targetRestSeconds: exercise.targetRestSeconds || 60,
          sets: exercise.sets.map((set, setIndex) => ({
            setOrder: setIndex + 1,
            targetReps: set.reps || set.targetReps || 0,
            targetWeight: set.weight || set.targetWeight || 0,
            targetRestSeconds: set.restSeconds || set.targetRestSeconds || 0,
          })),
        })),
      };

      const actualPlanId = routePlanId ?? planDetail.id;

      await updatePlan({
        planId: actualPlanId,
        plan: planUpdatePayload,
      });

      // 캐시 무효화: 플랜 상세 및 관련 목록 갱신
      queryClient.invalidateQueries({ queryKey: PLAN_QUERY_KEYS.all });

      setIsEditing(false);
      showToast?.("플랜이 수정되었습니다", "success");
    } catch (error) {
      console.error("Failed to update plan:", error);
      showToast?.("플랜 수정에 실패했습니다", "error");
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleEditMode = () => {
    setIsEditing((prev) => !prev);
  };

  // 플랜 모드: 운동 추가 (로컬 상태만 업데이트)
  const handleAddExerciseToPlan = (
    exercise: Exercise,
    currentExercisesLength: number,
  ) => {
    const tempSessionExerciseId = -(
      Date.now() + Math.floor(Math.random() * 1000)
    );

    const targetSets = exercise.targetSets || 3;
    const targetReps = exercise.targetReps || 10;
    const targetWeight = exercise.targetWeight || 0;
    const targetRestSeconds = exercise.targetRestSeconds || 60;

    const newClientExercise: ClientExercise = {
      sessionExerciseId: tempSessionExerciseId,
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      bodyPart: exercise.bodyPart,
      exerciseImagePath: exercise.imagePath,
      targetSets,
      targetReps,
      targetWeight,
      targetRestSeconds,
      restSeconds: targetRestSeconds,
      equipment: exercise.equipment,
      orderIndex: currentExercisesLength,
      sets: [],
    };

    const initialSets: ClientSet[] = Array.from(
      { length: targetSets },
      (_, i) => ({
        id: -(Date.now() + i + Math.floor(Math.random() * 1000)),
        sessionExerciseId: tempSessionExerciseId,
        setOrder: i + 1,
        reps: targetReps,
        weight: targetWeight,
        restSeconds: targetRestSeconds,
        targetReps,
        targetWeight,
        targetRestSeconds,
        status: "IN_PROGRESS",
      }),
    );

    newClientExercise.sets = initialSets;
    setExercises((prev) => [...prev, newClientExercise]);
  };

  // 플랜 모드: 세트 추가 (로컬 상태만 업데이트)
  const handleAddSetToPlan = (exerciseId: number) => {
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.sessionExerciseId !== exerciseId) return ex;

        const lastSet = ex.sets[ex.sets.length - 1];
        const newSetOrder = ex.sets.length + 1;
        const targetReps = lastSet?.targetReps ?? ex.targetReps ?? 0;
        const targetWeight = lastSet?.targetWeight ?? ex.targetWeight ?? 0;
        const targetRestSeconds = ex.restSeconds ?? 60;

        const newSet: ClientSet = {
          id: -(Date.now() + Math.floor(Math.random() * 1000)),
          sessionExerciseId: ex.sessionExerciseId,
          setOrder: newSetOrder,
          reps: targetReps,
          weight: targetWeight,
          restSeconds: targetRestSeconds,
          targetReps,
          targetWeight,
          targetRestSeconds,
          status: "IN_PROGRESS",
        };

        return {
          ...ex,
          sets: [...ex.sets, newSet],
        };
      }),
    );
  };

  // 플랜 모드: 세트 삭제 (로컬 상태만 업데이트)
  const handleDeleteSetFromPlan = (
    exerciseId: number | string,
    setId: number | string,
  ) => {
    setExercises((prev) =>
      prev.map((exercise) => {
        if (exercise.sessionExerciseId !== exerciseId) return exercise;
        return {
          ...exercise,
          sets: exercise.sets.filter((set) => set.id !== setId),
        };
      }),
    );
  };

  // 플랜 모드: 운동 삭제 (로컬 상태만 업데이트)
  const handleDeleteExerciseFromPlan = (exerciseId: number | string) => {
    setExercises((prev) =>
      prev.filter((ex) => ex.sessionExerciseId !== exerciseId),
    );
  };

  return {
    isEditing,
    isUpdating,
    editedTitle,
    setEditedTitle,
    editedDescription,
    setEditedDescription,
    handleUpdatePlan,
    toggleEditMode,
    setIsEditing,
    handleAddExerciseToPlan,
    handleAddSetToPlan,
    handleDeleteSetFromPlan,
    handleDeleteExerciseFromPlan,
  };
};
