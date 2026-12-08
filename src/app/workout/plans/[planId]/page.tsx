"use client";

import React from "react";
import { useParams, useSearchParams } from "next/navigation";
import PlanClient from "@/widgets/plan/ui/PlanClient";
import { normalizeExercises } from "@/widgets/plan/model/normalize";
import { useGetPlanDetail } from "@/entities/plan/api/queries";
import { loadLocalSession } from "@/entities/session";
import { useDisablePullToRefresh } from "@/shared/hooks/useDisablePullToRefresh";

/**
 * 나만의 플랜(독립 플랜) 상세 페이지
 * 기존 프로그램 내 플랜 상세 페이지의 로직과 UI(PlanClient)를 재사용합니다.
 *
 * Note: 세션 복원은 useSessionLogic에서 localStorage를 통해 자동으로 처리됩니다.
 */
function StandalonePlanContent() {
  useDisablePullToRefresh();
  const params = useParams();
  const searchParams = useSearchParams();
  const planId = params?.planId as string;
  const mode = searchParams?.get("mode");
  const traineeId = searchParams?.get("traineeId")
    ? Number(searchParams.get("traineeId"))
    : null;

  // ✅ localStorage 초기 상태만 체크 (이후 변경에 반응하지 않음)
  const [hasActiveSession] = React.useState(() => {
    if (globalThis.window === undefined) return false;
    try {
      const localSession = loadLocalSession();
      return (
        localSession?.status === "IN_PROGRESS" &&
        String(localSession.planId) === planId
      );
    } catch {
      return false;
    }
  });

  // 기본 플랜 상세 정보 조회 (세션 진행 중이면 비활성화)
  const {
    data: planData,
    isLoading,
    error,
  } = useGetPlanDetail(Number(planId), {
    enabled: !hasActiveSession,
  });

  // planId 유효성 검사
  const isValidPlanId = React.useMemo(() => {
    if (!planId || planId === "undefined" || planId === "null") return false;
    const numericId = Number(planId);
    return !Number.isNaN(numericId) && numericId > 0;
  }, [planId]);

  // 유효하지 않은 planId
  if (!isValidPlanId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <div className="text-center">
          <p className="text-gray-500 mb-2">유효하지 않은 플랜 ID입니다.</p>
          <p className="text-sm text-gray-400">planId: {planId}</p>
        </div>
      </div>
    );
  }

  // ✅ 세션이 진행 중이면 로딩 체크 건너뛰기 (localStorage에서 복원됨)
  if (!hasActiveSession && isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-main rounded-full animate-spin" />
      </div>
    );
  }

  // ✅ 세션이 진행 중이 아닌데 planData가 없으면 에러
  if (!hasActiveSession && (error || !planData)) {
    const axiosError = error as any;
    const errorMessage =
      axiosError?.response?.status === 404
        ? "플랜을 찾을 수 없습니다. 삭제되었거나 권한이 없을 수 있습니다."
        : "데이터를 불러올 수 없습니다.";

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <div className="text-center">
          <p className="text-gray-500 mb-2">{errorMessage}</p>
          <p className="text-sm text-gray-400">planId: {planId}</p>
        </div>
      </div>
    );
  }

  // 데이터 규격에 맞게 운동 목록 정규화
  // ✅ 세션 진행 중이면 빈 배열 (useSessionLogic에서 localStorage로 복원)
  const initialExercises = planData ? normalizeExercises(planData) : [];

  const localSession = loadLocalSession();
  const fallbackTitle = planData?.title || localSession?.planTitle || "";


  return (
    <PlanClient
      initialPlanDetail={
        planData || ({ id: Number(planId), title: fallbackTitle } as any)
      }
      initialExercises={initialExercises}
    />
  );
}

export default function StandalonePlanPage() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  if (!mounted) return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
      <div className="w-10 h-10 border-4 border-gray-200 border-t-main rounded-full animate-spin" />
    </div>
  );
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-main rounded-full animate-spin" />
        </div>
      }
    >
      <StandalonePlanContent />
    </React.Suspense>
  );
}
