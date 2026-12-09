import { createCommunityBackend } from "./community-backend.mjs";
import { createWorkoutBackend } from "./workout-backend.mjs";
import { createBodyMetricsBackend } from "./body-metrics-backend.mjs";
import { createServer } from "node:http";

const userIds = { alice: 1, bob: 2, incomplete: 3, outage: 4 };

export async function startMockBackend() {
  const requests = [];
  const workout = createWorkoutBackend();
  const community = createCommunityBackend();
  const bodyMetrics = createBodyMetricsBackend();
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
    if (url.pathname === "/api/showcase/community-controls") {
      const actor = request.headers.cookie?.match(/(?:^|;\s*)refreshToken=demo-refresh-(\w+)/)?.[1];
      if (!actor || !(actor in userIds)) return send(401, { message: "가상 사용자 로그인 필요" });
      await community(request, url, send, { name: actor, id: userIds[actor] }); return;
    }
    const name = request.headers.authorization?.match(/^Bearer demo-access-(\w+)$/)?.[1];
    if (!name || !(name in userIds)) return send(401, { message: "인증 필요" });
    if (await bodyMetrics(request, url, send, name)) return;
    if (url.pathname === "/api/users/me") {
      return send(200, {
        userType: name === "bob" ? "TRAINER" : "TRAINEE",
        id: userIds[name], name: name === "alice" ? "사용자 A" : name === "bob" ? "사용자 B" : name,
        profileImage: "/images/common/icon/app-icon.png", gender: name === "incomplete" ? null : "MALE", birthDate: "1995-01-01", exerciseLevel: "MIDDLE",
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
    if (await community(request, url, send, { name, id: userIds[name] })) return;
    return send(404, { message: "모의 API 없음" });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { server, requests, url: `http://127.0.0.1:${server.address().port}` };
}
