/**
 * 게시글 카테고리
 */
export type PostCategory =
  | "ALL"
  | "NOTICE"
  | "WORKOUT"
  | "DIET"
  | "FREE"
  | "QUESTION";

/**
 * 게시글 작성자 정보
 */
export interface PostAuthor {
  id: number;
  name: string;
  profileImageUrl: string | null;
}

/**
 * 게시글
 */
export interface Post {
  id: number;
  author: PostAuthor;
  category: PostCategory;
  content: string;
  imageUrl: string | null;
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isNotice: boolean;
  isAuthor: boolean;
  createdAt: string;
  updatedAt?: string;
}

/**
 * 게시글 목록 응답 (페이징)
 */
export interface PostListResponse {
  content: Post[];
  pageable: {
    pageNumber: number;
    pageSize: number;
    sort: {
      sorted: boolean;
      unsorted: boolean;
      empty: boolean;
    };
    offset: number;
    paged: boolean;
    unpaged: boolean;
  };
  totalElements: number;
  totalPages: number;
  last: boolean;
  size: number;
  number: number;
  sort: {
    sorted: boolean;
    unsorted: boolean;
    empty: boolean;
  };
  numberOfElements: number;
  first: boolean;
  empty: boolean;
}

/**
 * 게시글 작성 요청
 */
export interface CreatePostRequest {
  category: Exclude<PostCategory, "ALL">;
  content: string;
  imageUrl?: string;
}

/**
 * 게시글 수정 요청
 */
export interface UpdatePostRequest {
  category: Exclude<PostCategory, "ALL">;
  content: string;
  imageUrl?: string;
}

/**
 * 댓글 작성자 정보
 */
export interface CommentAuthor {
  id: number;
  name: string;
  profileImageUrl: string | null;
}

/**
 * 댓글
 */
export interface Comment {
  id: number;
  author: CommentAuthor;
  content: string;
  parentId?: number | null;
  replyCount?: number;
  createdAt: string;
  updatedAt?: string;
  isAuthor: boolean;
}

/**
 * 댓글 목록 응답 (페이징)
 */
export interface CommentListResponse {
  content: Comment[];
  totalElements: number;
  pageable?: {
    pageNumber: number;
    pageSize: number;
  };
}

/**
 * 댓글 작성 요청
 */
export interface CreateCommentRequest {
  content: string;
  parentId?: number;
}

/**
 * 좋아요 토글 응답
 */
export interface ToggleLikeResponse {
  isLiked: boolean;
  likeCount: number;
}
