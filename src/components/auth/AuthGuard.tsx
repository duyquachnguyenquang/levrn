"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { BrandLogo } from "@/components/ui/brand-logo";

interface AuthGuardProps {
  children: React.ReactNode;
}

/**
 * Bảo vệ toàn bộ các trang trong nhóm (dashboard).
 * - Chưa đăng nhập -> tự động chuyển hướng sang /login?next=<đường dẫn hiện tại>
 * - Đổi tài khoản -> ép remount cây con theo user.id để không dính state cũ
 */
export function AuthGuard({ children }: AuthGuardProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !user) {
      const nextParam =
        pathname && pathname !== "/dashboard"
          ? `?mode=signin&next=${encodeURIComponent(pathname)}`
          : "?mode=signin";
      router.replace(`/login${nextParam}`);
    }
  }, [user, isLoading, router, pathname]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center gap-4 bg-background text-foreground">
        <BrandLogo variant="wordmark" className="h-9" />
        <div className="h-5 w-5 border-2 border-[#7D39EB] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <React.Fragment key={user.id}>{children}</React.Fragment>;
}
