"use client";

import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { ServiceNav } from "./ServiceNav";

export function ShowcaseShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/community" || pathname.startsWith("/community/")) return <>{children}</>;
  const servicePage = ["/sessions", "/gestures"].includes(pathname) || pathname === "/body-metrics/history" || pathname.startsWith("/exercises/history") || (pathname.startsWith("/workout/plans/") || pathname.startsWith("/workout/sessions/"));
  return <div className="flex flex-col min-h-screen relative bg-[#f8fafc]">
    <main className="flex-grow w-full max-w-xl mx-auto">
      {!servicePage && <Header title="Linkfit" showBackButton={pathname !== "/"} backUrl="/" />}
      <div className={servicePage ? "" : "showcase-content"}>{children}</div>
    </main>
    {!servicePage && <ServiceNav />}
  </div>;
}
