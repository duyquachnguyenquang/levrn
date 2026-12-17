"use client";

import React from "react";
import { AnimatedNumber } from "@/components/ui/motion";
import { KpiStrip, KpiStripItem } from "@/components/ui/kpi-strip";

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
  const items: KpiStripItem[] = [
    {
      href: "/grades",
      label: "GPA",
      value: hasGrades ? <AnimatedNumber value={gpa4} decimals={2} /> : "--",
      meta: hasGrades ? `${gpa10.toFixed(1)}/10 · ${earnedCredits} TC` : "Chưa có điểm",
    },
    {
      href: "/subjects",
      label: "Chuyên cần",
      value: hasAttendance ? (
        <AnimatedNumber value={Math.round(attendanceRate)} suffix="%" />
      ) : (
        "--"
      ),
      meta:
        missedPastCount > 0
          ? `${missedPastCount} chưa bù`
          : hasAttendance
          ? "Đủ buổi"
          : "Chưa điểm danh",
      metaTone: missedPastCount > 0 ? "warn" : "default",
    },
    {
      href: "/plans",
      label: "Nhiệm vụ",
      value: (
        <>
          <AnimatedNumber value={tasksDoneWeek} />/{tasksTotalWeek}
        </>
      ),
      meta: overdueTasksCount > 0 ? `${overdueTasksCount} quá hạn` : "Tuần này",
      metaTone: overdueTasksCount > 0 ? "danger" : "default",
    },
    {
      label: "Tập trung",
      value: (
        <AnimatedNumber
          value={focusMinutesWeek}
          formatter={(n) => formatDurationCompact(Math.round(n))}
        />
      ),
      meta:
        focusMinutesToday > 0
          ? `+${formatDurationCompact(focusMinutesToday)} hôm nay`
          : "7 ngày qua",
      valueTone: focusMinutesToday > 0 ? "accent" : "default",
      metaTone: focusMinutesToday > 0 ? "accent" : "default",
    },
  ];

  return <KpiStrip items={items} />;
}
