import "./globals.css";
import localFont from "next/font/local";
import { Providers } from "./providers";
import { ShowcaseShell } from "@/shared/ui/ShowcaseShell";

const pretendard = localFont({ src: "../../public/fonts/PretendardVariable.ttf", display: "swap", weight: "100 900" });
export const metadata = { title: "Linkfit · Frontend Showcase", description: "실제 Linkfit 컴포넌트와 가상 데이터로 확인하는 프론트엔드 사례" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body className={`${pretendard.className} flex flex-col min-h-screen`}><Providers><ShowcaseShell>{children}</ShowcaseShell></Providers></body></html>;
}
