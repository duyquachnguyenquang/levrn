"use client";

import React from "react";
import { cn } from "@/lib/utils";

function Bone({ className }: { className?: string }) {
  return <div className={cn("levrn-skeleton rounded-xs", className)} aria-hidden="true" />;
}

/**
 * Khung xương 4 ô KPI Strip chuẩn Swiss Tech
 */
function KpiStripSkeleton() {
  return (
    <div className="shrink-0 rounded-lg border border-border/80 bg-card overflow-hidden">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border/60">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="px-3.5 py-2.5 sm:px-4 sm:py-3 space-y-2">
            <Bone className="h-3 w-16" />
            <div className="flex items-baseline justify-between gap-2">
              <Bone className="h-6 w-14 rounded-sm" />
              <Bone className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Khung xương thanh tìm kiếm + 2 nút Sắp xếp / Bộ lọc
 */
function ListToolbarSkeleton() {
  return (
    <div className="shrink-0 w-full flex items-center gap-2">
      <Bone className="flex-1 h-10 sm:h-9 rounded-md border border-border/60" />
      <Bone className="h-10 w-10 sm:h-9 sm:w-9 rounded-md border border-border/60 shrink-0" />
      <Bone className="h-10 w-10 sm:h-9 sm:w-9 rounded-md border border-border/60 shrink-0" />
    </div>
  );
}

/**
 * Khung xương Header trang chuẩn LEVRN
 */
function PageHeaderSkeleton({ buttons = 3 }: { buttons?: number }) {
  return (
    <div className="shrink-0 flex items-center justify-between gap-3 pb-2.5 border-b border-border/60">
      <Bone className="h-7 w-32 rounded-sm" />
      <div className="flex items-center gap-1.5 sm:gap-2">
        {Array.from({ length: buttons }).map((_, i) => (
          <Bone key={i} className="h-10 w-10 sm:h-9 sm:w-9 rounded-md" />
        ))}
      </div>
    </div>
  );
}

/**
 * Khung xương danh sách bảng dữ liệu (Môn học / Nhóm / Kế hoạch)
 */
export function TabContentSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex-1 min-h-0 rounded-lg border border-border/80 bg-card overflow-hidden flex flex-col">
      <div className="h-10 px-4 border-b border-border/70 bg-muted/30 flex items-center justify-between gap-4 shrink-0">
        <Bone className="h-3 w-14" />
        <Bone className="h-3 w-40 flex-1 max-w-[220px]" />
        <Bone className="h-3 w-16 hidden sm:block" />
        <Bone className="h-3 w-20 hidden md:block" />
        <Bone className="h-3 w-16" />
      </div>
      <div className="flex-1 min-h-0 divide-y divide-border/50 overflow-hidden">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Bone className="w-14 h-5 rounded-xs shrink-0" />
              <div className="space-y-1.5 flex-1 min-w-0">
                <Bone className="h-3.5 w-3/5 max-w-[260px]" />
                <Bone className="h-2.5 w-2/5 max-w-[160px]" />
              </div>
            </div>
            <Bone className="h-5 w-16 rounded-xs hidden sm:block shrink-0" />
            <Bone className="h-5 w-20 rounded-xs hidden md:block shrink-0" />
            <div className="flex items-center gap-1.5 shrink-0">
              <Bone className="h-8 w-8 rounded-md" />
              <Bone className="h-8 w-8 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Khung xương thích ứng theo route khi chuyển trang trong (dashboard)
 */
export function PageSkeleton({ pathname }: { pathname: string }) {
  // 1. Dashboard 3 cột (6 / 3 / 3)
  if (pathname === "/dashboard" || pathname === "/") {
    return (
      <div
        className="flex flex-col gap-3.5 lg:h-[calc(100vh-3.5rem-2.5rem)] lg:min-h-[540px] lg:overflow-hidden"
        aria-busy="true"
        aria-label="Đang tải Tổng quan"
      >
        <KpiStripSkeleton />

        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Cột 1: Lịch học (6/12) */}
          <div className="lg:col-span-6 rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 flex flex-col gap-3 min-h-[380px] lg:min-h-0">
            <div className="flex items-center justify-between pb-2.5 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Bone className="h-4 w-16" />
                <Bone className="h-3.5 w-14" />
              </div>
              <div className="flex items-center gap-1.5">
                <Bone className="h-8 w-8 rounded-md" />
                <Bone className="h-8 w-8 rounded-md" />
                <Bone className="h-8 w-8 rounded-md" />
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 35 }).map((_, i) => (
                <Bone key={i} className="h-12 sm:h-[52px] rounded-md" />
              ))}
            </div>
            <div className="pt-2 border-t border-border/60 space-y-2 flex-1 min-h-0">
              <Bone className="h-3.5 w-36" />
              <Bone className="h-12 w-full rounded-md" />
            </div>
          </div>

          {/* Cột 2: Nhiệm vụ (3/12) */}
          <div className="lg:col-span-3 rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 flex flex-col gap-3 min-h-[300px] lg:min-h-0">
            <div className="flex items-center justify-between pb-2.5 border-b border-border/60">
              <Bone className="h-4 w-20" />
              <div className="flex items-center gap-1.5">
                <Bone className="h-8 w-8 rounded-md" />
                <Bone className="h-8 w-8 rounded-md" />
              </div>
            </div>
            <div className="space-y-2 flex-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-2.5 rounded-md border border-border/60 space-y-2">
                  <div className="flex items-center gap-2">
                    <Bone className="w-14 h-5 rounded-xs shrink-0" />
                    <Bone className="h-3.5 flex-1" />
                  </div>
                  <Bone className="h-2.5 w-28 ml-16" />
                </div>
              ))}
            </div>
          </div>

          {/* Cột 3: Tập trung + Chuyên cần (3/12) */}
          <div className="lg:col-span-3 flex flex-col gap-3.5 min-h-0">
            <div className="lg:h-[44%] rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 flex flex-col justify-between min-h-[180px]">
              <div className="flex items-center justify-between pb-2 border-b border-border/60">
                <Bone className="h-4 w-24" />
                <Bone className="h-3 w-16" />
              </div>
              <div className="grid grid-cols-7 gap-1.5 items-end flex-1 pt-4">
                {[38, 62, 24, 52, 74, 46, 85].map((h, i) => (
                  <div key={i} className="flex flex-col items-center justify-end h-full gap-1.5">
                    <div className="w-full max-w-[22px] flex-1 flex items-end">
                      <div className="w-full" style={{ height: `${h}%` }}>
                        <Bone className="w-full h-full rounded-t-xs" />
                      </div>
                    </div>
                    <Bone className="h-2.5 w-4" />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex-1 rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 flex flex-col gap-3 min-h-[180px]">
              <div className="flex items-center justify-between pb-2 border-b border-border/60">
                <Bone className="h-4 w-28" />
                <Bone className="h-3 w-6" />
              </div>
              <div className="space-y-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <Bone className="w-14 h-5 rounded-xs shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <Bone className="h-3 w-28" />
                        <Bone className="h-3 w-8" />
                      </div>
                      <Bone className="h-1.5 w-full rounded-xs" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Trang Thông báo
  if (pathname.startsWith("/notifications")) {
    return (
      <div
        className="flex flex-col gap-3.5 h-[calc(100vh-3.5rem-1.75rem)] sm:h-[calc(100vh-3.5rem-2rem)] lg:h-[calc(100vh-3.5rem-2.5rem)] min-h-[480px] overflow-hidden"
        aria-busy="true"
        aria-label="Đang tải Thông báo"
      >
        <PageHeaderSkeleton buttons={3} />
        <ListToolbarSkeleton />
        <div className="flex-1 min-h-0 space-y-2.5 overflow-hidden">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="rounded-lg border border-border/80 bg-card p-4 flex items-start gap-3"
            >
              <Bone className="h-9 w-9 rounded-md shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Bone className="h-4 w-16 rounded-xs" />
                  <Bone className="h-3 w-20" />
                </div>
                <Bone className="h-4 w-3/5 max-w-[320px]" />
                <Bone className="h-3 w-4/5 max-w-[440px]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. Trang danh sách chuẩn (Môn học / Nhóm / Kế hoạch / khác)
  return (
    <div
      className="flex flex-col gap-3.5 h-[calc(100vh-3.5rem-1.75rem)] sm:h-[calc(100vh-3.5rem-2rem)] lg:h-[calc(100vh-3.5rem-2.5rem)] min-h-[480px] overflow-hidden"
      aria-busy="true"
      aria-label="Đang tải trang"
    >
      <PageHeaderSkeleton buttons={3} />
      <KpiStripSkeleton />
      <ListToolbarSkeleton />
      <TabContentSkeleton rows={6} />
    </div>
  );
}
