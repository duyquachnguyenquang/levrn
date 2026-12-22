"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  AttendanceRecord,
  ExternalActivity,
  GroupProject,
  StudySession,
  StudyTask,
  Subject,
} from "@/lib/types";
import { DailyUsageMap } from "@/hooks/useActiveUsageTime";
import { getLocalDateKey } from "@/lib/checkinUtils";
import { generateSubjectSessions } from "@/lib/scheduleUtils";
import { cn } from "@/lib/utils";

interface DashboardActivityHeatmapProps {
  subjects: Subject[];
  planTasks: StudyTask[];
  groups: GroupProject[];
  externalActivities: ExternalActivity[];
  studySessions: StudySession[];
  usageByDate: DailyUsageMap;
  attendanceRecords: AttendanceRecord[];
  todayKey: string;
  selectedDateStr: string;
  onSelectDate: (dateStr: string) => void;
}

interface DayActivityMetrics {
  dateKey: string;
  focusMinutes: number;
  completedTasks: number;
  attendedClasses: number;
  score: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface GridCell {
  dateKey: string;
  date: Date;
  isFuture: boolean;
  isToday: boolean;
  metrics: DayActivityMetrics;
}

const WEEKS_PER_VIEW = 18;
const WEEKDAY_SHORT_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const ROW_LABELS = ["T2", "", "T4", "", "T6", "", ""];

function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Thứ Hai = 0, ..., Chủ Nhật = 6 */
function getMondayFirstRowIndex(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
}

function formatDateViShort(date: Date): string {
  const dow = WEEKDAY_SHORT_VI[date.getDay()];
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dow}, ${dd}/${mm}/${yyyy}`;
}

function formatMinutesCompact(minutes: number): string {
  if (minutes <= 0) return "";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}p`;
  if (m === 0) return `${h}g`;
  return `${h}g${m}p`;
}

function scoreToLevel(score: number): 0 | 1 | 2 | 3 | 4 {
  if (score <= 0) return 0;
  if (score <= 2) return 1;
  if (score <= 4) return 2;
  if (score <= 7) return 3;
  return 4;
}

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-muted/75 dark:bg-muted/40 ring-1 ring-inset ring-foreground/[0.05]",
  1: "bg-primary/25",
  2: "bg-primary/50",
  3: "bg-primary/75",
  4: "bg-primary",
};

function extractIsoDateKey(value?: string): string | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (!isNaN(d.getTime())) return getLocalDateKey(d);
  if (value.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  return null;
}

