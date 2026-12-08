"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CornerDownRight, Loader2 } from "lucide-react";
import {
  useCreateComment,
  useGetReplies,
  type Comment,
} from "@/entities/community";
import { formatTimeAgo } from "./utils/formatters";
import {
  appendUniqueComment,
  dedupeComments,
  getReplyToggleText,
} from "./utils/commentHelpers";

interface CommentThreadItemProps {
  readonly comment: Comment;
  readonly postId: number;
  readonly isAdmin: boolean;
  readonly replyCount?: number;
  readonly onDeleteComment: (comment: Comment) => void;
}

export function CommentThreadItem({
  comment,
  postId,
  isAdmin,
  replyCount,
  onDeleteComment,
}: CommentThreadItemProps) {
  const [isReplyFormOpen, setIsReplyFormOpen] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [optimisticReplies, setOptimisticReplies] = useState<Comment[]>([]);

  const createCommentMutation = useCreateComment(postId);
  const { data: repliesData, isLoading: isRepliesLoading } = useGetReplies(
    postId,
    comment.id,
    showReplies,
  );

  // repliesData가 변경되면 optimisticReplies를 동기화 (삭제된 답글 제거)
  useEffect(() => {
    if (repliesData) {
      const repliesDataIds = new Set(repliesData.map((r) => r.id));
      setOptimisticReplies((prev) =>
        prev.filter((reply) => repliesDataIds.has(reply.id)),
      );
    }
  }, [repliesData]);

  const replies = useMemo(() => {
    const merged = [...optimisticReplies, ...(repliesData ?? [])];
    const deduped = dedupeComments(merged);
    // 현재 댓글의 답글만 필터링 (상위 댓글 제외)
    const filtered = deduped.filter((reply) => reply.parentId === comment.id);
    // createdAt 기준으로 오름차순 정렬 (오래된 것부터)
    return filtered.sort((a, b) => {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }, [optimisticReplies, repliesData, comment.id]);

  const visibleReplyCount = replyCount ?? comment.replyCount ?? replies.length;
  const canReply = !comment.parentId;

  // 답글이 모두 삭제되면 답글 목록을 접기
  useEffect(() => {
    if (showReplies && replies.length === 0 && visibleReplyCount === 0) {
      setShowReplies(false);
      setIsReplyFormOpen(false);
    }
  }, [showReplies, replies.length, visibleReplyCount]);

  const handleReplySubmit = () => {
    const trimmedReply = replyText.trim();
    if (!trimmedReply || createCommentMutation.isPending) return;

    createCommentMutation.mutate(
      { content: trimmedReply, parentId: comment.id },
      {
        onSuccess: (createdReply) => {
          setReplyText("");
          setIsReplyFormOpen(false);
          setShowReplies(true);
          setOptimisticReplies((prev) =>
            appendUniqueComment(prev, createdReply),
          );
        },
      },
    );
  };

  const handleDelete = () => {
    onDeleteComment(comment);
  };

  return (
    <div className={comment.parentId ? "pl-5 border-l-2 border-gray-100" : ""}>
      <div className="flex gap-3">
        <img
          src={
            comment.author.profileImageUrl || "https://via.placeholder.com/36"
          }
          alt={comment.author.name}
          className="w-9 h-9 rounded-full object-cover flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-semibold text-gray-900">
              {comment.author.name}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {(comment.isAuthor || isAdmin) && (
                <button
                  onClick={handleDelete}
                  className="text-[13px] text-gray-400 hover:text-red-500"
                >
                  삭제
                </button>
              )}
            </div>
          </div>

          <p className="text-[14px] text-gray-700 leading-relaxed  whitespace-pre-wrap">
            {comment.content}
          </p>
          <span className="text-[12px] text-gray-400 mr-2">
            {formatTimeAgo(comment.createdAt)}
          </span>

          {/* 답글이 없을 때: 댓글 밑에 답글 버튼 */}
          {canReply && visibleReplyCount === 0 && !showReplies && (
            <button
              onClick={() => setIsReplyFormOpen((prev) => !prev)}
              className="mt-3 text-[13px] font-medium text-gray-400 hover:text-main"
            >
              답글 달기
            </button>
          )}

          {/* 답글 보기 버튼 */}
          {canReply && visibleReplyCount > 0 && (
            <button
              onClick={() => setShowReplies((prev) => !prev)}
              className="mt-3 flex items-center gap-1 text-[13px] font-medium text-main"
            >
              <CornerDownRight size={14} />
              {getReplyToggleText(showReplies, visibleReplyCount)}
            </button>
          )}

          {/* 답글이 없을 때의 답글 입력 폼 */}
          {isReplyFormOpen && canReply && visibleReplyCount === 0 && (
            <form
              className="mt-3"
              aria-label="답글 입력 폼"
              onSubmit={(event) => {
                event.preventDefault();
                handleReplySubmit();
              }}
            >
              <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-full px-3 py-2 w-full min-w-0">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`@${comment.author.name}님에게 답글 작성`}
                  className="flex-1 min-w-0 bg-transparent outline-none text-[14px] text-gray-900 placeholder-gray-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsReplyFormOpen(false);
                    setReplyText("");
                  }}
                  className="text-[13px] text-gray-400 whitespace-nowrap shrink-0 hover:text-gray-600 transition-colors"
                  disabled={createCommentMutation.isPending}
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleReplySubmit}
                  disabled={
                    !replyText.trim() || createCommentMutation.isPending
                  }
                  className="text-[13px] font-bold text-main disabled:text-gray-400 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  작성
                </button>
              </div>
            </form>
          )}

          {canReply && showReplies && (
            <div className="mt-3 space-y-3">
              {isRepliesLoading && replies.length === 0 ? (
                <div className="flex items-center gap-2 text-gray-400 text-[13px] py-2">
                  <Loader2 size={14} className="animate-spin" />
                  답글을 불러오는 중...
                </div>
              ) : (
                <>
                  {replies.map((reply) => (
                    <div key={reply.id} className="flex gap-3">
                      <img
                        src={
                          reply.author.profileImageUrl ||
                          "https://via.placeholder.com/36"
                        }
                        alt={reply.author.name}
                        className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-gray-900">
                            {reply.author.name}
                          </span>
                          {(reply.isAuthor || isAdmin) && (
                            <button
                              onClick={() => onDeleteComment(reply)}
                              className="text-[13px] text-gray-400 hover:text-red-500"
                            >
                              삭제
                            </button>
                          )}
                        </div>
                        <p className="text-[14px] text-gray-700 leading-relaxed whitespace-pre-wrap">
                          {reply.content}
                        </p>
                        <span className="text-[12px] text-gray-400">
                          {formatTimeAgo(reply.createdAt)}
                        </span>
                      </div>
                    </div>
                  ))}

                  {/* 답글 목록 최하위에 답글 달기 버튼 또는 입력 폼 */}
                  {isReplyFormOpen ? (
                    <form
                      aria-label="답글 입력 폼"
                      onSubmit={(event) => {
                        event.preventDefault();
                        handleReplySubmit();
                      }}
                    >
                      <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-full px-3 py-2 w-full min-w-0">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={`@${comment.author.name}님에게 답글 작성`}
                          className="flex-1 min-w-0 bg-transparent outline-none text-[14px] text-gray-900 placeholder-gray-400"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setIsReplyFormOpen(false);
                            setReplyText("");
                          }}
                          className="text-[13px] text-gray-400 whitespace-nowrap shrink-0 hover:text-gray-600 transition-colors"
                          disabled={createCommentMutation.isPending}
                        >
                          취소
                        </button>
                        <button
                          type="button"
                          onClick={handleReplySubmit}
                          disabled={
                            !replyText.trim() || createCommentMutation.isPending
                          }
                          className="text-[13px] font-bold text-main disabled:text-gray-400 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                        >
                          작성
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      onClick={() => setIsReplyFormOpen(true)}
                      className="text-[13px] font-medium text-gray-400 hover:text-main"
                    >
                      답글 달기
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
