"use client";

import React, { useState, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  BookOpen,
  Folder,
  ExternalLink,
  MapPin,
  Clock,
  CalendarDays,
  CalendarRange,
  Plus,
  CalendarSync,
  CheckCircle2,
  CalendarCheck,
  Check,
  AlertCircle,
  ListChecks,
  CalendarPlus,
  CalendarX2,
  ArrowLeftRight,
  Pencil,
  Trash2,
  RotateCcw,
} from "lucide-react";
import {
  Subject,
  SubjectFormData,
  StudyTask,
  StudyTaskFormData,
  AttendanceRecord,
  ScheduleException,
  ScheduleExceptionType,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { TaskAssignModal } from "./TaskAssignModal";
import {
  BulkMakeupAttendanceModal,
  MissedSessionItem,
} from "./BulkMakeupAttendanceModal";
import { ScheduleExceptionModal } from "./ScheduleExceptionModal";
import { GoogleCalendarModal } from "@/components/calendar/GoogleCalendarModal";
import { useStudyPlans } from "@/hooks/useStudyPlans";
import { useAttendance, BulkMakeupItem } from "@/hooks/useAttendance";
import { cn } from "@/lib/utils";
import {
  calculateAttendedCount,
  hasValidAttendanceCheckin,
  isSessionOpenForCheckin,
} from "@/lib/checkinUtils";
import { generateSubjectSessions, formatDateShortVi } from "@/lib/scheduleUtils";

export interface ClassSession {
  subject: Subject;
  dateStr: string;
  weekNumber: number;
  startTime?: string;
  endTime?: string;
  room?: string;
  campus?: string;
  mapUrl?: string;
  isException?: boolean;
  exceptionId?: string;
  exceptionType?: ScheduleExceptionType;
  exceptionNote?: string;
  originalDate?: string;
}

// Chuyển đối tượng Date thành định dạng YYYY-MM-DD
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Định dạng ngày tiếng Việt: Thứ Hai, 05/10/2026
export function formatDateVi(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return dateStr;
  const dayNames = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  const dayName = dayNames[d.getDay()];
  const dd = String(parts[2]).padStart(2, "0");
  const mm = String(parts[1]).padStart(2, "0");
  const yyyy = parts[0];
  return `${dayName}, ${dd}/${mm}/${yyyy}`;
}

// Tính toán toàn bộ các buổi học của tất cả môn học (bao gồm nhiều ca/tuần và các ca điều chỉnh ngoại lệ)
export function calculateAllSessions(subjects: Subject[]): Map<string, ClassSession[]> {
  const map = new Map<string, ClassSession[]>();

  subjects.forEach((subject) => {
    const resolved = generateSubjectSessions(subject);
    resolved.forEach((item) => {
      const session: ClassSession = {
        subject: item.subject,
        dateStr: item.dateStr,
        weekNumber: item.weekNumber,
        startTime: item.startTime,
        endTime: item.endTime,
        room: item.room,
        campus: item.campus,
        mapUrl: item.mapUrl,
        isException: item.isException,
        exceptionId: item.exceptionId,
        exceptionType: item.exceptionType,
        exceptionNote: item.exceptionNote,
        originalDate: item.originalDate,
      };
      const existing = map.get(item.dateStr) || [];
      map.set(item.dateStr, [...existing, session]);
    });
  });

  // Sắp xếp các ca trong cùng 1 ngày theo giờ bắt đầu
  map.forEach((list, key) => {
    list.sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));
    map.set(key, list);
  });

  return map;
}

interface ScheduleCalendarProps {
  subjects: Subject[];
  selectedDateStr: string;
  onSelectDate: (dateStr: string) => void;
  tasks?: StudyTask[];
  onAddTask?: (
    formData: StudyTaskFormData
  ) => Promise<{ success: boolean; id: string; error?: string }>;
  onUpdateTask?: (
    id: string,
    updates: Partial<StudyTaskFormData>
  ) => Promise<{ success: boolean; error?: string }>;
  onRefreshTasks?: () => void;
  attendanceRecords?: AttendanceRecord[];
  onCheckinDate?: (
    dateStr: string,
    subjectsToMark: Subject[]
  ) => Promise<{ success: boolean; message?: string }>;
  onCancelCheckinDate?: (
    dateStr: string,
    subjectsToCancel: Subject[]
  ) => Promise<{ success: boolean; message?: string }>;
  onBulkMakeupCheckin?: (
    items: BulkMakeupItem[]
  ) => Promise<{ success: boolean; count?: number; message?: string }>;
  onUpdateSubject?: (
    id: string,
    updates: Partial<SubjectFormData>
  ) => Promise<{ success: boolean; error?: string }>;
  onNotifyScheduleChange?: (message: string) => void;
}