export function DashboardActivityHeatmap({
  subjects,
  planTasks,
  groups,
  externalActivities,
  studySessions,
  usageByDate,
  attendanceRecords,
  todayKey,
  selectedDateStr,
  onSelectDate,
}: DashboardActivityHeatmapProps) {
  // 0 = 16 tuần gần nhất; 1 = lùi về trước 16 tuần; ...
  const [pageOffset, setPageOffset] = useState(0);
  const [hoveredCell, setHoveredCell] = useState<{
    cell: GridCell;
    colIdx: number;
    rowIdx: number;
  } | null>(null);

  const todayDate = useMemo(() => parseDateKey(todayKey), [todayKey]);

  // 1. Tổng hợp hoạt động theo từng ngày từ 3 nguồn: Tập trung + Nhiệm vụ xong + Buổi học có mặt
  const activityByDate = useMemo(() => {
    const pomodoroMap = new Map<string, number>();
    const tasksMap = new Map<string, number>();
    const classesMap = new Map<string, number>();

    studySessions.forEach((s) => {
      if (s.mode !== "focus") return;
      const key = extractIsoDateKey(s.createdAt);
      if (!key || key > todayKey) return;
      pomodoroMap.set(key, (pomodoroMap.get(key) || 0) + (s.durationMinutes || 0));
    });

    planTasks.forEach((t) => {
      if (t.status !== "completed") return;
      const key =
        extractIsoDateKey(t.completedAt) ||
        extractIsoDateKey(t.date) ||
        extractIsoDateKey(t.deadline);
      if (!key || key > todayKey) return;
      tasksMap.set(key, (tasksMap.get(key) || 0) + 1);
    });

    groups.forEach((g) => {
      (g.tasks || []).forEach((gt) => {
        if (gt.status !== "done") return;
        const key = extractIsoDateKey(gt.dueDate) || extractIsoDateKey(gt.createdAt);
        if (!key || key > todayKey) return;
        tasksMap.set(key, (tasksMap.get(key) || 0) + 1);
      });
    });

    externalActivities.forEach((act) => {
      (act.tasks || []).forEach((et) => {
        if (et.status !== "done") return;
        const key = extractIsoDateKey(et.deadline) || extractIsoDateKey(et.createdAt);
        if (!key || key > todayKey) return;
        tasksMap.set(key, (tasksMap.get(key) || 0) + 1);
      });
    });

    const attendanceStatusBySubDate = new Map<string, AttendanceRecord["status"]>();
    attendanceRecords.forEach((r) => {
      if (!r.date || r.date > todayKey) return;
      attendanceStatusBySubDate.set(`${r.subjectId}::${r.date}`, r.status);
    });

    const countedSubDates = new Set<string>();
    subjects.forEach((sub) => {
      const scheduled = generateSubjectSessions(sub);
      scheduled.forEach((s) => {
        if (s.dateStr > todayKey) return;
        const pairKey = `${sub.id}::${s.dateStr}`;
        if (countedSubDates.has(pairKey)) return;
        countedSubDates.add(pairKey);

        const recStatus = attendanceStatusBySubDate.get(pairKey);
        if (recStatus === "absent" || recStatus === "excused") return;

        classesMap.set(s.dateStr, (classesMap.get(s.dateStr) || 0) + 1);
      });
    });

    attendanceRecords.forEach((r) => {
      if (!r.date || r.date > todayKey) return;
      if (r.status !== "present" && r.status !== "late") return;
      const pairKey = `${r.subjectId}::${r.date}`;
      if (countedSubDates.has(pairKey)) return;
      countedSubDates.add(pairKey);
      classesMap.set(r.date, (classesMap.get(r.date) || 0) + 1);
    });

    const allDates = new Set<string>([
      ...Object.keys(usageByDate),
      ...pomodoroMap.keys(),
      ...tasksMap.keys(),
      ...classesMap.keys(),
    ]);

    const map = new Map<string, DayActivityMetrics>();
    allDates.forEach((dateKey) => {
      if (dateKey > todayKey) return;
      const usageSecs = usageByDate[dateKey] || 0;
      const usageMins = usageSecs > 0 ? Math.max(1, Math.round(usageSecs / 60)) : 0;
      const pomMins = pomodoroMap.get(dateKey) || 0;
      const focusMinutes = Math.max(usageMins, pomMins);
      const completedTasks = tasksMap.get(dateKey) || 0;
      const attendedClasses = classesMap.get(dateKey) || 0;

      const focusPoints = focusMinutes > 0 ? Math.min(6, Math.ceil(focusMinutes / 25)) : 0;
      const score = focusPoints + completedTasks * 2 + attendedClasses;

      map.set(dateKey, {
        dateKey,
        focusMinutes,
        completedTasks,
        attendedClasses,
        score,
        level: scoreToLevel(score),
      });
    });

    return map;
  }, [
    subjects,
    planTasks,
    groups,
    externalActivities,
    studySessions,
    usageByDate,
    attendanceRecords,
    todayKey,
  ]);

  // 2. Dựng lưới 16 cột tuần × 7 hàng (T2 -> CN)
  const { weeks, monthByCol, activeDaysInView, currentStreak } = useMemo(() => {
    const todayMonday = addDays(todayDate, -getMondayFirstRowIndex(todayDate));
    const endWeekMonday = addDays(todayMonday, -pageOffset * WEEKS_PER_VIEW * 7);
    const startWeekMonday = addDays(endWeekMonday, -(WEEKS_PER_VIEW - 1) * 7);

    const cols: GridCell[][] = [];
    const monthMap = new Map<number, string>();
    let lastMonth = -1;
    let lastMonthCol = -10;
    let activeCount = 0;

    for (let colIdx = 0; colIdx < WEEKS_PER_VIEW; colIdx++) {
      const weekStart = addDays(startWeekMonday, colIdx * 7);
      const col: GridCell[] = [];
      let monthMarker: number | null = null;

      for (let row = 0; row < 7; row++) {
        const d = addDays(weekStart, row);
        const key = getLocalDateKey(d);
        const isFuture = key > todayKey;

        if (monthMarker === null && (d.getDate() === 1 || (colIdx === 0 && row === 0))) {
          if (d.getMonth() !== lastMonth) {
            monthMarker = d.getMonth();
          }
        }

        const existing = activityByDate.get(key);
        const metrics: DayActivityMetrics = existing || {
          dateKey: key,
          focusMinutes: 0,
          completedTasks: 0,
          attendedClasses: 0,
          score: 0,
          level: 0,
        };

        if (!isFuture && metrics.score > 0) {
          activeCount += 1;
        }

        col.push({
          dateKey: key,
          date: d,
          isFuture,
          isToday: key === todayKey,
          metrics,
        });
      }

      if (monthMarker !== null && colIdx - lastMonthCol >= 3) {
        monthMap.set(colIdx, `Th${monthMarker + 1}`);
        lastMonth = monthMarker;
        lastMonthCol = colIdx;
      }

      cols.push(col);
    }

    // Chuỗi ngày liên tiếp hiện tại
    let streak = 0;
    const hasToday = (activityByDate.get(todayKey)?.score || 0) > 0;
    let cursor = hasToday ? todayDate : addDays(todayDate, -1);
    while (true) {
      const key = getLocalDateKey(cursor);
      if ((activityByDate.get(key)?.score || 0) > 0) {
        streak += 1;
        cursor = addDays(cursor, -1);
      } else {
        break;
      }
    }

    return {
      weeks: cols,
      monthByCol: monthMap,
      activeDaysInView: activeCount,
      currentStreak: streak,
    };
  }, [todayDate, todayKey, pageOffset, activityByDate]);

  const renderBreakdownText = (m: DayActivityMetrics) => {
    const parts: string[] = [];
    if (m.focusMinutes > 0) parts.push(`${formatMinutesCompact(m.focusMinutes)} tập trung`);
    if (m.completedTasks > 0) parts.push(`${m.completedTasks} việc`);
    if (m.attendedClasses > 0) parts.push(`${m.attendedClasses} buổi`);
    return parts.length > 0 ? parts.join(" · ") : "Chưa có hoạt động";
  };

  return (
    <div className="rounded-lg border border-border/80 bg-card p-3 sm:p-3.5 flex flex-col justify-between h-full min-h-0">
      {/* Header 1 dòng duy nhất: Tiêu đề + Nút icon < > */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-border/60 shrink-0">
        <h3 className="text-sm font-semibold text-foreground tracking-tight truncate">
          Hoạt động
        </h3>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setPageOffset((p) => p + 1)}
            title="18 tuần trước"
            aria-label="Xem 18 tuần trước"
            className="h-9 w-9 sm:h-6 sm:w-6 rounded-md border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPageOffset((p) => Math.max(0, p - 1))}
            disabled={pageOffset === 0}
            title="18 tuần sau"
            aria-label="Xem 18 tuần sau"
            className="h-9 w-9 sm:h-6 sm:w-6 rounded-md border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Thân thẻ: Lưới 18 tuần × 7 hàng vừa khít chiều ngang */}
      <div
        className="relative flex-1 min-h-0 flex flex-col justify-center py-1.5"
        onMouseLeave={() => setHoveredCell(null)}
      >
        {/* Tooltip nổi gọn trong khung, không tràn mép */}
        {hoveredCell && (
          <div
            className="pointer-events-none absolute z-30 px-2 py-1 rounded-md bg-foreground text-background text-[10.5px] leading-tight whitespace-nowrap"
            style={{
              left: `clamp(72px, ${((hoveredCell.colIdx + 0.5) / WEEKS_PER_VIEW) * 100}%, calc(100% - 72px))`,
              top: hoveredCell.rowIdx <= 2 ? "auto" : "2px",
              bottom: hoveredCell.rowIdx <= 2 ? "2px" : "auto",
              transform: "translateX(-50%)",
            }}
          >
            <div className="font-semibold font-mono tabular-nums">
              {formatDateViShort(hoveredCell.cell.date)}
            </div>
            <div className="text-[10px] opacity-85">
              {hoveredCell.cell.isFuture
                ? "Chưa diễn ra"
                : renderBreakdownText(hoveredCell.cell.metrics)}
            </div>
          </div>
        )}

        <div className="w-full flex gap-1.5 items-stretch">
          {/* 3 nhãn thứ siêu gọn bên trái (T2 / T4 / T6) */}
          <div className="flex flex-col shrink-0 pt-4 w-4">
            <div className="grid grid-rows-7 gap-[3px] flex-1">
              {ROW_LABELS.map((label, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-end text-[9px] font-mono text-muted-foreground/80 leading-none"
                >
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* 16 cột tuần tự co giãn đều */}
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            {/* Hàng nhãn tháng */}
            <div
              className="grid gap-[3px] h-3 items-end"
              style={{
                gridTemplateColumns: `repeat(${WEEKS_PER_VIEW}, minmax(0, 1fr))`,
              }}
            >
              {weeks.map((_, colIdx) => (
                <div
                  key={colIdx}
                  className="text-[9.5px] font-mono text-muted-foreground leading-none whitespace-nowrap overflow-visible"
                >
                  {monthByCol.get(colIdx) || ""}
                </div>
              ))}
            </div>

            {/* Lưới ô vuông */}
            <div
              className="grid gap-[3px]"
              style={{
                gridTemplateColumns: `repeat(${WEEKS_PER_VIEW}, minmax(0, 1fr))`,
              }}
            >
              {weeks.map((weekCol, colIdx) => (
                <div key={colIdx} className="grid grid-rows-7 gap-[3px]">
                  {weekCol.map((cell, rowIdx) => {
                    const isSelected = cell.dateKey === selectedDateStr;
                    const levelClass = cell.isFuture
                      ? "bg-muted/30 opacity-45"
                      : LEVEL_CLASSES[cell.metrics.level];

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => onSelectDate(cell.dateKey)}
                        onMouseEnter={() =>
                          setHoveredCell({ cell, colIdx, rowIdx })
                        }
                        onFocus={() =>
                          setHoveredCell({ cell, colIdx, rowIdx })
                        }
                        onBlur={() => setHoveredCell(null)}
                        aria-label={`${formatDateViShort(cell.date)}: ${
                          cell.isFuture
                            ? "Chưa diễn ra"
                            : renderBreakdownText(cell.metrics)
                        }`}
                        title={`${formatDateViShort(cell.date)} · ${
                          cell.isFuture
                            ? "Chưa diễn ra"
                            : renderBreakdownText(cell.metrics)
                        }`}
                        className={cn(
                          "w-full aspect-square rounded-[3px] transition-colors duration-100 cursor-pointer focus:outline-none",
                          levelClass,
                          cell.isToday &&
                            "ring-[1.5px] ring-[#C6FF33] dark:ring-foreground ring-offset-1 ring-offset-card z-10",
                          isSelected &&
                            !cell.isToday &&
                            "ring-[1.5px] ring-foreground/80 ring-offset-1 ring-offset-card z-10",
                          isSelected &&
                            cell.isToday &&
                            "ring-[1.5px] ring-[#C6FF33] dark:ring-foreground outline outline-[1.5px] outline-primary outline-offset-2 z-10"
                        )}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer 1 dòng gọn: Streak & Tổng ngày (trái) + Chú giải 5 ô (phải) */}
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/50 text-[10.5px] text-muted-foreground shrink-0">
        <div className="font-mono tabular-nums truncate">
          Chuỗi{" "}
          <span className="font-semibold text-foreground">{currentStreak}</span>
          d ·{" "}
          <span className="font-semibold text-foreground">
            {activeDaysInView}
          </span>{" "}
          ngày
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[10px]">Ít</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={cn("w-2.5 h-2.5 rounded-[2px]", LEVEL_CLASSES[lvl])}
              aria-hidden="true"
            />
          ))}
          <span className="text-[10px]">Nhiều</span>
        </div>
      </div>
    </div>
  );
}
