"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { PlanDetailDto } from "@/entities/plan";
import type { ActiveSessionDto } from "@/entities/session";
import {
  loadLocalSession,
  saveLocalSession,
  type LocalSessionExercise,
} from "@/entities/session";
import {
  ExerciseCard,
  type ClientSet,
  type ClientExercise,
  ExerciseList,
  type Exercise,
  useGetExercises,
  ExerciseHistoryBottomSheet,
} from "@/entities/exercise";
import { Timer } from "@/entities/exercise";
import { ConfirmModal, Header, Modal } from "@/shared";
import { formatTime, useNetworkStatus } from "@/shared";
import { PlusCircle, Trash2, Search, BookOpen } from "lucide-react";
import { useToast } from "@/shared/ui";
import { useDisablePullToRefresh } from "@/shared/hooks/useDisablePullToRefresh";
import { postMessageToNative } from "@/shared/utils/webview-bridge";
import { motion, Reorder, useDragControls } from "framer-motion";

import { usePlanLogic } from "../model/usePlanLogic";
import { useSessionLogic } from "../model/useSessionLogic";
import { CreateExerciseModal } from "@/features/exercise/create-exercise/ui/CreateExerciseModal";

// Long Press를 지원하는 Reorderable Exercise Item
function ReorderableExerciseItem({
  exercise,
  exerciseSets,
  isCurrent,
  isEditing,
  isSessionStarted,
  currentExerciseId,
  currentExerciseSetId,
  expandTrigger,
  isDragging,
  setIsDragging,
  draggedExerciseIdRef,
  setCurrentExerciseId,
  exerciseRefs,
  handleExerciseClick,
  handleOpenHistory,
  toggleSetCompletion,
  handleAddSetsCombined,
  handleUpdateSet,
  handleSaveSet,
  handleDeleteSetCombined,
  handleDeleteExerciseCombined,
  handleUpdateDefault,
  setIsEditing,
}: Readonly<{
  exercise: ClientExercise;
  exerciseSets: ClientSet[];
  isCurrent: boolean;
  isEditing: boolean;
  isSessionStarted: boolean;
  currentExerciseId: number;
  currentExerciseSetId: number | null;
  expandTrigger: number;
  isDragging: boolean;
  setIsDragging: (v: boolean) => void;
  draggedExerciseIdRef: { current: number };
  setCurrentExerciseId: (id: number) => void;
  exerciseRefs: { current: Map<number | string, HTMLElement> };
  handleExerciseClick: (id: number) => void;
  handleOpenHistory: (id: number) => void;
  toggleSetCompletion: (exerciseId: number, set: ClientSet) => void;
  handleAddSetsCombined: (id: number) => void;
  handleUpdateSet: (
    exerciseId: number,
    setId: number,
    values: { weight: number; reps: number },
  ) => void;
  handleSaveSet: (exerciseId: number, setId: number) => void;
  handleDeleteSetCombined: (
    exerciseId: number | string,
    setId: number | string,
  ) => void;
  handleDeleteExerciseCombined: (id: number) => void;
  handleUpdateDefault: (
    sessionExerciseId: number,
    weight: number,
    reps: number,
  ) => void;
  setIsEditing: React.Dispatch<React.SetStateAction<boolean>>;
}>) {
  const dragControls = useDragControls();
  const isDraggableMode = isEditing || isSessionStarted;
  const wasDraggedRef = useRef(false);

  const handleDragEnd = () => {
    wasDraggedRef.current = true;
    if (typeof window !== "undefined" && window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(
        JSON.stringify({ type: "DRAG_END" }),
      );
    }
    if (draggedExerciseIdRef.current !== -1) {
      setCurrentExerciseId(draggedExerciseIdRef.current);
    }
    setTimeout(() => {
      setIsDragging(false);
      draggedExerciseIdRef.current = -1;
    }, 300);
    setTimeout(() => {
      wasDraggedRef.current = false;
    }, 400);
  };

  return (
    <Reorder.Item
      key={exercise.sessionExerciseId}
      value={exercise}
      dragListener={false}
      dragControls={dragControls}
      dragPropagation={false}
      onDragStart={() => {
        wasDraggedRef.current = true;
        if (typeof window !== "undefined" && window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(
            JSON.stringify({ type: "DRAG_START" }),
          );
        }
        setIsDragging(true);
        draggedExerciseIdRef.current = exercise.sessionExerciseId;
        setCurrentExerciseId(exercise.sessionExerciseId);
      }}
      onDragEnd={handleDragEnd}
      className="w-full rounded-[24px]"
      style={{
        transform: "translateZ(0)",
        backfaceVisibility: "hidden" as const,
      }}
      dragTransition={{
        power: 0.1,
        timeConstant: 100,
      }}
      whileDrag={{
        scale: 1.015,
        zIndex: 999,
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.1)",
      }}
      ref={(el: HTMLElement | null) => {
        if (el) exerciseRefs.current.set(exercise.sessionExerciseId, el);
      }}
    >
      <ExerciseCard
        dragControls={dragControls}
        isDraggableMode={isDraggableMode}
        exercise={exercise}
        sets={exerciseSets}
        isCurrent={isCurrent}
        isEditing={isEditing}
        isSessionStarted={isSessionStarted}
        currentExerciseId={currentExerciseId}
        currentExerciseSetId={currentExerciseSetId ?? 0}
        onClickExercise={handleExerciseClick}
        onClickHistory={handleOpenHistory}
        onClickSetCheckBtn={toggleSetCompletion}
        addSets={handleAddSetsCombined}
        onUpdateSet={handleUpdateSet}
        onSaveSet={handleSaveSet}
        onDeleteSet={handleDeleteSetCombined}
        onDeleteExercise={handleDeleteExerciseCombined}
        onUpdateDefault={handleUpdateDefault}
        onToggleEdit={() => setIsEditing((prev: boolean) => !prev)}
        expandTrigger={expandTrigger}
        isDragging={isDragging}
        wasDraggedRef={wasDraggedRef}
      />
    </Reorder.Item>
  );
}

