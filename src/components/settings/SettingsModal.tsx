"use client";

import React, { useState } from "react";
import { useTheme } from "next-themes";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSidebar } from "@/components/layout/SidebarContext";
import { useAppSettings } from "@/hooks/useAppSettings";
import { useGoogleTasks } from "@/hooks/useGoogleTasks";
import { useSubjects } from "@/hooks/useSubjects";
import { GoogleCalendarModal } from "@/components/calendar/GoogleCalendarModal";
import { GoogleTasksModal } from "@/components/tasks/GoogleTasksModal";
import {
  Palette,
  GraduationCap,
  Link2,
  Database,
  X,
  Sun,
  Moon,
  Monitor,
  PanelLeft,
  Sparkles,
  Gauge,
  Calendar,
  Target,
  ShieldAlert,
  CalendarSync,
  CheckSquare,
  Download,
  RotateCcw,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { EASE_OUT_EXPO, LAYOUT_SPRING } from "@/components/ui/motion";
import { toast } from "sonner";

type SettingsTab = "appearance" | "academic" | "google" | "data";

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TABS: Array<{ key: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: "appearance", label: "Giao diện", icon: Palette },
  { key: "academic", label: "Học vụ", icon: GraduationCap },
  { key: "google", label: "Google", icon: Link2 },
  { key: "data", label: "Dữ liệu", icon: Database },
];

