import { api } from "@/shared/api/axios";
import { ToggleLikeResponse } from "../model/types";

/**
 * 게시글 좋아요를 토글합니다.
 * @param postId 게시글 ID
 */
export const toggleLike = async (
  postId: number,
): Promise<ToggleLikeResponse> => {
  const response = await api.post(`/api/posts/${postId}/likes`);
  return response.data;
};
