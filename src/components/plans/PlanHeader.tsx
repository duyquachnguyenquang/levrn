"use client";

import React from "react";
import {
  CalendarClock,
  Plus,
  RefreshCw,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LedTicker } from "@/components/ui/led-ticker";
import { cn } from "@/lib/utils";

interface PlanHeaderProps {
  stats: {
    overdueCount: number;
    weekCount: number;
    weekCompletedCount: number;
    totalCompleted: number;
    totalCount: number;
    weekProgressPercent: number;
  };
  isRefreshing: boolean;
  onRefresh: () => void;
  onAddNew: () => void;
  onGoogleTasks?: () => void;
  isSupabaseActive?: boolean;
  errorMessage?: string | null;
}

export function PlanHeader({
  stats,
  isRefreshing,
  onRefresh,
  onAddNew,
  onGoogleTasks,
  isSupabaseActive = true,
  errorMessage,
}: PlanHeaderProps) {
  return (
    <div className="space-y-4 animate-in fade-in-50 duration-300">
      {/* 1. Header Trang: Tiêu đề + Nút Làm mới & Thêm mới luôn cùng hàng */}
      <div className="flex flex-row items-center justify-between gap-2 sm:gap-4 pb-2 border-b border-border/50">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-md bg-[#7D39EB]/15 flex items-center justify-center text-[#7D39EB] shrink-0">
            <CalendarClock className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <h2 className="text-lg sm:text-2xl md:text-3xl font-bold text-foreground tracking-tight truncate">
            Kế hoạch học tập
          </h2>
        </div>

        {/* Cụm nút thao tác bên phải: Google Tasks + Làm mới + Thêm (+) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Nút Đồng bộ Google Tasks */}
          {onGoogleTasks && (
            <Button
              variant="outline"
              size="icon"
              onClick={onGoogleTasks}
              className="rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 border-border/70 text-muted-foreground hover:text-[#7D39EB] hover:border-[#7D39EB]/60 hover:bg-[#7D39EB]/10 transition-colors active:scale-95 shrink-0"
              title="Đồng bộ nhiệm vụ lên Google Tasks"
              aria-label="Đồng bộ Google Tasks"
            >
              <ExternalLink className="h-4 w-4" />
            </Button>
          )}

          <Button
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 border-border/70 text-muted-foreground hover:text-foreground transition-colors active:scale-95 shrink-0"
            title="Tải lại dữ liệu"
            aria-label="Tải lại dữ liệu"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </Button>

          <Button
            size="icon"
            onClick={onAddNew}
            className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 bg-[#C6FF33] hover:bg-[#B5F51B] text-black font-bold rounded-md shadow-md transition-colors duration-200 active:scale-95 shrink-0"
            title="Thêm nhiệm vụ"
            aria-label="Thêm nhiệm vụ"
          >
            <Plus className="h-4.5 w-4.5 stroke-[3]" />
          </Button>
        </div>
      </div>

      {/* Thông báo hướng dẫn nếu chưa tạo bảng study_tasks trên Supabase */}
      {errorMessage && !isSupabaseActive && (
        <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Đã kết nối Supabase, cần khởi tạo bảng 'study_tasks':</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Vào <strong>Supabase Dashboard → SQL Editor</strong> và chạy mục 4 trong file{" "}
                <code className="px-1.5 py-0.5 rounded bg-muted font-mono">supabase_schema.sql</code>.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={onRefresh}
            className="shrink-0 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-md text-xs h-7 active:scale-95"
          >
            Kiểm tra lại
          </Button>
        </div>
      )}

      {/* 2. 4 Box chỉ số tinh gọn (Unslop: tập trung số liệu, không ô icon màu filler) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {/* Box 1: Số nhiệm vụ Quá hạn */}
        <Card
          className={cn(
            "rounded-lg border bg-card p-3.5 sm:p-4 transition-colors",
            stats.overdueCount > 0
              ? "border-destructive/50 bg-destructive/[0.04]"
              : "border-border/80 hover:border-border"
          )}
        >
          <span
            className={cn(
              "text-xs font-medium block truncate",
              stats.overdueCount > 0 ? "text-destructive" : "text-muted-foreground"
            )}
          >
            Quá hạn
          </span>
          <LedTicker className="mt-1.5">
            <div className="flex items-baseline gap-1.5">
              <span
                className={cn(
                  "text-xl sm:text-2xl font-bold font-mono",
                  stats.overdueCount > 0 ? "text-destructive" : "text-foreground"
                )}
              >
                {stats.overdueCount}
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                nhiệm vụ
              </span>
            </div>
          </LedTicker>
        </Card>

        {/* Box 2: Số nhiệm vụ trong tuần */}
        <Card className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 transition-colors hover:border-border">
          <span className="text-xs font-medium text-muted-foreground block truncate">
            Trong tuần
          </span>
          <LedTicker className="mt-1.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-bold font-mono text-foreground">
                {stats.weekCount}
              </span>
              <span className="text-xs font-medium text-muted-foreground">nhiệm vụ</span>
            </div>
          </LedTicker>
        </Card>

        {/* Box 3: Số nhiệm vụ đã hoàn thành */}
        <Card className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 transition-colors hover:border-border">
          <span className="text-xs font-medium text-muted-foreground block truncate">
            Đã hoàn thành
          </span>
          <LedTicker className="mt-1.5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-bold font-mono text-[#10B981] dark:text-[#C6FF33]">
                {stats.totalCompleted}
              </span>
              <span className="text-xs font-medium text-muted-foreground font-mono">
                /{stats.totalCount}
              </span>
            </div>
          </LedTicker>
        </Card>

        {/* Box 4: Tiến độ theo tuần */}
        <Card className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 flex flex-col justify-between transition-colors hover:border-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Tiến độ tuần
            </span>
            <span className="text-xs font-bold font-mono text-foreground">
              {stats.weekProgressPercent}%
            </span>
          </div>

          <div className="mt-2.5">
            <div className="w-full bg-muted rounded-sm h-1.5 overflow-hidden">
              <div
                className="bg-[#C6FF33] h-full rounded-sm transition-colors duration-300"
                style={{ width: `${stats.weekProgressPercent}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[11px] text-muted-foreground mt-1.5 font-medium font-mono">
              <span>{stats.weekCompletedCount} xong</span>
              <span>{stats.weekCount - stats.weekCompletedCount} còn lại</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
