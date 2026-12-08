import { api } from "@/shared/api";

export const deleteStandalonePlan = async (planId: number): Promise<void> => {
  await api.delete(`/api/plans/${planId}`);
};
