import { api } from "@/shared/api";

export const deleteProgram = async (programId: number): Promise<void> => {
  await api.delete(`/api/programs/${programId}`);
};
