import { api } from "@/shared/api/axios";


export const rejectMatching = async (matchingId: number): Promise<void> => {
  await api.post(`/api/matchings/${matchingId}/reject`);
};
