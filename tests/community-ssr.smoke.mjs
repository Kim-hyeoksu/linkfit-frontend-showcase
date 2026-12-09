import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";
import { startMockBackend } from "../scripts/mock-backend.mjs";

const require = createRequire(import.meta.url);
const backend = await startMockBackend();
const port = process.env.SSR_TEST_PORT ?? "3175";
const base = `http://127.0.0.1:${port}`;
let logs = "";
const app = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", port], {
  env: { ...process.env, API_SERVER_URL: backend.url, NEXT_PUBLIC_API_URL: "" }, stdio: ["ignore", "pipe", "pipe"],
});
app.stdout.on("data", (chunk) => { logs += chunk; });
app.stderr.on("data", (chunk) => { logs += chunk; });
const request = (path, name, options = {}) => fetch(base + path, {
  redirect: "manual", ...options,
  headers: { ...(name ? { Cookie: `refreshToken=demo-refresh-${name}` } : {}), ...options.headers },
});

try {
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (app.exitCode !== null) throw new Error(`앱 시작 실패: ${logs}`);
    try { if ((await fetch(base)).ok) { ready = true; break; } } catch {}
    await delay(100);
  }
  assert(ready, `앱 준비 시간 초과: ${logs}`);
  const missing = await request("/community");
  assert.equal(missing.status, 307);
  assert.equal(new URL(missing.headers.get("location"), base).pathname, "/login");
  assert.equal(backend.requests.length, 0);
  const missingDetail = await request("/community/100");
  assert.equal(missingDetail.status, 307);
  assert.equal(new URL(missingDetail.headers.get("location"), base).pathname, "/login");
  assert.equal(backend.requests.length, 0);
  console.log("PASS 쿠키 없이 백엔드 호출하지 않고 로그인 이동");

  const login = await request("/demo/login?user=alice");
  assert.equal(login.status, 303);
  assert.equal(login.headers.get("location"), "/community");
  assert.match(login.headers.get("set-cookie") ?? "", /refreshToken=demo-refresh-alice/);
  console.log("PASS 데모 로그인 이동 시 호스트·쿠키 범위 유지");

  for (const name of ["alice", "bob", "alice"]) {
    const response = await request("/community", name);
    const html = await response.text();
    const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert(markup.includes(`${name === "alice" ? "A" : "B"}의 가상 운동 기록 1`));
    assert(!html.includes(`${name === "alice" ? "B" : "A"}의 가상 운동 기록`));
    assert(!html.includes("demo-access-"));
    assert(!html.includes("demo-refresh-"));
  }
  console.log("PASS A → B → A HTML·비공개 캐시·토큰 비노출");

  for (const name of ["alice", "bob", "alice"]) {
    const before = backend.requests.length;
    const response = await request("/community/100", name);
    const html = await response.text();
    const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    const label = name === "alice" ? "A" : "B";
    const other = name === "alice" ? "B" : "A";
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert(markup.includes(`${label}의 가상 운동 기록 1`));
    assert(markup.includes(`${label}의 가상 댓글 1`));
    assert(!html.includes(`${other}의 가상 운동 기록`));
    assert(!html.includes(`${other}의 가상 댓글`));
    assert(!html.includes("demo-access-"));
    assert(!html.includes("demo-refresh-"));
    const calls = backend.requests.slice(before);
    assert.equal(calls.filter((call) => call.path === "/api/users/me").length, 1);
    assert.equal(calls.filter((call) => call.path === "/api/posts/100").length, 1);
    assert.equal(calls.filter((call) => call.path === "/api/posts/100/comments").length, 1);
  }
  console.log("PASS 동일 상세 URL의 A → B → A 본문·댓글 SSR, 캐시 격리·토큰 비노출");

  const invalidStart = backend.requests.length;
  for (const id of ["0", "-1", "invalid", "1.5"]) assert.equal((await request(`/community/${id}`, "alice")).status, 404);
  assert.equal(backend.requests.length, invalidStart);
  assert.equal((await request("/community/999", "alice")).status, 404);
  assert((await (await request("/community/100", "outage")).text()).includes("커뮤니티에 연결하지 못했습니다."));
  for (const [name, target] of [["expired", "/login"], ["incomplete", "/onboarding"]]) {
    const response = await request("/community/100", name);
    assert.equal(response.status, 307);
    assert.equal(new URL(response.headers.get("location"), base).pathname, target);
  }
  console.log("PASS 상세 ID 검증·404·인증·프로필·장애 분기");

  for (const [name, path] of [["expired", "/login"], ["incomplete", "/onboarding"]]) {
    const response = await request("/community", name);
    assert.equal(response.status, 307);
    assert.equal(new URL(response.headers.get("location"), base).pathname, path);
  }
  assert((await (await request("/community", "outage")).text()).includes("커뮤니티에 연결하지 못했습니다."));
  console.log("PASS 만료·프로필 미완성·백엔드 장애 분기");

  const refresh = await request("/api/auth/refresh", "alice", { method: "POST" });
  const token = await refresh.json();
  assert.equal(refresh.status, 200);
  const page = await request("/api/posts?page=1&size=20", "alice", { headers: { Authorization: `Bearer ${token.accessToken}` } });
  assert.equal(page.status, 200);
  assert.equal((await page.json()).content.length, 4);
  const detailProxy = await request("/api/posts/100", "alice", { headers: { Authorization: `Bearer ${token.accessToken}` } });
  const commentsProxy = await request("/api/posts/100/comments?page=0&size=50", "alice", { headers: { Authorization: `Bearer ${token.accessToken}` } });
  assert.equal(detailProxy.status, 200);
  assert.equal((await detailProxy.json()).id, 100);
  assert.equal(commentsProxy.status, 200);
  assert.equal((await commentsProxy.json()).totalElements, 2);
  console.log("PASS 브라우저용 프록시의 인증 갱신·다음 페이지·상세·댓글 조회");

  const jsonHeaders = { Authorization: `Bearer ${token.accessToken}`, "Content-Type": "application/json" };
  const createdCommentResponse = await request("/api/posts/100/comments", "alice", { method: "POST", headers: jsonHeaders, body: JSON.stringify({ content: "새 가상 댓글" }) });
  assert.equal(createdCommentResponse.status, 200);
  const createdComment = await createdCommentResponse.json();
  const replyResponse = await request("/api/posts/100/comments", "alice", { method: "POST", headers: jsonHeaders, body: JSON.stringify({ content: "새 가상 답글", parentId: createdComment.id }) });
  assert.equal(replyResponse.status, 200);
  const replyList = await request(`/api/posts/100/comments/${createdComment.id}/replies`, "alice", { headers: jsonHeaders });
  assert.equal((await replyList.json()).length, 1);
  const forbiddenComment = await request("/api/posts/100/comments/1001", "alice", { method: "DELETE", headers: jsonHeaders });
  assert.equal(forbiddenComment.status, 403);
  assert.equal((await request(`/api/posts/100/comments/${createdComment.id}`, "alice", { method: "DELETE", headers: jsonHeaders })).status, 204);
  const afterDelete = await (await request("/api/posts/100/comments", "alice", { headers: jsonHeaders })).json();
  assert.equal(afterDelete.totalElements, 2);
  assert.equal((await request("/api/posts/101", "alice", { method: "DELETE", headers: jsonHeaders })).status, 403);
  assert.equal((await request("/api/posts/122", "alice", { method: "DELETE", headers: jsonHeaders })).status, 204);
  assert.equal((await request("/api/posts/122", "alice", { headers: jsonHeaders })).status, 404);
  const configResponse = await request("/api/showcase/community-controls", "alice", { method: "PUT", headers: jsonHeaders, body: JSON.stringify({ failLike: true, likeDelayMs: 0 }) });
  assert.equal(configResponse.status, 200);
  assert.equal((await request("/api/posts/100/likes", "alice", { method: "POST", headers: jsonHeaders })).status, 503);
  await request("/api/showcase/community-controls", "alice", { method: "PUT", headers: jsonHeaders, body: JSON.stringify({ failLike: false, likeDelayMs: 0 }) });
  const liked = await request("/api/posts/100/likes", "alice", { method: "POST", headers: jsonHeaders });
  assert.deepEqual(await liked.json(), { isLiked: true, likeCount: 1 });
  const likedDetail = await (await request("/api/posts/100", "alice", { headers: jsonHeaders })).json();
  assert.equal(likedDetail.isLiked, true);
  assert.equal((await (await request("/api/posts/100", "bob", { headers: { Authorization: "Bearer demo-access-bob" } })).json()).isLiked, false);
  console.log("PASS 원본 좋아요·댓글·답글·부모 삭제·작성자 권한·사용자별 상태 격리");

  const trainerRefresh = await request("/api/auth/refresh", "bob", { method: "POST" });
  const trainerToken = await trainerRefresh.json();
  const trainerHeaders = { Authorization: `Bearer ${trainerToken.accessToken}`, "Content-Type": "application/json" };
  const accepted = await request("/api/matchings/1001/accept", "bob", { method: "POST", headers: trainerHeaders, body: "{}" });
  assert.equal(accepted.status, 200);
  assert.equal((await accepted.json()).traineeId, 501);
  const info = await request("/api/trainers/trainees/501/matching-info", "bob", { method: "PATCH", headers: trainerHeaders, body: JSON.stringify({ realName: "가상 회원", totalSessions: 30, remainingSessions: 25 }) });
  assert.equal(info.status, 200);
  assert.equal((await info.json()).remainingSessions, 25);
  const rejected = await request("/api/matchings/1003/reject", "bob", { method: "POST", headers: trainerHeaders, body: "{}" });
  assert.equal(rejected.status, 204);
  assert.equal(await rejected.text(), "");
  const forbidden = await request("/api/matchings/1002/accept", "alice", { method: "POST", headers: { Authorization: `Bearer ${token.accessToken}` }, body: "{}" });
  assert.equal(forbidden.status, 403);
  console.log("PASS AppShell 가상 매칭 수락·PATCH 본문 전달·거절 204·역할 제한");

  const bodyMetrics = "/api/users/me/body-metrics";
  const bodyMetricsLogin = await request("/demo/login?user=alice&example=body-metrics");
  assert.equal(bodyMetricsLogin.status, 303);
  assert.equal(bodyMetricsLogin.headers.get("location"), "/body-metrics/history");
  assert.equal((await request("/body-metrics/history", "alice")).status, 200);
  assert.equal((await request(bodyMetrics)).status, 401);
  const readMetrics = async (name, headers) => {
    const response = await request(bodyMetrics, name, { headers });
    assert.equal(response.status, 200);
    return response.json();
  };
  const initialMetrics = await readMetrics("alice", jsonHeaders);
  const trainerMetrics = await readMetrics("bob", trainerHeaders);
  assert.equal(initialMetrics.length, 15);
  assert.equal(new Set(initialMetrics.map(({ id }) => id)).size, initialMetrics.length);
  const failureMetric = initialMetrics.find(({ measuredDate }) => measuredDate === "2026-01-08");
  assert(failureMetric);
  const removeMetric = (id) => request(`${bodyMetrics}/${id}`, "alice", { method: "DELETE", headers: jsonHeaders });
  assert.equal((await removeMetric(failureMetric.id)).status, 503);
  assert.deepEqual(await readMetrics("alice", jsonHeaders), initialMetrics);
  const latestMetric = initialMetrics[0];
  assert.notEqual(latestMetric.id, failureMetric.id);
  const deletedMetric = await removeMetric(latestMetric.id);
  assert.equal(deletedMetric.status, 204);
  assert.equal(await deletedMetric.text(), "");
  assert.deepEqual(await readMetrics("alice", jsonHeaders), initialMetrics.slice(1));
  const newLatest = await request(bodyMetrics + "/latest", "alice", { headers: jsonHeaders });
  assert.equal(newLatest.status, 200);
  assert.deepEqual(await newLatest.json(), initialMetrics[1]);
  assert.deepEqual(await readMetrics("bob", trainerHeaders), trainerMetrics);
  console.log("PASS 신체 기록 진입·인증·15건 조회·삭제 실패/성공·최신 기록·사용자 격리");

  const failed = await request("/api/demo/widget", undefined, { method: "POST" });
  assert.equal(failed.status, 503);
  const recovered = await fetch(`${base}/api/demo/widget`, { method: "POST", headers: { Cookie: "demo-widget-retry=ready" } });
  assert.equal(recovered.status, 200);
  console.log("PASS 위젯의 첫 실패·재시도 성공");

  const visualization = await request("/visualization");
  assert.equal(visualization.status, 307);
  assert.equal(visualization.headers.get("location"), "/exercises/history/1");
  assert.equal((await request("/exercises/history/1")).status, 200);
  const seeded = await request("/api/sessions/900");
  assert.equal(seeded.status, 200);
  assert.equal((await seeded.json()).totalVolume, 3450);
  const history = await (await request("/api/exercises/1/history?page=0&size=5&sortOrder=desc")).json();
  assert.equal(history.totalElements, 12);
  assert.equal(history.content.length, 5);
  assert.equal(history.content[0].calculated1Rm, 87);
  const wasm = await request("/wasm/dotlottie-player.wasm");
  assert.equal(wasm.status, 200);
  assert.match(wasm.headers.get("content-type"), /application\/wasm/);
  assert.equal(WebAssembly.validate(await wasm.arrayBuffer()), true);
  assert.equal((await request("/wasm/LICENSE")).status, 200);
  assert((await (await request("/lottie/check-circle.json")).json()).op > 0);
  console.log("PASS 원본 시각화 경로·가상 기록·로컬 WASM·Lottie 자산");
  const planResponse = await request("/api/plans/101");
  assert.equal(planResponse.status, 200);
  const plan = await planResponse.json();
  assert.equal(plan.title, "전신 스트렝스");
  assert.equal(plan.exercises.length, 2);
  assert.equal((await request("/api/plans/999")).status, 404);
  assert.equal((await request("/api/plans/101", null, { method: "PUT", headers: { "Content-Type": "application/json" }, body: "invalid" })).status, 400);
  assert.equal((await request("/api/exercises")).status, 200);
  const sessionBody = JSON.stringify({ planId: "101", startedAt: "2026-01-01T00:00:00Z", endedAt: "2026-01-01T00:01:00Z", memo: "", exercises: [{ exerciseId: 1, tempId: "exercise1", sets: [{ tempId: "set1", reps: 10, weight: 40, status: "COMPLETED" }] }] });
  const configure = (failSessionSync) => request("/api/showcase/controls", null, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ failSessionSync }) });
  assert.equal((await configure(true)).status, 200);
  assert.equal((await request("/api/sessions/sync", null, { method: "POST", headers: { "Content-Type": "application/json" }, body: sessionBody })).status, 503);
  assert.equal((await configure(false)).status, 200);
  const session = await request("/api/sessions/sync", null, { method: "POST", headers: { "Content-Type": "application/json" }, body: sessionBody });
  assert.equal(session.status, 200);
  assert.equal((await session.json()).exercises[0].sets[0].reps, 10);
  assert.equal((await request("/workout/plans/101")).status, 200);
  for (const alias of ["/sessions", "/gestures"]) {
    const response = await request(alias);
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("location"), "/workout/plans/101");
  }
  console.log("PASS 원본 운동 경로·가상 API 계약·실패/성공 응답·이전 주소 연결");
  assert.equal((await request("/api/sessions/911", null, { method: "DELETE" })).status, 204);
  assert.equal((await request("/api/sessions/911")).status, 404);
  console.log("공개 예제 프로덕션 통합 검증 완료");
} finally {
  const exited = new Promise((resolve) => app.once("exit", resolve));
  if (app.exitCode === null) {
    app.kill("SIGTERM");
    await Promise.race([exited, delay(3000)]);
    if (app.exitCode === null) app.kill("SIGKILL");
  }
  backend.server.closeAllConnections();
  await new Promise((resolve) => backend.server.close(resolve));
}
