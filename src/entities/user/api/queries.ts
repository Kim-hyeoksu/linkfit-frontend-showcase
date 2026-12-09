import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getUserMe } from "./getUserMe";
import { acceptMatching } from "./acceptMatching";
import { rejectMatching } from "./rejectMatching";
import { updateTraineeMatchingInfo } from "./updateTraineeMatchingInfo";

import { getBodyMetrics } from "./getBodyMetrics";
import { getLatestBodyMetric } from "./getLatestBodyMetric";
import { deleteBodyMetric } from "./deleteBodyMetric";
import type { BodyMetric } from "../model/types";

export const USER_QUERY_KEYS = {
  bodyMetrics: () => ["user", "body-metrics"] as const,
  latestBodyMetric: () => ["user", "body-metrics", "latest"] as const,
  me: () => ["user", "me"] as const,
  trainers: () => ["user", "trainers"] as const,
  trainees: () => ["user", "trainees"] as const,
  traineeProfile: (id: number) => ["user", "trainees", id, "profile"] as const,
};

export const useGetUserMe = (enabled: boolean = true) => {
  return useQuery({
    queryKey: USER_QUERY_KEYS.me(),
    queryFn: async () => {
      const data = await getUserMe();
      if (data === null) {
        throw new Error("User session not found");
      }
      return data;
    },
    enabled, // 조건부 실행
    staleTime: 5 * 60 * 1000,
    retry: false,
    refetchOnMount: false, // 마운트 시 자동 refetch 방지
    refetchOnReconnect: false, // 네트워크 재연결 시 refetch 방지
  });
};

export const useAcceptMatching = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (matchingId: number) => acceptMatching(matchingId),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEYS.trainers() });
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEYS.trainees() });
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEYS.me() });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
};

export const useRejectMatching = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (matchingId: number) => rejectMatching(matchingId),
    onSuccess: () => {

      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEYS.trainees() });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
};

export const useUpdateTraineeMatchingInfo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      traineeId,
      realName,
      totalSessions,
      remainingSessions,
    }: {
      traineeId: number;
      realName?: string;
      totalSessions: number;
      remainingSessions: number;
    }) => updateTraineeMatchingInfo(traineeId, realName, totalSessions, remainingSessions),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEYS.trainees() });
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.traineeProfile(variables.traineeId),
      });
    },
  });
};

export const useGetBodyMetrics = () => {
  return useQuery({
    queryKey: USER_QUERY_KEYS.bodyMetrics(),
    queryFn: getBodyMetrics,
    staleTime: 24 * 60 * 60 * 1000, // 24시간 (사용자 입력 전까지 변동 없음)
    gcTime: 2 * 60 * 60 * 1000, // 48시간 유지
  });
};

export const useGetLatestBodyMetric = () => {
  return useQuery({
    queryKey: USER_QUERY_KEYS.latestBodyMetric(),
    queryFn: getLatestBodyMetric,
    staleTime: 24 * 60 * 60 * 1000, // 24시간 (사용자 입력 전까지 변동 없음)
    gcTime: 2 * 60 * 60 * 1000, // 48시간 유지
  });
};

export const useDeleteBodyMetric = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (metricId: number) => {
      const deleted = await deleteBodyMetric(metricId);
      if (!deleted) throw new Error("신체 기록 삭제에 실패했습니다.");
      return deleted;
    },
    onMutate: async (deletedMetricId: number) => {
      await queryClient.cancelQueries({
        queryKey: USER_QUERY_KEYS.bodyMetrics(),
      });

      const previousMetrics = queryClient.getQueryData<BodyMetric[]>(
        USER_QUERY_KEYS.bodyMetrics(),
      );

      queryClient.setQueryData<BodyMetric[]>(
        USER_QUERY_KEYS.bodyMetrics(),
        (old) => (old ? old.filter((m) => m.id !== deletedMetricId) : []),
      );

      return { previousMetrics };
    },
    onError: (_err, _deletedId, context) => {
      if (context?.previousMetrics) {
        queryClient.setQueryData(
          USER_QUERY_KEYS.bodyMetrics(),
          context.previousMetrics,
        );
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.bodyMetrics(),
        refetchType: "all",
      });
      queryClient.invalidateQueries({
        queryKey: USER_QUERY_KEYS.latestBodyMetric(),
        refetchType: "all",
      });
      queryClient.invalidateQueries({
        queryKey: ["dashboard", "summary"],
        refetchType: "all",
      });
    },
  });
};
