import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { serverApiFetch, ServerApiError } from "@/shared/api/server";
import { getServerPost, getServerComments } from "@/entities/community/api/getPostDetail.server";
import { getServerSession } from "@/features/auth/api/getServerSession";
import CommunityDetailPage from "@/app/community/[id]/page";

vi.mock("@/shared/api/server", async (original) => ({ ...await original<typeof import("@/shared/api/server")>(), serverApiFetch: vi.fn() }));
vi.mock("@/features/auth/api/getServerSession", () => ({ getServerSession: vi.fn() }));
vi.mock("@/features/auth/ui/CommunitySession", () => ({ CommunitySession: () => null }));
vi.mock("@/widgets/app-shell/ui/AppShell", () => ({ AppShell: () => null }));
vi.mock("@/app/community/[id]/CommunityDetail", () => ({ default: () => null }));
const post = { id: 100, content: "가상 본문", author: { id: 1, name: "A" } };
const comments = { content: [], totalElements: 0 };
beforeEach(() => vi.mocked(getServerSession).mockResolvedValue({ accessToken: "fake-access", user: { id: 1, userType: "TRAINEE" } } as Awaited<ReturnType<typeof getServerSession>>));
afterEach(() => vi.clearAllMocks());

describe("원본 상세 SSR 페이지", () => {
  it("실제 페이지에서 상세·댓글 응답 전에 두 요청을 모두 시작", async () => {
    let resolvePost!: (value: unknown) => void; let resolveComments!: (value: unknown) => void;
    vi.mocked(serverApiFetch).mockImplementation((path) => new Promise((resolve) => { if (path.includes("/comments")) resolveComments = resolve; else resolvePost = resolve; }));
    const result = CommunityDetailPage({ params: Promise.resolve({ id: "100" }) });
    await vi.waitFor(() => expect(serverApiFetch).toHaveBeenCalledTimes(2));
    expect(serverApiFetch).toHaveBeenNthCalledWith(1, "/api/posts/100", { accessToken: "fake-access" });
    expect(serverApiFetch).toHaveBeenNthCalledWith(2, "/api/posts/100/comments?page=0&size=50", { accessToken: "fake-access" });
    resolveComments(comments); resolvePost(post); expect(await result).toBeDefined();
  });
  it("원본 로더의 잘못된 응답 형태를 502 처리", async () => {
    vi.mocked(serverApiFetch).mockResolvedValueOnce({ id: null }).mockResolvedValueOnce({ content: null });
    await expect(getServerPost("fake",100)).rejects.toMatchObject({status:502});
    await expect(getServerComments("fake",100)).rejects.toMatchObject({status:502});
  });
  it("API 오류는 원본 페이지 오류 분기로 전달", async () => {
    vi.mocked(serverApiFetch).mockRejectedValue(new ServerApiError(503));
    expect(await CommunityDetailPage({ params: Promise.resolve({ id: "100" }) })).toBeDefined();
  });
});
