import { setTimeout as delay } from "node:timers/promises";

const path = "/api/users/me/body-metrics";
const failureId = 2;

const recentMeasurements = [
  { daysAgo: 0, weight: 70.9, muscle: 34.9, fat: 16.8 },
  { daysAgo: 3, weight: 71.6, muscle: 34.6, fat: 17.5 },
  { daysAgo: 6, weight: 72.8, muscle: 34.4, fat: 18.2 },
  { daysAgo: 12, weight: 72.4, muscle: 34.5, fat: 18.0 },
  { daysAgo: 19, weight: 74.1, muscle: 34.0, fat: 19.7 },
  { daysAgo: 26, weight: 75.3, muscle: 33.8, fat: 20.5 },
  { daysAgo: 33, weight: 74.9, muscle: 33.6, fat: 20.9 },
  { daysAgo: 40, weight: 76.8, muscle: 33.4, fat: 22.1 },
  { daysAgo: 47, weight: 78.2, muscle: 33.2, fat: 23.0 },
  { daysAgo: 54, weight: 77.6, muscle: 32.9, fat: 23.6 },
  { daysAgo: 61, weight: 79.5, muscle: 32.7, fat: 24.2 },
  { daysAgo: 68, weight: 81.2, muscle: 32.4, fat: 25.5 },
];

function createRecords(user) {
  const today = new Date();
  const weightOffset = user === "bob" ? 9 : 0;
  const recent = recentMeasurements.map(({ daysAgo, weight, muscle, fat }, index) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - daysAgo);
    return {
      id: index + 4,
      measuredDate: date.toISOString().slice(0, 10),
      height: 175,
      weight: Number((weight + weightOffset).toFixed(1)),
      skeletalMuscleMass: muscle,
      bodyFatPercentage: fat,
      activityLevel: "MODERATELY_ACTIVE",
    };
  });

  const history = [
    { id: 1, measuredDate: "2026-01-15", weight: 80.5, skeletalMuscleMass: 32.2, bodyFatPercentage: 25.1 },
    { id: 2, measuredDate: "2026-01-08", weight: 82.7, skeletalMuscleMass: 31.9, bodyFatPercentage: 27.4 },
    { id: 3, measuredDate: "2026-01-01", weight: 83.4, skeletalMuscleMass: 31.7, bodyFatPercentage: 28.2 },
  ].map((record) => ({
    ...record,
    height: 175,
    weight: Number((record.weight + weightOffset).toFixed(1)),
    activityLevel: "MODERATELY_ACTIVE",
  }));

  return [...recent, ...history].sort((a, b) => b.measuredDate.localeCompare(a.measuredDate));
}

export function createBodyMetricsBackend() {
  const byUser = new Map();

  return async (request, url, send, user) => {
    if (url.pathname !== path && !url.pathname.startsWith(path + "/")) return false;

    if (!byUser.has(user)) {
      byUser.set(user, createRecords(user));
    }

    const records = byUser.get(user);
    if (request.method === "GET" && url.pathname === path) return send(200, records);
    if (request.method === "GET" && url.pathname === path + "/latest") {
      return send(200, records[0] ?? null);
    }
    const id = Number(url.pathname.slice(path.length + 1));
    if (request.method !== "DELETE" || !records.some((record) => record.id === id)) {
      return send(404, { message: "가상 신체 기록을 찾지 못했습니다." });
    }

    await delay(1000);
    if (id === failureId) return send(503, { message: "가상 삭제 실패" });
    byUser.set(user, byUser.get(user).filter((record) => record.id !== id));
    return send(204);
  };
}
