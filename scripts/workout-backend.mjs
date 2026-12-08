import { createVisualizationSessions, getVisualizationHistory } from "./visualization-fixtures.mjs";

const timestamp = "2026-01-01T00:00:00Z";
const seedExercises = () => [
  { id: 1, name: "스쿼트", nameEn: "Squat", bodyPart: "legs", equipment: "barbell", description: "가상 스쿼트", targetMuscles: { quadriceps: 70, gluteal: 30 }, targetSets: 2, targetReps: 10, targetWeight: 40, targetRestSeconds: 60 },
  { id: 2, name: "벤치 프레스", nameEn: "Bench Press", bodyPart: "chest", equipment: "barbell", description: "가상 벤치 프레스", targetMuscles: { chest: 70, triceps: 30 }, targetSets: 2, targetReps: 10, targetWeight: 30, targetRestSeconds: 60 },
  { id: 3, name: "랫 풀다운", nameEn: "Lat Pulldown", bodyPart: "back", equipment: "selectorized", description: "가상 랫 풀다운", targetMuscles: { "upper-back": 70, biceps: 30 }, targetSets: 3, targetReps: 12, targetWeight: 25, targetRestSeconds: 60 },
].map((exercise) => ({ ...exercise, category: "STRENGTH", createdAt: timestamp, isCustom: false, imagePath: "" }));
const makePlanExercise = (exercise, index, sets) => ({
  exerciseId: exercise.id, exerciseName: exercise.name, exerciseImagePath: "", bodyPart: exercise.bodyPart, equipment: exercise.equipment, targetMuscles: exercise.targetMuscles,
  orderIndex: index, targetSets: sets?.length ?? exercise.targetSets, targetReps: exercise.targetReps, targetWeight: exercise.targetWeight, targetRestSeconds: exercise.targetRestSeconds,
  sets: sets ?? Array.from({ length: exercise.targetSets }, (_, i) => ({ id: exercise.id * 100 + i, setOrder: i + 1, reps: exercise.targetReps, weight: exercise.targetWeight, restSeconds: exercise.targetRestSeconds })),
});
const createState = () => {
  const exercises = seedExercises();
  return { failSessionSync: false, exercises, sessions: [], archivedSessions: createVisualizationSessions(exercises), plan: { id: 101, userId: 1, programId: 10, programName: "가상 프로그램", programType: "PERSONAL", day: 1, weekNumber: 1, weekDay: 1, title: "전신 스트렝스", description: "가상 데이터로 원본 운동 기록 화면을 확인합니다.", createdAt: timestamp, exerciseCount: 2, totalVolume: 1400, exercises: exercises.slice(0, 2).map((ex, i) => makePlanExercise(ex, i)) } };
};
async function readBody(request) {
  let raw = "";
  for await (const chunk of request) { raw += chunk; if (raw.length > 100000) throw Error("입력 크기 초과"); }
  return raw ? JSON.parse(raw) : {};
}

