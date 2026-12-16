import {
  Subject,
  WeeklyScheduleSlot,
  ScheduleException,
  ScheduleExceptionType,
  WEEKDAYS,
} from "./types";
import { getShiftByTimes } from "./studyShifts";

export interface ResolvedClassSession {
  subject: Subject;
  dateStr: string;          // YYYY-MM-DD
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

export function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateShortVi(dateStr?: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`;
  }
  return dateStr;
}

export function getWeekdayLabel(dayOfWeek: number): string {
  const found = WEEKDAYS.find((w) => w.value === dayOfWeek);
  return found ? found.label : dayOfWeek === 0 ? "CN" : `T${dayOfWeek + 1}`;
}

/**
 * Lấy danh sách các buổi cố định hàng tuần của môn học.
 * Tương thích ngược 100%: nếu môn chưa có `weeklySlots`, tự động chuyển đổi từ `scheduleDays` + `startTime`/`endTime`/`room`/`campus`.
 */
export function getEffectiveWeeklySlots(subject: Partial<Subject>): WeeklyScheduleSlot[] {
  if (Array.isArray(subject.weeklySlots) && subject.weeklySlots.length > 0) {
    return subject.weeklySlots;
  }

  const days =
    Array.isArray(subject.scheduleDays) && subject.scheduleDays.length > 0
      ? subject.scheduleDays
      : subject.startDate && !isNaN(new Date(subject.startDate).getTime())
      ? [new Date(subject.startDate).getDay()]
      : [];

  return days.map((dayOfWeek, idx) => ({
    id: `legacy-slot-${dayOfWeek}-${idx}`,
    dayOfWeek,
    startTime: subject.startTime,
    endTime: subject.endTime,
    room: subject.room,
    campus: subject.campus,
    mapUrl: subject.mapUrl,
  }));
}

/**
 * Sinh toàn bộ các buổi học thực tế của một môn học (bao gồm nhiều buổi/tuần + các ngoại lệ đổi lịch/học bù/nghỉ).
 */
export function generateSubjectSessions(subject: Subject): ResolvedClassSession[] {
  const sessions: ResolvedClassSession[] = [];
  const exceptions = Array.isArray(subject.scheduleExceptions)
    ? subject.scheduleExceptions
    : [];

  // Tập các ngày gốc bị hủy hoặc bị dời sang ngày/ca khác
  const cancelledOriginalDates = new Set<string>();
  const rescheduledOriginalDates = new Set<string>();

  exceptions.forEach((ex) => {
    if (ex.type === "cancel") {
      const target = ex.originalDate || ex.date;
      if (target) cancelledOriginalDates.add(target);
    } else if (ex.type === "reschedule") {
      const target = ex.originalDate || ex.date;
      if (target) rescheduledOriginalDates.add(target);
    }
  });

  // 1. Sinh lịch cố định hàng tuần từ weeklySlots
  if (subject.startDate) {
    const parts = subject.startDate.split("-").map(Number);
    if (parts.length === 3) {
      const start = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!isNaN(start.getTime())) {
        const totalWeeks = subject.totalWeeks || 15;
        const slots = getEffectiveWeeklySlots(subject);

        let endTimestamp = start.getTime() + totalWeeks * 7 * 86400000;
        if (subject.endDate) {
          const eParts = subject.endDate.split("-").map(Number);
          if (eParts.length === 3) {
            const end = new Date(eParts[0], eParts[1] - 1, eParts[2], 23, 59, 59);
            if (!isNaN(end.getTime())) {
              endTimestamp = end.getTime();
            }
          }
        }

        for (let week = 0; week < totalWeeks; week++) {
          const weekNum = week + 1;
          slots.forEach((slot) => {
            // Lọc theo phạm vi tuần áp dụng (nếu có cấu hình fromWeek / toWeek)
            if (slot.fromWeek && weekNum < slot.fromWeek) return;
            if (slot.toWeek && weekNum > slot.toWeek) return;

            const dayDiff = (slot.dayOfWeek - start.getDay() + 7) % 7;
            const sessionTime = start.getTime() + (week * 7 + dayDiff) * 86400000;

            if (sessionTime <= endTimestamp) {
              const sessionDate = new Date(sessionTime);
              const dateKey = formatLocalDateKey(sessionDate);

              // Bỏ qua nếu ngày gốc này đã bị hủy hoặc đã bị dời lịch
              if (
                cancelledOriginalDates.has(dateKey) ||
                rescheduledOriginalDates.has(dateKey)
              ) {
                return;
              }

              sessions.push({
                subject,
                dateStr: dateKey,
                weekNumber: weekNum,
                startTime: slot.startTime || subject.startTime,
                endTime: slot.endTime || subject.endTime,
                room: slot.room || subject.room,
                campus: slot.campus || subject.campus,
                mapUrl: slot.mapUrl || subject.mapUrl,
                isException: false,
              });
            }
          });
        }
      }
    }
  }

  // 2. Chèn các buổi học ngoại lệ ('extra' và 'reschedule')
  const startBase = subject.startDate
    ? (() => {
        const p = subject.startDate.split("-").map(Number);
        return p.length === 3 ? new Date(p[0], p[1] - 1, p[2]) : null;
      })()
    : null;

  exceptions.forEach((ex) => {
    if (ex.type === "cancel" || !ex.date) return;

    let weekNumber = 1;
    if (startBase && !isNaN(startBase.getTime())) {
      const dParts = ex.date.split("-").map(Number);
      if (dParts.length === 3) {
        const exDate = new Date(dParts[0], dParts[1] - 1, dParts[2]);
        const diffDays = Math.floor(
          (exDate.getTime() - startBase.getTime()) / 86400000
        );
        weekNumber = Math.max(1, Math.floor(diffDays / 7) + 1);
      }
    }

    sessions.push({
      subject,
      dateStr: ex.date,
      weekNumber,
      startTime: ex.startTime || subject.startTime,
      endTime: ex.endTime || subject.endTime,
      room: ex.room || subject.room,
      campus: ex.campus || subject.campus,
      mapUrl: ex.mapUrl || subject.mapUrl,
      isException: true,
      exceptionId: ex.id,
      exceptionType: ex.type,
      exceptionNote: ex.note,
      originalDate: ex.originalDate,
    });
  });

  // Sắp xếp theo ngày và giờ bắt đầu
  sessions.sort((a, b) => {
    const cmpDate = a.dateStr.localeCompare(b.dateStr);
    if (cmpDate !== 0) return cmpDate;
    return (a.startTime || "").localeCompare(b.startTime || "");
  });

  return sessions;
}

/**
 * Lấy danh sách các ca học thực tế của một môn trong 1 ngày cụ thể (YYYY-MM-DD).
 */
export function getSubjectSessionsForDate(
  subject: Subject,
  dateStr: string
): ResolvedClassSession[] {
  // Nếu môn không có startDate nhưng có scheduleExceptions cho ngày này, vẫn hỗ trợ
  const allSessions = generateSubjectSessions(subject);
  if (allSessions.length > 0) {
    return allSessions.filter((s) => s.dateStr === dateStr);
  }

  // Fallback khi môn chưa điền startDate nhưng có weeklySlots / scheduleDays
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return [];
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return [];
  const dow = d.getDay();

  const slots = getEffectiveWeeklySlots(subject).filter((s) => s.dayOfWeek === dow);
  return slots.map((slot) => ({
    subject,
    dateStr,
    weekNumber: 1,
    startTime: slot.startTime || subject.startTime,
    endTime: slot.endTime || subject.endTime,
    room: slot.room || subject.room,
    campus: slot.campus || subject.campus,
    mapUrl: slot.mapUrl || subject.mapUrl,
    isException: false,
  }));
}

/**
 * Tính danh sách các ngày học cố định (từ weeklySlots) để hỗ trợ người dùng chọn nhanh ngày gốc khi đổi lịch / nghỉ buổi.
 */
export function generateBaseScheduledDates(
  startDate: string,
  totalWeeks: number,
  slots: WeeklyScheduleSlot[]
): Array<{ date: string; dayOfWeek: number; startTime?: string; endTime?: string; weekNumber: number }> {
  if (!startDate || !slots || slots.length === 0) return [];
  const parts = startDate.split("-").map(Number);
  if (parts.length !== 3) return [];
  const start = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(start.getTime())) return [];

  const weeks = totalWeeks > 0 ? totalWeeks : 15;
  const endTimestamp = start.getTime() + weeks * 7 * 86400000;
  const results: Array<{
    date: string;
    dayOfWeek: number;
    startTime?: string;
    endTime?: string;
    weekNumber: number;
  }> = [];

  for (let week = 0; week < weeks; week++) {
    const weekNum = week + 1;
    slots.forEach((slot) => {
      if (slot.fromWeek && weekNum < slot.fromWeek) return;
      if (slot.toWeek && weekNum > slot.toWeek) return;

      const dayDiff = (slot.dayOfWeek - start.getDay() + 7) % 7;
      const sessionTime = start.getTime() + (week * 7 + dayDiff) * 86400000;
      if (sessionTime <= endTimestamp) {
        const d = new Date(sessionTime);
        results.push({
          date: formatLocalDateKey(d),
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
          weekNumber: weekNum,
        });
      }
    });
  }

  return results.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Format tóm tắt lịch học gọn gàng cho SubjectCard (Tầng 1).
 * VD 1 buổi: "T2 • 06:45 - 09:15"
 * VD 2 buổi khác ca: "T2 (Ca 1), T5 (Ca 3)"
 * VD 2 buổi cùng ca: "T2, T5 • 06:45 - 09:15"
 */
export function formatSubjectScheduleSummary(subject: Subject): string {
  const slots = getEffectiveWeeklySlots(subject);
  const exCount = subject.scheduleExceptions?.length || 0;

  if (slots.length === 0) {
    if (exCount > 0) return `${exCount} buổi tùy chỉnh`;
    return "Chưa có lịch";
  }

  // Kiểm tra xem tất cả các slot có cùng khung giờ không
  const firstStart = slots[0].startTime || "";
  const firstEnd = slots[0].endTime || "";
  const allSameTime = slots.every(
    (s) => (s.startTime || "") === firstStart && (s.endTime || "") === firstEnd
  );

  let baseText = "";
  if (allSameTime) {
    const daysText = slots.map((s) => getWeekdayLabel(s.dayOfWeek)).join(", ");
    const timeText =
      firstStart && firstEnd ? `${firstStart} - ${firstEnd}` : firstStart;
    baseText = timeText ? `${daysText} • ${timeText}` : daysText;
  } else {
    baseText = slots
      .map((s) => {
        const day = getWeekdayLabel(s.dayOfWeek);
        const shift = getShiftByTimes(s.startTime, s.endTime);
        if (shift) return `${day} (${shift.name})`;
        if (s.startTime) return `${day} (${s.startTime})`;
        return day;
      })
      .join(", ");
  }

  if (exCount > 0) {
    return `${baseText} • ${exCount} đổi lịch`;
  }
  return baseText;
}
