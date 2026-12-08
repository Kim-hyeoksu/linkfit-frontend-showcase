"use client";

import React, { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BottomSheet } from "@/shared/ui/BottomSheet";
import {
  updateExercisePreference,
  Exercise,
  ExerciseHistoryResponse,
  useGetExerciseDetail,
  useGetExerciseHistory,
  useInvalidateExercise,
} from "@/entities/exercise";
import dynamic from "next/dynamic";

const ExerciseHistoryChart = dynamic(
  () =>
    import("@/widgets/exercise/ui/ExerciseHistoryChart").then(
      (mod) => mod.ExerciseHistoryChart,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-64 bg-gray-50 rounded-2xl animate-pulse flex items-center justify-center">
        <span className="text-xs text-gray-400">차트 로딩 중...</span>
      </div>
    ),
  },
);

import {
  History,
  Info,
  Settings,
  Save,
  ArrowUpDown,
  Target,
  Dumbbell,
} from "lucide-react";
import Image from "next/image";
import { useToast } from "@/shared/ui/toast/ToastProvider";
import { useRouter } from "next/navigation";

const BODY_PART_DISPLAY_MAP: Record<string, string> = {
  chest: "가슴",
  back: "등",
  legs: "하체",
  shoulders: "어깨",
  biceps: "이두",
  triceps: "삼두",
  abs: "복근",
  etc: "기타",
};

const EQUIPMENT_DISPLAY_MAP: Record<string, string> = {
  bodyweight: "맨몸",
  barbell: "바벨",
  dumbbell: "덤벨",
  selectorized: "핀머신",
  plateloaded: "원판머신",
  cable: "케이블",
};

const TARGET_MUSCLE_DISPLAY_MAP: Record<string, string> = {
  trapezius: "승모근",
  triceps: "삼두근",
  forearm: "전완근",
  adductors: "내전근",
  calves: "종아리",
  deltoids: "삼각근",
  obliques: "외복사근",
  chest: "가슴",
  biceps: "이두근",
  abs: "복근",
  quadriceps: "대퇴사두근",
  "upper-back": "등 상부",
  "lower-back": "등 하부",
  hamstring: "햄스트링",
  gluteal: "둔근",
  tibialis: "전경골근",
};

const getExerciseS3Url = (path: string, suffix: string = "") => {
  if (!path) return "";
  if (path.startsWith("http")) {
    if (suffix) {
      const extMatch = path.match(/\.(png|jpg|jpeg|gif|webp)$/i);
      if (extMatch) {
        return path.replace(new RegExp(`${extMatch[0]}$`), `${suffix}${extMatch[0]}`);
      }
    }
    return path;
  }
  const filename = path.split("/").pop() || "";
  const extMatch = filename.match(/\.(png|jpg|jpeg|gif|webp)$/i);
  if (suffix && extMatch) {
    const nameWithoutExt = filename.substring(0, filename.length - extMatch[0].length);
    return `https://linkfit-image-bucket-2026.s3.us-east-1.amazonaws.com/exercises/${nameWithoutExt}${suffix}${extMatch[0]}`;
  }
  return `https://linkfit-image-bucket-2026.s3.us-east-1.amazonaws.com/exercises/${filename}`;
};

interface ExerciseHistoryBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  exerciseId: number | null;
}

export const ExerciseHistoryBottomSheet: React.FC<
  ExerciseHistoryBottomSheetProps
