import { api } from "@/shared/api/axios";
import { CommentListResponse } from "../model/types";

/**
 * 게시글의 댓글 목록을 조회합니다.
 * @param postId 게시글 ID
 * @param page 페이지 번호 (0부터 시작)
 * @param size 페이지 크기
 */
export const getComments = async (
  postId: number,
  page: number = 0,
  size: number = 50,
  parentId?: number,
): Promise<CommentListResponse> => {
  const response = await api.get(`/api/posts/${postId}/comments`, {
    params: { page, size, parentId },
  });
  return response.data;
};
