import { api } from "@/shared/api/axios";
import { Post, CreatePostRequest } from "../model/types";

/**
 * 새 게시글을 작성합니다.
 * @param data 게시글 작성 데이터
 */
export const createPost = async (data: CreatePostRequest): Promise<Post> => {
  const response = await api.post("/api/posts", data);
  return response.data;
};
