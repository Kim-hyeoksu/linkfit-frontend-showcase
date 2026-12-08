"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Check,
  Edit2,
  Plus,
  Minus,
  ChevronDown,
  Trash2,
  MoreVertical,
  History,
  Dumbbell,
  GripVertical,
} from "lucide-react";
import type { ClientSet, ClientExercise } from "../model/types";
import type { DragControls } from "framer-motion";

interface ExerciseProps {
  exercise: ClientExercise;
  sets: ClientSet[];
  isCurrent?: boolean;
  isEditing?: boolean;
  currentExerciseId: number;
  currentExerciseSetId: number;
  onClickExercise: (sessionExerciseId: number) => void;
  addSets: (sessionExerciseId: number) => void;
  onClickSetCheckBtn: (sessionExerciseId: number, set: ClientSet) => void;
  onUpdateSet: (
    sessionExerciseId: number,
    setId: number,
    values: { weight: number; reps: number },
  ) => void;
  onDeleteSet: (sessionExerciseId: number, setId: number) => void;
  onDeleteExercise: (sessionExerciseId: number) => void;
  onToggleEdit?: () => void;
  isSessionStarted?: boolean;
  onSaveSet?: (sessionExerciseId: number, setId: number) => void;
  onUpdateDefault?: (
    sessionExerciseId: number,
    weight: number,
    reps: number,
  ) => void;
  expandTrigger?: number;
  onClickHistory?: (exerciseId: number) => void;
  isDragging?: boolean;
  dragControls?: DragControls;
  isDraggableMode?: boolean;
  wasDraggedRef?: React.RefObject<boolean>;
}

