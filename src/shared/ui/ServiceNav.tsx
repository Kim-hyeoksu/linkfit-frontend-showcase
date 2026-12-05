"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Dumbbell, GripVertical, MessageCircle, ChartNoAxesCombined } from "lucide-react";

const items = [
  { href: "/", name: "홈", Icon: Home }, { href: "/sessions", name: "운동", Icon: Dumbbell },
  { href: "/gestures", name: "순서 편집", Icon: GripVertical }, { href: "/community", name: "커뮤니티", Icon: MessageCircle },
  { href: "/visualization", name: "운동 분석", Icon: ChartNoAxesCombined },
];

export function ServiceNav() {
  const pathname = usePathname();
  return <nav aria-label="쇼케이스 화면 이동" className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 h-[60px] pb-safe"><div className="w-full h-full flex justify-around items-center">{items.map(({ href, name, Icon }) => {
    const isActive = pathname === href;
    return <Link key={href} href={href} aria-current={isActive ? "page" : undefined} className="flex flex-col items-center justify-center flex-1 h-full transition-colors duration-200" style={{ color: isActive ? "#0ea5e9" : "#9CA3AF" }}><div className="mb-0.5"><Icon size={24} color={isActive ? "#0ea5e9" : "#9CA3AF"} strokeWidth={isActive ? 2.5 : 2} /></div><span className="text-[10px] font-medium">{name}</span></Link>;
  })}</div></nav>;
}
