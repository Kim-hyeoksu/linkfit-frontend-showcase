import { Suspense } from "react";
import { CommunityMockControls } from "@/shared/ui/CommunityMockControls";
import { BottomNavBar } from "@/shared/ui/BottomNavBar";
import { ActiveSessionFABBoundary } from "@/widgets/floating";
import { GlobalMatchingModal } from "@/features/matching";
import type { User } from "@/entities/user/model/types";

export function AppShell({
  children,
  userType,
}: {
  children: React.ReactNode;
  userType?: User["userType"];
}) {
  return (
    <div className="flex flex-col min-h-screen relative">
      <main className="flex-grow w-full max-w-xl mx-auto">{children}</main>
      <ActiveSessionFABBoundary />
      <BottomNavBar initialUserType={userType} />
      <CommunityMockControls />
      <Suspense fallback={null}>
        <GlobalMatchingModal />
      </Suspense>
    </div>
  );
}
