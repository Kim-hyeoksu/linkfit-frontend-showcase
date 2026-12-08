import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getSessions } from "./getSessions";
import { getSession } from "./getSession";

export const SESSION_QUERY_KEYS = {
  all: ["sessions"] as const,
  list: (userId: number | string, from: string, to: string, status?: string, isPt?: boolean) =>
    [...SESSION_QUERY_KEYS.all, "list", userId, from, to, status, isPt] as const,
  detail: (sessionId: number) =>
    [...SESSION_QUERY_KEYS.all, "detail", sessionId] as const,
};

export const useGetSessions = (
  params: {
    userId: number | string;
    from: string;
    to: string;
    status?: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
    isPt?: boolean; // PT수업/개인운동 필터 파라미터 추가
  },
  enabled: boolean = true,
) => {
  return useQuery({
    queryKey: SESSION_QUERY_KEYS.list(
      params.userId,
      params.from,
      params.to,
      params.status,
      params.isPt,
    ),
    queryFn: () => getSessions(params),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
};

export const useGetSession = (
  sessionId: number,
  enabled: boolean = true,
) => {
  return useQuery({
    queryKey: SESSION_QUERY_KEYS.detail(sessionId),
    queryFn: () => getSession(sessionId),
    enabled,
    staleTime: 5 * 60 * 1000,
  });
};

export const useInvalidateSessions = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({
      queryKey: SESSION_QUERY_KEYS.all,
      refetchType: "none",
    });
  };

  const invalidateList = () => {
    queryClient.invalidateQueries({
      queryKey: [...SESSION_QUERY_KEYS.all, "list"],
      refetchType: "none",
    });
  };

  const invalidateDetail = (sessionId: number) => {
    queryClient.invalidateQueries({
      queryKey: SESSION_QUERY_KEYS.detail(sessionId),
      refetchType: "none",
    });
  };

  return { invalidate, invalidateList, invalidateDetail };
};