export function SettingsModal({ open, onOpenChange }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("appearance");
  const { theme, setTheme } = useTheme();
  const { isCollapsed, setIsCollapsed } = useSidebar();
  const { settings, updateSettings, resetSettings } = useAppSettings();
  const { connected: googleConnected, email: googleEmail, connect: connectGoogle } = useGoogleTasks();
  const { subjects } = useSubjects();

  const [gcalOpen, setGcalOpen] = useState(false);
  const [gtasksOpen, setGtasksOpen] = useState(false);

  const handleExportAllData = () => {
    if (typeof window === "undefined") return;
    const keys = [
      "levrn_subjects_data",
      "levrn_course_grades_data",
      "levrn_study_tasks_data",
      "levrn_external_activities_data",
      "levrn_groups_data",
      "levrn_attendance_data",
      "levrn_daily_usage_seconds_v1",
      "levrn_app_settings_v1",
    ];
    const snapshot: Record<string, unknown> = {
      exportedAt: new Date().toISOString(),
      version: "LEVRN-2.0",
    };
    keys.forEach((k) => {
      try {
        const raw = localStorage.getItem(k);
        if (raw) snapshot[k] = JSON.parse(raw);
      } catch {}
    });

    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `levrn_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Đã tải xuống bản sao lưu JSON");
  };

  const handleResetUsageTimer = () => {
    if (typeof window === "undefined") return;
    localStorage.removeItem("levrn_daily_usage_seconds_v1");
    window.dispatchEvent(new Event("levrn_daily_usage_updated"));
    toast.success("Đã đặt lại bộ đếm thời gian sử dụng");
  };

  const handleResetSettings = () => {
    resetSettings();
    setTheme("dark");
    setIsCollapsed(true);
    toast.success("Đã khôi phục cài đặt mặc định");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl p-0 rounded-lg border-border/80 bg-card overflow-hidden [&>button.absolute]:hidden">
          {/* Header 1 dòng gọn cùng nút đóng vuông bo góc */}
          <DialogHeader className="flex flex-row items-center justify-between gap-2 px-4 py-3 border-b border-border/70 space-y-0">
            <DialogTitle className="text-base font-semibold text-foreground tracking-tight">
              Cài đặt
            </DialogTitle>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted shrink-0 cursor-pointer"
              title="Đóng"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogHeader>

          {/* Bố cục 2 cột kiểu Notion / Linear */}
          <div className="grid grid-cols-1 sm:grid-cols-12 min-h-[380px] max-h-[75vh]">
            {/* Cột trái: Danh mục Tab */}
            <nav className="sm:col-span-4 border-b sm:border-b-0 sm:border-r border-border/60 p-2.5 flex sm:flex-col gap-1 overflow-x-auto no-scrollbar bg-muted/20">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      "relative flex items-center gap-2.5 px-3 h-9 rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0 text-left",
                      isActive
                        ? "text-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="settings-active-tab"
                        transition={LAYOUT_SPRING}
                        className="absolute inset-0 rounded-md bg-muted border border-border/70"
                        aria-hidden="true"
                      />
                    )}
                    <Icon
                      className={cn(
                        "h-4 w-4 relative z-10 shrink-0",
                        isActive ? "text-primary" : "text-muted-foreground"
                      )}
                    />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Cột phải: Nội dung chi tiết */}
            <div className="sm:col-span-8 p-4 sm:p-5 overflow-y-auto">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
                  className="space-y-4"
                >
                  {/* TAB 1: GIAO DIỆN */}
                  {activeTab === "appearance" && (
                    <>
                      <div className="space-y-2">
                        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <Sun className="h-3.5 w-3.5" />
                          <span>Chế độ màu</span>
                        </Label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { key: "light", label: "Sáng", icon: Sun },
                            { key: "dark", label: "Tối", icon: Moon },
                            { key: "system", label: "Hệ thống", icon: Monitor },
                          ].map((opt) => {
                            const Icon = opt.icon;
                            const active = theme === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => setTheme(opt.key)}
                                className={cn(
                                  "h-9 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                                  active
                                    ? "bg-[#C6FF33] text-[#7D39EB] border-[#C6FF33] font-semibold"
                                    : "bg-background border-border/80 text-foreground hover:bg-muted/50"
                                )}
                              >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-border/60">
                        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <PanelLeft className="h-3.5 w-3.5" />
                          <span>Thanh điều hướng bên trái</span>
                        </Label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setIsCollapsed(true)}
                            className={cn(
                              "h-9 px-3 rounded-md border text-xs font-medium transition-colors cursor-pointer",
                              isCollapsed
                                ? "bg-[#C6FF33] text-[#7D39EB] border-[#C6FF33] font-semibold"
                                : "bg-background border-border/80 text-foreground hover:bg-muted/50"
                            )}
                          >
                            Thu gọn (chỉ icon)
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsCollapsed(false)}
                            className={cn(
                              "h-9 px-3 rounded-md border text-xs font-medium transition-colors cursor-pointer",
                              !isCollapsed
                                ? "bg-[#C6FF33] text-[#7D39EB] border-[#C6FF33] font-semibold"
                                : "bg-background border-border/80 text-foreground hover:bg-muted/50"
                            )}
                          >
                            Mở rộng (icon + chữ)
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3 pt-2 border-t border-border/60">
                        <div className="flex items-center justify-between gap-3">
                          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Hiệu ứng chúc mừng cột mốc (Confetti)</span>
                          </Label>
                          <button
                            type="button"
                            onClick={() =>
                              updateSettings({ enableConfetti: !settings.enableConfetti })
                            }
                            className={cn(
                              "h-7 px-3 rounded-md border text-xs font-medium transition-colors cursor-pointer shrink-0",
                              settings.enableConfetti
                                ? "bg-[#C6FF33] text-[#7D39EB] border-[#C6FF33] font-semibold"
                                : "bg-background border-border/80 text-muted-foreground"
                            )}
                          >
                            {settings.enableConfetti ? "Bật" : "Tắt"}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <Gauge className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Giảm chuyển động (Reduced Motion)</span>
                          </Label>
                          <button
                            type="button"
                            onClick={() =>
                              updateSettings({ reduceMotion: !settings.reduceMotion })
                            }
                            className={cn(
                              "h-7 px-3 rounded-md border text-xs font-medium transition-colors cursor-pointer shrink-0",
                              settings.reduceMotion
                                ? "bg-[#C6FF33] text-[#7D39EB] border-[#C6FF33] font-semibold"
                                : "bg-background border-border/80 text-muted-foreground"
                            )}
                          >
                            {settings.reduceMotion ? "Bật" : "Tắt"}
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {/* TAB 2: HỌC VỤ */}
                  {activeTab === "academic" && (
                    <>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>Học kỳ hiện tại</span>
                        </Label>
                        <Input
                          value={settings.currentSemester}
                          onChange={(e) =>
                            updateSettings({ currentSemester: e.target.value })
                          }
                          placeholder="VD: HK1 2026-2027"
                          className="h-9 rounded-md text-xs font-mono font-medium"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <Target className="h-3.5 w-3.5" />
                            <span>Mục tiêu GPA (Hệ 4)</span>
                          </Label>
                          <Input
                            type="number"
                            step="0.05"
                            min="1"
                            max="4"
                            value={settings.targetGpa}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              if (!isNaN(v)) {
                                updateSettings({ targetGpa: Math.min(4, Math.max(0, v)) });
                              }
                            }}
                            className="h-9 rounded-md text-xs font-mono tabular-nums font-medium"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            <span>Ngưỡng vắng cấm thi (%)</span>
                          </Label>
                          <Input
                            type="number"
                            min="5"
                            max="50"
                            value={settings.maxAbsencePercent}
                            onChange={(e) => {
                              const v = parseInt(e.target.value, 10);
                              if (!isNaN(v)) {
                                updateSettings({
                                  maxAbsencePercent: Math.min(50, Math.max(5, v)),
                                });
                              }
                            }}
                            className="h-9 rounded-md text-xs font-mono tabular-nums font-medium"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* TAB 3: KẾT NỐI GOOGLE */}
                  {activeTab === "google" && (
                    <>
                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-border/60">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <CheckCircle2
                              className={cn(
                                "h-3.5 w-3.5",
                                googleConnected ? "text-primary" : "text-muted-foreground"
                              )}
                            />
                            <span>Tài khoản Google</span>
                          </div>
                          <div className="mt-1 text-sm font-semibold text-foreground truncate">
                            {googleConnected ? googleEmail || "Đã kết nối" : "Chưa liên kết"}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => connectGoogle("/dashboard")}
                          className="h-8 px-3 rounded-md text-xs shrink-0 cursor-pointer"
                        >
                          {googleConnected ? "Cấp lại quyền" : "Kết nối"}
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setGcalOpen(true)}
                          className="h-10 rounded-md justify-start gap-2 text-xs font-medium cursor-pointer"
                        >
                          <CalendarSync className="h-4 w-4 text-primary" />
                          <span>Đồng bộ Google Calendar</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setGtasksOpen(true)}
                          className="h-10 rounded-md justify-start gap-2 text-xs font-medium cursor-pointer"
                        >
                          <CheckSquare className="h-4 w-4 text-primary" />
                          <span>Đồng bộ Google Tasks</span>
                        </Button>
                      </div>
                    </>
                  )}

                  {/* TAB 4: DỮ LIỆU & SAO LƯU */}
                  {activeTab === "data" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-border/60">
                        <div className="text-xs font-medium text-foreground flex items-center gap-1.5">
                          <Download className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Xuất bản sao lưu toàn bộ dữ liệu (JSON)</span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleExportAllData}
                          className="h-8 px-3 rounded-md text-xs shrink-0 cursor-pointer"
                        >
                          Tải xuống
                        </Button>
                      </div>

                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-border/60">
                        <div className="text-xs font-medium text-foreground flex items-center gap-1.5">
                          <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Đặt lại bộ đếm Tập trung 7 ngày</span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleResetUsageTimer}
                          className="h-8 px-3 rounded-md text-xs shrink-0 cursor-pointer"
                        >
                          Đặt lại
                        </Button>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="text-xs font-medium text-foreground flex items-center gap-1.5">
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Khôi phục cài đặt mặc định</span>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleResetSettings}
                          className="h-8 px-3 rounded-md text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 border-rose-500/30 shrink-0 cursor-pointer"
                        >
                          Khôi phục
                        </Button>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <GoogleCalendarModal
        isOpen={gcalOpen}
        onClose={() => setGcalOpen(false)}
        subjects={subjects}
      />

      <GoogleTasksModal
        isOpen={gtasksOpen}
        onClose={() => setGtasksOpen(false)}
        subjects={subjects}
      />
    </>
  );
}
