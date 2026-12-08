"use client";

import React, { useState, useEffect, useRef } from "react";

import Image from "next/image";
import { BottomSheet } from "@/shared";
import {
  postMessageToNative,
  liveActivityBridge,
} from "@/shared/utils/webview-bridge";
import { Play, Pause } from "lucide-react";

declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage: (message: string) => void;
    };
  }
}
export const Timer = ({
  startTrigger,
  restSeconds,
  nextExercise,
  showType = "bar",
  onShowTypeChange,
  onCompleteSet,
  currentExerciseId,
  currentExerciseSetId,
  onStartWorkout,
  isSessionStarted,
  currentExerciseName,
  totalSets,
  currentSetIndex,
  currentRep,
  currentWeight,
  totalExerciseTimeInSeconds,
  setIsResting,
  isResting, // ⏳ 추가
  setRemainingRestSeconds, // ⏳ 추가
  currentRemainingSeconds, // ⏳ 추가
  planTotalSets, // 📊 추가
  planCompletedSets, // 📊 추가
  isEditing, // ✂️ 수정 모드
  onSaveEdit, // ✂️ 수정 완료 콜백
  hasChanges, // ✂️ 변경사항 여부
}: {
  startTrigger: number;
  restSeconds: number;
  nextExercise: (exerciseId: number) => void;
  showType?: "bar" | "full";
  onShowTypeChange?: (type: "bar" | "full") => void;
  onCompleteSet: (sessionExerciseId: number, sessionSetId: number) => void;
  currentExerciseId: number;
  currentExerciseSetId: number;
  onStartWorkout?: () => void;
  isSessionStarted?: boolean;
  currentExerciseName?: string;
  totalSets?: number;
  currentSetIndex?: number;
  currentRep?: number;
  currentWeight?: string;
  totalExerciseTimeInSeconds?: number;
  setIsResting?: (isResting: boolean) => void;
  isResting?: boolean; // ⏳ 추가
  setRemainingRestSeconds?: (seconds: number) => void;
  currentRemainingSeconds?: number; // ⏳ 추가: 페이지 복구용
  planTotalSets?: number; // 📊 추가
  planCompletedSets?: number; // 📊 추가
  isEditing?: boolean; // ✂️ 수정 모드
  onSaveEdit?: () => void; // ✂️ 수정 완료 콜백
  hasChanges?: boolean; // ✂️ 변경사항 여부
}) => {
  const [remainingMs, setRemainingMs] = useState(
    (currentRemainingSeconds || restSeconds) * 1000,
  ); // 밀리초
  const [totalMs, setTotalMs] = useState(restSeconds * 1000); // 총 시간
  const [isRunning, setIsRunning] = useState(false);
  const [internalShowType, setInternalShowType] = useState<"full" | "bar">(
    showType,
  );

  const wrapperRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const prevTimeRef = useRef<number | null>(null);

  const changeShowType = React.useCallback(
    (type: "full" | "bar") => {
      setInternalShowType(type);
      onShowTypeChange?.(type);
    },
    [onShowTypeChange],
  );
  // 타이머 실행 로직 (최상위로 추출)
  const tick = React.useCallback(
    (now: number) => {
      if (prevTimeRef.current === null) return;
      const delta = now - prevTimeRef.current;
      prevTimeRef.current = now;

      setRemainingMs((prev) => {
        const next = Math.max(prev - delta, 0);

        if (next === 0) {
          if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          setIsRunning(false);
          setIsResting?.(false);
        }
        return next;
      });

      if (rafRef.current !== null) {
        rafRef.current = requestAnimationFrame(tick);
      }
    },
    [setIsResting],
  );

  const startTimer = React.useCallback(() => {
    const totalInputMs = restSeconds * 1000;
    if (totalInputMs <= 0) {
      alert("휴식 시간은 0초보다 길게 설정해주세요!");
      return;
    }

    stopTimer();
    setRemainingMs(totalInputMs);
    setTotalMs(totalInputMs);
    setIsRunning(true);
    setIsResting?.(true);

    // 🔔 백그라운드 알림 예약 (네이티브 브릿지 호출)
    liveActivityBridge.scheduleNotification(
      Math.ceil(totalInputMs / 1000),
      "휴식 완료!",
      "다음 세트를 진행할 시간입니다.",
    );

    prevTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);
  }, [restSeconds, setIsResting, tick]);

  // 페이지 진입 시 이미 휴식 중이라면 타이머 자동 시작
  useEffect(() => {
    if (isResting && !isRunning && remainingMs > 0) {
      setIsRunning(true);
      prevTimeRef.current = performance.now();
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [isResting]); // 마운트 시 체크

  // 타이머 정지
  const stopTimer = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    prevTimeRef.current = null;
    setIsRunning(false);

    // 🔔 예약된 알림 취소
    liveActivityBridge.cancelNotification();
  };

  // 타이머 일시정지 (유저 조작용)
  const pauseTimer = React.useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    prevTimeRef.current = null;
    setIsRunning(false);

    // 🔔 예약된 알림 취소
    liveActivityBridge.cancelNotification();

    // 📡 라이브 액티비티 업데이트: 일시정지 상태 전달 (restEndTime = 0)
    if (
      isSessionStarted &&
      currentExerciseName &&
      totalSets !== undefined &&
      currentSetIndex !== undefined
    ) {
      liveActivityBridge.update({
        exerciseName: currentExerciseName,
        totalSets,
        currentSet: currentSetIndex + 1,
        currentReps: currentRep || 0,
        currentWeight:
          typeof currentWeight === "string"
            ? parseFloat(currentWeight) || 0
            : currentWeight || 0,
        restEndTime: 0,
        isResting: true,
        totalTime: totalExerciseTimeInSeconds || 0,
        planTotalSets: planTotalSets || 0,
        planCompletedSets: planCompletedSets || 0,
      });
    }
  }, [
    isSessionStarted,
    currentExerciseName,
    totalSets,
    currentSetIndex,
    currentRep,
    currentWeight,
    totalExerciseTimeInSeconds,
    planTotalSets,
    planCompletedSets,
  ]);

  // 타이머 재개 (유저 조작용)
  const resumeTimer = React.useCallback(() => {
    if (remainingMs <= 0 || isRunning) return;

    setIsRunning(true);

    // 🔔 백그라운드 알림 재예약
    liveActivityBridge.scheduleNotification(
      Math.ceil(remainingMs / 1000),
      "휴식 완료!",
      "다음 세트를 진행할 시간입니다.",
    );

    // 📡 라이브 액티비티 업데이트: 타이머 재개 시
    if (
      isSessionStarted &&
      currentExerciseName &&
      totalSets !== undefined &&
      currentSetIndex !== undefined
    ) {
      const newRestEndTime = Date.now() + remainingMs;
      liveActivityBridge.update({
        exerciseName: currentExerciseName,
        totalSets,
        currentSet: currentSetIndex + 1,
        currentReps: currentRep || 0,
        currentWeight:
          typeof currentWeight === "string"
            ? parseFloat(currentWeight) || 0
            : currentWeight || 0,
        restEndTime: newRestEndTime,
        isResting: true,
        totalTime: totalExerciseTimeInSeconds || 0,
        planTotalSets: planTotalSets || 0,
        planCompletedSets: planCompletedSets || 0,
      });
    }

    prevTimeRef.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);
  }, [
    remainingMs,
    isRunning,
    isSessionStarted,
    currentExerciseName,
    totalSets,
    currentSetIndex,
    currentRep,
    currentWeight,
    totalExerciseTimeInSeconds,
    planTotalSets,
    planCompletedSets,
    tick,
  ]);

  // 타이머 초기화
  const resetTimer = () => {
    startTimer();
  };

  // 남은 시간 변경 버튼 (+/-)
  const changeSeconds = (seconds: number) => {
    setRemainingMs((prev) => {
      const next = Math.max(prev + seconds * 1000, 0);
      // 늘어난 시간이 기존 총 시간보다 커지면, 프로그레스 바를 위해 총 시간도 함께 늘려줍니다.
      setTotalMs((prevTotal) => Math.max(prevTotal, next));

      // 🔔 알림 갱신 (네이티브에서 ID 기반으로 자동 덮어쓰기 수행)
      if (next > 0 && isRunning) {
        liveActivityBridge.scheduleNotification(
          Math.ceil(next / 1000),
          "휴식 완료!",
          "다음 세트를 진행할 시간입니다.",
        );
      }

      // 📡 라이브 액티비티 업데이트: 타이머 수동 조정 시
      if (
        isSessionStarted &&
        isResting &&
        currentExerciseName &&
        totalSets !== undefined &&
        currentSetIndex !== undefined
      ) {
        const newRestEndTime = Date.now() + next;
        console.log("[LiveActivity] 🟣 Timer adjusted:", {
          seconds,
          newRestSeconds: Math.ceil(next / 1000),
          newRestEndTime,
        });
        liveActivityBridge.update({
          exerciseName: currentExerciseName,
          totalSets,
          currentSet: currentSetIndex + 1,
          currentReps: currentRep || 0,
          currentWeight:
            typeof currentWeight === "string"
              ? parseFloat(currentWeight) || 0
              : currentWeight || 0,
          restEndTime: newRestEndTime,
          isResting: true,
          totalTime: totalExerciseTimeInSeconds || 0,
          planTotalSets: planTotalSets || 0,
          planCompletedSets: planCompletedSets || 0,
        });
      }

      return next;
    });
  };

  // React Native 메시지 전송
  const sendRestFinishedToRN = (title: string, messageContent: string) => {
    const success = postMessageToNative("TIMER_FINISHED", {
      title,
      message: messageContent,
    });
    if (!success) {
      alert(`${title}\n${messageContent}`);
    }
  };

  const lastTriggerRef = useRef(startTrigger);

  useEffect(() => {
    // startTrigger가 0이거나 이전과 같으면 리셋하지 않음 (다른 의존성 변화로 인한 불필요한 리셋 방지)
    if (startTrigger === 0 || startTrigger === lastTriggerRef.current) {
      lastTriggerRef.current = startTrigger;
      return;
    }
    lastTriggerRef.current = startTrigger;

    // 타이머 시작
    const totalInputMs = restSeconds * 1000;
    if (totalInputMs > 0) {
      stopTimer();
      setRemainingMs(totalInputMs);
      setTotalMs(totalInputMs);
      setIsRunning(true);

      // 🔔 백그라운드 알림 예약
      liveActivityBridge.scheduleNotification(
        Math.ceil(totalInputMs / 1000),
        "휴식 완료!",
        "다음 세트를 진행할 시간입니다.",
      );

      prevTimeRef.current = performance.now();

      const tick = (now: number) => {
        if (prevTimeRef.current === null) return;
        const delta = now - prevTimeRef.current;
        prevTimeRef.current = now;

        setRemainingMs((prev) => Math.max(prev - delta, 0));

        if (rafRef.current !== null)
          rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    }

    setInternalShowType("full");
    onShowTypeChange?.("full");
  }, [startTrigger, restSeconds, onShowTypeChange]);
  // 언마운트 시 rAF 정리
  useEffect(() => {
    return () => stopTimer();
  }, []);

  // 📡 부모 상태 동기화 (사이드 이펙트로 분리)
  useEffect(() => {
    const sec = Math.ceil(remainingMs / 1000);
    setRemainingRestSeconds?.(sec);

    // 0초 도달 시 처리
    if (remainingMs === 0 && isRunning) {
      console.log("🔔 타이머 종료: 알림 전송 시도");
      setIsRunning(false);
      setRemainingRestSeconds?.(0);

      // 🔔 알림 전송 (포그라운드용)
      sendRestFinishedToRN("휴식 완료!", "다음 세트를 진행할 시간입니다.");

      // ⚠️ setIsResting(false)는 useSessionLogic에서 자동으로 처리됨
      // (라이브 액티비티 업데이트와 함께 실행되도록)
    }
  }, [remainingMs, isRunning, setRemainingRestSeconds, setIsResting]);

  // 📡 부모의 isResting 해제 시점 감시 (예: 위젯에서 스킵 클릭 시)
  useEffect(() => {
    if (isResting === false) {
      // 타이머가 돌고 있거나 화면이 열려있다면 강제로 닫고 리셋
      stopTimer();
      setRemainingMs(0);
      setInternalShowType("bar");
      setRemainingRestSeconds?.(0);
    }
  }, [isResting, setRemainingRestSeconds]);

  // 남은 시간 mm:ss 변환
  const formatTime = (ms: number) => {
    // 0.5초 미만으로 남으면 0초로 보여주기 (더 자연스러운 종료)
    const totalSeconds = ms < 500 ? 0 : Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
      2,
      "0",
    )}`;
  };

  const handleWrapperClick = () => {
    if (internalShowType === "bar") {
      changeShowType("full");
    }
  };

  return (
    <div
      ref={wrapperRef}
      onClick={handleWrapperClick}
      className="transition-all duration-500 ease-in-out"
    >
      {internalShowType === "bar" && (
        <div className="fixed bottom-1 left-1 right-1 backdrop-blur-xl bg-white/80 border border-slate-200/50 flex h-[80px] items-center justify-between px-5 z-[40] gap-[16px] rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.08)] animate-in slide-in-from-bottom-5 transition-all active:scale-95 cursor-pointer">
          <div
            className={`text-[16px] font-black h-[50px] w-[100px] rounded-2xl flex items-center justify-center transition-all duration-300 shadow-sm ${
              isRunning
                ? "bg-main text-white shadow-blue-200 ring-4 ring-blue-50"
                : "bg-slate-100 text-slate-400 border border-slate-100"
            }`}
          >
            {isRunning ? (
              formatTime(remainingMs)
            ) : (
              <Image
                src="/images/common/icon/access_alarm_24px.svg"
                width={22}
                height={22}
                alt="휴식"
                className="opacity-40"
                style={{ height: "auto" }}
              />
            )}
          </div>
          {isEditing ? (
            <button
              className={`flex-1 h-[50px] flex items-center justify-center rounded-2xl font-black text-[15px] shadow-sm transition-all ${
                hasChanges
                  ? "bg-main text-white shadow-blue-100 hover:shadow-md active:scale-95"
                  : "bg-gray-300 text-gray-500 cursor-not-allowed"
              }`}
              onClick={(e) => {
                e.stopPropagation();
                if (hasChanges) {
                  onSaveEdit?.();
                }
              }}
              disabled={!hasChanges}
            >
              수정 완료
            </button>
          ) : !isSessionStarted ? (
            <button
              className="flex-1 h-[50px] flex items-center justify-center rounded-2xl bg-main text-white font-black text-[15px] shadow-sm shadow-blue-100 hover:shadow-md transition-all active:scale-95"
              onClick={(e) => {
                e.stopPropagation();
                onStartWorkout?.();
              }}
            >
              운동 시작
            </button>
          ) : isRunning ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                stopTimer();
                setRemainingMs(0);
                setRemainingRestSeconds?.(0); // 📡 중앙 상태 초기화
                setIsResting?.(false);

                // 📡 라이브 액티비티 업데이트: 타이머 스킵 시
                if (
                  isSessionStarted &&
                  currentExerciseName &&
                  totalSets !== undefined &&
                  currentSetIndex !== undefined
                ) {
                  console.log("[LiveActivity] 🟠 Timer skipped");
                  liveActivityBridge.update({
                    exerciseName: currentExerciseName,
                    totalSets,
                    currentSet: currentSetIndex + 1,
                    currentReps: currentRep || 0,
                    currentWeight:
                      typeof currentWeight === "string"
                        ? parseFloat(currentWeight) || 0
                        : currentWeight || 0,
                    restEndTime: 0,
                    isResting: false,
                    totalTime: totalExerciseTimeInSeconds || 0,
                    planTotalSets: planTotalSets || 0,
                    planCompletedSets: planCompletedSets || 0,
                  });
                }
              }}
              className="flex-1 h-[50px] flex items-center justify-center rounded-2xl bg-slate-100 text-slate-600 font-bold text-[14px] hover:bg-slate-200 transition-all active:scale-95"
            >
              타이머 스킵
            </button>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onCompleteSet(currentExerciseId, currentExerciseSetId);
              }}
              className="flex-1 h-[50px] flex items-center justify-center rounded-2xl bg-main text-white font-black text-[15px] shadow-sm shadow-blue-100 hover:shadow-md transition-all active:scale-95"
            >
              현재 세트 완료
            </button>
          )}
        </div>
      )}

      <BottomSheet
        isOpen={internalShowType === "full"}
        onClose={() => changeShowType("bar")}
        hideHeader
        backdropClassName="backdrop-blur-none"
      >
        <div className="flex flex-col w-full h-[360px] justify-between items-center pt-2">
          {/* +/- 버튼 */}
          <div className="w-full flex justify-between px-4 mt-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                changeSeconds(-10);
              }}
              className="flex justify-center items-center px-4 h-10 bg-slate-50 text-slate-600 font-bold rounded-xl border border-slate-100 hover:bg-slate-100 transition-all active:scale-90"
            >
              -10s
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                changeSeconds(10);
              }}
              className="flex justify-center items-center px-4 h-10 bg-slate-50 text-slate-600 font-bold rounded-xl border border-slate-100 hover:bg-slate-100 transition-all active:scale-90"
            >
              +10s
            </button>
          </div>

          {/* 원형 프로그레스바 */}
          <div className="relative flex justify-center items-center">
            <div
              className="flex justify-center items-center rounded-full w-[180px] h-[180px]"
              style={{
                background: `conic-gradient(
                  #0ea5e9 ${(remainingMs / (totalMs || 1)) * 100}%,
                  #f1f5f9 ${(remainingMs / (totalMs || 1)) * 100}% 100%
                )`,
                boxShadow:
                  "inset 0 0 20px rgba(0,0,0,0.02), 0 10px 30px rgba(14, 165, 233, 0.1)",
              }}
            >
              <div className="rounded-full bg-white flex flex-col justify-center items-center w-[150px] h-[150px] shadow-inner">
                <span className="text-[40px] font-black text-slate-800 tracking-tighter tabular-nums drop-shadow-sm">
                  {formatTime(remainingMs)}
                </span>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest -mt-1">
                  RESTING
                </span>
              </div>
            </div>
          </div>

          {/* 리셋 및 컨트롤 버튼 */}
          <div className="w-full flex gap-2 px-4 pb-4">
            <button
              onClick={(e) => {
                e.stopPropagation();
                resetTimer();
              }}
              className="flex items-center justify-center rounded-2xl bg-slate-100 w-[60px] h-[52px] hover:bg-slate-200 transition-all active:scale-95 group"
            >
              <Image
                src="/images/common/icon/reset.svg"
                width={24}
                height={24}
                alt="리셋"
                className="opacity-60 group-hover:opacity-100 transition-opacity"
              />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (isRunning) {
                  pauseTimer();
                } else {
                  resumeTimer();
                }
              }}
              className={`w-[60px] h-[52px] flex items-center justify-center gap-2 rounded-2xl font-black text-[15px] transition-all active:scale-95 shadow-sm ${
                isRunning
                  ? "bg-amber-500 text-white shadow-amber-100"
                  : "bg-main text-white shadow-blue-100"
              }`}
            >
              {isRunning ? (
                <>
                  <Pause size={18} fill="currentColor" />
                </>
              ) : (
                <>
                  <Play size={18} fill="currentColor" />
                </>
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                stopTimer();
                setRemainingMs(0);
                setRemainingRestSeconds?.(0); // 📡 중앙 상태 초기화
                setIsResting?.(false);
                changeShowType("bar");

                // 📡 라이브 액티비티 업데이트: 타이머 스킵 시 (풀스크린)
                if (
                  isSessionStarted &&
                  currentExerciseName &&
                  totalSets !== undefined &&
                  currentSetIndex !== undefined
                ) {
                  console.log("[LiveActivity] 🟠 Timer skipped (fullscreen)");
                  liveActivityBridge.update({
                    exerciseName: currentExerciseName,
                    totalSets,
                    currentSet: currentSetIndex + 1,
                    currentReps: currentRep || 0,
                    currentWeight:
                      typeof currentWeight === "string"
                        ? parseFloat(currentWeight) || 0
                        : currentWeight || 0,
                    restEndTime: 0,
                    isResting: false,
                    totalTime: totalExerciseTimeInSeconds || 0,
                    planTotalSets: planTotalSets || 0,
                    planCompletedSets: planCompletedSets || 0,
                  });
                }
              }}
              className="flex-1 h-[52px] flex items-center justify-center rounded-2xl bg-[#eff6ff] text-main font-black text-[15px] border border-blue-50 hover:bg-main hover:text-white transition-all active:scale-95 shadow-sm shadow-blue-50"
            >
              타이머 스킵
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};

export default Timer;
