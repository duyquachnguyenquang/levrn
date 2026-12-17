"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/ui/motion";
import { Subject, AttendanceRecord, SubjectAttendanceSummary } from "@/lib/types";
import { calculateAttendedCount, isSubjectEnded } from "@/lib/checkinUtils";
import { cn } from "@/lib/utils";

interface DashboardAttendanceProgressProps {
  subjects: Subject[];
  attendanceRecords: AttendanceRecord[];
  subjectSummaries: SubjectAttendanceSummary[];
  todayKey: string;
  onSelectSubject: (subject: Subject) => void;
}

export function DashboardAttendanceProgress({
  subjects,
  attendanceRecords,
  subjectSummaries,
  todayKey,
  onSelectSubject,
}: DashboardAttendanceProgressProps) {
  const rows = useMemo(() => {
    const summaryMap = new Map<string, SubjectAttendanceSummary>();
    subjectSummaries.forEach((s) => summaryMap.set(s.subjectId, s));

    return subjects
      .filter((sub) => !sub.isCompleted && !isSubjectEnded(sub, attendanceRecords))
      .map((sub) => {
        const subRecords = attendanceRecords.filter((r) => r.subjectId === sub.id);
        const attended = calculateAttendedCount(subRecords, todayKey);
        const total = sub.totalWeeks || 15;
        const pct = Math.min(100, Math.round((attended / total) * 100));
        const summary = summaryMap.get(sub.id);

        return {
          subject: sub,
          attended,
          total,
          pct,
          isAtRisk: summary?.isAtRisk ?? false,
          isBarred: summary?.isBarredFromExam ?? false,
        };
      })
      .sort((a, b) => {
        // Ưu tiên môn cảnh báo lên trên, sau đó sắp theo mã môn
        const riskA = a.isBarred ? 2 : a.isAtRisk ? 1 : 0;
        const riskB = b.isBarred ? 2 : b.isAtRisk ? 1 : 0;
        if (riskA !== riskB) return riskB - riskA;
        return a.subject.code.localeCompare(b.subject.code);
      });
  }, [subjects, attendanceRecords, subjectSummaries, todayKey]);

  const warningCount = useMemo(
    () => rows.filter((r) => r.isAtRisk || r.isBarred).length,
    [rows]
  );

  return (
    <div className="rounded-lg border border-border/80 bg-card p-3.5 sm:p-4 flex flex-col h-full min-h-0 overflow-hidden">
      {/* Header tinh gọn */}
      <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-border/60 shrink-0">
        <div className="flex items-baseline gap-2 min-w-0">
          <h3 className="text-sm font-semibold text-foreground tracking-tight truncate">
            Chuyên cần môn
          </h3>
          <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
            {rows.length}
          </span>
        </div>

        {warningCount > 0 && (
          <span className="text-[11px] font-mono tabular-nums font-medium text-rose-600 dark:text-rose-400 shrink-0">
            {warningCount} cảnh báo
          </span>
        )}
      </div>

      {/* Danh sách môn đang học (cuộn nội bộ, click trực tiếp mở chi tiết) */}
      <div className="pt-2 flex-1 min-h-0 overflow-y-auto space-y-1 pr-0.5">
        {rows.length > 0 ? (
          rows.map((row, idx) => (
            <button
              key={row.subject.id}
              type="button"
              onClick={() => onSelectSubject(row.subject)}
              className="w-full text-left px-2 py-2 rounded-md hover:bg-muted/45 active:scale-[0.99] transition-[background-color,transform] duration-150 cursor-pointer flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
            >
              {/* Mã môn cố định w-14 theo Rule 1.17 */}
              <span
                className="w-14 h-5 inline-flex items-center justify-center text-center shrink-0 font-mono font-bold text-[10px] sm:text-[11px] rounded-xs text-white truncate"
                style={{ backgroundColor: row.subject.color || "#7D39EB" }}
                title={row.subject.code}
              >
                {row.subject.code}
              </span>

              {/* Tên môn + thanh tiến độ mảnh quét mượt */}
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground truncate group-hover:text-[#7D39EB] transition-colors">
                    {row.subject.name}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-mono tabular-nums shrink-0",
                      row.isBarred
                        ? "text-rose-600 dark:text-rose-400 font-semibold"
                        : row.isAtRisk
                        ? "text-amber-600 dark:text-amber-400 font-semibold"
                        : "text-muted-foreground"
                    )}
                  >
                    {row.attended}/{row.total}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-xs bg-muted overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: 0.36,
                      delay: Math.min(idx, 7) * 0.03,
                      ease: EASE_OUT_EXPO,
                    }}
                    className={cn(
                      "h-full rounded-xs",
                      row.isBarred
                        ? "bg-rose-500"
                        : row.isAtRisk
                        ? "bg-amber-500"
                        : "bg-[#7D39EB]"
                    )}
                    style={{ width: `${row.pct}%`, transformOrigin: "left" }}
                  />
                </div>
              </div>
            </button>
          ))
        ) : (
          <div className="py-10 text-center text-xs text-muted-foreground">
            Chưa có môn đang học
          </div>
        )}
      </div>
    </div>
  );
}
