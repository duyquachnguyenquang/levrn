export type SubjectCategory =
  | "Môn đại cương"
  | "Môn chuyên ngành"
  | "Môn tự chọn"
  | "Ngoại ngữ và Tin học"
  | "Thể dục thể hình"
  | "Khác";

export const SUBJECT_CATEGORIES: SubjectCategory[] = [
  "Môn đại cương",
  "Môn chuyên ngành",
  "Môn tự chọn",
  "Ngoại ngữ và Tin học",
  "Thể dục thể hình",
  "Khác",
];

// Các phân loại môn điều kiện — không tính điểm vào GPA (dù có bao nhiêu tín chỉ)
export const NON_GPA_SUBJECT_CATEGORIES: SubjectCategory[] = [
  "Ngoại ngữ và Tin học",
  "Thể dục thể hình",
  "Khác",
];

export const DEFAULT_CATEGORY_COLORS: Record<SubjectCategory, string> = {
  "Môn đại cương": "#3B82F6",       // Blue
  "Môn chuyên ngành": "#7D39EB",     // LEVRN Brand Violet
  "Môn tự chọn": "#F59E0B",         // Amber
  "Ngoại ngữ và Tin học": "#06B6D4", // Cyan
  "Thể dục thể hình": "#10B981",     // Emerald
  "Khác": "#EC4899",                 // Vivid Pink
};

export const ACADEMIC_TERMS = ["HK1", "HK2", "HK hè"] as const;
export type AcademicTerm = (typeof ACADEMIC_TERMS)[number];

// Các thứ trong tuần dùng cho lịch học (0: CN, 1: T2, ..., 6: T7 theo getDay() của JS)
export const WEEKDAYS = [
  { value: 1, label: "T2", fullLabel: "Thứ Hai" },
  { value: 2, label: "T3", fullLabel: "Thứ Ba" },
  { value: 3, label: "T4", fullLabel: "Thứ Tư" },
  { value: 4, label: "T5", fullLabel: "Thứ Năm" },
  { value: 5, label: "T6", fullLabel: "Thứ Sáu" },
  { value: 6, label: "T7", fullLabel: "Thứ Bảy" },
  { value: 0, label: "CN", fullLabel: "Chủ Nhật" },
] as const;

// Khung lịch học cố định hàng tuần (hỗ trợ 1, 2 hoặc nhiều ca/tuần với ca/phòng/cơ sở & phạm vi tuần riêng)
export interface WeeklyScheduleSlot {
  id: string;
  dayOfWeek: number;       // 0: CN, 1: T2, ..., 6: T7
  startTime?: string;      // VD: "06:45"
  endTime?: string;        // VD: "09:15"
  room?: string;           // Phòng học riêng cho buổi này (VD: "B.304")
  campus?: string;         // Cơ sở riêng cho buổi này (VD: "Cơ sở 1")
  mapUrl?: string;         // Link Google Maps cơ sở
  fromWeek?: number;       // Áp dụng từ tuần thứ mấy (1-based, bỏ trống = từ tuần 1)
  toWeek?: number;         // Áp dụng đến tuần thứ mấy (1-based, bỏ trống = đến hết khóa)
}

// Loại điều chỉnh / ngoại lệ lịch học ngoài khung cố định hàng tuần
export type ScheduleExceptionType = "reschedule" | "extra" | "cancel";

// Một ca học được chỉnh sửa ngoài khung cố định (đổi ngày/ca/phòng, học bù/tăng cường, hoặc nghỉ buổi)
export interface ScheduleException {
  id: string;
  type: ScheduleExceptionType;
  originalDate?: string;   // YYYY-MM-DD: Ngày gốc bị dời/đổi hoặc bị nghỉ (dùng cho 'reschedule' & 'cancel')
  date: string;            // YYYY-MM-DD: Ngày học mới ('extra' | 'reschedule'), hoặc trùng originalDate ('cancel')
  startTime?: string;      // Giờ bắt đầu mới (VD: "12:10")
  endTime?: string;        // Giờ kết thúc mới (VD: "14:40")
  room?: string;           // Phòng học mới
  campus?: string;         // Cơ sở mới
  mapUrl?: string;         // Link Google Maps mới
  note?: string;           // Ghi chú ngắn (VD: "Học bù", "Đổi phòng", "Nghỉ lễ")
}

