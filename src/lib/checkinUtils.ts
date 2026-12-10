import { Subject, AttendanceRecord } from "@/lib/types";
import { isSubjectCompleted } from "./semesterUtils";
import { getSubjectSessionsForDate } from "./scheduleUtils";

export interface SubjectCheckinStatus {
  isTodayClass: boolean;       // Hôm nay có phải là ngày học của môn không?
  isInTimeWindow: boolean;     // Hiện tại có đang trong khung giờ học (startTime -> endTime) không?
  isCheckedIn: boolean;        // Đã điểm danh hôm nay chưa?
  checkinTime?: string;        // Thời gian đã điểm danh nếu có (ISO string hoặc HH:mm)
  canCheckin: boolean;         // Có thể bấm điểm danh ngay lúc này
  statusText: string;          // Mô tả ngắn gọn ("Đang trong giờ học", "Chưa tới giờ", "Đã điểm danh", v.v.)
  sessionNumber: number;       // Buổi thứ mấy (1..totalWeeks)
  totalWeeks: number;          // Tổng số buổi (tuần)
  attendedCount: number;       // Số buổi đã điểm danh (present + late)
  progressPercent: number;     // % tiến độ ngày học đã hoàn thành
}

/**
 * Định dạng Date sang key YYYY-MM-DD
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Kiểm tra xem một ca học (theo ngày YYYY-MM-DD và giờ bắt đầu HH:mm) đã đến giờ mở điểm danh chưa.
 * - Ngày tương lai (> hôm nay): khóa.
 * - Ngày hôm nay: chỉ mở từ đúng giờ bắt đầu (startTime) trở đi.
 * - Ngày quá khứ (< hôm nay): mở (điểm danh bù).
 */
export function isSessionOpenForCheckin(
  dateStr: string,
  startTime?: string,
  now: Date = new Date()
): { isOpen: boolean; reason?: string; openTime?: string } {
  const todayStr = getLocalDateKey(now);

  if (dateStr > todayStr) {
    return { isOpen: false, reason: "Chưa đến ngày học, không thể điểm danh trước" };
  }

  if (dateStr === todayStr && startTime) {
    const match = startTime.trim().match(/^(\d{1,2}):(\d{2})/);
    if (match) {
      const startH = Number(match[1]);
      const startM = Number(match[2]);
      if (!isNaN(startH) && !isNaN(startM)) {
        const startMinutes = startH * 60 + startM;
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        if (currentMinutes < startMinutes) {
          const hh = String(startH).padStart(2, "0");
          const mm = String(startM).padStart(2, "0");
          const formatted = `${hh}:${mm}`;
          return {
            isOpen: false,
            reason: `Chưa đến giờ học (mở lúc ${formatted})`,
            openTime: formatted,
          };
        }
      }
    }
  }

  return { isOpen: true };
}

/**
 * Kiểm tra xem bản ghi điểm danh có thời gian check-in thực tế hay không.
 * Bản ghi hợp lệ phải có checkinTime dạng ISO datetime hoặc HH:mm.
 */
export function hasValidAttendanceCheckin(r: {
  checkinTime?: string;
  status?: string;
}): boolean {
  if (!r.checkinTime) return false;
  return (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(r.checkinTime) ||
    /^\d{1,2}:\d{2}/.test(r.checkinTime)
  );
}

/**
 * Tính số ngày học thực tế đã điểm danh (present hoặc late) của một môn học.
 * Đếm theo tập hợp ngày duy nhất (Distinct Dates) và loại bỏ hoàn toàn các bản ghi ma
 * (bản ghi demo/khởi tạo cũ không có checkinTime thực tế hoặc ngày tương lai).
 */
export function calculateAttendedCount(
  records: AttendanceRecord[],
  cutoffDateStr?: string
): number {
  const cutoff = cutoffDateStr || getLocalDateKey(new Date());
  const attendedDates = new Set<string>();

  records.forEach((r) => {
    // Chỉ tính các buổi có trạng thái có mặt hoặc đi trễ
    if (r.status !== "present" && r.status !== "late") return;

    // Không tính các ngày trong tương lai (vượt quá cutoff)
    if (r.date && r.date > cutoff) return;

    // QUAN TRỌNG: Loại bỏ hoàn toàn bản ghi ma/demo:
    // Bản ghi điểm danh thực sự BẮT BUỘC phải có thời gian điểm danh thực tế
    if (!hasValidAttendanceCheckin(r)) return;

    // Ưu tiên key theo ngày học (r.date) để đảm bảo 1 ngày chỉ tính 1 lần
    const key = r.date || `session-${r.sessionNumber}`;
    attendedDates.add(key);
  });

  return attendedDates.size;
}

