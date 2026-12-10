"use client";

import { CASE_BLOG_LINKS } from "@/shared/config/caseBlogLinks";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { Header } from "@/shared";
import {
  useGetExerciseDetail,
  useGetExerciseHistory,
  useInvalidateExercise,
  updateExercisePreference,
  ExerciseHistoryResponse,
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
  Settings,
  History,
  Info,
  Save,
  ArrowUpDown,
  MoreVertical,
  Edit2,
  Trash2,
  Dumbbell,
  Target,
} from "lucide-react";
import { ConfirmModal } from "@/shared";
import { UpdateExerciseModal } from "@/features/exercise/update-exercise/ui/UpdateExerciseModal";
import { useDeleteExercise } from "@/entities/exercise/api/queries";
import { useToast } from "@/shared/ui/toast";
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

export default function ExerciseHistoryDetailPage() {
  const { exerciseId } = useParams();
  const { showToast } = useToast();
  const { invalidate } = useInvalidateExercise();
  const { mutate: deleteExercise } = useDeleteExercise();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"history" | "settings">("history");
  const [imageIndex, setImageIndex] = useState(0);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const menuRef = React.useRef<HTMLDivElement>(null);

  // 메뉴 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // React Query를 통한 데이터 조회
  const { data: exerciseDetail, isLoading: isDetailLoading } =
    useGetExerciseDetail(Number(exerciseId));
  const { data: historyData, isLoading: isHistoryLoading } =
    useGetExerciseHistory({
      exerciseId: Number(exerciseId),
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
  const [isSaving, setIsSaving] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // 변경 여부 확인
  const isChanged =
    exerciseDetail &&
    (settings.targetWeight !== (exerciseDetail.targetWeight || 0) ||
      settings.targetReps !== (exerciseDetail.targetReps || 0) ||
      settings.targetSets !== (exerciseDetail.targetSets || 0) ||
      settings.targetRestSeconds !== (exerciseDetail.targetRestSeconds || 0));

  // 데이터 로드 시 설정값 동기화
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

    if (!comparisonRecord) {
      comparisonRecord = history[history.length - 1];
    }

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
      } else {
        return {
          text: `👍 ${timeLabel}과 동일한 볼륨을 훌륭하게 소화 중입니다.`,
          color: "text-gray-800 bg-white border-blue-100",
        };
      }
    }
    return null;
  };

  const motivation = getMotivationMessage();

  const handleDelete = () => {
    deleteExercise(Number(exerciseId), {
      onSuccess: () => {
        showToast("운동이 삭제되었습니다.");
        router.push("/exercises/history");
      },
      onError: (error) => {
        console.error("운동 삭제 실패:", error);
        showToast("운동 삭제에 실패했습니다.", "error");
      },
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      <Header title={exercise?.name || "종목 상세"} showBackButton={true}>
        {exercise?.isCustom && (
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 -mr-2 text-gray-500 hover:text-gray-800 transition-colors"
            >
              <MoreVertical size={24} />
            </button>
            {isMenuOpen && (
              <div className="absolute right-0 top-full mt-1 w-32 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden z-50 py-1">
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsUpdateModalOpen(true);
                  }}
                  className="w-full text-left px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                >
                  <Edit2 size={16} />
                  수정
                </button>
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsDeleteModalOpen(true);
                  }}
                  className="w-full text-left px-4 py-3 text-sm font-semibold text-red-500 hover:bg-red-50 transition-colors flex items-center gap-2"
                >
                  <Trash2 size={16} />
                  삭제
                </button>
              </div>
            )}
          </div>
        )}
      </Header>

      <main className="px-5 pt-4 flex flex-col gap-6">
        {exerciseId === "1" && (
          <a
            className="inline-flex text-sm font-semibold text-sky-700 hover:underline"
            href={CASE_BLOG_LINKS.visualization}
            target="_blank"
            rel="noopener noreferrer"
          >
            시각화 성능 개선 블로그 읽기 <span aria-hidden="true">↗</span>
            <span className="sr-only"> (새 탭)</span>
          </a>
        )}
        {/* 운동 이미지 애니메이션 */}
        {!isLoading && exercise?.imagePath && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden relative aspect-[4/3] w-full">
            <Image
              src={getExerciseS3Url(exercise.imagePath)}
              alt={exercise.name}
              fill
              unoptimized
              className={`object-cover ${
                imageIndex === 0 ? "opacity-100" : "opacity-0"
              }`}
              priority
            />
            <Image
              src={getExerciseS3Url(exercise.imagePath, "2")}
              alt={exercise.name}
              fill
              unoptimized
              className={`object-cover ${
                imageIndex === 1 ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>
        )}

        {/* 운동 요약 정보 */}
        <div className="flex flex-col gap-4">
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
                    ? BODY_PART_DISPLAY_MAP[exercise.bodyPart.toLowerCase()] ||
                      exercise.bodyPart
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
                    ? EQUIPMENT_DISPLAY_MAP[exercise.equipment.toLowerCase()] ||
                      exercise.equipment
                    : "-"}
                </span>
              </div>
            </div>
          </div>

          {/* 상세 타겟 근육 */}
          {exercise?.targetMuscles &&
            Object.keys(exercise.targetMuscles).length > 0 && (
              <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-gray-800">
                  <h3 className="text-sm font-bold">상세 타겟 근육</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(exercise.targetMuscles)
                    .sort(([, a], [, b]) => b - a)
                    .map(([muscle, value]) => (
                      <span
                        key={muscle}
                        className="px-3 py-1.5 rounded-xl bg-gray-50 text-gray-600 text-[11px] font-bold border border-gray-100"
                      >
                        {TARGET_MUSCLE_DISPLAY_MAP[muscle.toLowerCase()] ||
                          muscle}
                      </span>
                    ))}
                </div>
              </div>
            )}
        </div>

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

        {/* 탭 메뉴 */}
        <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-gray-100">
          <button
            onClick={() => setActiveTab("history")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === "history"
                ? "bg-main text-white shadow-md shadow-blue-100"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <History size={16} /> 기록 확인
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === "settings"
                ? "bg-main text-white shadow-md shadow-blue-100"
                : "text-slate-400 hover:text-slate-600"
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
            {/* 역사/통계 탭 */}
            {activeTab === "history" && (
              <div className="flex flex-col gap-6 animate-in fade-in duration-300">
                {motivation && (
                  <div
                    className={`px-4 py-3.5 rounded-2xl flex items-center justify-center font-bold text-[13px] border shadow-sm ${motivation.color}`}
                  >
                    {motivation.text}
                  </div>
                )}

                {history.length > 0 && (
                  <section className="flex flex-col gap-3">
                    <h3 className="font-bold text-gray-800 ml-1">
                      🏆 역대 최고 기록
                    </h3>
                    <div className="flex gap-3">
                      <div className="flex-1 bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex flex-col gap-1">
                        <span className="text-[11px] text-slate-500 font-bold">
                          최대 1RM
                        </span>
                        <div className="flex items-end gap-1">
                          <span className="text-xl font-black text-red-500">
                            {max1RmRecord?.calculated1Rm?.toFixed(1) || "-"}
                          </span>
                          <span className="text-sm text-slate-400 font-bold mb-0.5">
                            kg
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 font-medium bg-slate-50 w-fit px-2 py-0.5 rounded-md">
                          {max1RmRecord?.sessionDate}
                        </span>
                      </div>
                      <div className="flex-1 bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex flex-col gap-1">
                        <span className="text-[11px] text-slate-500 font-bold">
                          최대 볼륨
                        </span>
                        <div className="flex items-end gap-1">
                          <span className="text-xl font-black text-blue-500">
                            {maxVolumeRecord?.totalVolume || "-"}
                          </span>
                          <span className="text-sm text-slate-400 font-bold mb-0.5">
                            kg
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 font-medium bg-slate-50 w-fit px-2 py-0.5 rounded-md">
                          {maxVolumeRecord?.sessionDate}
                        </span>
                      </div>
                    </div>
                  </section>
                )}

                <section className="flex flex-col gap-4">
                  <h3 className="font-bold text-gray-800 ml-1">📈 변화 추이</h3>
                  <ExerciseHistoryChart data={history} />
                </section>

                <section className="flex flex-col gap-4">
                  <div className="flex justify-between items-center px-1">
                    <h3 className="font-bold text-gray-800">
                      상세 기록 리스트
                    </h3>
                    <button
                      onClick={() =>
                        setSortOrder((prev) =>
                          prev === "desc" ? "asc" : "desc",
                        )
                      }
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-gray-100 shadow-sm text-[11px] font-bold text-slate-500 hover:text-main hover:border-main transition-all active:scale-95"
                    >
                      <ArrowUpDown size={12} />
                      {sortOrder === "desc" ? "최신순" : "오래된순"}
                    </button>
                  </div>
                  {history.length === 0 ? (
                    <div className="py-8 bg-white rounded-3xl text-center text-gray-500 text-sm border border-gray-100">
                      기록된 운동 정보가 없어요.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {history.map((item, index) => (
                        <div
                          key={index}
                          className="p-5 rounded-3xl bg-white shadow-sm border border-gray-100 flex flex-col gap-3"
                          onClick={() =>
                            router.push(
                              `/workout/sessions/${item.sessionId}/complete`,
                            )
                          }
                        >
                          <div className="flex justify-between items-end border-b border-gray-50 pb-2">
                            <div className="flex flex-col gap-1">
                              <span className="text-xs text-gray-400 font-medium">
                                {item.sessionDate}
                              </span>
                              <span className="text-[13px] font-bold text-gray-800">
                                {item.programName
                                  ? `${item.programName} - `
                                  : ""}
                                {item.planTitle}
                              </span>
                            </div>
                            <div className="flex flex-col items-end gap-1 text-xs">
                              <span className="font-semibold text-red-500">
                                1RM: {item.calculated1Rm?.toFixed(1) || "-"}kg
                              </span>
                              <span className="text-gray-500 text-[10px]">
                                볼륨: {item.totalVolume || 0}kg
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1.5 mt-1">
                            {item.sets.map((set, setIdx) => (
                              <div
                                key={setIdx}
                                className="flex justify-between items-center text-xs"
                              >
                                <span className="text-gray-500 min-w-[30px]">
                                  {set.setOrder}세트
                                </span>
                                <div className="flex gap-3 font-semibold text-gray-700">
                                  <span className="w-10 text-right">
                                    {set.actualWeight}kg
                                  </span>
                                  <span className="w-8 text-center">x</span>
                                  <span className="w-8 ">
                                    {set.actualReps}회
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* 설정 탭 내용 */}
            {activeTab === "settings" && (
              <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <section className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col gap-6">
                  <div className="flex items-center gap-2 pb-2 border-b border-gray-50">
                    <Info size={18} className="text-main" />
                    <h3 className="font-bold text-gray-800">
                      운동 기본 수치 설정
                    </h3>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    이 종목을 새 플랜에 추가할 때 자동으로 적용될 기본값입니다.
                    나에게 맞는 무게와 횟수를 설정해두면 플랜 작성이 훨씬
                    빨라집니다.
                  </p>

                  <div className="space-y-5">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-bold text-gray-700 ml-1">
                        기본 무게 (kg)
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        value={
                          settings.targetWeight === 0 &&
                          focusedField === "targetWeight"
                            ? ""
                            : settings.targetWeight
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          setSettings({
                            ...settings,
                            targetWeight: val === "" ? 0 : Number(val),
                          });
                        }}
                        onFocus={(e) => {
                          setFocusedField("targetWeight");
                          e.target.select();
                        }}
                        onBlur={() => setFocusedField(null)}
                        className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-100 focus:border-main focus:bg-white transition-all outline-none font-bold"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-gray-700 ml-1">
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
                          className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-100 focus:border-main focus:bg-white transition-all outline-none font-bold text-center"
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-bold text-gray-700 ml-1">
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
                          className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-100 focus:border-main focus:bg-white transition-all outline-none font-bold text-center"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-bold text-gray-700 ml-1">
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
                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all border ${
                              settings.targetRestSeconds === sec
                                ? "bg-blue-50 border-main text-main shadow-sm"
                                : "bg-white border-slate-200 text-slate-400"
                            }`}
                          >
                            {sec}초
                          </button>
                        ))}
                        <input
                          type="number"
                          inputMode="numeric"
                          value={
                            settings.targetRestSeconds === 0 &&
                            focusedField === "targetRestSeconds"
                              ? ""
                              : settings.targetRestSeconds
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            setSettings({
                              ...settings,
                              targetRestSeconds: val === "" ? 0 : Number(val),
                            });
                          }}
                          onFocus={(e) => {
                            setFocusedField("targetRestSeconds");
                            e.target.select();
                          }}
                          onBlur={() => setFocusedField(null)}
                          className="w-20 h-8 text-center bg-slate-50 border border-slate-100 rounded-lg text-xs font-bold outline-none"
                        />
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
                </section>
              </div>
            )}
          </>
        )}
      </main>

      <UpdateExerciseModal
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        exercise={exercise || null}
      />

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="운동 삭제"
        description={`'${exercise?.name}' 운동을 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`}
        confirmText="삭제하기"
        cancelText="취소"
        isDanger={true}
      />
    </div>
  );
}
