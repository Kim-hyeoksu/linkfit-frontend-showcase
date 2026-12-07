import type { FeedCategory } from "./feedTypes";

export const FEED_PAGE_SIZE = 20;
export const FEED_STALE_TIME = 30_000;
export const COMMENTS_PAGE_SIZE = 50;
export const FEED_QUERY_KEYS = {
  detail: (postId: number) => ["community", "ssr-detail", postId] as const,
  comments: (postId: number) => ["community", "ssr-comments", postId, COMMENTS_PAGE_SIZE] as const,
  list: (category: FeedCategory = "ALL") =>
    ["community", "ssr-feed", category, FEED_PAGE_SIZE] as const,
};
