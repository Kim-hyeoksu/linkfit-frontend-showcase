import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { redirect } from "next/navigation";
import { getServerSession } from "@/features/auth/api/getServerSession";
import { CommunitySession } from "@/features/auth/ui/CommunitySession";
import { getServerPosts } from "@/entities/community/api/getPosts.server";
import { COMMUNITY_QUERY_KEYS, POSTS_STALE_TIME } from "@/entities/community/api/queryKeys";
import { ServerApiError } from "@/shared/api/server";
import { AppShell } from "@/widgets/app-shell/ui/AppShell";
import CommunityFeed from "./CommunityFeed";
import CommunityUnavailable from "./CommunityUnavailable";

export const dynamic = "force-dynamic";

export default async function CommunityPage() {
  try {
    const { user, accessToken } = await getServerSession();
    const posts = await getServerPosts(accessToken);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: POSTS_STALE_TIME } },
    });
    queryClient.setQueryData(COMMUNITY_QUERY_KEYS.postList(), {
      pages: [posts],
      pageParams: [0],
    });

    return (
      <CommunitySession key={user.id} user={user}>
        <AppShell userType={user.userType}>
          <HydrationBoundary state={dehydrate(queryClient)}>
            <CommunityFeed initialUserType={user.userType} initialTimestamp={Date.now()} />
          </HydrationBoundary>
        </AppShell>
      </CommunitySession>
    );
  } catch (error) {
    if (error instanceof ServerApiError) {
      if (error.status === 401) redirect("/login");
      return <CommunityUnavailable />;
    }
    throw error;
  }
}
