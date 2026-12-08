import "server-only";

import type { CommentListResponse, Post } from "../model/types";
import { ServerApiError, serverApiFetch } from "@/shared/api/server";

/**
 * 서버 컴포넌트에서 게시글 상세 정보를 조회합니다.
 */
export async function getServerPost(accessToken: string, postId: number) {
  const data = await serverApiFetch<Post>(`/api/posts/${postId}`, { accessToken });
  if (!data || typeof data.id !== "number") {
    throw new ServerApiError(502);
  }
  return data;
}

/**
 * 서버 컴포넌트에서 게시글 댓글 첫 페이지를 조회합니다.
 */
export async function getServerComments(
  accessToken: string,
  postId: number,
  size: number = 50,
) {
  const params = new URLSearchParams({
    page: "0",
    size: String(size),
  });
  const data = await serverApiFetch<CommentListResponse>(
    `/api/posts/${postId}/comments?${params}`,
    { accessToken },
  );
  if (!data || !Array.isArray(data.content)) {
    throw new ServerApiError(502);
  }
  return data;
}
