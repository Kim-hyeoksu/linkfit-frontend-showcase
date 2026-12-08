import { api } from "@/shared/api/axios";
import { Post } from "../model/types";

/**
 * 게시글 상세 정보를 조회합니다.
 * @param postId 게시글 ID
 */
export const getPost = async (postId: number): Promise<Post> => {
  const response = await api.get(`/api/posts/${postId}`);
  return response.data;
};
