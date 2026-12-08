import { api } from "@/shared/api";
import { ProgramDetailResponse } from "@/entities/program";

/**
 * 프로그램 메타데이터를 조회합니다 (플랜 목록 제외).
 */
export const getProgramDetail = async (
  programId: number,
): Promise<ProgramDetailResponse> => {
  const { data } = await api.get<ProgramDetailResponse>(
    `/api/programs/${programId}`,
  );
  return data;
};
