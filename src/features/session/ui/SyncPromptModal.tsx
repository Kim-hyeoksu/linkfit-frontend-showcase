"use client";

import React, { useState, useEffect } from "react";
import { ConfirmModal } from "@/shared/ui/ConfirmModal";
import { getSyncQueueStatus, processSyncQueue, clearSyncQueue } from "@/entities/session";
import { syncSession } from "@/features/session-control";
import { useToast } from "@/shared/ui/toast";
import { useAtomValue } from "jotai";
import { userState } from "@/entities/user/model/userState";

export const SyncPromptModal = () => {
  const user = useAtomValue(userState);
  const [isOpen, setIsOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasAutoOpened, setHasAutoOpened] = useState(false);
  const { showToast } = useToast();

  // 동기화 큐 상태 확인 및 갱신
  const checkPendingQueue = () => {
    const status = getSyncQueueStatus();
    setPendingCount(status.pending);
    return status.pending;
  };

  useEffect(() => {
    if (!user) {
      setIsOpen(false);
      setPendingCount(0);
      return;
    }

    const count = checkPendingQueue();
    if (count > 0 && !hasAutoOpened) {
      setIsOpen(true);
      setHasAutoOpened(true);
    }

    // 백그라운드 자동 동기화 대응을 위해 2초마다 큐의 크기를 실시간 폴링하여 동기화 성공 시 FAB를 자동 제거
    const interval = setInterval(() => {
      checkPendingQueue();
    }, 2000);

    return () => clearInterval(interval);
  }, [user, hasAutoOpened]);

  const handleConfirmSync = async () => {
    setIsLoading(true);
    try {
      // 수동 동기화 실행
      const result = await processSyncQueue(syncSession);

      const remainingCount = checkPendingQueue();

      if (result.success > 0 && result.failed === 0) {
        showToast("운동 기록이 성공적으로 저장되었습니다!", "success");
        setIsOpen(false);
      } else if (result.failed > 0) {
        showToast(
          "일부 기록 전송에 실패했습니다. 서버가 불안정할 수 있습니다.",
          "error",
        );
      }
    } catch (error) {
      console.error("Manual sync process failed:", error);
      showToast("동기화 중 에러가 발생했습니다.", "error");
    } finally {
      setIsLoading(false);
    }
  };
  
  // 미전송 기록 초기화 처리
  const handleCancelSync = () => {
    clearSyncQueue();
    setPendingCount(0);
    showToast("미전송 기록이 초기화되었습니다.", "info");
  };

  if (!user || pendingCount === 0) {
    return null;
  }

  return (
    <>
      <ConfirmModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onConfirm={handleConfirmSync}
        onCancel={handleCancelSync}
        title="미전송 운동 기록 알림"
        description={
          <span className="text-sm font-medium text-slate-500 leading-normal block">
            이전 운동 기록 중 서버에 완료 등록되지 않은 내역이{" "}
            <strong className="text-main font-black">{pendingCount}건</strong>{" "}
            존재합니다.
            <br />
            지금 서버에 안전하게 등록하시겠습니까?
          </span>
        }
        confirmText="지금 동기화"
        cancelText="초기화"
        isLoading={isLoading}
      />

      {/* 팝업이 닫혀있는 동안 보여줄 플로팅 동기화 버튼 (FAB) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-[150px] right-5 z-40 flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-emerald-500 to-teal-600 text-white rounded-full shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 group"
          aria-label="미전송 운동 기록 동기화"
        >
          {/* 동기화 순환 화살표 아이콘 */}
          <svg
            className="w-6 h-6 text-white group-hover:rotate-180 transition-transform duration-700 ease-out"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
            />
          </svg>

          {/* 미전송 건수 배지 */}
          <span className="absolute -top-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-rose-500 text-[11px] font-black text-white ring-2 ring-white animate-pulse">
            {pendingCount}
          </span>
        </button>
      )}
    </>
  );
};
