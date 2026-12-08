import { createWorkoutBackend } from "./workout-backend.mjs";
import { createServer } from "node:http";

const userIds = { alice: 1, bob: 2, incomplete: 3, outage: 4 };

export async function startMockBackend() {
  const requests = [];
  const workout = createWorkoutBackend();
  const matchings = new Map();
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, "http://localhost");
    requests.push({ path: url.pathname, method: request.method });
    const send = (status, data) => {
      response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      response.end(JSON.stringify(data));
      return true;
    };
    if (await workout(request, url, send)) return;
    if (url.pathname === "/api/auth/refresh" && request.method === "POST") {
      const name = request.headers.cookie?.match(/(?:^|;\s*)refreshToken=demo-refresh-(\w+)/)?.[1];
      if (!name || !(name in userIds)) return send(401, { message: "만료된 데모 인증" });
      return send(200, { accessToken: `demo-access-${name}` });
    }
    const name = request.headers.authorization?.match(/^Bearer demo-access-(\w+)$/)?.[1];
    if (!name || !(name in userIds)) return send(401, { message: "인증 필요" });
    if (url.pathname === "/api/users/me") {
      return send(200, {
        userType: name === "bob" ? "TRAINER" : "TRAINEE",
        id: userIds[name], name: name === "alice" ? "사용자 A" : name === "bob" ? "사용자 B" : name,
        gender: name === "incomplete" ? null : "MALE", birthDate: "1995-01-01", exerciseLevel: "MIDDLE",
      });
    }
    const matchingRoute = url.pathname.match(/^\/api\/matchings\/(100[1-3])\/(accept|reject)$/);
    if (matchingRoute && request.method === "POST") {
      if (name !== "bob") return send(403, { message: "가상 트레이너 전용" });
      const id = Number(matchingRoute[1]);
      const key = `${name}:${id}`;
      if (matchings.has(key)) return send(409, { message: "이미 처리한 가상 매칭" });
      const matching = { id, trainerId: userIds[name], trainerName: "가상 트레이너", traineeId: id - 500, traineeName: "가상 회원", realName: "가상 회원", status: matchingRoute[2] === "accept" ? "ACCEPTED" : "REJECTED", createdAt: "2026-01-01T00:00:00Z", totalSessions: 20, remainingSessions: 20 };
      matchings.set(key, matching);
      if (matchingRoute[2] === "reject") { response.writeHead(204, { "Cache-Control": "no-store" }); return response.end(); }
      return send(200, matching);
    }
    const matchingInfo = url.pathname.match(/^\/api\/trainers\/trainees\/(50[1-3])\/matching-info$/);
    if (matchingInfo && request.method === "PATCH") {
      if (name !== "bob") return send(403, { message: "가상 트레이너 전용" });
      const matching = [...matchings.values()].find((item) => item.traineeId === Number(matchingInfo[1]) && item.status === "ACCEPTED");
      if (!matching) return send(404, { message: "수락한 가상 매칭 없음" });
      let body = "";
      for await (const chunk of request) {
        body += chunk;
        if (body.length > 8192) return send(413, { message: "데모 입력 크기 초과" });
      }
      try {
        const values = JSON.parse(body);
        if (typeof values.realName !== "string" || !Number.isInteger(values.totalSessions) || !Number.isInteger(values.remainingSessions) || values.remainingSessions < 0 || values.totalSessions < values.remainingSessions) return send(400, { message: "가상 회원 정보 입력 확인" });
        Object.assign(matching, { realName: values.realName, totalSessions: values.totalSessions, remainingSessions: values.remainingSessions });
        return send(200, matching);
      } catch { return send(400, { message: "잘못된 데모 입력" }); }
    }
    const makePosts = () => Array.from({ length: 24 }, (_, index) => ({
      id: userIds[name] * 100 + index,
      content: `${name === "alice" ? "A" : "B"}의 가상 운동 기록 ${index + 1}`,
      author: { id: userIds[name], name: `데모 ${name}` },
      category: index % 2 === 0 ? "WORKOUT" : "FREE",
      createdAt: "2026-01-01T00:00:00Z",
    }));
    const detailMatch = url.pathname.match(/^\/api\/posts\/(\d+)(\/comments)?$/);
    if (detailMatch) {
      if (name === "outage") return send(503, { message: "모의 백엔드 장애" });
      const postId = Number(detailMatch[1]);
      const index = postId % 100;
      if (![1, 2].includes(Math.floor(postId / 100)) || index >= 24) return send(404, { message: "가상 게시글 없음" });
      const post = { ...makePosts()[index], id: postId };
      if (!detailMatch[2]) return send(200, post);
      const comments = Array.from({ length: 3 }, (_, index) => ({
        id: postId * 10 + index,
        content: `${name === "alice" ? "A" : "B"}의 가상 댓글 ${index + 1}`,
        author: post.author, createdAt: post.createdAt,
      }));
      return send(200, { content: comments, number: 0, totalElements: comments.length, last: true });
    }
    if (url.pathname === "/api/posts") {
      if (name === "outage") return send(503, { message: "모의 백엔드 장애" });
      const category = url.searchParams.get("category") ?? "ALL";
      const page = Math.max(0, Number(url.searchParams.get("page")) || 0);
      const size = Math.max(1, Math.min(20, Number(url.searchParams.get("size")) || 20));
      const all = makePosts().filter((post) => category === "ALL" || post.category === category);
      return send(200, { content: all.slice(page * size, (page + 1) * size), number: page, last: (page + 1) * size >= all.length });
    }
    return send(404, { message: "모의 API 없음" });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, requests, url: `http://127.0.0.1:${server.address().port}` };
}
