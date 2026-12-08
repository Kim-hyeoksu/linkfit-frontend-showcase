import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { getMyPrograms } from "./getMyPrograms";
import { getPopularPrograms } from "./getPopularPrograms";
import { getProgramDetail } from "./getProgramDetail";
import { addProgram } from "./addProgram";
import { updateProgram } from "./updateProgram";
import { deleteProgram } from "./deleteProgram";
import { importProgram } from "./importProgram";
import {
  ProgramCreateRequest,
  ProgramUpdateRequest,
  ProgramDetailResponse,
} from "../model/types";
import { PLAN_QUERY_KEYS } from "@/entities/plan/api/queries";

export const PROGRAM_QUERY_KEYS = {
  all: ["programs"] as const,
  my: (params?: any) => [...PROGRAM_QUERY_KEYS.all, "my", params] as const,
  popular: (params?: any) =>
    [...PROGRAM_QUERY_KEYS.all, "popular", params] as const,
  detail: (programId: number) =>
    [...PROGRAM_QUERY_KEYS.all, "detail", programId] as const,
};

export const useGetMyPrograms = (params?: { page?: number; size?: number }) => {
  return useQuery({
    queryKey: PROGRAM_QUERY_KEYS.my(params),
    queryFn: () => getMyPrograms(params),
    staleTime: 5 * 60 * 1000, // 5분
  });
};

export const useGetPopularPrograms = (params?: {
  page?: number;
  size?: number;
}) => {
  return useQuery({
    queryKey: PROGRAM_QUERY_KEYS.popular(params),
    queryFn: () => getPopularPrograms(params),
    staleTime: 10 * 60 * 1000, // 10분
  });
};

export const useInfiniteGetMyPrograms = (size: number = 10) => {
  return useInfiniteQuery({
    queryKey: [...PROGRAM_QUERY_KEYS.my(), "infinite", size],
    queryFn: ({ pageParam = 0 }) =>
      getMyPrograms({ page: pageParam as number, size }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.last ? undefined : allPages.length;
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useInfiniteGetPopularPrograms = (size: number = 10) => {
  return useInfiniteQuery({
    queryKey: [...PROGRAM_QUERY_KEYS.popular(), "infinite", size],
    queryFn: ({ pageParam = 0 }) =>
      getPopularPrograms({ page: pageParam as number, size }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.last ? undefined : allPages.length;
    },
    staleTime: 10 * 60 * 1000,
  });
};

export const useGetProgramDetail = (programId: number, options?: any) => {
  return useQuery<ProgramDetailResponse>({
    queryKey: PROGRAM_QUERY_KEYS.detail(programId),
    queryFn: () => getProgramDetail(programId),
    staleTime: 5 * 60 * 1000,
    ...options,
  });
};

export const useAddProgram = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (program: ProgramCreateRequest) => addProgram(program),
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: PROGRAM_QUERY_KEYS.my(),
        refetchType: 'all'
      });
    },
  });
};

export const useUpdateProgram = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      programId,
      program,
    }: {
      programId: number;
      program: ProgramUpdateRequest;
    }) => updateProgram(programId, program),
    onSuccess: (_, variables) => {
      // 내 프로그램 목록만 무효화 (인기 프로그램 제외)
      queryClient.invalidateQueries({ 
        queryKey: PROGRAM_QUERY_KEYS.my(),
        refetchType: 'all'
      });
      // 특정 프로그램 상세 무효화
      queryClient.invalidateQueries({
        queryKey: PROGRAM_QUERY_KEYS.detail(variables.programId),
        refetchType: 'all'
      });
      // 해당 프로그램의 플랜 목록 무효화
      queryClient.invalidateQueries({ 
        queryKey: PLAN_QUERY_KEYS.all,
        refetchType: 'all'
      });
    },
  });
};
export const useDeleteProgram = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (programId: number) => deleteProgram(programId),
    onSuccess: () => {
      // 내 프로그램 목록만 무효화 (인기 프로그램 제외)
      queryClient.invalidateQueries({
        queryKey: PROGRAM_QUERY_KEYS.my(),
        refetchType: "all",
      });
      // 프로그램 상세 캐시도 초기화
      queryClient.removeQueries({ queryKey: [...PROGRAM_QUERY_KEYS.all, "detail"] });
      // 연관된 플랜 캐시도 무효화
      queryClient.invalidateQueries({
        queryKey: PLAN_QUERY_KEYS.all,
        refetchType: "all",
      });
    },
  });
};

export const useImportProgram = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      programId,
      categoryId,
    }: {
      programId: number;
      categoryId: number;
    }) => importProgram(programId, categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: PROGRAM_QUERY_KEYS.my(),
        refetchType: "all",
      });
    },
  });
};
