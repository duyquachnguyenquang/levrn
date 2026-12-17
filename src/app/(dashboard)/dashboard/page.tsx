"use client";

import React, { useState, useMemo } from "react";
import { CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { EASE_OUT_EXPO } from "@/components/ui/motion";
import { useSubjects } from "@/hooks/useSubjects";
import { useStudyPlans } from "@/hooks/useStudyPlans";
import { useGroups } from "@/hooks/useGroups";
import { useAttendance, BulkMakeupItem } from "@/hooks/useAttendance";
import { useNotifications } from "@/hooks/useNotifications";
import { useCourseGrades } from "@/hooks/useCourseGrades";
import { useSessionsData } from "@/hooks/useSessionsData";
import {
  ScheduleCalendar,
  calculateAllSessions,
  toDateKey,
} from "@/components/dashboard/ScheduleCalendar";
import { DashboardTasksCard } from "@/components/dashboard/DashboardTasksCard";
import { DashboardKpiStrip } from "@/components/dashboard/DashboardKpiStrip";
import { DashboardFocusChart } from "@/components/dashboard/DashboardFocusChart";
import { DashboardAttendanceProgress } from "@/components/dashboard/DashboardAttendanceProgress";
import { AttendanceDetailModal } from "@/components/dashboard/AttendanceDetailModal";
import { Subject } from "@/lib/types";
import {
  calculateAttendedCount,
  getLocalDateKey,
  hasValidAttendanceCheckin,
} from "@/lib/checkinUtils";

function getCurrentWeekRange(base: Date): { start: string; end: string } {
  const day = base.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToMon);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  return {
    start: getLocalDateKey(mon),
    end: getLocalDateKey(sun),
  };
}

