import { api } from "@/shared/api/axios";
import { User } from "../model/types";


export const getUserMe = async (): Promise<User | null> => {
  try {
    const response = await api.get("/api/users/me");
    return response.data as User;
  } catch (error) {
    console.error("내 정보 조회 실패:", error);
    return null;
  }
};
