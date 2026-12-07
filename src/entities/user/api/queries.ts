import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getUserMe } from "./getUserMe";
import { acceptMatching } from "./acceptMatching";
import { rejectMatching } from "./rejectMatching";
import { updateTraineeMatchingInfo } from "./updateTraineeMatchingInfo";

export const USER_QUERY_KEYS = {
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
