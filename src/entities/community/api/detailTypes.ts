import type { FeedPost } from "./feedTypes";

export type CommunityPost = FeedPost;
export interface CommunityComment {
  id: number;
  content: string;
  author: FeedPost["author"];
  createdAt: string;
}
export interface CommentPage {
  content: CommunityComment[];
  number: number;
  last: boolean;
  totalElements: number;
}
