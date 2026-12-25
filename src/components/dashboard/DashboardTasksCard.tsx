"use client";

import React, { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Subject,
  StudyTask,
  GroupProject,
  ExternalActivity,
  ExternalSubtaskItem,
} from "@/lib/types";
import {
  CheckSquare,
  Search,
  Filter,
  ArrowUpDown,
  Calendar,
  Users,
  User,
  X,
  Check,
  Compass,
  ChevronDown,
  ChevronRight,
  ListChecks,
} from "lucide-react";
import { MarqueeText } from "@/components/ui/marquee-text";
import { getLocalDateKey } from "@/lib/checkinUtils";
import { filterExternalTaskForCurrentUser } from "@/lib/externalActivityUtils";
import { GoogleTasksModal } from "@/components/tasks/GoogleTasksModal";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { EASE_OUT_EXPO, LAYOUT_SPRING, AnimatedCheckbox } from "@/components/ui/motion";

export type DashboardTaskItem = {
  id: string;
  type: "schedule" | "personal" | "group" | "external";
  title: string;
  code?: string;
  date?: string; // YYYY-MM-DD
  time?: string;
  room?: string;
  campus?: string;
  color?: string;
  completed?: boolean;
  priority?: "urgent" | "high" | "medium" | "low";
  groupName?: string;
  assigneeName?: string;
  groupId?: string;
  activityId?: string;
  subtasks?: ExternalSubtaskItem[];
};

interface DashboardTasksCardProps {
  subjects: Subject[];
  personalTasks?: StudyTask[];
  groups?: GroupProject[];
  externalActivities?: ExternalActivity[];
  onTogglePersonalTask?: (taskId: string, completed: boolean) => Promise<any>;
  onToggleGroupTask?: (groupId: string, taskId: string, completed: boolean) => Promise<any>;
  onToggleExternalTask?: (activityId: string, taskId: string, completed: boolean) => Promise<any>;
  onToggleExternalSubtask?: (activityId: string, taskId: string, subtaskId: string) => Promise<any>;
}

type TaskFilterType = "all" | "schedule" | "personal" | "group" | "external";
type TaskSortType = "date" | "priority" | "name";
type TaskSortDirection = "asc" | "desc";

// Tính dải ngày tuần hiện tại (Thứ Hai đến Chủ Nhật)
function getCurrentWeekRange(): { start: string; end: string } {
  const now = new Date();
  const day = now.getDay(); // 0: CN, 1: T2...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return {
    start: getLocalDateKey(monday),
    end: getLocalDateKey(sunday),
  };
}

// Định dạng ngày hiển thị (VD: T2, 02/10)
function formatTaskDate(dateStr?: string, todayKey?: string): string {
  if (!dateStr) return "";
  if (dateStr === todayKey) return "Hôm nay";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const dayOfWeek = dayNames[d.getDay()];
    return `${dayOfWeek}, ${parts[2]}/${parts[1]}`;
  }
  return dateStr;
}

