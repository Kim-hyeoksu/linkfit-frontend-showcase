// @vitest-environment jsdom
import React from "react";
import { QueryClient, QueryClientProvider, HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CommunityFeed from "@/app/community/CommunityFeed";
import { getPosts } from "@/entities/community/api/getPosts";
import { COMMUNITY_QUERY_KEYS } from "@/entities/community/api/queryKeys";
import type { PostListResponse } from "@/entities/community/model/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("@/shared", () => ({
  Header: ({ title }: { title: string }) => <header>{title}</header>,
  BottomSheet: () => null,
  ConfirmModal: () => null,
}));
vi.mock("@/shared/ui/ConfirmModal", () => ({ ConfirmModal: () => null }));
vi.mock("@/entities/community/api/getPosts", () => ({ getPosts: vi.fn() }));

let intersect: IntersectionObserverCallback;
const timestamp = Date.parse("2026-01-01T00:00:00Z");
function page(content: string, number = 0, last = false) {
  return {
    content: [{
      id: number + 1, content, category: "WORKOUT", author: { id: 1, name: "테스트", profileImageUrl: null },
      isLiked: false, likeCount: 0, commentCount: 0, isAuthor: false, isNotice: false,
      createdAt: new Date(timestamp).toISOString(), imageUrl: null,
    }], number, last,
  } as PostListResponse;
}

beforeEach(() => {
  vi.mocked(getPosts).mockReset();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: IntersectionObserverCallback) { intersect = callback; }
    observe() {}
    disconnect() {}
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function setup() {
  const server = new QueryClient();
  server.setQueryData(COMMUNITY_QUERY_KEYS.postList(), { pages: [page("서버 첫 게시글")], pageParams: [0] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <HydrationBoundary state={dehydrate(server)}>
        <CommunityFeed initialUserType="TRAINEE" initialTimestamp={timestamp} />
      </HydrationBoundary>
    </QueryClientProvider>,
  );
  return client;
}

describe("SSR 목록 이후 클라이언트 동작", () => {
  it("서버 첫 페이지를 즉시 표시하고 중복 요청하지 않음", async () => {
    const client = setup();
    expect(screen.getByText("서버 첫 게시글")).toBeDefined();
    await act(async () => { await Promise.resolve(); });
    expect(getPosts).not.toHaveBeenCalled();
    client.clear();
  });

  it("탭 변경과 다음 페이지 로딩을 기존 Query 흐름으로 연결", async () => {
    vi.mocked(getPosts).mockImplementation(async (number = 0) => page(number === 0 ? "운동 탭 게시글" : "다음 게시글", number, number === 1));
    const client = setup();
    fireEvent.click(screen.getByRole("button", { name: "오운완" }));
    expect(await screen.findByText("운동 탭 게시글")).toBeDefined();
    expect(getPosts).toHaveBeenCalledWith(0, 20, "WORKOUT");
    act(() => intersect([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    await waitFor(() => expect(screen.getByText("다음 게시글")).toBeDefined());
    expect(getPosts).toHaveBeenCalledWith(1, 20, "WORKOUT");
    expect(screen.getByText("운동 탭 게시글")).toBeDefined();
    client.clear();
  });
});
