"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAtomValue } from "jotai";
import { sessionReturnUrlAtom, loadLocalSession } from "@/entities/session";

// Simple formatter if not imported
const formatTime = (ms: number) => {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

// 초기 상태를 localStorage에서 동기적으로 읽어서 깜빡임 방지
const getInitialVisibility = () => {
  if (globalThis.window === undefined) return false;

  const localSession = loadLocalSession();
  if (localSession?.status !== "IN_PROGRESS") {
    return false;
  }

  // 현재 경로가 세션 페이지인지 확인 (독립 플랜 또는 프로그램 내 플랜)
  const currentPath = globalThis.window.location.pathname;
  const planId = localSession.planId;
  const isOnSessionPage =
    currentPath.includes(`/workout/plans/${planId}`) ||
    (currentPath.includes(`/${planId}`) &&
      currentPath.includes("/workout/programs/"));

  // 세션 페이지가 아닌 경우에만 FAB 표시
  return !isOnSessionPage;
};

export const ActiveSessionFAB = () => {
  const router = useRouter();
  const pathname = usePathname();
  const returnUrl = useAtomValue(sessionReturnUrlAtom);

  const [elapsedMs, setElapsedMs] = useState(0);
  const [isVisible, setIsVisible] = useState(getInitialVisibility);

  useEffect(() => {
    const localSession = loadLocalSession();
    const hasActiveSession = localSession?.status === "IN_PROGRESS";

    // 현재 경로가 세션 페이지인지 확인 (독립 플랜 또는 프로그램 내 플랜)
    const planId = localSession?.planId;
    const isOnSessionPage = planId
      ? pathname.includes(`/workout/plans/${planId}`) ||
        (pathname.includes(`/${planId}`) &&
          pathname.includes("/workout/programs/"))
      : pathname === returnUrl;

    // 세션이 활성화되어 있고, 세션 페이지가 아닌 곳에 있을 때만 표시
    if (hasActiveSession && !isOnSessionPage) {
      setIsVisible(true);
    } else {
      // 세션 페이지에 있거나 세션이 없으면 숨김
      setIsVisible(false);
    }
  }, [pathname, returnUrl]);

  useEffect(() => {
    if (!isVisible) return;

    const localSession = loadLocalSession();
    const startedAt = localSession?.startedAt;
    if (!startedAt) return;

    // Immediate update
    const updateTime = () => {
      const diff = Date.now() - new Date(startedAt).getTime();
      setElapsedMs(Math.max(diff, 0));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, [isVisible]);

  const handleClick = () => {
    // returnUrl이 없으면 localStorage에서 직접 가져오기
    let targetUrl = returnUrl;

    if (!targetUrl && globalThis.window !== undefined) {
      const storedReturnUrl =
        globalThis.window.localStorage.getItem("sessionReturnUrl");
      if (storedReturnUrl) {
        try {
          targetUrl = JSON.parse(storedReturnUrl);
        } catch {
          targetUrl = storedReturnUrl;
        }
      }
    }

    // 여전히 없으면 planId로 폴백
    if (!targetUrl) {
      const localSession = loadLocalSession();
      if (localSession?.planId) {
        targetUrl = `/workout/plans/${localSession.planId}`;
      }
    }

    if (targetUrl) {
      router.push(targetUrl);
    }
  };

  if (!isVisible) return null;

  return (
    <button
      onClick={handleClick}
      className="fixed bottom-[220px] right-4 z-[100] w-[64px] h-[64px] rounded-full bg-slate-900 border-2 border-slate-800 text-white shadow-xl shadow-slate-300/50 flex flex-col items-center justify-center transition-all hover:scale-105 active:scale-95 animate-in zoom-in slide-in-from-bottom-5 duration-300"
    >
      <div className="absolute inset-0 rounded-full animate-ping opacity-20 bg-main pointer-events-none" />
      <span className="text-[10px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">
        RUNNING
      </span>
      <span className="text-[14px] font-black tabular-nums tracking-tight text-white leading-none">
        {formatTime(elapsedMs)}
      </span>
    </button>
  );
};
