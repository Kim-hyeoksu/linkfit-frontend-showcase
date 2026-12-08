import { api } from "@/shared/api/axios";
import { Comment, CreateCommentRequest } from "../model/types";

/**
 * 게시글에 댓글을 작성합니다.
 * @param postId 게시글 ID
 * @param data 댓글 작성 데이터
 */
export const createComment = async (
  postId: number,
  data: CreateCommentRequest,
): Promise<Comment> => {
  const response = await api.post(`/api/posts/${postId}/comments`, data);
  return response.data;
};
