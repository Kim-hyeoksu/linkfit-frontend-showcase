// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider, HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { createStore, Provider } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CommunityDetail from "@/app/community/[id]/CommunityDetail";
import { api } from "@/shared/api/axios";
import { COMMUNITY_QUERY_KEYS } from "@/entities/community/api/queryKeys";
import { userState } from "@/entities/user/model/userState";
import { ToastProvider } from "@/shared/ui/toast";

vi.mock("@/shared/api/axios", () => ({ api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh: vi.fn() }) }));
const clients: QueryClient[] = [];
const timestamp = Date.parse("2026-01-01T00:00:00Z");
const author = { id: 1, name: "A", profileImageUrl: "/avatar.png" };
const post = { id: 100, content: "서버 게시글", author, category: "WORKOUT", createdAt: new Date(timestamp).toISOString(), isLiked: false, likeCount: 0, commentCount: 1, isAuthor: true, isNotice: false, imageUrl: null };
const comment = { id: 1, content: "서버 댓글", author, parentId: null, replyCount: 0, isAuthor: true, createdAt: post.createdAt };
const commentPage = (content: string) => ({ content: [{ ...comment, content }], totalElements: 1 });
function setup(updatedAt = Date.now()) {
  const server = new QueryClient();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(server, client);
  server.setQueryData(COMMUNITY_QUERY_KEYS.postDetail(100), post, { updatedAt });
  server.setQueryData(COMMUNITY_QUERY_KEYS.comments(100), commentPage("서버 댓글"), { updatedAt });
  const store = createStore();
  store.set(userState, { id: 1, name: "A", userType: "TRAINEE", gender: "MALE", birthDate: "1995-01-01", exerciseLevel: "MIDDLE", profileImage: "/avatar.png" });
  render(<QueryClientProvider client={client}><Provider store={store}><ToastProvider><HydrationBoundary state={dehydrate(server)}><CommunityDetail postId={100} initialUserType="TRAINEE" initialTimestamp={timestamp} /></HydrationBoundary></ToastProvider></Provider></QueryClientProvider>);
  return client;
}
beforeEach(() => { vi.mocked(api.get).mockReset(); vi.mocked(api.post).mockReset(); vi.mocked(api.delete).mockReset().mockResolvedValue({}); });
afterEach(() => { cleanup(); clients.splice(0).forEach((client) => client.clear()); });

describe("원본 상세·댓글의 SSR 캐시와 변경", () => {
  it("하이드레이션 직후 게시글·댓글을 중복 조회하지 않음", async () => {
    setup(); expect(screen.getByText("서버 게시글")).toBeDefined(); expect(screen.getByText("서버 댓글")).toBeDefined();
    await act(async () => { await Promise.resolve(); }); expect(api.get).not.toHaveBeenCalled();
  });
  it("댓글 작성 후 댓글만 갱신하고 게시글 댓글 수는 캐시에서 반영", async () => {
    const client = setup();
    vi.mocked(api.post).mockResolvedValue({ data: { ...comment, id: 2, content: "새 댓글" } });
    vi.mocked(api.get).mockResolvedValue({ data: { content: [comment, { ...comment, id: 2, content: "새 댓글" }], totalElements: 2 } });
    const input = screen.getByPlaceholderText("댓글을 입력하세요...");
    fireEvent.change(input, { target: { value: "새 댓글" } }); fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByText("새 댓글");
    expect(api.post).toHaveBeenCalledWith("/api/posts/100/comments", { content: "새 댓글" });
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith("/api/posts/100/comments", { params: { page: 0, size: 50 } });
    expect(client.getQueryData<{commentCount:number}>(COMMUNITY_QUERY_KEYS.postDetail(100))?.commentCount).toBe(2);
  });
  it.each(["reply", "root"] as const)("최상위 댓글만 받은 캐시에서 %s 삭제 수량을 맞춤", async (target) => {
    const client = setup();
    const reply = { ...comment, id: 2, parentId: 1, content: "삭제할 답글" };
    act(() => {
      client.setQueryData(COMMUNITY_QUERY_KEYS.postDetail(100), { ...post, commentCount: 2 });
      client.setQueryData(COMMUNITY_QUERY_KEYS.comments(100), { content: [{ ...comment, replyCount: 1 }], totalElements: 1 });
      client.setQueryData(COMMUNITY_QUERY_KEYS.replies(100,1), [reply]);
    });
    vi.mocked(api.get).mockResolvedValue({ data: [] });
    if (target === "reply") fireEvent.click(await screen.findByRole("button", { name: "답글 1개 보기" }));
    const text = target === "reply" ? await screen.findByText("삭제할 답글") : screen.getByText("서버 댓글");
    fireEvent.click(within(text.parentElement!).getByRole("button", { name: "삭제" }));
    await screen.findByRole("heading", { name: target === "reply" ? "답글 삭제" : "댓글 삭제" });
    fireEvent.click(screen.getAllByRole("button", { name: "삭제" }).at(-1)!);
    await waitFor(() => expect(client.getQueryData<{commentCount:number}>(COMMUNITY_QUERY_KEYS.postDetail(100))?.commentCount).toBe(target === "reply" ? 1 : 0));
    expect(client.getQueryData<{totalElements:number}>(COMMUNITY_QUERY_KEYS.comments(100))?.totalElements).toBe(target === "reply" ? 1 : 0);
  });
  it("30초 지난 캐시는 게시글·댓글을 각각 다시 조회", async () => {
    vi.mocked(api.get).mockImplementation(async (path) => ({ data: String(path).includes("comments") ? commentPage("새 댓글") : { ...post, content: "새 게시글" } }));
    setup(Date.now()-31_000); await screen.findByText("새 게시글"); await screen.findByText("새 댓글"); expect(api.get).toHaveBeenCalledTimes(2);
  });
  it("댓글 갱신 실패 시 기존 댓글 데이터를 유지", async () => {
    const client = setup(); vi.mocked(api.get).mockRejectedValue(new Error("연결 실패"));
    await act(async () => { await client.invalidateQueries({ queryKey: COMMUNITY_QUERY_KEYS.comments(100) }); });
    expect(screen.getByText("서버 댓글")).toBeDefined();
    expect(client.getQueryState(COMMUNITY_QUERY_KEYS.comments(100))?.status).toBe("error");
  });
});
