import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
  type InfiniteData,
} from "@tanstack/react-query";
import { getPosts } from "./getPosts";
import { getPost } from "./getPost";
import { createPost } from "./createPost";
import { updatePost } from "./updatePost";
import { deletePost } from "./deletePost";
import { toggleLike } from "./toggleLike";
import { getComments } from "./getComments";
import { getReplies } from "./getReplies";
import { createComment } from "./createComment";
import { deleteComment } from "./deleteComment";
import type {
  PostCategory,
  Post,
  PostListResponse,
  CreatePostRequest,
  UpdatePostRequest,
  CreateCommentRequest,
} from "../model/types";

import { COMMUNITY_QUERY_KEYS, POSTS_PAGE_SIZE, POSTS_STALE_TIME } from "./queryKeys";
export { COMMUNITY_QUERY_KEYS } from "./queryKeys";

/**
 * 게시글 목록 조회 (무한 스크롤)
 */
export const useGetPosts = (category?: PostCategory, size: number = POSTS_PAGE_SIZE) => {
  return useInfiniteQuery({
    queryKey: COMMUNITY_QUERY_KEYS.postList(category, size),
    queryFn: ({ pageParam = 0 }) => getPosts(pageParam, size, category),
    getNextPageParam: (lastPage) => {
      // 마지막 페이지면 undefined 반환
      if (lastPage.last) return undefined;
      return lastPage.number + 1;
    },
    initialPageParam: 0,
    staleTime: POSTS_STALE_TIME
  });
};

/**
 * 게시글 상세 조회
 */
export const useGetPost = (postId: number) => {
  return useQuery({
    queryKey: COMMUNITY_QUERY_KEYS.postDetail(postId),
    queryFn: () => getPost(postId),
    enabled: !!postId,
    staleTime: 30 * 1000,
  });
};

/**
 * 게시글 작성
 */
export const useCreatePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePostRequest) => createPost(data),
    onSuccess: () => {
      // 모든 게시글 목록 캐시 무효화
      queryClient.invalidateQueries({
        queryKey: COMMUNITY_QUERY_KEYS.posts(),
      });
    },
  });
};

/**
 * 게시글 수정
 */
export const useUpdatePost = (postId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdatePostRequest) => updatePost(postId, data),
    onSuccess: () => {
      // 해당 게시글 상세 캐시 무효화
      queryClient.invalidateQueries({
        queryKey: COMMUNITY_QUERY_KEYS.postDetail(postId),
      });
      // 게시글 목록 캐시 무효화
      queryClient.invalidateQueries({
        queryKey: COMMUNITY_QUERY_KEYS.posts(),
      });
    },
  });
};

/**
 * 게시글 삭제
 */
export const useDeletePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postId: number) => deletePost(postId),
    onSuccess: () => {
      // 모든 게시글 관련 캐시 무효화
      queryClient.invalidateQueries({
        queryKey: COMMUNITY_QUERY_KEYS.posts(),
      });
    },
  });
};

/**
 * 좋아요 토글 - 헬퍼 함수
 */
const togglePostLikeInCache = (post: Post, targetPostId: number) => {
  if (post.id !== targetPostId) return post;
  return {
    ...post,
    isLiked: !post.isLiked,
    likeCount: post.isLiked ? post.likeCount - 1 : post.likeCount + 1,
  };
};

const updatePageContent = (page: PostListResponse, postId: number) => ({
  ...page,
  content: page.content.map((post: Post) => togglePostLikeInCache(post, postId)),
});

const updatePostsListCache = (old: InfiniteData<PostListResponse> | undefined, postId: number) => {
  if (!old) return old;
  return {
    ...old,
    pages: old.pages.map((page: PostListResponse) => updatePageContent(page, postId)),
  };
};

/**
 * 좋아요 토글
 * - 상세·목록 선반영 및 실패 복원
 */
