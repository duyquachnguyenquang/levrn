"use client";

import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  ExternalActivity,
  ExternalActivityCategory,
  ExternalActivityStatus,
  ExternalParticipationMode,
  EXTERNAL_ACTIVITY_CATEGORIES,
  getCompetitionActiveRound,
} from "@/lib/types";
import { Folder, ExternalLink, Tag, Activity, Users } from "lucide-react";
import { cn, parseDeadlineParts } from "@/lib/utils";
import { motion } from "motion/react";
import { AnimatedNumber, EASE_OUT_EXPO } from "@/components/ui/motion";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { ListToolbar } from "@/components/ui/list-toolbar";

interface ExternalActivitiesSectionProps {
  activities: ExternalActivity[];
  stats: {
    totalActivities: number;
    activeActivities: number;
    totalTasks: number;
    doneTasks: number;
    overdueTasks: number;
  };
  onSelectActivity: (activity: ExternalActivity) => void;
}

function formatDateShort(val?: string): string {
  if (!val) return "--";
  const dateStr = parseDeadlineParts(val).dateStr;
  if (!dateStr) return val;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return val;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatDayMonth(val?: string): string {
  if (!val) return "";
  const dateStr = parseDeadlineParts(val).dateStr;
  if (!dateStr) return val;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return val;
  return `${parts[2]}/${parts[1]}`;
}

export function ExternalActivitiesSection({
  activities,
  stats,
  onSelectActivity,
}: ExternalActivitiesSectionProps) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"deadline" | "progress_desc" | "name_asc">("deadline");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ExternalActivityCategory>("ALL");
  const [modeFilter, setModeFilter] = useState<"ALL" | ExternalParticipationMode>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | ExternalActivityStatus>("ALL");

  const activeFilterCount =
    (categoryFilter !== "ALL" ? 1 : 0) +
    (modeFilter !== "ALL" ? 1 : 0) +
    (statusFilter !== "ALL" ? 1 : 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = activities.filter((act) => {
      if (categoryFilter !== "ALL" && act.category !== categoryFilter) return false;
      if (modeFilter !== "ALL" && (act.participationMode || "individual") !== modeFilter)
        return false;
      if (statusFilter !== "ALL" && act.status !== statusFilter) return false;
      if (q) {
        const hay = `${act.code} ${act.name} ${act.organizer || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name_asc") return a.name.localeCompare(b.name, "vi");
      if (sortBy === "progress_desc") {
        const pA = a.tasks?.length ? a.tasks.filter((t) => t.status === "done").length / a.tasks.length : 0;
        const pB = b.tasks?.length ? b.tasks.filter((t) => t.status === "done").length / b.tasks.length : 0;
        return pB - pA;
      }
      return (a.deadline || "9999").localeCompare(b.deadline || "9999");
    });
  }, [activities, search, categoryFilter, modeFilter, statusFilter, sortBy]);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3.5 overflow-hidden">
      {/* 1. Thanh KPI Strip hairline đồng bộ Dashboard */}
      <KpiStrip
        className="shrink-0"
        items={[
          {
            label: "Hoạt động",
            value: <AnimatedNumber value={stats.totalActivities} />,
            meta: `${stats.activeActivities} đang chạy`,
          },
          {
            label: "Đầu việc",
            value: (
              <>
                <AnimatedNumber value={stats.doneTasks} />/{stats.totalTasks}
              </>
            ),
            meta: "Đã xong",
          },
          {
            label: "Quá hạn",
            value: <AnimatedNumber value={stats.overdueTasks} />,
            meta: stats.overdueTasks > 0 ? "Cần xử lý" : "Ổn định",
            valueTone: stats.overdueTasks > 0 ? "danger" : "default",
            metaTone: stats.overdueTasks > 0 ? "danger" : "default",
          },
          {
            label: "Hoàn thành",
            value: (
              <AnimatedNumber
                value={
                  stats.totalTasks > 0
                    ? Math.round((stats.doneTasks / stats.totalTasks) * 100)
                    : 0
                }
                suffix="%"
              />
            ),
            meta: "Tổng tiến độ",
            valueTone: stats.doneTasks > 0 ? "accent" : "default",
          },
        ]}
      />

      {/* 2. Bộ 3 công cụ chuẩn LEVRN: Tìm kiếm · Sắp xếp · Bộ lọc */}
      <ListToolbar
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm hoạt động, mã, đơn vị"
        sortValue={sortBy}
        defaultSortValue="deadline"
        onSortChange={(v) => setSortBy(v as any)}
        sortTitle="Sắp xếp hoạt động"
        sortOptions={[
          { value: "deadline", label: "Hạn tổng gần nhất" },
          { value: "progress_desc", label: "Tiến độ cao nhất" },
          { value: "name_asc", label: "Tên hoạt động (A → Z)" },
        ]}
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setCategoryFilter("ALL");
          setModeFilter("ALL");
          setStatusFilter("ALL");
        }}
        filterTitle="Bộ lọc hoạt động"
        filterContent={
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Hình thức</span>
              </label>
              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value as "ALL" | ExternalParticipationMode)}
                className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="ALL">Tất cả hình thức</option>
                <option value="individual">Cá nhân</option>
                <option value="group">Nhóm</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Phân loại</span>
              </label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as "ALL" | ExternalActivityCategory)}
                className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="ALL">Tất cả phân loại</option>
                {Object.values(EXTERNAL_ACTIVITY_CATEGORIES).map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Trạng thái</span>
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "ALL" | ExternalActivityStatus)}
                className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="active">Đang chạy</option>
                <option value="paused">Tạm dừng</option>
                <option value="completed">Hoàn thành</option>
              </select>
            </div>
          </div>
        }
      />

      {/* 3. Bảng danh sách List-Only ghim Header cố định (Rule 1.18 & 1.20) */}
      <div className="flex-1 min-h-0 rounded-lg border border-border/80 bg-card flex flex-col overflow-hidden">
        {/* Desktop Table Header */}
        <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2.5 border-b border-border/70 bg-muted/30 text-xs font-medium text-muted-foreground shrink-0">
          <div className="col-span-5">Hoạt động</div>
          <div className="col-span-2">Phân loại</div>
          <div className="col-span-2">Tiến độ</div>
          <div className="col-span-2">Hạn tổng</div>
          <div className="col-span-1 text-right">Liên kết</div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/60">
          {filtered.length > 0 ? (
            filtered.map((act, idx) => {
              const cat =
                EXTERNAL_ACTIVITY_CATEGORIES[act.category] ||
                EXTERNAL_ACTIVITY_CATEGORIES.other;
              const total = act.tasks?.length || 0;
              const done = (act.tasks || []).filter((t) => t.status === "done").length;
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;

              return (
                <div
                  key={act.id}
                  onClick={() => onSelectActivity(act)}
                  className="px-3.5 sm:px-4 py-3 hover:bg-muted/35 transition-colors cursor-pointer grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center"
                >
                  {/* Mã cố định w-14 đơn sắc trung tính + Tên + GVHD */}
                  <div className="md:col-span-5 flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-14 h-5 inline-flex items-center justify-center rounded-xs font-mono font-semibold text-[10px] sm:text-[11px] bg-muted/70 text-foreground border border-border/80 shrink-0 truncate"
                      title={act.code}
                    >
                      {act.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold text-foreground truncate">
                        {act.name}
                      </div>
                      {act.organizer && (
                        <div className="text-[11px] text-muted-foreground truncate">
                          {act.organizer}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Phân loại & Hình thức (Nhóm · N TV) */}
                  <div className="md:col-span-2 flex items-center flex-wrap gap-1.5">
                    <span className="px-1.5 py-0.5 rounded-xs border border-border/80 bg-muted/60 text-muted-foreground text-[10px] font-medium">
                      {cat.label}
                    </span>
                    {act.participationMode === "group" && (
                      <span className="px-1.5 py-0.5 rounded-xs border border-border/80 bg-muted/60 text-foreground/85 text-[10px] font-mono tabular-nums inline-flex items-center gap-1">
                        <Users className="h-2.5 w-2.5 text-muted-foreground" />
                        <span>{act.members?.length || 0} TV</span>
                      </span>
                    )}
                    {act.status === "completed" && (
                      <span className="text-[10px] font-medium text-primary">
                        Xong
                      </span>
                    )}
                    {act.status === "paused" && (
                      <span className="text-[10px] font-medium text-muted-foreground">
                        Tạm dừng
                      </span>
                    )}
                  </div>

                  {/* Tiến độ đầu việc */}
                  <div className="md:col-span-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-muted-foreground">
                      <span>
                        {done}/{total} việc
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-xs bg-muted overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: 0.32,
                          delay: Math.min(idx, 7) * 0.03,
                          ease: EASE_OUT_EXPO,
                        }}
                        className="h-full rounded-xs bg-primary"
                        style={{ width: `${pct}%`, transformOrigin: "left" }}
                      />
                    </div>
                  </div>

                  {/* Hạn tổng / Vòng thi sắp tới */}
                  <div className="md:col-span-2 text-xs font-mono tabular-nums text-muted-foreground truncate">
                    {(() => {
                      if (act.category === "competition") {
                        const activeRound = getCompetitionActiveRound(act.rounds);
                        if (activeRound) {
                          const dm = formatDayMonth(activeRound.round.deadline);
                          return (
                            <span
                              className={cn(
                                "truncate",
                                activeRound.allPast
                                  ? "text-muted-foreground/70"
                                  : "text-foreground font-medium"
                              )}
                              title={`${activeRound.round.name}${dm ? ` · ${formatDateShort(activeRound.round.deadline)}` : ""}`}
                            >
                              {activeRound.round.name}
                              {dm ? ` · ${dm}` : ""}
                            </span>
                          );
                        }
                      }
                      return formatDateShort(act.deadline);
                    })()}
                  </div>

                  {/* Liên kết nhanh (ngăn nổi bọt sự kiện click dòng) */}
                  <div
                    className="md:col-span-1 flex items-center md:justify-end gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {act.driveUrl && (
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground"
                        title="Mở Google Drive"
                      >
                        <a href={act.driveUrl} target="_blank" rel="noopener noreferrer">
                          <Folder className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                    {act.referenceUrl && (
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground"
                        title="Mở link cuộc thi / nộp bài"
                      >
                        <a href={act.referenceUrl} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center text-xs text-muted-foreground">
              {activities.length === 0
                ? "Chưa có hoạt động ngoài nào — bấm nút + ở góc trên để tạo mới"
                : "Không tìm thấy hoạt động phù hợp"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