/**
 * Định nghĩa kiểu dữ liệu cho môn học (Subject) trong ứng dụng LEVRN
 */
export interface Subject {
  id: string;              // UUID duy nhất cho môn học
  code: string;            // Mã môn (ví dụ: MAT, CS101, ENG)
  name: string;            // Tên môn học
  academicYear?: string;   // Năm học (ví dụ: "2024-2025")
  term?: AcademicTerm;     // Kỳ học ("HK1" | "HK2" | "HK hè")
  semester: string;        // Ví dụ: "HK1 2024-2025" (tương thích ngược)
  credits?: number;        // Tín chỉ (tuỳ chọn)
  category?: SubjectCategory; // Phân loại môn học
  color: string;           // Màu đại diện (đồng bộ theo phân loại)
  courseUrl?: string;      // Link dẫn tới trang LMS của trường
  driveUrl?: string;       // Link Google Drive môn học
  startDate?: string;      // Ngày bắt đầu (YYYY-MM-DD)
  totalWeeks?: number;     // Số tuần học (mặc định 15)
  endDate?: string;        // Ngày kết thúc (YYYY-MM-DD)
  scheduleDays?: number[]; // Các thứ học trong tuần (1..6, 0: CN) - đồng bộ ngược từ weeklySlots
  startTime?: string;      // Giờ bắt đầu học (VD: "08:00") - đồng bộ ngược từ weeklySlots[0]
  endTime?: string;        // Giờ kết thúc học (VD: "10:30") - đồng bộ ngược từ weeklySlots[0]
  room?: string;           // Phòng học (VD: "B.304") - đồng bộ ngược từ weeklySlots[0]
  campus?: string;         // Cơ sở (VD: "Cơ sở 1") - đồng bộ ngược từ weeklySlots[0]
  mapUrl?: string;         // Đường dẫn Google Maps của cơ sở
  weeklySlots?: WeeklyScheduleSlot[];        // Lịch cố định hàng tuần (hỗ trợ 1, 2+ buổi/tuần khác ca/phòng)
  scheduleExceptions?: ScheduleException[];  // Các ca điều chỉnh ngoài khung cố định (đổi lịch, học bù, nghỉ)
  createdAt: string;       // Thời điểm tạo môn học (ISO string)
  
  // Dữ liệu cũ (tuỳ chọn giữ tương thích ngược)
  instructor?: string;     // Giảng viên phụ trách
  targetHours?: number;    // Số giờ học mục tiêu
  note?: string;           // Ghi chú thêm
  googleEventId?: string;  // ID sự kiện đồng bộ trên Google Calendar
  syncToGoogle?: boolean;  // Cho phép đồng bộ môn này lên Google Calendar (mặc định true)
  isCompleted?: boolean;   // Đã hoàn thành hoặc kết thúc thời gian học (Môn cũ)
}

