import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  if (request.headers.get("X-Demo-Fail") === "true") {
    return NextResponse.json({ message: "데모용 저장 실패" }, { status: 503 });
  }
  const body = await request.json();
  if (!Array.isArray(body.exercises)) {
    return NextResponse.json({ message: "운동 목록이 필요합니다." }, { status: 400 });
  }
  // 응답 시연 전용
  return NextResponse.json({
    id: 101,
    exerciseCount: body.exercises.length,
    setCount: body.exercises.reduce((count: number, ex: { sets: unknown[] }) => count + ex.sets.length, 0),
  });
}