/**
 * Phân tích và kiểm tra trạng thái điểm danh hôm nay của một môn học
 */
export function getSubjectCheckinStatus(
  subject: Subject,
  records: AttendanceRecord[] = [],
  customNow?: Date
): SubjectCheckinStatus {
  const now = customNow || new Date();
  const todayDateStr = getLocalDateKey(now);
  const todayDayOfWeek = now.getDay(); // 0: CN, 1: T2, ..., 6: T7
  const totalWeeks = subject.totalWeeks || 15;

  // 1. Kiểm tra hôm nay có ca học của môn này không (hỗ trợ nhiều ca/tuần & các ca điều chỉnh ngoại lệ)
  const todaySessions = getSubjectSessionsForDate(subject, todayDateStr);
  const isTodayClass = todaySessions.length > 0;

  // 2. Tính số buổi đã điểm danh (present hoặc late) dựa trên số ngày học duy nhất (distinct dates)
  const subjectRecords = records.filter((r) => r.subjectId === subject.id);
  const attendedCount = calculateAttendedCount(subjectRecords, todayDateStr);

  // 2.1. Nếu môn học đã hoàn thành / thuộc các học kỳ trước HK1 2026-2027 -> Trả về "Học xong"
  if (
    isSubjectCompleted({
      isCompleted: subject.isCompleted,
      semester: subject.semester,
      academicYear: subject.academicYear,
      endDate: subject.endDate,
      attendedCount,
      totalWeeks,
    })
  ) {
    return {
      isTodayClass: false,
      isInTimeWindow: false,
      isCheckedIn: false,
      checkinTime: undefined,
      canCheckin: false,
      statusText: "Học xong",
      sessionNumber: totalWeeks,
      totalWeeks,
      attendedCount,
      progressPercent: 100,
    };
  }

  const progressPercent = Math.min(
    100,
    Math.round((attendedCount / totalWeeks) * 100)
  );

  // 3. Kiểm tra xem hôm nay đã điểm danh môn này chưa
  const todayRecord = subjectRecords.find(
    (r) => r.date === todayDateStr && (r.status === "present" || r.status === "late")
  );
  const isCheckedIn = !!todayRecord;
  const checkinTime = todayRecord
    ? todayRecord.checkinTime || todayRecord.updatedAt || todayRecord.createdAt
    : undefined;

  // 4. Kiểm tra xem có đang trong khoảng thời gian giờ học của bất kỳ ca nào hôm nay
  let isInTimeWindow = false;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const primaryTodaySession = todaySessions[0];
  const effectiveStartTime = primaryTodaySession?.startTime || subject.startTime;

  if (todaySessions.length > 0) {
    isInTimeWindow = todaySessions.some((ses) => {
      const st = ses.startTime || subject.startTime;
      const et = ses.endTime || subject.endTime;
      if (st && et) {
        const [startH, startM] = st.split(":").map(Number);
        const [endH, endM] = et.split(":").map(Number);
        if (!isNaN(startH) && !isNaN(endH)) {
          const startMinutes = startH * 60 + (startM || 0);
          const endMinutes = endH * 60 + (endM || 0);
          return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
        }
      }
      return true;
    });
  } else if (subject.startTime && subject.endTime) {
    const [startH, startM] = subject.startTime.split(":").map(Number);
    const [endH, endM] = subject.endTime.split(":").map(Number);
    if (!isNaN(startH) && !isNaN(endH)) {
      const startMinutes = startH * 60 + (startM || 0);
      const endMinutes = endH * 60 + (endM || 0);
      isInTimeWindow = currentMinutes >= startMinutes && currentMinutes <= endMinutes;
    } else {
      isInTimeWindow = true;
    }
  } else {
    isInTimeWindow = true;
  }

  // Buổi học thứ mấy (tính từ số buổi đã hoàn thành + 1)
  const sessionNumber = Math.min(totalWeeks, attendedCount + (isCheckedIn ? 0 : 1));

  // 5. Xác định điều kiện có thể bấm điểm danh
  const canCheckin = isTodayClass && isInTimeWindow && !isCheckedIn;

  // 6. Xây dựng thông điệp trạng thái
  let statusText = "Không có lịch hôm nay";
  if (isCheckedIn) {
    statusText = "Đã điểm danh";
  } else if (isTodayClass) {
    if (isInTimeWindow) {
      statusText = "Đang trong giờ học (Bấm điểm danh)";
    } else if (effectiveStartTime) {
      const [startH, startM] = effectiveStartTime.split(":").map(Number);
      const startMinutes = startH * 60 + (startM || 0);
      if (currentMinutes < startMinutes) {
        statusText = `Chưa đến giờ (${effectiveStartTime})`;
      } else {
        statusText = "Đã qua giờ học hôm nay";
      }
    }
  }

  return {
    isTodayClass,
    isInTimeWindow,
    isCheckedIn,
    checkinTime,
    canCheckin,
    statusText,
    sessionNumber,
    totalWeeks,
    attendedCount,
    progressPercent,
  };
}