export default function DashboardPage() {
  const { subjects, updateSubject } = useSubjects();
  const {
    tasks: planTasks,
    addTask: addPlanTask,
    updateTask: updatePlanTask,
    toggleTaskComplete,
    refreshTasks: refreshPlanTasks,
  } = useStudyPlans();
  const { groups, updateTaskStatus: updateGroupTaskStatus } = useGroups();
  const { cumulativeGPA } = useCourseGrades();
  const { sessions: studySessions } = useSessionsData();

  // Quản lý Điểm danh & Thông báo
  const {
    records: attendanceRecords,
    subjectSummaries,
    overallStats,
    checkinMultipleSubjectsForDate,
    bulkMakeupCheckin,
    cancelCheckinForDate,
    editOrAddAttendanceRecord,
    deleteAttendanceRecord,
  } = useAttendance(subjects);
  const { addNotification } = useNotifications();
  const [checkinToast, setCheckinToast] = useState<string | null>(null);
  const [viewingAttendanceSubject, setViewingAttendanceSubject] = useState<Subject | null>(null);

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  // Ngày đang được chọn để theo dõi lịch học trong ngày (mặc định hôm nay)
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    return toDateKey(today);
  });

  // Tính toán các chỉ số tổng hợp cho KPI Strip
  const kpiMetrics = useMemo(() => {
    // 1. Số buổi quá khứ chưa điểm danh bù
    const allSessionsMap = calculateAllSessions(subjects);
    const missedKeys = new Set<string>();
    allSessionsMap.forEach((sessions, dateStr) => {
      if (dateStr >= todayKey) return;
      sessions.forEach((ses) => {
        const checked = attendanceRecords.some(
          (r) =>
            r.subjectId === ses.subject.id &&
            r.date === dateStr &&
            (r.status === "present" || r.status === "late") &&
            hasValidAttendanceCheckin(r)
        );
        if (!checked) {
          missedKeys.add(`${ses.subject.id}__${dateStr}`);
        }
      });
    });

    // 2. Tiến độ nhiệm vụ tuần này & số nhiệm vụ quá hạn
    const week = getCurrentWeekRange(today);
    let tasksTotalWeek = 0;
    let tasksDoneWeek = 0;
    let overdueTasksCount = 0;

    planTasks.forEach((t) => {
      const dateStr = t.deadline ? t.deadline.substring(0, 10) : t.date;
      const done = t.status === "completed";
      if (dateStr && dateStr >= week.start && dateStr <= week.end) {
        tasksTotalWeek += 1;
        if (done) tasksDoneWeek += 1;
      }
      if (!done && dateStr && dateStr < todayKey) {
        overdueTasksCount += 1;
      }
    });

    groups.forEach((g) => {
      (g.tasks || []).forEach((gt) => {
        const dateStr = gt.dueDate ? gt.dueDate.substring(0, 10) : undefined;
        const done = gt.status === "done";
        if (dateStr && dateStr >= week.start && dateStr <= week.end) {
          tasksTotalWeek += 1;
          if (done) tasksDoneWeek += 1;
        }
        if (!done && dateStr && dateStr < todayKey) {
          overdueTasksCount += 1;
        }
      });
    });

    // 3. Thời gian tập trung Pomodoro 7 ngày gần nhất & hôm nay
    const sevenDaysAgo = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - 6
    );
    const sevenDaysAgoKey = getLocalDateKey(sevenDaysAgo);

    let focusMinutesWeek = 0;
    let focusMinutesToday = 0;
    studySessions.forEach((s) => {
      if (s.mode !== "focus") return;
      const d = new Date(s.createdAt);
      if (isNaN(d.getTime())) return;
      const key = getLocalDateKey(d);
      if (key >= sevenDaysAgoKey && key <= todayKey) {
        focusMinutesWeek += s.durationMinutes || 0;
      }
      if (key === todayKey) {
        focusMinutesToday += s.durationMinutes || 0;
      }
    });

    return {
      missedPastCount: missedKeys.size,
      tasksDoneWeek,
      tasksTotalWeek,
      overdueTasksCount,
      focusMinutesWeek,
      focusMinutesToday,
    };
  }, [subjects, attendanceRecords, planTasks, groups, studySessions, today, todayKey]);

  // Xử lý điểm danh / điểm danh bù thẳng từ Lịch học
  const handleCheckinDate = async (dateStr: string, subjectsToMark: Subject[]) => {
    if (dateStr > todayKey) {
      setCheckinToast("Chưa đến ngày học, không thể điểm danh trước");
      setTimeout(() => setCheckinToast(null), 3000);
      return { success: false, message: "Chưa đến ngày học" };
    }

    const res = await checkinMultipleSubjectsForDate(dateStr, subjectsToMark);
    if (!res.success && res.message) {
      setCheckinToast(res.message);
      setTimeout(() => setCheckinToast(null), 3000);
      return res;
    }
    if (res.success) {
      const parts = dateStr.split("-");
      const dateVi = parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
      const codes = subjectsToMark.map((s) => s.code).join(", ");
      const isPast = dateStr < todayKey;

      const firstSub = subjectsToMark[0];
      const wasAlreadyChecked = attendanceRecords.some(
        (r) =>
          r.subjectId === firstSub.id &&
          r.date === dateStr &&
          (r.status === "present" || r.status === "late")
      );
      const subRecords = attendanceRecords.filter((r) => r.subjectId === firstSub.id);
      const currentAttended = calculateAttendedCount(subRecords);
      const attendedCount = wasAlreadyChecked ? currentAttended : currentAttended + 1;
      const totalWeeks = firstSub.totalWeeks || 15;

      const title = isPast
        ? `Điểm danh bù: [${codes}] ngày ${dateVi}`
        : `Điểm danh thành công: [${codes}] ngày ${dateVi}`;

      const message = `Đã ghi nhận điểm danh môn [${codes}] ngày ${dateVi} (${attendedCount}/${totalWeeks} buổi)`;

      await addNotification({
        title,
        message,
        type: "success",
        category: "attendance",
        link: "/dashboard",
      });

      setCheckinToast(
        isPast
          ? `Đã điểm danh bù ngày ${dateVi} · [${codes}] (${attendedCount}/${totalWeeks})`
          : `Đã điểm danh ngày ${dateVi} · [${codes}] (${attendedCount}/${totalWeeks})`
      );
      setTimeout(() => setCheckinToast(null), 4000);
    }
    return res;
  };

  // Xử lý hủy điểm danh một ngày khi cần
  const handleCancelCheckinDate = async (dateStr: string, subjectsToCancel: Subject[]) => {
    const res = await cancelCheckinForDate(
      dateStr,
      subjectsToCancel.map((s) => s.id)
    );
    if (res.success) {
      const parts = dateStr.split("-");
      const dateVi = parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
      setCheckinToast(`Đã hủy điểm danh ngày ${dateVi}`);
      setTimeout(() => setCheckinToast(null), 3000);
    }
    return res;
  };

  // Xử lý điểm danh bù hàng loạt từ Lịch học
  const handleBulkMakeupCheckin = async (items: BulkMakeupItem[]) => {
    const res = await bulkMakeupCheckin(items);
    if (res.success && res.count > 0) {
      const uniqueCodes = Array.from(new Set(items.map((i) => i.subject.code)));
      const codesSummary =
        uniqueCodes.length <= 3
          ? uniqueCodes.join(", ")
          : `${uniqueCodes.slice(0, 3).join(", ")} +${uniqueCodes.length - 3}`;

      await addNotification({
        title: `Điểm danh bù hàng loạt: ${res.count} buổi học`,
        message: `Đã ghi nhận điểm danh bù ${res.count} buổi cho [${codesSummary}]`,
        type: "success",
        category: "attendance",
        link: "/dashboard",
      });

      setCheckinToast(`Đã điểm danh bù ${res.count} buổi học`);
      setTimeout(() => setCheckinToast(null), 4000);
    }
    return res;
  };

  // Xử lý thông báo khi điều chỉnh lịch học trực tiếp trên Dashboard
  const handleNotifyScheduleChange = (message: string) => {
    setCheckinToast(message);
    setTimeout(() => setCheckinToast(null), 4000);
  };

  return (
    <div className="flex flex-col gap-3.5 lg:h-[calc(100vh-3.5rem-2.5rem)] lg:min-h-[540px] lg:overflow-hidden">
      {/* Toast thông báo nổi góc dưới phải (AnimatePresence mượt, không đẩy bố cục) */}
      <AnimatePresence>
        {checkinToast && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            className="fixed bottom-4 right-4 z-50 max-w-md px-3.5 py-2.5 rounded-lg bg-card border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center justify-between gap-3 shadow-sm"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <span className="truncate">{checkinToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setCheckinToast(null)}
              className="text-xs text-muted-foreground hover:text-foreground cursor-pointer font-medium shrink-0"
            >
              Đóng
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tầng 1: Thanh 4 chỉ số liền mạch (Hairline KPI Strip) */}
      <div className="shrink-0">
        <DashboardKpiStrip
          gpa4={cumulativeGPA.cumulativeGPA4}
          gpa10={cumulativeGPA.cumulativeGPA10}
          earnedCredits={cumulativeGPA.earnedCredits}
          hasGrades={cumulativeGPA.totalCourses > 0 && cumulativeGPA.cumulativeGPA10 > 0}
          attendanceRate={overallStats.overallRate}
          hasAttendance={
            overallStats.totalPresent +
              overallStats.totalLate +
              overallStats.totalExcused +
              overallStats.totalAbsent >
            0
          }
          missedPastCount={kpiMetrics.missedPastCount}
          tasksDoneWeek={kpiMetrics.tasksDoneWeek}
          tasksTotalWeek={kpiMetrics.tasksTotalWeek}
          overdueTasksCount={kpiMetrics.overdueTasksCount}
          focusMinutesWeek={kpiMetrics.focusMinutesWeek}
          focusMinutesToday={kpiMetrics.focusMinutesToday}
        />
      </div>

      {/* Tầng 2: Bố cục 3 cột khít 1 màn hình — Lịch học (5/12) · Nhiệm vụ (4/12) · Tập trung + Chuyên cần (3/12) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-5 min-h-0 flex flex-col">
          <ScheduleCalendar
            subjects={subjects}
            selectedDateStr={selectedDateStr}
            onSelectDate={setSelectedDateStr}
            tasks={planTasks}
            onAddTask={addPlanTask}
            onUpdateTask={updatePlanTask}
            onRefreshTasks={refreshPlanTasks}
            attendanceRecords={attendanceRecords}
            onCheckinDate={handleCheckinDate}
            onCancelCheckinDate={handleCancelCheckinDate}
            onBulkMakeupCheckin={handleBulkMakeupCheckin}
            onUpdateSubject={updateSubject}
            onNotifyScheduleChange={handleNotifyScheduleChange}
          />
        </div>

        <div className="lg:col-span-4 min-h-0 flex flex-col">
          <DashboardTasksCard
            subjects={subjects}
            personalTasks={planTasks}
            groups={groups}
            onTogglePersonalTask={async (taskId) => {
              await toggleTaskComplete(taskId);
            }}
            onToggleGroupTask={async (groupId, taskId, completed) => {
              await updateGroupTaskStatus(groupId, taskId, completed ? "done" : "in_progress");
            }}
          />
        </div>

        <div className="lg:col-span-3 min-h-0 flex flex-col gap-3.5">
          <div className="lg:h-[44%] shrink-0 min-h-0">
            <DashboardFocusChart sessions={studySessions} />
          </div>
          <div className="flex-1 min-h-0">
            <DashboardAttendanceProgress
              subjects={subjects}
              attendanceRecords={attendanceRecords}
              subjectSummaries={subjectSummaries}
              todayKey={todayKey}
              onSelectSubject={setViewingAttendanceSubject}
            />
          </div>
        </div>
      </div>

      {/* Modal chi tiết điểm danh khi bấm trực tiếp vào dòng môn học */}
      <AttendanceDetailModal
        isOpen={Boolean(viewingAttendanceSubject)}
        onClose={() => setViewingAttendanceSubject(null)}
        subject={viewingAttendanceSubject}
        attendanceRecords={attendanceRecords}
        onSave={editOrAddAttendanceRecord}
        onDeleteRecord={deleteAttendanceRecord}
      />
    </div>
  );
}
