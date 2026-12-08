import { api } from "@/shared/api";
import { Exercise } from "../model/types";

export interface CreateExerciseRequest {
  name: string;
  category: string;
  bodyPart: string;
  equipment?: string;
  description?: string;
  defaultSets?: number;
  defaultReps?: number;
  defaultWeight?: number;
  defaultRestSeconds?: number;
}

export const createExercise = async (
  data: CreateExerciseRequest,
): Promise<Exercise> => {
  const response = await api.post(`/api/exercises`, data);
  return response.data;
};
