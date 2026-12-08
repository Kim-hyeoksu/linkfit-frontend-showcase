import { api } from "@/shared/api";
import { Program, ProgramUpdateRequest } from "@/entities/program";

export const updateProgram = async (
  programId: number,
  program: ProgramUpdateRequest,
): Promise<Program> => {
  const { data } = await api.put<Program>(
    `/api/programs/${programId}`,
    program,
  );
  return data;
};
