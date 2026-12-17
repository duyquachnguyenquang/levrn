"use client";

import React from "react";
import { CumulativeGPASummary } from "@/lib/types";
import { AnimatedNumber } from "@/components/ui/motion";
import { KpiStrip, KpiStripItem } from "@/components/ui/kpi-strip";

interface GPASummaryCardProps {
  summary: CumulativeGPASummary;
  selectedSemester?: string;
  onSelectSemester?: (sem: string) => void;
}

export function GPASummaryCard({ summary }: GPASummaryCardProps) {
  const completionRate =
    summary.totalCredits > 0
      ? Math.round((summary.earnedCredits / summary.totalCredits) * 100)
      : 0;

  const hasGPA = summary.cumulativeGPA4 > 0;
  const hasGPA10 = summary.cumulativeGPA10 > 0;

  const items: KpiStripItem[] = [
    {
      label: "GPA (Hệ 4)",
      value: hasGPA ? <AnimatedNumber value={summary.cumulativeGPA4} decimals={2} /> : "--",
      meta:
        hasGPA && summary.letterGrade && summary.letterGrade !== "--"
          ? `/ 4.00 · ${summary.letterGrade}`
          : "/ 4.00",
      valueTone: hasGPA ? "accent" : "default",
    },
    {
      label: "Điểm (Hệ 10)",
      value: hasGPA10 ? <AnimatedNumber value={summary.cumulativeGPA10} decimals={2} /> : "--",
      meta: "/ 10.0",
    },
    {
      label: "Xếp loại",
      value: (
        <span className="font-sans text-lg sm:text-xl font-semibold">
          {summary.academicStanding || "Chưa xếp loại"}
        </span>
      ),
      meta: `${summary.totalCourses} môn`,
    },
    {
      label: "Tín chỉ tích lũy",
      value: (
        <>
          <AnimatedNumber value={summary.earnedCredits} />/{summary.totalCredits}
        </>
      ),
      meta: `${completionRate}% đạt`,
      metaTone: completionRate >= 80 ? "success" : "default",
    },
  ];

  return <KpiStrip items={items} />;
}
