const avatar = "/images/common/icon/app-icon.png";
const createdAt = "2026-01-01T00:00:00Z";
const author = (id, name) => ({ id, name, profileImageUrl: avatar });
const page = (content, number, size, totalElements) => ({ content, number, size, totalElements, totalPages: Math.ceil(totalElements / size), numberOfElements: content.length, first: number === 0, last: (number + 1) * size >= totalElements, empty: content.length === 0, pageable: { pageNumber: number, pageSize: size, offset: number * size, paged: true, unpaged: false, sort: { sorted: true, unsorted: false, empty: false } }, sort: { sorted: true, unsorted: false, empty: false } });
async function body(request) {
  let text = "";
  for await (const chunk of request) { text += chunk; if (text.length > 100000) throw Error("입력 크기 초과"); }
  return text ? JSON.parse(text) : {};
}

// 원본 커뮤니티 계약에 맞춘 사용자별 가상 서버
export function createCommunityBackend() {
  const states = new Map();
  const stateFor = ({ name, id }) => {
    if (!states.has(name)) {
      const label = name === "alice" ? "A" : "B";
      const posts = Array.from({ length: 24 }, (_, index) => ({ id: id * 100 + index, content: `${label}의 가상 운동 기록 ${index + 1}`, author: author(index % 2 ? 900 : id, index % 2 ? "가상 작성자" : `데모 ${name}`), category: index === 3 ? "NOTICE" : index % 2 ? "FREE" : "WORKOUT", imageUrl: null, likeCount: index, commentCount: 3, isLiked: false, isNotice: index === 3, isAuthor: index % 2 === 0, createdAt }));
      const comments = new Map(posts.map((post) => [post.id, [
        { id: post.id * 10, content: `${label}의 가상 댓글 1`, author: author(id, `데모 ${name}`), parentId: null, replyCount: 0, isAuthor: true, createdAt },
        { id: post.id * 10 + 1, content: `${label}의 가상 댓글 2`, author: author(900, "가상 작성자"), parentId: null, replyCount: 1, isAuthor: false, createdAt },
        { id: post.id * 10 + 2, content: `${label}의 가상 답글 1`, author: author(id, `데모 ${name}`), parentId: post.id * 10 + 1, replyCount: 0, isAuthor: true, createdAt },
      ]]));
      states.set(name, { posts, comments, nextCommentId: 100000, failLike: false, likeDelayMs: 0 });
    }
    return states.get(name);
  };
  return async (request, url, send, viewer) => {
    if (url.pathname !== "/api/showcase/community-controls" && !/^\/api\/posts(?:\/|$)/.test(url.pathname)) return false;
    if (viewer.name === "outage") return send(503, { message: "모의 백엔드 장애" });
    const state = stateFor(viewer);
    const method = request.method;
    try {
      if (url.pathname === "/api/showcase/community-controls") {
        if (method === "PUT") {
          const config = await body(request);
          if (typeof config.failLike !== "boolean" || ![0, 1000].includes(config.likeDelayMs)) return send(400, { message: "가상 좋아요 설정 확인" });
          state.failLike = config.failLike; state.likeDelayMs = config.likeDelayMs;
        } else if (method !== "GET") return send(405, {});
        return send(200, { failLike: state.failLike, likeDelayMs: state.likeDelayMs });
      }
      if (url.pathname === "/api/posts" && method === "GET") {
        const category = url.searchParams.get("category") ?? "ALL";
        const number = Math.max(0, Number(url.searchParams.get("page")) || 0);
        const size = Math.max(1, Math.min(50, Number(url.searchParams.get("size")) || 20));
        const all = state.posts.filter((post) => category === "ALL" || post.category === category);
        return send(200, page(all.slice(number * size, (number + 1) * size), number, size, all.length));
      }
      const match = url.pathname.match(/^\/api\/posts\/(\d+)(?:\/(likes|comments)(?:\/(\d+)(?:\/(replies))?)?)?$/);
      if (!match) return send(404, { message: "가상 게시글 경로 없음" });
      const id = Number(match[1]);
      // 동일 URL의 사용자별 SSR 격리를 재현하기 위한 가상 데이터 뷰
      const post = state.posts.find((post) => post.id % 100 === id % 100);
      if (![1, 2].includes(Math.floor(id / 100)) || !post) return send(404, { message: "가상 게시글 없음" });
      const allComments = state.comments.get(post.id);
      if (!match[2]) {
        if (method === "GET") return send(200, { ...post, id });
        if (method === "DELETE") {
          if (!post.isAuthor) return send(403, { message: "가상 작성자 전용" });
          state.posts = state.posts.filter((item) => item !== post); state.comments.delete(post.id);
          return send(204, null);
        }
      }
      if (match[2] === "likes" && method === "POST") {
        const { failLike, likeDelayMs } = state;
        if (likeDelayMs) await new Promise((resolve) => setTimeout(resolve, likeDelayMs));
        if (failLike) return send(503, { message: "의도한 가상 좋아요 실패" });
        post.isLiked = !post.isLiked; post.likeCount += post.isLiked ? 1 : -1;
        return send(200, { isLiked: post.isLiked, likeCount: post.likeCount });
      }
      if (match[2] === "comments") {
        const commentId = Number(match[3]);
        if (method === "GET") {
          if (match[4]) {
            if (!allComments.some((c) => c.id === commentId && !c.parentId)) return send(404, { message: "부모 댓글 없음" });
            return send(200, allComments.filter((c) => c.parentId === commentId));
          }
          const number = Math.max(0, Number(url.searchParams.get("page")) || 0);
          const size = Math.max(1, Math.min(50, Number(url.searchParams.get("size")) || 50));
          const roots = allComments.filter((c) => !c.parentId);
          return send(200, { content: roots.slice(number * size, (number + 1) * size), totalElements: roots.length, pageable: { pageNumber: number, pageSize: size } });
        }
        if (method === "POST" && !match[3]) {
          const values = await body(request);
          if (typeof values.content !== "string" || !values.content.trim()) return send(400, { message: "댓글 내용 필요" });
          const parent = values.parentId == null ? null : allComments.find((c) => c.id === values.parentId && !c.parentId);
          if (values.parentId != null && !parent) return send(404, { message: "부모 댓글 없음" });
          const comment = { id: state.nextCommentId++, author: author(viewer.id, `데모 ${viewer.name}`), content: values.content.trim(), parentId: parent?.id ?? null, replyCount: 0, isAuthor: true, createdAt: new Date().toISOString() };
          allComments.push(comment); if (parent) parent.replyCount++;
          post.commentCount = allComments.length;
          return send(200, comment);
        }
        if (method === "DELETE" && match[3] && !match[4]) {
          const comment = allComments.find((c) => c.id === commentId);
          if (!comment) return send(404, { message: "댓글 없음" });
          if (!comment.isAuthor) return send(403, { message: "가상 작성자 전용" });
          const remaining = allComments.filter((c) => c.id !== commentId && c.parentId !== commentId);
          if (comment.parentId) { const parent = remaining.find((c) => c.id === comment.parentId); if (parent) parent.replyCount = Math.max(0, parent.replyCount - 1); }
          state.comments.set(post.id, remaining); post.commentCount = remaining.length;
          return send(204, null);
        }
      }
      return send(405, { message: "제공하지 않는 가상 작업" });
    } catch { return send(400, { message: "가상 커뮤니티 요청 형식 확인" }); }
  };
}
