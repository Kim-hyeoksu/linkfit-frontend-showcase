import React, { useState } from "react";
import { Dumbbell, Target, Clock, Hash, Weight } from "lucide-react";
import { useCreateExercise } from "@/entities/exercise/api/queries";
import { useToast } from "@/shared/ui/toast";
import { Modal } from "@/shared/ui/Modal";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (exercise: any) => void;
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

export const CreateExerciseModal = ({ isOpen, onClose, onSuccess }: Props) => {
  const { showToast } = useToast();
  const { mutate: createExercise, isPending } = useCreateExercise();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    bodyPart: "가슴",
    equipment: "맨몸",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeight: 0,
    defaultRestSeconds: 60,
  });

  // 포커스 상태 관리
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const isBodyweight = EQUIPMENT_MAP[formData.equipment] === "bodyweight";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast("운동 이름을 입력해주세요.", "error");
      return;
    }

    createExercise(
      {
        name: formData.name,
        description: formData.description,
        bodyPart: BODY_PART_MAP[formData.bodyPart],
        equipment: EQUIPMENT_MAP[formData.equipment],
        defaultSets: formData.defaultSets,
        defaultReps: formData.defaultReps,
        defaultWeight: formData.defaultWeight,
        defaultRestSeconds: formData.defaultRestSeconds,
        category: "CUSTOM",
      },
      {
        onSuccess: (data) => {
          onSuccess?.(data);
          onClose();
          setFormData({
            name: "",
            description: "",
            bodyPart: "가슴",
            equipment: "맨몸",
            defaultSets: 3,
            defaultReps: 12,
            defaultWeight: 0,
            defaultRestSeconds: 60,
          });
        },
        onError: () => {
          showToast("운동 추가에 실패했습니다.", "error");
        },
      },
    );
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="운동 생성">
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

          {/* 기본 설정 (Optional) */}
          <div className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100 flex flex-col gap-4">
            <h3 className="text-xs font-black text-gray-400 uppercase ml-1 flex items-center gap-2">
              나만의 기본 수치 (선택)
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white p-3 rounded-xl border border-gray-50 shadow-sm flex flex-col gap-1">
                <div className="text-[10px] font-bold text-gray-500">
                  세트수
                </div>
                <input
                  type="number"
                  inputMode="numeric"
                  value={
                    formData.defaultSets === 0 && focusedField === "sets"
                      ? ""
                      : formData.defaultSets
                  }
                  onFocus={(e) => {
                    setFocusedField("sets");
                    e.target.select();
                  }}
                  onBlur={() => setFocusedField(null)}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      defaultSets: Number(e.target.value),
                    })
                  }
                  className="text-base font-black text-gray-800 focus:outline-none w-full"
                />
              </div>

              <div className="bg-white p-3 rounded-xl border border-gray-50 shadow-sm flex flex-col gap-1">
                <div className="text-[10px] font-bold text-gray-500">횟수</div>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={
                      formData.defaultReps === 0 && focusedField === "reps"
                        ? ""
                        : formData.defaultReps
                    }
                    onFocus={(e) => {
                      setFocusedField("reps");
                      e.target.select();
                    }}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        defaultReps: Number(e.target.value),
                      })
                    }
                    className="text-base font-black text-gray-800 focus:outline-none w-full"
                  />
                  <span className="text-[10px] font-bold text-gray-400">
                    회
                  </span>
                </div>
              </div>

              <div className="bg-white p-3 rounded-xl border border-gray-50 shadow-sm flex flex-col gap-1">
                <div className="text-[10px] font-bold text-gray-500">무게</div>
                <div className="flex items-center gap-1">
                  <input
                    type={
                      isBodyweight &&
                      formData.defaultWeight === 0 &&
                      focusedField !== "weight"
                        ? "text"
                        : "number"
                    }
                    inputMode={
                      isBodyweight &&
                      formData.defaultWeight === 0 &&
                      focusedField !== "weight"
                        ? "text"
                        : "decimal"
                    }
                    value={
                      isBodyweight &&
                      formData.defaultWeight === 0 &&
                      focusedField !== "weight"
                        ? "BW"
                        : formData.defaultWeight === 0 &&
                            focusedField === "weight"
                          ? ""
                          : formData.defaultWeight
                    }
                    onFocus={(e) => {
                      setFocusedField("weight");
                      e.target.select();
                    }}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        defaultWeight:
                          e.target.value === "BW" || e.target.value === ""
                            ? 0
                            : Number(e.target.value),
                      })
                    }
                    className="text-base font-black text-gray-800 focus:outline-none w-full"
                  />
                  {!isBodyweight ||
                  formData.defaultWeight !== 0 ||
                  focusedField === "weight" ? (
                    <span className="text-[10px] font-bold text-gray-400">
                      kg
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="bg-white p-3 rounded-xl border border-gray-50 shadow-sm flex flex-col gap-1">
                <div className="text-[10px] font-bold text-gray-500">휴식</div>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={
                      formData.defaultRestSeconds === 0 &&
                      focusedField === "rest"
                        ? ""
                        : formData.defaultRestSeconds
                    }
                    onFocus={(e) => {
                      setFocusedField("rest");
                      e.target.select();
                    }}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        defaultRestSeconds: Number(e.target.value),
                      })
                    }
                    className="text-base font-black text-gray-800 focus:outline-none w-full"
                  />
                  <span className="text-[10px] font-bold text-gray-400">
                    초
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 하단 고정 버튼 */}
        <button
          type="submit"
          disabled={isPending}
          className="w-full h-14 rounded-xl bg-main text-white font-black text-base shadow-lg shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2 mt-auto"
        >
          {isPending ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>추가하기</>
          )}
        </button>
      </form>
    </Modal>
  );
};