export interface GoogleCalendarIntegration {
  id: string;
  userId?: string;
  email?: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiry?: string;
  calendarId?: string; // ID của lịch con "LEVRN - Lịch học"
  isSyncEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Kiểu dữ liệu cho form tạo mới hoặc chỉnh sửa môn học
 */
export type SubjectFormData = Omit<Subject, "id" | "createdAt">;

// ============================================================================
// KẾ HOẠCH HỌC TẬP (STUDY PLAN / STRATEGY / TASKS)
// ============================================================================

export type StudyPlanClassification =
  | "theory"    // Tự học lý thuyết
  | "quiz"      // Trắc nghiệm
  | "exercise"  // Bài tập
  | "review";   // Kiểm tra

export interface ClassificationMeta {
  key: StudyPlanClassification;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  borderColor: string;
  iconName: string;
  description: string;
}

export const STUDY_CLASSIFICATIONS: Record<StudyPlanClassification, ClassificationMeta> = {
  theory: {
    key: "theory",
    label: "Tự học lý thuyết",
    shortLabel: "Lý thuyết",
    color: "#3B82F6", // Blue
    bgColor: "rgba(59, 130, 246, 0.15)",
    borderColor: "rgba(59, 130, 246, 0.35)",
    iconName: "BookOpen",
    description: "Nắm vững khái niệm, định lý, công thức và cấu trúc bài học.",
  },
  quiz: {
    key: "quiz",
    label: "Trắc nghiệm",
    shortLabel: "Trắc nghiệm",
    color: "#F59E0B", // Amber
    bgColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "rgba(245, 158, 11, 0.35)",
    iconName: "HelpCircle",
    description: "Luyện giải các bộ câu hỏi trắc nghiệm, rèn phản xạ và ghi nhớ.",
  },
  exercise: {
    key: "exercise",
    label: "Bài tập",
    shortLabel: "Bài tập",
    color: "#7D39EB", // Violet brand
    bgColor: "rgba(125, 57, 235, 0.15)",
    borderColor: "rgba(125, 57, 235, 0.35)",
    iconName: "Code2",
    description: "Giải bài tập đồ án, coding lab, bài tập tuần và các case study.",
  },
  review: {
    key: "review",
    label: "Kiểm tra",
    shortLabel: "Kiểm tra",
    color: "#EC4899", // Pink
    bgColor: "rgba(236, 72, 153, 0.15)",
    borderColor: "rgba(236, 72, 153, 0.35)",
    iconName: "CheckCircle2",
    description: "Kiểm tra giữa kỳ / cuối kỳ, đánh giá và giải đề thi mẫu.",
  },
};

export function normalizeStudyClassification(value?: string): StudyPlanClassification {
  if (value === "theory" || value === "quiz" || value === "exercise" || value === "review") {
    return value;
  }
  return "theory";
}

export type StudyPriority = "low" | "medium" | "high" | "urgent";

export const STUDY_PRIORITIES: Record<
  StudyPriority,
  { label: string; color: string; badgeClass: string }
> = {
  low: {
    label: "Thấp",
    color: "#64748B",
    badgeClass: "bg-slate-500/15 text-slate-500 border-slate-500/30",
  },
  medium: {
    label: "Bình thường",
    color: "#3B82F6",
    badgeClass: "bg-blue-500/15 text-blue-500 border-blue-500/30",
  },
  high: {
    label: "Quan trọng",
    color: "#F59E0B",
    badgeClass: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  },
  urgent: {
    label: "Khẩn cấp",
    color: "#EF4444",
    badgeClass: "bg-red-500/15 text-red-500 border-red-500/30",
  },
};

export type StudyTaskStatus = "todo" | "in_progress" | "completed";

export interface StudyTimeblock {
  startTime: string; // VD: "08:30"
  endTime: string;   // VD: "10:00"
  durationMinutes?: number; // Tự động tính hoặc người dùng đặt
}

export interface TaskChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskSubtaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskMaterialItem {
  id: string;
  title: string;
  url: string;
}

export interface TaskQuizQuestion {
  id: string;
  question: string;
  options: string[];       // 2..6 lựa chọn (A, B, C, D...)
  correctIndex: number;    // 0-based index của đáp án đúng
  explanation?: string;    // Giải thích đáp án (tuỳ chọn)
}

export type TaskQuizMode = "practice" | "exam";

export interface TaskQuizAttempt {
  id: string;
  mode: TaskQuizMode;
  totalQuestions: number;
  correctCount: number;
  score10: number;         // Thang điểm 10 (làm tròn 2 chữ số thập phân)
  percentage: number;      // 0..100
  durationSeconds: number; // Thời gian làm bài thực tế (giây)
  wrongQuestionIds: string[];
  completedAt: string;     // ISO timestamp
}

export interface StudyTask {
  id: string;
  subjectId: string;
  semester?: string; // Học kỳ (VD: "HK1 2024-2025")
  title: string;
  classification: StudyPlanClassification;
  status: StudyTaskStatus;
  durationMinutes: number; // Số phút dự kiến (VD: 45, 60, 90)
  subtasks?: TaskSubtaskItem[]; // Sub-task
  materials?: TaskMaterialItem[]; // Tài liệu (nhiều link)
  submissionUrl?: string; // Link nộp bài
  deadline?: string; // Hạn chót (YYYY-MM-DDTHH:mm)
  date: string; // YYYY-MM-DD
  completedAt?: string;
  createdAt: string;

