"use client";

import React, { useState, useMemo } from "react";
import { toast } from "sonner";
import { useSubjects } from "@/hooks/useSubjects";
import { useStudyPlans } from "@/hooks/useStudyPlans";
import { useGroups } from "@/hooks/useGroups";
import { useExternalActivities } from "@/hooks/useExternalActivities";
import { useAttendance } from "@/hooks/useAttendance";
import { useCourseGrades } from "@/hooks/useCourseGrades";
import { useSessionsData } from "@/hooks/useSessionsData";
import { useDailyUsageTime } from "@/hooks/useActiveUsageTime";
import { useGoogleUnifiedSync } from "@/hooks/useGoogleAutoSync";
import {
  ScheduleCalendar,
  toDateKey,
} from "@/components/dashboard/ScheduleCalendar";
import { DashboardTasksCard } from "@/components/dashboard/DashboardTasksCard";
import { DashboardKpiStrip } from "@/components/dashboard/DashboardKpiStrip";
import { DashboardFocusChart } from "@/components/dashboard/DashboardFocusChart";
import { DashboardAttendanceProgress } from "@/components/dashboard/DashboardAttendanceProgress";
import { DashboardActivityHeatmap } from "@/components/dashboard/DashboardActivityHeatmap";
import { AttendanceDetailModal } from "@/components/dashboard/AttendanceDetailModal";
import { Subject } from "@/lib/types";
import { getLocalDateKey } from "@/lib/checkinUtils";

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
    toggleActivitySubtask,
  } = useExternalActivities();
  const { grades, cumulativeGPA, syncAttendanceGradeForSubject } = useCourseGrades();
  const { sessions: studySessions } = useSessionsData();
  const { usageByDate } = useDailyUsageTime();
  const {
    isConnected: isGoogleConnected,
    isSyncing: isGoogleSyncing,
    syncAllNow: handleUnifiedGoogleSync,
  } = useGoogleUnifiedSync();

  // Quản lý Chuyên cần & Thông báo
  const {
    records: attendanceRecords,
    subjectSummaries,
    overallStats,
    markSessionAbsence,
    clearSessionAbsence,
    editOrAddAttendanceRecord,
    deleteAttendanceRecord,
  } = useAttendance(subjects);
  const [viewingAttendanceSubject, setViewingAttendanceSubject] = useState<Subject | null>(null);

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  // Ngày đang được chọn để theo dõi lịch học trong ngày (mặc định hôm nay)
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    return toDateKey(today);
  });

  // Tính toán các chỉ số tổng hợp cho KPI Strip
  const kpiMetrics = useMemo(() => {
    // 1. Tiến độ nhiệm vụ tuần này & số nhiệm vụ quá hạn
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
      tasksDoneWeek,
      tasksTotalWeek,
      overdueTasksCount,
      focusMinutesWeek,
      focusMinutesToday,
    };
  }, [planTasks, groups, externalActivities, studySessions, usageByDate, today, todayKey]);

  // Ghi nhận ngày vắng / có phép / đi trễ và tự động cập nhật điểm Chuyên cần
  const handleMarkAbsence = async (
    subject: Subject,
    dateStr: string,
    status: "absent" | "excused" | "late",
    notes?: string
  ) => {
    const res = await markSessionAbsence(subject, dateStr, status, notes);
    if (!res.success) return;

    const synced = await syncAttendanceGradeForSubject(subject, res.records);
    const parts = dateStr.split("-");
    const dateVi = parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
    const labelMap = {
      absent: "Vắng không phép",
      excused: "Vắng có phép",
      late: "Đi trễ",
    };

    const gradeSuffix =
      synced.synced && synced.score !== undefined
        ? ` · ${synced.componentName || "Chuyên cần"}: ${synced.score.toFixed(2)}`
        : "";

    toast(`${labelMap[status]} [${subject.code}] ${dateVi}${gradeSuffix}`);
  };

  // Gỡ ghi nhận vắng/trễ (trả về mặc định tự động có mặt) và đồng bộ lại điểm Chuyên cần
  const handleClearAbsence = async (subject: Subject, dateStr: string) => {
    const res = await clearSessionAbsence(subject.id, dateStr);
    if (!res.success) return;

    const synced = await syncAttendanceGradeForSubject(subject, res.records);
    const parts = dateStr.split("-");
    const dateVi = parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
    const gradeSuffix =
      synced.synced && synced.score !== undefined
        ? ` · ${synced.componentName || "Chuyên cần"}: ${synced.score.toFixed(2)}`
        : "";

    toast.success(`Đã gỡ vắng [${subject.code}] ${dateVi}${gradeSuffix}`);
  };

  // Cộng / trừ số lần phát biểu (hoặc kích hoạt liên kết mặc định) và đồng bộ điểm ngay
  const handleAdjustParticipation = async (subject: Subject, delta: number) => {
    const synced = await syncAttendanceGradeForSubject(subject, attendanceRecords, {
      participationDelta: delta,
      autoLinkDefault: true,
    });
    if (synced.synced && synced.score !== undefined) {
      if (delta === 0) {
        toast.success(
          `Đã liên kết [${subject.code}] · ${synced.componentName}: ${synced.score.toFixed(2)}`
        );
      } else {
        toast.success(
          `Phát biểu [${subject.code}]: ${synced.participationCount} lần · ${synced.componentName}: ${synced.score.toFixed(2)}`
        );
      }
    }
  };

  // Tìm bảng điểm tương ứng của môn đang mở trong modal chi tiết chuyên cần
  const viewingCourseGrade = useMemo(() => {
    if (!viewingAttendanceSubject) return null;
    return (
      grades.find(
        (g) =>
          g.subjectId === viewingAttendanceSubject.id ||
          g.subjectCode === viewingAttendanceSubject.code
      ) || null
    );
  }, [grades, viewingAttendanceSubject]);

  // Xử lý thông báo khi điều chỉnh lịch học trực tiếp trên Dashboard
  const handleNotifyScheduleChange = (message: string) => {
    toast.success(message);
  };

  return (
    <div className="flex flex-col gap-3.5 lg:h-[calc(100vh-2.5rem)] lg:min-h-[540px] lg:overflow-hidden">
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
          totalAbsences={overallStats.totalAbsent + overallStats.totalExcused}
          tasksDoneWeek={kpiMetrics.tasksDoneWeek}
          tasksTotalWeek={kpiMetrics.tasksTotalWeek}
          overdueTasksCount={kpiMetrics.overdueTasksCount}
          focusMinutesWeek={kpiMetrics.focusMinutesWeek}
          focusMinutesToday={kpiMetrics.focusMinutesToday}
        />
      </div>

      {/* Tầng 2: Bố cục 3 cột khít 1 màn hình — Lịch học (6/12) · Nhiệm vụ (3/12) · Heatmap + Chuyên cần (3/12) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-6 min-h-0 flex flex-col">
          <ScheduleCalendar
            subjects={subjects}
            selectedDateStr={selectedDateStr}
            onSelectDate={setSelectedDateStr}
            tasks={planTasks}
            onAddTask={addPlanTask}
            onUpdateTask={updatePlanTask}
            onRefreshTasks={refreshPlanTasks}
            attendanceRecords={attendanceRecords}
            onMarkAbsence={handleMarkAbsence}
            onClearAbsence={handleClearAbsence}
            onUpdateSubject={updateSubject}
            onNotifyScheduleChange={handleNotifyScheduleChange}
            isGoogleConnected={isGoogleConnected}
            isGoogleSyncing={isGoogleSyncing}
            onUnifiedGoogleSync={handleUnifiedGoogleSync}
          />
        </div>

        <div className="lg:col-span-3 min-h-0 flex flex-col">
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
            onToggleExternalSubtask={async (activityId, taskId, subtaskId) => {
              await toggleActivitySubtask(activityId, taskId, subtaskId);
            }}
          />
        </div>

        <div className="lg:col-span-3 min-h-0 flex flex-col gap-3">
          <div className="lg:h-[31%] shrink-0 min-h-0">
            <DashboardFocusChart sessions={studySessions} usageByDate={usageByDate} />
          </div>
          <div className="lg:h-[33%] shrink-0 min-h-0">
            <DashboardActivityHeatmap
              subjects={subjects}
              planTasks={planTasks}
              groups={groups}
              externalActivities={externalActivities}
              studySessions={studySessions}
              usageByDate={usageByDate}
              attendanceRecords={attendanceRecords}
              todayKey={todayKey}
              selectedDateStr={selectedDateStr}
              onSelectDate={setSelectedDateStr}
            />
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

      {/* Modal chi tiết chuyên cần khi bấm trực tiếp vào dòng môn học */}
      <AttendanceDetailModal
        isOpen={Boolean(viewingAttendanceSubject)}
        onClose={() => setViewingAttendanceSubject(null)}
        subject={viewingAttendanceSubject}
        attendanceRecords={attendanceRecords}
        courseGrade={viewingCourseGrade}
        onSave={editOrAddAttendanceRecord}
        onDeleteRecord={deleteAttendanceRecord}
        onMarkAbsence={handleMarkAbsence}
        onClearAbsence={async (subjectId, dateStr) => {
          const targetSub = subjects.find((s) => s.id === subjectId);
          if (targetSub) {
            await handleClearAbsence(targetSub, dateStr);
          } else {
            await clearSessionAbsence(subjectId, dateStr);
          }
        }}
        onAdjustParticipation={handleAdjustParticipation}
      />
    </div>
  );
}
