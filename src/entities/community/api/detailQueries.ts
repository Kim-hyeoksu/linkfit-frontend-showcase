import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/axios";
import { COMMENTS_PAGE_SIZE, FEED_QUERY_KEYS, FEED_STALE_TIME } from "./feedConfig";
import type { CommunityPost, CommentPage } from "./detailTypes";

export function useCommunityPost(postId: number) {
  return useQuery({
    queryKey: FEED_QUERY_KEYS.detail(postId),
    queryFn: async () => (await api.get<CommunityPost>(`/api/posts/${postId}`)).data,
    staleTime: FEED_STALE_TIME,
  });
}

export function useCommunityComments(postId: number) {
  return useQuery({
    queryKey: FEED_QUERY_KEYS.comments(postId),
    queryFn: async () => (await api.get<CommentPage>(`/api/posts/${postId}/comments`, {
      params: { page: 0, size: COMMENTS_PAGE_SIZE },
    })).data,
    staleTime: FEED_STALE_TIME,
  });
}
