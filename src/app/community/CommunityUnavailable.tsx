"use client";

import { useRouter } from "next/navigation";

export default function CommunityUnavailable() {
  const router = useRouter();
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center" role="alert">
      <h1 className="text-xl font-bold">커뮤니티에 연결하지 못했습니다.</h1>
      <p className="text-gray-500">잠시 후 다시 시도해 주세요.</p>
      <button onClick={() => router.refresh()} className="rounded-xl bg-main px-5 py-3 text-white">
        다시 시도
      </button>
    </main>
  );
}