  // Bộ câu hỏi trắc nghiệm & lịch sử ôn tập (cho phân loại Trắc nghiệm / Kiểm tra)
  quizQuestions?: TaskQuizQuestion[];
  quizAttempts?: TaskQuizAttempt[];

  // Tương thích ngược (tuỳ chọn)
  description?: string;
  priority?: StudyPriority;
  timeblock?: StudyTimeblock;
  notes?: string;
  checklist?: TaskChecklistItem[];
}

export type StudyTaskFormData = Omit<StudyTask, "id" | "createdAt" | "completedAt">;

export interface SubjectStudyStrategy {
  subjectId: string;
  weeklyTargetHours: number;
  focusTopics: string[];
  recommendedMethods: StudyPlanClassification[];
  notes?: string;
}

// ============================================================================
// QUẢN LÝ ĐIỂM SỐ & GPA (GRADE MANAGEMENT)
// ============================================================================

/**
 * Chế độ chấm điểm môn học:
 * - 'final_only': Nhập trực tiếp điểm tổng kết (Môn cũ của sinh viên năm 1, năm 2)
 * - 'components': Chia nhỏ theo các đầu điểm thành phần có tỷ trọng % (Môn đang học)
 */
export type GradingMethod = "final_only" | "components";

/**
 * Thang điểm chữ chuẩn Bộ GD&ĐT Việt Nam
 */
export type LetterGrade = "A" | "B+" | "B" | "C+" | "C" | "D+" | "D" | "F" | "--";

/**
 * Cấu hình liên kết cột điểm thành phần với hệ thống Điểm danh & Phát biểu
 */
export interface AttendanceGradeLinkConfig {
  enabled: boolean;
  maxAttendancePoints: number;       // Mặc định 10 (full cột); đặt 7, 8... cho môn chia phần
  deductionMode: "proportional" | "fixed";
  fixedDeductionPerAbsence?: number; // Số điểm trừ mỗi buổi vắng khi deductionMode === "fixed" (VD: 1, 2)
  excusedWeight?: number;            // Trọng số vắng có phép: 0 (không trừ), 0.5 (nửa buổi), 1 (như vắng)
  participationCount?: number;       // Số lần phát biểu đã ghi nhận
  pointsPerParticipation?: number;   // Điểm cộng mỗi lần phát biểu (mặc định 0.5)
}

/**
 * Thành phần điểm (cột điểm) trong một môn học
 */
export interface GradeComponent {
  id: string;              // Mã định danh cột điểm
  name: string;            // Tên cột điểm: Chuyên cần, Giữa kỳ, Báo cáo, Cuối kỳ...
  weight: number;          // Tỷ trọng % (VD: 10, 20, 50)
  score?: number | null;   // Điểm số đạt được (thang 10, VD: 8.5)
  maxScore?: number;       // Điểm tối đa (mặc định 10)
  note?: string;           // Ghi chú thêm
  attendanceLink?: AttendanceGradeLinkConfig; // Liên kết tự động với Điểm danh & Phát biểu
}

/**
 * Dữ liệu điểm số của một môn học (Course Grade)
 */
export interface CourseGrade {
  id: string;                  // UUID duy nhất
  subjectId?: string;          // Khóa ngoại liên kết tới Subject (nếu có)
  subjectCode: string;         // Mã môn: MAT101, CS102, ENG...
  subjectName: string;         // Tên môn học
  category?: SubjectCategory;  // Phân loại môn học (đồng bộ từ subjects, dùng để loại trừ môn điều kiện khỏi GPA)
  credits: number;             // Số tín chỉ (VD: 2, 3, 4)
  semester: string;            // Học kỳ: "HK1 2022-2023", "HK1 2024-2025"
  academicYear?: string;       // Năm học: "2024-2025"
  term?: AcademicTerm;         // Kỳ: "HK1" | "HK2" | "HK hè"
  gradingMethod: GradingMethod;// 'final_only' hoặc 'components'
  finalScore: number | null;   // Điểm tổng kết hệ 10 (0 - 10)
  components: GradeComponent[];// Danh sách thành phần điểm kèm tỷ trọng
  targetScore?: number | null; // Điểm mục tiêu mong muốn (hệ 10)
  notes?: string;              // Ghi chú
  createdAt: string;           // Thời điểm tạo
  updatedAt?: string;          // Thời điểm cập nhật
}

/**
 * Dữ liệu form tạo/sửa môn học trong bảng điểm
 */
export type CourseGradeFormData = Omit<CourseGrade, "id" | "createdAt" | "updatedAt">;

/**
 * Thống kê GPA theo từng học kỳ
 */
export interface SemesterGPASummary {
  semester: string;            // Tên học kỳ (VD: "HK1 2024-2025")
  academicYear?: string;
  term?: string;
  totalCourses: number;        // Tổng số môn
  totalCredits: number;        // Tổng tín chỉ đăng ký
  earnedCredits: number;       // Số tín chỉ đạt (Điểm >= 4.0 / D)
  gpa10: number;               // Điểm trung bình hệ 10 (có trọng số tín chỉ)
  gpa4: number;                // Điểm trung bình hệ 4 (có trọng số tín chỉ)
  letterGrade: LetterGrade;    // Điểm chữ đại diện
  academicStanding: string;    // Xếp loại học lực (Xuất sắc, Giỏi, Khá...)
  courses: CourseGrade[];      // Danh sách các môn trong học kỳ
}

/**
 * Thống kê GPA tích lũy toàn khóa
 */
export interface CumulativeGPASummary {
  totalCourses: number;        // Tổng số môn toàn khóa
  totalCredits: number;        // Tổng số tín chỉ toàn khóa
  earnedCredits: number;       // Số tín chỉ đạt
  cumulativeGPA10: number;     // Điểm GPA tích lũy hệ 10
  cumulativeGPA4: number;      // Điểm GPA tích lũy hệ 4
  letterGrade: LetterGrade;    // Điểm chữ tương ứng
  academicStanding: string;    // Xếp loại học lực tốt nghiệp dự kiến
  semesters: SemesterGPASummary[]; // Thống kê chi tiết theo từng kỳ
}

// ============================================================================
// PHIÊN HỌC TẬP, POMODORO, FLASHCARD & TRẮC NGHIỆM (STUDY SESSIONS)
// ============================================================================

export type PomodoroMode = "focus" | "short_break" | "long_break";

export interface StudySession {
  id: string;
  subjectId?: string;
  durationMinutes: number;
  mode: PomodoroMode;
  notes?: string;
  createdAt: string;
}

export interface Flashcard {
  id: string;
  subjectId: string;
  deckName: string;
  front: string;          // Khái niệm, thuật ngữ hoặc câu hỏi
  back: string;           // Định nghĩa, câu trả lời, công thức
  hint?: string;          // Gợi ý
  difficulty?: "easy" | "medium" | "hard";
  reviewCount: number;
  isMastered: boolean;
  createdAt: string;
}

export type FlashcardFormData = Omit<Flashcard, "id" | "reviewCount" | "isMastered" | "createdAt">;

export interface QuizQuestion {
  id: string;
  subjectId: string;
  topic?: string;
  question: string;
  options: string[];      // Danh sách các đáp án A, B, C, D
  correctIndex: number;   // Index đáp án đúng (0, 1, 2, 3)
  explanation?: string;   // Giải thích chi tiết đáp án
  createdAt: string;
}

export type QuizQuestionFormData = Omit<QuizQuestion, "id" | "createdAt">;

// ============================================================================
// ĐIỂM DANH & QUẢN LÝ CHUYÊN CẦN (ATTENDANCE MANAGEMENT)
// ============================================================================

export type AttendanceStatus = "present" | "late" | "excused" | "absent" | "upcoming";

export interface AttendanceStatusMeta {
  key: AttendanceStatus;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  badgeClass: string;
  description: string;
}

export const ATTENDANCE_STATUS_MAP: Record<AttendanceStatus, AttendanceStatusMeta> = {
  present: {
    key: "present",
    label: "Có mặt",
    shortLabel: "Có mặt",
    color: "#10B981", // Emerald
    bgColor: "rgba(16, 185, 129, 0.15)",
    badgeClass: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
    description: "Tham dự đầy đủ đúng giờ",
  },
  late: {
    key: "late",
    label: "Đi trễ",
    shortLabel: "Trễ",
    color: "#F59E0B", // Amber
    bgColor: "rgba(245, 158, 11, 0.15)",
    badgeClass: "bg-amber-500/15 text-amber-500 border-amber-500/30",
    description: "Đến lớp trễ sau giờ bắt đầu",
  },
  excused: {
    key: "excused",
    label: "Vắng có phép",
    shortLabel: "Nghỉ phép",
    color: "#3B82F6", // Blue
    bgColor: "rgba(59, 130, 246, 0.15)",
    badgeClass: "bg-blue-500/15 text-blue-500 border-blue-500/30",
    description: "Nghỉ học có đơn xin phép",
  },
  absent: {
    key: "absent",
    label: "Vắng không phép",
    shortLabel: "Vắng",
    color: "#EF4444", // Red
    bgColor: "rgba(239, 68, 68, 0.15)",
    badgeClass: "bg-red-500/15 text-red-500 border-red-500/30",
    description: "Nghỉ học không báo trước (tính vào cấm thi)",
  },
  upcoming: {
    key: "upcoming",
    label: "Chưa diễn ra",
    shortLabel: "Sắp tới",
    color: "#71717A", // Zinc
    bgColor: "rgba(113, 113, 122, 0.15)",
    badgeClass: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
    description: "Buổi học trong tương lai",
  },
};

export interface AttendanceRecord {
  id: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  sessionNumber: number;      // Buổi thứ mấy (1, 2, ..., totalWeeks)
  date: string;               // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  room?: string;
  status: AttendanceStatus;
  notes?: string;
  checkinTime?: string;       // Thời gian thực tế điểm danh (ISO string hoặc HH:mm:ss)
  createdAt: string;
  updatedAt?: string;
}

export type AttendanceRecordFormData = Omit<AttendanceRecord, "id" | "createdAt" | "updatedAt">;

export interface SubjectAttendanceSummary {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  color: string;
  semester: string;
  totalWeeks: number;
  totalRecorded: number;      // Đã học (present + late + excused + absent)
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  totalAbsences: number;      // absentCount + excusedCount
  attendanceRate: number;     // % chuyên cần = (present + late) / totalRecorded * 100
  maxAllowedAbsences: number; // Thường là 20% tổng số buổi (VD: 3 buổi trên 15 tuần)
  remainingAllowedAbsences: number; // Số buổi còn lại được phép nghỉ trước khi cấm thi
  isAtRisk: boolean;          // Cận kề nguy cơ cấm thi (còn 1 buổi là bị cấm)
  isBarredFromExam: boolean;  // Đã vượt quá 20% vắng -> Bị cấm thi!
  records: AttendanceRecord[];
}

// ============================================================================
// QUẢN LÝ NHÓM & ĐỒ ÁN HỌC PHẦN (GROUP / TEAM MANAGEMENT)
// ============================================================================

export type GroupMemberRole = "leader" | "member" | "secretary";

export interface GroupMember {
  id: string;
  name: string;
  studentId?: string;         // Mã số sinh viên
  role: GroupMemberRole;
  contributionScore?: number; // Đánh giá đóng góp (0 - 100%)
  avatarColor?: string;
  isCurrentUser?: boolean;    // Đánh dấu thành viên là chính người dùng hiện tại
}

export type GroupTaskStatus = "todo" | "in_progress" | "review" | "done";
export type GroupTaskPriority = "low" | "medium" | "high" | "urgent";

export interface GroupTask {
  id: string;
  groupId: string;
  title: string;
  description?: string;
  assigneeMemberId?: string; // ID của thành viên phụ trách (tương thích ngược)
  assigneeName?: string;
  assigneeMemberIds?: string[]; // Danh sách nhiều thành viên phụ trách
  assigneeNames?: string[];
  status: GroupTaskStatus;
  priority: GroupTaskPriority;
  dueDate?: string;          // Hạn chót nhiệm vụ (YYYY-MM-DDTHH:mm hoặc YYYY-MM-DD)
  gradeComponentId?: string; // ID cột điểm liên kết trong Quản lý điểm số
  gradeComponentName?: string; // Tên cột điểm liên kết
  gradeWeight?: number;      // Trọng số %
  gradeScore?: number | null;// Điểm số đạt được
  createdAt: string;
}

export type GroupProjectStatus = "planning" | "in_progress" | "submitted" | "completed";

export interface GroupProject {
  id: string;
  name: string;              // Tên nhóm (VD: "Nhóm 01 - Đồ án tốt nghiệp")
  subjectId?: string;        // ID môn học liên kết
  subjectCode: string;       // Mã môn (VD: "SCM")
  subjectName: string;       // Tên môn học
  topic: string;             // Đề tài đồ án / bài tập lớn
  description?: string;
  semester?: string;
  status: GroupProjectStatus;
  deadline?: string;         // Hạn nộp đồ án (YYYY-MM-DDTHH:mm)
  driveUrl?: string;         // Thư mục tài liệu Google Drive
  repoUrl?: string;          // Repo Github / Figma / Canva
  meetingUrl?: string;       // Link họp nhóm Google Meet / Zoom
  chatUrl?: string;          // Link Zalo / Messenger / Discord nhóm
  // Gán trọng số điểm từ Quản lý điểm số
  gradeComponentId?: string; // ID cột điểm trong CourseGrade.components
  gradeComponentName?: string; // Tên cột điểm: VD "Báo cáo đồ án", "Giữa kỳ"...
  gradeWeight?: number;      // Trọng số % (VD: 30)
  gradeScore?: number | null;// Điểm số đạt được (Hệ 10: VD 8.5)
  members: GroupMember[];
  tasks: GroupTask[];
  createdAt: string;
  updatedAt?: string;
}

export type GroupProjectFormData = Omit<GroupProject, "id" | "createdAt" | "updatedAt">;

// ============================================================================
// HỆ THỐNG THÔNG BÁO & NHẮC NHỞ (NOTIFICATION CENTER & ALERTS)
// ============================================================================

export type NotificationType = "warning" | "info" | "success" | "deadline" | "attendance";
export type NotificationCategory = "attendance" | "groups" | "grades" | "system" | "schedule";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  category: NotificationCategory;
  read: boolean;
  link?: string;             // Đường dẫn điều hướng nhanh khi click (VD: "/attendance")
  createdAt: string;
}