> = ({ isOpen, onClose, exerciseId }) => {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { invalidate } = useInvalidateExercise();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"history" | "settings">("history");
  const [imageIndex, setImageIndex] = useState(0);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  // React Query를 통한 데이터 조회
  const { data: exerciseDetail, isLoading: isDetailLoading } =
    useGetExerciseDetail(exerciseId);
  const {
    data: historyData,
    isLoading: isHistoryLoading,
    refetch: refetchHistory,
  } = useGetExerciseHistory({
    exerciseId,
    sortOrder,
  });

  const history = historyData?.content || [];
  const exercise = exerciseDetail;
  const isLoading = isDetailLoading || isHistoryLoading;

  // 설정용 로컬 상태
  const [settings, setSettings] = useState({
    targetWeight: 0,
    targetReps: 0,
    targetSets: 0,
    targetRestSeconds: 0,
  });
  const isBodyweight = exercise?.equipment?.toLowerCase() === "bodyweight";

  const [isSaving, setIsSaving] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // 변경 여부 확인
  const isChanged =
    exerciseDetail &&
    (settings.targetWeight !== (exerciseDetail.targetWeight || 0) ||
      settings.targetReps !== (exerciseDetail.targetReps || 0) ||
      settings.targetSets !== (exerciseDetail.targetSets || 0) ||
      settings.targetRestSeconds !== (exerciseDetail.targetRestSeconds || 0));

  // 데이터 로드 및 설정 동기화
  useEffect(() => {
    if (exerciseDetail) {
      setSettings({
        targetWeight: exerciseDetail.targetWeight || 0,
        targetReps: exerciseDetail.targetReps || 0,
        targetSets: exerciseDetail.targetSets || 0,
        targetRestSeconds: exerciseDetail.targetRestSeconds || 0,
      });
    }
  }, [exerciseDetail]);

  // 운동 이미지 애니메이션
  useEffect(() => {
    if (!exercise?.imagePath) return;
    const interval = setInterval(() => {
      setImageIndex((prev) => (prev === 0 ? 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [exercise?.imagePath]);

  const handleUpdateSettings = async () => {
    if (!exerciseId) return;
    setIsSaving(true);
    try {
      await updateExercisePreference(Number(exerciseId), settings);

      // 모든 운동 관련 캐시 무효화
      invalidate();

      showToast("운동 설정이 저장되었습니다.", "success");
    } catch (error) {
      console.error("Failed to update settings:", error);
      showToast("설정 저장에 실패했습니다.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const max1RmRecord =
    history.length > 0
      ? history.reduce((prev, current) =>
          (prev.calculated1Rm || 0) > (current.calculated1Rm || 0)
            ? prev
            : current,
        )
      : null;

  const maxVolumeRecord =
    history.length > 0
      ? history.reduce((prev, current) =>
          (prev.totalVolume || 0) > (current.totalVolume || 0) ? prev : current,
        )
      : null;

  const getMotivationMessage = () => {
    if (history.length < 2) return null;
    const latest = history[0];
    const latestDate = new Date(latest.sessionDate).getTime();
    let comparisonRecord = null;
    let timeLabel = "첫 기록";

    for (let i = 1; i < history.length; i++) {
      const recordDate = new Date(history[i].sessionDate).getTime();
      const diffDays = (latestDate - recordDate) / (1000 * 60 * 60 * 24);
      if (diffDays >= 30) {
        comparisonRecord = history[i];
        timeLabel = "지난달";
        break;
      }
    }
    if (!comparisonRecord) comparisonRecord = history[history.length - 1];

    const currentVolume = latest.totalVolume || 0;
    const pastVolume = comparisonRecord.totalVolume || 0;

    if (currentVolume > 0 && pastVolume > 0) {
      const diffPercent = (
        ((currentVolume - pastVolume) / pastVolume) *
        100
      ).toFixed(0);
      const diffNumber = Number(diffPercent);
      if (diffNumber > 0) {
        return {
          text: `🔥 ${timeLabel} 대비 총 볼륨이 ${diffPercent}% 증가했어요!`,
          color: "text-gray-800 bg-blue-50 border-blue-100",
        };
      } else if (diffNumber < 0) {
        return {
          text: `💪 꾸준함이 무기! 다음엔 볼륨이 더 늘어날 거예요.`,
          color: "text-gray-800 bg-slate-50 border-slate-100",
        };
      }
      return {
        text: `👍 ${timeLabel}과 동일한 볼륨을 훌륭하게 소화 중입니다.`,
        color: "text-gray-800 bg-white border-blue-100",
      };
    }
    return null;
  };

  const motivation = getMotivationMessage();

  if (!exerciseId) return null;

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={exercise?.name || "운동 상세"}
      maxHeight="max-h-[94vh]"
    >
      <div className="flex flex-col gap-6 py-2">
        {/* 운동 이미지 가이드 (최상단 고정 스타일) */}
        {!isLoading && exercise?.imagePath && (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden relative aspect-[16/10] w-full bg-slate-50">
            <Image
              src={getExerciseS3Url(exercise.imagePath)}
              alt={exercise.name}
              fill
              priority
              unoptimized
              className={`object-cover ${
                imageIndex === 0 ? "opacity-100 z-10" : "opacity-0 z-0"
              }`}
            />
            <Image
              src={getExerciseS3Url(exercise.imagePath, "2")}
              alt={exercise.name}
              fill
              priority
              unoptimized
              className={`object-cover ${
                imageIndex === 1 ? "opacity-100 z-10" : "opacity-0 z-0"
              }`}
            />
          </div>
        )}

        {/* 운동 정보 요약 */}
        {!isLoading && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-main">
                  <Target size={20} strokeWidth={2.5} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-gray-400">
                    운동 부위
                  </span>
                  <span className="text-[13px] font-bold text-gray-800">
                    {exercise?.bodyPart
                      ? BODY_PART_DISPLAY_MAP[
                          exercise.bodyPart.toLowerCase()
                        ] || exercise.bodyPart
                      : "-"}
                  </span>
                </div>
              </div>
              <div className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-500">
                  <Dumbbell size={20} strokeWidth={2.5} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-gray-400">
                    운동 기구
                  </span>
                  <span className="text-[13px] font-bold text-gray-800">
                    {exercise?.equipment
                      ? EQUIPMENT_DISPLAY_MAP[
                          exercise.equipment.toLowerCase()
                        ] || exercise.equipment
                      : "-"}
                  </span>
                </div>
              </div>
            </div>

            {/* 상세 타겟 근육 */}
            {exercise?.targetMuscles &&
              Object.keys(exercise.targetMuscles).length > 0 && (
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-4 bg-main rounded-full" />
                    <h3 className="text-sm font-bold text-gray-800">
                      상세 타겟 근육
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(exercise.targetMuscles)
                      .sort(([, a], [, b]) => (b as number) - (a as number))
                      .map(([muscle, value]) => (
                        <div
                          key={muscle}
                          className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-100"
                        >
                          <span className="text-xs font-bold text-gray-700">
                            {TARGET_MUSCLE_DISPLAY_MAP[muscle.toLowerCase()] ||
                              muscle}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

            {/* 운동 설명 */}
            {exercise?.description && (
              <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-main">
                  <Info size={18} strokeWidth={2.5} />
                  <h3 className="text-sm font-bold">운동 설명</h3>
                </div>
                <p className="text-[13px] text-gray-600 leading-relaxed whitespace-pre-wrap">
                  {exercise.description}
                </p>
              </div>
            )}
          </div>
        )}

        {/* 탭 메뉴 */}
        <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200/50">
          <button
            onClick={() => setActiveTab("history")}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[13px] font-bold transition-all ${
              activeTab === "history"
                ? "bg-white text-main shadow-sm"
                : "text-slate-500"
            }`}
          >
            <History size={16} /> 기록 확인
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[13px] font-bold transition-all ${
              activeTab === "settings"
                ? "bg-white text-main shadow-sm"
                : "text-slate-500"
            }`}
          >
            <Settings size={16} /> 운동 설정
          </button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-main"></div>
          </div>
        ) : (
          <>
            {activeTab === "history" ? (
              <div className="flex flex-col gap-6 animate-in fade-in duration-300">
                {motivation && (
                  <div
                    className={`px-4 py-3 rounded-2xl flex items-center justify-center font-bold text-[12px] border shadow-sm ${motivation.color}`}
                  >
                    {motivation.text}
                  </div>
                )}

                {history.length > 0 && (
                  <div className="flex gap-3">
                    <div className="flex-1 bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-1">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">
                        최대 1RM
                      </span>
                      <div className="flex items-end gap-1">
                        <span className="text-xl font-black text-red-500">
                          {max1RmRecord?.calculated1Rm?.toFixed(1) || "-"}
                        </span>
                        <span className="text-xs text-slate-400 font-bold mb-0.5">
                          kg
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex flex-col gap-1">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">
                        최대 볼륨
                      </span>
                      <div className="flex items-end gap-1">
                        <span className="text-xl font-black text-blue-500">
                          {maxVolumeRecord?.totalVolume || "-"}
                        </span>
                        <span className="text-xs text-slate-400 font-bold mb-0.5">
                          kg
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <section className="flex flex-col gap-4">
                  <h3 className="font-bold text-gray-800 ml-1">📈 변화 추이</h3>
                  <div className="w-full">
                    <ExerciseHistoryChart data={history} />
                  </div>
                </section>

                <div className="flex flex-col gap-3">
                  <div className="flex justify-between items-center px-1">
                    <h3 className="font-bold text-slate-800 text-[14px]">
                      상세 기록 리스트
                    </h3>
                    <button
                      onClick={() =>
                        setSortOrder((prev) =>
                          prev === "desc" ? "asc" : "desc",
                        )
                      }
                      className="text-[11px] font-bold text-slate-400 flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg"
                    >
                      <ArrowUpDown size={12} />
                      {sortOrder === "desc" ? "최신순" : "오래된순"}
                    </button>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {history.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-3xl bg-white shadow-sm border border-slate-100 flex flex-col gap-3 active:scale-[0.98] transition-transform"
                        onClick={() =>
                          router.push(
                            `/workout/sessions/${item.sessionId}/complete`,
                          )
                        }
                      >
                        <div className="flex justify-between items-start border-b border-slate-50 pb-2">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[10px] text-slate-400 font-medium">
                              {item.sessionDate}
                            </span>
                            <span className="text-[13px] font-bold text-slate-800 line-clamp-1">
                              {item.planTitle}
                            </span>
                          </div>
                          <div className="text-right">
                            <div className="text-[12px] font-black text-red-500">
                              {item.calculated1Rm?.toFixed(1)}kg
                            </div>
                            <div className="text-[10px] text-slate-400 font-bold">
                              Vol: {item.totalVolume}kg
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-y-1.5">
                          {item.sets.slice(0, 4).map((set, sIdx) => (
                            <div
                              key={sIdx}
                              className="text-[11px] text-slate-500 flex items-center gap-2"
                            >
                              <span className="font-bold text-slate-300 w-4">
                                {set.setOrder}
                              </span>
                              <span className="font-bold text-slate-600">
                                {set.actualWeight}kg × {set.actualReps}회
                              </span>
                            </div>
                          ))}
                          {item.sets.length > 4 && (
                            <div className="text-[10px] text-slate-300 font-bold pl-1">
                              +{item.sets.length - 4} sets more
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col gap-6">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-50">
                    <Info size={18} className="text-main" />
                    <h3 className="font-bold text-slate-800">
                      운동 기본 수치 설정
                    </h3>
                  </div>

                  <div className="space-y-5">
                    <div className="flex flex-col gap-2">
                      <label className="text-[13px] font-bold text-slate-700 ml-1">
                        기본 무게 (kg)
                      </label>
                      <input
                        type={
                          isBodyweight &&
                          settings.targetWeight === 0 &&
                          focusedField !== "targetWeight"
                            ? "text"
                            : "number"
                        }
                        inputMode={
                          isBodyweight &&
                          settings.targetWeight === 0 &&
                          focusedField !== "targetWeight"
                            ? "text"
                            : "decimal"
                        }
                        value={
                          isBodyweight &&
                          settings.targetWeight === 0 &&
                          focusedField !== "targetWeight"
                            ? "BW"
                            : settings.targetWeight === 0 &&
                                focusedField === "targetWeight"
                              ? ""
                              : settings.targetWeight
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setSettings({
                            ...settings,
                            targetWeight:
                              val === "" || val === "BW" ? 0 : Number(val),
                          });
                        }}
                        onFocus={(e) => {
                          setFocusedField("targetWeight");
                          e.target.select();
                        }}
                        onBlur={() => setFocusedField(null)}
                        className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-100 focus:border-main focus:bg-white transition-all outline-none font-black text-lg"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col gap-2">
                        <label className="text-[13px] font-bold text-slate-700 ml-1">
                          기본 횟수 (reps)
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          value={
                            settings.targetReps === 0 &&
                            focusedField === "targetReps"
                              ? ""
                              : settings.targetReps
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            setSettings({
                              ...settings,
                              targetReps: val === "" ? 0 : Number(val),
                            });
                          }}
                          onFocus={(e) => {
                            setFocusedField("targetReps");
                            e.target.select();
                          }}
                          onBlur={() => setFocusedField(null)}
                          className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-100 focus:border-main focus:bg-white transition-all outline-none font-black text-center text-lg"
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-[13px] font-bold text-slate-700 ml-1">
                          기본 세트 (sets)
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          value={
                            settings.targetSets === 0 &&
                            focusedField === "targetSets"
                              ? ""
                              : settings.targetSets
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            setSettings({
                              ...settings,
                              targetSets: val === "" ? 0 : Number(val),
                            });
                          }}
                          onFocus={(e) => {
                            setFocusedField("targetSets");
                            e.target.select();
                          }}
                          onBlur={() => setFocusedField(null)}
                          className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-100 focus:border-main focus:bg-white transition-all outline-none font-black text-center text-lg"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-[13px] font-bold text-slate-700 ml-1">
                        기본 휴식 시간 (초)
                      </label>
                      <div className="flex gap-2">
                        {[30, 60, 90, 120].map((sec) => (
                          <button
                            key={sec}
                            onClick={() =>
                              setSettings({
                                ...settings,
                                targetRestSeconds: sec,
                              })
                            }
                            className={`flex-1 py-2.5 rounded-xl text-[12px] font-bold transition-all border ${
                              settings.targetRestSeconds === sec
                                ? "bg-blue-50 border-main text-main shadow-sm"
                                : "bg-white border-slate-200 text-slate-400"
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleUpdateSettings}
                    disabled={isSaving || !isChanged}
                    className={`w-full mt-4 h-14 rounded-2xl font-black text-base shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.98] ${
                      isSaving || !isChanged
                        ? "bg-slate-200 text-slate-400 shadow-none cursor-not-allowed"
                        : "bg-main text-white shadow-blue-100 active:scale-[0.98]"
                    }`}
                  >
                    {isSaving ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                    ) : (
                      <>
                        <Save size={20} />
                        설정값 저장하기
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </BottomSheet>
  );
};
