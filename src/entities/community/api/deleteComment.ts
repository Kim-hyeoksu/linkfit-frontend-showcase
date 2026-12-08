import { api } from "@/shared/api/axios";

/**
 * 댓글을 삭제합니다.
 * @param postId 게시글 ID
 * @param commentId 댓글 ID
 */
export const deleteComment = async (
  postId: number,
  commentId: number,
): Promise<void> => {
  await api.delete(`/api/posts/${postId}/comments/${commentId}`);
};
