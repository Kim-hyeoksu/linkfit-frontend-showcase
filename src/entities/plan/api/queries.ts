import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { getPlans } from "./getPlans";
import { getPlanDetail } from "./getPlanDetail";
import { getStandalonePlans } from "./getStandalonePlans";
import {
  createStandalonePlan,
  CreatePlanRequest,
} from "./createStandalonePlan";
import { deleteStandalonePlan } from "./deleteStandalonePlan";
import { PlanListResponse, PlanDetailDto } from "../model/types";

export const PLAN_QUERY_KEYS = {
  all: ["plans"] as const,
  list: (filters?: any) => [...PLAN_QUERY_KEYS.all, "list", filters] as const,
  detail: (id: string) => [...PLAN_QUERY_KEYS.all, "detail", id] as const,
  standalone: (params?: any) =>
    [...PLAN_QUERY_KEYS.all, "standalone", params] as const,
};

export const useGetPlans = (filters?: any, options?: any) => {
  return useQuery<PlanListResponse>({
    queryKey: PLAN_QUERY_KEYS.list(filters),
    queryFn: () => getPlans(filters),
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

export const useGetPlanDetail = (planId: number, options?: any) => {
  // planId 유효성 검사
  const isValidPlanId = planId && planId > 0;

  return useQuery<PlanDetailDto>({
    queryKey: PLAN_QUERY_KEYS.detail(String(planId)),
    queryFn: () => getPlanDetail(planId),
    enabled: isValidPlanId && (options?.enabled ?? true),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    ...options,
  });
};

export const useGetStandalonePlans = (params?: any) => {
  return useQuery({
    queryKey: PLAN_QUERY_KEYS.standalone(params),
    queryFn: () => getStandalonePlans(params),
    staleTime: 5 * 60 * 1000,
  });
};

export const useInfiniteGetStandalonePlans = (size: number = 10) => {
  return useInfiniteQuery({
    queryKey: [...PLAN_QUERY_KEYS.standalone(), "infinite", size],
    queryFn: ({ pageParam = 0 }) =>
      getStandalonePlans({ page: pageParam, size }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.last ? undefined : allPages.length;
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateStandalonePlan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePlanRequest) => createStandalonePlan(data),
    onSuccess: () => {
      // 플랜 목록 관련 모든 쿼리 무효화 및 즉시 리페치 설정
      queryClient.invalidateQueries({
        queryKey: PLAN_QUERY_KEYS.all,
        refetchType: "all",
      });
    },
  });
};

export const useDeleteStandalonePlan = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: number) => deleteStandalonePlan(planId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: PLAN_QUERY_KEYS.all,
        refetchType: "all",
      });
    },
  });
};