export function DashboardTasksCard({
  subjects,
  personalTasks = [],
  groups = [],
  externalActivities = [],
  onTogglePersonalTask,
  onToggleGroupTask,
  onToggleExternalTask,
  onToggleExternalSubtask,
}: DashboardTasksCardProps) {
  const todayKey = useMemo(() => getLocalDateKey(new Date()), []);
  const weekRange = useMemo(() => getCurrentWeekRange(), []);

  // 1. Bộ lọc, tìm kiếm, sắp xếp & mở rộng sub-task
  const [filterType, setFilterType] = useState<TaskFilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [sortType, setSortType] = useState<TaskSortType>("date");
  const [sortDirection, setSortDirection] = useState<TaskSortDirection>("asc");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  // Google Tasks modal
  const [isGoogleTasksOpen, setIsGoogleTasksOpen] = useState(false);

  // 2. Tổng hợp tất cả các mục trong tuần: Lịch học, Nhiệm vụ cá nhân, Nhiệm vụ nhóm
  const allWeekItems = useMemo<DashboardTaskItem[]>(() => {
    const items: DashboardTaskItem[] = [];

    // A. Lịch học trong tuần
    subjects.forEach((sub) => {
      // Chỉ tạo lịch học nếu môn học đã có ngày bắt đầu cụ thể
      if (!sub.startDate) return;

      const scheduleDays = sub.scheduleDays || [];
      if (scheduleDays.length === 0) {
        const p = sub.startDate.split("-").map(Number);
        if (p.length === 3) {
          scheduleDays.push(new Date(p[0], p[1] - 1, p[2]).getDay());
        }
      }

      // Tạo các ca học cho từng ngày trong tuần hiện tại
      const [startYear, startMonth, startDay] = weekRange.start.split("-").map(Number);
      for (let i = 0; i < 7; i++) {
        const cur = new Date(startYear, startMonth - 1, startDay + i);
        const dayOfWeek = cur.getDay(); // 0..6
        if (scheduleDays.includes(dayOfWeek)) {
          const dateStr = getLocalDateKey(cur);
          // Kiểm tra phạm vi môn học
          if (sub.startDate && dateStr < sub.startDate) continue;
          if (sub.endDate && dateStr > sub.endDate) continue;

          items.push({
            id: `sch-${sub.id}-${dateStr}`,
            type: "schedule",
            title: sub.name,
            code: sub.code,
            date: dateStr,
            time: sub.startTime && sub.endTime ? `${sub.startTime} - ${sub.endTime}` : sub.startTime,
            room: sub.room,
            campus: sub.campus,
            color: sub.color || "#7D39EB",
            completed: dateStr < todayKey,
          });
        }
      }
    });

    // B. Nhiệm vụ cá nhân (Trong tuần hiện tại + quá hạn chưa xong)
    personalTasks.forEach((pt) => {
      const taskDate = pt.deadline ? pt.deadline.slice(0, 10) : pt.date || todayKey;
      const isDone = pt.status === "completed";
      const inWeek = taskDate >= weekRange.start && taskDate <= weekRange.end;
      const isOverdueOpen = !isDone && taskDate < todayKey;
      if (!inWeek && !isOverdueOpen) return;

      const targetSub = subjects.find((s) => s.id === pt.subjectId);

      items.push({
        id: pt.id,
        type: "personal",
        title: pt.title,
        code: targetSub?.code || "CÁ NHÂN",
        date: taskDate,
        time: pt.timeblock?.startTime || (pt.durationMinutes ? `${pt.durationMinutes}p` : undefined),
        completed: isDone,
        priority: pt.priority || "medium",
        color: "#06B6D4",
      });
    });

    // C. Nhiệm vụ nhóm (Trong tuần + quá hạn chưa xong + chưa đặt deadline)
    groups.forEach((grp) => {
      (grp.tasks || []).forEach((gt) => {
        const dueDateStr = gt.dueDate ? gt.dueDate.split("T")[0] : undefined;
        const isDone = gt.status === "done";
        const inWeek = Boolean(dueDateStr && dueDateStr >= weekRange.start && dueDateStr <= weekRange.end);
        const isOverdueOpen = Boolean(!isDone && dueDateStr && dueDateStr < todayKey);
        const isUndatedOpen = !dueDateStr && !isDone;
        if (!inWeek && !isOverdueOpen && !isUndatedOpen) return;

        items.push({
          id: gt.id,
          type: "group",
          title: gt.title,
          code: grp.subjectCode || "NHÓM",
          groupName: grp.name,
          date: dueDateStr,
          time: gt.dueDate && gt.dueDate.includes("T") ? gt.dueDate.split("T")[1]?.slice(0, 5) : undefined,
          completed: isDone,
          priority: (gt.priority as any) || "medium",
          assigneeName: gt.assigneeName,
          groupId: grp.id,
          color: "#F59E0B",
        });
      });
    });

    // D. Đầu việc Hoạt động ngoài (Trong tuần + quá hạn chưa xong + chưa đặt deadline; lọc theo "Tôi" nếu là Nhóm)
    externalActivities.forEach((act) => {
      (act.tasks || []).forEach((et) => {
        const filtered = filterExternalTaskForCurrentUser(act, et);
        if (!filtered.include) return;

        const dueDateStr = et.deadline ? et.deadline.split("T")[0] : undefined;
        const isDone = et.status === "done";
        const inWeek = Boolean(dueDateStr && dueDateStr >= weekRange.start && dueDateStr <= weekRange.end);
        const isOverdueOpen = Boolean(!isDone && dueDateStr && dueDateStr < todayKey);
        const isUndatedOpen = !dueDateStr && !isDone;
        if (!inWeek && !isOverdueOpen && !isUndatedOpen) return;

        items.push({
          id: et.id,
          type: "external",
          title: et.milestone ? `[${et.milestone}] ${et.title}` : et.title,
          code: act.code || "NGOÀI",
          groupName: act.name,
          date: dueDateStr,
          time: et.deadline && et.deadline.includes("T") ? et.deadline.split("T")[1]?.slice(0, 5) : undefined,
          completed: isDone,
          priority: et.priority || "medium",
          activityId: act.id,
          subtasks: filtered.visibleSubtasks,
          color: "#10B981",
        });
      });
    });

    return items;
  }, [subjects, personalTasks, groups, externalActivities, weekRange, todayKey]);

  // 3. Lọc và sắp xếp danh sách nhiệm vụ
  const displayedTasks = useMemo(() => {
    let result = [...allWeekItems];

    // Lọc theo loại
    if (filterType !== "all") {
      result = result.filter((item) => item.type === filterType);
    }

    // Lọc theo từ khóa tìm kiếm
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.code && item.code.toLowerCase().includes(q)) ||
          (item.groupName && item.groupName.toLowerCase().includes(q))
      );
    }

    // Sắp xếp theo yêu cầu:
    // 1. Đẩy những nhiệm vụ chưa làm (!completed) lên trên, tất cả nhiệm vụ đã làm (completed) xuống dưới
    // 2. Mặc định từ trên xuống dưới là ngày đến hạn từ gần nhất đến xa nhất (asc)
    result.sort((a, b) => {
      const aDone = !!a.completed;
      const bDone = !!b.completed;
      if (aDone !== bDone) {
        return aDone ? 1 : -1;
      }

      if (sortType === "date") {
        const dateA = a.date || "";
        const dateB = b.date || "";
        // Mục không có hạn chót luôn xếp sau mục có hạn chót
        if (!dateA && dateB) return 1;
        if (dateA && !dateB) return -1;
        if (dateA !== dateB) {
          return sortDirection === "asc" ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA);
        }
        const timeA = a.time || "";
        const timeB = b.time || "";
        return sortDirection === "asc" ? timeA.localeCompare(timeB) : timeB.localeCompare(timeA);
      }

      if (sortType === "priority") {
        const weight: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
        const wA = weight[a.priority || "medium"] || 2;
        const wB = weight[b.priority || "medium"] || 2;
        if (wA !== wB) {
          return sortDirection === "asc" ? wA - wB : wB - wA;
        }
        return (a.date || "").localeCompare(b.date || "");
      }

      if (sortType === "name") {
        return sortDirection === "asc"
          ? a.title.localeCompare(b.title, "vi")
          : b.title.localeCompare(a.title, "vi");
      }

      return 0;
    });

    return result;
  }, [allWeekItems, filterType, searchQuery, sortType, sortDirection]);

  // Đếm số lượng theo loại
  const counts = useMemo(() => {
    return {
      all: allWeekItems.length,
      schedule: allWeekItems.filter((i) => i.type === "schedule").length,
      personal: allWeekItems.filter((i) => i.type === "personal").length,
      group: allWeekItems.filter((i) => i.type === "group").length,
      external: allWeekItems.filter((i) => i.type === "external").length,
    };
  }, [allWeekItems]);

  return (
    <Card className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 flex flex-col h-full min-h-[340px] lg:min-h-0 overflow-hidden">
      {/* 1. Header Tinh gọn - Ngang hàng trên cả PC & Mobile, căn phải cụm nút */}
      <div className="flex flex-row items-center justify-between gap-2 sm:gap-3 pb-2.5 border-b border-border/60 shrink-0">
        {/* Tiêu đề card phẳng */}
        <div className="flex items-baseline gap-2 min-w-0">
          <h3 className="font-semibold text-sm text-foreground tracking-tight leading-tight truncate">
            Nhiệm vụ
          </h3>
          <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
            {counts.all}
          </span>
        </div>

        {/* Cụm công cụ bên phải: 1. Bộ lọc, 2. Sắp xếp, 3. Tìm kiếm */}
        <div className="flex items-center gap-2 shrink-0">
          {/* 1. Nút Bộ lọc (Icon Đầu lọc) */}
          <Popover open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className={cn(
                  "min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-8 rounded-md border border-border/80 transition-colors active:scale-95 shrink-0",
                  filterType !== "all"
                    ? "border-primary text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
                title="Bộ lọc nhiệm vụ"
                aria-label="Bộ lọc nhiệm vụ"
              >
                <Filter className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-56 p-2 rounded-md border border-border/80 bg-card shadow-lg space-y-1"
            >
              <div className="px-2 py-1 text-[11px] font-bold text-muted-foreground">
                Phân loại nhiệm vụ
              </div>
              {[
                { key: "all", label: "Tất cả", count: counts.all, icon: CheckSquare },
                { key: "schedule", label: "Lịch học", count: counts.schedule, icon: Calendar },
                { key: "personal", label: "Cá nhân", count: counts.personal, icon: User },
                { key: "group", label: "Nhóm", count: counts.group, icon: Users },
                { key: "external", label: "Hoạt động ngoài", count: counts.external, icon: Compass },
              ].map((item) => {
                const IconComponent = item.icon;
                const isSelected = filterType === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setFilterType(item.key as TaskFilterType);
                      setIsFilterOpen(false);
                    }}
                    className={cn(
                      "w-full px-2.5 py-2 rounded-md text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors",
                      isSelected
                        ? "bg-primary/12 text-primary font-semibold"
                        : "hover:bg-muted text-foreground/80"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <IconComponent className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </div>
                    <span
                      className={cn(
                        "px-1.5 py-0.2 rounded text-[10px] font-mono",
                        isSelected ? "bg-[#C6FF33] text-[#7D39EB] font-bold" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </PopoverContent>
          </Popover>

          {/* 2. Nút Sắp xếp (Icon Sắp xếp) */}
          <Popover open={isSortOpen} onOpenChange={setIsSortOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-8 rounded-md border border-border/80 hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 transition-colors active:scale-95"
                title="Sắp xếp nhiệm vụ"
                aria-label="Sắp xếp nhiệm vụ"
              >
                <ArrowUpDown className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-64 p-3 rounded-md border border-border/80 bg-card shadow-lg space-y-3"
            >
              {/* 1. Tích chọn biến sắp xếp */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-muted-foreground block">
                  Sắp xếp theo
                </span>
                <div className="space-y-1">
                  {[
                    { key: "date", label: "Thời gian / Hạn chót" },
                    { key: "priority", label: "Mức độ ưu tiên" },
                    { key: "name", label: "Tên nhiệm vụ" },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setSortType(item.key as TaskSortType)}
                      className={cn(
                        "w-full px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors",
                        sortType === item.key
                          ? "bg-[#7D39EB]/15 text-[#7D39EB]"
                          : "hover:bg-muted text-foreground/80"
                      )}
                    >
                      <span>{item.label}</span>
                      {sortType === item.key && (
                        <Check className="h-3.5 w-3.5 text-[#7D39EB]" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Dropdown cơ chế */}
              <div className="space-y-1.5 pt-2 border-t border-border/60">
                <span className="text-[11px] font-bold text-muted-foreground block">
                  Thứ tự sắp xếp
                </span>
                <select
                  value={sortDirection}
                  onChange={(e) => setSortDirection(e.target.value as TaskSortDirection)}
                  className="w-full h-8 rounded-md border border-border/80 bg-background px-2.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-[#7D39EB]"
                >
                  <option value="asc">Tăng dần (Gần nhất / A-Z)</option>
                  <option value="desc">Giảm dần (Xa nhất / Z-A)</option>
                </select>
              </div>
            </PopoverContent>
          </Popover>

          {/* 3. Nút Tìm kiếm (Icon Kính lúp) */}
          <Popover open={isSearchOpen} onOpenChange={setIsSearchOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className={cn(
                  "min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-8 rounded-md border border-border/80 transition-colors active:scale-95 shrink-0",
                  searchQuery
                    ? "border-[#7D39EB] text-[#7D39EB] bg-[#7D39EB]/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
                title="Tìm kiếm nhiệm vụ"
                aria-label="Tìm kiếm nhiệm vụ"
              >
                <Search className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-64 p-2 rounded-md border border-border/80 bg-card shadow-lg"
            >
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Tìm nhiệm vụ, môn học, nhóm..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs rounded-md border-border/70 focus-visible:ring-primary"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* 2. Danh sách nhiệm vụ trong tuần - Cuộn nội bộ + layout/AnimatePresence mượt */}
      <div className="pt-2.5 space-y-1.5 flex-1 min-h-0 overflow-y-auto pr-0.5">
        {displayedTasks.length > 0 ? (
          <AnimatePresence initial={false} mode="popLayout">
            {displayedTasks.map((task) => {
              const isToday = task.date === todayKey;
              const isOverdue = !task.completed && !!task.date && task.date < todayKey;
              const subtasks = task.subtasks || [];
              const subDone = subtasks.filter((s) => s.done).length;
              const hasSubtasks = task.type === "external" && subtasks.length > 0;
              const isExpanded = Boolean(expandedTaskIds[task.id]);

              return (
                <motion.div
                  key={task.id}
                  layout="position"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{
                    opacity: { duration: 0.16, ease: EASE_OUT_EXPO },
                    y: { duration: 0.18, ease: EASE_OUT_EXPO },
                    layout: LAYOUT_SPRING,
                  }}
                  className={cn(
                    "rounded-md border overflow-hidden transition-colors text-left",
                    task.completed
                      ? "bg-muted/20 border-border/40 opacity-70"
                      : isToday
                      ? "bg-primary/5 border-primary/35 hover:border-primary/60"
                      : isOverdue
                      ? "bg-rose-500/5 border-rose-500/25 hover:border-rose-500/50"
                      : "bg-muted/25 border-border/60 hover:border-border"
                  )}
                >
                  <div className="px-2.5 py-2 flex items-center justify-between gap-2">
                    {/* Trái: 2 dòng gọn */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-14 h-5 inline-flex items-center justify-center rounded-xs text-[9.5px] font-medium bg-muted/70 text-foreground/85 border border-border/80 shrink-0 font-mono text-center truncate">
                          {task.type === "schedule"
                            ? "Lịch học"
                            : task.type === "personal"
                            ? "Cá nhân"
                            : task.type === "group"
                            ? "Nhóm"
                            : "Ngoài"}
                        </span>

                        <div className="flex-1 min-w-0 overflow-hidden">
                          <MarqueeText
                            text={task.title}
                            className={cn(
                              "font-semibold text-xs",
                              task.completed ? "line-through text-muted-foreground" : "text-foreground"
                            )}
                          />
                        </div>
                      </div>

                      {/* Dòng 2: Metadata yên tĩnh thẳng trục dưới tiêu đề */}
                      <div className="flex items-center gap-2 pl-16 text-[10.5px] font-mono tabular-nums min-w-0">
                        {task.code && (
                          <span className="text-muted-foreground font-semibold shrink-0">
                            {task.code}
                          </span>
                        )}
                        <span
                          className={cn(
                            "truncate",
                            task.completed
                              ? "text-muted-foreground/60"
                              : isOverdue
                              ? "text-rose-500 font-medium"
                              : isToday
                              ? "text-primary font-medium"
                              : "text-muted-foreground"
                          )}
                          title={task.date ? `Hạn: ${task.date}${task.time ? ` • ${task.time}` : ""}` : "Chưa đặt hạn"}
                        >
                          {task.date ? formatTaskDate(task.date, todayKey) : "Chưa đặt hạn"}
                          {task.time ? ` · ${task.time}` : ""}
                        </span>
                        {task.type === "schedule" && task.room && (
                          <span className="text-muted-foreground/80 shrink-0">
                            · P.{task.room}
                          </span>
                        )}
                        {hasSubtasks && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTaskIds((prev) => ({
                                ...prev,
                                [task.id]: !prev[task.id],
                              }))
                            }
                            className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded-xs bg-muted/80 border border-border/70 text-[9.5px] text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                            title={`${subDone}/${subtasks.length} sub-task đã xong`}
                          >
                            <ListChecks className="h-2.5 w-2.5" />
                            <span>
                              {subDone}/{subtasks.length}
                            </span>
                            {isExpanded ? (
                              <ChevronDown className="h-2.5 w-2.5" />
                            ) : (
                              <ChevronRight className="h-2.5 w-2.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Phải: AnimatedCheckbox vẽ nét SVG */}
                    {task.type === "personal" && onTogglePersonalTask ? (
                      <AnimatedCheckbox
                        checked={Boolean(task.completed)}
                        onClick={() => onTogglePersonalTask(task.id, !task.completed)}
                        tone="emerald"
                        title={task.completed ? "Đánh dấu chưa hoàn thành" : "Hoàn thành nhiệm vụ"}
                      />
                    ) : task.type === "group" && onToggleGroupTask && task.groupId ? (
                      <AnimatedCheckbox
                        checked={Boolean(task.completed)}
                        onClick={() => onToggleGroupTask(task.groupId!, task.id, !task.completed)}
                        tone="amber"
                        title={task.completed ? "Đánh dấu chưa xong" : "Hoàn thành nhiệm vụ nhóm"}
                      />
                    ) : task.type === "external" && onToggleExternalTask && task.activityId ? (
                      <AnimatedCheckbox
                        checked={Boolean(task.completed)}
                        onClick={() => onToggleExternalTask(task.activityId!, task.id, !task.completed)}
                        tone="violet"
                        title={task.completed ? "Đánh dấu chưa xong" : "Hoàn thành đầu việc"}
                      />
                    ) : null}
                  </div>

                  {/* Danh sách sub-task con mở rộng ngay trong thẻ Dashboard */}
                  {hasSubtasks && isExpanded && task.activityId && (
                    <div className="border-t border-border/50 bg-muted/20 px-2.5 py-1.5 pl-6 space-y-1">
                      {subtasks.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span
                            className={cn(
                              "truncate flex-1",
                              sub.done ? "line-through text-muted-foreground" : "text-foreground/90"
                            )}
                          >
                            {sub.text}
                          </span>
                          {onToggleExternalSubtask && (
                            <AnimatedCheckbox
                              checked={sub.done}
                              onClick={() =>
                                onToggleExternalSubtask(task.activityId!, task.id, sub.id)
                              }
                              tone="violet"
                              title={sub.done ? "Đánh dấu chưa xong" : "Hoàn thành sub-task"}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        ) : (
          <div className="py-10 flex flex-col items-center justify-center text-center text-muted-foreground">
            <CheckSquare className="h-7 w-7 text-muted-foreground/40 mb-1" />
            <p className="text-xs font-semibold text-foreground/80">
              {searchQuery ? "Không tìm thấy nhiệm vụ phù hợp" : "Không có nhiệm vụ nào trong tuần này"}
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-[11px] text-primary hover:underline font-semibold mt-1 cursor-pointer"
              >
                Xóa bộ lọc tìm kiếm
              </button>
            )}
          </div>
        )}
      </div>

      {/* Google Tasks Sync Modal */}
      <GoogleTasksModal
        isOpen={isGoogleTasksOpen}
        onClose={() => setIsGoogleTasksOpen(false)}
        personalTasks={personalTasks}
        groups={groups}
        externalActivities={externalActivities}
        subjects={subjects}
      />
    </Card>
  );
}
