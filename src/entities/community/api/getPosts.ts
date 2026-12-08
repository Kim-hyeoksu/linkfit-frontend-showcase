import { api } from "@/shared/api/axios";
import { PostListResponse, PostCategory } from "../model/types";

/**
 * 게시글 목록을 조회합니다.
 * @param page 페이지 번호 (0부터 시작)
 * @param size 페이지 크기
 * @param category 카테고리 필터 (ALL, NOTICE, WORKOUT, DIET, FREE, QUESTION)
 * @param sort 정렬 기준 (default: createdAt,desc)
 */
export const getPosts = async (
  page: number = 0,
  size: number = 20,
  category?: PostCategory,
  sort: string = "createdAt,desc",
): Promise<PostListResponse> => {
  const params: Record<string, any> = {
    page,
    size,
    sort,
  };

  if (category && category !== "ALL") {
    params.category = category;
  }

  const response = await api.get("/api/posts", { params });
  return response.data;
};
