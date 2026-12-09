import { NextRequest } from "next/server";

async function forward(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const backend = process.env.API_SERVER_URL;
  const workout = /^(?:\/api\/plans\/[1-9]\d*|\/api\/exercises(?:\/[1-9]\d*(?:\/(?:history|preferences))?)?|\/api\/sessions(?:\/(?:sync|[1-9]\d*))?|\/api\/showcase\/(?:controls|reset|community-controls))$/.test(pathname);
  const community = /^\/api\/posts(?:\/[1-9]\d*(?:\/(?:likes|comments)(?:\/[1-9]\d*(?:\/replies)?)?)?)?$/.test(pathname);
  const bodyMetrics = "/api/users/me/body-metrics";
  const allowed =
    (request.method === "GET" && [bodyMetrics, bodyMetrics + "/latest"].includes(pathname)) ||
    (request.method === "DELETE" && /^\/api\/users\/me\/body-metrics\/[1-9]\d*$/.test(pathname)) ||
    (community && ["GET", "POST", "DELETE"].includes(request.method)) ||
    (workout && ["GET", "POST", "PUT", "PATCH", "DELETE"].includes(request.method)) ||
    (request.method === "GET" && (pathname === "/api/users/me" || pathname === "/api/posts" || /^\/api\/posts\/[1-9]\d*(?:\/comments)?$/.test(pathname))) ||
    (request.method === "POST" && (pathname === "/api/auth/refresh" || /^\/api\/matchings\/100[1-3]\/(?:accept|reject)$/.test(pathname))) ||
    (request.method === "PATCH" && /^\/api\/trainers\/trainees\/50[1-3]\/matching-info$/.test(pathname));
  if (!backend || !allowed) {
    return Response.json({ message: "공개 예제에서 제공하지 않는 API입니다." }, { status: 404 });
  }
  const headers = new Headers({ Accept: "application/json", "Content-Type": "application/json" });
  for (const name of ["cookie", "authorization"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  try {
    const response = await fetch(new URL(pathname + request.nextUrl.search, backend), {
      method: request.method, headers,
      body: ["POST", "PUT", "PATCH", "DELETE"].includes(request.method) ? await request.text() : undefined,
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000),
    });
    return new Response(response.status === 204 ? null : await response.text(), { status: response.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ message: "모의 API에 연결하지 못했습니다." }, { status: 503 });
  }
}

export const GET = forward;
export const POST = forward;

export const PATCH = forward;

export const PUT = forward;
export const DELETE = forward;
