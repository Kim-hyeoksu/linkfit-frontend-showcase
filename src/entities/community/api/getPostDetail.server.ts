import "server-only";
import { serverApiFetch, ServerApiError } from "@/shared/api/server";
import type { CommunityPost, CommentPage } from "./detailTypes";
import { COMMENTS_PAGE_SIZE } from "./feedConfig";

export async function getServerPost(accessToken: string, postId: number) {
  const post = await serverApiFetch<CommunityPost>(`/api/posts/${postId}`, { accessToken });
  if (!post || post.id !== postId || typeof post.content !== "string" || typeof post.author?.name !== "string") {
    throw new ServerApiError(502);
  }
  return post;
}

export async function getServerComments(accessToken: string, postId: number) {
  const params = new URLSearchParams({ page: "0", size: String(COMMENTS_PAGE_SIZE) });
  const page = await serverApiFetch<CommentPage>(`/api/posts/${postId}/comments?${params}`, { accessToken });
  if (!page || !Array.isArray(page.content) || !Number.isInteger(page.totalElements) || typeof page.last !== "boolean") {
    throw new ServerApiError(502);
  }
  return page;
}

export async function getServerPostDetail(accessToken: string, postId: number) {
  const [post, comments] = await Promise.all([
    getServerPost(accessToken, postId),
    getServerComments(accessToken, postId),
  ]);
  return { post, comments };
}
