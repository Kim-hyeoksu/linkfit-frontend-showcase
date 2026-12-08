import type { PostCategory } from "@/entities/community";

// 카테고리 한글 변환
export const CATEGORY_LABEL: Record<PostCategory, string> = {
  ALL: "전체",
  NOTICE: "공지사항",
  WORKOUT: "오운완",
  DIET: "식단",
  FREE: "자유게시판",
  QUESTION: "질문",
};

// 시간 포맷팅 (서버·클라이언트 시간대 일치)
export const formatDate = (createdAt: string): string => {
  const date = new Date(createdAt);
  return date
    .toLocaleDateString("ko-KR", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
    .replaceAll(". ", ".")
    .replace(/\.$/, "");
};

// 시간 포맷팅 함수 (createdAt을 "N분 전" 형식으로 변환)
export const formatTimeAgo = (
  createdAt: string,
  nowTimestamp: number = Date.now(),
): string => {
  const created = new Date(createdAt);
  const diffMs = nowTimestamp - created.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return "방금 전";
  if (diffMinutes < 60) return `${diffMinutes}분 전`;
  if (diffHours < 24) return `${diffHours}시간 전`;
  if (diffDays < 7) return `${diffDays}일 전`;

  // 7일 이상이면 날짜 표시 (서버·클라이언트 시간대 일치)
  return created.toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
  });
};

// 조회수 포맷팅
export const formatViewCount = (count: number | undefined): string => {
  if (!count) return "0";
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k`;
  }
  return count.toString();
};
