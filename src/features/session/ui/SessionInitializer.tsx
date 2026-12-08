import { useState, useEffect, useCallback } from "react";
import { useSetAtom } from "jotai";
import {
  sessionReturnUrlAtom,
  loadLocalSession,
  clearLocalSession,
  processSyncQueue,
  cleanupOldItems,
} from "@/entities/session";
import { syncSession } from "@/features/session-control";
import { useRouter, usePathname } from "next/navigation";
import { ConfirmModal } from "@/shared";
import { useOnlineCallback } from "@/shared/utils";
import { getPlanDetail } from "@/entities/plan";

const STALE_SESSION_THRESHOLD = 12 * 60 * 60 * 1000; // 12시간 (ms)

export const SessionInitializer = () => {
  const router = useRouter();
  const pathname = usePathname();
  const setReturnUrl = useSetAtom(sessionReturnUrlAtom);

  const [isStaleModalOpen, setIsStaleModalOpen] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);

  // 0. 앱 시작 시 로컬 세션 복원 및 서버 유효성 검증
  useEffect(() => {
    if (hasInitialized) return;

    cleanupOldItems();

    const validateAndRestoreSession = async () => {
      const localSession = loadLocalSession();
      if (!localSession || localSession.status !== "IN_PROGRESS") {
        setHasInitialized(true);
        return;
      }

      try {
        // 서버에 해당 플랜이 여전히 존재하는지 확인
        await getPlanDetail(localSession.planId);

        // 유효한 경우 기존 로직 진행
        const startTime = new Date(localSession.startedAt).getTime();
        const isStale = Date.now() - startTime > STALE_SESSION_THRESHOLD;

        if (isStale && !pathname.includes("/workout/plans")) {
          setIsStaleModalOpen(true);
        }

        setReturnUrl(`/workout/plans/${localSession.planId}`);
      } catch (error: any) {
        // 서버에서 플랜을 찾을 수 없는 경우 (404 등) 로컬 세션 폐기
        if (error.response?.status === 404) {
          console.warn(
            "Local session planId is invalid or deleted on server. Clearing session.",
          );
          clearLocalSession();
        }
      } finally {
        setHasInitialized(true);
      }
    };

    validateAndRestoreSession();
  }, [pathname, hasInitialized, setReturnUrl]);

  // 0-1. 온라인 상태가 되면 동기화 큐 처리
  const handleSyncQueue = useCallback(async () => {
    try {
      const result = await processSyncQueue(syncSession);
      if (result.success > 0) {
        console.log(`Successfully synced ${result.success} sessions`);
      }
      if (result.failed > 0) {
        console.warn(`Failed to sync ${result.failed} sessions`);
      }
    } catch (error) {
      console.error("Failed to process sync queue:", error);
    }
  }, []);

  useOnlineCallback(handleSyncQueue);

  // 1. 서버 조회 비활성화 - localStorage만 사용 (위의 useEffect에서 처리)
  // 필요시 수동으로 queryClient.invalidateQueries를 통해 갱신

  // 2. 📡 위젯 액션 수신 시 리다이렉션
  useEffect(() => {
    const handleMessage = (event: any) => {
      try {
        const message =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (message.type === "LIVE_ACTIVITY_ACTION") {
          const localSession = loadLocalSession();
          if (localSession?.status === "IN_PROGRESS") {
            const action = message.action === "COMPLETE" ? "complete" : "skip";
            const targetPath = `/workout/plans/${localSession.planId}`;

            // 현재 운동 상세 페이지에 있다면 페이지 이동 없이 이벤트만 발생
            if (pathname === targetPath) {
              window.dispatchEvent(
                new CustomEvent("widget-action", { detail: action }),
              );
            } else {
              // 다른 페이지에 있다면 파라미터와 함께 이동
              router.push(`${targetPath}?action=${action}`);
            }
          }
        }
      } catch (e) {
        // 웹뷰 브릿지 메시지 파싱 실패 무시
        console.debug("Webview bridge message parse failed", e);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [router]);

  const handleGoToSession = () => {
    const localSession = loadLocalSession();
    if (localSession?.planId) {
      router.push(`/workout/plans/${localSession.planId}`);
    }
    setIsStaleModalOpen(false);
  };

  return (
    <ConfirmModal
      isOpen={isStaleModalOpen}
      title="운동 기록 확인"
      description={
        <p>
          작성 중인 운동 기록이 시작된 지 12시간이 지났습니다. 운동을
          잊으셨나요? <br /> 기록을 확인하고 완료해 주세요.
        </p>
      }
      confirmText="인증/보러가기"
      cancelText="나중에"
      onConfirm={handleGoToSession}
      onClose={() => setIsStaleModalOpen(false)}
    />
  );
};
