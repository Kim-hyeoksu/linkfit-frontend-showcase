import { api } from "@/shared/api";

export const deleteExercise = async (exerciseId: number): Promise<void> => {
  await api.delete(`/api/exercises/${exerciseId}`);
};
