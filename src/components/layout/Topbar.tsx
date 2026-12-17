"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useAuth } from "@/contexts/AuthContext";
import {
  Bell,
  Sun,
  Moon,
  User,
  Settings,
  LogOut,
  CheckCircle2,
  BookOpen,
  Search,
  ArrowUpRight,
  AlertTriangle,
  Clock,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MobileNav } from "./MobileNav";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useNotifications } from "@/hooks/useNotifications";
import { useUserProfile } from "@/hooks/useUserProfile";
import { useAppSettings } from "@/hooks/useAppSettings";
import { ProfileModal } from "@/components/profile/ProfileModal";
import Link from "next/link";
import { cn } from "@/lib/utils";

const pageTitles: Record<string, string> = {
  "/dashboard": "Tổng quan",
  "/subjects": "Môn học",
  "/grades": "Điểm số",
  "/groups": "Nhóm",
  "/plans": "Kế hoạch",
  "/notifications": "Thông báo",
  "/sessions": "Tập trung",
  "/goals": "Mục tiêu",
  "/stats": "Thống kê",
};


/**
 * Topbar ngang phong cách hiện đại với thanh tìm kiếm nhanh dạng pill và widgets
 */
export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { profile } = useUserProfile();
  const { settings } = useAppSettings();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayName = profile.fullName || user?.user_metadata?.full_name || (user?.email ? user.email.split("@")[0] : "Sinh viên");
  const displayEmail = profile.email || user?.email || "Chưa đăng nhập";
  const avatarColor = profile.avatarColor || "#7D39EB";
  const avatarInitials = displayName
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

  const currentTitle =
    pageTitles[pathname] ||
    (pathname.startsWith("/subjects")
      ? "Môn học"
      : pathname.startsWith("/plans")
      ? "Kế hoạch"
      : "LEVRN");

  return (
    <header className="h-14 sticky top-0 z-40 w-full border-b border-border/80 bg-background/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 flex items-center justify-between">
      {/* Cụm bên trái: Hamburger + Icon logo nhỏ (mobile) + Tiêu đề trang */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 lg:hidden">
          <MobileNav />
          <BrandLogo
            variant="icon"
            asLink
            className="h-7 w-7 rounded-md"
            alt="LEVRN"
          />
        </div>
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h1 className="text-sm sm:text-base font-semibold text-foreground tracking-tight truncate">
            {currentTitle}
          </h1>
          {pathname === "/dashboard" && (
            <span className="hidden sm:inline text-xs font-mono tabular-nums text-muted-foreground shrink-0">
              {settings.currentSemester}
            </span>
          )}
        </div>
      </div>

      {/* Cụm bên phải: Notification + Theme toggle + Avatar */}
      <div className="flex items-center gap-2">
        {/* 1. Notifications Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-8 sm:w-8 text-muted-foreground hover:text-foreground bg-card border border-border/80 hover:bg-muted/50 transition-colors duration-150 cursor-pointer"
              aria-label="Xem thông báo"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-xs bg-[#C6FF33] text-black font-semibold font-mono tabular-nums text-[10px] flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-3 rounded-lg border-border/80 bg-card shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <span className="text-xs font-semibold text-foreground">
                Thông báo {unreadCount > 0 ? `(${unreadCount} mới)` : ""}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllAsRead()}
                  className="text-[11px] text-[#7D39EB] font-medium hover:underline cursor-pointer"
                >
                  Đánh dấu đã đọc
                </button>
              )}
            </div>

            <div className="mt-2 space-y-2 max-h-72 overflow-y-auto">
              {notifications.slice(0, 4).map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  className={cn(
                    "flex items-start gap-2.5 p-2 rounded-md transition-colors cursor-pointer",
                    !notif.read
                      ? "bg-[#7D39EB]/10 border border-[#7D39EB]/20 hover:bg-[#7D39EB]/15"
                      : "hover:bg-muted/50 border border-transparent"
                  )}
                >
                  <div className="mt-0.5 shrink-0">
                    {notif.type === "warning" ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                    ) : notif.type === "deadline" ? (
                      <Clock className="h-3.5 w-3.5 text-red-500" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#C6FF33]" />
                    )}
                  </div>
                  <div className="text-xs min-w-0 flex-1">
                    <p className="font-semibold text-foreground truncate">{notif.title}</p>
                    <p className="text-muted-foreground text-[11px] line-clamp-2 mt-0.5">
                      {notif.message}
                    </p>
                  </div>
                </div>
              ))}

              {notifications.length === 0 && (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  Không có thông báo mới
                </div>
              )}
            </div>

            <div className="pt-2 mt-2 border-t border-border/50 text-center">
              <Link
                href="/notifications"
                className="text-xs font-bold text-[#7D39EB] hover:underline inline-flex items-center gap-1"
              >
                <span>Xem tất cả thông báo</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </PopoverContent>
        </Popover>

        {/* 2. Theme Toggle Button */}
        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-8 sm:w-8 text-muted-foreground hover:text-foreground bg-card border border-border/80 hover:bg-muted/50 transition-colors duration-150 cursor-pointer"
            aria-label="Chuyển đổi chế độ sáng/tối"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-foreground" />
            ) : (
              <Moon className="h-4 w-4 text-foreground" />
            )}
          </Button>
        )}

        {/* 3. Account Dropdown Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="relative min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-8 sm:w-8 rounded-md p-0 border border-border/80 hover:border-[#7D39EB] transition-colors cursor-pointer"
              aria-label="Menu tài khoản cá nhân"
            >
              <Avatar className="h-full w-full rounded-md">
                <AvatarFallback
                  className="font-semibold text-xs rounded-md"
                  style={{
                    backgroundColor: avatarColor,
                    color: avatarColor === "#C6FF33" ? "#000000" : "#FFFFFF",
                  }}
                >
                  {avatarInitials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-lg p-1.5 border-border/80 shadow-sm">
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <p className="text-xs font-bold leading-none text-foreground truncate">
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
              className="gap-2 cursor-pointer text-xs rounded-md transition-colors hover:bg-muted/80 font-semibold"
            >
              <User className="h-4 w-4 text-[#7D39EB]" />
              <span>Thông tin cá nhân</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              asChild
              className="gap-2 cursor-pointer text-xs rounded-md transition-colors hover:bg-muted/80 font-semibold"
            >
              <Link href="/">
                <Home className="h-4 w-4 text-muted-foreground" />
                <span>Trang chủ giới thiệu</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {user ? (
              <DropdownMenuItem
                onClick={handleLogout}
                className="gap-2 text-destructive focus:text-destructive cursor-pointer text-xs rounded-md transition-colors hover:bg-destructive/10"
              >
                <LogOut className="h-4 w-4" />
                <span>Đăng xuất</span>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem asChild className="gap-2 cursor-pointer text-xs rounded-md transition-colors hover:bg-muted/80">
                <Link href="/login">
                  <User className="h-4 w-4 text-[#7D39EB]" />
                  <span>Đăng nhập</span>
                </Link>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Modal điều chỉnh thông tin cá nhân */}
      <ProfileModal
        open={profileModalOpen}
        onOpenChange={setProfileModalOpen}
      />
    </header>
  );
}
