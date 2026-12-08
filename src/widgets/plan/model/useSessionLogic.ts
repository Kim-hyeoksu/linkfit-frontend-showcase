import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useAtom, useSetAtom } from "jotai";
import { syncSession } from "@/features/session-control";
import { updatePlan, type PlanDetailDto } from "@/entities/plan";
import { PLAN_QUERY_KEYS } from "@/entities/plan/api/queries";
import type { ClientExercise, ClientSet, Exercise } from "@/entities/exercise";
import { normalizeExercises } from "./normalize";
import {
  type ActiveSessionDto,
  sessionStateAtom,
  sessionReturnUrlAtom,
  loadLocalSession,
  saveLocalSession,
  clearLocalSession,
  updateLocalSet,
  addLocalSet,
  deleteLocalSet,
  addLocalExercise,
  deleteLocalExercise,
  updateLocalExercise,
  addToSyncQueue,
  type LocalSessionData,
  type LocalSessionExercise,
  type LocalSessionSet,
} from "@/entities/session";
import { useToast } from "@/shared/ui/toast/ToastProvider";
import { useQueryClient } from "@tanstack/react-query";
import { liveActivityBridge } from "@/shared/utils/webview-bridge";
import { useInvalidateExercise } from "@/entities/exercise/api/queries";
import { SESSION_QUERY_KEYS } from "@/entities/session/api/queries";
import { v4 as uuidv4 } from "uuid";