export type AppNotificationFormData = Omit<AppNotification, "id" | "read" | "createdAt">;

// ============================================================================
// HOẠT ĐỘNG NGOÀI (NGHIÊN CỨU KHOA HỌC, CUỘC THI, CHỨNG CHỈ, DỰ ÁN...)
// ============================================================================

export type ExternalActivityCategory =
  | "research"    // Nghiên cứu khoa học
  | "competition" // Cuộc thi học thuật
  | "certificate" // Chứng chỉ
  | "project"     // Dự án cá nhân
  | "other";      // Khác

export type ExternalActivityStatus = "active" | "paused" | "completed";
export type ExternalTaskStatus = "todo" | "in_progress" | "done";
export type ExternalParticipationMode = "individual" | "group";

export interface ExternalActivityMember {
  id: string;
  name: string;
  studentId?: string;       // MSSV / ghi chú liên hệ ngắn (tuỳ chọn)
  role: GroupMemberRole;    // "leader" | "member" | "secretary"
  isCurrentUser?: boolean;  // Đánh dấu là chính người dùng hiện tại ("Tôi")
}

export const EXTERNAL_ACTIVITY_CATEGORIES: Record<
  ExternalActivityCategory,
  { key: ExternalActivityCategory; label: string; color: string; badgeClass: string }
