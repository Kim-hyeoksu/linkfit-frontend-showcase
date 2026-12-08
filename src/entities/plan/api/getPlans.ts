import { api } from "@/shared/api/axios";
import { PlanListResponse } from "../model/types";

export const getPlans = async (id: number): Promise<PlanListResponse> => {
  const url = `/api/plans?programId=${id}&page=0&size=50&sort=createdAt`;

  try {
    const response = await api.get<PlanListResponse>(url);
    return response.data;
  } catch (error) {
    console.error("❌ [getPlans] 실패:", error);
    throw error;
  }
};
