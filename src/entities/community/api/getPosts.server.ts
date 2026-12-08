import "server-only";

import type { PostListResponse } from "../model/types";
import { POSTS_PAGE_SIZE } from "./queryKeys";
import { ServerApiError, serverApiFetch } from "@/shared/api/server";

export async function getServerPosts(accessToken: string) {
  const params = new URLSearchParams({
    page: "0",
    size: String(POSTS_PAGE_SIZE),
    sort: "createdAt,desc",
  });
  const data = await serverApiFetch<PostListResponse>(`/api/posts?${params}`, { accessToken });
  if (!data || !Array.isArray(data.content) || !Number.isInteger(data.number) || typeof data.last !== "boolean") {
    throw new ServerApiError(502);
  }
  return data;
}