> = {
  research: {
    key: "research",
    label: "Nghiên cứu",
    color: "#7D39EB",
    badgeClass: "bg-[#7D39EB]/15 text-[#7D39EB] border-[#7D39EB]/30",
  },
  competition: {
    key: "competition",
    label: "Cuộc thi",
    color: "#F59E0B",
    badgeClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  },
  certificate: {
    key: "certificate",
    label: "Chứng chỉ",
    color: "#06B6D4",
    badgeClass: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30",
  },
  project: {
    key: "project",
    label: "Dự án",
    color: "#10B981",
    badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  },
  other: {
    key: "other",
    label: "Khác",
    color: "#EC4899",
    badgeClass: "bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/30",
  },
};

export interface ExternalActivityTask {
  id: string;
  activityId: string;
  title: string;
  milestone?: string;       // Giai đoạn / Mốc (VD: "Đề cương", "Vòng loại", "Chung kết")
  deadline?: string;        // YYYY-MM-DD hoặc YYYY-MM-DDTHH:mm
  priority: StudyPriority;
  status: ExternalTaskStatus;
  assigneeMemberId?: string;
  assigneeName?: string;
  assigneeMemberIds?: string[];
  assigneeNames?: string[];
  materialUrl?: string;     // Link tài liệu
  submissionUrl?: string;   // Link nộp bài
  notes?: string;
  createdAt: string;
}

