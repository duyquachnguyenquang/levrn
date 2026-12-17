"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  CalendarRange,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Users,
  Bell,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useSidebar } from "./SidebarContext";
import { motion } from "motion/react";
import { LAYOUT_SPRING } from "@/components/ui/motion";

// Danh sách menu điều hướng chính
export const navigationItems = [
  {
    name: "Tổng quan",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Môn học",
    href: "/subjects",
    icon: BookOpen,
  },
  {
    name: "Nhóm",
    href: "/groups",
    icon: Users,
  },
  {
    name: "Điểm số",
    href: "/grades",
    icon: GraduationCap,
  },
  {
    name: "Kế hoạch",
    href: "/plans",
    icon: CalendarRange,
  },
  {
    name: "Thông báo",
    href: "/notifications",
    icon: Bell,
  },
];


interface SidebarProps {
  className?: string;
}

/**
 * Sidebar dọc chuẩn vibe công nghệ:
 * - Thu gọn: 72px, chỉ hiện icon, hover hiện floating tooltip
 * - Mở rộng: 240px, hiện đầy đủ icon + chữ
 * - Nút mũi tên chuyển đổi mượt mà
 * - Các box giảm bo tròn (~5-10%), chuẩn cứng cáp tech
 */
export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname();
  const { isCollapsed, toggleSidebar } = useSidebar();

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col bg-[#0D0F14] text-white h-screen fixed left-0 top-0 bottom-0 z-30 select-none border-r border-white/[0.08] justify-between group/sidebar overflow-y-auto overflow-x-hidden",
        isCollapsed ? "w-[72px]" : "w-[240px]",
        className
      )}
    >
      {/* Nút mũi tên chuyển đổi giữa rút gọn và đầy đủ */}
      <button
        onClick={toggleSidebar}
        aria-label={isCollapsed ? "Mở rộng thanh menu" : "Thu gọn thanh menu"}
        title={isCollapsed ? "Mở rộng thanh menu" : "Thu gọn thanh menu"}
        className={cn(
          "absolute -right-3 top-4 z-40 h-6 w-6 rounded-md bg-[#161820] border border-white/15 flex items-center justify-center text-zinc-400 hover:text-white hover:border-white/30 transition-colors duration-150 cursor-pointer active:scale-95",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
        )}
      >
        {isCollapsed ? (
          <ChevronRight className="h-3.5 w-3.5" />
        ) : (
          <ChevronLeft className="h-3.5 w-3.5" />
        )}
      </button>

      <div>
        {/* Header Logo */}
        <div
          className={cn(
            "h-14 flex items-center border-b border-white/[0.06] overflow-hidden",
            isCollapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          {isCollapsed ? (
            <BrandLogo
              variant="icon"
              asLink
              priority
              className="h-8 w-8"
              alt="LEVRN"
            />
          ) : (
            <div className="flex items-center gap-2 w-full">
              <BrandLogo
                variant="wordmark"
                asLink
                priority
                className="h-8 px-2 py-1"
                alt="LEVRN"
              />
            </div>
          )}
        </div>

        {/* Navigation Menu Links */}
        <nav className={cn("py-3 space-y-1", isCollapsed ? "px-2" : "px-2.5")}>
          {navigationItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <div key={item.href} className="relative group/nav">
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center rounded-md text-sm font-medium transition-colors duration-150 relative group",
                    isCollapsed
                      ? "justify-center h-9 w-full"
                      : "gap-3 px-3 h-9",
                    isActive
                      ? "bg-white/[0.08] text-white font-semibold"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-bar"
                      transition={LAYOUT_SPRING}
                      className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-xs bg-[#7D39EB]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn(
                      "h-4 w-4 transition-colors duration-150 shrink-0",
                      isActive
                        ? "text-white"
                        : "text-zinc-400 group-hover:text-zinc-100"
                    )}
                  />

                  {!isCollapsed && (
                    <span className="truncate">{item.name}</span>
                  )}
                </Link>

                {isCollapsed && (
                  <div className="absolute left-full ml-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-[#161820] text-white text-xs font-medium rounded-md border border-white/10 whitespace-nowrap opacity-0 -translate-x-1 pointer-events-none group-hover/nav:opacity-100 group-hover/nav:translate-x-0 transition-[opacity,transform] duration-150 z-50 flex items-center gap-1.5">
                    <span>{item.name}</span>
                    {isActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C6FF33]" />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Chân Sidebar: Lối tắt Phiên tập trung (phẳng hairline) */}
      <div className={cn("p-2.5 border-t border-white/[0.06]", isCollapsed && "px-2")}>
        <Link
          href="/sessions"
          className={cn(
            "flex items-center rounded-md text-xs font-medium transition-colors duration-150",
            isCollapsed
              ? "justify-center h-9 w-full"
              : "justify-between px-3 h-9",
            pathname.startsWith("/sessions")
              ? "bg-white/[0.08] text-white font-semibold"
              : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
          )}
          title="Phiên tập trung"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Timer className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="truncate">Tập trung</span>}
          </span>
          {!isCollapsed && (
            <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
          )}
        </Link>
      </div>
    </aside>
  );
}
