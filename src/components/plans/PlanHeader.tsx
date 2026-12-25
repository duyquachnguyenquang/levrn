"use client";

import React, { useState } from "react";
import {
  Plus,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  User,
  Users,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { AnimatedNumber, LAYOUT_SPRING } from "@/components/ui/motion";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";

export type PlanSectionTab = "personal" | "groups" | "external";

interface PlanHeaderProps {
  stats: {
    overdueCount: number;
    weekCount: number;
    weekCompletedCount: number;
    totalCompleted: number;
    totalCount: number;
    weekProgressPercent: number;
  };
  activeSection?: PlanSectionTab;
  onChangeSection?: (section: PlanSectionTab) => void;
  groupsCount?: number;
  externalCount?: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  onAddNew: () => void;
  onAddPersonalTask?: () => void;
  onAddGroupTaskQuick?: () => void;
  onAddExternalTaskQuick?: () => void;
  onGoogleTasks?: () => void;
  isSupabaseActive?: boolean;
  errorMessage?: string | null;
}

export function PlanHeader({
  stats,
  activeSection = "personal",
  onChangeSection,
  groupsCount = 0,
  externalCount = 0,
  isRefreshing,
  onRefresh,
  onAddNew,
  onAddPersonalTask,
  onAddGroupTaskQuick,
  onAddExternalTaskQuick,
  onGoogleTasks,
  isSupabaseActive = true,
  errorMessage,
}: PlanHeaderProps) {
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  return (
    <div className="space-y-4">
      {/* 1. Header Trang phẳng chuẩn Swiss Tech + Chuyển phân khu Môn học / Hoạt động ngoài */}
      <div className="flex flex-row items-center justify-between gap-2 sm:gap-4 pb-2.5 border-b border-border/60">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight truncate">
            Kế hoạch
          </h2>

          {onChangeSection && (
            <div className="inline-flex items-center p-0.5 rounded-md bg-muted/60 border border-border/70 shrink-0">
              {(
                [
                  { key: "personal", label: "Tất cả nhiệm vụ", count: stats.totalCount },
                  { key: "groups", label: "Nhóm", count: groupsCount },
                  { key: "external", label: "Hoạt động ngoài", count: externalCount },
                ] as const
              ).map((tab) => {
                const isActive = activeSection === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onChangeSection(tab.key)}
                    className={cn(
                      "relative px-2.5 sm:px-3 h-7 rounded-sm text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5",
                      isActive ? "text-[#7D39EB] font-semibold" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="plans-section-tab"
                        transition={LAYOUT_SPRING}
                        className="absolute inset-0 rounded-sm bg-[#C6FF33]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                    <span
                      className={cn(
                        "relative z-10 text-[10px] font-mono tabular-nums",
                        isActive ? "text-[#7D39EB]/80 font-semibold" : "text-muted-foreground"
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Cụm nút thao tác bên phải: Google Tasks + Làm mới + Thêm (+) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Nút Đồng bộ Google Tasks */}
          {onGoogleTasks && (
            <Button
              variant="outline"
              size="icon"
              onClick={onGoogleTasks}
              className="rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 border-border/70 text-muted-foreground hover:text-primary hover:border-primary/60 hover:bg-primary/10 transition-colors active:scale-95 shrink-0"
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

          {activeSection === "personal" && onAddPersonalTask ? (
            <Popover open={addMenuOpen} onOpenChange={setAddMenuOpen}>
              <PopoverTrigger asChild>
                <Button
                  size="icon"
                  className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] rounded-md transition-colors duration-150 active:scale-95 shrink-0 cursor-pointer"
                  title="Thêm nhiệm vụ mới"
                  aria-label="Thêm nhiệm vụ mới"
                >
                  <Plus className="h-4.5 w-4.5 stroke-[3]" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-56 p-1.5 rounded-lg border border-border/80 bg-card shadow-md space-y-1"
              >
                <button
                  type="button"
                  onClick={() => {
                    setAddMenuOpen(false);
                    onAddPersonalTask();
                  }}
                  className="w-full px-2.5 py-2 rounded-md text-xs font-medium text-foreground hover:bg-muted flex items-center gap-2 transition-colors cursor-pointer text-left"
                >
                  <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>Nhiệm vụ cá nhân</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddMenuOpen(false);
                    onAddGroupTaskQuick?.();
                  }}
                  className="w-full px-2.5 py-2 rounded-md text-xs font-medium text-foreground hover:bg-muted flex items-center gap-2 transition-colors cursor-pointer text-left"
                >
                  <Users className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>Đầu việc nhóm</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddMenuOpen(false);
                    onAddExternalTaskQuick?.();
                  }}
                  className="w-full px-2.5 py-2 rounded-md text-xs font-medium text-foreground hover:bg-muted flex items-center gap-2 transition-colors cursor-pointer text-left"
                >
                  <Compass className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>Đầu việc Hoạt động ngoài</span>
                </button>
              </PopoverContent>
            </Popover>
          ) : (
            <Button
              size="icon"
              onClick={onAddNew}
              className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] rounded-md transition-colors duration-150 active:scale-95 shrink-0 cursor-pointer"
              title={
                activeSection === "external"
                  ? "Thêm hoạt động ngoài"
                  : activeSection === "groups"
                  ? "Tạo nhóm mới"
                  : "Thêm nhiệm vụ cá nhân"
              }
              aria-label={
                activeSection === "external"
                  ? "Thêm hoạt động ngoài"
                  : activeSection === "groups"
                  ? "Tạo nhóm mới"
                  : "Thêm nhiệm vụ cá nhân"
              }
            >
              <Plus className="h-4.5 w-4.5 stroke-[3]" />
            </Button>
          )}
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

      {/* 2. Thanh KPI Strip hairline đồng bộ Dashboard — chỉ hiển thị cho phân khu Cá nhân */}
      {activeSection === "personal" && (
        <KpiStrip
          items={[
            {
              label: "Quá hạn",
              value: <AnimatedNumber value={stats.overdueCount} />,
              meta: stats.overdueCount > 0 ? "Cần xử lý" : "Ổn định",
              valueTone: stats.overdueCount > 0 ? "danger" : "default",
              metaTone: stats.overdueCount > 0 ? "danger" : "default",
            },
            {
              label: "Trong tuần",
              value: <AnimatedNumber value={stats.weekCount} />,
              meta: `${stats.weekCount - stats.weekCompletedCount} còn lại`,
            },
            {
              label: "Đã hoàn thành",
              value: (
                <>
                  <AnimatedNumber value={stats.totalCompleted} />/{stats.totalCount}
                </>
              ),
              meta: "Tổng",
            },
            {
              label: "Tiến độ tuần",
              value: (
                <AnimatedNumber
                  value={stats.weekProgressPercent}
                  suffix="%"
                />
              ),
              meta: `${stats.weekCompletedCount} xong`,
              valueTone: stats.weekProgressPercent > 0 ? "accent" : "default",
            },
          ]}
        />
      )}
    </div>
  );
}
