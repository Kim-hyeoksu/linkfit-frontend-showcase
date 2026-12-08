"use client";

import React from "react";
import dynamic from "next/dynamic";

const DotLottieReact = dynamic(
  () =>
    import("@lottiefiles/dotlottie-react").then((mod) => {
      mod.setWasmUrl("/wasm/dotlottie-player.wasm");
      return mod.DotLottieReact;
    }),
  {
    ssr: false,
    loading: () => (
      <div className="animate-pulse bg-gray-100 rounded-2xl w-full h-full min-h-[100px]" />
    ),
  },
);

interface LottiePlayerProps {
  url: string;
  loop?: boolean;
  autoplay?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * @name LottiePlayer
 * @description .lottie 및 JSON 파일을 지원하는 업그레이드된 애니메이션 플레이어입니다.
 * dotLottie 라이브러리를 dynamic import로 지연 로딩하여 번들 크기를 최적화합니다.
 */
export const LottiePlayer = ({
  url,
  loop = true,
  autoplay = true,
  className,
  style,
}: LottiePlayerProps) => {
  return (
    <div className={className} style={style}>
      <DotLottieReact src={url} loop={loop} autoplay={autoplay} />
    </div>
  );
};
