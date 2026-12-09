import { NextRequest, NextResponse } from "next/server";

export function GET(request: NextRequest) {
  const selected = request.nextUrl.searchParams.get("user") ?? "alice";
  const user = ["alice", "bob", "incomplete", "expired", "outage"].includes(selected) ? selected : "alice";
  const bodyMetrics = (user === "alice" || user === "bob") && request.nextUrl.searchParams.get("example") === "body-metrics";
  const communityLocation = selected === "bob" && request.nextUrl.searchParams.get("matchingId") === "1001" ? "/community?matchingId=1001" : "/community";
  const location = bodyMetrics ? "/body-metrics/history" : communityLocation;
  const response = new NextResponse(null, { status: 303, headers: { Location: location } });
  response.cookies.set("refreshToken", `demo-refresh-${user}`, { httpOnly: true, sameSite: "lax", path: "/" });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
