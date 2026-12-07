"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { ConfirmModal } from "@/shared/ui/ConfirmModal";
import { useToast } from "@/shared/ui/toast";
import {
  useAcceptMatching,
  useRejectMatching,
  useGetUserMe,
  useUpdateTraineeMatchingInfo,
} from "@/entities/user/api/queries";


export const GlobalMatchingModal = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { data: user } = useGetUserMe();
  const isTrainer = user?.userType === "TRAINER";

  const [matchingId, setMatchingId] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [setupTraineeId, setSetupTraineeId] = useState<number | null>(null);
  const [setupTraineeName, setSetupTraineeName] = useState("");

  const { showToast } = useToast();

  const [realNameInput, setRealNameInput] = useState("");
  const [totalInput, setTotalInput] = useState<number | "">(20);
  const [remainingInput, setRemainingInput] = useState<number | "">(20);

  const acceptMutation = useAcceptMatching();
  const rejectMutation = useRejectMatching();
  const updateInfoMutation = useUpdateTraineeMatchingInfo();

  useEffect(() => {
    if (!isTrainer) return;

    const completedIdStr = searchParams.get("completedMatchingId");
    const traineeIdStr = searchParams.get("traineeId");
    const traineeNameStr = searchParams.get("traineeName");

    if (completedIdStr && traineeIdStr) {
      const parsedTraineeId = parseInt(traineeIdStr, 10);
      if (!isNaN(parsedTraineeId)) {
        setSetupTraineeId(parsedTraineeId);
        setSetupTraineeName(traineeNameStr || "");
        setRealNameInput(traineeNameStr || "");
        setTotalInput(20);
        setRemainingInput(20);
        setIsSetupOpen(true);
        return;
      }
    }

    const idStr = searchParams.get("matchingId");
    if (idStr) {
      const parsedId = parseInt(idStr, 10);
      if (!isNaN(parsedId)) {

        const stored = localStorage.getItem("showcase_processed_matchings");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed[parsedId]) {
            console.log(
              `[GlobalMatchingModal] MatchingId ${parsedId} is already processed. Skipping.`,
            );
            return;
          }
        }
        setMatchingId(parsedId);
        setIsOpen(true);
      }
    }
  }, [searchParams, isTrainer]);

  useEffect(() => {
    if (!isTrainer) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;

        if (data?.type === "MATCHING_REQUEST_MODAL" && data?.url) {
          const url: string = data.url;
          const urlParams = url.split("?")[1];
          const params = new URLSearchParams(urlParams);

          const compIdStr = params.get("completedMatchingId");
          const traineeIdStr = params.get("traineeId");
          const traineeNameStr = params.get("traineeName");

          if (compIdStr && traineeIdStr) {

            const parsedTraineeId = parseInt(traineeIdStr, 10);
            if (!isNaN(parsedTraineeId)) {
              if (isSetupOpen) {
                console.log(
                  "[GlobalMatchingModal] Setup modal is already open. Ignoring duplicate event.",
                );
                return;
              }
              setSetupTraineeId(parsedTraineeId);
              setSetupTraineeName(traineeNameStr || "");
              setRealNameInput(traineeNameStr || "");
              setTotalInput(20);
              setRemainingInput(20);
              setIsSetupOpen(true);
            }
          } else {

            const mIdStr = params.get("matchingId");
            if (mIdStr) {
              const incomingId = parseInt(mIdStr, 10);

              const stored = localStorage.getItem("showcase_processed_matchings");
              if (stored) {
                const parsed = JSON.parse(stored);
                if (parsed[incomingId]) {
                  console.log(
                    `[GlobalMatchingModal] Realtime matchingId ${incomingId} already processed. Skipping.`,
                  );
                  return;
                }
              }
              setMatchingId(incomingId);
              setIsOpen(true);
            }
          }
        }
      } catch (e) {

      }
    };

    window.addEventListener("message", handleMessage);
    document.addEventListener("message" as any, handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
      document.removeEventListener("message" as any, handleMessage);
    };
  }, [isTrainer]);

  const saveStatusToLocalStorage = (
    id: number,
    status: "accepted" | "rejected",
  ) => {
    try {
      const stored = localStorage.getItem("showcase_processed_matchings") || "{}";
      const parsed = JSON.parse(stored);
      parsed[id] = status;
      localStorage.setItem("showcase_processed_matchings", JSON.stringify(parsed));
    } catch (e) {
      console.error("Failed to save status to localStorage", e);
    }
  };

  const cleanUrlParams = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("matchingId");
    params.delete("completedMatchingId");
    params.delete("traineeId");
    params.delete("traineeName");
    const queryStr = params.toString();
    router.replace(queryStr ? `${pathname}?${queryStr}` : pathname);
  };

  const handleAccept = () => {
    if (matchingId) {
      acceptMutation.mutate(matchingId, {
        onSuccess: (data) => {
          saveStatusToLocalStorage(matchingId, "accepted");
          setIsOpen(false);
          cleanUrlParams();
          setMatchingId(null);

          if (data?.traineeId) {
            setSetupTraineeId(data.traineeId);
            setSetupTraineeName(data.traineeName || "");
            setRealNameInput(data.traineeName || "");
            setTotalInput(20);
            setRemainingInput(20);
            setIsSetupOpen(true);
          }
        },
      });
    }
  };

  const handleReject = () => {
    if (matchingId) {
      rejectMutation.mutate(matchingId, {
        onSuccess: () => {
          saveStatusToLocalStorage(matchingId, "rejected");
          setIsOpen(false);
          cleanUrlParams();
          setMatchingId(null);
        },
      });
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    cleanUrlParams();
    setMatchingId(null);
  };

  const handleSetupSave = () => {
    if (setupTraineeId) {
      updateInfoMutation.mutate(
        {
          traineeId: setupTraineeId,
          realName: realNameInput,
          totalSessions: totalInput === "" ? 0 : totalInput,
          remainingSessions: remainingInput === "" ? 0 : remainingInput,
        },
        {
          onSuccess: () => {
            showToast("회원 정보가 성공적으로 설정되었습니다.", "success");
            setIsSetupOpen(false);
            const targetTraineeId = setupTraineeId;
            cleanUrlParams();
            setSetupTraineeId(null);
            router.push(`/members/${targetTraineeId}`);
          },
        },
      );
    }
  };

  const handleSetupClose = () => {
    setIsSetupOpen(false);
    cleanUrlParams();
    setSetupTraineeId(null);
  };

  return (
    <>

      <ConfirmModal
        isOpen={isOpen && matchingId !== null}
        onClose={handleClose}
        onConfirm={handleAccept}
        onCancel={handleReject}
        title="1:1 PT 매칭 신청 수락"
        description="새로운 회원님이 매칭 신청을 보냈습니다. 매칭을 수락하시겠습니까?"
        confirmText="수락"
        cancelText="거절"
        isLoading={acceptMutation.isPending || rejectMutation.isPending}
      />


      <ConfirmModal
        isOpen={isSetupOpen && setupTraineeId !== null}
        onClose={handleSetupClose}
        onConfirm={handleSetupSave}
        title="회원 매칭 정보 설정"
        confirmText="저장"
        cancelText="건너뛰기"
        isLoading={updateInfoMutation.isPending}
        description={
          <div className="flex flex-col gap-4 text-left w-full mt-4">
            <p className="text-sm text-slate-500 text-center mb-2 leading-relaxed">
              매칭이 성사되었습니다! <br />
              회원의 관리용 실명과 PT 세션 정보를 설정해 주세요.
            </p>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-600">
                회원 본명
              </label>
              <input
                type="text"
                value={realNameInput}
                onChange={(e) => setRealNameInput(e.target.value)}
                placeholder="회원의 실제 본명을 입력하세요"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-main focus:ring-1 focus:ring-main transition-all font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-600">
                  총 PT 횟수
                </label>
                <input
                  type="number"
                  value={totalInput}
                  onChange={(e) =>
                    setTotalInput(e.target.value === "" ? "" : (parseInt(e.target.value, 10) || 0))
                  }
                  placeholder="예: 20"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-main focus:ring-1 focus:ring-main transition-all font-semibold"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-600">
                  잔여 PT 횟수
                </label>
                <input
                  type="number"
                  value={remainingInput}
                  onChange={(e) =>
                    setRemainingInput(e.target.value === "" ? "" : (parseInt(e.target.value, 10) || 0))
                  }
                  placeholder="예: 20"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:border-main focus:ring-1 focus:ring-main transition-all font-semibold"
                />
              </div>
            </div>
          </div>
        }
      />
    </>
  );
};
