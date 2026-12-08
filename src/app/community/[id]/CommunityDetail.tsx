"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Header, BottomSheet, ConfirmModal } from "@/shared";
import {
  Calendar,
  Eye,
  Heart,
  MessageCircle,
  Send,
  Loader2,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  COMMUNITY_QUERY_KEYS,
  useGetPost,
  useToggleLike,
  useGetComments,
  useCreateComment,
  useDeleteComment,
  useDeletePost,
  type Comment,
} from "@/entities/community";
import { useAtomValue } from "jotai";
import { userState } from "@/entities/user/model/userState";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/shared/ui/toast";
import { PostActions } from "./_components/PostActions";
import { CommentThreadItem } from "./_components/CommentThreadItem";
import {
  CATEGORY_LABEL,
  formatDate,
  formatTimeAgo,
  formatViewCount,
} from "./_components/utils/formatters";
import {
  countRemovedCommentThreads,
  removeCommentThreadEntries,
} from "./_components/utils/commentHelpers";

interface CommunityDetailProps {
  postId: number;
  initialUserType: string;
  initialTimestamp: number;
}

export default function CommunityDetail({
  postId,
  initialUserType,
  initialTimestamp,
}: CommunityDetailProps) {
  const router = useRouter();
  const user = useAtomValue(userState);
  const isAdmin = (user?.userType ?? initialUserType) === "HEALTH_MASTER";
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [commentText, setCommentText] = useState("");
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeleteCommentModal, setShowDeleteCommentModal] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<Comment | null>(null);

  // 게시글 조회
  const {
    data: post,
    isLoading: isPostLoading,
    isError: isPostError,
  } = useGetPost(postId);

  const isNotice = useMemo(() => {
    if (!post) return false;
    return post.isNotice || post.category === "NOTICE";
  }, [post]);

  // 댓글 조회
  const { data: commentsData, isLoading: isCommentsLoading } =
    useGetComments(postId);

  // 좋아요 토글
  const toggleLikeMutation = useToggleLike(postId);

  // 댓글 작성
  const createCommentMutation = useCreateComment(postId);

  // 댓글 삭제
  const deleteCommentMutation = useDeleteComment(postId);

  // 게시글 삭제
  const deletePostMutation = useDeletePost();

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleLikeMutation.mutate();
  };

  const handleCommentSubmit = () => {
    if (createCommentMutation.isPending) return;

    const trimmedComment = commentText.trim();
    if (trimmedComment) {
      createCommentMutation.mutate(
        { content: trimmedComment },
        {
          onSuccess: () => {
            setCommentText("");
            showToast("댓글이 등록되었습니다.", "success");
          },
          onError: (error) => {
            console.error("댓글 작성 실패:", error);
            showToast("댓글 작성에 실패했습니다.", "error");
          },
        },
      );
    }
  };

  const handleDeleteCommentClick = (comment: Comment) => {
    setCommentToDelete(comment);
    setShowDeleteCommentModal(true);
  };

  const handleDeleteCommentConfirm = () => {
    if (!commentToDelete) return;

    deleteCommentMutation.mutate(
      {
        commentId: commentToDelete.id,
        parentId: commentToDelete.parentId ?? undefined,
      },
      {
        onSuccess: () => {
          let removedCount = 0;

          // 댓글 목록 캐시 업데이트
          queryClient.setQueryData(
            COMMUNITY_QUERY_KEYS.comments(postId),
            (old: any) => {
              if (!old) return old;
              removedCount = commentToDelete.parentId
                ? 1
                : countRemovedCommentThreads(old.content, commentToDelete.id);

              // 댓글 및 답글 제거
              let updatedContent = removeCommentThreadEntries(
                old.content,
                commentToDelete.id,
              );

              // 답글 삭제인 경우: 부모 댓글의 replyCount 감소
              if (commentToDelete.parentId) {
                updatedContent = updatedContent.map((c: Comment) =>
                  c.id === commentToDelete.parentId
                    ? {
                        ...c,
                        replyCount: Math.max((c.replyCount ?? 0) - 1, 0),
                      }
                    : c,
                );
              }

              return {
                ...old,
                content: updatedContent,
                totalElements: Math.max(
                  (old.totalElements ?? 0) - (commentToDelete.parentId ? 0 : 1),
                  0,
                ),
              };
            },
          );

          // 답글 목록 캐시 업데이트 (답글인 경우)
          if (commentToDelete.parentId) {
            // 답글 캐시 무효화하여 최신 데이터로 갱신
            queryClient.invalidateQueries({
              queryKey: COMMUNITY_QUERY_KEYS.replies(
                postId,
                commentToDelete.parentId,
              ),
            });
          }

          // 게시글 상세 캐시 업데이트 (댓글 수 감소, API 재호출 없음)
          queryClient.setQueryData(
            COMMUNITY_QUERY_KEYS.postDetail(postId),
            (old: any) => {
              if (!old) return old;
              return {
                ...old,
                commentCount: Math.max(
                  (old.commentCount ?? 0) - removedCount,
                  0,
                ),
              };
            },
          );

          // 게시글 목록 캐시 업데이트 (댓글 수 감소, API 재호출 없음)
          queryClient.setQueriesData(
            { queryKey: COMMUNITY_QUERY_KEYS.posts() },
            (old: any) => {
              if (!old || !old.pages) return old;
              return {
                ...old,
                pages: old.pages.map((page: any) => ({
                  ...page,
                  content: page.content.map((p: any) =>
                    p.id === postId
                      ? {
                          ...p,
                          commentCount: Math.max(
                            (p.commentCount ?? 0) - removedCount,
                            0,
                          ),
                        }
                      : p,
                  ),
                })),
              };
            },
          );

          setShowDeleteCommentModal(false);
          setCommentToDelete(null);
          showToast("삭제되었습니다.", "success");
        },
        onError: (error) => {
          console.error("댓글 삭제 실패:", error);
          showToast("댓글 삭제에 실패했습니다.", "error");
          setShowDeleteCommentModal(false);
          setCommentToDelete(null);
        },
      },
    );
  };

  const rootComments = useMemo(
    () => (commentsData?.content ?? []).filter((comment) => !comment.parentId),
    [commentsData],
  );

  const replyCountMap = useMemo(() => {
    const counts: Record<number, number> = {};
    (commentsData?.content ?? []).forEach((comment) => {
      if (comment.parentId) {
        counts[comment.parentId] = (counts[comment.parentId] ?? 0) + 1;
      }
    });
    return counts;
  }, [commentsData]);

  const hasCommentThreads = rootComments.length > 0;

  // 게시글 수정
  const handleEdit = () => {
    setShowActionMenu(false);
    router.push(`/community/${postId}/edit`);
  };

  // 게시글 삭제 확인
  const handleDeleteConfirm = () => {
    setShowActionMenu(false);
    setShowDeleteModal(true);
  };

  // 게시글 삭제 실행
  const handleDelete = async () => {
    try {
      await deletePostMutation.mutateAsync(postId);
      setShowDeleteModal(false);
      router.push("/community");
    } catch (error) {
      console.error("게시글 삭제 실패:", error);
      alert("게시글 삭제에 실패했습니다.");
    }
  };

  // 로딩 상태
  if (isPostLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 size={40} className="text-main animate-spin" />
      </div>
    );
  }

  // 에러 상태
  if (isPostError || !post) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
        <p className="text-gray-500 mb-4">게시글을 불러올 수 없습니다.</p>
        <button
          onClick={() => router.back()}
          className="px-4 py-2 bg-main text-white rounded-lg hover:bg-[#0c94d1]"
        >
          돌아가기
        </button>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen pb-[60px] ${isNotice ? "bg-white" : "bg-[#f2f4f6]"}`}
    >
      {/* 헤더 */}
      <Header
        title={CATEGORY_LABEL[post.category]}
        showBackButton={true}
        onBackClick={() => router.back()}
      />

      {/* 공지사항이 아닌 경우: 목록 페이지와 동일한 UI */}
      {!isNotice && (
        <div className="px-4 pt-4">
          <article className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
            {/* 작성자 정보 */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <img
                  src={
                    post.author.profileImageUrl ||
                    "https://via.placeholder.com/40"
                  }
                  alt={post.author.name}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold text-gray-900">
                      {post.author.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[13px] text-gray-500">
                    <span>{formatTimeAgo(post.createdAt, initialTimestamp)}</span>
                    <span>•</span>
                    <span>{CATEGORY_LABEL[post.category]}</span>
                  </div>
                </div>
              </div>
              {(post.isAuthor || isAdmin) && (
                <button
                  onClick={() => setShowActionMenu(true)}
                  className="p-1 hover:bg-slate-50 rounded-lg transition-all"
                >
                  <MoreVertical size={20} className="text-gray-400" />
                </button>
              )}
            </div>

            {/* 게시글 내용 */}
            <p className="text-[15px] text-gray-800 leading-relaxed mb-3 whitespace-pre-wrap">
              {post.content}
            </p>

            {/* 이미지 */}
            {post.imageUrl && (
              <div className="mb-3 -mx-4 bg-slate-50 rounded-lg overflow-hidden">
                <img
                  src={post.imageUrl}
                  alt="게시글 이미지"
                  className="w-full max-h-[500px] object-contain"
                />
              </div>
            )}

            {/* 좋아요 & 댓글 */}
            <PostActions
              isLiked={post.isLiked}
              likeCount={post.likeCount}
              commentCount={post.commentCount}
              onLike={handleLike}
              isLikePending={toggleLikeMutation.isPending}
            />
          </article>
        </div>
      )}

      {/* 공지사항인 경우: 상세 페이지 UI */}
      {isNotice && (
        <div className="px-5 pt-4">
          {/* 상단 헤더 (카테고리 배지 + 더보기 버튼) */}
          <div className="flex items-center justify-between mb-3">
            <span className="inline-block px-3 py-1 text-[13px] font-semibold text-main bg-main/10 rounded-full">
              공지
            </span>
            {(post.isAuthor || isAdmin) && (
              <button
                onClick={() => setShowActionMenu(true)}
                className="p-1 hover:bg-slate-50 rounded-lg transition-all"
              >
                <MoreVertical size={20} className="text-gray-400" />
              </button>
            )}
          </div>

          {/* 제목 */}
          <h1 className="text-[22px] font-bold text-gray-900 leading-tight mb-4">
            {post.content.split("\n")[0]}
          </h1>

          {/* 날짜 & 조회수 */}
          <div className="flex items-center gap-4 mb-6 text-[14px] text-gray-500">
            <div className="flex items-center gap-1.5">
              <Calendar size={16} />
              <span>{formatDate(post.createdAt)}</span>
            </div>
          </div>

          {/* 본문 */}
          <div className="text-[15px] text-gray-800 leading-relaxed whitespace-pre-wrap mb-6">
            {post.content.split("\n").slice(1).join("\n")}
          </div>

          {/* 이미지 */}
          {post.imageUrl && (
            <div className="mb-6 -mx-5 bg-slate-50 rounded-lg overflow-hidden">
              <img
                src={post.imageUrl}
                alt="게시글 이미지"
                className="w-full h-auto object-contain"
              />
            </div>
          )}
        </div>
      )}

      {/* 💡 공지사항이 아닐 때만 댓글 섹션(댓글 수, 입력창, 댓글 목록)을 렌더링합니다. */}
      {!isNotice && (
        <div className="pt-6 pb-6 px-4">
          <h2 className="text-[17px] font-bold text-gray-900 mb-4">
            댓글 {post.commentCount}
          </h2>

          {/* 댓글 입력창 */}
          {user && (
            <div className="mb-6">
              <div className="flex items-center gap-3">
                <img
                  src={user.profileImage || "https://via.placeholder.com/36"}
                  alt={user.name || "User"}
                  className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                />
                <div className="flex-1 flex items-center gap-2 bg-white border border-gray-300 rounded-full px-4 py-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.nativeEvent.isComposing || e.key === "Process")
                        return;
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (e.repeat) return;
                        handleCommentSubmit();
                      }
                    }}
                    placeholder="댓글을 입력하세요..."
                    className="flex-1 bg-transparent outline-none text-[14px] text-gray-900 placeholder-gray-500"
                  />
                  <button
                    onClick={handleCommentSubmit}
                    disabled={
                      !commentText.trim() || createCommentMutation.isPending
                    }
                    className="text-main disabled:text-gray-400 disabled:cursor-not-allowed"
                  >
                    <Send size={20} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 댓글 목록 */}
          {isCommentsLoading && (
            <div className="flex justify-center py-8">
              <Loader2 size={24} className="text-main animate-spin" />
            </div>
          )}

          {!isCommentsLoading && !hasCommentThreads && (
            <div className="text-center py-8 text-gray-500 text-[14px]">
              첫 번째 댓글을 남겨보세요!
            </div>
          )}

          {!isCommentsLoading && hasCommentThreads && (
            <div className="space-y-4">
              {rootComments.map((comment) => (
                <CommentThreadItem
                  key={comment.id}
                  comment={comment}
                  postId={postId}
                  isAdmin={isAdmin}
                  replyCount={replyCountMap[comment.id] ?? comment.replyCount}
                  onDeleteComment={handleDeleteCommentClick}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 게시글 액션 메뉴 (수정/삭제) */}
      <BottomSheet
        isOpen={showActionMenu}
        onClose={() => setShowActionMenu(false)}
        title="게시글 관리"
      >
        <div className="flex flex-col gap-2">
          {post.isAuthor && (
            <button
              onClick={handleEdit}
              className="flex items-center gap-3 p-4 rounded-xl hover:bg-slate-50 transition-colors text-left"
            >
              <Pencil size={20} className="text-gray-700" />
              <span className="text-[15px] font-medium text-gray-800">
                수정하기
              </span>
            </button>
          )}
          <button
            onClick={handleDeleteConfirm}
            className="flex items-center gap-3 p-4 rounded-xl hover:bg-red-50 transition-colors text-left"
          >
            <Trash2 size={20} className="text-red-500" />
            <span className="text-[15px] font-medium text-red-500">
              삭제하기
            </span>
          </button>
        </div>
      </BottomSheet>

      {/* 게시글 삭제 확인 모달 */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title="게시글 삭제"
        description="정말 이 게시글을 삭제하시겠습니까? 삭제된 게시글은 복구할 수 없습니다."
        confirmText="삭제"
        cancelText="취소"
        isDanger={true}
        isLoading={deletePostMutation.isPending}
      />

      {/* 댓글/답글 삭제 확인 모달 */}
      <ConfirmModal
        isOpen={showDeleteCommentModal}
        onClose={() => {
          setShowDeleteCommentModal(false);
          setCommentToDelete(null);
        }}
        onConfirm={handleDeleteCommentConfirm}
        title={commentToDelete?.parentId ? "답글 삭제" : "댓글 삭제"}
        description={
          commentToDelete
            ? commentToDelete.parentId
              ? "이 답글을 삭제하시겠습니까?"
              : (replyCountMap[commentToDelete.id] ??
                    commentToDelete.replyCount ??
                    0) > 0
                ? `이 댓글을 삭제하면 답글 ${replyCountMap[commentToDelete.id] ?? commentToDelete.replyCount ?? 0}개도 함께 삭제됩니다. 삭제하시겠습니까?`
                : "이 댓글을 삭제하시겠습니까?"
            : ""
        }
        confirmText="삭제"
        cancelText="취소"
        isDanger={true}
        isLoading={deleteCommentMutation.isPending}
      />
    </div>
  );
}