// 원본 API 계약에 맞춘 가상 운동 서버
export function createWorkoutBackend() {
  const states = new Map();
  return async (request, url, send) => {
    if (!/^\/api\/(?:plans(?:\/|$)|exercises(?:\/|$)|sessions(?:\/|$)|showcase\/(?:controls|reset)$)/.test(url.pathname)) return false;
    const key = request.headers.cookie?.match(/(?:^|;\s*)refreshToken=demo-refresh-(\w+)/)?.[1] ?? "guest";
    if (!states.has(key)) states.set(key, createState());
    const state = states.get(key);
    const method = request.method;
    try {
      if (url.pathname === "/api/showcase/controls") {
        if (method === "PUT") {
          const body = await readBody(request);
          if (typeof body.failSessionSync !== "boolean") return send(400, { message: "실패 설정 확인" });
          state.failSessionSync = body.failSessionSync;
        } else if (method !== "GET") return send(405, {});
        return send(200, { failSessionSync: state.failSessionSync });
      }
      if (url.pathname === "/api/showcase/reset" && method === "POST") { states.set(key, createState()); return send(200, { reset: true }); }
      if (url.pathname === "/api/plans/101") {
        if (method === "GET") return send(200, state.plan);
        if (method === "PUT") {
          const body = await readBody(request);
          if (!Array.isArray(body.exercises)) return send(400, { message: "운동 배열 필요" });
          const exercises = body.exercises.map((item, index) => {
            const exercise = state.exercises.find((ex) => ex.id === item.exerciseId);
            if (!exercise || !Array.isArray(item.sets)) throw Error("운동·세트 확인");
            return { ...makePlanExercise(exercise, index, item.sets.map((set, i) => ({ id: exercise.id * 100 + i, setOrder: i + 1, reps: set.targetReps ?? 0, weight: set.targetWeight ?? 0, restSeconds: set.targetRestSeconds ?? 0 }))), targetReps: item.targetReps, targetWeight: item.targetWeight, targetRestSeconds: item.targetRestSeconds };
          });
          state.plan = { ...state.plan, title: body.title ?? state.plan.title, description: body.description ?? state.plan.description, exercises, exerciseCount: exercises.length };
          return send(200, state.plan);
        }
      }
      if (url.pathname === "/api/exercises") {
        if (method === "GET") return send(200, state.exercises);
        if (method === "POST") {
          const body = await readBody(request);
          if (typeof body.name !== "string" || !body.name.trim()) return send(400, { message: "운동 이름 필요" });
          const exercise = { ...seedExercises()[0], ...body, targetSets: body.defaultSets ?? 3, targetReps: body.defaultReps ?? 12, targetWeight: body.defaultWeight ?? 0, targetRestSeconds: body.defaultRestSeconds ?? 60, id: state.exercises.length + 1, isCustom: true };
          state.exercises.push(exercise); return send(200, exercise);
        }
      }
      const exerciseMatch = url.pathname.match(/^\/api\/exercises\/(\d+)(?:\/(history|preferences))?$/);
      if (exerciseMatch) {
        const exercise = state.exercises.find((ex) => ex.id === Number(exerciseMatch[1]));
        if (!exercise) return send(404, { message: "가상 운동 없음" });
        if (exerciseMatch[2] === "history" && method === "GET") return send(200, getVisualizationHistory([...state.sessions, ...state.archivedSessions], exercise.id, {
          sortOrder: url.searchParams.get("sortOrder") ?? "desc", page: Math.max(0, Number(url.searchParams.get("page")) || 0), size: Math.max(1, Math.min(100, Number(url.searchParams.get("size")) || 100)),
        }));
        if (method === "GET") return send(200, exercise);
        if (["PUT", "PATCH"].includes(method)) { Object.assign(exercise, await readBody(request)); return send(200, exercise); }
        if (method === "DELETE") { state.exercises = state.exercises.filter((ex) => ex.id !== exercise.id); return send(200, {}); }
      }
      if (url.pathname === "/api/sessions/sync" && method === "POST") {
        const body = await readBody(request);
        if (!Array.isArray(body.exercises) || Number(body.planId) !== 101) return send(400, { message: "가상 세션 입력 확인" });
        if (state.failSessionSync) return send(503, { message: "의도한 가상 동기화 실패" });
        const session = { ...body, id: 1000 + state.sessions.length, userId: 1, programId: 10, programName: "가상 프로그램", status: "COMPLETED", sessionDate: body.startedAt.slice(0, 10), totalDurationSeconds: Math.max(0, Math.round((Date.parse(body.endedAt) - Date.parse(body.startedAt)) / 1000)), totalVolume: 0,
          exercises: body.exercises.map((ex, i) => ({ ...ex, ...makePlanExercise(state.exercises.find((item) => item.id === ex.exerciseId), i), sessionExerciseId: i + 1, completedVolume: ex.sets.filter((set) => set.status === "COMPLETED").reduce((total, set) => total + (Number(set.reps) || 0) * (Number(set.weight) || 0), 0), sets: ex.sets.map((set, index) => ({ ...set, id: index + 1, sessionExerciseId: i + 1 })) })) };
        session.totalVolume = session.exercises.reduce((total, ex) => total + ex.completedVolume, 0);
        state.sessions.push(session); return send(200, session);
      }
      const sessionMatch = url.pathname.match(/^\/api\/sessions\/(\d+)$/);
      if (sessionMatch && method === "DELETE") {
        const id = Number(sessionMatch[1]);
        if (![...state.sessions, ...state.archivedSessions].some((session) => session.id === id)) return send(404, {});
        state.sessions = state.sessions.filter((session) => session.id !== id);
        state.archivedSessions = state.archivedSessions.filter((session) => session.id !== id);
        return send(204, null);
      }
      if (sessionMatch && method === "GET") {
        const session = [...state.sessions, ...state.archivedSessions].find((s) => s.id === Number(sessionMatch[1]));
        return send(session ? 200 : 404, session ?? {});
      }
      if (url.pathname === "/api/sessions" && method === "GET") return send(200, { content: state.sessions, last: true, number: 0 });
      return send(404, { message: "제공하지 않는 가상 운동 API" });
    } catch { return send(400, { message: "가상 운동 요청 형식 확인" }); }
  };
}
