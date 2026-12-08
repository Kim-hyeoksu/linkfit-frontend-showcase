"use client";

import React, { useState, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header, BottomSheet, ConfirmModal } from "@/shared";
import {
  Search,
  Heart,
  MessageCircle,
  MoreVertical,
  Plus,
  Megaphone,
  Loader2,
  Pencil,
  Trash2,
  ChevronRight,
} from "lucide-react";
import type { User } from "@/entities/user/model/types";
import {
  useGetPosts,
  useToggleLike,
  useDeletePost,
  type PostCategory,
} from "@/entities/community";

type TabType = "전체" | "공지사항" | "오운완" | "식단" | "자유게시판" | "질문";

const TABS: TabType[] = [
  "전체",
  "공지사항",
  "오운완",
  "식단",
  "자유게시판",
  "질문",
];

// 탭을 PostCategory로 매핑
const TAB_TO_CATEGORY: Record<TabType, PostCategory | undefined> = {
  전체: undefined,
  공지사항: "NOTICE",
  오운완: "WORKOUT",
  식단: "DIET",
  자유게시판: "FREE",
  질문: "QUESTION",
};

// 카테고리를 한글로 변환
const CATEGORY_LABEL: Record<PostCategory, string> = {
  ALL: "전체",
  NOTICE: "공지사항",
  WORKOUT: "오운완",
  DIET: "식단",
  FREE: "자유게시판",
  QUESTION: "질문",
};

// 시간 포맷팅 함수 (createdAt을 "N분 전" 형식으로 변환)
const formatTimeAgo = (createdAt: string, referenceTime: number): string => {
  const now = new Date(referenceTime);
  const created = new Date(createdAt);
  const diffMs = now.getTime() - created.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return "방금 전";
  if (diffMinutes < 60) return `${diffMinutes}분 전`;
  if (diffHours < 24) return `${diffHours}시간 전`;
  if (diffDays < 7) return `${diffDays}일 전`;

  // 7일 이상이면 날짜 표시
  return created.toLocaleDateString("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" });
};

// 좋아요 & 댓글 액션 컴포넌트
interface PostActionsProps {
  readonly postId: number;
  readonly isLiked: boolean;
  readonly likeCount: number;
  readonly commentCount: number;
}

function PostActions({
  postId,
  isLiked,
  likeCount,
  commentCount,
}: PostActionsProps) {
  const toggleLikeMutation = useToggleLike(postId);

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault(); // Link 기본 동작 방지
    e.stopPropagation(); // 부모 클릭 이벤트 방지
    toggleLikeMutation.mutate();
  };

  return (
    <div className="flex items-center gap-4 pt-2">
      <button
        onClick={handleLike}
        disabled={toggleLikeMutation.isPending}
        className="flex items-center gap-1.5 group disabled:opacity-50"
      >
        <Heart
          size={20}
          className={`transition-all ${
            isLiked
              ? "fill-red-500 text-red-500"
              : "text-gray-500 group-hover:text-red-500"
          }`}
        />
        <span
          className={`text-[14px] font-medium ${
            isLiked ? "text-red-500" : "text-gray-600"
          }`}
        >
          {likeCount}
        </span>
      </button>

      <button className="flex items-center gap-1.5 group">
        <MessageCircle
          size={20}
          className="text-gray-500 group-hover:text-main transition-colors"
        />
        <span className="text-[14px] font-medium text-gray-600">
          {commentCount}
        </span>
      </button>
    </div>
  );
}

