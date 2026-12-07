import { api } from "@/shared/api/axios";
import { MatchingResponse } from "../model/types";


export const acceptMatching = async (matchingId: number): Promise<MatchingResponse> => {
  const response = await api.post(`/api/matchings/${matchingId}/accept`);
  return response.data as MatchingResponse;
};
