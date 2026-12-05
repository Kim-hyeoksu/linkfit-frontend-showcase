"use client";

import dynamic from "next/dynamic";

const GestureDemo = dynamic(() => import("@/features/gesture-demo/ui/GestureDemo").then((module) => module.GestureDemo), {
  ssr: false,
  loading: () => <p role="status">제스처 예제를 준비하는 중…</p>,
});

export default function GesturesPage() {
  return <GestureDemo />;
}