export const useSessionLogic = (
  initialPlanDetail: PlanDetailDto | ActiveSessionDto,
  initialExercises: ClientExercise[],
) => {
  const [sessionState, setSessionState] = useAtom(sessionStateAtom);
  const setReturnUrl = useSetAtom(sessionReturnUrlAtom);
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const routePlanId = params?.planId ? String(params.planId) : null;

  // 1. 로컬 상태 관리 (휴식 상태는 전역 sessionState로부터 추출)
  const [exercises, setExercises] =
    useState<ClientExercise[]>(initialExercises);
  const [currentExerciseId, setCurrentExerciseId] = useState<number>(
    initialExercises[0]?.sessionExerciseId ?? -1,
  );
  const [currentExerciseSetId, setCurrentExerciseSetId] = useState<number>(
    initialExercises[0]?.sets?.[0]?.id ?? -1,
  );

  const [totalExerciseMs, setTotalExerciseMs] = useState(0);

  const isResting = sessionState.isResting;
  const restEndTime = sessionState.restEndTime;

  // 📝 현재 시각과 종료 시각의 차이로 남은 시간 계산
  const remainingRestSeconds = useMemo(() => {
    if (!isResting || !restEndTime) return 0;
    return Math.max(Math.ceil((restEndTime - Date.now()) / 1000), 0);
  }, [isResting, restEndTime, totalExerciseMs]); // totalExerciseMs가 매초 변하므로 같이 갱신됨

  const setIsResting = useCallback(
    (val: boolean) => {
      setSessionState((prev) => ({
        ...prev,
        isResting: val,
        restEndTime: val ? prev.restEndTime : null,
      }));
    },
    [setSessionState],
  );

  const setRemainingRestSeconds = useCallback(
    (val: number | ((prev: number) => number)) => {
      setSessionState((prev) => {
        const currentRemaining = prev.restEndTime
          ? Math.ceil((prev.restEndTime - Date.now()) / 1000)
          : 0;
        const nextSec = typeof val === "function" ? val(currentRemaining) : val;
        return {
          ...prev,
          restEndTime: Date.now() + nextSec * 1000,
        };
      });
    },
    [setSessionState],
  );

  const [startTrigger, setStartTrigger] = useState(0);
  const [sessionTrigger, setSessionTrigger] = useState(0); // 세션 시작/종료 트리거
  const [pendingExerciseId, setPendingExerciseId] = useState<number>(-1);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const hasStartedLiveActivity = useRef(false);

  // 현재 이 페이지가 세션 진행 중인 페이지인지 확인
  const isCurrentPlanSession = useMemo(() => {
    if (routePlanId && globalThis.window !== undefined) {
      const localSession = loadLocalSession();
      if (localSession?.status === "IN_PROGRESS") {
        return String(localSession.planId) === String(routePlanId);
      }
    }

    return false;
  }, [routePlanId, sessionTrigger]);

  // 로컬 세션 복원 (앱 재시작 시)
  useEffect(() => {
    const localSession = loadLocalSession();
    if (
      localSession?.status === "IN_PROGRESS" &&
      String(localSession.planId) === routePlanId
    ) {
      // 로컬 세션의 exercises를 ClientExercise 형태로 변환
      const restoredExercises: ClientExercise[] = localSession.exercises
        .filter((ex) => !ex.isDeleted)
        .map((ex) => ({
          sessionExerciseId:
            ex.sessionExerciseId || -(Date.now() + Math.random()),
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          bodyPart: ex.bodyPart,
          exerciseImagePath: ex.exerciseImagePath,
          orderIndex: ex.orderIndex,
          targetSets: ex.targetSets,
          targetReps: ex.targetReps,
          targetWeight: ex.targetWeight,
          targetRestSeconds: ex.targetRestSeconds,
          restSeconds: ex.targetRestSeconds,
          equipment: ex.equipment,
          isSessionOnly: ex.isSessionOnly,
          sets: ex.sets
            .filter((set) => !set.isDeleted)
            .map((set) => ({
              id: set.id || -(Date.now() + Math.random()),
              sessionExerciseId:
                ex.sessionExerciseId || -(Date.now() + Math.random()),
              setOrder: set.setOrder,
              targetReps: set.targetReps,
              targetWeight: set.targetWeight,
              targetRestSeconds: set.targetRestSeconds,
              reps: set.reps,
              weight: set.weight,
              rpe: set.rpe,
              restSeconds: set.restSeconds,
              status: set.status as string,
              completedAt: set.completedAt,
            })),
        }));

      if (restoredExercises.length > 0) {
        setExercises(restoredExercises);

        // 현재 포커스된 운동/세트 복원
        const currentEx =
          restoredExercises.find((ex) =>
            ex.sets.some((s) => s.status !== "COMPLETED"),
          ) || restoredExercises[0];

        setCurrentExerciseId(currentEx.sessionExerciseId);

        const currentSet =
          currentEx.sets.find((s) => s.status !== "COMPLETED") ||
          currentEx.sets[0];
        setCurrentExerciseSetId(currentSet?.id ?? -1);
      }
    }
  }, [routePlanId]); // routePlanId가 변경될 때만 실행

  // 서버 데이터 기초 초기화 (로컬 세션이 없을 때만)
  useEffect(() => {
    // 로컬 세션이 있으면 서버 데이터 초기화를 건너뛰기
    const localSession = loadLocalSession();
    if (
      localSession?.status === "IN_PROGRESS" &&
      String(localSession.planId) === routePlanId
    ) {
      return; // 로컬 세션이 있으면 여기서 중단
    }

    const startedAt = (initialPlanDetail as Record<string, any>)?.startedAt;
    if (startedAt && typeof startedAt === "string") {
      setReturnUrl(window.location.pathname);

      // 타이머 초기화 (매초 갱신은 SessionInitializer가 아닌 여기서 로컬로 처리)
      const startedMs = new Date(startedAt).getTime();
      setTotalExerciseMs(Math.max(Date.now() - startedMs, 0));
    }
  }, [initialPlanDetail, setReturnUrl, routePlanId]);

  // ⏱️ 로컬 타이머 루프 (UI 전용)
  useEffect(() => {
    if (!isCurrentPlanSession) return;

    const localSession = loadLocalSession();
    const startedAt = localSession?.startedAt;
    if (!startedAt) return;

    const startedMs = new Date(startedAt).getTime();

    // 즉시 한 번 업데이트
    setTotalExerciseMs(Date.now() - startedMs);

    // 매초 업데이트
    timerRef.current = setInterval(() => {
      setTotalExerciseMs(Date.now() - startedMs);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isCurrentPlanSession]);

  // ⏰ 타이머가 0이 되면 자동으로 휴식 종료 + 라이브 액티비티 업데이트
  const prevRestSecondsRef = useRef(remainingRestSeconds);
  useEffect(() => {
    const prev = prevRestSecondsRef.current;
    prevRestSecondsRef.current = remainingRestSeconds;

    // 타이머가 0이 되는 순간 (이전에는 0보다 크고, 현재는 0)
    if (prev > 0 && remainingRestSeconds === 0 && isResting) {
      console.log("[Timer] ⏰ 타이머가 0이 되어 휴식 종료");

      setIsResting(false);

      // 📡 라이브 액티비티 업데이트: 휴식 종료, 세트 완료 버튼으로 변경
      if (isCurrentPlanSession) {
        const currentEx = exercises.find(
          (ex) => ex.sessionExerciseId === currentExerciseId,
        );
        if (currentEx) {
          const currentSetIndex = currentEx.sets.findIndex(
            (s) => s.id === currentExerciseSetId,
          );
          const nextSet = currentEx.sets[currentSetIndex] || currentEx.sets[0];

          const planTotalSets = exercises.reduce(
            (acc, ex) => acc + (ex.sets?.length || 0),
            0,
          );
          const planCompletedSets = exercises.reduce(
            (acc, ex) =>
              acc +
              (ex.sets?.filter((s) => s.status?.toUpperCase() === "COMPLETED")
                .length || 0),
            0,
          );

          liveActivityBridge.update({
            exerciseName: currentEx.exerciseName,
            totalSets: currentEx.sets.length,
            currentSet: currentSetIndex + 1,
            currentReps: nextSet.reps || nextSet.targetReps || 0,
            currentWeight: Number(nextSet.weight || nextSet.targetWeight || 0),
            restEndTime: 0,
            isResting: false,
            totalTime: Math.floor(totalExerciseMs / 1000),
            planTotalSets,
            planCompletedSets,
          });
        }
      }
    }
  }, [
    remainingRestSeconds,
    isResting,
    isCurrentPlanSession,
    exercises,
    currentExerciseId,
    currentExerciseSetId,
    totalExerciseMs,
    setIsResting,
  ]);

  // ⏱️ (제거됨) 웹의 interval 대신 RN 네이티브가 타이머를 관리합니다.
  // 세트 완료 시 한 번만 데이터를 전송하면, RN이 1초마다 자동으로 Live Activity를 업데이트합니다.

  // 🎯 다음 세트/운동 포커스 자동 관리
  useEffect(() => {
    if (!isCurrentPlanSession || exercises.length === 0) return;

    const currentEx = exercises.find(
      (ex) => ex.sessionExerciseId === currentExerciseId,
    );
    if (currentEx) {
      const nextIncomplete = currentEx.sets.find(
        (s) => s.status !== "COMPLETED",
      );
      if (nextIncomplete) {
        if (nextIncomplete.id !== currentExerciseSetId)
          setCurrentExerciseSetId(nextIncomplete.id);
        return;
      }
    }

    const currentIndex = exercises.findIndex(
      (ex) => ex.sessionExerciseId === currentExerciseId,
    );
    const searchList = [
      ...exercises.slice(currentIndex + 1),
      ...exercises.slice(0, Math.max(0, currentIndex)),
    ];
    const nextEx = searchList.find((ex) =>
      ex.sets.some((s) => s.status !== "COMPLETED"),
    );

    if (nextEx) {
      const nextSetId = nextEx.sets.find((s) => s.status !== "COMPLETED")?.id;
      if (nextEx.sessionExerciseId !== currentExerciseId)
        setCurrentExerciseId(nextEx.sessionExerciseId);
      if (nextSetId !== undefined && nextSetId !== currentExerciseSetId)
        setCurrentExerciseSetId(nextSetId);
    }
  }, [
    exercises,
    currentExerciseId,
    currentExerciseSetId,
    isCurrentPlanSession,
  ]);

  // 📡 현재 운동이 변경될 때 라이브 액티비티 업데이트
  const exercisesRef = useRef(exercises);
  exercisesRef.current = exercises;

  const prevExerciseIdRef = useRef(currentExerciseId);
  useEffect(() => {
    // 운동이 실제로 변경되지 않았으면 업데이트하지 않음 (세트 완료로 인한 재렌더링 무시)
    if (prevExerciseIdRef.current === currentExerciseId) return;
    prevExerciseIdRef.current = currentExerciseId;

    // 세션이 시작되지 않았거나, 운동이 없거나, 초기 상태(-1)면 업데이트하지 않음
    if (
      !isCurrentPlanSession ||
      exercisesRef.current.length === 0 ||
      currentExerciseId === -1 ||
      !hasStartedLiveActivity.current
    )
      return;

    const currentEx = exercisesRef.current.find(
      (ex) => ex.sessionExerciseId === currentExerciseId,
    );
    if (!currentEx) return;

    const currentSet =
      currentEx.sets.find((s) => s.id === currentExerciseSetId) ||
      currentEx.sets[0];
    if (!currentSet) return;

    const currentSetIndex = currentEx.sets.findIndex(
      (s) => s.id === currentSet.id,
    );

    const planTotalSets = exercisesRef.current.reduce(
      (acc, ex) => acc + (ex.sets?.length || 0),
      0,
    );
    const planCompletedSets = exercisesRef.current.reduce(
      (acc, ex) =>
        acc +
        (ex.sets?.filter((s) => s.status?.toUpperCase() === "COMPLETED")
          .length || 0),
      0,
    );

    console.log("[LiveActivity] 📌 운동 변경:", currentEx.exerciseName);

    liveActivityBridge.update({
      exerciseName: currentEx.exerciseName,
      totalSets: currentEx.sets.length,
      currentSet: currentSetIndex + 1,
      currentReps: currentSet.reps || currentSet.targetReps || 0,
      currentWeight: Number(currentSet.weight || currentSet.targetWeight || 0),
      restEndTime: isResting && restEndTime ? restEndTime : 0,
      isResting,
      totalTime: Math.floor(totalExerciseMs / 1000),
      planTotalSets,
      planCompletedSets,
    });
  }, [currentExerciseId, isCurrentPlanSession]);

  // 🍎 앱 재시작/진입 시 라이브 액티비티 자동 시작 (진행 중인 세션이 있을 경우)
  useEffect(() => {
    if (
      isCurrentPlanSession &&
      !hasStartedLiveActivity.current &&
      exercises.length > 0
    ) {
      console.log("[LiveActivity] Restore - Starting Live Activity");
      hasStartedLiveActivity.current = true;

      const currentEx =
        exercises.find((ex) => ex.sessionExerciseId === currentExerciseId) ||
        exercises[0];
      const currentSet =
        currentEx.sets.find((s) => s.id === currentExerciseSetId) ||
        currentEx.sets[0];

      const planTotalSets = exercises.reduce(
        (acc, ex) => acc + ex.sets.length,
        0,
      );
      const planCompletedSets = exercises.reduce(
        (acc, ex) =>
          acc + ex.sets.filter((s) => s.status === "COMPLETED").length,
        0,
      );

      liveActivityBridge.start({
        exerciseName: currentEx.exerciseName,
        totalSets: currentEx.sets.length,
        currentSet: currentEx.sets.indexOf(currentSet) + 1,
        currentReps: currentSet.reps || currentSet.targetReps || 0,
        currentWeight: Number(
          currentSet.weight || currentSet.targetWeight || 0,
        ),
        totalTime: Math.floor(totalExerciseMs / 1000),
        planTotalSets,
        planCompletedSets,
      });
    }
  }, [isCurrentPlanSession, exercises.length]); // 최소한의 의존성만 유지

  // 운동 시작 (로컬 전용)
  const handleStartWorkout = async () => {
    // localStorage에 진행 중인 세션이 있는지 확인
    const existingSession = loadLocalSession();

    if (existingSession?.status === "IN_PROGRESS") {
      showToast("다른 운동이 진행 중입니다. 먼저 종료해주세요.", "error");
      return;
    }

    try {
      const now = new Date().toISOString();
      const actualPlanId = routePlanId ?? (initialPlanDetail as any).id;

      // 로컬 세션 데이터 생성
      const localExercises: LocalSessionExercise[] = initialExercises.map(
        (ex, idx) => ({
          tempId: uuidv4(),
          sessionExerciseId: ex.sessionExerciseId,
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          bodyPart: ex.bodyPart || "",
          exerciseImagePath: ex.exerciseImagePath,
          orderIndex: idx,
          targetSets: ex.targetSets || 3,
          targetReps: ex.targetReps || 10,
          targetWeight: ex.targetWeight || 0,
          targetRestSeconds: ex.restSeconds || 60,
          equipment: ex.equipment || "",
          sets: ex.sets.map((set, setIdx) => ({
            tempId: uuidv4(),
            id: set.id,
            setOrder: setIdx + 1,
            targetReps: set.targetReps || 10,
            targetWeight: set.targetWeight || 0,
            targetRestSeconds: set.targetRestSeconds || 60,
            reps: set.reps || set.targetReps || 10,
            weight: set.weight || set.targetWeight || 0,
            rpe: set.rpe || 0,
            restSeconds: set.restSeconds || set.targetRestSeconds || 60,
            status: (set.status || "NOT_STARTED") as
              | "NOT_STARTED"
              | "IN_PROGRESS"
              | "COMPLETED",
            completedAt: set.completedAt || undefined,
            isDeleted: false,
          })),
          isDeleted: false,
        }),
      );

      const localSession: LocalSessionData = {
        sessionId: null, // 아직 서버에 생성되지 않음
        planId: actualPlanId,
        planTitle: (initialPlanDetail as PlanDetailDto)?.title,
        startedAt: now,
        status: "IN_PROGRESS",
        exercises: localExercises,
        memo: "",
        isSynced: false,
      };

      // 로컬 저장소에 저장
      saveLocalSession(localSession);

      setReturnUrl(window.location.pathname);

      setExercises(initialExercises);
      setSessionTrigger((prev) => prev + 1); // UI 업데이트 트리거 (타이머는 시작하지 않음)
      setIsResting(false); // 휴식 상태 초기화
      hasStartedLiveActivity.current = true; // 수동 시작 시 중복 방지
      showToast("운동을 시작합니다!", "success");

      if (initialExercises.length > 0) {
        setCurrentExerciseId(initialExercises[0].sessionExerciseId);
        setCurrentExerciseSetId(initialExercises[0].sets[0]?.id ?? -1);

        const planTotalSets = initialExercises.reduce(
          (acc, ex) => acc + ex.sets.length,
          0,
        );
        const planCompletedSets = initialExercises.reduce(
          (acc, ex) =>
            acc + ex.sets.filter((s) => s.status === "COMPLETED").length,
          0,
        );

        liveActivityBridge.start({
          exerciseName: initialExercises[0].exerciseName,
          totalSets: initialExercises[0].sets.length,
          currentSet: 1,
          currentReps: initialExercises[0].sets[0].targetReps || 0,
          currentWeight: Number(initialExercises[0].sets[0].targetWeight || 0),
          totalTime: 0,
          planTotalSets, // 🆕 추가
          planCompletedSets, // 🆕 추가
        });
      }
    } catch (e) {
      alert("운동 시작에 실패했습니다.");
    }
  };

  // 세트 완료 토글 (로컬 전용)
  const toggleSetCompletion = async (exerciseId: number, set: ClientSet) => {
    if (!isCurrentPlanSession) return;
    const isCurrentlyCompleted = set.status === "COMPLETED";
    const newStatus = isCurrentlyCompleted ? "IN_PROGRESS" : "COMPLETED";

    try {
      // 로컬 세션 데이터에서 해당 운동 찾기
      const localSession = loadLocalSession();
      if (!localSession) return;

      const localExercise = localSession.exercises.find(
        (ex) => ex.sessionExerciseId === exerciseId,
      );
      if (!localExercise) return;

      const localSet = localExercise.sets.find((s) => s.id === set.id);
      if (!localSet) return;

      // 로컬 저장소 업데이트
      updateLocalSet(localExercise.tempId, localSet.tempId, {
        status: newStatus,
        reps: set.reps || set.targetReps || 0,
        weight: set.weight || set.targetWeight || 0,
        completedAt: isCurrentlyCompleted
          ? undefined
          : new Date().toISOString(),
      });

      // UI 상태 업데이트
      setExercises((prev) =>
        prev.map((ex) => {
          if (ex.sessionExerciseId !== exerciseId) return ex;
          return {
            ...ex,
            sets: ex.sets.map((s) =>
              s.id === set.id
                ? {
                    ...s,
                    status: newStatus,
                    reps: set.reps || set.targetReps || 0,
                    weight: set.weight || set.targetWeight || 0,
                    completedAt: isCurrentlyCompleted
                      ? undefined
                      : new Date().toISOString(),
                  }
                : s,
            ),
          };
        }),
      );

      if (newStatus === "COMPLETED") {
        console.log("dd");
        setStartTrigger((prev) => prev + 1);
        setIsResting(true);
        const currentEx = exercises.find(
          (ex) => ex.sessionExerciseId === exerciseId,
        );
        const restSeconds = currentEx?.restSeconds || 60;
        setRemainingRestSeconds(restSeconds);

        // 📡 라이브 액티비티 업데이트: 세트 완료 시
        if (isCurrentPlanSession && currentEx) {
          // 방금 완료한 세트의 인덱스 찾기
          const completedSetIndex = currentEx.sets.findIndex(
            (s) => s.id === set.id,
          );

          // 다음 세트 인덱스 및 정보
          const nextSetIndex = completedSetIndex + 1;
          const nextSet =
            currentEx.sets[nextSetIndex] || currentEx.sets[completedSetIndex]; // 마지막 세트면 현재 세트 정보 유지

          const planTotalSets = exercises.reduce(
            (acc, ex) => acc + (ex.sets?.length || 0),
            0,
          );
          const planCompletedSets =
            exercises.reduce(
              (acc, ex) =>
                acc +
                (ex.sets?.filter((s) => s.status?.toUpperCase() === "COMPLETED")
                  .length || 0),
              0,
            ) + 1; // 방금 완료한 세트 포함

          const restEndTime = Date.now() + restSeconds * 1000;

          console.log("[LiveActivity] 🔵 세트 완료 상세:", {
            exerciseName: currentEx.exerciseName,
            completedSetId: set.id,
            completedSetIndex,
            nextSetIndex,
            totalSets: currentEx.sets.length,
            currentSetToShow: nextSetIndex + 1,
            nextSetInfo: {
              reps: nextSet.reps || nextSet.targetReps,
              weight: nextSet.weight || nextSet.targetWeight,
            },
            restEndTime: new Date(restEndTime).toISOString(),
            planProgress: `${planCompletedSets}/${planTotalSets}`,
          });

          liveActivityBridge.update({
            exerciseName: currentEx.exerciseName,
            totalSets: currentEx.sets.length,
            currentSet: nextSetIndex + 1, // 다음 세트 번호 (1-based)
            currentReps: nextSet.reps || nextSet.targetReps || 0,
            currentWeight: Number(nextSet.weight || nextSet.targetWeight || 0),
            restEndTime,
            isResting: true,
            totalTime: Math.floor(totalExerciseMs / 1000),
            planTotalSets,
            planCompletedSets,
          });
        }
      } else {
        setIsResting(false);
        setRemainingRestSeconds(0);
      }
    } catch (e) {
      showToast("세트 업데이트 실패", "error");
    }
  };

  const processedUrlActionRef = useRef<string | null>(null);

  // 📡 위젯에서 온 액션 처리 (이벤트 및 URL 파라미터 통합)
  useEffect(() => {
    const handleAction = (action: string | null) => {
      if (!action || !isCurrentPlanSession) return;

      if (action === "complete" && !isResting) {
        const currentEx = exercises.find(
          (ex) => ex.sessionExerciseId === currentExerciseId,
        );
        const currentSet = currentEx?.sets.find(
          (s) => s.id === currentExerciseSetId,
        );
        if (currentSet && currentSet.status !== "COMPLETED") {
          toggleSetCompletion(currentExerciseId, currentSet);
        }
      } else if (action === "skip" && isResting) {
        setIsResting(false);
        setRemainingRestSeconds(0);

        // 📡 라이브 액티비티 업데이트: 휴식 스킵 시
        if (isCurrentPlanSession) {
          const currentEx = exercises.find(
            (ex) => ex.sessionExerciseId === currentExerciseId,
          );
          if (currentEx) {
            const currentSetIndex = currentEx.sets.findIndex(
              (s) => s.id === currentExerciseSetId,
            );
            const nextSet =
              currentEx.sets[currentSetIndex] || currentEx.sets[0];

            const planTotalSets = exercises.reduce(
              (acc, ex) => acc + (ex.sets?.length || 0),
              0,
            );
            const planCompletedSets = exercises.reduce(
              (acc, ex) =>
                acc +
                (ex.sets?.filter((s) => s.status?.toUpperCase() === "COMPLETED")
                  .length || 0),
              0,
            );

            liveActivityBridge.update({
              exerciseName: currentEx.exerciseName,
              totalSets: currentEx.sets.length,
              currentSet: currentSetIndex + 1,
              currentReps: nextSet.reps || nextSet.targetReps || 0,
              currentWeight: Number(
                nextSet.weight || nextSet.targetWeight || 0,
              ),
              restEndTime: 0,
              isResting: false,
              totalTime: Math.floor(totalExerciseMs / 1000),
              planTotalSets,
              planCompletedSets,
            });
          }
        }
      }
    };

    // 1. 커스텀 이벤트 리스너 (페이지 내에서 이벤트 발생 시)
    const onWidgetAction = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      handleAction(customEvent.detail);
    };
    window.addEventListener("widget-action", onWidgetAction);

    // 2. URL 파라미터 처리 (외부 페이지에서 진입 시)
    const urlAction = searchParams.get("action");
    if (urlAction && processedUrlActionRef.current !== urlAction) {
      processedUrlActionRef.current = urlAction; // 중복 실행 방지
      handleAction(urlAction);

      // 처리 후 파라미터 제거
      const newUrl = window.location.pathname;
      router.replace(newUrl);
    }

    return () => {
      window.removeEventListener("widget-action", onWidgetAction);
    };
  }, [
    searchParams,
    isCurrentPlanSession,
    exercises,
    currentExerciseId,
    currentExerciseSetId,
    isResting,
    router,
  ]);

  // 세트 추가 (로컬 전용)
  const addSets = async (exerciseId: number) => {
    if (!isCurrentPlanSession) return;
    const exercise = exercises.find(
      (ex) => ex.sessionExerciseId === exerciseId,
    );
    if (!exercise) return;
    const lastSet = exercise.sets[exercise.sets.length - 1];

    try {
      const localSession = loadLocalSession();
      if (!localSession) return;

      const localExercise = localSession.exercises.find(
        (ex) => ex.sessionExerciseId === exerciseId,
      );
      if (!localExercise) return;

      const newSetId = -Date.now(); // 임시 음수 ID
      const newSet: LocalSessionSet = {
        tempId: uuidv4(),
        id: newSetId,
        setOrder: localExercise.sets.length + 1,
        targetReps: lastSet?.targetReps ?? exercise.targetReps ?? 0,
        targetWeight: lastSet?.targetWeight ?? exercise.targetWeight ?? 0,
        targetRestSeconds: exercise.restSeconds || 60,
        reps: lastSet?.reps ?? exercise.targetReps ?? 0,
        weight: lastSet?.weight ?? exercise.targetWeight ?? 0,
        rpe: 0,
        restSeconds: exercise.restSeconds || 60,
        status: "NOT_STARTED",
        isDeleted: false,
      };

      addLocalSet(localExercise.tempId, newSet);

      setExercises((prev) =>
        prev.map((ex) =>
          ex.sessionExerciseId !== exerciseId
            ? ex
            : {
                ...ex,
                sets: [
                  ...ex.sets,
                  {
                    id: newSetId,
                    sessionExerciseId: exerciseId,
                    setOrder: ex.sets.length + 1,
                    targetReps: newSet.targetReps,
                    targetWeight: newSet.targetWeight,
                    targetRestSeconds: newSet.targetRestSeconds,
                    reps: newSet.reps,
                    weight: newSet.weight,
                    rpe: newSet.rpe,
                    restSeconds: newSet.restSeconds,
                    status: "NOT_STARTED",
                  },
                ],
              },
        ),
      );
    } catch (e) {
      alert("세트 추가 실패");
    }
  };

  const handleDeleteSet = async (exerciseId: number, setId: number) => {
    if (!isCurrentPlanSession) return;
    try {
      const localSession = loadLocalSession();
      if (!localSession) return;

      const localExercise = localSession.exercises.find(
        (ex) => ex.sessionExerciseId === exerciseId,
      );
      if (!localExercise) return;

      const localSet = localExercise.sets.find((s) => s.id === setId);
      if (!localSet) return;

      // Soft delete
      deleteLocalSet(localExercise.tempId, localSet.tempId);

      // UI에서는 완전히 제거
      setExercises((prev) =>
        prev.map((ex) =>
          ex.sessionExerciseId !== exerciseId
            ? ex
            : {
                ...ex,
                sets: ex.sets.filter((s) => s.id !== setId),
              },
        ),
      );
    } catch (e) {
      alert("세트 삭제 실패");
    }
  };

  const handleUpdateSet = (
    exerciseId: number,
    setId: number,
    values: { weight: number; reps: number },
  ) => {
    // 현재 UI 상태에서 타겟 운동을 찾아 첫 번째 세트 여부 및 일괄 업데이트 조건 검사
    const targetEx = exercises.find(
      (ex) => ex.sessionExerciseId === exerciseId,
    );
    let shouldSyncAllWeight = false;
    let shouldSyncAllReps = false;

    if (targetEx && targetEx.sets.length > 1) {
      const firstSet = targetEx.sets[0];
      if (firstSet.id === setId) {
        // 첫 번째 세트의 수정 전 무게와 횟수
        const prevWeight = firstSet.weight ?? firstSet.targetWeight ?? 0;
        const prevReps = firstSet.reps ?? firstSet.targetReps ?? 0;

        // 다른 모든 세트의 무게가 0(초기값)이거나, 첫 번째 세트의 '직전 무게'와 동일한지 확인
        const isWeightSyncable = targetEx.sets.slice(1).every((s) => {
          const w = s.weight ?? s.targetWeight ?? 0;
          return w === 0 || w === prevWeight;
        });

        // 다른 모든 세트의 횟수가 0(초기값)이거나, 첫 번째 세트의 '직전 횟수'와 동일한지 확인
        const isRepsSyncable = targetEx.sets.slice(1).every((s) => {
          const r = s.reps ?? s.targetReps ?? 0;
          return r === 0 || r === prevReps;
        });

        shouldSyncAllWeight = isWeightSyncable;
        shouldSyncAllReps = isRepsSyncable;
      }
    }

    // 로컬 저장소 업데이트
    const localSession = loadLocalSession();
    if (localSession) {
      const localExercise = localSession.exercises.find(
        (ex) => ex.sessionExerciseId === exerciseId,
      );
      if (localExercise) {
        localExercise.sets.forEach((localSet) => {
          const isTargetSet = localSet.id === setId;

          let updatedWeight = localSet.weight;
          let updatedReps = localSet.reps;

          if (isTargetSet) {
            updatedWeight = values.weight;
            updatedReps = values.reps;
          } else {
            if (shouldSyncAllWeight) updatedWeight = values.weight;
            if (shouldSyncAllReps) updatedReps = values.reps;
          }

          // 변경이 발생하는 세트들만 로컬 저장소를 업데이트합니다.
          if (
            isTargetSet ||
            (shouldSyncAllWeight && !isTargetSet) ||
            (shouldSyncAllReps && !isTargetSet)
          ) {
            updateLocalSet(localExercise.tempId, localSet.tempId, {
              weight: updatedWeight,
              reps: updatedReps,
              targetWeight: updatedWeight,
              targetReps: updatedReps,
            });
          }
        });
      }
    }

    // UI 상태 업데이트
    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.sessionExerciseId !== exerciseId) return ex;

        return {
          ...ex,
          sets: ex.sets.map((s) => {
            const isTargetSet = s.id === setId;

            let updatedWeight = s.weight;
            let updatedReps = s.reps;

            if (isTargetSet) {
              updatedWeight = values.weight;
              updatedReps = values.reps;
            } else {
              if (shouldSyncAllWeight) updatedWeight = values.weight;
              if (shouldSyncAllReps) updatedReps = values.reps;
            }

            return {
              ...s,
              weight: updatedWeight,
              reps: updatedReps,
              targetWeight: updatedWeight,
              targetReps: updatedReps,
            };
          }),
        };
      }),
    );
  };

  const handleSaveSet = async (sessionExerciseId: number, setId: number) => {
    if (!isCurrentPlanSession) return;
    const set = exercises
      .find((ex) => ex.sessionExerciseId === sessionExerciseId)
      ?.sets.find((s) => s.id === setId);
    if (!set) return;

    try {
      const localSession = loadLocalSession();
      if (!localSession) return;

      const localExercise = localSession.exercises.find(
        (ex) => ex.sessionExerciseId === sessionExerciseId,
      );
      if (!localExercise) return;

      const localSet = localExercise.sets.find((s) => s.id === setId);
      if (!localSet) return;

      // 로컬 저장소만 업데이트
      updateLocalSet(localExercise.tempId, localSet.tempId, {
        reps: set.reps,
        weight: set.weight,
        status: set.status as "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED",
        restSeconds: set.restSeconds,
        rpe: set.rpe,
      });
    } catch (e) {
      console.error("저장 실패", e);
    }
  };

  const handleUpdateDefault = (
    sessionExerciseId: number,
    weight: number,
    reps: number,
  ) => {
    // 로컬 저장소 업데이트
    const localSession = loadLocalSession();
    if (localSession) {
      const localExercise = localSession.exercises.find(
        (ex) => ex.sessionExerciseId === sessionExerciseId,
      );
      if (localExercise) {
        updateLocalExercise(localExercise.tempId, {
          targetWeight: weight,
          targetReps: reps,
        });
      }
    }

    // UI 상태 업데이트
    setExercises((prev) =>
      prev.map((ex) =>
        ex.sessionExerciseId === sessionExerciseId
          ? {
              ...ex,
              targetWeight: weight,
              targetReps: reps,
              weight,
              reps,
            }
          : ex,
      ),
    );
  };

  const handleAddExercise = async (
    exercise: Exercise,
    shouldSyncToPlan = false,
  ) => {
    if (!isCurrentPlanSession) return;

    const localSession = loadLocalSession();
    if (!localSession) return;

    try {
      const nowMs = Date.now();
      const newExerciseId = -nowMs; // 임시 음수 ID

      // 세트 데이터 배열을 미리 한 번만 생성하여 로컬 저장소와 React State가 동일한 id를 공유하도록 합니다.
      const newSetsData = Array.from(
        { length: exercise.targetSets || 3 },
        (_, idx) => ({
          tempId: uuidv4(),
          id: -(nowMs + idx),
          setOrder: idx + 1,
          targetReps: exercise.targetReps || 10,
          targetWeight: exercise.targetWeight || 0,
          targetRestSeconds: exercise.targetRestSeconds || 60,
          reps: exercise.targetReps || 10,
          weight: exercise.targetWeight || 0,
          rpe: 0,
          restSeconds: exercise.targetRestSeconds || 60,
          status: "NOT_STARTED" as const,
          isDeleted: false,
        }),
      );

      const newExercise: LocalSessionExercise = {
        tempId: uuidv4(),
        sessionExerciseId: newExerciseId,
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        bodyPart: exercise.bodyPart || "",
        exerciseImagePath: exercise.imagePath,
        orderIndex: localSession.exercises.length,
        targetSets: exercise.targetSets || 3,
        targetReps: exercise.targetReps || 10,
        targetWeight: exercise.targetWeight || 0,
        targetRestSeconds: exercise.targetRestSeconds || 60,
        equipment: exercise.equipment || "",
        sets: newSetsData,
        isDeleted: false,
        isSessionOnly: !shouldSyncToPlan,
      };

      addLocalExercise(newExercise);

      const newClientExercise: ClientExercise = {
        sessionExerciseId: newExerciseId,
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        bodyPart: exercise.bodyPart || "",
        exerciseImagePath: exercise.imagePath,
        orderIndex: exercises.length,
        targetSets: exercise.targetSets || 3,
        targetReps: exercise.targetReps || 10,
        targetWeight: exercise.targetWeight || 0,
        targetRestSeconds: exercise.targetRestSeconds || 60,
        restSeconds: exercise.targetRestSeconds || 60,
        equipment: exercise.equipment,
        isSessionOnly: !shouldSyncToPlan,
        sets: newSetsData.map((s) => ({
          id: s.id,
          sessionExerciseId: newExerciseId,
          setOrder: s.setOrder,
          targetReps: s.targetReps,
          targetWeight: s.targetWeight,
          targetRestSeconds: s.targetRestSeconds,
          reps: s.reps,
          weight: s.weight,
          rpe: s.rpe,
          restSeconds: s.restSeconds,
          status: s.status,
        })),
      };

      const updatedExercises = [...exercises, newClientExercise];
      setExercises(updatedExercises);
      setCurrentExerciseId(newExerciseId);

      // 플랜에도 반영하기 옵션이 활성화된 경우 서버 플랜 업데이트 수행
      if (shouldSyncToPlan) {
        const planDetail = initialPlanDetail as PlanDetailDto;
        const actualPlanId = routePlanId ? Number(routePlanId) : planDetail.id;

        if (actualPlanId) {
          const planUpdatePayload = {
            day: planDetail.day,
            weekNumber: planDetail.weekNumber,
            weekDay: planDetail.weekDay,
            exercises: updatedExercises.map((ex, index) => ({
              exerciseId: ex.exerciseId,
              orderIndex: index,
              targetReps: ex.targetReps || 0,
              targetSets: ex.sets.length,
              targetWeight: ex.targetWeight || 0,
              targetRestSeconds: ex.targetRestSeconds || 60,
              sets: ex.sets.map((set, setIndex) => ({
                setOrder: setIndex + 1,
                targetReps: set.reps || set.targetReps || 0,
                targetWeight: set.weight || set.targetWeight || 0,
                targetRestSeconds:
                  set.restSeconds || set.targetRestSeconds || 0,
              })),
            })),
          };

          await updatePlan({
            planId: actualPlanId,
            plan: planUpdatePayload,
          });

          queryClient.invalidateQueries({ queryKey: PLAN_QUERY_KEYS.all });
        }
      }
    } catch (e) {
      showToast("운동 추가 실패", "error");
    }
  };

  const handleDeleteExercise = async (sessionExerciseId: number) => {
    if (!isCurrentPlanSession) return;
    try {
      const localSession = loadLocalSession();
      if (!localSession) return;

      const localExercise = localSession.exercises.find(
        (ex) => ex.sessionExerciseId === sessionExerciseId,
      );
      if (!localExercise) return;

      // Soft delete
      deleteLocalExercise(localExercise.tempId);

      // UI에서는 완전히 제거
      const filtered = exercises.filter(
        (ex) => ex.sessionExerciseId !== sessionExerciseId,
      );
      setExercises(filtered);

      if (currentExerciseId === sessionExerciseId) {
        if (filtered.length > 0)
          setCurrentExerciseId(filtered[0].sessionExerciseId);
        else {
          setCurrentExerciseId(-1);
          setCurrentExerciseSetId(-1);
        }
      }
    } catch (e) {
      showToast("운동 삭제 실패", "error");
    }
  };

  const { invalidate } = useInvalidateExercise();

  const handleSave = async () => {
    console.log("handleSave called");
    console.log("sessionState:", sessionState);

    const localSession = loadLocalSession();
    console.log("localSession:", localSession);

    if (!localSession || localSession.status !== "IN_PROGRESS") {
      showToast("진행 중인 운동이 없습니다.", "error");
      return;
    }

    try {
      // 로컬 세션 완료 상태로 변경
      localSession.status = "COMPLETED";
      saveLocalSession(localSession);

      let sessionData = null;

      // 서버로 한 번에 동기화
      try {
        const response = await syncSession(localSession);
        sessionData = response;

        // 동기화 성공 시 로컬 저장소 정리
        clearLocalSession();
      } catch (syncError) {
        // 동기화 실패 시 동기화 큐에 추가
        console.error("Sync failed, adding to queue:", syncError);
        addToSyncQueue(localSession);
        clearLocalSession();
        showToast("오프라인 저장됨. 나중에 동기화됩니다.", "error");
      }

      // 플랜에도 변경 사항 반영하기 (달라진 운동 구성 및 세트 값 업데이트)
      try {
        const planDetail = initialPlanDetail as PlanDetailDto;
        const actualPlanId = routePlanId ? Number(routePlanId) : planDetail.id;

        const planExercises = exercises.filter((ex) => !ex.isSessionOnly);

        if (actualPlanId && planExercises.length > 0) {
          const planUpdatePayload = {
            day: planDetail.day,
            weekNumber: planDetail.weekNumber,
            weekDay: planDetail.weekDay,
            exercises: planExercises.map((ex, index) => ({
              exerciseId: ex.exerciseId,
              orderIndex: index,
              targetReps: ex.targetReps || 0,
              targetSets: ex.sets.length,
              targetWeight: ex.targetWeight || 0,
              targetRestSeconds: ex.targetRestSeconds || 60,
              sets: ex.sets.map((set, setIndex) => ({
                setOrder: setIndex + 1,
                targetReps: set.reps || set.targetReps || 0,
                targetWeight: set.weight || set.targetWeight || 0,
                targetRestSeconds:
                  set.restSeconds || set.targetRestSeconds || 0,
              })),
            })),
          };

          await updatePlan({
            planId: actualPlanId,
            plan: planUpdatePayload,
          });

          queryClient.invalidateQueries({ queryKey: PLAN_QUERY_KEYS.all });
        }
      } catch (planUpdateError) {
        console.error("Failed to sync plan updates on save:", planUpdateError);
      }

      // 캐시 및 상태 초기화
      await invalidate();
      queryClient.setQueryData(["sessions", "current"], null);

      setReturnUrl(null);
      setSessionTrigger((prev) => prev + 1); // UI 업데이트 트리거
      setIsResting(false); // 휴식 상태 초기화
      liveActivityBridge.end();
      hasStartedLiveActivity.current = false;

      return { success: true, sessionData };
    } catch (e) {
      console.error("Save failed:", e);
      showToast("저장에 실패했습니다.", "error");
    }
  };

  const handleDiscard = async () => {
    // 로컬 저장소만 정리 (서버에 아직 세션이 없으므로)
    clearLocalSession();

    // 캐시와 상태 초기화
    queryClient.setQueryData(["sessions", "current"], null);

    setReturnUrl(null);
    setSessionTrigger((prev) => prev + 1); // UI 업데이트 트리거
    setIsResting(false); // 휴식 상태 초기화
    liveActivityBridge.end();
    hasStartedLiveActivity.current = false;
  };

  return {
    exercises,
    setExercises,
    sessionId: isCurrentPlanSession
      ? (loadLocalSession()?.sessionId ?? null)
      : null,
    isSessionStarted: isCurrentPlanSession,
    isCurrentPlanSession,
    totalExerciseMs,
    startTrigger,
    currentExerciseId,
    setCurrentExerciseId,
    currentExerciseSetId,
    setCurrentExerciseSetId,
    pendingExerciseId,
    setPendingExerciseId,
    handleStartWorkout,
    toggleSetCompletion,
    addSets,
    handleDeleteSet,
    handleUpdateSet,
    handleSave,
    handleDiscard,
    handleUpdateDefault,
    handleAddExercise,
    handleDeleteExercise,
    handleSaveSet,
    setIsResting,
    isResting,
    setRemainingRestSeconds,
    remainingRestSeconds,
  };
};