export const useToggleLike = (postId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => toggleLike(postId),
    // ⚡️ 1. 낙관적 업데이트: API 호출 직전 즉시 좋아요 상태 및 카운트 반전 (0ms)
    onMutate: async () => {
      // 진행 중인 쿼리 취소
      await queryClient.cancelQueries({
        queryKey: COMMUNITY_QUERY_KEYS.postDetail(postId),
      });
      await queryClient.cancelQueries({
        queryKey: COMMUNITY_QUERY_KEYS.postLists(),
      });

      // 이전 상태 백업
      const previousDetail = queryClient.getQueryData<Post>(
        COMMUNITY_QUERY_KEYS.postDetail(postId),
      );
      const previousPosts = queryClient.getQueriesData<InfiniteData<PostListResponse>>({
        queryKey: COMMUNITY_QUERY_KEYS.postLists(),
      });

      // 상세 캐시 즉시 업데이트
      queryClient.setQueryData<Post>(
        COMMUNITY_QUERY_KEYS.postDetail(postId),
        (old) => {
          if (!old) return old;
          return {
            ...old,
            isLiked: !old.isLiked,
            likeCount: old.isLiked ? old.likeCount - 1 : old.likeCount + 1,
          };
        },
      );

      // 목록 캐시 즉시 업데이트
      queryClient.setQueriesData<InfiniteData<PostListResponse>>(
        { queryKey: COMMUNITY_QUERY_KEYS.postLists() },
        (old: any) => updatePostsListCache(old, postId),
      );

      return { previousDetail, previousPosts };
    },
    // 🛡️ 2. 실패 시 이전 스냅샷으로 롤백
    onError: (_err, _variables, context) => {
      if (context?.previousDetail) {
        queryClient.setQueryData(
          COMMUNITY_QUERY_KEYS.postDetail(postId),
          context.previousDetail,
        );
      }
      if (context?.previousPosts) {
        context.previousPosts.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
    },
    // 🔄 3. 작업 완료 후 서버와 최종 동기화
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: COMMUNITY_QUERY_KEYS.postDetail(postId),
      });
      queryClient.invalidateQueries({
        queryKey: COMMUNITY_QUERY_KEYS.posts(),
      });
    },
  });
};

/**
 * 댓글 목록 조회
 */
export const useGetComments = (postId: number, size: number = 50) => {
  return useQuery({
    queryKey: COMMUNITY_QUERY_KEYS.comments(postId),
    queryFn: () => getComments(postId, 0, size),
    enabled: !!postId,
    staleTime: 30 * 1000,
  });
};

/**
 * 답글 목록 조회
 */
export const useGetReplies = (
  postId: number,
  commentId: number,
  enabled: boolean = true,
  size: number = 50,
) => {
  return useQuery({
    queryKey: COMMUNITY_QUERY_KEYS.replies(postId, commentId),
    queryFn: () => getReplies(postId, commentId, 0, size),
    enabled: !!postId && !!commentId && enabled,
    staleTime: 30 * 1000,
  });
};

/**
 * 댓글 작성
 */
export const useCreateComment = (postId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateCommentRequest) => createComment(postId, data),
    onSuccess: (createdComment, variables) => {
      // 댓글 목록 캐시 무효화
      queryClient.invalidateQueries({
        queryKey: COMMUNITY_QUERY_KEYS.comments(postId),
      });
      if (variables.parentId) {
        queryClient.invalidateQueries({
          queryKey: COMMUNITY_QUERY_KEYS.replies(postId, variables.parentId),
        });
      }

      // 게시글 상세 캐시 직접 업데이트 (댓글 수만 증가, API 재호출 없음)
      queryClient.setQueryData(
        COMMUNITY_QUERY_KEYS.postDetail(postId),
        (old: any) => {
          if (!old) return old;
          return {
            ...old,
            commentCount: old.commentCount + 1,
          };
        },
      );

      // 게시글 목록 캐시 직접 업데이트 (댓글 수만 증가, API 재호출 없음)
      queryClient.setQueriesData(
        { queryKey: COMMUNITY_QUERY_KEYS.posts() },
        (old: any) => {
          if (!old || !old.pages) return old;
          return {
            ...old,
            pages: old.pages.map((page: PostListResponse) => ({
              ...page,
              content: page.content.map((post: Post) =>
                post.id === postId
                  ? { ...post, commentCount: post.commentCount + 1 }
                  : post,
              ),
            })),
          };
        },
      );
    },
  });
};

/**
 * 댓글 삭제
 */
export const useDeleteComment = (postId: number) => {
  return useMutation({
    mutationFn: (params: { commentId: number; parentId?: number | null }) =>
      deleteComment(postId, params.commentId),
    // onSuccess에서는 아무것도 하지 않음 (캐시 업데이트는 page.tsx에서 처리)
  });
};
