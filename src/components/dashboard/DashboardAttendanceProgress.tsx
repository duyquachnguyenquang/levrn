"use client";

import React, { useMemo } from "react";
import { motion } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/ui/motion";
import { Subject, AttendanceRecord, SubjectAttendanceSummary } from "@/lib/types";
import { isSubjectEnded } from "@/lib/checkinUtils";
import { calculateOptOutAttendanceStats } from "@/lib/attendanceGradeUtils";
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
        const summary = summaryMap.get(sub.id);
        const subRecords = attendanceRecords.filter((r) => r.subjectId === sub.id);
        const stats = summary
          ? null
          : calculateOptOutAttendanceStats(sub, subRecords, todayKey);
        const attended = summary
          ? summary.presentCount + summary.lateCount
          : stats!.attendedCount;
        const total = summary?.totalWeeks || stats?.totalScheduled || sub.totalWeeks || 15;
        const absences = summary?.totalAbsences ?? stats?.totalAbsences ?? 0;
        const pct = Math.min(100, Math.round((attended / Math.max(1, total)) * 100));

        return {
          subject: sub,
          attended,
          total,
          absences,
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
              className="w-full text-left px-2 py-2 rounded-md hover:bg-muted/45 active:scale-[0.99] transition-[background-color,transform] duration-150 cursor-pointer flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {/* Mã môn cố định w-14 đơn sắc trung tính theo chuẩn Unslop */}
              <span
                className="w-14 h-5 inline-flex items-center justify-center text-center shrink-0 font-mono font-semibold text-[10px] sm:text-[11px] rounded-xs bg-muted/70 text-foreground border border-border/80 truncate"
                title={row.subject.code}
              >
                {row.subject.code}
              </span>

              {/* Tên môn + thanh tiến độ mảnh quét mượt */}
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground truncate group-hover:text-primary transition-colors">
                    {row.subject.name}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-mono tabular-nums shrink-0",
                      row.isBarred || row.isAtRisk
                        ? "text-rose-500 font-semibold"
                        : "text-muted-foreground"
                    )}
                    title={row.absences > 0 ? `Vắng ${row.absences} buổi` : "Chưa vắng buổi nào"}
                  >
                    {row.attended}/{row.total}
                    {row.absences > 0 && (
                      <span className="ml-1 text-rose-500">· -{row.absences}</span>
                    )}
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
                      row.isBarred || row.isAtRisk
                        ? "bg-rose-500"
                        : "bg-primary"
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
