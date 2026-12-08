import type { PostCategory } from "../model/types";

export const POSTS_PAGE_SIZE = 20;
export const POSTS_STALE_TIME = 30_000;

export const COMMUNITY_QUERY_KEYS = {
  all: ["community"] as const,
  posts: () => [...COMMUNITY_QUERY_KEYS.all, "posts"] as const,
  postLists: () => [...COMMUNITY_QUERY_KEYS.posts(), "list"] as const,
  postList: (category?: PostCategory, size: number = POSTS_PAGE_SIZE) =>
    [...COMMUNITY_QUERY_KEYS.postLists(), category ?? "ALL", size] as const,
  postDetail: (postId: number) =>
    [...COMMUNITY_QUERY_KEYS.posts(), "detail", postId] as const,
  comments: (postId: number) =>
    [...COMMUNITY_QUERY_KEYS.all, "comments", postId] as const,
  replies: (postId: number, commentId: number) =>
    [...COMMUNITY_QUERY_KEYS.all, "replies", postId, commentId] as const,
};
