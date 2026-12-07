import { api } from "@/shared/api/axios";
import { MatchingResponse } from "../model/types";


export const updateTraineeMatchingInfo = async (
  traineeId: number,
  realName: string | undefined,
  totalSessions: number,
  remainingSessions: number
): Promise<MatchingResponse> => {
  const response = await api.patch(`/api/trainers/trainees/${traineeId}/matching-info`, {
    realName,
    totalSessions,
    remainingSessions,
  });
  return response.data as MatchingResponse;
};
