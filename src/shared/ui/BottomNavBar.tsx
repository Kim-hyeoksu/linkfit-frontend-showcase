"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAtomValue } from "jotai";
import { userState } from "@/entities/user/model/userState";
import {
  Home,
  Dumbbell,
  Utensils,
  Users,
  User,
  MessageCircle,
} from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: (isActive: boolean) => React.ReactNode;
}

const navItems: NavItem[] = [
  {
    name: "홈",
    href: "/",
    icon: (isActive) => (
      <Home
        size={24}
        color={isActive ? "#0ea5e9" : "#9CA3AF"}
        strokeWidth={isActive ? 2.5 : 2}
      />
    ),
  },
  {
    name: "운동",
    href: "/workout/programs",
    icon: (isActive) => (
      <Dumbbell
        size={24}
        color={isActive ? "#0ea5e9" : "#9CA3AF"}
        strokeWidth={isActive ? 2.5 : 2}
      />
    ),
  },
  {
    name: "식단",
    href: "/diet",
    icon: (isActive) => (
      <Utensils
        size={24}
        color={isActive ? "#0ea5e9" : "#9CA3AF"}
        strokeWidth={isActive ? 2.5 : 2}
      />
    ),
  },
  {
    name: "회원관리",
    href: "/members",
    icon: (isActive) => (
      <Users
        size={24}
        color={isActive ? "#0ea5e9" : "#9CA3AF"}
        strokeWidth={isActive ? 2.5 : 2}
      />
    ),
  },
  {
    name: "마이",
    href: "/mypage",
    icon: (isActive) => (
      <User
        size={24}
        color={isActive ? "#0ea5e9" : "#9CA3AF"}
        strokeWidth={isActive ? 2.5 : 2}
      />
    ),
  },
];

const communityNavItem: NavItem = {
  name: "커뮤니티",
  href: "/community",
  icon: (isActive) => (
    <MessageCircle
      size={24}
      color={isActive ? "#0ea5e9" : "#9CA3AF"}
      strokeWidth={isActive ? 2.5 : 2}
    />
  ),
};

export const BottomNavBar = ({ initialUserType }: { initialUserType?: string }) => {
  const pathname = usePathname();
  const user = useAtomValue(userState);
  const userType = initialUserType ?? user?.userType;
  const isHealthMaster = userType === "HEALTH_MASTER";
  const isTrainer = userType === "TRAINER";

  let visibleNavItems: NavItem[] = [
    navItems[0],
    navItems[1],
    navItems[2],
    communityNavItem,
    navItems[4],
  ];

  if (isHealthMaster) {
    visibleNavItems = [
      navItems[0],
      navItems[1],
      navItems[2],
      communityNavItem,
      navItems[3],
      navItems[4],
    ];
  } else if (isTrainer) {
    visibleNavItems = [
      navItems[0], // 홈
      navItems[1], // 운동
      navItems[3], // 회원관리
      navItems[2], // 식단
      navItems[4], // 마이
    ];
  }

  const isPlanDetailPage =
    /^\/workout\/plans\/[^\/]+$/.test(pathname) ||
    /^\/workout\/programs\/[^\/]+\/[^\/]+\/[^\/]+$/.test(pathname) ||
    /^\/workout\/programs\/add$/.test(pathname) ||
    /^\/workout\/sessions\/[^\/]+\/complete$/.test(pathname);

  if (isPlanDetailPage) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 h-[60px] pb-safe">
      <div className="w-full h-full flex justify-around items-center">
        {visibleNavItems.map((item) => {
          let isActive = false;

          if (item.name === "운동") {
            isActive = pathname.startsWith("/workout");
          } else if (item.name === "마이") {
            isActive =
              pathname.startsWith("/mypage") ||
              pathname.startsWith("/onboarding") ||
              pathname.startsWith("/body-metrics") ||
              pathname.startsWith("/privacy") ||
              pathname.startsWith("/exercises/history") ||
              pathname.startsWith("/goals");
          } else if (item.href === "/") {
            isActive = pathname === "/";
          } else {
            isActive = pathname.startsWith(item.href);
          }

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`
                flex flex-col items-center justify-center
                flex-1 h-full
                transition-colors duration-200
              `}
              style={{ color: isActive ? "#0ea5e9" : "#9CA3AF" }}
            >
              <div className="mb-0.5">{item.icon(isActive)}</div>
              <span className="text-[10px] font-medium">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