export const ExerciseCard = React.memo(
  ({
    exercise,
    sets,
    isCurrent,
    isEditing = false,
    currentExerciseId,
    currentExerciseSetId,
    onClickExercise,
    addSets,
    onClickSetCheckBtn,
    onUpdateSet,
    onDeleteSet,
    onDeleteExercise,
    onToggleEdit,
    onSaveSet,
    onUpdateDefault,
    expandTrigger,
    isSessionStarted = false,
    onClickHistory,
    isDragging = false,
    dragControls,
    isDraggableMode = false,
    wasDraggedRef,
  }: ExerciseProps) => {
    const router = useRouter();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const exerciseId = exercise.sessionExerciseId;
    const exerciseName = exercise.exerciseName;
    const cardRef = React.useRef<HTMLDivElement>(null);
    const isBodyweight = exercise.equipment?.toLowerCase() === "bodyweight";

    // 포커스 상태 관리를 위한 상태 추가
    const [focusedWeightInput, setFocusedWeightInput] = useState<number | null>(
      null,
    );
    const [focusedRepsInput, setFocusedRepsInput] = useState<number | null>(
      null,
    );
    const [isDefaultWeightFocused, setIsDefaultWeightFocused] = useState(false);

    // 값 변경 감지를 위한 Ref
    const initialValueRef = React.useRef<{ weight: number; reps: number }>({
      weight: 0,
      reps: 0,
    });

    const handleToggleEdit = () => {
      onToggleEdit?.();
    };

    const completedSetsCount = sets.filter(
      (s) => s.status === "COMPLETED",
    ).length;

    const [isExpanded, setIsExpanded] = useState(false);

    // 포커스된 운동이 바뀌거나 전역 선택이 변경될 때 상태 동기화 (아코디언 효과)
    // 단, 드래그 중에는 자동으로 펼치지 않음
    useEffect(() => {
      if (isDragging || wasDraggedRef?.current) {
        // 드래그 중이거나 방금 드래그가 끝난 직후에는 자동으로 펼치지 않음
        return;
      }
      setIsExpanded(!!isCurrent);
    }, [isCurrent, currentExerciseId, isDragging, wasDraggedRef]);

    // 외부 트리거(예: 타이머 완료 버튼)로 인한 강제 확장
    useEffect(() => {
      if (isCurrent && expandTrigger && expandTrigger > 0) {
        setIsExpanded(true);
      }
    }, [expandTrigger, isCurrent]);

    const toggleChecked = (
      e: React.MouseEvent<HTMLDivElement, MouseEvent>,
      sessionExerciseId: number,
      set: ClientSet,
    ) => {
      e.stopPropagation();
      onClickSetCheckBtn(sessionExerciseId, set);
    };

    return (
      <div
        ref={cardRef}
        className={`relative bg-white rounded-[24px] shadow-sm transition-all duration-300 border-[1.5px] ${
          isCurrent
            ? "border-main shadow-md transform scale-[1.01] z-10"
            : "border-transparent hover:border-slate-200"
        }`}
        onClick={(e) => {
          if (isDragging || wasDraggedRef?.current) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          onClickExercise(exerciseId);
          setIsExpanded(!isExpanded);
        }}
      >
        <div
          className={`px-4 pt-4 transition-all duration-300 ${isExpanded ? "pb-5" : "pb-4"} rounded-[24px]`}
        >
          {/* Header */}
          <div
            className={`flex justify-between items-start transition-all duration-300 ${isExpanded ? "mb-6" : "mb-0"}`}
          >
            <div className="flex items-center gap-2 ">
              {/* 접기/펴기 버튼 */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  // 펼칠 때(현재 닫힌 상태일 때) + 완료된 운동이 아닐 때만 현재 운동으로 설정
                  if (!isExpanded) {
                    const isCompleted =
                      sets.length > 0 && completedSetsCount === sets.length;
                    if (!isCompleted) {
                      onClickExercise(exerciseId);
                    }
                  }
                  setIsExpanded(!isExpanded);
                }}
                className="p-1 hover:bg-slate-50 rounded-lg transition-colors"
              >
                <ChevronDown
                  size={22}
                  className={`text-slate-400 transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`}
                />
              </button>

              {/* 운동 이미지 위치 이동 */}
              <div className="w-12 h-12 rounded-xl overflow-hidden shadow-inner bg-slate-50 border border-slate-100 shrink-0 flex items-center justify-center relative">
                {exercise.exerciseImagePath ? (
                  <Image
                    src={
                      exercise.exerciseImagePath.startsWith("http")
                        ? exercise.exerciseImagePath
                        : `https://linkfit-image-bucket-2026.s3.us-east-1.amazonaws.com/exercises/${exercise.exerciseImagePath.split("/").pop()}`
                    }
                    width={48}
                    height={48}
                    alt={exerciseName}
                    className="object-cover w-full h-full"
                    unoptimized
                  />
                ) : (
                  <Dumbbell size={20} className="text-slate-300" />
                )}
              </div>
            </div>

            <div className="flex-grow ml-3 space-y-1">
              <h2 className="text-[18px] font-extrabold text-[#1e293b] leading-tight tracking-tight">
                {exerciseName}
              </h2>
              <div className="flex flex-wrap gap-1 items-center">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 uppercase tracking-wider">
                  {exercise.bodyPart ?? "전신"}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#eff6ff] text-main uppercase tracking-wider">
                  {sets?.length} SETS
                </span>
                {!isExpanded && completedSetsCount > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-600 uppercase tracking-wider">
                    {completedSetsCount}/{sets?.length} DONE
                  </span>
                )}
              </div>
            </div>

            <div className="relative">
              {/* 드래그 핸들 버튼 - 접혀있을 때만 표시 */}
              {isDraggableMode && dragControls && !isExpanded && (
                <button
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    dragControls.start(e);
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (e.cancelable) e.preventDefault();
                  }}
                  className="p-2 -mr-1 hover:bg-slate-50 rounded-full transition-colors text-slate-400 cursor-grab active:cursor-grabbing touch-none"
                  style={{ touchAction: "none" }}
                >
                  <GripVertical size={22} />
                </button>
              )}

              {/* 쓰리닷 메뉴 버튼 - 펼쳐졌을 때 또는 드래그 모드가 아닐 때 표시 */}
              {(!isDraggableMode || isExpanded) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMenuOpen(!isMenuOpen);
                  }}
                  className="p-2 hover:bg-slate-50 rounded-full transition-colors text-slate-400"
                >
                  <MoreVertical size={22} />
                </button>
              )}

              {/* Dropdown Menu - 버튼 외부로 분리 */}
              {isMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMenuOpen(false);
                    }}
                  />
                  <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-[100] animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsMenuOpen(false);
                        if (onClickHistory) {
                          onClickHistory(exercise.exerciseId);
                        } else {
                          router.push(
                            `/exercises/history/${exercise.exerciseId}`,
                          );
                        }
                      }}
                      className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-slate-50 text-slate-700 transition-colors text-sm font-bold"
                    >
                      <History size={16} className="text-blue-500" />
                      <span>운동 히스토리</span>
                    </button>

                    {(isEditing || isSessionStarted) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMenuOpen(false);
                          onDeleteExercise(exerciseId);
                        }}
                        className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-red-50 text-red-500 transition-colors text-sm font-bold"
                      >
                        <Trash2 size={16} />
                        <span>운동 삭제하기</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 접고 펼쳐지는 영역 */}
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
              isExpanded
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div
              className="overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 편집 모드일 때 기본값 설정 영역 */}
              {isEditing && (
                <div className="mb-6 py-4 px-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between  animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-tight whitespace-nowrap">
                      기본 무게
                    </span>
                    <div className="flex items-center gap-1">
                      <div className="relative">
                        <input
                          type={
                            isBodyweight &&
                            (exercise.targetWeight ?? 0) === 0 &&
                            !isDefaultWeightFocused
                              ? "text"
                              : "number"
                          }
                          className="w-16 h-9 pb-1 bg-white border border-slate-200 rounded-lg text-center font-bold text-slate-700 focus:border-main focus:ring-2 focus:ring-blue-100 transition-all outline-none"
                          value={
                            isBodyweight &&
                            (exercise.targetWeight ?? 0) === 0 &&
                            !isDefaultWeightFocused
                              ? "BW"
                              : isDefaultWeightFocused &&
                                  (exercise.targetWeight ?? 0) === 0
                                ? ""
                                : String(exercise.targetWeight ?? "")
                          }
                          onFocus={(e) => {
                            setIsDefaultWeightFocused(true);
                            e.target.select();
                          }}
                          onBlur={() => setIsDefaultWeightFocused(false)}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdateDefault?.(
                              exerciseId,
                              val === "BW" || val === "" ? 0 : Number(val),
                              exercise.targetReps,
                            );
                          }}
                          placeholder={isBodyweight ? "BW" : "0"}
                        />
                      </div>
                      <span className="text-[13px] font-bold text-slate-400 w-4">
                        {isBodyweight &&
                        (exercise.targetWeight ?? 0) === 0 &&
                        !isDefaultWeightFocused
                          ? ""
                          : "kg"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-tight whitespace-nowrap">
                      기본 횟수
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        className="w-16 h-9 pb-1 bg-white border border-slate-200 rounded-lg text-center font-bold text-slate-700 focus:border-main focus:ring-2 focus:ring-blue-100 transition-all outline-none"
                        value={exercise.targetReps}
                        onChange={(e) =>
                          onUpdateDefault?.(
                            exerciseId,
                            exercise.targetWeight,
                            Number(e.target.value),
                          )
                        }
                      />
                      <span className="text-[13px] font-bold text-slate-400 w-4">
                        회
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Sets List */}
              {(() => {
                const showDeleteBtn = isEditing || isSessionStarted;
                return (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-12 gap-2 text-[11px] text-slate-400 font-extrabold px-3 uppercase my-2.5">
                      <div className="col-span-2" />
                      <div className="col-span-2 text-center">SET</div>
                      <div
                        className={
                          showDeleteBtn
                            ? "col-span-3 text-center"
                            : "col-span-4 text-center"
                        }
                      >
                        WEIGHT (kg)
                      </div>
                      <div
                        className={
                          showDeleteBtn
                            ? "col-span-3 text-center"
                            : "col-span-4 text-center"
                        }
                      >
                        REPS (횟수)
                      </div>
                      {showDeleteBtn && <div className="col-span-2" />}
                    </div>

                    <div className="flex flex-col gap-2.5">
                      {sets.map((set, index) => {
                        const setKey = set.id;
                        const isSetCurrent = currentExerciseSetId === setKey;
                        const isCompleted = set.status === "COMPLETED";

                        return (
                          <div
                            key={setKey}
                            className={`grid grid-cols-12 gap-2 items-center p-3.5 rounded-[16px] transition-all duration-300 ${
                              isSetCurrent
                                ? "bg-blue-50/50 border border-main/30 shadow-sm ring-1 ring-main/10"
                                : isCompleted
                                  ? "bg-slate-50/80 opacity-80"
                                  : "bg-slate-50 hover:bg-slate-100/80"
                            }`}
                          >
                            {/* 체크박스 */}
                            <div className="col-span-2 flex justify-center">
                              <div
                                onClick={(e) =>
                                  toggleChecked(e, exerciseId, set)
                                }
                                className={`w-7 h-7 flex items-center justify-center rounded-full border-2 transition-all duration-300 active:scale-90 ${
                                  isCompleted
                                    ? "bg-main border-main shadow-md shadow-blue-200"
                                    : "bg-white border-slate-300 hover:border-main"
                                }`}
                              >
                                {isCompleted && (
                                  <Check
                                    size={16}
                                    className="text-white"
                                    strokeWidth={3}
                                  />
                                )}
                              </div>
                            </div>

                            <div className="col-span-2 text-center text-[15px] font-black text-slate-700">
                              <span
                                className={
                                  isCompleted
                                    ? "text-slate-400 line-through decoration-slate-300"
                                    : ""
                                }
                              >
                                {index + 1}
                              </span>
                            </div>

                            {/* 무게 */}
                            <div
                              className={`${showDeleteBtn ? "col-span-3" : "col-span-4"} flex justify-center items-center`}
                            >
                              <input
                                className={`w-16 h-8 text-center rounded-md font-bold transition-all outline-none ${
                                  isCompleted
                                    ? "text-slate-400 line-through decoration-slate-300"
                                    : "text-[#1e293b]"
                                } ${
                                  isEditing
                                    ? "bg-white border border-slate-200 shadow-sm"
                                    : isSessionStarted
                                      ? "bg-transparent border border-transparent focus:bg-white focus:border-slate-200 focus:ring-2 focus:ring-blue-100"
                                      : "bg-transparent border border-transparent cursor-default"
                                }`}
                                type={
                                  isBodyweight &&
                                  (set.weight ?? set.targetWeight ?? 0) === 0 &&
                                  focusedWeightInput !== set.id
                                    ? "text"
                                    : "number"
                                }
                                inputMode={
                                  isBodyweight &&
                                  (set.weight ?? set.targetWeight ?? 0) === 0 &&
                                  focusedWeightInput !== set.id
                                    ? "text"
                                    : "decimal"
                                }
                                value={
                                  isBodyweight &&
                                  (set.weight ?? set.targetWeight ?? 0) === 0 &&
                                  focusedWeightInput !== set.id
                                    ? "BW"
                                    : (set.weight ?? set.targetWeight ?? 0) ===
                                          0 && focusedWeightInput === set.id
                                      ? ""
                                      : String(
                                          set.weight ?? set.targetWeight ?? "",
                                        )
                                }
                                onChange={(e) => {
                                  const val = e.target.value;
                                  onUpdateSet(exerciseId, set.id, {
                                    weight: val === "" ? 0 : Number(val),
                                    reps: set.reps,
                                  });
                                }}
                                onFocus={(e) => {
                                  setFocusedWeightInput(set.id);
                                  e.target.select();
                                  initialValueRef.current.weight = Number(
                                    e.target.value === "BW"
                                      ? 0
                                      : e.target.value,
                                  );
                                }}
                                onBlur={(e) => {
                                  setFocusedWeightInput(null);
                                  const currentValue = Number(
                                    e.target.value === "BW"
                                      ? 0
                                      : e.target.value,
                                  );
                                  if (
                                    isSessionStarted &&
                                    onSaveSet &&
                                    currentValue !==
                                      initialValueRef.current.weight
                                  ) {
                                    onSaveSet(
                                      Number(exerciseId),
                                      Number(set.id),
                                    );
                                  }
                                }}
                                onClick={(e) => e.stopPropagation()}
                                readOnly={!isEditing && !isSessionStarted}
                                placeholder={isBodyweight ? "BW" : "0"}
                              />
                            </div>

                            {/* 횟수 */}
                            <div
                              className={`${showDeleteBtn ? "col-span-3" : "col-span-4"} flex justify-center items-center`}
                            >
                              <input
                                className={`w-16 h-8 text-center rounded-md font-bold transition-all outline-none ${
                                  isCompleted
                                    ? "text-slate-400 line-through decoration-slate-300"
                                    : "text-[#1e293b]"
                                } ${
                                  isEditing
                                    ? "bg-white border border-slate-200 shadow-sm"
                                    : isSessionStarted
                                      ? "bg-transparent border border-transparent focus:bg-white focus:border-slate-200 focus:ring-2 focus:ring-blue-100"
                                      : "bg-transparent border border-transparent cursor-default"
                                }`}
                                type="number"
                                inputMode="numeric"
                                value={
                                  (set.reps ?? 0) === 0 &&
                                  focusedRepsInput === set.id
                                    ? ""
                                    : String(set.reps ?? "")
                                }
                                onChange={(e) =>
                                  onUpdateSet(exerciseId, set.id, {
                                    weight: set.weight,
                                    reps: Number(e.target.value),
                                  })
                                }
                                onFocus={(e) => {
                                  setFocusedRepsInput(set.id);
                                  e.target.select();
                                  initialValueRef.current.reps = Number(
                                    e.target.value,
                                  );
                                }}
                                onBlur={(e) => {
                                  setFocusedRepsInput(null);
                                  const currentValue = Number(e.target.value);
                                  if (
                                    isSessionStarted &&
                                    onSaveSet &&
                                    currentValue !==
                                      initialValueRef.current.reps
                                  ) {
                                    onSaveSet(
                                      Number(exerciseId),
                                      Number(set.id),
                                    );
                                  }
                                }}
                                onClick={(e) => e.stopPropagation()}
                                readOnly={!isEditing && !isSessionStarted}
                                placeholder="0"
                              />
                            </div>

                            {/* 가장 오른쪽 세트 삭제 버튼 */}
                            {showDeleteBtn && (
                              <div className="col-span-2 flex justify-center items-center">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteSet(exerciseId, setKey);
                                  }}
                                  className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all transform active:scale-90"
                                  title="세트 삭제"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Footer Actions */}
              {(isSessionStarted || isEditing) && (
                <div className="mt-4 pt-4 border-t border-slate-100/50">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      addSets(Number(exerciseId));
                    }}
                    className="w-full h-[48px] flex items-center justify-center gap-2 rounded-2xl bg-[#eff6ff] text-main font-black text-[15px] hover:bg-main hover:text-white transition-all transform active:scale-95 shadow-sm shadow-blue-50/50"
                  >
                    <Plus size={20} /> 세트 추가하기
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  },
);

ExerciseCard.displayName = "ExerciseCard";