export function ScheduleCalendar({
  subjects,
  selectedDateStr,
  onSelectDate,
  tasks: propTasks,
  onAddTask: propOnAddTask,
  onUpdateTask: propOnUpdateTask,
  onRefreshTasks: propOnRefreshTasks,
  attendanceRecords: propAttendanceRecords,
  onCheckinDate: propOnCheckinDate,
  onCancelCheckinDate: propOnCancelCheckinDate,
  onBulkMakeupCheckin: propOnBulkMakeupCheckin,
  onUpdateSubject,
  onNotifyScheduleChange,
}: ScheduleCalendarProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const today = now;
  const todayKey = useMemo(() => toDateKey(now), [now]);

  // Hook study plans dự phòng nếu props không truyền
  const fallbackPlans = useStudyPlans();
  const tasks = propTasks ?? fallbackPlans.tasks;
  const onAddTask = propOnAddTask ?? fallbackPlans.addTask;
  const onUpdateTask = propOnUpdateTask ?? fallbackPlans.updateTask;

  // Hook attendance dự phòng nếu props không truyền
  const fallbackAttendance = useAttendance(subjects);
  const attendanceRecords = propAttendanceRecords ?? fallbackAttendance.records;
  const onCheckinDate = propOnCheckinDate;
  const onCancelCheckinDate = propOnCancelCheckinDate;

  // Trạng thái modal thêm nhiệm vụ / gán hạn chót (+)
  const [isTaskAssignOpen, setIsTaskAssignOpen] = useState(false);
  // Trạng thái modal điểm danh bù hàng loạt
  const [isBulkMakeupOpen, setIsBulkMakeupOpen] = useState(false);
  // Trạng thái modal đồng bộ Google Calendar
  const [isGCalModalOpen, setIsGCalModalOpen] = useState(false);
  // Trạng thái modal điều chỉnh lịch học (Thêm buổi / Đổi lịch / Sửa ngoại lệ)
  const [exceptionModal, setExceptionModal] = useState<{
    open: boolean;
    mode: "extra" | "reschedule";
    lockedSubject?: Subject | null;
    originalDate?: string;
    editingException?: ScheduleException | null;
    initialDate?: string;
    initialStartTime?: string;
    initialEndTime?: string;
    initialRoom?: string;
    initialCampus?: string;
    initialMapUrl?: string;
  }>({ open: false, mode: "extra" });

  // Tự động mở modal khi Google OAuth chuyển hướng về với ?gcal=connected
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("gcal") === "connected") {
        setIsGCalModalOpen(true);
        // Dọn dẹp param trên URL cho gọn
        const newUrl = window.location.pathname;
        window.history.replaceState({}, "", newUrl);
      }
    }
  }, []);

  // Chế độ xem: Tháng (M) hoặc Tuần (W)
  const [viewMode, setViewMode] = useState<"month" | "week">("month");

  // Ngày neo của lịch (viewDate)
  const [viewDate, setViewDate] = useState<Date>(() => {
    if (subjects.length > 0) {
      const firstWithDate = subjects.find((s) => s.startDate);
      if (firstWithDate && firstWithDate.startDate) {
        const [sy, sm] = firstWithDate.startDate.split("-").map(Number);
        if (Math.abs(today.getFullYear() - sy) >= 1) {
          return new Date(sy, sm - 1, 1);
        }
      }
    }
    return new Date();
  });

  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(viewDate.getFullYear());

  // Tính toàn bộ các buổi học
  const sessionsByDate = useMemo(() => {
    return calculateAllSessions(subjects);
  }, [subjects]);

  // Kiểm tra 1 ca học cụ thể đã được điểm danh hay chưa
  const isSessionCheckedIn = React.useCallback(
    (ses: ClassSession) => {
      // Ngày học trong tương lai tuyệt đối không thể tính là đã điểm danh
      if (ses.dateStr > todayKey) return false;

      return attendanceRecords.some(
        (r) =>
          r.subjectId === ses.subject.id &&
          r.date === ses.dateStr &&
          (r.status === "present" || r.status === "late") &&
          hasValidAttendanceCheckin(r)
      );
    },
    [attendanceRecords, todayKey]
  );

  // Lấy số ngày đã điểm danh của môn học (chỉ tính các buổi đã hoặc đang diễn ra, đếm theo ngày duy nhất)
  const getSubjectAttendedCount = React.useCallback(
    (subjectId: string) => {
      const subRecords = attendanceRecords.filter((r) => r.subjectId === subjectId);
      return calculateAttendedCount(subRecords, todayKey);
    },
    [attendanceRecords, todayKey]
  );

  // Danh sách các ca học của ngày đang chọn
  const selectedSessions = useMemo(() => {
    return sessionsByDate.get(selectedDateStr) || [];
  }, [sessionsByDate, selectedDateStr]);

  // Danh sách các buổi cố định đã bị Báo nghỉ hoặc Đã dời sang ngày khác tại ngày đang chọn
  const selectedRemovedExceptions = useMemo(() => {
    const list: Array<{ subject: Subject; exception: ScheduleException }> = [];
    subjects.forEach((subject) => {
      const exs = Array.isArray(subject.scheduleExceptions)
        ? subject.scheduleExceptions
        : [];
      exs.forEach((ex) => {
        const orig = ex.originalDate || ex.date;
        if (ex.type === "cancel" && orig === selectedDateStr) {
          list.push({ subject, exception: ex });
        } else if (
          ex.type === "reschedule" &&
          orig === selectedDateStr &&
          ex.date !== selectedDateStr
        ) {
          list.push({ subject, exception: ex });
        }
      });
    });
    return list;
  }, [subjects, selectedDateStr]);

  // Kiểm tra 1 môn học đã có bản ghi điểm danh hợp lệ vào ngày bất kỳ chưa
  const hasSubjectCheckedInOnDate = React.useCallback(
    (subjectId: string, dateStr: string) => {
      if (dateStr > todayKey) return false;
      return attendanceRecords.some(
        (r) =>
          r.subjectId === subjectId &&
          r.date === dateStr &&
          (r.status === "present" || r.status === "late") &&
          hasValidAttendanceCheckin(r)
      );
    },
    [attendanceRecords, todayKey]
  );

  // Tự động hủy điểm danh cho 1 môn tại 1 ngày (khi báo nghỉ / đổi lịch / xóa buổi đã điểm danh)
  const autoCancelAttendanceIfChecked = React.useCallback(
    async (subject: Subject, dateStr: string): Promise<boolean> => {
      if (!hasSubjectCheckedInOnDate(subject.id, dateStr)) return false;
      if (onCancelCheckinDate) {
        await onCancelCheckinDate(dateStr, [subject]);
      } else {
        await fallbackAttendance.cancelCheckinForDate(dateStr, [subject.id]);
      }
      return true;
    },
    [hasSubjectCheckedInOnDate, onCancelCheckinDate, fallbackAttendance]
  );

  // Mở modal Thêm buổi học vào ngày đang chọn
  const handleOpenAddExtraSession = () => {
    setExceptionModal({
      open: true,
      mode: "extra",
      lockedSubject: null,
      editingException: null,
      initialDate: selectedDateStr || todayKey,
    });
  };

  // Mở modal Đổi lịch cho 1 ca cố định
  const handleOpenRescheduleSession = (ses: ClassSession) => {
    setExceptionModal({
      open: true,
      mode: "reschedule",
      lockedSubject: ses.subject,
      originalDate: ses.dateStr,
      editingException: null,
      initialDate: ses.dateStr,
      initialStartTime: ses.startTime,
      initialEndTime: ses.endTime,
      initialRoom: ses.room,
      initialCampus: ses.campus,
      initialMapUrl: ses.mapUrl,
    });
  };

  // Mở modal Sửa cho 1 ca ngoại lệ (Học bù / Đổi lịch)
  const handleOpenEditExceptionSession = (ses: ClassSession) => {
    const exList = Array.isArray(ses.subject.scheduleExceptions)
      ? ses.subject.scheduleExceptions
      : [];
    const found =
      exList.find((e) => ses.exceptionId && e.id === ses.exceptionId) ||
      exList.find(
        (e) => e.type === ses.exceptionType && e.date === ses.dateStr
      );
    if (!found) return;
    setExceptionModal({
      open: true,
      mode: found.type === "reschedule" ? "reschedule" : "extra",
      lockedSubject: ses.subject,
      originalDate: found.originalDate,
      editingException: found,
      initialDate: found.date,
    });
  };

  // Lưu ngoại lệ từ modal (Thêm mới / Đổi lịch / Sửa)
  const handleSaveScheduleException = async ({
    subjectId,
    exception,
    isEdit,
  }: {
    subjectId: string;
    exception: ScheduleException;
    isEdit: boolean;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!onUpdateSubject) {
      return { success: false, error: "Không hỗ trợ cập nhật lịch học." };
    }
    const targetSub = subjects.find((s) => s.id === subjectId);
    if (!targetSub) {
      return { success: false, error: "Không tìm thấy môn học." };
    }

    const prevList = Array.isArray(targetSub.scheduleExceptions)
      ? targetSub.scheduleExceptions
      : [];
    const nextList = isEdit
      ? prevList.map((e) => (e.id === exception.id ? exception : e))
      : [...prevList, exception];

    const res = await onUpdateSubject(subjectId, {
      scheduleExceptions: nextList,
    });
    if (!res.success) return res;

    let cancelledOldCheckin = false;
    if (
      exception.type === "reschedule" &&
      exception.originalDate &&
      exception.date !== exception.originalDate
    ) {
      cancelledOldCheckin = await autoCancelAttendanceIfChecked(
        targetSub,
        exception.originalDate
      );
    }

    const dateVi = formatDateShortVi(exception.date);
    if (isEdit) {
      onNotifyScheduleChange?.(
        `Đã cập nhật buổi điều chỉnh [${targetSub.code}] ngày ${dateVi}`
      );
    } else if (exception.type === "reschedule") {
      onNotifyScheduleChange?.(
        `Đã đổi lịch [${targetSub.code}] sang ngày ${dateVi}${
          cancelledOldCheckin ? " (đã tự hủy điểm danh ngày gốc)" : ""
        }`
      );
    } else {
      onNotifyScheduleChange?.(
        `Đã thêm buổi học [${targetSub.code}] ngày ${dateVi}`
      );
    }

    return { success: true };
  };

  // Báo nghỉ 1 chạm cho ca cố định
  const handleCancelFixedSession = async (ses: ClassSession) => {
    if (!onUpdateSubject) return;
    const prevList = Array.isArray(ses.subject.scheduleExceptions)
      ? ses.subject.scheduleExceptions
      : [];
    const newEx: ScheduleException = {
      id: `ex-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: "cancel",
      originalDate: ses.dateStr,
      date: ses.dateStr,
    };
    const res = await onUpdateSubject(ses.subject.id, {
      scheduleExceptions: [...prevList, newEx],
    });
    if (res.success) {
      const cancelledCheckin = await autoCancelAttendanceIfChecked(
        ses.subject,
        ses.dateStr
      );
      onNotifyScheduleChange?.(
        `Đã báo nghỉ [${ses.subject.code}] ngày ${formatDateShortVi(ses.dateStr)}${
          cancelledCheckin ? " (đã tự hủy điểm danh)" : ""
        }`
      );
    }
  };

  // Xóa 1 chạm cho ca học bù / ca đổi lịch
  const handleDeleteExceptionSession = async (ses: ClassSession) => {
    if (!onUpdateSubject) return;
    const prevList = Array.isArray(ses.subject.scheduleExceptions)
      ? ses.subject.scheduleExceptions
      : [];
    const nextList = ses.exceptionId
      ? prevList.filter((e) => e.id !== ses.exceptionId)
      : prevList.filter(
          (e) => !(e.type === ses.exceptionType && e.date === ses.dateStr)
        );
    const res = await onUpdateSubject(ses.subject.id, {
      scheduleExceptions: nextList,
    });
    if (res.success) {
      const cancelledCheckin = await autoCancelAttendanceIfChecked(
        ses.subject,
        ses.dateStr
      );
      onNotifyScheduleChange?.(
        ses.exceptionType === "extra"
          ? `Đã xóa buổi học bù [${ses.subject.code}] ngày ${formatDateShortVi(ses.dateStr)}${
              cancelledCheckin ? " (đã tự hủy điểm danh)" : ""
            }`
          : `Đã hủy đổi lịch [${ses.subject.code}], khôi phục về lịch cố định${
              cancelledCheckin ? " (đã tự hủy điểm danh)" : ""
            }`
      );
    }
  };

  // Khôi phục 1 chạm cho buổi đã Báo nghỉ hoặc Đã dời lịch tại ngày gốc
  const handleRestoreRemovedException = async (
    subject: Subject,
    exception: ScheduleException
  ) => {
    if (!onUpdateSubject) return;
    const prevList = Array.isArray(subject.scheduleExceptions)
      ? subject.scheduleExceptions
      : [];
    const nextList = prevList.filter((e) => e.id !== exception.id);
    const res = await onUpdateSubject(subject.id, {
      scheduleExceptions: nextList,
    });
    if (res.success) {
      let cancelledCheckin = false;
      if (exception.type === "reschedule" && exception.date) {
        cancelledCheckin = await autoCancelAttendanceIfChecked(
          subject,
          exception.date
        );
      }
      onNotifyScheduleChange?.(
        `Đã khôi phục lịch cố định [${subject.code}] ngày ${formatDateShortVi(
          exception.originalDate || exception.date
        )}${cancelledCheckin ? " (đã tự hủy điểm danh ngày dời)" : ""}`
      );
    }
  };

  const isSelectedPast = selectedDateStr < todayKey;
  const isSelectedToday = selectedDateStr === todayKey;
  const isSelectedFuture = selectedDateStr > todayKey;

  const isAllCheckedIn = useMemo(() => {
    if (selectedSessions.length === 0) return false;
    return selectedSessions.every((ses) => isSessionCheckedIn(ses));
  }, [selectedSessions, isSessionCheckedIn]);

  const hasUncheckedSelected = useMemo(() => {
    if (selectedSessions.length === 0) return false;
    return selectedSessions.some((ses) => !isSessionCheckedIn(ses));
  }, [selectedSessions, isSessionCheckedIn]);

  // Các ca chưa điểm danh và ĐÃ ĐẾN GIỜ mở điểm danh
  const openUncheckedSelected = useMemo(() => {
    return selectedSessions.filter(
      (ses) =>
        !isSessionCheckedIn(ses) &&
        isSessionOpenForCheckin(ses.dateStr, ses.startTime || ses.subject.startTime, now).isOpen
    );
  }, [selectedSessions, isSessionCheckedIn, now]);

  // Giờ mở điểm danh sớm nhất trong các ca hôm nay chưa tới giờ
  const nextUnlockTimeSelected = useMemo(() => {
    if (!isSelectedToday) return undefined;
    const lockedTimes = selectedSessions
      .filter((ses) => !isSessionCheckedIn(ses))
      .map((ses) => isSessionOpenForCheckin(ses.dateStr, ses.startTime || ses.subject.startTime, now))
      .filter((st) => !st.isOpen && st.openTime)
      .map((st) => st.openTime as string)
      .sort();
    return lockedTimes[0];
  }, [selectedSessions, isSelectedToday, isSessionCheckedIn, now]);

  // Xử lý điểm danh / điểm danh bù cho ngày đang chọn (chỉ điểm danh các ca đã mở giờ)
  const handleCheckinSelectedDate = async () => {
    if (openUncheckedSelected.length === 0 || isSelectedFuture) return;
    const subjectsToMark = openUncheckedSelected.map((s) => s.subject);
    if (onCheckinDate) {
      await onCheckinDate(selectedDateStr, subjectsToMark);
    } else {
      await fallbackAttendance.checkinMultipleSubjectsForDate(selectedDateStr, subjectsToMark);
    }
  };

  // Xử lý hủy điểm danh cho ngày đang chọn (khi bấm nhầm)
  const handleCancelCheckinSelectedDate = async () => {
    if (selectedSessions.length === 0) return;
    const subjectsToCancel = selectedSessions.map((s) => s.subject);
    if (onCancelCheckinDate) {
      await onCancelCheckinDate(selectedDateStr, subjectsToCancel);
    } else {
      await fallbackAttendance.cancelCheckinForDate(
        selectedDateStr,
        subjectsToCancel.map((s) => s.id)
      );
    }
  };

  // Xử lý điểm danh cho 1 ca cụ thể (chặn nếu chưa đến giờ học)
  const handleCheckinSingleSubject = async (ses: ClassSession) => {
    const check = isSessionOpenForCheckin(
      ses.dateStr,
      ses.startTime || ses.subject.startTime,
      now
    );
    if (!check.isOpen) return;
    if (onCheckinDate) {
      await onCheckinDate(selectedDateStr, [ses.subject]);
    } else {
      await fallbackAttendance.checkinMultipleSubjectsForDate(selectedDateStr, [ses.subject]);
    }
  };

  // Danh sách các buổi học quá khứ (< hôm nay) chưa được điểm danh để điểm danh bù hàng loạt
  const missedPastSessions = useMemo<MissedSessionItem[]>(() => {
    const map = new Map<string, MissedSessionItem>();
    sessionsByDate.forEach((sessions, dateStr) => {
      if (dateStr >= todayKey) return;
      sessions.forEach((ses) => {
        if (isSessionCheckedIn(ses)) return;
        const key = `${ses.subject.id}__${dateStr}`;
        if (!map.has(key)) {
          map.set(key, {
            key,
            dateStr,
            subject: ses.subject,
            startTime: ses.startTime,
            endTime: ses.endTime,
            room: ses.room,
            weekNumber: ses.weekNumber,
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      const cmpDate = b.dateStr.localeCompare(a.dateStr);
      if (cmpDate !== 0) return cmpDate;
      return (a.startTime || "").localeCompare(b.startTime || "");
    });
  }, [sessionsByDate, todayKey, isSessionCheckedIn]);

  // Xử lý điểm danh bù hàng loạt
  const handleBulkMakeupCheckin = async (items: BulkMakeupItem[]) => {
    if (propOnBulkMakeupCheckin) {
      return await propOnBulkMakeupCheckin(items);
    }
    return await fallbackAttendance.bulkMakeupCheckin(items);
  };

  // Map các nhiệm vụ theo ngày (dateKey) dựa trên deadline hoặc date
  const tasksByDate = useMemo(() => {
    const map = new Map<string, StudyTask[]>();
    tasks.forEach((task) => {
      let dateKey: string | null = null;
      if (task.deadline) {
        if (
          task.deadline.length >= 10 &&
          task.deadline[4] === "-" &&
          task.deadline[7] === "-"
        ) {
          dateKey = task.deadline.substring(0, 10);
        } else {
          const d = new Date(task.deadline);
          if (!isNaN(d.getTime())) {
            dateKey = toDateKey(d);
          }
        }
      }
      if (!dateKey && task.date) {
        dateKey = task.date;
      }
      if (dateKey) {
        const list = map.get(dateKey) || [];
        map.set(dateKey, [...list, task]);
      }
    });
    return map;
  }, [tasks]);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  // Điều hướng
  const handleGoToday = () => {
    const now = new Date();
    setViewDate(now);
    setPickerYear(now.getFullYear());
    onSelectDate(toDateKey(now));
    setMonthPickerOpen(false);
  };

  const handleSelectMonth = (mIndex: number) => {
    setViewDate(new Date(pickerYear, mIndex, 1));
    setMonthPickerOpen(false);
  };

  // Xử lý gán hoặc huỷ hạn chót từ modal
  const handleAssignDeadline = async (
    taskId: string,
    deadline: string,
    newDate?: string
  ) => {
    const res = await onUpdateTask(taskId, {
      deadline: deadline ? deadline : ("" as any),
      ...(newDate ? { date: newDate } : {}),
    });
    if (propOnRefreshTasks) {
      propOnRefreshTasks();
    }
    return res;
  };

  // Xử lý tạo nhiệm vụ mới từ modal
  const handleCreateTask = async (formData: StudyTaskFormData) => {
    const res = await onAddTask(formData);
    if (propOnRefreshTasks) {
      propOnRefreshTasks();
    }
    return res;
  };

  // --- TÍNH TOÁN DỮ LIỆU XEM THEO THÁNG ---
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const leadingDays = (firstDayOfWeek + 6) % 7;
  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

  const monthCells = useMemo(() => {
    const cells: Array<{
      day: number;
      dateKey: string;
      isCurrentMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
      sessions: ClassSession[];
      tasks: StudyTask[];
    }> = [];

    // Tháng trước
    for (let i = leadingDays - 1; i >= 0; i--) {
      const day = prevMonthDays - i;
      const prevDate = new Date(viewYear, viewMonth - 1, day);
      const dateKey = toDateKey(prevDate);
      cells.push({
        day,
        dateKey,
        isCurrentMonth: false,
        isToday: dateKey === todayKey,
        isSelected: dateKey === selectedDateStr,
        sessions: sessionsByDate.get(dateKey) || [],
        tasks: tasksByDate.get(dateKey) || [],
      });
    }

    // Tháng này
    for (let day = 1; day <= daysInMonth; day++) {
      const curDate = new Date(viewYear, viewMonth, day);
      const dateKey = toDateKey(curDate);
      cells.push({
        day,
        dateKey,
        isCurrentMonth: true,
        isToday: dateKey === todayKey,
        isSelected: dateKey === selectedDateStr,
        sessions: sessionsByDate.get(dateKey) || [],
        tasks: tasksByDate.get(dateKey) || [],
      });
    }

    // Tháng sau
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let day = 1; day <= remaining; day++) {
      const nextDate = new Date(viewYear, viewMonth + 1, day);
      const dateKey = toDateKey(nextDate);
      cells.push({
        day,
        dateKey,
        isCurrentMonth: false,
        isToday: dateKey === todayKey,
        isSelected: dateKey === selectedDateStr,
        sessions: sessionsByDate.get(dateKey) || [],
        tasks: tasksByDate.get(dateKey) || [],
      });
    }

    return cells;
  }, [
    viewYear,
    viewMonth,
    daysInMonth,
    leadingDays,
    prevMonthDays,
    todayKey,
    selectedDateStr,
    sessionsByDate,
    tasksByDate,
  ]);

  // --- TÍNH TOÁN DỮ LIỆU XEM THEO TUẦN ---
  const weekDays = useMemo(() => {
    const currentDay = viewDate.getDay();
    const diffToMon = (currentDay + 6) % 7;
    const monday = new Date(viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate() - diffToMon);

    const weekdayNames = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
    const fullWeekdayNames = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"];

    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const key = toDateKey(d);
      return {
        date: d,
        dateKey: key,
        dayNumber: d.getDate(),
        monthNumber: d.getMonth() + 1,
        weekdayShort: weekdayNames[i],
        weekdayFull: fullWeekdayNames[i],
        isToday: key === todayKey,
        isSelected: key === selectedDateStr,
        sessions: sessionsByDate.get(key) || [],
        tasks: tasksByDate.get(key) || [],
      };
    });
  }, [viewDate, todayKey, selectedDateStr, sessionsByDate, tasksByDate]);

  const weekdayHeaders = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const monthNames = [
    "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
    "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12",
  ];

  return (
    <>
      <Card className="rounded-lg border border-border/80 bg-card overflow-hidden">
        <CardContent className="p-4 sm:p-5 space-y-4">
          {/* Header Widget Lịch học: Ngang hàng trên cả PC & Mobile, căn phải cụm nút tính năng */}
          <div className="flex flex-row items-center justify-between gap-3 pb-3 border-b border-border/60">
            {/* Bên trái: Header phẳng + tháng hiện tại */}
            <div className="flex items-baseline gap-2 min-w-0">
              <h3 className="font-semibold text-sm sm:text-base text-foreground tracking-tight truncate">
                Lịch học
              </h3>
              <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
                {String(viewMonth + 1).padStart(2, "0")}/{viewYear}
              </span>
            </div>

            {/* Bên phải: Nút Điểm danh (nếu ngày chọn có lịch học, bên trái nút Xem lịch), 1. Chọn tháng (icon Lịch), 2. Đồng bộ GCal, 3. Thêm nhiệm vụ (+) */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Nút Điểm danh / Điểm danh bù: Chỉ hiện khi ngày đang chọn có lịch học, nằm BÊN TRÁI nút Xem lịch */}
              {selectedSessions.length > 0 && (
                <>
                  {isSelectedPast && hasUncheckedSelected ? (
                    // Ngày học cũ chưa điểm danh -> Hiện nút Điểm danh bù
                    <Button
                      type="button"
                      onClick={handleCheckinSelectedDate}
                      className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-auto sm:px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-700 dark:text-amber-300 font-bold transition-colors active:scale-95 cursor-pointer flex items-center justify-center shrink-0 shadow-xs"
                      title={`Điểm danh bù ngày ${formatDateVi(selectedDateStr)}`}
                      aria-label="Điểm danh bù"
                    >
                      <CalendarCheck className="h-4 w-4 sm:mr-1.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="hidden sm:inline text-xs">Điểm danh bù</span>
                    </Button>
                  ) : isSelectedFuture || (hasUncheckedSelected && openUncheckedSelected.length === 0) ? (
                    // Ngày học chưa đến hoặc hôm nay chưa đến giờ bắt đầu ca học -> Nút Điểm danh khóa xám
                    <Button
                      type="button"
                      disabled
                      className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-auto sm:px-2.5 rounded-lg bg-muted text-muted-foreground/50 border border-border/60 font-bold cursor-not-allowed flex items-center justify-center shrink-0 opacity-60 pointer-events-none"
                      title={
                        isSelectedFuture
                          ? `Chưa đến ngày học (${formatDateVi(selectedDateStr)})`
                          : nextUnlockTimeSelected
                          ? `Chưa đến giờ học (mở điểm danh lúc ${nextUnlockTimeSelected})`
                          : "Chưa đến giờ học"
                      }
                      aria-label={
                        nextUnlockTimeSelected
                          ? `Mở điểm danh lúc ${nextUnlockTimeSelected}`
                          : "Chưa đến giờ học"
                      }
                    >
                      <Clock className="h-4 w-4 sm:mr-1.5 text-muted-foreground/50 shrink-0" />
                      <span className="hidden sm:inline text-xs">
                        {nextUnlockTimeSelected ? `Mở ${nextUnlockTimeSelected}` : "Điểm danh"}
                      </span>
                    </Button>
                  ) : hasUncheckedSelected ? (
                    // Ngày hôm nay hoặc có ca học chưa điểm danh -> Hiện nút Điểm danh
                    <Button
                      type="button"
                      onClick={handleCheckinSelectedDate}
                      className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-auto sm:px-2.5 rounded-lg bg-[#7D39EB] hover:bg-[#6826d4] text-white font-bold transition-colors active:scale-95 cursor-pointer flex items-center justify-center shrink-0 shadow-xs"
                      title={`Điểm danh ngày ${formatDateVi(selectedDateStr)}`}
                      aria-label="Điểm danh"
                    >
                      <CheckCircle2 className="h-4 w-4 sm:mr-1.5 text-[#C6FF33] shrink-0" />
                      <span className="hidden sm:inline text-xs">Điểm danh</span>
                    </Button>
                  ) : (
                    // Đã điểm danh đầy đủ -> Trạng thái Đã điểm danh
                    <Button
                      type="button"
                      onClick={handleCancelCheckinSelectedDate}
                      variant="outline"
                      className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-auto sm:px-2.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold transition-colors active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
                      title={`Đã điểm danh ngày ${formatDateVi(selectedDateStr)} (Nhấp để hủy nếu nhầm)`}
                      aria-label="Đã điểm danh"
                    >
                      <Check className="h-4 w-4 sm:mr-1.5 text-emerald-500 shrink-0" />
                      <span className="hidden sm:inline text-xs">Đã điểm danh</span>
                    </Button>
                  )}
                </>
              )}

              {/* 0. Điểm danh bù hàng loạt */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setIsBulkMakeupOpen(true)}
                className={cn(
                  "relative min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-8 rounded-lg transition-colors active:scale-95 cursor-pointer flex items-center justify-center shrink-0",
                  missedPastSessions.length > 0
                    ? "bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-600 dark:text-amber-400"
                    : "border-border/80 hover:border-[#7D39EB] hover:text-[#7D39EB] text-muted-foreground bg-background"
                )}
                title={
                  missedPastSessions.length > 0
                    ? `Điểm danh bù hàng loạt (${missedPastSessions.length} buổi chưa điểm danh)`
                    : "Điểm danh bù hàng loạt"
                }
                aria-label="Điểm danh bù hàng loạt"
              >
                <ListChecks className="h-4 w-4" />
                {missedPastSessions.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-xs bg-rose-500 text-white text-[9px] font-mono font-bold leading-none flex items-center justify-center pointer-events-none">
                    {missedPastSessions.length > 99 ? "99" : missedPastSessions.length}
                  </span>
                )}
              </Button>

              {/* 1. Chọn tháng & Chế độ xem (Nút dạng icon Lịch) */}
              <Popover
                open={monthPickerOpen}
                onOpenChange={(open) => {
                  setMonthPickerOpen(open);
                  if (open) {
                    setPickerYear(viewDate.getFullYear());
                  }
                }}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-8 rounded-lg border-border/80 hover:border-[#7D39EB] hover:text-[#7D39EB] transition-colors bg-background shrink-0 flex items-center justify-center cursor-pointer active:scale-95"
                    title={`Chọn tháng & Chế độ xem (${monthNames[viewMonth]} ${viewYear})`}
                    aria-label="Chọn tháng và chế độ xem"
                  >
                    <CalendarIcon className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="w-72 p-3 rounded-lg border-border/80 shadow-2xl bg-card text-foreground z-50 animate-in fade-in-50 zoom-in-95 duration-150"
                >
                  {/* Tính năng Xem lịch theo tháng / Xem lịch theo tuần */}
                  <div className="flex items-center rounded-md bg-muted/60 p-0.5 border border-border/70 mb-2.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("month")}
                      className={cn(
                        "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer",
                        viewMode === "month"
                          ? "bg-[#7D39EB] text-white shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                      title="Xem lịch theo tháng"
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                      <span>Xem theo tháng</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("week")}
                      className={cn(
                        "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer",
                        viewMode === "week"
                          ? "bg-[#7D39EB] text-white shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                      title="Xem lịch theo tuần"
                    >
                      <CalendarRange className="h-3.5 w-3.5" />
                      <span>Xem theo tuần</span>
                    </button>
                  </div>

                  {/* Header: Điều hướng Năm & Nút Hôm nay ngang hàng */}
                  <div className="flex items-center justify-between pb-2 border-b border-border/60 mb-2">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => setPickerYear((y) => y - 1)}
                        className="h-7 w-7 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer flex items-center justify-center shrink-0"
                        title="Năm trước"
                        aria-label="Năm trước"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="font-bold text-xs text-foreground tracking-wide font-mono px-1 select-none">
                        Năm {pickerYear}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPickerYear((y) => y + 1)}
                        className="h-7 w-7 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer flex items-center justify-center shrink-0"
                        title="Năm sau"
                        aria-label="Năm sau"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoToday}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#7D39EB]/15 text-[#7D39EB] hover:bg-[#7D39EB]/25 text-xs font-bold transition-colors cursor-pointer border border-[#7D39EB]/30 active:scale-95 shrink-0"
                      title="Về ngày hôm nay"
                      aria-label="Hôm nay"
                    >
                      <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[#7D39EB]" />
                      <span>Hôm nay</span>
                    </button>
                  </div>

                  {/* Danh sách 12 Tháng */}
                  <div className="grid grid-cols-3 gap-1.5 text-center text-xs font-semibold">
                    {monthNames.map((mName, mIdx) => {
                      const isSelected = viewMonth === mIdx && viewYear === pickerYear;
                      const isCurrent = today.getMonth() === mIdx && today.getFullYear() === pickerYear;

                      return (
                        <button
                          key={mIdx}
                          type="button"
                          onClick={() => handleSelectMonth(mIdx)}
                          className={cn(
                            "py-2 rounded-md transition-colors cursor-pointer font-bold",
                            isSelected
                              ? "bg-[#7D39EB] text-white shadow-xs"
                              : isCurrent
                              ? "border border-[#C6FF33] text-[#7D39EB] dark:text-[#C6FF33] hover:bg-muted"
                              : "hover:bg-muted text-foreground/90"
                          )}
                        >
                          {mName}
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>

              {/* 2. Đồng bộ Google Calendar */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setIsGCalModalOpen(true)}
                className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-8 rounded-lg border-border/80 hover:border-[#7D39EB] hover:text-[#7D39EB] text-muted-foreground transition-colors active:scale-95 cursor-pointer flex items-center justify-center shrink-0 bg-background"
                title="Đồng bộ Google Calendar"
                aria-label="Đồng bộ Google Calendar"
              >
                <CalendarSync className="h-4 w-4" />
              </Button>

              {/* 3. Thêm nhiệm vụ (+) */}
              <Button
                type="button"
                size="icon"
                onClick={() => setIsTaskAssignOpen(true)}
                className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-8 sm:w-8 rounded-lg bg-[#7D39EB] hover:bg-[#6826d4] text-white shadow-xs hover:shadow transition-colors active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
                title="Thêm nhiệm vụ & Gán hạn chót từ Kế hoạch"
                aria-label="Thêm nhiệm vụ"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* NỘI DUNG 1: CHẾ ĐỘ XEM THÁNG (MONTH VIEW) */}
          {viewMode === "month" && (
            <div className="space-y-3 animate-in fade-in-50 duration-200">
              {/* Header các thứ trong tuần */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {weekdayHeaders.map((d, idx) => (
                  <div
                    key={d}
                    className={cn(
                      "text-xs font-bold py-1.5 select-none",
                      idx >= 5 ? "text-amber-500/80 dark:text-amber-400/80" : "text-muted-foreground"
                    )}
                  >
                    {d}
                  </div>
                ))}
              </div>

              {/* Lưới các ngày trong tháng */}
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center">
                {monthCells.map((cell, idx) => {
                  const hasSessions = cell.sessions.length > 0;
                  const hasTasks = cell.tasks.length > 0;
                  const isCellPast = cell.dateKey < todayKey;
                  const cellUncheckedSessions = cell.sessions.filter((ses) => !isSessionCheckedIn(ses));
                  const isCellPastUnchecked = isCellPast && cellUncheckedSessions.length > 0;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onSelectDate(cell.dateKey)}
                      className={cn(
                        "relative h-13 sm:h-14 w-full rounded-lg flex flex-col items-center justify-between p-1.5 transition-colors duration-200 cursor-pointer text-xs font-semibold select-none group border",
                        cell.isSelected
                          ? "bg-[#7D39EB] text-white border-[#7D39EB] font-semibold z-10"
                          : cell.isToday
                          ? "border-[#C6FF33] text-foreground font-semibold bg-[#C6FF33]/10"
                          : isCellPastUnchecked
                          ? "bg-rose-500/10 border-rose-500/40 text-foreground hover:border-rose-500 hover:bg-rose-500/15"
                          : cell.isCurrentMonth
                          ? "bg-card border-border/60 text-foreground hover:border-[#7D39EB]/50 hover:bg-muted/50"
                          : "bg-muted/10 border-transparent text-muted-foreground/30 hover:bg-muted/30"
                      )}
                    >
                      {/* Hàng trên: Số ngày, Dấu hiệu chưa điểm danh & Huy hiệu hạn chót */}
                      <div className="w-full flex items-center justify-between px-0.5">
                        <span className="text-xs sm:text-sm leading-none font-bold flex items-center gap-1">
                          {cell.day}
                          {isCellPastUnchecked && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-rose-500/30"
                              title="Ngày học cũ chưa điểm danh bù"
                            />
                          )}
                        </span>
                        {hasTasks && (
                          <span
                            className={cn(
                              "text-[9px] font-bold px-1 py-0.2 rounded flex items-center gap-0.5 transition-transform",
                              cell.isSelected
                                ? "bg-white/25 text-white"
                                : "bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/35"
                            )}
                            title={`${cell.tasks.length} nhiệm vụ có hạn chót`}
                          >
                            <Clock className="h-2.5 w-2.5" />
                            <span>{cell.tasks.length}</span>
                          </span>
                        )}
                      </div>

                      {/* Dấu chấm ca học */}
                      <div className="w-full flex flex-col items-center gap-0.5 mt-auto">
                        {hasSessions ? (
                          <div className="flex items-center justify-center gap-1">
                            {cell.sessions.slice(0, 3).map((ses, sIdx) => {
                              const checked = isSessionCheckedIn(ses);
                              const pastUnchecked = isCellPast && !checked;

                              return (
                                <span
                                  key={sIdx}
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full transition-transform",
                                    cell.isSelected ? "bg-white" : ""
                                  )}
                                  style={{
                                    backgroundColor: cell.isSelected
                                      ? "#FFFFFF"
                                      : pastUnchecked
                                      ? "#F43F5E"
                                      : checked
                                      ? "#10B981"
                                      : ses.subject.color || "#C6FF33",
                                  }}
                                  title={
                                    pastUnchecked
                                      ? `[${ses.subject.code}] Chưa điểm danh bù`
                                      : checked
                                      ? `[${ses.subject.code}] Đã điểm danh`
                                      : `${ses.subject.code} - ${ses.subject.name}`
                                  }
                                />
                              );
                            })}
                          </div>
                        ) : (
                          <span className="h-1.5" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Chú thích màu nhỏ bên dưới */}
              <div className="pt-3 border-t border-border/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full border border-[#C6FF33] bg-[#C6FF33]/40" />
                    Hôm nay
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#7D39EB]" />
                    Lịch học
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Đã điểm danh
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Chưa bù
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Hạn chót
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* NỘI DUNG 2: CHẾ ĐỘ XEM TUẦN (WEEK VIEW - HIỂN THỊ THEO GIỜ & HẠN CHÓT) */}
          {viewMode === "week" && (
            <div className="space-y-3 animate-in fade-in-50 duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                {weekDays.map((wDay) => {
                  return (
                    <div
                      key={wDay.dateKey}
                      onClick={() => onSelectDate(wDay.dateKey)}
                      className={cn(
                        "p-3 rounded-lg border flex flex-col justify-between transition-colors duration-200 cursor-pointer min-h-[260px] bg-card overflow-hidden",
                        wDay.isSelected
                          ? "bg-[#7D39EB]/10 border-[#7D39EB] shadow-xs ring-1 ring-[#7D39EB]"
                          : wDay.isToday
                          ? "bg-[#C6FF33]/10 border-[#C6FF33]"
                          : "border-border/70 hover:border-border/90"
                      )}
                    >
                      {/* Header Ngày trong tuần */}
                      <div className="flex items-center justify-between pb-2 border-b border-border/50 shrink-0">
                        <div>
                          <span className="font-bold text-xs text-foreground block">
                            {wDay.weekdayFull}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {String(wDay.dayNumber).padStart(2, "0")}/{String(wDay.monthNumber).padStart(2, "0")}
                          </span>
                        </div>
                        {wDay.isToday && (
                          <Badge className="bg-[#C6FF33] text-black text-[9px] font-bold px-1.5 py-0 border-0">
                            Hôm nay
                          </Badge>
                        )}
                      </div>

                      {/* Thân thẻ: Ca học & Hạn chót nhiệm vụ */}
                      <div className="py-2 space-y-2 flex-1 flex flex-col justify-between">
                        {/* 1. Danh sách ca học */}
                        <div className="space-y-1.5">
                          {wDay.sessions.length > 0 ? (
                            wDay.sessions.map((ses, sIdx) => {
                              const sub = ses.subject;
                              const subColor = sub.color || "#7D39EB";

                              return (
                                <div
                                  key={sIdx}
                                  className="p-2 rounded-md bg-muted/60 border border-border/60 hover:border-[#7D39EB]/50 transition-colors text-left relative overflow-hidden"
                                >
                                  <div
                                    className="absolute left-0 top-0 bottom-0 w-1"
                                    style={{ backgroundColor: subColor }}
                                  />
                                  <div className="pl-1.5 space-y-0.5">
                                    {/* Giờ học */}
                                    <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-foreground font-mono">
                                      <div className="flex items-center gap-1 min-w-0">
                                        <Clock className="h-3 w-3 text-[#7D39EB] shrink-0" />
                                        <span className="truncate">
                                          {(ses.startTime || sub.startTime) && (ses.endTime || sub.endTime)
                                            ? `${ses.startTime || sub.startTime} - ${ses.endTime || sub.endTime}`
                                            : (ses.startTime || sub.startTime)
                                            ? `Từ ${ses.startTime || sub.startTime}`
                                            : "Chưa đặt giờ"}
                                        </span>
                                      </div>
                                      {ses.isException && (
                                        <span
                                          className={`text-[8.5px] font-mono font-bold px-1 rounded-xs shrink-0 ${
                                            ses.exceptionType === "extra"
                                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                              : "bg-[#7D39EB]/15 text-[#7D39EB]"
                                          }`}
                                        >
                                          {ses.exceptionType === "extra" ? "Bù" : "Đổi"}
                                        </span>
                                      )}
                                    </div>

                                    {/* Tên môn & Mã môn */}
                                    <p className="font-bold text-xs text-foreground line-clamp-1">
                                      {sub.code}: {sub.name}
                                    </p>

                                    {/* Phòng học & Cơ sở */}
                                    {((ses.room || sub.room) || (ses.campus || sub.campus)) && (
                                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground truncate">
                                        <MapPin className="h-3 w-3 text-[#C6FF33] shrink-0" />
                                        <span className="truncate">
                                          {(ses.room || sub.room) ? `P.${ses.room || sub.room}` : ""}
                                          {(ses.room || sub.room) && (ses.campus || sub.campus) ? " • " : ""}
                                          {ses.campus || sub.campus || ""}
                                        </span>
                                      </div>
                                    )}

                                    {/* Trạng thái điểm danh & Số ngày đã học */}
                                    {(() => {
                                      const isChecked = isSessionCheckedIn(ses);
                                      const isPast = wDay.dateKey < todayKey;
                                      const attendedCount = getSubjectAttendedCount(sub.id);
                                      const totalWeeks = sub.totalWeeks || 15;

                                      return (
                                        <div className="pt-1 flex items-center justify-between text-[9px] font-semibold border-t border-border/40 mt-1">
                                          <span className="text-muted-foreground font-mono tabular-nums">
                                            {attendedCount}/{totalWeeks}
                                          </span>
                                          {isChecked ? (
                                            <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                                              <Check className="h-2.5 w-2.5" /> Đã điểm danh
                                            </span>
                                          ) : isPast ? (
                                            <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-0.5">
                                              <AlertCircle className="h-2.5 w-2.5" /> Chưa bù
                                            </span>
                                          ) : null}
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>
                              );
                            })
                          ) : wDay.tasks.length === 0 ? (
                            <div className="py-8 flex items-center justify-center text-center">
                              <span className="text-[11px] text-muted-foreground/60">
                                Nghỉ học
                              </span>
                            </div>
                          ) : (
                            <div className="py-1.5 px-2 rounded-md bg-muted/30 border border-dashed border-border/50 text-center">
                              <span className="text-[10px] text-muted-foreground/60">
                                Không có ca học
                              </span>
                            </div>
                          )}
                        </div>

                        {/* 2. Hạn chót nhiệm vụ trong ngày (Tự động thích ứng gọn gàng) */}
                        {wDay.tasks.length > 0 && (
                          <div className="mt-auto pt-2 border-t border-border/60 space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] font-bold text-amber-500 dark:text-amber-400">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" /> Hạn chót ({wDay.tasks.length})
                              </span>
                            </div>
                            <div className="space-y-1 max-h-[110px] overflow-y-auto pr-0.5">
                              {wDay.tasks.map((t) => {
                                const dlTime = t.deadline?.includes("T")
                                  ? t.deadline.split("T")[1].substring(0, 5)
                                  : "";
                                const isAllDay = dlTime === "23:59" || !dlTime;
                                const sub = subjects.find((s) => s.id === t.subjectId);

                                return (
                                  <div
                                    key={t.id}
                                    className="p-1.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-left space-y-0.5 hover:border-amber-500/40 transition-colors"
                                    title={t.title}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      {sub && (
                                        <span
                                          className="w-12 h-4 inline-flex items-center justify-center rounded text-[9px] font-mono font-bold text-white shrink-0 text-center tracking-tight truncate px-0.5"
                                          style={{ backgroundColor: sub.color || "#7D39EB" }}
                                          title={sub.code}
                                        >
                                          {sub.code}
                                        </span>
                                      )}
                                      <span className="text-[9px] font-mono font-bold text-amber-600 dark:text-amber-300 ml-auto shrink-0">
                                        {isAllDay ? "Cả ngày" : dlTime}
                                      </span>
                                    </div>
                                    <span className="text-[10px] font-bold text-foreground line-clamp-1 block">
                                      {t.title}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Footer Số lượng ca học & Hạn chót */}
                      <div className="pt-2 border-t border-border/50 flex items-center justify-between text-[10px] font-semibold text-muted-foreground shrink-0">
                        <span>
                          {wDay.sessions.length > 0 ? `${wDay.sessions.length} ca học` : "Nghỉ học"}
                        </span>
                        {wDay.tasks.length > 0 && (
                          <span className="text-amber-500 font-bold flex items-center gap-0.5">
                            <Clock className="h-2.5 w-2.5" />
                            {wDay.tasks.length} hạn chót
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CHI TIẾT CA HỌC & ĐIỀU CHỈNH LỊCH CỦA NGÀY ĐANG CHỌN (Dùng chung cho cả Xem Tháng & Xem Tuần) */}
          <div className="pt-3 border-t border-border/60 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="truncate">{formatDateVi(selectedDateStr)}</span>
                {selectedSessions.length > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                    {selectedSessions.length} ca
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isSelectedPast && hasUncheckedSelected && (
                  <span className="hidden sm:flex text-[11px] text-amber-600 dark:text-amber-400 font-medium items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    Chưa bù
                  </span>
                )}
                {onUpdateSubject && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleOpenAddExtraSession}
                    className="min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-7 sm:w-7 rounded-md border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15 hover:border-emerald-500/60 transition-colors active:scale-95 cursor-pointer flex items-center justify-center shrink-0"
                    title={`Thêm buổi học vào ngày ${formatDateVi(selectedDateStr)}`}
                    aria-label="Thêm buổi học vào ngày đang chọn"
                  >
                    <CalendarPlus className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {selectedSessions.length > 0 ? (
              <div className="space-y-1.5">
                {selectedSessions.map((ses, idx) => {
                  const isCheckedIn = isSessionCheckedIn(ses);
                  const attendedCount = getSubjectAttendedCount(ses.subject.id);
                  const totalWeeks = ses.subject.totalWeeks || 15;

                  return (
                    <div
                      key={`${ses.subject.id}-${ses.exceptionId || idx}`}
                      className="p-2.5 rounded-lg border border-border/70 bg-card hover:border-[#7D39EB]/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {/* Mã môn cố định w-14 theo quy chuẩn 1.17 */}
                        <span
                          className="w-14 h-5 inline-flex items-center justify-center text-center shrink-0 font-mono font-bold text-[10px] sm:text-[11px] rounded-xs text-white truncate"
                          style={{ backgroundColor: ses.subject.color || "#7D39EB" }}
                          title={ses.subject.code}
                        >
                          {ses.subject.code}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="font-bold text-xs text-foreground truncate">
                              {ses.subject.name}
                            </p>
                            {ses.isException && (
                              <span
                                className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-xs border shrink-0 ${
                                  ses.exceptionType === "extra"
                                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                    : "bg-[#7D39EB]/15 text-[#7D39EB] border-[#7D39EB]/30"
                                }`}
                                title={ses.exceptionNote || undefined}
                              >
                                {ses.exceptionType === "extra" ? "Học bù" : "Đổi lịch"}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground font-mono">
                            {(ses.startTime || ses.subject.startTime) && (
                              <span>
                                {ses.startTime || ses.subject.startTime} - {ses.endTime || ses.subject.endTime || ""}
                              </span>
                            )}
                            {(ses.room || ses.subject.room) && <span>• P.{ses.room || ses.subject.room}</span>}
                            {(ses.campus || ses.subject.campus) && <span>• {ses.campus || ses.subject.campus}</span>}
                          </div>
                        </div>
                      </div>

                      {/* Dữ liệu cốt lõi: Đã học bao nhiêu ngày, Điểm danh & Điều chỉnh lịch */}
                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 w-full sm:w-auto">
                        <div className="flex items-center gap-2">
                          <div className="text-left sm:text-right">
                            <span
                              className="text-[11px] font-mono tabular-nums font-semibold text-muted-foreground block"
                              title={`Đã học ${attendedCount}/${totalWeeks} buổi`}
                            >
                              <span className="text-foreground">{attendedCount}</span>/{totalWeeks}
                            </span>
                          </div>
                          {(() => {
                            const openStatus = isSessionOpenForCheckin(
                              ses.dateStr,
                              ses.startTime || ses.subject.startTime,
                              now
                            );

                            if (isCheckedIn) {
                              return (
                                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold py-0.5">
                                  <Check className="h-3 w-3 mr-1" /> Đã điểm danh
                                </Badge>
                              );
                            }
                            if (isSelectedPast) {
                              return (
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => handleCheckinSingleSubject(ses)}
                                  className="h-7 sm:h-6 px-2 text-[10px] font-bold bg-amber-500 hover:bg-amber-600 text-white rounded-md cursor-pointer active:scale-95"
                                >
                                  Điểm danh bù
                                </Button>
                              );
                            }
                            if (!openStatus.isOpen) {
                              return (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled
                                  className="h-7 sm:h-6 px-2 text-[10px] font-bold bg-muted text-muted-foreground/60 border border-border/60 rounded-md cursor-not-allowed opacity-70 pointer-events-none"
                                  title={openStatus.reason || "Chưa đến giờ học"}
                                >
                                  {openStatus.openTime ? `Mở ${openStatus.openTime}` : "Điểm danh"}
                                </Button>
                              );
                            }
                            return (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleCheckinSingleSubject(ses)}
                                className="h-7 sm:h-6 px-2 text-[10px] font-bold bg-[#7D39EB] hover:bg-[#6826d4] text-white rounded-md cursor-pointer active:scale-95"
                              >
                                Điểm danh
                              </Button>
                            );
                          })()}
                        </div>

                        {/* Nút điều chỉnh lịch trực tiếp cho từng ca */}
                        {onUpdateSubject && (
                          <div className="flex items-center gap-1 shrink-0 pl-1 border-l border-border/60">
                            {ses.isException ? (
                              <>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleOpenEditExceptionSession(ses)}
                                  className="min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-7 sm:w-7 rounded-md text-muted-foreground hover:text-[#7D39EB] hover:bg-[#7D39EB]/10 transition-colors cursor-pointer"
                                  title="Chỉnh sửa buổi điều chỉnh"
                                  aria-label="Chỉnh sửa buổi điều chỉnh"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteExceptionSession(ses)}
                                  className="min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-7 sm:w-7 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                  title={
                                    ses.exceptionType === "extra"
                                      ? "Xóa buổi học bù"
                                      : "Hủy đổi lịch (về lịch cố định)"
                                  }
                                  aria-label={
                                    ses.exceptionType === "extra"
                                      ? "Xóa buổi học bù"
                                      : "Hủy đổi lịch"
                                  }
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleOpenRescheduleSession(ses)}
                                  className="min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-7 sm:w-7 rounded-md text-muted-foreground hover:text-[#7D39EB] hover:bg-[#7D39EB]/10 transition-colors cursor-pointer"
                                  title="Đổi ngày / ca / phòng buổi này"
                                  aria-label="Đổi lịch buổi này"
                                >
                                  <ArrowLeftRight className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleCancelFixedSession(ses)}
                                  className="min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-7 sm:w-7 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                  title="Báo nghỉ buổi này"
                                  aria-label="Báo nghỉ buổi này"
                                >
                                  <CalendarX2 className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : selectedRemovedExceptions.length === 0 ? (
              <div className="py-2.5 px-3 rounded-lg border border-dashed border-border/60 text-center text-xs text-muted-foreground">
                Trống lịch
              </div>
            ) : null}

            {/* Các buổi cố định đã Báo nghỉ hoặc Đã dời lịch tại ngày đang chọn */}
            {selectedRemovedExceptions.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {selectedRemovedExceptions.map(({ subject, exception }) => {
                  const isCancelled = exception.type === "cancel";
                  return (
                    <div
                      key={exception.id}
                      className="px-2.5 py-2 rounded-lg border border-dashed border-border/70 bg-muted/25 flex items-center justify-between gap-2 opacity-80"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-14 h-5 inline-flex items-center justify-center text-center shrink-0 font-mono font-bold text-[10px] sm:text-[11px] rounded-xs text-white/90 opacity-60 truncate"
                          style={{ backgroundColor: subject.color || "#7D39EB" }}
                          title={subject.code}
                        >
                          {subject.code}
                        </span>
                        <div className="min-w-0 flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-muted-foreground line-through truncate">
                            {subject.name}
                          </p>
                          <span
                            className={cn(
                              "text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-xs border shrink-0",
                              isCancelled
                                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30"
                                : "bg-[#7D39EB]/15 text-[#7D39EB] border-[#7D39EB]/30"
                            )}
                            title={exception.note || undefined}
                          >
                            {isCancelled
                              ? "Đã nghỉ"
                              : `Đã dời → ${formatDateShortVi(exception.date)}`}
                          </span>
                        </div>
                      </div>

                      {onUpdateSubject && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRestoreRemovedException(subject, exception)}
                          className="min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-7 sm:w-7 rounded-md text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/15 transition-colors cursor-pointer shrink-0"
                          title="Khôi phục về lịch cố định"
                          aria-label="Khôi phục lịch cố định"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Modal Thêm nhiệm vụ & Gán hạn chót (+) */}
      <TaskAssignModal
        open={isTaskAssignOpen}
        onOpenChange={setIsTaskAssignOpen}
        initialDate={selectedDateStr || todayKey}
        tasks={tasks}
        subjects={subjects}
        onAssignDeadline={handleAssignDeadline}
        onCreateTask={handleCreateTask}
        onSelectDate={onSelectDate}
      />

      {/* Modal Điểm danh bù hàng loạt */}
      <BulkMakeupAttendanceModal
        open={isBulkMakeupOpen}
        onOpenChange={setIsBulkMakeupOpen}
        missedSessions={missedPastSessions}
        subjects={subjects}
        attendanceRecords={attendanceRecords}
        todayKey={todayKey}
        onConfirm={handleBulkMakeupCheckin}
      />

      {/* Modal Đồng bộ Google Calendar */}
      <GoogleCalendarModal
        isOpen={isGCalModalOpen}
        onClose={() => setIsGCalModalOpen(false)}
        subjects={subjects}
      />

      {/* Modal Điều chỉnh lịch học trực tiếp (Thêm buổi / Đổi lịch / Sửa ngoại lệ) */}
      <ScheduleExceptionModal
        open={exceptionModal.open}
        onOpenChange={(open) =>
          setExceptionModal((prev) => ({ ...prev, open }))
        }
        mode={exceptionModal.mode}
        subjects={subjects}
        initialDate={exceptionModal.initialDate || selectedDateStr || todayKey}
        lockedSubject={exceptionModal.lockedSubject}
        originalDate={exceptionModal.originalDate}
        editingException={exceptionModal.editingException}
        initialStartTime={exceptionModal.initialStartTime}
        initialEndTime={exceptionModal.initialEndTime}
        initialRoom={exceptionModal.initialRoom}
        initialCampus={exceptionModal.initialCampus}
        initialMapUrl={exceptionModal.initialMapUrl}
        onSave={handleSaveScheduleException}
      />
    </>
  );
}