export interface ExternalCompetitionRound {
  id: string;
  name: string;             // VD: "Vòng 1", "Sơ loại", "Chung kết"
  deadline?: string;        // Thời gian tổ chức / Hạn chót nộp bài (ISO hoặc YYYY-MM-DDTHH:mm)
  completed?: boolean;      // Trạng thái hoàn thành (đồng bộ 2 chiều với Google Tasks)
  updatedAt?: string;       // ISO timestamp dùng cho Last-write-wins
}

export interface ExternalActivity {
  id: string;
  code: string;             // Mã ngắn hiển thị cố định w-14 (VD: "NCKH", "CASE", "IELTS")
  name: string;             // Tên hoạt động / cuộc thi / đề tài
  category: ExternalActivityCategory;
  participationMode?: ExternalParticipationMode; // "individual" (mặc định) | "group"
  status: ExternalActivityStatus;
  deadline?: string;        // Hạn chót tổng (hoặc tự đồng bộ từ vòng sắp tới gần nhất nếu là Cuộc thi)
  rounds?: ExternalCompetitionRound[]; // Danh sách các vòng thi (cho phân loại Cuộc thi)
  organizer?: string;       // GV hướng dẫn / Đơn vị tổ chức
  driveUrl?: string;        // Link Google Drive tài liệu
  referenceUrl?: string;    // Link thể lệ cuộc thi / cổng nộp bài
  notes?: string;
  members?: ExternalActivityMember[];
  tasks: ExternalActivityTask[];
  createdAt: string;
  updatedAt?: string;
}

