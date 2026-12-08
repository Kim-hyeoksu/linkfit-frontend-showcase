import { api } from "@/shared/api/axios";
import { Comment } from "../model/types";

/**
 * 특정 댓글의 답글 목록을 조회합니다.
 * @param postId 게시글 ID
 * @param commentId 부모 댓글 ID
 * @param page 페이지 번호 (0부터 시작)
 * @param size 페이지 크기
 */
export const getReplies = async (
  postId: number,
  commentId: number,
  page: number = 0,
  size: number = 50,
): Promise<Comment[]> => {
  const response = await api.get(
    `/api/posts/${postId}/comments/${commentId}/replies`,
    {
      params: { page, size },
    },
  );
  return response.data;
};
