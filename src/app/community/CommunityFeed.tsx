"use client";

import { useState } from "react";
import Link from "next/link";
import { Header } from "@/shared/ui/Header";
import { UserRound } from "lucide-react";
import { useCommunityFeed } from "@/entities/community/api/feedQueries";
import type { FeedCategory } from "@/entities/community/api/feedTypes";

const tabs: { category: FeedCategory; label: string }[] = [
  { category: "ALL", label: "전체" }, { category: "WORKOUT", label: "오운완" }, { category: "FREE", label: "자유" },
];

export default function CommunityFeed({ viewerName }: { viewerName: string }) {
  const [category, setCategory] = useState<FeedCategory>("ALL");
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useCommunityFeed(category);
  return <div className="bg-[#f2f4f6] min-h-screen pb-32">
    <Header title="커뮤니티" showBackButton={false} />
    <div className="bg-white border-b border-slate-200 sticky top-[64px] z-40"><div className="flex overflow-x-auto scrollbar-hide px-4">{tabs.map((tab) => <button aria-pressed={category === tab.category} key={tab.category} onClick={() => setCategory(tab.category)} className={`flex-shrink-0 px-4 py-3 text-[15px] font-medium transition-all ${category === tab.category ? "text-main border-b-2 border-main" : "text-gray-500 border-b-2 border-transparent"}`}>{tab.label}</button>)}</div></div>
    <div className="px-4 pt-2">
      {isPending && <p role="status" className="py-20 text-center text-gray-500">게시글을 불러오는 중…</p>}
      {isError && <div role="alert" className="py-20 text-center"><p className="text-gray-500 mb-4">목록을 불러오지 못했습니다.</p><button onClick={() => refetch()} className="px-4 py-2 bg-main text-white rounded-lg hover:bg-[#0c94d1]">다시 시도</button></div>}
      {data?.pages.flatMap((page) => page.content).map((post) => <Link href={`/community/${post.id}`} prefetch={false} className="block mb-5" key={post.id}><article className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 cursor-pointer hover:shadow-md transition-all duration-300">
        <div className="flex items-center justify-between mb-3"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-full object-cover flex items-center justify-center bg-slate-100 text-slate-400" aria-hidden="true"><UserRound size={22} /></div><div><div className="flex items-center gap-2"><span className="text-[15px] font-bold text-gray-900">{post.author.name}</span></div><div className="flex items-center gap-1 text-[13px] text-gray-500"><span>{new Date(post.createdAt).toLocaleDateString("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" })}</span><span>•</span><span>{post.category === "WORKOUT" ? "오운완" : "자유게시판"}</span></div></div></div></div>
        <p className="text-[15px] leading-relaxed mb-3 whitespace-pre-wrap line-clamp-3 text-gray-800">{post.content}</p>
      </article></Link>)}
      {hasNextPage && <button className="w-full py-3 text-sm text-slate-500 bg-white rounded-xl border border-slate-100" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>{isFetchingNextPage ? "불러오는 중…" : "다음 페이지"}</button>}
    </div>
    <details className="dev-tools"><summary>구현 확인 도구 <span>SSR·사용자 격리 확인</span></summary><div className="dev-tools-body"><p>{viewerName} · 첫 목록은 서버 HTML에 포함됩니다.</p><a href="/login" className="text-main underline">사용자 변경</a><p>원본 커뮤니티의 헤더·탭·카드 스타일을 사용하며, 지원하는 조회 경로만 연결했습니다. 좋아요·댓글은 이 화면에 포함하지 않습니다.</p></div></details>
  </div>;
}
