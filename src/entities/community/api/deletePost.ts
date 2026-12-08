import { api } from "@/shared/api/axios";

/**
 * 게시글을 삭제합니다.
 * @param postId 게시글 ID
 */
export const deletePost = async (postId: number): Promise<void> => {
  await api.delete(`/api/posts/${postId}`);
};
