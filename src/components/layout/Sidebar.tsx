"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  BookOpen,
  CalendarRange,
  Bell,
  Settings,
  Sun,
  Moon,
  User,
  Home,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useSidebar } from "./SidebarContext";
import { SettingsModal } from "@/components/settings/SettingsModal";
import { ProfileModal } from "@/components/profile/ProfileModal";
import { useAuth } from "@/contexts/AuthContext";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useNotifications } from "@/hooks/useNotifications";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
 * Sidebar dọc tối giản chuẩn LEVRN:
 * - Thu gọn: 56px, các nút tính năng vừa khít hình tròn (h-9 w-9 rounded-full)
 * - Mở rộng: 220px, hiện icon + chữ
 * - Góc dưới bên trái: Đổi giao diện + Cài đặt + Tài khoản
 */
export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isCollapsed } = useSidebar();
  const { user, signOut } = useAuth();
  const { profile } = useUserProfile();
  const { unreadCount } = useNotifications();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayName =
    profile.fullName ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split("@")[0] : "Sinh viên");
  const displayEmail = profile.email || user?.email || "Chưa đăng nhập";
  const avatarColor = profile.avatarColor || "#C6FF33";
  const avatarInitials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((w: string) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "SV";

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <>
      <aside
        className={cn(
          "hidden lg:flex flex-col bg-[#0D0F14] text-white h-screen fixed left-0 top-0 bottom-0 z-30 select-none border-r border-white/[0.08] justify-between group/sidebar overflow-y-auto overflow-x-hidden",
          isCollapsed ? "w-[56px]" : "w-[220px]",
          className
        )}
      >
        <div>
          {/* Header Logo */}
          <div
            className={cn(
              "h-14 flex items-center border-b border-white/[0.06] overflow-hidden",
              isCollapsed ? "justify-center px-1.5" : "justify-between px-4"
            )}
          >
            {isCollapsed ? (
              <BrandLogo
                variant="icon"
                asLink
                priority
                className="h-8 w-8 rounded-full"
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
          <nav
            onMouseLeave={() => setHoveredHref(null)}
            className={cn(
              "py-3 flex flex-col gap-1.5",
              isCollapsed ? "items-center px-1.5" : "px-2.5"
            )}
          >
            {navigationItems.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const isHovered = hoveredHref === item.href;
              const Icon = item.icon;
              const showUnreadDot = item.href === "/notifications" && unreadCount > 0;

              return (
                <div
                  key={item.href}
                  onMouseEnter={() => setHoveredHref(item.href)}
                  className={cn("relative group/nav", isCollapsed ? "w-9 h-9" : "w-full")}
                >
                  {isHovered && !isActive && (
                    <motion.span
                      layoutId="sidebar-hover-pill"
                      transition={LAYOUT_SPRING}
                      className={cn(
                        "absolute inset-0 bg-white/[0.07] pointer-events-none",
                        isCollapsed ? "rounded-full" : "rounded-md"
                      )}
                      aria-hidden="true"
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={LAYOUT_SPRING}
                      className={cn(
                        "absolute inset-0 bg-[#C6FF33] pointer-events-none",
                        isCollapsed ? "rounded-full" : "rounded-md"
                      )}
                      aria-hidden="true"
                    />
                  )}
                  <Link
                    href={item.href}
                    title={isCollapsed ? item.name : undefined}
                    aria-label={item.name}
                    className={cn(
                      "flex items-center text-sm font-medium transition-colors duration-150 relative z-10 group",
                      isCollapsed
                        ? "justify-center h-9 w-9 rounded-full"
                        : "gap-3 px-3 h-9 rounded-md w-full",
                      isActive
                        ? "text-[#7D39EB] font-semibold"
                        : "text-zinc-400 hover:text-zinc-100"
                    )}
                  >
                    <span className="relative flex items-center justify-center shrink-0">
                      <Icon
                        className={cn(
                          "h-4 w-4 transition-colors duration-150 shrink-0",
                          isActive
                            ? "text-[#7D39EB]"
                            : "text-zinc-400 group-hover:text-zinc-100"
                        )}
                      />
                      {showUnreadDot && (
                        <span
                          className={cn(
                            "absolute -top-1 -right-1 h-2 w-2 rounded-full",
                            isActive ? "bg-[#7D39EB]" : "bg-[#C6FF33]"
                          )}
                        />
                      )}
                    </span>

                    {!isCollapsed && (
                      <span className="truncate">{item.name}</span>
                    )}
                  </Link>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Chân Sidebar: Đổi Sáng/Tối · Cài đặt · Tài khoản */}
        <div
          className={cn(
            "py-2.5 border-t border-white/[0.06] flex flex-col gap-1.5",
            isCollapsed ? "items-center px-1.5" : "px-2.5"
          )}
        >
          {/* 1. Chuyển nhanh Sáng / Tối */}
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className={cn(
                "flex items-center text-xs font-medium transition-colors duration-150 cursor-pointer text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07]",
                isCollapsed
                  ? "justify-center h-9 w-9 rounded-full"
                  : "gap-2.5 px-3 h-9 rounded-md w-full"
              )}
              title={resolvedTheme === "dark" ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"}
              aria-label="Chuyển đổi chế độ sáng/tối"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 shrink-0" />
              ) : (
                <Moon className="h-4 w-4 shrink-0" />
              )}
              {!isCollapsed && (
                <span className="truncate">
                  {resolvedTheme === "dark" ? "Chế độ sáng" : "Chế độ tối"}
                </span>
              )}
            </button>
          )}

          {/* 2. Cài đặt */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className={cn(
              "flex items-center text-xs font-medium transition-colors duration-150 cursor-pointer text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07]",
              isCollapsed
                ? "justify-center h-9 w-9 rounded-full"
                : "gap-2.5 px-3 h-9 rounded-md w-full"
            )}
            title="Cài đặt"
            aria-label="Cài đặt"
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="truncate">Cài đặt</span>}
          </button>

          {/* 3. Tài khoản cá nhân */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex items-center text-xs font-medium transition-colors duration-150 cursor-pointer text-zinc-300 hover:text-white hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF33]",
                  isCollapsed
                    ? "justify-center h-9 w-9 rounded-full p-0.5"
                    : "gap-2.5 px-2.5 h-10 rounded-md w-full"
                )}
                title={`Tài khoản · ${displayName}`}
                aria-label="Menu tài khoản cá nhân"
              >
                <Avatar className="h-7 w-7 rounded-full border border-white/15 shrink-0">
                  <AvatarFallback
                    className="font-semibold text-[11px] rounded-full"
                    style={{
                      backgroundColor: avatarColor,
                      color: avatarColor === "#C6FF33" ? "#7D39EB" : "#FFFFFF",
                    }}
                  >
                    {avatarInitials}
                  </AvatarFallback>
                </Avatar>
                {!isCollapsed && (
                  <div className="min-w-0 flex-1 text-left">
                    <div className="text-xs font-semibold text-white truncate leading-tight">
                      {displayName}
                    </div>
                    <div className="text-[10px] text-zinc-400 truncate leading-tight">
                      {displayEmail}
                    </div>
                  </div>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="right"
              align="end"
              sideOffset={10}
              className="w-56 rounded-lg p-1.5 border-border/80 shadow-sm"
            >
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-xs font-semibold leading-none text-foreground truncate">
                    {displayName}
                  </p>
                  <p className="text-[11px] leading-none text-muted-foreground truncate">
                    {displayEmail}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setProfileModalOpen(true)}
                className="cursor-pointer text-xs rounded-md"
              >
                <User className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                <span>Hồ sơ cá nhân</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setSettingsOpen(true)}
                className="cursor-pointer text-xs rounded-md"
              >
                <Settings className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                <span>Cài đặt ứng dụng</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push("/")}
                className="cursor-pointer text-xs rounded-md"
              >
                <Home className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                <span>Trang giới thiệu</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer text-xs rounded-md text-rose-500 focus:text-rose-500"
              >
                <LogOut className="mr-2 h-3.5 w-3.5" />
                <span>Đăng xuất</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
      <ProfileModal open={profileModalOpen} onOpenChange={setProfileModalOpen} />
    </>
  );
}
