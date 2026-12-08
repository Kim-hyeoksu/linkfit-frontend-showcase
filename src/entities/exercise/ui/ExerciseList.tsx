"use client";

import Image from "next/image";
import { Dumbbell, Plus } from "lucide-react";
import { Exercise } from "@/entities/exercise";

interface ExerciseListProps {
  exercises: Exercise[];
  onSelect?: (exercise: Exercise) => void;
  onCreateCustom?: () => void;
}

const getImageUrl = (ex: Exercise) => {
  const exRecord = ex as unknown as Record<string, string>;
  const path = ex.imagePath || exRecord.exerciseImagePath || exRecord.imageUrl;
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `https://linkfit-image-bucket-2026.s3.us-east-1.amazonaws.com/exercises/${path.split("/").pop()}`;
};

export function ExerciseList({
  exercises,
  onSelect,
  onCreateCustom,
}: ExerciseListProps) {
  return (
    <div className="flex flex-col gap-3">
      {onCreateCustom && (
        <div
          onClick={onCreateCustom}
          className="bg-main/5 p-4 rounded-xl border-2 border-dashed border-main/30 flex justify-between items-center cursor-pointer hover:bg-main/10 transition-all group"
        >
          <div>
            <div className="text-[10px] font-bold text-main mb-0.5">
              찾는 운동이 없나요?
            </div>
            <div className="font-black text-gray-900 group-hover:text-main transition-colors">
              운동 직접 추가하기
            </div>
          </div>
          <div className="w-12 h-12 bg-main rounded-full flex items-center justify-center text-white shadow-lg shadow-main/20 group-hover:scale-110 transition-transform">
            <Plus size={24} strokeWidth={3} />
          </div>
        </div>
      )}

      {exercises.map((exercise) => (
        <div
          key={exercise.id}
          onClick={() => onSelect?.(exercise)}
          className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex justify-between items-center cursor-pointer hover:border-main/20 transition-all active:scale-[0.98]"
        >
          <div className="flex flex-col gap-1">
            <div className="font-bold text-gray-900">{exercise.name}</div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full font-bold">
                {exercise.bodyPart}
              </span>
              <span className="text-[10px] text-gray-400 font-medium">
                {exercise.equipment}
              </span>
            </div>
          </div>
          <div className="w-16 h-16 bg-slate-50 flex-shrink-0 rounded-xl overflow-hidden shadow-inner border border-slate-100 flex items-center justify-center relative">
            {getImageUrl(exercise) ? (
              <Image
                src={getImageUrl(exercise)!}
                alt={exercise.name}
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <Dumbbell size={24} className="text-slate-300" />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
