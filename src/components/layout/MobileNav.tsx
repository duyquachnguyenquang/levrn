"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ArrowUpRight, Timer } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { navigationItems } from "./Sidebar";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useUserProfile } from "@/hooks/useUserProfile";
import { ProfileModal } from "@/components/profile/ProfileModal";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { LAYOUT_SPRING } from "@/components/ui/motion";

/**
 * MobileNav Drawer phong cách Eduplex: nền tối #13151B, active item Lime #C6FF33
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const pathname = usePathname();
  const { profile } = useUserProfile();

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden rounded-lg min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 text-muted-foreground hover:text-foreground flex items-center justify-center"
            aria-label="Mở menu di động"
            title="Mở menu di động"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>

        <SheetContent
          side="left"
          className="w-[260px] p-0 flex flex-col bg-[#0D0F14] text-white border-r border-white/[0.08]"
        >
          {/* Header Logo */}
          <div className="h-14 flex items-center px-5 border-b border-white/[0.06]">
            <BrandLogo
              variant="wordmark"
              asLink
              priority
              className="h-8 px-2 py-1"
              alt="LEVRN"
            />
          </div>

          {/* Danh sách Menu */}
          <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
            {navigationItems.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "relative flex items-center gap-3 px-3 h-10 rounded-md text-sm font-medium transition-colors duration-150",
                    isActive
                      ? "bg-white/[0.08] text-white font-semibold"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobile-nav-active-bar"
                      transition={LAYOUT_SPRING}
                      className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-xs bg-[#7D39EB]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-white" : "text-zinc-400"
                    )}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}

            <div className="pt-2 border-t border-white/[0.08] mt-2 space-y-1">
              <Link
                href="/sessions"
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center justify-between px-3 h-10 rounded-md text-sm font-medium transition-colors",
                  pathname.startsWith("/sessions")
                    ? "bg-white/[0.08] text-white font-semibold"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                )}
              >
                <span className="flex items-center gap-3">
                  <Timer className="h-4 w-4 shrink-0" />
                  <span>Tập trung</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setProfileOpen(true);
                }}
                className="w-full flex items-center gap-3 px-3 h-10 rounded-md text-sm font-medium text-zinc-300 hover:text-white hover:bg-white/[0.04] transition-colors text-left"
              >
                <div
                  className="h-5 w-5 rounded-xs flex items-center justify-center text-[10px] font-semibold text-white shrink-0"
                  style={{
                    backgroundColor: profile.avatarColor || "#7D39EB",
                    color: profile.avatarColor === "#C6FF33" ? "#000" : "#fff",
                  }}
                >
                  {(profile.fullName || "S").charAt(0).toUpperCase()}
                </div>
                <span className="truncate">Tài khoản</span>
              </button>
            </div>
          </nav>
        </SheetContent>
      </Sheet>

      {/* Modal điều chỉnh thông tin cá nhân trên mobile */}
      <ProfileModal open={profileOpen} onOpenChange={setProfileOpen} />
    </>
  );
}
