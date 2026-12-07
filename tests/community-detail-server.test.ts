import { afterEach, describe, expect, it, vi } from "vitest";
import { serverApiFetch, ServerApiError } from "@/shared/api/server";
import { getServerPost, getServerComments, getServerPostDetail } from "@/entities/community/api/getPostDetail.server";

vi.mock("@/shared/api/server", async (original) => ({ ...await original<typeof import("@/shared/api/server")>(), serverApiFetch: vi.fn() }));
afterEach(() => vi.mocked(serverApiFetch).mockReset());
const post = { id: 100, content: "가상 본문", author: { id: 1, name: "A" } };
const comments = { content: [], number: 0, totalElements: 0, last: true };

describe("상세 SSR 데이터 로더", () => {
  it("어느 응답도 완료되기 전에 게시글·댓글 요청을 모두 시작", async () => {
    let resolvePost!: (value: unknown) => void;
    let resolveComments!: (value: unknown) => void;
    vi.mocked(serverApiFetch).mockImplementation((path) => new Promise((resolve) => {
      if (path.includes("/comments")) resolveComments = resolve;
      else resolvePost = resolve;
    }));
    const result = getServerPostDetail("fake-access", 100);
    expect(serverApiFetch).toHaveBeenCalledTimes(2);
    expect(serverApiFetch).toHaveBeenNthCalledWith(1, "/api/posts/100", { accessToken: "fake-access" });
    expect(serverApiFetch).toHaveBeenNthCalledWith(2, "/api/posts/100/comments?page=0&size=50", { accessToken: "fake-access" });
    resolveComments(comments);
    resolvePost(post);
    await expect(result).resolves.toEqual({ post, comments });
  });

  it("게시글 ID가 다르거나 본문 형식이 잘못되면 502 처리", async () => {
    vi.mocked(serverApiFetch).mockResolvedValueOnce({ ...post, id: 200 }).mockResolvedValueOnce({ ...post, content: null });
    await expect(getServerPost("fake", 100)).rejects.toMatchObject({ status: 502 });
    await expect(getServerPost("fake", 100)).rejects.toMatchObject({ status: 502 });
  });

  it("댓글 응답 형태가 잘못되면 빈 목록으로 숨기지 않고 502 처리", async () => {
    vi.mocked(serverApiFetch).mockResolvedValue({ content: null });
    await expect(getServerComments("fake", 100)).rejects.toMatchObject({ status: 502 });
  });

  it("한쪽 조회 실패를 페이지의 오류 분기로 전달", async () => {
    vi.mocked(serverApiFetch).mockResolvedValueOnce(post).mockRejectedValueOnce(new ServerApiError(503));
    await expect(getServerPostDetail("fake", 100)).rejects.toMatchObject({ status: 503 });
  });
});
