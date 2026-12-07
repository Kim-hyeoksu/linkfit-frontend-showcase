// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider, HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CommunityDetail from "@/app/community/[id]/CommunityDetail";
import { api } from "@/shared/api/axios";
import { FEED_QUERY_KEYS } from "@/entities/community/api/feedConfig";

vi.mock("@/shared/api/axios", () => ({ api: { get: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh: vi.fn() }) }));
const clients: QueryClient[] = [];
const post = { id: 100, content: "서버 게시글", author: { id: 1, name: "A" }, category: "WORKOUT", createdAt: "2026-01-01T00:00:00Z" };
const commentPage = (content: string) => ({ content: [{ id: 1, content, author: post.author, createdAt: post.createdAt }], number: 0, totalElements: 1, last: true });
function setup(updatedAt = Date.now()) {
  const server = new QueryClient();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(server, client);
  server.setQueryData(FEED_QUERY_KEYS.detail(100), post, { updatedAt });
  server.setQueryData(FEED_QUERY_KEYS.comments(100), commentPage("서버 댓글"), { updatedAt });
  render(<QueryClientProvider client={client}><HydrationBoundary state={dehydrate(server)}><CommunityDetail postId={100} viewerName="A" /></HydrationBoundary></QueryClientProvider>);
}

beforeEach(() => vi.mocked(api.get).mockReset());
afterEach(() => { cleanup(); clients.forEach((client) => client.clear()); clients.length = 0; });

describe("상세·댓글 하이드레이션", () => {
  it("첫 렌더링에 서버 데이터 두 개를 재사용하고 중복 요청하지 않음", async () => {
    setup();
    expect(screen.getByText("서버 게시글")).toBeDefined();
    expect(screen.getByText("서버 댓글")).toBeDefined();
    await act(async () => { await Promise.resolve(); });
    expect(api.get).not.toHaveBeenCalled();
  });

  it("댓글만 갱신해도 게시글 요청·캐시는 유지", async () => {
    setup();
    vi.mocked(api.get).mockResolvedValue({ data: commentPage("갱신된 댓글") });
    fireEvent.click(screen.getByText(/구현 확인 도구/));
    fireEvent.click(screen.getByRole("button", { name: "댓글만 새로고침" }));
    await screen.findByText("갱신된 댓글");
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith("/api/posts/100/comments", { params: { page: 0, size: 50 } });
    expect(screen.getByText("서버 게시글")).toBeDefined();
  });

  it("갱신 실패 시 기존 댓글을 유지하고 오류·재시도를 제공", async () => {
    setup();
    vi.mocked(api.get).mockRejectedValueOnce(new Error("연결 실패")).mockResolvedValueOnce({ data: commentPage("복구된 댓글") });
    fireEvent.click(screen.getByText(/구현 확인 도구/));
    fireEvent.click(screen.getByRole("button", { name: "댓글만 새로고침" }));
    await screen.findByRole("alert");
    expect(screen.getByText("서버 댓글")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "댓글 다시 시도" }));
    await screen.findByText("복구된 댓글");
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("30초가 지난 캐시는 게시글·댓글을 각각 다시 조회", async () => {
    vi.mocked(api.get).mockImplementation(async (path) => ({ data: String(path).includes("comments") ? commentPage("새 댓글") : { ...post, content: "새 게시글" } }));
    setup(Date.now() - 31_000);
    await screen.findByText("새 게시글");
    await screen.findByText("새 댓글");
    expect(api.get).toHaveBeenCalledTimes(2);
  });
});