export default function CommunityFeed({
  initialUserType,
  initialTimestamp,
}: {
  initialUserType: User["userType"];
  initialTimestamp: number;
}) {
  const router = useRouter();
  const [referenceTime, setReferenceTime] = useState(initialTimestamp);

  React.useEffect(() => {
    const timer = setInterval(() => setReferenceTime(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const [activeTab, setActiveTab] = useState<TabType>("전체");
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // 관리자 권한 체크
  const isAdmin = initialUserType === "HEALTH_MASTER";

  // 게시글 삭제 mutation
  const deletePostMutation = useDeletePost();

  // 탭에 따른 카테고리 필터
  const category = TAB_TO_CATEGORY[activeTab];

  // 게시글 목록 조회
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    refetch,
  } = useGetPosts(category);

  // 무한 스크롤을 위한 IntersectionObserver
  const observerTarget = useRef<HTMLDivElement>(null);

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [target] = entries;
      if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage],
  );

  React.useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;

    const observer = new IntersectionObserver(handleObserver, {
      threshold: 0.5,
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [handleObserver]);

  // 모든 페이지의 게시글을 하나의 배열로 합치기
  const posts = data?.pages.flatMap((page) => page.content) ?? [];
  const selectedPost = posts.find((post) => post.id === selectedPostId) ?? null;

  // 게시글 메뉴 열기
  const handleOpenMenu = (postId: number) => {
    setSelectedPostId(postId);
    setShowActionMenu(true);
  };

  // 게시글 수정
  const handleEdit = () => {
    setShowActionMenu(false);
    if (selectedPostId) {
      router.push(`/community/${selectedPostId}/edit`);
    }
  };

  // 게시글 삭제 확인
  const handleDeleteConfirm = () => {
    setShowActionMenu(false);
    setShowDeleteModal(true);
  };

  // 게시글 삭제 실행
  const handleDelete = async () => {
    if (!selectedPostId) return;

    try {
      await deletePostMutation.mutateAsync(selectedPostId);
      setShowDeleteModal(false);
      setSelectedPostId(null);
    } catch (error) {
      console.error("게시글 삭제 실패:", error);
      alert("게시글 삭제에 실패했습니다.");
    }
  };

  return (
    <div className="bg-[#f2f4f6] min-h-screen pb-32">
      {/* 헤더 */}
      <Header title="커뮤니티" showBackButton={false}>
        <button className="p-2 hover:bg-slate-50 rounded-xl transition-all active:scale-95">
          <Search size={24} className="text-gray-700" />
        </button>
      </Header>

      {/* 탭 */}
      <div className="bg-white border-b border-slate-200 sticky top-[64px] z-40">
        <div className="flex overflow-x-auto scrollbar-hide px-4">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`
                flex-shrink-0 px-4 py-3 text-[15px] font-medium transition-all
                ${
                  activeTab === tab
                    ? "text-main border-b-2 border-main"
                    : "text-gray-500 border-b-2 border-transparent"
                }
              `}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* 게시글 피드 */}
      <div className="px-4 pt-2">
        {/* 로딩 상태 */}
        {isLoading && (
          <div className="flex justify-center items-center py-20">
            <Loader2 size={40} className="text-main animate-spin" />
          </div>
        )}

        {/* 에러 상태 */}
        {isError && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-gray-500 mb-4">
              게시글을 불러오는데 실패했습니다.
            </p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-main text-white rounded-lg hover:bg-[#0c94d1]"
            >
              다시 시도
            </button>
          </div>
        )}

        {/* 빈 상태 */}
        {!isLoading && !isError && posts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-gray-500">아직 게시글이 없습니다.</p>
            <p className="text-gray-400 text-sm mt-2">
              첫 번째 게시글을 작성해보세요! ✨
            </p>
          </div>
        )}

        {/* 게시글 목록 */}
        {posts.map((post) => {
          const isNotice = post.isNotice || post.category === "NOTICE";

          // 💡 공지사항 게시글인 경우 (안드로이드 GPU 합성 격리 및 Flexbox Truncation 완치 UI)
          if (isNotice) {
            const noticeTitle =
              post.content?.trim().split("\n")[0]?.trim() || "공지사항";

            return (
              <Link
                key={post.id}
                href={`/community/${post.id}`}
                className="block mb-2 active:opacity-90 transition-opacity [webkit-tap-highlight-color:transparent]"
              >
                <div className="flex items-center justify-between bg-[#f0f9ff] border border-main/20 rounded-2xl p-4 shadow-2xs hover:shadow-md transition-all duration-300 cursor-pointer transform-gpu">
                  <div className="flex items-center gap-3 flex-1 min-w-0 pr-2">
                    <div className="w-10 h-10 rounded-xl bg-main/10 flex items-center justify-center flex-shrink-0">
                      <Megaphone size={18} className="text-main" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block text-[14px] font-bold text-gray-900 truncate w-full">
                        {noticeTitle}
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    size={18}
                    className="text-gray-400 flex-shrink-0"
                  />
                </div>
              </Link>
            );
          }

          // 💡 일반 게시글인 경우 (기존 UI 그대로 노출)
          return (
            <Link
              key={post.id}
              href={`/community/${post.id}`}
              className="block mb-5"
            >
              <article className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 cursor-pointer hover:shadow-md transition-all duration-300">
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
                        <span className="text-[15px] font-bold text-gray-900">
                          {post.author.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[13px] text-gray-500">
                        <span>{formatTimeAgo(post.createdAt, referenceTime)}</span>
                        <span>•</span>
                        <span>{CATEGORY_LABEL[post.category]}</span>
                      </div>
                    </div>
                  </div>
                  {(post.isAuthor || isAdmin) && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleOpenMenu(post.id);
                      }}
                      className="p-1 hover:bg-slate-50 rounded-lg transition-all"
                    >
                      <MoreVertical size={20} className="text-gray-400" />
                    </button>
                  )}
                </div>

                {/* 게시글 내용 */}
                <p className="text-[15px] leading-relaxed mb-3 whitespace-pre-wrap line-clamp-3 text-gray-800">
                  {post.content}
                </p>

                {/* 이미지 */}
                {post.imageUrl && (
                  <div className="mb-3 -mx-4">
                    <img
                      src={post.imageUrl}
                      alt="게시글 이미지"
                      className="w-full h-[280px] object-cover"
                    />
                  </div>
                )}

                {/* 좋아요 & 댓글 */}
                <PostActions
                  postId={post.id}
                  isLiked={post.isLiked}
                  likeCount={post.likeCount}
                  commentCount={post.commentCount}
                />
              </article>
            </Link>
          );
        })}

        {/* 무한 스크롤 트리거 */}
        {hasNextPage && (
          <div ref={observerTarget} className="flex justify-center py-4">
            {isFetchingNextPage && (
              <Loader2 size={24} className="text-main animate-spin" />
            )}
          </div>
        )}
      </div>

      {/* 플로팅 버튼 (일반 사용자는 항상 표시, 관리자는 공지사항 탭에서도 표시) */}
      {(activeTab !== "공지사항" || isAdmin) && (
        <Link href="/community/new">
          <button
            className="fixed right-5 bottom-24 w-14 h-14 bg-main rounded-full shadow-lg flex items-center justify-center hover:bg-[#0c94d1] transition-all active:scale-95 z-40"
            aria-label="게시글 작성"
          >
            <Plus size={28} className="text-white" strokeWidth={2.5} />
          </button>
        </Link>
      )}

      {/* 게시글 액션 메뉴 (수정/삭제) */}
      <BottomSheet
        isOpen={showActionMenu}
        onClose={() => {
          setShowActionMenu(false);
          setSelectedPostId(null);
        }}
        title="게시글 관리"
      >
        <div className="flex flex-col gap-2">
          {selectedPost?.isAuthor && (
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
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedPostId(null);
        }}
        onConfirm={handleDelete}
        title="게시글 삭제"
        description={
          <span>
            정말 이 게시글을 삭제하시겠습니까?
            <br />
            삭제된 게시글은 복구할 수 없습니다.
          </span>
        }
        confirmText="삭제"
        cancelText="취소"
        isDanger={true}
        isLoading={deletePostMutation.isPending}
      />
    </div>
  );
}
