// 시각화용 가상 완료 기록
export function createVisualizationSessions(exercises, now = Date.now()) {
  return Array.from({ length: 12 }, (_, index) => {
    const startedAt = new Date(now - index * 3 * 86400000 - 1800000).toISOString();
    const endedAt = new Date(Date.parse(startedAt) + 1500000).toISOString();
    const recorded = exercises.slice(0, 2).map((exercise, exerciseIndex) => {
      const weight = Math.max(10, 65 - index * 2 - exerciseIndex * 15);
      const sets = [1, 2, 3].map((setOrder) => ({ id: exercise.id * 100 + setOrder, sessionExerciseId: exerciseIndex + 1, setOrder, targetReps: 10, targetWeight: weight, targetRestSeconds: 60, reps: 10, weight, rpe: 8, restSeconds: 60, status: "COMPLETED", completedAt: endedAt }));
      return { sessionExerciseId: exerciseIndex + 1, exerciseId: exercise.id, exerciseName: exercise.name, orderIndex: exerciseIndex, targetSets: 3, targetReps: 10, targetWeight: weight, targetRestSeconds: 60, bodyPart: exercise.bodyPart, exerciseImagePath: "", equipment: exercise.equipment, targetMuscles: exercise.targetMuscles, completedVolume: sets.reduce((sum, set) => sum + set.reps * set.weight, 0), sets };
    });
    return { id: 900 + index, planId: 101, programId: 10, programName: "가상 프로그램", userId: 1, status: "COMPLETED", sessionDate: startedAt.slice(0, 10), startedAt, endedAt, totalDurationSeconds: 1500, totalVolume: recorded.reduce((sum, exercise) => sum + exercise.completedVolume, 0), memo: "시각화 확인용 가상 기록", exercises: recorded };
  });
}

// 운동별 기록 조회
export function getVisualizationHistory(sessions, exerciseId, { sortOrder = "desc", page = 0, size = 100 } = {}) {
  const records = sessions.flatMap((session) => session.exercises.filter((exercise) => exercise.exerciseId === exerciseId).map((exercise) => ({
    sessionId: session.id, sessionDate: session.startedAt, planTitle: "전신 스트렝스", programName: session.programName,
    calculated1Rm: Math.round(Math.max(0, ...exercise.sets.filter((set) => set.status === "COMPLETED").map((set) => set.weight * (1 + set.reps / 30)))),
    totalVolume: exercise.completedVolume,
    sets: exercise.sets.map((set) => ({ setOrder: set.setOrder, targetReps: set.targetReps, targetWeight: set.targetWeight, actualReps: set.reps, actualWeight: set.weight, rpe: set.rpe, status: set.status })),
  }))).sort((a, b) => (Date.parse(a.sessionDate) - Date.parse(b.sessionDate)) * (sortOrder === "asc" ? 1 : -1));
  const content = records.slice(page * size, (page + 1) * size);
  return { content, number: page, size, totalElements: records.length, totalPages: Math.ceil(records.length / size), numberOfElements: content.length, first: page === 0, last: (page + 1) * size >= records.length, empty: !content.length, pageable: { pageNumber: page, pageSize: size, offset: page * size, paged: true, unpaged: false, sort: { sorted: true, unsorted: false, empty: false } }, sort: { sorted: true, unsorted: false, empty: false } };
}