/**
 * Kiểm tra xem một môn học là Môn cũ (đã hoàn thành hoặc đã kết thúc thời gian học)
 * hay Môn mới (đang trong thời gian học)
 */
export function isSubjectEnded(subject: Subject, records: AttendanceRecord[] = []): boolean {
  // 1. Kiểm tra môn đã hoàn thành hoặc thuộc các học kỳ trước HK1 2026-2027
  if (
    isSubjectCompleted({
      isCompleted: subject.isCompleted,
      semester: subject.semester,
      academicYear: subject.academicYear,
      endDate: subject.endDate,
    })
  ) {
    return true;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = getLocalDateKey(today);

  // 2. Kiểm tra ngày kết thúc endDate
  if (subject.endDate) {
    if (subject.endDate < todayStr) {
      return true;
    }
  }

  // 3. Kiểm tra tiến độ theo startDate và totalWeeks
  const totalWeeks = subject.totalWeeks || 15;
  if (subject.startDate && totalWeeks > 0) {
    const start = new Date(subject.startDate);
    if (!isNaN(start.getTime())) {
      const diffDays = Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays >= totalWeeks * 7) {
        return true;
      }
    }
  }

  // 4. Kiểm tra số buổi đã điểm danh (nếu đã đủ 100% số buổi theo ngày duy nhất)
  const subjectRecords = records.filter((r) => r.subjectId === subject.id);
  const attendedCount = calculateAttendedCount(subjectRecords, todayStr);
  if (attendedCount >= totalWeeks && totalWeeks > 0) {
    return true;
  }

  return false;
}

/**
 * Định dạng ngày giờ điểm danh trực quan và thân thiện (VD: "07:45 - 01/10/2026")
 */
export function formatCheckinDateTime(checkinTimeStr?: string, fallbackDate?: string): string {
  if (!checkinTimeStr && !fallbackDate) return "Chưa điểm danh";

  if (checkinTimeStr) {
    // Nếu là ISO string hoặc date string hợp lệ
    const d = new Date(checkinTimeStr);
    if (!isNaN(d.getTime())) {
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${hours}:${minutes} - ${day}/${month}/${year}`;
    }

    // Nếu là định dạng "HH:mm" hoặc "HH:mm:ss"
    if (/^\d{1,2}:\d{2}/.test(checkinTimeStr) && fallbackDate) {
      const parts = fallbackDate.split("-");
      if (parts.length === 3) {
        return `${checkinTimeStr.slice(0, 5)} - ${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      return `${checkinTimeStr.slice(0, 5)} - ${fallbackDate}`;
    }
  }

  if (fallbackDate) {
    const parts = fallbackDate.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return fallbackDate;
  }

  return "Chưa điểm danh";
}

/**
 * Lấy bản ghi điểm danh gần nhất của môn học
 */
export function getSubjectLastCheckin(subjectId: string, records: AttendanceRecord[]) {
  const subjectRecords = records
    .filter((r) => r.subjectId === subjectId && (r.status === "present" || r.status === "late"))
    .sort((a, b) => {
      const timeA = a.checkinTime ? new Date(a.checkinTime).getTime() : new Date(a.date).getTime();
      const timeB = b.checkinTime ? new Date(b.checkinTime).getTime() : new Date(b.date).getTime();
      return timeB - timeA;
    });

  if (subjectRecords.length === 0) return null;
  const latest = subjectRecords[0];
  return {
    record: latest,
    date: latest.date,
    checkinTime: latest.checkinTime,
    formatted: formatCheckinDateTime(latest.checkinTime, latest.date),
    sessionNumber: latest.sessionNumber,
    status: latest.status,
  };
}

