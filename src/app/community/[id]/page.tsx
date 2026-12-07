import { QueryClient, dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "@/features/auth/api/getServerSession";
import { AppShell } from "@/widgets/app-shell/ui/AppShell";
import { CommunitySession } from "@/features/auth/ui/CommunitySession";
import { getServerPostDetail } from "@/entities/community/api/getPostDetail.server";
import { FEED_QUERY_KEYS, FEED_STALE_TIME } from "@/entities/community/api/feedConfig";
import { ServerApiError } from "@/shared/api/server";
import CommunityUnavailable from "../CommunityUnavailable";
import CommunityDetail from "./CommunityDetail";

export const dynamic = "force-dynamic";

export default async function CommunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isSafeInteger(postId) || postId <= 0) notFound();

  try {
    const { user, accessToken } = await getServerSession();
    const { post, comments } = await getServerPostDetail(accessToken, postId);
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: FEED_STALE_TIME } } });
    client.setQueryData(FEED_QUERY_KEYS.detail(postId), post);
    client.setQueryData(FEED_QUERY_KEYS.comments(postId), comments);
    return <CommunitySession key={user.id} user={user}>
      <AppShell userType={user.userType}>
      <HydrationBoundary state={dehydrate(client)}><CommunityDetail postId={postId} viewerName={user.name} /></HydrationBoundary>
      </AppShell>
    </CommunitySession>;
  } catch (error) {
    if (!(error instanceof ServerApiError)) throw error;
    if (error.status === 401) redirect("/login");
    if (error.status === 404) notFound();
    return <CommunityUnavailable />;
  }
}
