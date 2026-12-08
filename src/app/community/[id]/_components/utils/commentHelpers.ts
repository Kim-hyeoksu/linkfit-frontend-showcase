import type { Comment } from "@/entities/community";

export const dedupeComments = (comments: Comment[]) => {
  const seenIds = new Set<number>();
  return comments.filter((comment) => {
    if (seenIds.has(comment.id)) {
      return false;
    }
    seenIds.add(comment.id);
    return true;
  });
};

export const appendUniqueComment = (
  comments: Comment[],
  nextComment: Comment,
) => {
  if (comments.some((comment) => comment.id === nextComment.id)) {
    return comments;
  }
  return [...comments, nextComment];
};

export const removeCommentThreadEntries = (
  comments: Comment[],
  targetId: number,
) => {
  return comments.filter(
    (comment) => comment.id !== targetId && comment.parentId !== targetId,
  );
};

export const removeCommentById = (comments: Comment[], targetId: number) => {
  return comments.filter((comment) => comment.id !== targetId);
};

export const countRemovedCommentThreads = (
  comments: Comment[],
  targetId: number,
) => {
  const target = comments.find((comment) => comment.id === targetId);
  const cachedCount = comments.filter(
    (comment) => comment.id === targetId || comment.parentId === targetId,
  ).length;
  if (!target || target.parentId) return cachedCount;
  return Math.max(cachedCount, 1 + (target.replyCount ?? 0));
};

export const getReplyToggleText = (
  showReplies: boolean,
  replyCount: number,
) => {
  if (showReplies) {
    return "답글 접기";
  }

  if (replyCount > 0) {
    return `답글 ${replyCount}개 보기`;
  }

  return "답글 보기";
};
