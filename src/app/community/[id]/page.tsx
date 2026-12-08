import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "@/features/auth/api/getServerSession";
import { CommunitySession } from "@/features/auth/ui/CommunitySession";
import {
  getServerComments,
  getServerPost,
} from "@/entities/community/api/getPostDetail.server";
import {
  COMMUNITY_QUERY_KEYS,
  POSTS_STALE_TIME,
} from "@/entities/community/api/queryKeys";
import { ServerApiError } from "@/shared/api/server";
import { AppShell } from "@/widgets/app-shell/ui/AppShell";
import CommunityUnavailable from "../CommunityUnavailable";
import CommunityDetail from "./CommunityDetail";

export const dynamic = "force-dynamic";

export default async function CommunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const postId = Number(id);

  if (!Number.isInteger(postId) || postId <= 0) {
    notFound();
  }

  try {
    const { user, accessToken } = await getServerSession();
    // 게시글 상세와 댓글 목록을 병렬 조회해 서버 순차 대기(TTFB)를 최소화
    const [post, comments] = await Promise.all([
      getServerPost(accessToken, postId),
      getServerComments(accessToken, postId),
    ]);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: POSTS_STALE_TIME } },
    });
    queryClient.setQueryData(COMMUNITY_QUERY_KEYS.postDetail(postId), post);
    queryClient.setQueryData(COMMUNITY_QUERY_KEYS.comments(postId), comments);

    return (
      <CommunitySession key={user.id} user={user}>
        <AppShell userType={user.userType}>
          <HydrationBoundary state={dehydrate(queryClient)}>
            <CommunityDetail
              postId={postId}
              initialUserType={user.userType}
              initialTimestamp={Date.now()}
            />
          </HydrationBoundary>
        </AppShell>
      </CommunitySession>
    );
  } catch (error) {
    if (error instanceof ServerApiError) {
      if (error.status === 401) redirect("/login");
      if (error.status === 404) notFound();
      return <CommunityUnavailable />;
    }
    throw error;
  }
}
