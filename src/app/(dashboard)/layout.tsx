import React from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { SidebarSpacer } from "@/components/layout/SidebarSpacer";
import { Topbar } from "@/components/layout/Topbar";
import { SidebarProvider } from "@/components/layout/SidebarContext";
import { AuthGuard } from "@/components/auth/AuthGuard";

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
        <div className="relative min-h-screen bg-background text-foreground flex flex-row overflow-x-clip">
          {/* Ánh sáng studio tím-oải hương cực dịu (Dark Mode) đồng bộ Home 3D & Auth */}
          <div
            className="pointer-events-none fixed -top-40 left-1/4 h-[460px] w-[560px] hidden dark:block opacity-20 blur-[130px] z-0"
            style={{
              background:
                "radial-gradient(circle, rgba(125,57,235,0.45) 0%, rgba(9,10,14,0) 70%)",
            }}
          />

          {/* 1. Sidebar dọc bên trái cố định (fixed) cho desktop */}
          <Sidebar />

          {/* 2. Khoảng trống giữ chỗ cho Sidebar cố định */}
          <SidebarSpacer />

          {/* 3. Cột nội dung chính chứa Topbar và nội dung trang */}
          <div className="relative z-10 flex-1 flex flex-col min-w-0">
            {/* Topbar ngang sticky trên cùng */}
            <Topbar />

            {/* Khu vực nội dung hiển thị của từng trang */}
            <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  );
}
