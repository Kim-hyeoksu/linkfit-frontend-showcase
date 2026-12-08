"use client";

import { use, useEffect, useMemo, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Header } from "@/shared";
import {
  SESSION_QUERY_KEYS,
  useGetSession,
  useInvalidateSessions,
} from "@/entities/session/api/queries";
import { Clock, Dumbbell, Trash2, FileText } from "lucide-react"; // 🔒 FileText 아이콘 추가
import dynamic from "next/dynamic";
import { LottiePlayer } from "@/shared/ui/LottiePlayer";
import { ConfirmModal } from "@/shared/ui/ConfirmModal";
import { deleteSession } from "@/features/session-control/api/deleteSession";

const MuscleHeatmap = dynamic(
  () => import("@/widgets/exercise/ui/MuscleHeatmap").then((mod) => mod.MuscleHeatmap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-48 bg-gray-50 rounded-3xl animate-pulse" />
    ),
  },
);

const formatDuration = (durationSeconds: number) => {
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0",
  )}`;
};

export default function WorkoutCompletePage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { sessionId } = use(params);
  const queryClient = useQueryClient();
  const { invalidate: invalidateSessions } = useInvalidateSessions();
  const numericSessionId = Number(sessionId);

  // ✅ useMemo로 안정화
  const isFromSession = useMemo(
    () => searchParams.get("from") === "session",
    [searchParams],
  );

  // 🐞 디버깅: 현재 캐시 상태 확인
  const allQueries = queryClient.getQueryCache().getAll();
  console.log("[WorkoutCompletePage] Render", {
    sessionId,
    isFromSession,
    totalQueries: allQueries.length,
    queryKeys: allQueries.map((q) => q.queryKey),
    timestamp: new Date().toISOString(),
  });

  // from=session이면 sessionStorage에서 데이터 가져오기
  const [sessionStorageData, setSessionStorageData] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [sessionStorageError, setSessionStorageError] = useState<string | null>(
    null,
  );
  const [showCelebration, setShowCelebration] = useState(isFromSession);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDelete = async () => {
    if (isDeletingRef.current) return;

    try {
      isDeletingRef.current = true;
      setIsDeleting(true);
      await deleteSession(numericSessionId);

      // 삭제 성공 시 캐시 무효화 및 이동
      await invalidateSessions();

      router.replace("/workout/calendar");
    } catch (error) {
      isDeletingRef.current = false;
      setIsDeleting(false);
      console.error("Failed to delete session:", error);
      alert("삭제 중 오류가 발생했습니다.");
    } finally {
      setIsDeleteModalOpen(false);
    }
  };

  useEffect(() => {
    if (!isFromSession) return;

    const cachedSession = sessionStorage.getItem("completedSession");
    if (cachedSession) {
      try {
        const data = JSON.parse(cachedSession);
        setSessionStorageData(data);
        // ✅ 3초 후 삭제
        setTimeout(() => {
          sessionStorage.removeItem("completedSession");
        }, 3000);
      } catch {
        setSessionStorageError("세션 정보를 파싱할 수 없습니다.");
      }
    } else {
      setSessionStorageError("세션 정보를 찾을 수 없습니다.");
    }
  }, [isFromSession]);

  // 축하 메시지 3초 후 사라지기
  useEffect(() => {
    if (!isFromSession) return;

    const timer = setTimeout(() => {
      setShowCelebration(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, [isFromSession]);

  // ✅ 축하 메시지 표시 중 스크롤 방지
  useEffect(() => {
    if (showCelebration) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [showCelebration]);

  // ✅ isFromSession이 false일 때만 API 호출
  const {
    data: apiData,
    isLoading: apiLoading,
    error: apiError,
  } = useGetSession(numericSessionId, !isFromSession);

  // 최종 데이터 결정
  const session = isFromSession ? sessionStorageData : apiData;
  const loading = isFromSession ? false : apiLoading;
  const error = isFromSession
    ? sessionStorageError
    : apiError
      ? "세션 정보를 불러오지 못했습니다."
      : null;

  const summary = useMemo(() => {
    if (!session) return null;

    const startedAt = session.startedAt
      ? new Date(session.startedAt as string)
      : null;
    const endedAt = session.endedAt
      ? new Date(session.endedAt as string)
      : null;
    const durationSeconds =
      (session.totalDuraionSeconds as number) ??
      (session.totalDurationSeconds as number) ??
      (startedAt && endedAt
        ? Math.max(
            Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000),
            0,
          )
        : null);

    const sessionExercises =
      (session.exercises as Record<string, unknown>[]) ??
      (session.sessionExercises as Record<string, unknown>[]) ??
      (session.sessionExerciseList as Record<string, unknown>[]) ??
      [];

    const normalizedExercises = sessionExercises.map((ex) => {
      const name =
        (ex.exerciseName as string) ??
        (ex.name as string) ??
        (ex.title as string) ??
        "운동";
      const bodyPart = (ex.bodyPart as string) ?? "전신";
      const equipment = (ex.equipment as string) ?? "";
      const targetMuscles = (ex.targetMuscles as Record<string, number>) ?? {};
      const sets =
        (ex.sets as Record<string, unknown>[]) ??
        (ex.sessionSets as Record<string, unknown>[]) ??
        (ex.exerciseSets as Record<string, unknown>[]) ??
        [];
      const completedSets = sets.filter((s) => s.status === "COMPLETED");

      // API에서 제공하는 completedVolume 사용
      const volume = (ex.completedVolume as number) ?? 0;

      return {
        name,
        bodyPart,
        equipment,
        targetMuscles,
        completedSetsCount: completedSets.length,
        totalSetsCount: sets.length,
        volume,
        sets: sets
          .map((s) => ({
            setOrder: (s.setOrder as number) ?? (s.order as number) ?? null,
            reps:
              (s.reps as number) ??
              (s.actualReps as number) ??
              (s.targetReps as number) ??
              null,
            weight:
              (s.weight as number) ??
              (s.actualWeight as number) ??
              (s.targetWeight as number) ??
              null,
            restSeconds:
              (s.restSeconds as number) ??
              (s.actualRestSeconds as number) ??
              (s.targetRestSeconds as number) ??
              null,
            completed: Boolean(s.status === "COMPLETED"),
          }))
          .filter((s) => s.completed),
      };
    });

    const memoContent = (session.memo as string) ?? null;

    const isPtSession = Boolean(
      session.ptScheduleId != null || session.isPtSession,
    );

    return {
      durationSeconds,
      startedAt: session.startedAt ?? null,
      endedAt: session.endedAt ?? null,
      exercises: normalizedExercises,
      memo: memoContent,
      isPtSession,
    };
  }, [session]);

  // MuscleHeatmap용 volumeMap 계산
  // - targetMuscles: 각 근육의 관여 비율 (0-100)
  // - completedVolume: 운동 전체의 완료 볼륨 (kg)
  // - score: 히트맵 색상용 (completedVolume * ratio)
  // - volume: 실제 볼륨 (completedVolume)
  const volumeMap = useMemo(() => {
    if (!summary?.exercises) return {};

    const map: Record<string, { score: number; volume: number }> = {};

    summary.exercises.forEach((ex) => {
      // targetMuscles가 있으면 비율에 따라 score 계산, volume은 completedVolume
      if (ex.targetMuscles && Object.keys(ex.targetMuscles).length > 0) {
        Object.entries(ex.targetMuscles).forEach(([muscle, ratio]) => {
          // 대소문자 혼합 가능성을 대비해 소문자로 정규화
          const normalizedMuscle = muscle.toLowerCase();

          if (!map[normalizedMuscle]) {
            map[normalizedMuscle] = { score: 0, volume: 0 };
          }
          // score: 비율 적용 (히트맵 색상용)
          map[normalizedMuscle].score += ex.volume * ratio;
          // volume: completedVolume 그대로 (실제 볼륨)
          map[normalizedMuscle].volume += ex.volume;
        });
      } else {
        // targetMuscles가 없으면 기존 방식 (bodyPart 사용)
        const bodyPart = ex.bodyPart || "전신";
        const normalizedBodyPart = bodyPart.toLowerCase();

        if (!map[normalizedBodyPart]) {
          map[normalizedBodyPart] = { score: 0, volume: 0 };
        }
        map[normalizedBodyPart].volume += ex.volume;
        map[normalizedBodyPart].score += ex.volume;
      }
    });

    return map;
  }, [summary]);

  return (
    <div className="bg-white min-h-screen pb-24">
      <Header
        showBackButton={!isFromSession}
        title={
          isFromSession ? "운동 결과" : (session?.sessionDate ?? "운동 기록")
        }
        onRightClick={() => setIsDeleteModalOpen(true)}
      >
        <div className="p-2 -mr-2 text-slate-400 hover:text-red-500 transition-colors">
          <Trash2 size={22} />
        </div>
      </Header>

      <div className="px-5 pt-8 pb-10">
        {/* 근육 히트맵 (축하 메시지가 사라진 후 또는 처음부터 표시) */}
        {summary && Object.keys(volumeMap).length > 0 && (
          <div
            className={`mb-8 transition-all duration-700 ${
              isFromSession && showCelebration
                ? "opacity-0 translate-y-8"
                : "opacity-100 translate-y-0"
            }`}
          >
            <MuscleHeatmap
              volumeMap={volumeMap}
              startDate={summary.startedAt as string}
              endDate={summary.endedAt as string}
              direction="row"
              isReadOnly={true}
            />
          </div>
        )}

        {/* 운동 완료 축하 메시지 (isFromSession일 때 3초간 표시 후 사라짐) */}
        {isFromSession && (
          <div
            className={`fixed inset-0 z-50 flex flex-col items-center justify-center text-center bg-white transition-all duration-700 ${
              showCelebration
                ? "opacity-100 scale-100"
                : "opacity-0 scale-95 pointer-events-none"
            }`}
          >
            <div className="w-[120px] h-[120px] flex items-center justify-center mb-4">
              <LottiePlayer
                url="/lottie/check-circle.json"
                loop={true}
                className="w-full h-full"
              />
            </div>

            <h2 className="text-[26px] font-bold text-gray-900 mb-2 px-2">
              운동을 완료했습니다
            </h2>
            <p className="text-gray-500 text-[16px] font-medium">
              오늘 하루도 수고 많으셨습니다.
            </p>
          </div>
        )}

        {/* 핵심 요약 지표 (축하 메시지가 사라진 후 또는 처음부터 표시) */}
        <div
          className={`transition-all duration-700 ${
            isFromSession && showCelebration
              ? "opacity-0 translate-y-8"
              : "opacity-100 translate-y-0"
          }`}
        >
          <div className="bg-gray-50 rounded-2xl p-5 mb-10 border border-gray-100 relative overflow-hidden">
            {/* 🔒 1:1 PT 수업 배지 표시 (PT 수업 세션인 경우) */}
            {summary?.isPtSession && (
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200/80">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-xs font-black">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  1:1 PT 수업
                </div>
              </div>
            )}

            <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-200">
              <div className="flex items-center gap-1.5 text-gray-500 text-sm font-medium">
                <Clock size={16} strokeWidth={2} /> 총 시간
              </div>
              <div className="font-bold text-gray-900 text-lg">
                {summary?.durationSeconds != null
                  ? formatDuration(Number(summary.durationSeconds))
                  : "-"}
              </div>
            </div>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-1.5 text-gray-500 text-sm font-medium">
                <Dumbbell size={16} strokeWidth={2} /> 총 볼륨
              </div>
              <div className="font-bold text-gray-900 text-lg">
                {summary
                  ? summary.exercises
                      .reduce((sum, ex) => sum + ex.volume, 0)
                      .toLocaleString()
                  : "-"}
                <span className="text-sm font-semibold text-gray-500 ml-1">
                  kg
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 🔒 운동 메모 / PT 수업 코멘트 UI (메모가 존재하는 경우, isPtSession에 따른 동적 워딩 분기) */}
        {summary?.memo && (
          <div
            className={`mb-8 transition-all duration-700 ${
              isFromSession && showCelebration
                ? "opacity-0 translate-y-8"
                : "opacity-100 translate-y-0"
            }`}
          >
            <h3 className="text-lg font-bold text-gray-900 mb-3 px-1 flex items-center gap-2">
              <FileText
                size={18}
                className={
                  summary.isPtSession ? "text-emerald-600" : "text-main"
                }
              />
              {summary.isPtSession ? "PT 수업 메모" : "운동 메모"}
            </h3>
            <div
              className={`p-5 rounded-2xl flex flex-col gap-2 shadow-sm border ${
                summary.isPtSession
                  ? "bg-emerald-50/70 border-emerald-100"
                  : "bg-slate-50/80 border-slate-200/80"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`text-[11px] font-black px-2.5 py-0.5 rounded-md ${
                    summary.isPtSession
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-700 text-white"
                  }`}
                >
                  {summary.isPtSession ? "트레이너 코멘트" : "개인 메모"}
                </span>
                <span
                  className={`text-xs font-bold ${
                    summary.isPtSession ? "text-emerald-800" : "text-slate-600"
                  }`}
                >
                  {summary.isPtSession
                    ? "수업 피드백 & 일지"
                    : "오늘의 운동 피드백 & 메모"}
                </span>
              </div>
              <p className="text-[14px] text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">
                {summary.memo}
              </p>
            </div>
          </div>
        )}

        {/* 운동 상세 (축하 메시지가 사라진 후 또는 처음부터 표시) */}
        <div
          className={`mb-4 transition-all duration-700 ${
            isFromSession && showCelebration
              ? "opacity-0 translate-y-8"
              : "opacity-100 translate-y-0"
          }`}
        >
          <h3 className="text-lg font-bold text-gray-900 mb-4 px-1">
            운동 상세
          </h3>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 opacity-60">
              <div className="w-8 h-8 border-4 border-gray-100 border-t-main rounded-full animate-spin mb-4" />
              <span className="text-sm font-medium text-gray-500">
                기록을 불러오는 중...
              </span>
            </div>
          ) : error ? (
            <div className="text-center py-6 text-sm font-medium text-red-500 bg-red-50 rounded-xl p-4">
              {error}
            </div>
          ) : summary ? (
            <div className="flex flex-col gap-4">
              {summary.exercises.map((ex, idx) => (
                <div
                  key={`${ex.name}-${idx}`}
                  className="bg-white rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-main" />
                      <div className="font-bold text-gray-900 text-[15px]">
                        {ex.name}
                      </div>
                    </div>
                    <div className="text-xs font-bold text-main bg-blue-50 px-2 py-1 rounded-md">
                      {ex.completedSetsCount} / {ex.totalSetsCount} 완료
                    </div>
                  </div>

                  {ex.sets.length > 0 && (
                    <div className="flex flex-col gap-2">
                      {ex.sets.map((s, sIdx: number) => (
                        <div
                          key={`${idx}-${sIdx}`}
                          className="flex justify-between items-center px-3 py-2 bg-gray-50 rounded-lg text-sm"
                        >
                          <span className="font-medium text-gray-500">
                            {s.setOrder ?? sIdx + 1}세트
                          </span>
                          <span className="font-semibold text-gray-800">
                            {ex.equipment?.toLowerCase() === "bodyweight" &&
                            (s.weight ?? 0) === 0
                              ? "BW"
                              : `${s.weight ?? "-"}kg`}{" "}
                            × {s.reps ?? "-"}회
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-gray-600">
              기록을 불러오지 못했습니다.
            </div>
          )}
        </div>
      </div>

      {/* 하단 고정 버튼 영역 */}
      <div className="fixed bottom-0 left-0 right-0 p-5 bg-white border-t border-gray-100 pb-[max(env(safe-area-inset-bottom),_20px)] z-40">
        <div className="flex gap-3 max-w-xl mx-auto">
          <button
            className="flex-1 h-[52px] rounded-xl bg-gray-100 text-gray-700 font-semibold active:scale-[0.98] transition-all text-[15px]"
            onClick={() => router.push("/workout/calendar")}
          >
            캘린더 보기
          </button>
          <button
            className="flex-1 h-[52px] rounded-xl bg-main text-white font-semibold active:scale-[0.98] transition-all text-[15px]"
            onClick={() => router.push("/")}
          >
            홈으로 이동
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="운동 기록 삭제"
        description={
          <>
            정말로 이 운동 기록을 삭제하시겠습니까?
            <br />
            삭제된 기록은 복구할 수 없습니다.
          </>
        }
        confirmText="삭제하기"
        isDanger={true}
        isLoading={isDeleting}
      />
    </div>
  );
}
