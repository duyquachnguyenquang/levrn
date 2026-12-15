/**
 * Tiện ích quản lý học kỳ và năm học LEVRN
 * Mốc hiện tại: HK1 năm học 2026-2027
 */

export const CURRENT_ACADEMIC_YEAR = "2026-2027";
export const CURRENT_TERM = "HK1";
export const CURRENT_SEMESTER = "HK1 2026-2027";

export const DEFAULT_SEMESTER_OPTIONS = [
  "HK hè 2026-2027",
  "HK2 2026-2027",
  "HK1 2026-2027",
  "HK hè 2025-2026",
  "HK2 2025-2026",
  "HK1 2025-2026",
  "HK hè 2024-2025",
  "HK2 2024-2025",
  "HK1 2024-2025",
];

/**
 * Tách Học kỳ (HK1 / HK2 / HK hè) và Năm học (VD: 2026-2027),
 * đồng thời tính sortKey theo thứ tự thời gian: HK1 (1) -> HK2 (2) -> HK hè (3) trong mỗi năm học.
 */
export function parseSemesterParts(input: {
  semester?: string;
  academicYear?: string;
  term?: string;
}): {
  year: string;
  term: string;
  startYear: number;
  termOrder: number;
  sortKey: number;
} {
  const rawSem = (input.semester || "").trim();
  const rawYear = (input.academicYear || "").trim();
  const rawTerm = (input.term || "").trim();

  let term = rawTerm;
  let year = rawYear;

  if (!term || !year) {
    if (rawSem && rawSem !== "Chưa xếp kỳ") {
      const lower = rawSem.toLowerCase();
      if (lower.startsWith("hk hè") || lower.startsWith("học kỳ hè") || lower.startsWith("hè")) {
        term = term || "HK hè";
        year = year || rawSem.replace(/^(hk\s*hè|học\s*kỳ\s*hè|hè)/i, "").trim();
      } else {
        const parts = rawSem.split(/\s+/);
        if (parts.length >= 2) {
          term = term || parts[0];
          year = year || parts.slice(1).join(" ");
        } else if (/\b(19|20)\d{2}\b/.test(rawSem)) {
          year = year || rawSem;
        } else {
          term = term || rawSem;
        }
      }
    }
  }

  // Trích năm bắt đầu (VD: "2026-2027" -> 2026)
  const yearMatch = (year || rawSem).match(/\b(19|20)\d{2}\b/);
  const startYear = yearMatch ? parseInt(yearMatch[0], 10) : 0;

  // Thứ tự thời gian trong cùng 1 năm học: HK1 (1) -> HK2 (2) -> HK hè / HK3 (3)
  const lowerTerm = term.toLowerCase();
  let termOrder = 0;
  if (
    lowerTerm.includes("hè") ||
    lowerTerm.includes("he") ||
    lowerTerm.includes("3") ||
    lowerTerm.includes("summer")
  ) {
    termOrder = 3;
  } else if (lowerTerm.includes("2") || lowerTerm.includes("ii")) {
    termOrder = 2;
  } else if (lowerTerm.includes("1") || lowerTerm.includes("i")) {
    termOrder = 1;
  }

  const sortKey = startYear > 0 ? startYear * 10 + termOrder : -1;

  return {
    year: year || "—",
    term: term || "—",
    startYear,
    termOrder,
    sortKey,
  };
}

/**
 * So sánh 2 học kỳ theo logic thời gian (HK1 -> HK2 -> HK hè trong từng năm học).
 * Mặc định newestFirst = true: học kỳ mới nhất xếp lên trên, "Chưa xếp kỳ" ở cuối cùng.
 */
export function compareSemesters(
  a: string | { semester?: string; academicYear?: string; term?: string },
  b: string | { semester?: string; academicYear?: string; term?: string },
  newestFirst = true
): number {
  const parsedA = parseSemesterParts(typeof a === "string" ? { semester: a } : a);
  const parsedB = parseSemesterParts(typeof b === "string" ? { semester: b } : b);

  if (parsedA.sortKey === -1 && parsedB.sortKey === -1) return 0;
  if (parsedA.sortKey === -1) return 1;
  if (parsedB.sortKey === -1) return -1;

  return newestFirst ? parsedB.sortKey - parsedA.sortKey : parsedA.sortKey - parsedB.sortKey;
}

/**
 * Kiểm tra xem một môn học có thuộc học kỳ/năm học trước HK1 2026-2027 hay không.
 * Các môn học thuộc các năm học trước (2024-2025, 2025-2026...) sẽ được xếp thành "Học xong".
 */
export function isPastSemester(semester?: string, academicYear?: string): boolean {
  // 1. Kiểm tra theo academicYear (dạng "2024-2025", "2025-2026", ...)
  if (academicYear) {
    const startYearMatch = academicYear.match(/\b(20\d{2})\b/);
    if (startYearMatch) {
      const startYear = parseInt(startYearMatch[1], 10);
      if (startYear < 2026) {
        return true; // Năm học trước 2026-2027
      }
    }
  }

  // 2. Kiểm tra theo chuỗi semester (dạng "HK1 2024-2025", "HK2 2025-2026", "HK hè 2024-2025", ...)
  if (semester) {
    const raw = semester.trim();
    if (!raw || raw === "Chưa xếp kỳ") return false;

    // Trích xuất năm bắt đầu từ chuỗi semester
    const match = raw.match(/\b(20\d{2})\b/);
    if (match) {
      const year = parseInt(match[1], 10);
      if (year < 2026) {
        return true; // Học kỳ thuộc các năm trước 2026
      }
    }
  }

  return false;
}

/**
 * Kiểm tra xem môn học đã hoàn thành (Học xong) hay chưa
 */
export function isSubjectCompleted(subject: {
  isCompleted?: boolean;
  semester?: string;
  academicYear?: string;
  endDate?: string;
  attendedCount?: number;
  totalWeeks?: number;
}): boolean {
  // Cờ isCompleted thủ công hoặc đã đánh dấu
  if (subject.isCompleted) return true;

  // Thuộc các học kỳ / năm học trước HK1 2026-2027
  if (isPastSemester(subject.semester, subject.academicYear)) return true;

  // Đã điểm danh đủ số buổi
  if (
    subject.attendedCount !== undefined &&
    subject.totalWeeks !== undefined &&
    subject.totalWeeks > 0 &&
    subject.attendedCount >= subject.totalWeeks
  ) {
    return true;
  }

  // Đã qua ngày kết thúc môn
  if (subject.endDate && !isNaN(new Date(subject.endDate).getTime())) {
    if (new Date(subject.endDate).getTime() < new Date().setHours(0, 0, 0, 0)) {
      return true;
    }
  }

  return false;
}
