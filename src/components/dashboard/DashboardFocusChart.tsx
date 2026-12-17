"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/ui/motion";
import { StudySession } from "@/lib/types";
import { DailyUsageMap } from "@/hooks/useActiveUsageTime";
import { getLocalDateKey } from "@/lib/checkinUtils";
import { cn } from "@/lib/utils";

interface DashboardFocusChartProps {
  sessions: StudySession[];
  usageByDate?: DailyUsageMap;
}

const SHORT_WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function formatMinutesShort(minutes: number): string {
  if (minutes <= 0) return "0m";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h${m}`;
}

function formatMinutesTotal(minutes: number): string {
  if (minutes <= 0) return "0m";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function DashboardFocusChart({
  sessions,
  usageByDate = {},
}: DashboardFocusChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const { days, totalMinutes, activeDaysCount, maxMinutes } = useMemo(() => {
    const today = new Date();
    const todayKey = getLocalDateKey(today);

    const pomodoroByDate = new Map<string, number>();

    sessions.forEach((s) => {
      if (s.mode !== "focus") return;
      const d = new Date(s.createdAt);
      if (isNaN(d.getTime())) return;
      const key = getLocalDateKey(d);
      pomodoroByDate.set(key, (pomodoroByDate.get(key) || 0) + (s.durationMinutes || 0));
    });

    const list = Array.from({ length: 7 }).map((_, idx) => {
      const offset = 6 - idx;
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      const key = getLocalDateKey(d);
      const usageSeconds = usageByDate[key] || 0;
      const usageMins = usageSeconds > 0 ? Math.max(1, Math.round(usageSeconds / 60)) : 0;
      const pomMins = pomodoroByDate.get(key) || 0;
      const mins = Math.max(usageMins, pomMins);
      return {
        key,
        dayLabel: SHORT_WEEKDAYS[d.getDay()],
        dateLabel: `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`,
        minutes: mins,
        isToday: key === todayKey,
      };
    });

    const sumMins = list.reduce((acc, item) => acc + item.minutes, 0);
    const activeDays = list.filter((item) => item.minutes > 0).length;
    const maxVal = Math.max(30, ...list.map((i) => i.minutes));

    return {
      days: list,
      totalMinutes: sumMins,
      activeDaysCount: activeDays,
      maxMinutes: maxVal,
    };
  }, [sessions, usageByDate]);

  return (
    <div className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 flex flex-col justify-between h-full min-h-0 overflow-hidden">
      {/* Header tinh gọn */}
      <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-border/60 shrink-0">
        <h3 className="text-sm font-semibold text-foreground tracking-tight truncate">
          Tập trung 7 ngày
        </h3>
        <div className="text-[11px] font-mono tabular-nums text-muted-foreground flex items-center gap-1.5 shrink-0">
          <span className="font-semibold text-foreground">
            {formatMinutesTotal(totalMinutes)}
          </span>
          <span>·</span>
          <span>{activeDaysCount}/7 ngày</span>
        </div>
      </div>

      {/* Vùng biểu đồ cột đơn sắc, 1 accent duy nhất cho Hôm nay */}
      <div className="pt-3.5 pb-0.5 relative flex-1 min-h-[120px] flex flex-col justify-end">
        {/* Đường lưới ngang mảnh */}
        <div className="absolute inset-x-0 top-3.5 bottom-6 flex flex-col justify-between pointer-events-none">
          <div className="border-t border-dashed border-border/40 w-full" />
          <div className="border-t border-dashed border-border/40 w-full" />
          <div className="border-t border-border/60 w-full" />
        </div>

        <div
          onMouseLeave={() => setHoveredIdx(null)}
          className="relative grid grid-cols-7 gap-1.5 items-end flex-1 min-h-0"
        >
          {days.map((day, idx) => {
            const pct = day.minutes > 0 ? Math.max(8, Math.round((day.minutes / maxMinutes) * 100)) : 0;
            const isHovered = hoveredIdx === idx;
            const isDimmed = hoveredIdx !== null && !isHovered;

            return (
              <div
                key={day.key}
                onMouseEnter={() => setHoveredIdx(idx)}
                className={cn(
                  "relative flex flex-col items-center justify-end h-full group transition-opacity duration-150",
                  isDimmed && "opacity-40"
                )}
              >
                {/* Floating tooltip mượt khi hover */}
                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, y: 4, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 2, scale: 0.96 }}
                      transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                      className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-sm bg-foreground text-background text-[9.5px] font-mono tabular-nums whitespace-nowrap pointer-events-none"
                    >
                      {day.dateLabel} · {formatMinutesTotal(day.minutes)}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Giá trị phút phía trên cột */}
                <span
                  className={cn(
                    "text-[10px] font-mono tabular-nums mb-1.5 leading-none transition-colors",
                    day.minutes === 0
                      ? "text-transparent"
                      : day.isToday || isHovered
                      ? "text-[#7D39EB] font-semibold"
                      : "text-muted-foreground"
                  )}
                >
                  {day.minutes > 0 ? formatMinutesShort(day.minutes) : "0"}
                </span>

                {/* Khung cột mọc mượt từ đáy */}
                <div className="w-full max-w-[26px] flex-1 flex items-end justify-center">
                  {day.minutes > 0 ? (
                    <motion.div
                      initial={{ scaleY: 0, opacity: 0.4 }}
                      animate={{ scaleY: 1, opacity: 1 }}
                      transition={{
                        duration: 0.34,
                        delay: idx * 0.035,
                        ease: EASE_OUT_EXPO,
                      }}
                      className={cn(
                        "w-full rounded-t-sm transition-colors duration-150",
                        day.isToday
                          ? "bg-[#7D39EB]"
                          : "bg-foreground/15 group-hover:bg-foreground/30"
                      )}
                      style={{ height: `${pct}%`, transformOrigin: "bottom" }}
                    />
                  ) : (
                    <div className="w-full h-[2px] rounded-xs bg-border/60" />
                  )}
                </div>

                {/* Nhãn thứ */}
                <div className="mt-1.5 flex flex-col items-center leading-none">
                  <span
                    className={cn(
                      "text-[10px] font-medium flex items-center gap-0.5",
                      day.isToday ? "text-foreground font-semibold" : "text-muted-foreground"
                    )}
                  >
                    {day.dayLabel}
                    {day.isToday && (
                      <span
                        className="h-1 w-1 rounded-full bg-[#C6FF33]"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
