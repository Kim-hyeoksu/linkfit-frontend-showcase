import { api } from "@/shared/api/axios";
import { Post, UpdatePostRequest } from "../model/types";

/**
 * 게시글을 수정합니다.
 * @param postId 게시글 ID
 * @param data 수정할 데이터
 */
export const updatePost = async (
  postId: number,
  data: UpdatePostRequest,
): Promise<Post> => {
  const response = await api.patch(`/api/posts/${postId}`, data);
  return response.data;
};
