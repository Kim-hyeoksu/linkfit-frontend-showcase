import React, { useState, useEffect } from "react";
import { Dumbbell, Target, Clock, Hash, Weight } from "lucide-react";
import { useUpdateExercise } from "@/entities/exercise/api/queries";
import { useToast } from "@/shared/ui/toast";
import { Modal } from "@/shared/ui/Modal";
import { Exercise } from "@/entities/exercise/model/types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  exercise: Exercise | null;
  onSuccess?: () => void;
}

const BODY_PART_MAP: Record<string, string> = {
  가슴: "chest",
  등: "back",
  하체: "legs",
  어깨: "shoulders",
  팔: "arms",
  복근: "abs",
  전신: "fullbody",
  기타: "etc",
};
const BODY_PARTS = Object.keys(BODY_PART_MAP);

const EQUIPMENT_MAP: Record<string, string> = {
  맨몸: "bodyweight",
  바벨: "barbell",
  덤벨: "dumbbell",
  핀머신: "selectorized",
  원판머신: "plateloaded",
  케이블: "cable",
};
const EQUIPMENTS = Object.keys(EQUIPMENT_MAP);

// Helper to find Korean key from English value
const findKeyByValue = (obj: Record<string, string>, value: string) => {
  return Object.keys(obj).find((key) => obj[key] === value?.toLowerCase()) || "";
};

export const UpdateExerciseModal = ({ isOpen, onClose, exercise, onSuccess }: Props) => {
  const { showToast } = useToast();
  const { mutate: updateExercise, isPending } = useUpdateExercise();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    bodyPart: "가슴",
    equipment: "맨몸",
  });

  useEffect(() => {
    if (exercise && isOpen) {
      setFormData({
        name: exercise.name || "",
        description: exercise.description || "",
        bodyPart: findKeyByValue(BODY_PART_MAP, exercise.bodyPart) || "기타",
        equipment: findKeyByValue(EQUIPMENT_MAP, exercise.equipment) || "맨몸",
      });
    }
  }, [exercise, isOpen]);

  const isChanged =
    exercise &&
    (formData.name !== (exercise.name || "") ||
      formData.description !== (exercise.description || "") ||
      formData.bodyPart !== (findKeyByValue(BODY_PART_MAP, exercise.bodyPart) || "기타") ||
      formData.equipment !== (findKeyByValue(EQUIPMENT_MAP, exercise.equipment) || "맨몸"));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exercise) return;
    if (!formData.name.trim()) {
      showToast("운동 이름을 입력해주세요.", "error");
      return;
    }

    updateExercise(
      {
        exerciseId: exercise.id,
        data: {
          name: formData.name,
          description: formData.description,
          bodyPart: BODY_PART_MAP[formData.bodyPart],
          equipment: EQUIPMENT_MAP[formData.equipment],
          category: exercise.category || "strength",
        },
      },
      {
        onSuccess: () => {
          showToast("운동이 성공적으로 수정되었습니다.");
          onSuccess?.();
          onClose();
        },
        onError: () => {
          showToast("운동 수정에 실패했습니다.", "error");
        },
      },
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="운동 수정">
      <form onSubmit={handleSubmit} className="flex flex-col">
        {/* 스크롤 가능한 입력 영역 */}
        <div className="flex flex-col gap-6 max-h-[60vh] overflow-y-auto px-1 -mx-1 mb-6 scrollbar-hide">
          {/* 기본 정보 */}
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-gray-700 ml-1">
                운동 이름
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <Dumbbell size={18} />
                </div>
                <input
                  type="text"
                  placeholder="예: 덤벨 숄더 프레스"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full h-12 pl-12 pr-4 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-main outline-none text-gray-800 font-semibold transition-all text-sm"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-gray-700 ml-1">
                운동 설명 (선택)
              </label>
              <div className="relative">
                <textarea
                  placeholder="운동 방법이나 주의사항을 적어주세요."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full h-24 p-4 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-main outline-none text-gray-800 font-medium transition-all text-sm resize-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-gray-700 ml-1">
                운동 부위
              </label>
              <div className="flex flex-wrap gap-2">
                {BODY_PARTS.map((part) => (
                  <button
                    type="button"
                    key={part}
                    onClick={() => setFormData({ ...formData, bodyPart: part })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border-2 ${
                      formData.bodyPart === part
                        ? "bg-main border-main text-white shadow-sm"
                        : "bg-white border-gray-100 text-gray-400 hover:border-gray-200"
                    }`}
                  >
                    {part}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-gray-700 ml-1">
                유형
              </label>
              <div className="flex flex-wrap gap-2">
                {EQUIPMENTS.map((eq) => (
                  <button
                    type="button"
                    key={eq}
                    onClick={() => setFormData({ ...formData, equipment: eq })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border-2 ${
                      formData.equipment === eq
                        ? "bg-main border-main text-white shadow-sm"
                        : "bg-white border-gray-100 text-gray-400 hover:border-gray-200"
                    }`}
                  >
                    {eq}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 하단 고정 버튼 */}
        <button
          type="submit"
          disabled={isPending || !isChanged}
          className="w-full h-14 rounded-xl bg-main text-white font-black text-base shadow-lg shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale disabled:active:scale-100 flex items-center justify-center gap-2 mt-auto"
        >
          {isPending ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>수정하기</>
          )}
        </button>
      </form>
    </Modal>
  );
};
