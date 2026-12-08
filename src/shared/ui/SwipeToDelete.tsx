"use client";

import React, { ReactNode, useRef, useEffect } from "react";
import { motion, PanInfo, useAnimation } from "framer-motion";
import { Trash2 } from "lucide-react";

interface SwipeToDeleteProps {
  children: ReactNode;
  onDelete: () => void;
  disabled?: boolean;
}

export const SwipeToDelete = ({
  children,
  onDelete,
  disabled = false,
}: SwipeToDeleteProps) => {
  const controls = useAnimation();
  const threshold = -80; // 이 이상 밀면 삭제 버튼 노출 유지
  const containerRef = useRef<HTMLDivElement>(null);

  const [isSwiping, setIsSwiping] = React.useState(false);

  // 다른 아이템이 열릴 때 나를 닫는 로직
  useEffect(() => {
    const handleOtherOpen = () => {
      if (isSwiping) {
        controls.start({ x: 0 });
        setIsSwiping(false);
      }
    };

    window.addEventListener("SWIPE_OPEN", handleOtherOpen);
    return () => window.removeEventListener("SWIPE_OPEN", handleOtherOpen);
  }, [isSwiping, controls]);

  const onDragStart = () => {
    if (!disabled) {
      // 내가 드래그를 시작하면 다른 아이템들에게 닫으라고 신호를 보냄
      window.dispatchEvent(new CustomEvent("SWIPE_OPEN"));
      setIsSwiping(true);
    }
  };

  const onDragEnd = async (event: any, info: PanInfo) => {
    if (disabled) return;

    if (info.offset.x < threshold) {
      await controls.start({ x: threshold });
    } else {
      await controls.start({ x: 0 });
      setIsSwiping(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        controls.start({ x: 0 });
        setIsSwiping(false);
      }
    };

    if (isSwiping) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isSwiping, controls]);

  return (
    <div className="relative overflow-hidden rounded-[28px] isolate transform-gpu" ref={containerRef}>
      {/* Background Delete Button - 스와이프 중에만 보이거나 위치 조정 */}
      <div
        className={`absolute inset-y-0 right-0 flex justify-end bg-red-500 transition-opacity duration-200 ${
          isSwiping ? "opacity-100" : "opacity-0"
        }`}
        style={{ width: "100%" }}
        onClick={onDelete}
      >
        <div className="flex flex-col items-center justify-center text-white w-[80px]">
          <Trash2 size={22} />
          <span className="text-[11px] font-bold mt-1">삭제</span>
        </div>
      </div>

      {/* Foreground Content */}
      <motion.div
        drag={disabled ? false : "x"}
        dragConstraints={{ left: threshold, right: 0 }}
        dragElastic={{ left: 0.1, right: 0 }}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        animate={controls}
        className="relative bg-white z-10 rounded-[28px] isolate transform-gpu"
        style={{ touchAction: "pan-y" }}
      >
        {children}
      </motion.div>
    </div>
  );
};
