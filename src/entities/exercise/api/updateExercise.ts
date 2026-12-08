import { api } from "@/shared/api";
import { Exercise } from "../model/types";

export interface UpdateExerciseRequest {
  name: string;
  category: string;
  bodyPart: string;
  equipment: string;
  description: string;
}

export const updateExercise = async (
  exerciseId: number,
  data: UpdateExerciseRequest,
): Promise<Exercise> => {
  const response = await api.put(`/api/exercises/${exerciseId}`, data);
  return response.data;
};
