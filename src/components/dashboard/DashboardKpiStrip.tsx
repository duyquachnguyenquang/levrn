"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface DashboardKpiStripProps {
  gpa4: number;
  gpa10: number;
  earnedCredits: number;
  hasGrades: boolean;
  attendanceRate: number;
  hasAttendance: boolean;
  missedPastCount: number;
  tasksDoneWeek: number;
  tasksTotalWeek: number;
  overdueTasksCount: number;
  focusMinutesWeek: number;
  focusMinutesToday: number;
}

function formatDurationCompact(minutes: number): string {
  if (!minutes || minutes <= 0) return "0m";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function DashboardKpiStrip({
  gpa4,
  gpa10,
  earnedCredits,
  hasGrades,
  attendanceRate,
  hasAttendance,
  missedPastCount,
  tasksDoneWeek,
  tasksTotalWeek,
  overdueTasksCount,
  focusMinutesWeek,
  focusMinutesToday,
}: DashboardKpiStripProps) {
  const items = [
    {
      href: "/grades",
      label: "GPA",
      value: hasGrades ? gpa4.toFixed(2) : "--",
      meta: hasGrades ? `${gpa10.toFixed(1)}/10 · ${earnedCredits} TC` : "Chưa có điểm",
      metaTone: "muted" as const,
      accentValue: false,
    },
    {
      href: "/subjects",
      label: "Chuyên cần",
      value: hasAttendance ? `${Math.round(attendanceRate)}%` : "--",
      meta:
        missedPastCount > 0
          ? `${missedPastCount} chưa bù`
          : hasAttendance
          ? "Đủ buổi"
          : "Chưa điểm danh",
      metaTone: missedPastCount > 0 ? ("warn" as const) : ("muted" as const),
      accentValue: false,
    },
    {
      href: "/plans",
      label: "Nhiệm vụ",
      value: `${tasksDoneWeek}/${tasksTotalWeek}`,
      meta: overdueTasksCount > 0 ? `${overdueTasksCount} quá hạn` : "Tuần này",
      metaTone: overdueTasksCount > 0 ? ("danger" as const) : ("muted" as const),
      accentValue: false,
    },
    {
      href: "/sessions",
      label: "Tập trung",
      value: formatDurationCompact(focusMinutesWeek),
      meta:
        focusMinutesToday > 0
          ? `+${formatDurationCompact(focusMinutesToday)} hôm nay`
          : "7 ngày qua",
      metaTone: focusMinutesToday > 0 ? ("accent" as const) : ("muted" as const),
      accentValue: focusMinutesToday > 0,
    },
  ];

  return (
    <div className="rounded-lg border border-border/80 bg-card overflow-hidden">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border/60">
        {items.map((item, idx) => (
          <Link
            key={item.label}
            href={item.href}
            className={cn(
              "group block px-4 py-3.5 sm:px-5 sm:py-4 transition-colors hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7D39EB]",
              idx % 2 === 0 && "border-r lg:border-r-0 border-border/60"
            )}
          >
            <div className="text-xs font-medium text-muted-foreground leading-none">
              {item.label}
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span
                className={cn(
                  "text-2xl sm:text-[26px] font-semibold tracking-tight font-mono tabular-nums leading-none",
                  item.accentValue ? "text-[#7D39EB]" : "text-foreground"
                )}
              >
                {item.value}
              </span>
              <span
                className={cn(
                  "text-[11px] font-mono tabular-nums truncate",
                  item.metaTone === "danger"
                    ? "text-rose-600 dark:text-rose-400 font-medium"
                    : item.metaTone === "warn"
                    ? "text-amber-600 dark:text-amber-400 font-medium"
                    : item.metaTone === "accent"
                    ? "text-[#7D39EB] font-medium"
                    : "text-muted-foreground"
                )}
              >
                {item.meta}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
