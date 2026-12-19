import React from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { SidebarSpacer } from "@/components/layout/SidebarSpacer";
import { Topbar } from "@/components/layout/Topbar";
import { SidebarProvider } from "@/components/layout/SidebarContext";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { PageTransition } from "@/components/ui/motion";
import { UsageTimeTracker } from "@/hooks/useActiveUsageTime";
import { GoogleAutoSyncListener } from "@/hooks/useGoogleAutoSync";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

/**
 * Layout chính cho toàn bộ các trang thuộc nhóm (dashboard)
 * Được bọc bởi AuthGuard để yêu cầu đăng nhập trước khi truy cập dữ liệu cá nhân
 */
export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <AuthGuard>
      <SidebarProvider>
        <UsageTimeTracker />
        <GoogleAutoSyncListener />
        <div className="relative min-h-screen bg-background text-foreground flex flex-row overflow-x-clip">
          {/* 1. Sidebar dọc bên trái cố định (fixed) cho desktop */}
          <Sidebar />

          {/* 2. Khoảng trống giữ chỗ cho Sidebar cố định */}
          <SidebarSpacer />

          {/* 3. Cột nội dung chính chứa Topbar và nội dung trang */}
          <div className="relative z-10 flex-1 flex flex-col min-w-0">
            {/* Topbar ngang sticky trên cùng */}
            <Topbar />

            {/* Khu vực nội dung hiển thị của từng trang */}
            <main className="flex-1 p-3.5 sm:p-4 lg:p-5 max-w-[1600px] w-full mx-auto">
              <PageTransition>{children}</PageTransition>
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  );
}
