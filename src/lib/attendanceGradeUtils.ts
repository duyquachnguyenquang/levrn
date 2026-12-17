import {
  Subject,
  AttendanceRecord,
  AttendanceGradeLinkConfig,
  CourseGrade,
  GradeComponent,
} from "./types";
import { generateSubjectSessions } from "./scheduleUtils";
import { getLocalDateKey } from "./checkinUtils";

export const DEFAULT_ATTENDANCE_LINK_CONFIG: AttendanceGradeLinkConfig = {
  enabled: true,
  maxAttendancePoints: 10,
  deductionMode: "proportional",
  fixedDeductionPerAbsence: 1,
  excusedWeight: 0,
  participationCount: 0,
  pointsPerParticipation: 0.5,
};

export interface OptOutAttendanceStats {
  totalScheduled: number;       // Tổng số buổi cả khóa theo lịch (hoặc totalWeeks)
  elapsedSessions: number;      // Số buổi đã diễn ra tính đến hôm nay (<= todayKey)
  attendedCount: number;        // Số buổi có mặt (mặc định tự động có mặt trừ các buổi vắng)
  absentCount: number;          // Số buổi vắng không phép
  excusedCount: number;         // Số buổi vắng có phép
  lateCount: number;            // Số buổi đi trễ (vẫn tính có mặt)
  totalAbsences: number;        // absentCount + excusedCount
  attendanceRate: number;       // % có mặt trên số buổi đã qua (mặc định 100% nếu chưa vắng)
}

/**
 * Tính toán chuyên cần theo cơ chế "Tự động có mặt · Chỉ đánh dấu ngày vắng":
 * - Mọi buổi học đã qua hoặc trong ngày hôm nay mặc định tính là Có mặt.
 * - Chỉ trừ khi có bản ghi status === "absent" hoặc "excused".
 */
export function calculateOptOutAttendanceStats(
  subject: Subject,
  records: AttendanceRecord[],
  todayKey: string = getLocalDateKey(new Date())
): OptOutAttendanceStats {
  const scheduled = generateSubjectSessions(subject);
  const totalScheduled =
    scheduled.length > 0 ? scheduled.length : subject.totalWeeks || 15;

  const elapsedDates = new Set(
    scheduled.filter((s) => s.dateStr <= todayKey).map((s) => s.dateStr)
  );

  const subRecords = records.filter((r) => r.subjectId === subject.id);

  // Gom bản ghi ngoại lệ theo ngày (ưu tiên bản ghi mới nhất nếu trùng ngày)
  const statusByDate = new Map<string, AttendanceRecord["status"]>();
  subRecords.forEach((r) => {
    if (!r.date || r.date > todayKey) return;
    if (r.status === "absent" || r.status === "excused" || r.status === "late") {
      statusByDate.set(r.date, r.status);
    }
  });

  let absentCount = 0;
  let excusedCount = 0;
  let lateCount = 0;

  statusByDate.forEach((st) => {
    if (st === "absent") absentCount += 1;
    else if (st === "excused") excusedCount += 1;
    else if (st === "late") lateCount += 1;
  });

  // Nếu môn chưa cấu hình startDate (elapsedDates.size === 0) nhưng đã ghi nhận vắng, vẫn đảm bảo không âm
  const elapsedSessions = Math.max(elapsedDates.size, absentCount + excusedCount + lateCount);
  const totalAbsences = absentCount + excusedCount;
  const attendedCount = Math.max(0, elapsedSessions - totalAbsences);

  const attendanceRate =
    elapsedSessions > 0
      ? Math.round((attendedCount / elapsedSessions) * 100)
      : 100;

  return {
    totalScheduled,
    elapsedSessions,
    attendedCount,
    absentCount,
    excusedCount,
    lateCount,
    totalAbsences,
    attendanceRate,
  };
}

/**
 * Tính điểm cột Chuyên cần / Điểm danh trên thang 10 từ số buổi vắng & số lần phát biểu:
 * - Bắt đầu từ maxAttendancePoints (VD: 10 cho full cột, hoặc 7 / 8 cho môn chia phần)
 * - Trừ dần theo tỷ lệ trên tổng số buổi cả khóa hoặc trừ cố định mỗi buổi vắng
 * - Cộng thêm điểm phát biểu (participationCount * pointsPerParticipation), giới hạn tối đa 10.0
 */
export function computeLinkedAttendanceGradeScore(
  config: AttendanceGradeLinkConfig,
  absentCount: number,
  excusedCount: number,
  totalSessions: number
): {
  attendanceScore: number;
  participationScore: number;
  totalScore: number;
  effectiveAbsences: number;
} {
  const maxAtt = Math.min(10, Math.max(0, Number(config.maxAttendancePoints ?? 10)));
  const excusedWeight = Math.min(1, Math.max(0, Number(config.excusedWeight ?? 0)));
  const effectiveAbsences = absentCount + excusedCount * excusedWeight;

  let rawAttendance = maxAtt;
  if (config.deductionMode === "fixed") {
    const step = Math.max(0, Number(config.fixedDeductionPerAbsence ?? 1));
    rawAttendance = maxAtt - effectiveAbsences * step;
  } else {
    const denom = Math.max(1, totalSessions);
    rawAttendance = maxAtt * (1 - effectiveAbsences / denom);
  }

  const attendanceScore = Math.round(Math.max(0, Math.min(maxAtt, rawAttendance)) * 100) / 100;
  const count = Math.max(0, Number(config.participationCount ?? 0));
  const perPoint = Math.max(0, Number(config.pointsPerParticipation ?? 0.5));
  const participationScore = Math.round(count * perPoint * 100) / 100;

  const totalScore = Math.round(Math.min(10, Math.max(0, attendanceScore + participationScore)) * 100) / 100;

  return {
    attendanceScore,
    participationScore,
    totalScore,
    effectiveAbsences,
  };
}

/**
 * Tìm cột điểm thành phần đã liên kết điểm danh (hoặc cột Chuyên cần / Điểm danh mặc định)
 */
export function findLinkedAttendanceComponent(
  courseGrade?: CourseGrade | null
): GradeComponent | undefined {
  if (!courseGrade || !Array.isArray(courseGrade.components)) return undefined;
  return courseGrade.components.find((c) => c.attendanceLink?.enabled);
}

/**
 * Gợi ý cột điểm Chuyên cần / Điểm danh mặc định trong CourseGrade
 */
export function findDefaultAttendanceComponent(
  courseGrade?: CourseGrade | null
): GradeComponent | undefined {
  if (!courseGrade || !Array.isArray(courseGrade.components)) return undefined;
  return courseGrade.components.find((c) => {
    const n = c.name.toLowerCase();
    return n.includes("chuyên cần") || n.includes("điểm danh") || n.includes("chuyen can");
  });
}
