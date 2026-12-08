// @vitest-environment jsdom
import React from "react";
import { QueryClient, QueryClientProvider, type InfiniteData } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useToggleLike } from "@/entities/community/api/queries";
import { COMMUNITY_QUERY_KEYS } from "@/entities/community/api/queryKeys";
import type { Post, PostListResponse } from "@/entities/community/model/types";
import { toggleLike } from "@/entities/community/api/toggleLike";

vi.mock("@/entities/community/api/toggleLike", () => ({ toggleLike: vi.fn() }));
afterEach(() => vi.clearAllMocks());

const post: Post = {
  id: 1, author: { id: 1, name: "테스트", profileImageUrl: null },
  category: "FREE", content: "테스트 게시글", imageUrl: null, likeCount: 0,
  commentCount: 0, isLiked: false, isNotice: false, isAuthor: true,
  createdAt: "2026-01-01T00:00:00Z",
};
const page = { content: [post], number: 0, last: true } as PostListResponse;

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(COMMUNITY_QUERY_KEYS.postDetail(1), post);
  for (const category of [undefined, "FREE"] as const) {
    client.setQueryData(COMMUNITY_QUERY_KEYS.postList(category), { pages: [page], pageParams: [0] });
  }
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}

describe("상세·무한 목록의 좋아요 캐시", () => {
  it("서버 응답 대기 중에도 상세와 두 카테고리 목록에 먼저 반영", async () => {
    let resolve!: (value: Awaited<ReturnType<typeof toggleLike>>) => void;
    vi.mocked(toggleLike).mockImplementation(() => new Promise((done) => { resolve = done; }));
    const { client, wrapper } = setup();
    const { result, unmount } = renderHook(() => useToggleLike(1), { wrapper });
    act(() => result.current.mutate());
    await waitFor(() => expect(result.current.isPending).toBe(true));
    await waitFor(() => expect(client.getQueryData<Post>(COMMUNITY_QUERY_KEYS.postDetail(1))?.isLiked).toBe(true));
    for (const category of [undefined, "FREE"] as const) expect(client.getQueryData<InfiniteData<PostListResponse>>(COMMUNITY_QUERY_KEYS.postList(category))?.pages[0].content[0].isLiked).toBe(true);
    await act(async () => resolve({ isLiked: true, likeCount: 1 }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    unmount(); client.clear();
  });

  it("상세 캐시가 있어도 목록 구조로 처리하지 않고 함께 갱신", async () => {
    vi.mocked(toggleLike).mockResolvedValue({} as Awaited<ReturnType<typeof toggleLike>>);
    const { client, wrapper } = setup();
    const { result } = renderHook(() => useToggleLike(1), { wrapper });
    await act(async () => { await result.current.mutateAsync(); });
    expect(client.getQueryData<Post>(COMMUNITY_QUERY_KEYS.postDetail(1))?.isLiked).toBe(true);
    for (const category of [undefined, "FREE"] as const) {
      expect(client.getQueryData<InfiniteData<PostListResponse>>(COMMUNITY_QUERY_KEYS.postList(category))?.pages[0].content[0].isLiked).toBe(true);
    }
    expect(toggleLike).toHaveBeenCalledOnce();
    client.clear();
  });

  it("실패 시 상세와 모든 카테고리 목록을 복원", async () => {
    vi.mocked(toggleLike).mockRejectedValue(new Error("요청 실패"));
    const { client, wrapper } = setup();
    const { result } = renderHook(() => useToggleLike(1), { wrapper });
    act(() => result.current.mutate());
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(client.getQueryData(COMMUNITY_QUERY_KEYS.postDetail(1))).toEqual(post);
    for (const category of [undefined, "FREE"] as const) {
      expect(client.getQueryData<InfiniteData<PostListResponse>>(COMMUNITY_QUERY_KEYS.postList(category))?.pages[0].content[0]).toEqual(post);
    }
    client.clear();
  });
});