// ... imports

export default function PlanClient({
  initialPlanDetail,
  initialExercises,
}: {
  initialPlanDetail: PlanDetailDto | ActiveSessionDto;
  initialExercises: ClientExercise[];
}) {
  // 🔒 PlanClient 페이지 전체 당겨서 새로고침 100% 상시 전면 차단 (성능 소모 0% Event-Driven)
  useDisablePullToRefresh();

  const disablePTR = React.useCallback(() => {
    postMessageToNative("SCROLL_POSITION", { isAtTop: false });
    postMessageToNative("MODAL_STATE", { isOpen: true });
  }, []);

  const TIMER_HEIGHT = 375;
  const router = useRouter();
  const { showToast } = useToast();

  const {
    exercises,
    setExercises,
    sessionId,
    isSessionStarted,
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
  } = useSessionLogic(initialPlanDetail, initialExercises);

  // 네트워크 상태 확인
  const isOnline = useNetworkStatus();

  // ✅ Custom Hooks 사용
  const {
    isEditing,
    isUpdating,
    editedTitle,
    setEditedTitle,
    editedDescription,
    setEditedDescription,
    handleUpdatePlan,
    toggleEditMode,
    setIsEditing,
    handleAddExerciseToPlan,
    handleAddSetToPlan,
    handleDeleteSetFromPlan,
    handleDeleteExerciseFromPlan,
  } = usePlanLogic(initialPlanDetail, setExercises);

  const [isExerciseSelectorOpen, setIsExerciseSelectorOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDescriptionTooltipOpen, setIsDescriptionTooltipOpen] =
    useState(false);
  const [historyExerciseId, setHistoryExerciseId] = useState<number | null>(
    null,
  );
  const { data: availableExercises = [] } = useGetExercises();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBodyParts, setSelectedBodyParts] = useState<string[]>([
    "전체",
  ]);
  const [shouldSyncToPlan, setShouldSyncToPlan] = useState(true);
  const initialExercisesRef = useRef<ClientExercise[]>(initialExercises);
  const draggedExerciseIdRef = useRef<number>(-1);

  const handleOpenHistory = (exerciseId: number) => {
    setHistoryExerciseId(exerciseId);
    setIsHistoryOpen(true);
  };

  // 수정 모드에서 초기값과 현재값 비교하여 변경 여부 확인
  const hasChanges = React.useMemo(() => {
    if (!isEditing) return false;
    const initialTitle = (initialPlanDetail as PlanDetailDto)?.title || "";
    const initialDesc = (initialPlanDetail as PlanDetailDto)?.description || "";

    const isExercisesChanged =
      JSON.stringify(initialExercisesRef.current) !== JSON.stringify(exercises);
    const isTitleChanged = editedTitle.trim() !== initialTitle.trim();
    const isDescChanged = editedDescription.trim() !== initialDesc.trim();

    return isExercisesChanged || isTitleChanged || isDescChanged;
  }, [isEditing, exercises, editedTitle, editedDescription, initialPlanDetail]);

  // 필터링된 운동 목록
  const filteredExercises = availableExercises.filter((exercise) => {
    const matchesSearch =
      exercise.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exercise.nameEn?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBodyPart =
      selectedBodyParts.includes("전체") ||
      selectedBodyParts.includes(exercise.bodyPart);
    return matchesSearch && matchesBodyPart;
  });

  const handleToggleBodyPart = (bodyPart: string) => {
    setSelectedBodyParts((prev) => {
      if (bodyPart === "전체") return ["전체"];

      const newParts = prev.filter((p) => p !== "전체");
      if (newParts.includes(bodyPart)) {
        const filtered = newParts.filter((p) => p !== bodyPart);
        return filtered.length === 0 ? ["전체"] : filtered;
      }
      return [...newParts, bodyPart];
    });
  };

  // 사용 가능한 bodyPart 목록 추출
  const availableBodyParts = [
    "전체",
    ...Array.from(new Set(availableExercises.map((ex) => ex.bodyPart))).sort(
      (a, b) => a.localeCompare(b),
    ),
  ];

  const handleExerciseSelect = (exercise: Exercise) => {
    if (isSessionStarted) {
      handleAddExercise(exercise, shouldSyncToPlan);
      showToast(`${exercise.name}이(가) 추가되었습니다`, "success");
    } else {
      handleAddExerciseToPlan(exercise, exercises.length);
      showToast(`${exercise.name}이(가) 추가되었습니다`, "success");
    }
    setIsExerciseSelectorOpen(false);
    // 모달 닫을 때 검색 및 필터 초기화
    setSearchQuery("");
    setSelectedBodyParts(["전체"]);
    setShouldSyncToPlan(true);
  };

  const handleCreateSuccess = (newExercise: Exercise) => {
    handleExerciseSelect(newExercise);
  };

  const handleAddSetsCombined = (exerciseId: number) => {
    if (isSessionStarted) {
      addSets(exerciseId);
    } else {
      handleAddSetToPlan(exerciseId);
    }
  };

  const handleDeleteSetCombined = (
    exerciseId: number | string,
    setId: number | string,
  ) => {
    if (isSessionStarted) {
      handleDeleteSet(Number(exerciseId), Number(setId));
    } else {
      handleDeleteSetFromPlan(Number(exerciseId), Number(setId));
    }
  };

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [exerciseToDelete, setExerciseToDelete] = useState<number | null>(null);

  const handleDeleteExerciseCombined = (exerciseId: number) => {
    setExerciseToDelete(exerciseId);
    setIsDeleteConfirmOpen(true);
  };

  const confirmDeleteExercise = () => {
    if (exerciseToDelete === null) return;
    if (isSessionStarted) {
      handleDeleteExercise(exerciseToDelete);
    } else {
      handleDeleteExerciseFromPlan(exerciseToDelete);
    }
    showToast("운동이 삭제되었습니다.", "success");
    setIsDeleteConfirmOpen(false);
    setExerciseToDelete(null);
  };

  // UI 상태 관리
  const [showType, setShowType] = useState<"bar" | "full">("bar");

  const handleShowTypeChange = React.useCallback((newType: "bar" | "full") => {
    setShowType(newType);
  }, []);
  const [isEndConfirmOpen, setIsEndConfirmOpen] = useState(false);
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);
  const [isEndConfirmLoading, setIsEndConfirmLoading] = useState(false);
  const [completeAllSetsOnEnd, setCompleteAllSetsOnEnd] = useState(false);
  const [expandTrigger, setExpandTrigger] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const hasIncompleteSets = React.useMemo(() => {
    return exercises.some((ex) =>
      ex.sets.some((set) => set.status !== "COMPLETED"),
    );
  }, [exercises]);

  const exerciseRefs = useRef<Map<number | string, HTMLElement>>(new Map());
  const wrapperRef = useRef<HTMLDivElement>(null);

  const scrollToExercise = React.useCallback((id: number) => {
    if (id === -1) return;

    const scrollToTarget = () => {
      const el = exerciseRefs.current.get(id);
      if (!el) return;

      if (wrapperRef.current) {
        const targetTop = Math.max(0, el.offsetTop - 72);
        wrapperRef.current.scrollTo({
          top: targetTop,
          behavior: "smooth",
        });
      } else {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };

    // 1차 프레임 스크롤
    requestAnimationFrame(scrollToTarget);

    // 2차 카드가 펼쳐지고 난 후(180ms) 정밀 2차 좌표 보정 스크롤
    setTimeout(scrollToTarget, 300);
  }, []);

  // ✅ View Helper Logic
  const handleExerciseClick = React.useCallback(
    (id: number) => {
      if (isDragging) return; // 드래그 중에는 클릭 무시
      setCurrentExerciseId(id);
      scrollToExercise(id);
    },
    [setCurrentExerciseId, isDragging, scrollToExercise],
  );

  const nextExercise = (exerciseId: number) => {
    const currentIndex = exercises.findIndex(
      (item) => item.sessionExerciseId === exerciseId,
    );
    if (currentIndex !== -1 && currentIndex + 1 < exercises.length) {
      const nextExerciseId = exercises[currentIndex + 1].sessionExerciseId;
      setCurrentExerciseId(nextExerciseId);
    }
  };

  // 현재 운동이 바뀌면 해당 위치로 스무스하게 스크롤
  useEffect(() => {
    if (currentExerciseId !== -1) {
      scrollToExercise(currentExerciseId);
    }
  }, [currentExerciseId, scrollToExercise]);

  const handleCompleteCurrentSetFromTimer = async (
    sessionExerciseId: number,
    sessionSetId: number,
  ) => {
    const exercise = exercises.find(
      (ex) => ex.sessionExerciseId === sessionExerciseId,
    );
    if (!exercise) return;

    const set = (exercise.sets ?? []).find(
      (s: ClientSet) => s.id === sessionSetId,
    );
    if (!set) return;
    // 완료 전 현재 카드가 닫혀있다면 강제로 열기 위해 트리거 발생
    setExpandTrigger((prev) => prev + 1);

    await toggleSetCompletion(Number(sessionExerciseId), set);
  };

  // 💡 라이브 액티비티 위젯 버튼 액션 리스너
  useEffect(() => {
    const handleMessage = (event: any) => {
      try {
        const message =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (message.type === "LIVE_ACTIVITY_ACTION") {
          if (message.action === "COMPLETE") {
            if (currentExerciseId !== -1 && currentExerciseSetId !== -1) {
              handleCompleteCurrentSetFromTimer(
                currentExerciseId,
                currentExerciseSetId,
              );
            }
          } else if (message.action === "SKIP") {
            // 📡 widget-action 커스텀 이벤트 발생 → useSessionLogic의 핸들러가 라이브 액티비티 업데이트 포함하여 처리
            window.dispatchEvent(
              new CustomEvent("widget-action", { detail: "skip" }),
            );
            handleShowTypeChange("bar"); // 📏 레이아웃 높이 복구
          }
        }
      } catch (e) {
        // ignore
      }
    };

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [currentExerciseId, currentExerciseSetId, exercises, nextExercise]);

  const [allCompletedTriggered, setAllCompletedTriggered] = useState(false);

  useEffect(() => {
    if (!isSessionStarted || exercises.length === 0) return;

    const isAllCompleted = exercises.every((ex) =>
      ex.sets.every((set) => set.status === "COMPLETED"),
    );

    if (isAllCompleted && !allCompletedTriggered) {
      setAllCompletedTriggered(true);
      setIsEndConfirmOpen(true);
    } else if (!isAllCompleted && allCompletedTriggered) {
      setAllCompletedTriggered(false);
    }
  }, [exercises, isSessionStarted, allCompletedTriggered]);

  const handleEditButtonClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isEditing) {
      // 수정 취소: 초기값으로 복원
      setExercises(initialExercisesRef.current);
      toggleEditMode();
    } else {
      toggleEditMode();
      // 수정 모드 진입 시 현재 상태를 초기값으로 저장
      initialExercisesRef.current = exercises;
    }
  };

  const handleSaveEdit = () => {
    // 유효성 검사: 맨몸 운동이 아닌 경우 무게가 0이면 경고
    for (const ex of exercises) {
      const isBodyweight = ex.equipment?.toLowerCase() === "bodyweight";
      if (!isBodyweight) {
        const hasZeroWeightSet = ex.sets.some((set) => set.targetWeight <= 0);
        if (hasZeroWeightSet) {
          showToast(
            `${ex.exerciseName}의 모든 세트에 무게를 입력해주세요.`,
            "error",
          );
          return;
        }
      }
    }

    if (hasChanges) {
      handleUpdatePlan(exercises, showToast);
      // 수정 완료 후 초기값 업데이트
      initialExercisesRef.current = exercises;
    }
  };

  const handleConfirmEndWorkout = async () => {
    setIsEndConfirmLoading(true);
    try {
      if (completeAllSetsOnEnd) {
        // 1. 로컬 저장소 업데이트
        const localSession = loadLocalSession();
        if (localSession) {
          localSession.exercises = localSession.exercises.map((ex) => {
            if (ex.isDeleted) return ex;
            return {
              ...ex,
              sets: ex.sets.map((set) => {
                if (set.isDeleted) return set;
                if (set.status !== "COMPLETED") {
                  return {
                    ...set,
                    status: "COMPLETED" as const,
                    reps: set.reps || set.targetReps || 0,
                    weight: set.weight || set.targetWeight || 0,
                    completedAt: new Date().toISOString(),
                  };
                }
                return set;
              }),
            };
          });
          saveLocalSession(localSession);
        }
      }

      const result = await handleSave();
      if (result?.sessionData) {
        // sync API 응답을 sessionStorage에 저장
        sessionStorage.setItem(
          "completedSession",
          JSON.stringify(result.sessionData),
        );
        // ✅ router.replace 사용 (히스토리에서 플랜 페이지 제거)
        router.replace(
          `/workout/sessions/${result.sessionData.id}/complete?from=session`,
        );
      } else {
        // sessionData가 없으면 프로그램 페이지로
        router.replace("/workout/programs");
      }
      setIsEndConfirmOpen(false);
      setCompleteAllSetsOnEnd(false);
    } catch (e) {
      console.error("세션 완료 실패", e);
      alert("운동 종료에 실패했습니다.");
    } finally {
      setIsEndConfirmLoading(false);
    }
  };

  const handleDiscardWorkout = async () => {
    setIsEndConfirmLoading(true);
    try {
      await handleDiscard();
      showToast("운동 기록이 삭제되었습니다.", "success");
      setIsEndConfirmOpen(false);
      router.replace("/workout/programs");
    } catch (e) {
      console.error("세션 삭제 실패", e);
      alert("운동 삭제에 실패했습니다.");
    } finally {
      setIsEndConfirmLoading(false);
    }
  };

  const totalVolume = exercises.reduce((acc, ex) => {
    return (
      acc +
      (ex.sets ?? []).reduce((setAcc, set) => {
        if (set.status === "COMPLETED") {
          return setAcc + (Number(set.reps) || 0) * (Number(set.weight) || 0);
        }
        return setAcc;
      }, 0)
    );
  }, 0);

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Header
        showBackButton={true}
        title={
          isEditing ? (
            <input
              type="text"
              value={editedTitle}
              onChange={(e) => setEditedTitle(e.target.value)}
              placeholder="플랜 제목 입력"
              className="w-full px-2.5 py-1 text-xs sm:text-sm font-black text-slate-900 bg-slate-100 border border-slate-300 rounded-lg outline-none focus:border-main focus:bg-white transition-all text-center"
            />
          ) : (
            (initialPlanDetail as PlanDetailDto).title
          )
        }
        className="backdrop-blur-md bg-white/70 sticky top-0 z-50 border-b border-slate-200/50"
        leftContent={
          !isSessionStarted && !isEditing ? (
            <div className="flex items-center bg-slate-100/90 p-0.5 rounded-xl border border-slate-200/60 select-none">
              <button
                type="button"
                className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-white text-main shadow-xs cursor-default"
              >
                상세
              </button>
              <button
                type="button"
                onClick={() => {
                  const params = new URLSearchParams(window.location.search);
                  params.set("mode", "simple");
                  router.replace(
                    `${window.location.pathname}?${params.toString()}`,
                  );
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-slate-800 active:scale-95 transition-all"
              >
                간단
              </button>
            </div>
          ) : null
        }
      >
        <div className="flex items-center gap-1.5">
          {!isSessionStarted && !isEditing && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDescriptionTooltipOpen((prev) => !prev)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all active:scale-95 border border-slate-200/60 shadow-2xs"
                title="플랜 설명 보기"
              >
                <BookOpen size={16} className="text-slate-700" />
              </button>

              {isDescriptionTooltipOpen && (
                <>
                  {/* 배경 터치 시 닫기 overlay */}
                  <div
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setIsDescriptionTooltipOpen(false)}
                  />

                  {/* 툴팁 팝오버 카드 */}
                  <div className="absolute right-0 top-full mt-2 w-72 p-3.5 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 z-50 animate-in fade-in zoom-in-95 duration-150 text-left">
                    {/* 말풍선 화살표 */}
                    <div className="absolute -top-1.5 right-3 w-3 h-3 bg-white border-t border-l border-slate-200/80 rotate-45" />

                    <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-slate-100">
                      <span className="text-[11px] font-black text-slate-500 flex items-center gap-1">
                        <BookOpen size={12} className="text-main" />
                        설명
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsDescriptionTooltipOpen(false)}
                        className="text-[10px] font-bold text-slate-400 hover:text-slate-600 px-1 py-0.5"
                      >
                        닫기
                      </button>
                    </div>

                    <p className="text-xs font-semibold text-slate-700 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto scrollbar-hide">
                      {(initialPlanDetail as PlanDetailDto)?.description ||
                        editedDescription ||
                        "등록된 플랜 설명이 없습니다."}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}
          {isSessionStarted ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsEndConfirmOpen(true);
              }}
              className="flex items-center justify-center bg-red-50 hover:bg-red-100 text-red-500 px-3.5 h-[36px] rounded-xl font-bold text-[13px] transition-all active:scale-95 whitespace-nowrap"
            >
              운동 종료
            </button>
          ) : (initialPlanDetail as PlanDetailDto)?.programType ===
            "POPULAR" ? null : (
            <button
              onClick={handleEditButtonClick}
              disabled={isUpdating}
              className={`flex items-center justify-center px-3.5 h-[36px] rounded-xl font-black text-[13px] transition-all shadow-sm whitespace-nowrap ${
                isEditing
                  ? "bg-red-50 text-red-500 shadow-red-100 hover:bg-red-100 active:scale-95"
                  : "bg-main text-white shadow-blue-100 hover:shadow-md active:scale-95"
              }`}
            >
              {isUpdating ? "저장 중..." : isEditing ? "수정 취소" : "수정"}
            </button>
          )}
        </div>
      </Header>

      {/* 오프라인 배너 */}
      {!isOnline && isSessionStarted && (
        <div className="fixed top-[74px] left-1/2 -translate-x-1/2 z-[45] w-[calc(100%-32px)] max-w-xl">
          <div className="bg-red-50 border border-red-100 px-4 py-2.5 rounded-2xl shadow-sm flex items-center justify-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-xs font-bold text-red-600">
              오프라인 상태입니다. 기록은 로컬에 저장됩니다.
            </span>
          </div>
        </div>
      )}

      {/* 총 운동 시간 FAB (Draggable) */}
      {isSessionStarted && (
        <motion.div
          drag
          dragConstraints={{ left: -300, right: 0, top: 0, bottom: 600 }}
          dragElastic={0.1}
          dragMomentum={false}
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-[78px] right-5 z-[45] cursor-grab active:cursor-grabbing touch-none"
        >
          <div className="bg-white/80 backdrop-blur-xl border border-white/40 px-4 py-2 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] flex flex-col items-center min-w-[90px] select-none">
            <span className="text-[9px] text-slate-400 font-bold leading-none mb-1 tracking-tight">
              TOTAL TIME
            </span>
            <span className="text-[16px] font-black text-main leading-none tabular-nums tracking-tight">
              {formatTime(totalExerciseMs)}
            </span>
            <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-br from-main/5 to-transparent -z-10" />
          </div>
        </motion.div>
      )}
      <div
        ref={wrapperRef}
        onPointerDown={disablePTR}
        onTouchStart={disablePTR}
        onScroll={disablePTR}
        className="overflow-y-auto px-4 pt-4 pb-36 scroll-smooth scrollbar-hide"
        style={{
          height: `calc(100vh - 60px - ${
            isResting && showType === "full" ? TIMER_HEIGHT : 0
          }px)`,
        }}
      >
        {isEditing && (
          <div className="mb-4 bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-col gap-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <BookOpen size={14} className="text-main" />
              설명
            </label>
            <textarea
              value={editedDescription}
              onChange={(e) => setEditedDescription(e.target.value)}
              placeholder="플랜에 대한 설명을 입력해 주세요."
              rows={3}
              className="w-full text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200/80 rounded-xl p-3 outline-none focus:border-main focus:bg-white transition-all resize-none"
            />
          </div>
        )}
        <Reorder.Group
          axis="y"
          values={exercises}
          onReorder={(newOrder) => {
            if (isEditing || isSessionStarted) {
              // 순서가 바뀐 운동들의 orderIndex를 업데이트
              const updatedExercises = newOrder.map((exercise, index) => ({
                ...exercise,
                orderIndex: index,
              }));
              setExercises(updatedExercises);

              // 세션 모드일 때는 로컬 스토리지도 업데이트
              if (isSessionStarted) {
                const localSession = loadLocalSession();
                if (localSession) {
                  // 새로운 순서로 exercises 배열 재정렬
                  const reorderedLocalExercises = updatedExercises
                    .map((ex) => {
                      return localSession.exercises.find(
                        (localExercise) =>
                          localExercise.sessionExerciseId ===
                          ex.sessionExerciseId,
                      );
                    })
                    .filter(
                      (ex): ex is LocalSessionExercise => ex !== undefined,
                    );
                  localSession.exercises = reorderedLocalExercises;
                  saveLocalSession(localSession);
                }
              }
            }
          }}
          className="flex flex-col gap-[14px] pb-4 max-w-2xl mx-auto"
        >
          {exercises.map((exercise, index) => {
            const exerciseSets = exercise.sets ?? [];
            return (
              <ReorderableExerciseItem
                key={exercise.sessionExerciseId}
                exercise={exercise}
                exerciseSets={exerciseSets}
                isCurrent={exercise.sessionExerciseId === currentExerciseId}
                isEditing={isEditing}
                isSessionStarted={isSessionStarted}
                currentExerciseId={currentExerciseId}
                currentExerciseSetId={currentExerciseSetId}
                expandTrigger={expandTrigger}
                isDragging={isDragging}
                setIsDragging={setIsDragging}
                draggedExerciseIdRef={draggedExerciseIdRef}
                setCurrentExerciseId={setCurrentExerciseId}
                exerciseRefs={exerciseRefs}
                handleExerciseClick={handleExerciseClick}
                handleOpenHistory={handleOpenHistory}
                toggleSetCompletion={toggleSetCompletion}
                handleAddSetsCombined={handleAddSetsCombined}
                handleUpdateSet={handleUpdateSet}
                handleSaveSet={handleSaveSet}
                handleDeleteSetCombined={handleDeleteSetCombined}
                handleDeleteExerciseCombined={handleDeleteExerciseCombined}
                handleUpdateDefault={handleUpdateDefault}
                setIsEditing={setIsEditing}
              />
            );
          })}
        </Reorder.Group>

        {!(initialPlanDetail as PlanDetailDto)?.programType &&
        (isSessionStarted || isEditing) ? (
          <button
            onClick={() => setIsExerciseSelectorOpen(true)}
            className="w-full py-4 mb-[110px] border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center gap-2 text-slate-500 font-bold hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-95"
          >
            <PlusCircle size={20} />
            운동 추가하기
          </button>
        ) : (
          (initialPlanDetail as PlanDetailDto)?.programType !== "POPULAR" &&
          (isSessionStarted || isEditing) && (
            <button
              onClick={() => setIsExerciseSelectorOpen(true)}
              className="w-full py-4 mb-[110px] border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center gap-2 text-slate-500 font-bold hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-95"
            >
              <PlusCircle size={20} />
              운동 추가하기
            </button>
          )
        )}

        {(() => {
          const localSession = loadLocalSession();
          const hasActiveSession = localSession?.status === "IN_PROGRESS";
          const shouldShowTimer = !hasActiveSession || isCurrentPlanSession;

          if (!shouldShowTimer) return null;

          const currentEx = exercises.find(
            (ex) => ex.sessionExerciseId === currentExerciseId,
          );
          const cSetIndex =
            currentEx?.sets.findIndex((s) => s.id === currentExerciseSetId) ??
            0;
          const currentSet =
            currentEx?.sets[cSetIndex < 0 ? 0 : cSetIndex] ||
            currentEx?.sets[0];

          // 전체 플랜 진행률 계산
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

          return (
            <Timer
              startTrigger={startTrigger}
              restSeconds={currentEx?.restSeconds || 60}
              nextExercise={nextExercise}
              showType={showType}
              onShowTypeChange={handleShowTypeChange}
              onCompleteSet={handleCompleteCurrentSetFromTimer}
              currentExerciseId={currentExerciseId}
              currentExerciseSetId={currentExerciseSetId}
              onStartWorkout={handleStartWorkout}
              isSessionStarted={isSessionStarted}
              // 라이브 액티비티 연동용 props
              currentExerciseName={currentEx?.exerciseName}
              totalSets={currentEx?.sets.length}
              currentSetIndex={cSetIndex}
              currentRep={currentSet?.reps || currentSet?.targetReps || 0}
              currentWeight={
                currentEx?.equipment?.toLowerCase() === "bodyweight" &&
                (currentSet?.weight || currentSet?.targetWeight || 0) === 0
                  ? "BW"
                  : `${currentSet?.weight || currentSet?.targetWeight || 0}kg`
              }
              totalExerciseTimeInSeconds={Math.floor(totalExerciseMs / 1000)}
              setIsResting={setIsResting}
              isResting={isResting}
              setRemainingRestSeconds={setRemainingRestSeconds}
              currentRemainingSeconds={remainingRestSeconds}
              planTotalSets={planTotalSets}
              planCompletedSets={planCompletedSets}
              isEditing={isEditing}
              onSaveEdit={handleSaveEdit}
              hasChanges={hasChanges}
            />
          );
        })()}
      </div>

      <ConfirmModal
        isOpen={isEndConfirmOpen}
        title="운동 종료"
        description={
          <div className="flex flex-col gap-4">
            <p className="text-slate-600">운동을 종료하고 기록을 저장할까요?</p>
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="flex flex-col gap-1 text-center">
                <span className="text-[12px] text-slate-400 font-bold uppercase tracking-wider">
                  총 운동 시간
                </span>
                <span className="text-[16px] text-slate-700 font-black">
                  {formatTime(totalExerciseMs)}
                </span>
              </div>
              <div className="flex flex-col gap-1 text-center">
                <span className="text-[12px] text-slate-400 font-bold uppercase tracking-wider">
                  총 볼륨 (kg)
                </span>
                <span className="text-[16px] text-slate-700 font-black">
                  {totalVolume.toLocaleString()} kg
                </span>
              </div>
            </div>

            {hasIncompleteSets && (
              <div
                onClick={() => setCompleteAllSetsOnEnd(!completeAllSetsOnEnd)}
                className="flex items-center justify-between mt-1 p-4 hover:bg-slate-100/70 rounded-2xl border border-slate-100/80 transition-all duration-300 cursor-pointer"
              >
                <div className="flex flex-col text-left select-none">
                  <span className="text-[14px] font-black text-slate-700">
                    세트 전체 완료
                  </span>
                </div>
                <button
                  type="button"
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none ${
                    completeAllSetsOnEnd
                      ? "bg-main animate-pulse-subtle"
                      : "bg-slate-200"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-300 ${
                      completeAllSetsOnEnd ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            )}
          </div>
        }
        confirmText="기록 저장"
        cancelText={<Trash2 size={20} className="mx-auto" />}
        onConfirm={handleConfirmEndWorkout}
        onCancel={() => {
          setIsEndConfirmOpen(false);
          setIsDiscardConfirmOpen(true);
          setCompleteAllSetsOnEnd(false);
        }}
        onClose={() => {
          setIsEndConfirmOpen(false);
          setCompleteAllSetsOnEnd(false);
        }}
        flexRatio={[2, 8]}
        isLoading={isEndConfirmLoading}
      />
      <ConfirmModal
        isOpen={isDiscardConfirmOpen}
        onClose={() => setIsDiscardConfirmOpen(false)}
        onConfirm={handleDiscardWorkout}
        title="운동 기록 삭제"
        description="정말로 이 운동 기록을 삭제하시겠습니까? 데이터가 모두 사라집니다."
        confirmText="삭제"
        isDanger={true}
        isLoading={isEndConfirmLoading}
      />
      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        onClose={() => {
          setIsDeleteConfirmOpen(false);
          setExerciseToDelete(null);
        }}
        onConfirm={confirmDeleteExercise}
        title="운동 삭제"
        description="이 운동을 삭제하시겠습니까? 등록된 모든 세트 기록이 사라집니다."
        confirmText="삭제"
        isDanger={true}
      />
      <Modal
        isOpen={isExerciseSelectorOpen}
        onClose={() => {
          setIsExerciseSelectorOpen(false);
          setSearchQuery("");
          setSelectedBodyParts(["전체"]);
        }}
        title="운동 선택"
      >
        <div className="flex flex-col gap-3">
          {/* 플랜에도 반영하기 (세션 시작 중일 때만 표시) */}
          {isSessionStarted && (
            <div className="flex items-center justify-between bg-slate-50 px-4 py-3 rounded-xl border border-slate-100/60 mb-1">
              <span className="text-xs font-bold text-slate-700">
                선택한 운동을 플랜에도 반영하기
              </span>
              <button
                type="button"
                onClick={() => setShouldSyncToPlan(!shouldSyncToPlan)}
                className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-300 ${
                  shouldSyncToPlan
                    ? "bg-main justify-end"
                    : "bg-slate-300 justify-start"
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-sm" />
              </button>
            </div>
          )}

          {/* 검색 입력 */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="운동 이름으로 검색"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-main focus:border-transparent"
            />
          </div>

          {/* 부위 필터 */}
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {availableBodyParts.map((bodyPart) => (
              <button
                key={bodyPart}
                onClick={() => handleToggleBodyPart(bodyPart)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                  selectedBodyParts.includes(bodyPart)
                    ? "bg-main text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {bodyPart}
              </button>
            ))}
          </div>

          {/* 운동 목록 */}
          <div className="h-[50vh] overflow-y-auto pr-2 scrollbar-hide">
            {filteredExercises.length > 0 ? (
              <ExerciseList
                exercises={filteredExercises}
                onSelect={handleExerciseSelect}
                onCreateCustom={() => setIsCreateModalOpen(true)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Search className="w-12 h-12 mb-3" />
                <p className="text-sm">검색 결과가 없습니다</p>
              </div>
            )}
          </div>
        </div>
      </Modal>
      {/* 운동 히스토리 바텀시트 */}
      <ExerciseHistoryBottomSheet
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        exerciseId={historyExerciseId}
      />
      {/* 운동 직접 추가 모달 */}
      <CreateExerciseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />
    </div>
  );
}
