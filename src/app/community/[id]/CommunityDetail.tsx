"use client";

import { useRouter } from "next/navigation";
import { UserRound } from "lucide-react";
import { Header } from "@/shared/ui/Header";
import { useCommunityPost, useCommunityComments } from "@/entities/community/api/detailQueries";

const formatDate = (date: string) => new Date(date).toLocaleDateString("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" });

export default function CommunityDetail({ postId, viewerName }: { postId: number; viewerName: string }) {
  const router = useRouter();
  const postQuery = useCommunityPost(postId);
  const commentsQuery = useCommunityComments(postId);
  const post = postQuery.data;
  const comments = commentsQuery.data;
  if (!post) return <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
    <p role={postQuery.isError ? "alert" : "status"} className="text-gray-500 mb-4">{postQuery.isError ? "게시글을 불러올 수 없습니다." : "게시글을 불러오는 중…"}</p>
    {postQuery.isError && <button onClick={() => postQuery.refetch()} className="px-4 py-2 bg-main text-white rounded-lg">다시 시도</button>}
  </div>;
  const category = post.category === "WORKOUT" ? "오운완" : "자유게시판";

  return <div className="min-h-screen pb-[60px] bg-[#f2f4f6]">
    <Header title={category} backUrl="/community" />
    <div className="px-4 pt-4">
      <article className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-3"><div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full object-cover flex items-center justify-center bg-slate-100 text-slate-400" aria-hidden="true"><UserRound size={22} /></div>
          <div><div className="flex items-center gap-2"><span className="text-[15px] font-semibold text-gray-900">{post.author.name}</span></div>
            <div className="flex items-center gap-1 text-[13px] text-gray-500"><span>{formatDate(post.createdAt)}</span><span>•</span><span>{category}</span></div>
          </div>
        </div></div>
        <p className="text-[15px] text-gray-800 leading-relaxed mb-3 whitespace-pre-wrap" data-testid="detail-content">{post.content}</p>
      </article>
    </div>
    <div className="pt-6 pb-6 px-4">
      <h2 className="text-[17px] font-bold text-gray-900 mb-4">댓글 {comments?.totalElements ?? 0}</h2>
      {commentsQuery.isPending && <p role="status" className="py-8 text-center text-gray-500">댓글을 불러오는 중…</p>}
      {commentsQuery.isError && <div role="alert" className="text-sm text-red-500 mb-4">댓글을 갱신하지 못했습니다.<button onClick={() => commentsQuery.refetch()} className="ml-2 underline">댓글 다시 시도</button></div>}
      {comments && !comments.content.length && <p className="text-center py-8 text-gray-500 text-[14px]">아직 댓글이 없습니다.</p>}
      <div className="space-y-4" data-testid="detail-comments">{comments?.content.map((comment) => <div className="flex gap-3" key={comment.id}>
        <div className="w-9 h-9 rounded-full object-cover flex-shrink-0 flex items-center justify-center bg-slate-100 text-slate-400" aria-hidden="true"><UserRound size={20} /></div>
        <div className="flex-1 min-w-0"><div className="flex items-center justify-between gap-2"><span className="text-[14px] font-semibold text-gray-900">{comment.author.name}</span></div>
          <p className="text-[14px] text-gray-700 leading-relaxed whitespace-pre-wrap">{comment.content}</p>
          <span className="text-[12px] text-gray-400 mr-2">{formatDate(comment.createdAt)}</span>
        </div>
      </div>)}</div>
    </div>
    <details className="dev-tools"><summary>구현 확인 도구 <span>상세·댓글 SSR과 캐시 확인</span></summary><div className="dev-tools-body">
      <p>{viewerName} · 게시글과 댓글 첫 페이지를 서버에서 병렬 조회했습니다. 두 데이터는 최초 HTML과 Query 캐시에 포함됩니다.</p>
      <p>서버 HTTP·개인화 HTML은 공유 캐시를 사용하지 않고, 브라우저 Query 캐시의 staleTime은 30초입니다.</p>
      <div className="toolbar"><button disabled={commentsQuery.isFetching} onClick={() => commentsQuery.refetch()}>댓글만 새로고침</button><button onClick={() => router.refresh()}>서버에서 다시 조회</button><a className="text-main underline" href="/login">사용자 변경</a></div>
      <p>공개 예제는 조회만 제공합니다. 작성·삭제·좋아요·답글 기능과 운영 성능 측정은 포함하지 않습니다.</p>
    </div></details>
  </div>;
}
