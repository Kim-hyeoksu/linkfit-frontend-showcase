import { api } from "@/shared/api/axios";

/**
 * 특정 신체 기록을 삭제합니다.
 * @param metricId 삭제할 신체 기록 ID
 * @returns 삭제 성공 여부 (boolean)
 */
export const deleteBodyMetric = async (metricId: number): Promise<boolean> => {
  try {
    await api.delete(`/api/users/me/body-metrics/${metricId}`);
    return true;
  } catch (error) {
    console.error("신체 기록 삭제 실패:", error);
    return false;
  }
};
