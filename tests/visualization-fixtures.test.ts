import { describe, expect, it } from "vitest";
import { createVisualizationSessions, getVisualizationHistory } from "../scripts/visualization-fixtures.mjs";
const exercises = [{ id: 1, name: "스쿼트", bodyPart: "legs", equipment: "barbell", targetMuscles: { quadriceps: 70, gluteal: 30 } }, { id: 2, name: "벤치 프레스", bodyPart: "chest", equipment: "barbell", targetMuscles: { chest: 70, triceps: 30 } }];
const sessions = createVisualizationSessions(exercises, Date.parse("2026-12-08T03:00:00Z"));
describe("원본 시각화 API용 가상 기록", () => {
  it("완료 화면의 운동별·전체 볼륨과 근육 비율을 제공", () => {
    const latest = sessions[0];
    expect(latest.id).toBe(900);
    expect(latest.exercises[0].completedVolume).toBe(1950);
    expect(latest.totalVolume).toBe(3450);
    expect(latest.exercises[0].targetMuscles.quadriceps).toBe(70);
    expect(latest.exercises[0].sets.every((set: { status: string }) => set.status === "COMPLETED")).toBe(true);
  });
  it("운동별 날짜 정렬·페이지·1RM을 원본 기록 응답에 맞춤", () => {
    const first = getVisualizationHistory(sessions,1,{page:0,size:5,sortOrder:"desc"});
    const last = getVisualizationHistory(sessions,1,{page:2,size:5,sortOrder:"desc"});
    const asc = getVisualizationHistory(sessions,1,{page:0,size:5,sortOrder:"asc"});
    expect(first.content).toHaveLength(5); expect(last.content).toHaveLength(2);
    expect(first.totalElements).toBe(12); expect(last.last).toBe(true);
    expect(first.content[0].calculated1Rm).toBe(87);
    expect(Date.parse(first.content[0].sessionDate)).toBeGreaterThan(Date.parse(asc.content[0].sessionDate));
    expect(getVisualizationHistory(sessions,3).content).toEqual([]);
  });
});
