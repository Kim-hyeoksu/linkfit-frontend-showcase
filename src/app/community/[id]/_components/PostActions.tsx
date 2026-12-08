import React from "react";
import { Heart, MessageCircle } from "lucide-react";

interface PostActionsProps {
  readonly isLiked: boolean;
  readonly likeCount: number;
  readonly commentCount: number;
  readonly onLike: (e: React.MouseEvent) => void;
  readonly isLikePending: boolean;
}

export function PostActions({
  isLiked,
  likeCount,
  commentCount,
  onLike,
  isLikePending,
}: PostActionsProps) {
  return (
    <div className="flex items-center gap-4 pt-2">
      <button
        onClick={onLike}
        disabled={isLikePending}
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
