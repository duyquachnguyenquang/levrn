"use client";

import React, { useState, useMemo } from "react";
import { toast } from "sonner";
import { celebrateMilestone } from "@/lib/confetti";
import { useSubjects } from "@/hooks/useSubjects";
import { useStudyPlans } from "@/hooks/useStudyPlans";
import { useGroups } from "@/hooks/useGroups";
import { useExternalActivities } from "@/hooks/useExternalActivities";
import { useAttendance, BulkMakeupItem } from "@/hooks/useAttendance";
import { useNotifications } from "@/hooks/useNotifications";
import { useCourseGrades } from "@/hooks/useCourseGrades";
import { useSessionsData } from "@/hooks/useSessionsData";
import { useDailyUsageTime } from "@/hooks/useActiveUsageTime";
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
  const {
    activities: externalActivities,
    toggleActivityTaskStatus,
  } = useExternalActivities();
  const { cumulativeGPA } = useCourseGrades();
  const { sessions: studySessions } = useSessionsData();
  const { usageByDate } = useDailyUsageTime();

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

    externalActivities.forEach((act) => {
      (act.tasks || []).forEach((et) => {
        const dateStr = et.deadline ? et.deadline.substring(0, 10) : undefined;
        const done = et.status === "done";
        if (dateStr && dateStr >= week.start && dateStr <= week.end) {
          tasksTotalWeek += 1;
          if (done) tasksDoneWeek += 1;
        }
        if (!done && dateStr && dateStr < todayKey) {
          overdueTasksCount += 1;
        }
      });
    });

    // 3. Thời gian tập trung 7 ngày gần nhất & hôm nay (tự động đếm thời gian sử dụng app + Pomodoro)
    const pomodoroByDate = new Map<string, number>();
    studySessions.forEach((s) => {
      if (s.mode !== "focus") return;
      const d = new Date(s.createdAt);
      if (isNaN(d.getTime())) return;
      const key = getLocalDateKey(d);
      pomodoroByDate.set(key, (pomodoroByDate.get(key) || 0) + (s.durationMinutes || 0));
    });

    let focusMinutesWeek = 0;
    let focusMinutesToday = 0;
    for (let offset = 0; offset < 7; offset++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      const key = getLocalDateKey(d);
      const usageSecs = usageByDate[key] || 0;
      const usageMins = usageSecs > 0 ? Math.max(1, Math.round(usageSecs / 60)) : 0;
      const pomMins = pomodoroByDate.get(key) || 0;
      const dayMins = Math.max(usageMins, pomMins);
      focusMinutesWeek += dayMins;
      if (key === todayKey) {
        focusMinutesToday = dayMins;
      }
    }

    return {
      missedPastCount: missedKeys.size,
      tasksDoneWeek,
      tasksTotalWeek,
      overdueTasksCount,
      focusMinutesWeek,
      focusMinutesToday,
    };
  }, [subjects, attendanceRecords, planTasks, groups, externalActivities, studySessions, usageByDate, today, todayKey]);

  // Xử lý điểm danh / điểm danh bù thẳng từ Lịch học
  const handleCheckinDate = async (dateStr: string, subjectsToMark: Subject[]) => {
    if (dateStr > todayKey) {
      toast.error("Chưa đến ngày học, không thể điểm danh trước");
      return { success: false, message: "Chưa đến ngày học" };
    }

    const res = await checkinMultipleSubjectsForDate(dateStr, subjectsToMark);
    if (!res.success && res.message) {
      toast.error(res.message);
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

      toast.success(
        isPast
          ? `Điểm danh bù ${dateVi} · [${codes}] (${attendedCount}/${totalWeeks})`
          : `Điểm danh ${dateVi} · [${codes}] (${attendedCount}/${totalWeeks})`
      );
      celebrateMilestone();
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
      toast(`Đã hủy điểm danh ngày ${dateVi}`);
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

      toast.success(`Đã điểm danh bù ${res.count} buổi học`);
      celebrateMilestone();
    }
    return res;
  };

  // Xử lý thông báo khi điều chỉnh lịch học trực tiếp trên Dashboard
  const handleNotifyScheduleChange = (message: string) => {
    toast.success(message);
  };

  return (
    <div className="flex flex-col gap-3.5 lg:h-[calc(100vh-3.5rem-2.5rem)] lg:min-h-[540px] lg:overflow-hidden">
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
            externalActivities={externalActivities}
            onTogglePersonalTask={async (taskId) => {
              await toggleTaskComplete(taskId);
            }}
            onToggleGroupTask={async (groupId, taskId, completed) => {
              await updateGroupTaskStatus(groupId, taskId, completed ? "done" : "in_progress");
            }}
            onToggleExternalTask={async (activityId, taskId, completed) => {
              await toggleActivityTaskStatus(activityId, taskId, completed ? "done" : "todo");
            }}
          />
        </div>

        <div className="lg:col-span-3 min-h-0 flex flex-col gap-3.5">
          <div className="lg:h-[44%] shrink-0 min-h-0">
            <DashboardFocusChart sessions={studySessions} usageByDate={usageByDate} />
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
