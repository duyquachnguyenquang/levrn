"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { LedTicker } from "@/components/ui/led-ticker";
import { CumulativeGPASummary } from "@/lib/types";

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

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
      {/* Box 1: GPA Hệ 4 */}
      <Card className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 transition-colors hover:border-border">
        <span className="text-xs font-medium text-muted-foreground block truncate">
          GPA (Hệ 4)
        </span>
        <LedTicker className="mt-1.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-bold font-mono text-foreground">
              {summary.cumulativeGPA4 > 0 ? summary.cumulativeGPA4.toFixed(2) : "--"}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              / 4.00
              {summary.cumulativeGPA4 > 0 && summary.letterGrade && summary.letterGrade !== "--"
                ? ` (${summary.letterGrade})`
                : ""}
            </span>
          </div>
        </LedTicker>
      </Card>

      {/* Box 2: Điểm Hệ 10 */}
      <Card className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 transition-colors hover:border-border">
        <span className="text-xs font-medium text-muted-foreground block truncate">
          Điểm (Hệ 10)
        </span>
        <LedTicker className="mt-1.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-bold font-mono text-foreground">
              {summary.cumulativeGPA10 > 0 ? summary.cumulativeGPA10.toFixed(2) : "--"}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              / 10.0
            </span>
          </div>
        </LedTicker>
      </Card>

      {/* Box 3: Xếp Loại Học Lực */}
      <Card className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 transition-colors hover:border-border">
        <span className="text-xs font-medium text-muted-foreground block truncate">
          Xếp loại
        </span>
        <LedTicker className="mt-1.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg sm:text-2xl font-bold text-foreground">
              {summary.academicStanding || "Chưa xếp loại"}
            </span>
          </div>
        </LedTicker>
      </Card>

      {/* Box 4: Tín Chỉ Tích Lũy */}
      <Card className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 transition-colors hover:border-border">
        <span className="text-xs font-medium text-muted-foreground block truncate">
          Tín chỉ tích lũy
        </span>
        <LedTicker className="mt-1.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-bold font-mono text-[#10B981] dark:text-[#C6FF33]">
              {summary.earnedCredits}
            </span>
            <span className="text-xs font-medium text-muted-foreground font-mono">
              /{summary.totalCredits} TC ({completionRate}%)
            </span>
          </div>
        </LedTicker>
      </Card>
    </div>
  );
}
