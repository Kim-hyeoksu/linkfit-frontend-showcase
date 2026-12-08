import { api } from "@/shared/api";

type GetSessionsParams = {
  userId: number | string;
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
  status?: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
  isPt?: boolean; // PT수업/개인운동 필터 파라미터 추가
};

export const getSessions = async ({
  userId,
  from,
  to,
  status,
  isPt,
}: GetSessionsParams) => {
  const response = await api.get("/api/sessions", {
    params: { userId, from, to, status, isPt },
  });

  return response.data;
};