export function sortCompetitionRounds(
  rounds?: ExternalCompetitionRound[]
): ExternalCompetitionRound[] {
  if (!Array.isArray(rounds) || rounds.length === 0) return [];
  return [...rounds].sort((a, b) => {
    const ta = a.deadline ? new Date(a.deadline).getTime() : Number.POSITIVE_INFINITY;
    const tb = b.deadline ? new Date(b.deadline).getTime() : Number.POSITIVE_INFINITY;
    const va = Number.isNaN(ta) ? Number.POSITIVE_INFINITY : ta;
    const vb = Number.isNaN(tb) ? Number.POSITIVE_INFINITY : tb;
    return va - vb;
  });
}

export function getCompetitionActiveRound(
  rounds?: ExternalCompetitionRound[]
): { round: ExternalCompetitionRound; isUpcoming: boolean; allPast: boolean } | null {
  const sorted = sortCompetitionRounds(rounds);
  if (sorted.length === 0) return null;

  const now = Date.now();
  const dated = sorted.filter((r) => {
    if (!r.deadline) return false;
    return !Number.isNaN(new Date(r.deadline).getTime());
  });

  if (dated.length === 0) {
    return { round: sorted[0], isUpcoming: false, allPast: false };
  }

  const upcoming = dated.find((r) => {
    if (r.completed) return false;
    const raw = r.deadline!;
    const ts = raw.includes("T")
      ? new Date(raw).getTime()
      : new Date(`${raw}T23:59:59`).getTime();
    return ts >= now;
  });

  if (upcoming) {
    return { round: upcoming, isUpcoming: true, allPast: false };
  }

  return { round: dated[dated.length - 1], isUpcoming: false, allPast: true };
}

export type ExternalActivityFormData = Omit<ExternalActivity, "id" | "createdAt" | "updatedAt">;


