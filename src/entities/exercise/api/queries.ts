import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMuscleHeatmap } from "./getMuscleHeatmap";
import { getMuscleSessions } from "./getMuscleSessions";
import { SESSION_QUERY_KEYS } from "@/entities/session/api/queries";
import { PLAN_QUERY_KEYS } from "@/entities/plan/api/queries";
import { PROGRAM_QUERY_KEYS } from "@/entities/program/api/queries";
import { getExercises } from "./getExercises";
import { getExerciseDetail } from "./getExerciseDetail";
import { getExerciseHistory } from "./getExerciseHistory";
import { createExercise, CreateExerciseRequest } from "./createExercise";
import { updateExercise, UpdateExerciseRequest } from "./updateExercise";
import { deleteExercise } from "./deleteExercise";
import { useMutation } from "@tanstack/react-query";
import { Exercise } from "../model/types";

export const EXERCISE_QUERY_KEYS = {
  all: ["exercise"] as const,
  list: () => ["exercise", "list"] as const,
  heatmap: (startDate?: string, endDate?: string) =>
    ["exercise", "heatmap", startDate, endDate] as const,
  muscleSessions: (muscleName: string, startDate?: string, endDate?: string) =>
    ["exercise", "muscleSessions", muscleName, startDate, endDate] as const,
  detail: (exerciseId: number) => ["exercise", "detail", exerciseId] as const,
  history: (exerciseId: number, sortOrder?: string) =>
    ["exercise", "history", exerciseId, sortOrder] as const,
};

export const useGetMuscleHeatmap = (startDate?: string, endDate?: string) => {
  return useQuery({
    queryKey: EXERCISE_QUERY_KEYS.heatmap(startDate, endDate),
    queryFn: () => getMuscleHeatmap({ startDate, endDate }),
    staleTime: 60 * 60 * 1000, // 1시간 캐싱
  });
};

export const useGetMuscleSessions = (params: {
  muscleName: string;
  startDate: string;
  endDate: string;
}) => {
  return useQuery({
    queryKey: EXERCISE_QUERY_KEYS.muscleSessions(
      params.muscleName,
      params.startDate,
      params.endDate,
    ),
    queryFn: () => getMuscleSessions(params),
    staleTime: 60 * 60 * 1000, // 1시간 캐싱
    enabled: !!params.muscleName && !!params.startDate && !!params.endDate,
  });
};

export const useGetExercises = () => {
  return useQuery({
    queryKey: EXERCISE_QUERY_KEYS.list(),
    queryFn: getExercises,
    staleTime: 60 * 60 * 1000, // 1시간 캐싱
  });
};

export const useGetExerciseDetail = (exerciseId: number | null) => {
  return useQuery({
    queryKey: EXERCISE_QUERY_KEYS.detail(Number(exerciseId)),
    queryFn: () => getExerciseDetail(Number(exerciseId)),
    staleTime: 60 * 60 * 1000, // 1시간 캐싱
    enabled: !!exerciseId,
  });
};

export const useGetExerciseHistory = (params: {
  exerciseId: number | null;
  sortOrder?: "desc" | "asc";
}) => {
  return useQuery({
    queryKey: EXERCISE_QUERY_KEYS.history(
      Number(params.exerciseId),
      params.sortOrder,
    ),
    queryFn: () =>
      getExerciseHistory({
        exerciseId: Number(params.exerciseId),
        size: 100,
        sortOrder: params.sortOrder,
      }),
    staleTime: 60 * 60 * 1000, // 1시간 캐싱
    enabled: !!params.exerciseId,
  });
};

/**
 * 운동 세션 완료 시 관련 캐시를 무효화하는 훅
 */
export const useInvalidateExercise = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    return Promise.all([
      // 1. 운동 관련 모든 쿼리 무효화 (heatmap, muscleSessions, detail, history 등)
      queryClient.invalidateQueries({ queryKey: EXERCISE_QUERY_KEYS.all }),

      // 2. 대시보드 요약 정보 무효화
      queryClient.invalidateQueries({ queryKey: ["dashboard", "summary"] }),

      // 3. 세션 목록 및 활성 세션 정보 무효화
      queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEYS.all }),

      // 4. 플랜 목록 및 상세 무효화
      queryClient.invalidateQueries({ queryKey: PLAN_QUERY_KEYS.all }),

      // 5. 프로그램 상세 무효화
      queryClient.invalidateQueries({ queryKey: PROGRAM_QUERY_KEYS.all }),
    ]);
  };

  return { invalidate };
};

export const useCreateExercise = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateExerciseRequest) => createExercise(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: EXERCISE_QUERY_KEYS.list() });
    },
  });
};

export const useUpdateExercise = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exerciseId,
      data,
    }: {
      exerciseId: number;
      data: UpdateExerciseRequest;
    }) => updateExercise(exerciseId, data),
    onSuccess: (_, { exerciseId }) => {
      // 1. 운동 관련 모든 쿼리 무효화 (목록, 상세, 히스토리, 맵 등)
      queryClient.invalidateQueries({ queryKey: EXERCISE_QUERY_KEYS.all });
      
      // 2. 운동 정보를 포함할 수 있는 세션, 플랜, 프로그램 관련 쿼리도 연쇄적으로 무효화
      queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: PLAN_QUERY_KEYS.all });
      queryClient.invalidateQueries({ queryKey: PROGRAM_QUERY_KEYS.all });
    },
  });
};

export const useDeleteExercise = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (exerciseId: number) => deleteExercise(exerciseId),
    // ⚡️ 1. 낙관적 업데이트: API 호출 전 즉시 UI에서 항목 제거
    onMutate: async (deletedExerciseId: number) => {
      // 진행 중인 refetch 취소하여 경쟁 상태 방어
      await queryClient.cancelQueries({ queryKey: EXERCISE_QUERY_KEYS.list() });

      // 이전 목록 스냅샷 백업
      const previousExercises = queryClient.getQueryData<Exercise[]>(
        EXERCISE_QUERY_KEYS.list(),
      );

      // 캐시에서 즉시 삭제 반영 (0ms 체감 속도)
      queryClient.setQueryData<Exercise[]>(
        EXERCISE_QUERY_KEYS.list(),
        (old) => (old ? old.filter((ex) => ex.id !== deletedExerciseId) : []),
      );

      // 에러 발생 시 롤백을 위해 context 반환
      return { previousExercises };
    },
    // 🛡️ 2. 에러 발생 시 이전 스냅샷으로 롤백
    onError: (_err, _deletedId, context) => {
      if (context?.previousExercises) {
        queryClient.setQueryData(
          EXERCISE_QUERY_KEYS.list(),
          context.previousExercises,
        );
      }
    },
    // 🔄 3. 작업 완료 후 서버와 최종 동기화
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: EXERCISE_QUERY_KEYS.list() });
    },
  });
};
