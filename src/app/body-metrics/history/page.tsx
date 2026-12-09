"use client";

import React, { useState, useMemo } from "react";
import { Header } from "@/shared";
import dynamic from "next/dynamic";

const BodyMetricsChart = dynamic(
  () =>
    import("@/widgets/user/ui/BodyMetricsChart").then(
      (mod) => mod.BodyMetricsChart,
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
  useDeleteBodyMetric,
  useGetBodyMetrics,
} from "@/entities/user/api/queries";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { SwipeToDelete } from "@/shared/ui/SwipeToDelete";
import { useToast } from "@/shared/ui/toast";
import { ConfirmModal } from "@/shared/ui";

type TimeRange = "1w" | "1m" | "3m" | "all" | "custom";

const rangeLabels: Record<TimeRange, string> = {
  "1w": "1주",
  "1m": "1개월",
  "3m": "3개월",
  all: "전체",
  custom: "직접 설정",
};

export default function BodyMetricsHistoryPage() {
  const { data: rawMetrics = [], isLoading } = useGetBodyMetrics();
  const { mutate: deleteBodyMetricMutate, isPending: isDeleting } =
    useDeleteBodyMetric();
  const { showToast } = useToast();
  const [timeRange, setTimeRange] = useState<TimeRange>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [deleteTargetMetricId, setDeleteTargetMetricId] = useState<
    number | null
  >(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [activeMetrics, setActiveMetrics] = useState<string[]>([
    "weight",
    "skeletalMuscleMass",
    "bodyFatPercentage",
  ]);

  // 최신순으로 정렬된 원본 데이터
  const metrics = useMemo(() => {
    return [...(rawMetrics ?? [])].sort(
      (a, b) =>
        new Date(b.measuredDate).getTime() - new Date(a.measuredDate).getTime(),
    );
  }, [rawMetrics]);

  // 기간 필터링된 데이터 계산
  const filteredData = useMemo(() => {
    if (timeRange === "all") return [...metrics].reverse(); // 차트는 과거순

    if (timeRange === "custom") {
      if (!startDate && !endDate) return [...metrics].reverse();
      return metrics
        .filter((m) => {
          const mDate = new Date(m.measuredDate);
          const start = startDate ? new Date(startDate) : new Date(0);
          const end = endDate ? new Date(endDate) : new Date();
          // 날짜 비교를 위해 시간 제거
          start.setHours(0, 0, 0, 0);
          end.setHours(23, 59, 59, 999);
          return mDate >= start && mDate <= end;
        })
        .reverse();
    }

    const now = new Date();
    const limitDate = new Date();
    if (timeRange === "1w") limitDate.setDate(now.getDate() - 7);
    else if (timeRange === "1m") limitDate.setMonth(now.getMonth() - 1);
    else if (timeRange === "3m") limitDate.setMonth(now.getMonth() - 3);

    return metrics
      .filter((m) => new Date(m.measuredDate) >= limitDate)
      .reverse();
  }, [metrics, timeRange, startDate, endDate]);

  // 인사이트 데이터 계산 (현재 수치 및 증감)
  const insights = useMemo(() => {
    if (metrics.length === 0) return null;
    const latest = metrics[0];
    const prev = metrics[1] || latest;

    const calcDiff = (curr: number, prevVal: number) => {
      const diff = curr - prevVal;
      let status: "up" | "down" | "none" = "none";

      if (diff > 0) {
        status = "up";
      } else if (diff < 0) {
        status = "down";
      }

      return {
        val: Math.abs(diff).toFixed(1),
        status,
      };
    };

    return {
      weight: {
        current: latest.weight,
        diff: calcDiff(latest.weight, prev.weight),
        color: "#3b82f6",
        key: "weight",
        label: "체중",
        unit: "kg",
      },
      muscle: {
        current: latest.skeletalMuscleMass,
        diff:
          latest.skeletalMuscleMass && prev.skeletalMuscleMass
            ? calcDiff(latest.skeletalMuscleMass, prev.skeletalMuscleMass)
            : { val: "0.0", status: "none" },
        color: "#ef4444",
        key: "skeletalMuscleMass",
        label: "골격근량",
        unit: "kg",
      },
      fat: {
        current: latest.bodyFatPercentage,
        diff:
          latest.bodyFatPercentage && prev.bodyFatPercentage
            ? calcDiff(latest.bodyFatPercentage, prev.bodyFatPercentage)
            : { val: "0.0", status: "none" },
        color: "#10b981",
        key: "bodyFatPercentage",
        label: "체지방률",
        unit: "%",
      },
    };
  }, [metrics]);

  const toggleMetric = (key: string) => {
    setActiveMetrics((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleDeleteBodyMetric = (metricId: number) => {
    setDeleteTargetMetricId(metricId);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDeleteBodyMetric = () => {
    if (deleteTargetMetricId === null) {
      return;
    }

    deleteBodyMetricMutate(deleteTargetMetricId, {
      onSuccess: (isSuccess) => {
        if (!isSuccess) {
          showToast("신체 기록 삭제에 실패했습니다.", "error");
          return;
        }
        setIsDeleteModalOpen(false);
        setDeleteTargetMetricId(null);
        showToast("신체 기록이 삭제되었습니다.", "success");
      },
      onError: (error) => {
        console.error("신체 기록 삭제 실패:", error);
        showToast("신체 기록 삭제에 실패했습니다.", "error");
      },
    });
  };

  const handleCloseDeleteModal = () => {
    if (isDeleting) {
      return;
    }

    setIsDeleteModalOpen(false);
    setDeleteTargetMetricId(null);
  };

  let rangeText = "전체 기간";
  if (timeRange === "custom") {
    rangeText = `${startDate || "시작"} ~ ${endDate || "종료"}`;
  } else if (timeRange !== "all") {
    rangeText = `최근 ${rangeLabels[timeRange]}`;
  }

  const getDiffColorClass = (status: string) => {
    if (status === "up") {
      return "text-red-500";
    }
    if (status === "down") {
      return "text-blue-500";
    }
    return "text-gray-400";
  };

  let listContent: React.ReactNode;

  if (isLoading) {
    listContent = (
      <div className="flex justify-center py-10">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-main"></div>
      </div>
    );
  } else if (metrics.length === 0) {
    listContent = (
      <div className="py-8 bg-white rounded-3xl text-center text-gray-500 text-sm border border-gray-100">
        기록된 신체 정보가 없어요.
      </div>
    );
  } else {
    listContent = (
      <div className="flex flex-col gap-3">
        {metrics.map((item) => (
          <SwipeToDelete
            key={item.id}
            onDelete={() => handleDeleteBodyMetric(item.id)}
          >
            <div className="p-5 rounded-3xl bg-white shadow-sm border border-gray-100 flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-gray-400 font-medium">
                  {item.measuredDate}
                </span>
                <span className="text-base font-bold text-gray-800">
                  {item.weight}kg
                </span>
              </div>
              <div className="flex gap-4">
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-gray-400">근육량</span>
                  <span className="text-sm font-bold text-gray-700">
                    {item.skeletalMuscleMass
                      ? `${item.skeletalMuscleMass}kg`
                      : "-"}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-gray-400">체지방</span>
                  <span className="text-sm font-bold text-gray-700">
                    {item.bodyFatPercentage
                      ? `${item.bodyFatPercentage}%`
                      : "-"}
                  </span>
                </div>
              </div>
            </div>
          </SwipeToDelete>
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      <Header title="전체 신체 기록" showBackButton backUrl="/optimistic-update" />

      <main className="px-5 pt-4 flex flex-col gap-6">
        <p className="rounded-2xl bg-sky-50 p-4 text-sm leading-relaxed text-slate-700">
          가상 기록을 왼쪽으로 밀고 삭제를 누르세요. 응답을 1초 지연해 목록에서
          먼저 사라지는 동작을 볼 수 있습니다. 2026-01-08 기록은 삭제 실패 후
          복원되며, 다른 기록은 삭제됩니다.
        </p>
        {/* 기간 필터 탭 */}
        <div className="flex flex-col gap-3">
          <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-gray-100">
            {(["1w", "1m", "3m", "all", "custom"] as TimeRange[]).map(
              (range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`flex-1 py-2 text-[13px] font-semibold rounded-xl transition-all ${
                    timeRange === range
                      ? "bg-main text-white shadow-md shadow-blue-200"
                      : "text-gray-400 hover:text-gray-600"
                  }`}
                >
                  {rangeLabels[range]}
                </button>
              ),
            )}
          </div>

          {timeRange === "custom" && (
            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-top-1 duration-200">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-main transition-colors"
                placeholder="시작일"
              />
              <span className="text-gray-400">~</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:border-main transition-colors"
                placeholder="종료일"
              />
            </div>
          )}
        </div>

        {/* 지표 요약 카드 */}
        <span className="text-xs text-gray-400 flex justify-end">
          {metrics[0]?.measuredDate} 업데이트
        </span>
        <div className="grid grid-cols-3 gap-3">
          {insights &&
            Object.values(insights).map((item) => (
              <button
                key={item.key}
                onClick={() => toggleMetric(item.key)}
                className={`p-3 rounded-2xl flex flex-col gap-1 transition-all border-2 text-left ${
                  activeMetrics.includes(item.key)
                    ? "bg-white border-main shadow-sm"
                    : "bg-gray-50 border-transparent opacity-60"
                }`}
              >
                <span
                  className="text-[12px] font-bold"
                  style={{ color: item.color }}
                >
                  {item.label}
                </span>
                <div className="flex items-baseline gap-0.5">
                  <span className="text-lg font-black text-gray-800">
                    {item.current || "-"}
                  </span>
                  <span className="text-sm text-gray-400">{item.unit}</span>
                </div>
                <div
                  className={`flex items-center text-sm font-bold ${getDiffColorClass(item.diff.status)}`}
                >
                  {item.diff.status === "up" && <TrendingUp size={10} />}
                  {item.diff.status === "down" && <TrendingDown size={10} />}
                  {item.diff.status === "none" && <Minus size={10} />}
                  {item.diff.val}
                </div>
              </button>
            ))}
        </div>

        {/* 메인 차트 */}
        <section className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-800">변화 추이</h3>
            <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-1 rounded-lg">
              {rangeText}
            </span>
          </div>
          <div className="w-full h-72">
            <BodyMetricsChart
              data={filteredData}
              activeMetrics={activeMetrics}
            />
          </div>
        </section>

        {/* 기록 목록 */}
        <section className="flex flex-col gap-4">
          <h3 className="font-bold text-gray-800 ml-1">상세 기록 리스트</h3>
          {listContent}
        </section>
      </main>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={handleCloseDeleteModal}
        onConfirm={handleConfirmDeleteBodyMetric}
        title="신체 기록 삭제"
        description={
          <>
            <p>정말 삭제하시겠어요?</p>
            <br />
            <p>삭제한 기록은 복구할 수 없어요.</p>
          </>
        }
        confirmText="삭제"
        cancelText="취소"
        isDanger={true}
        isLoading={isDeleting}
      />
    </div>
  );
}
