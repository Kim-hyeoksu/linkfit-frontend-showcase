import { api } from "@/shared/api/axios";
import { PlanDetailDto } from "../model/types";

export const getPlanDetail = async (planId: number): Promise<PlanDetailDto> => {
  // planId 유효성 검사
  if (!planId || planId <= 0) {
    console.error("❌ [getPlanDetail] 유효하지 않은 planId:", planId);
    throw new Error("Invalid planId");
  }

  try {
    const response = await api.get(`/api/plans/${planId}`);
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      console.error("❌ [getPlanDetail] 플랜을 찾을 수 없습니다. planId:", planId);
    } else {
      console.error("❌ [getPlanDetail] 요청 실패:", error);
    }
    throw error;
  }
};
