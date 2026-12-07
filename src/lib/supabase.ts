import { createClient } from "@supabase/supabase-js";
import {
  Subject,
  SubjectFormData,
  CourseGrade,
  CourseGradeFormData,
  WeeklyScheduleSlot,
  ScheduleException,
} from "./types";
import { isPastSemester } from "./semesterUtils";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

/**
 * Khởi tạo Supabase Client
 */
export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Chuyển đổi dữ liệu từ Supabase (snake_case) sang Subject interface (camelCase)
 */
export function mapRowToSubject(row: any): Subject {
  let scheduleDays: number[] | undefined = undefined;
  let startTime: string | undefined = row.start_time || row.startTime || undefined;
  let endTime: string | undefined = row.end_time || row.endTime || undefined;
  let room: string | undefined = row.room || undefined;
  let campus: string | undefined = row.campus || undefined;
  let mapUrl: string | undefined = row.map_url || row.mapUrl || undefined;
  let imageUrl: string | undefined = row.image_url || row.imageUrl || undefined;
  let weeklySlots: WeeklyScheduleSlot[] | undefined = Array.isArray(row.weekly_slots)
    ? row.weekly_slots
    : Array.isArray(row.weeklySlots)
    ? row.weeklySlots
    : undefined;
  let scheduleExceptions: ScheduleException[] | undefined = Array.isArray(row.schedule_exceptions)
    ? row.schedule_exceptions
    : Array.isArray(row.scheduleExceptions)
    ? row.scheduleExceptions
    : undefined;

  if (Array.isArray(row.schedule_days)) {
    scheduleDays = row.schedule_days;
  } else if (Array.isArray(row.scheduleDays)) {
    scheduleDays = row.scheduleDays;
  }

  let syncToGoogle: boolean = row.sync_to_google !== undefined ? Boolean(row.sync_to_google) : true;

  // Đọc metadata mở rộng từ note nếu có
  if (typeof row.note === "string") {
    if (row.note.includes("levrn_meta:")) {
      try {
        const match = row.note.match(/levrn_meta:(\{.*?\})/);
        if (match) {
          const meta = JSON.parse(match[1]);
          if (meta.scheduleDays) scheduleDays = meta.scheduleDays;
          if (meta.startTime) startTime = meta.startTime;
          if (meta.endTime) endTime = meta.endTime;
          if (meta.room) room = meta.room;
          if (meta.campus) campus = meta.campus;
          if (meta.mapUrl) mapUrl = meta.mapUrl;
          if (meta.imageUrl) imageUrl = meta.imageUrl;
          if (meta.syncToGoogle !== undefined) syncToGoogle = Boolean(meta.syncToGoogle);
          if (!weeklySlots && Array.isArray(meta.weeklySlots)) weeklySlots = meta.weeklySlots;
          if (!scheduleExceptions && Array.isArray(meta.scheduleExceptions)) scheduleExceptions = meta.scheduleExceptions;
        }
      } catch {}
    } else if (row.note.includes("levrn_schedule:")) {
      try {
        const match = row.note.match(/levrn_schedule:(\[[0-9,]*\])/);
        if (match) {
          scheduleDays = JSON.parse(match[1]);
        }
      } catch {}
    }
  }

  const cleanNote = typeof row.note === "string"
    ? row.note.replace(/\s*levrn_meta:(\{.*?\})/g, "").replace(/\s*levrn_schedule:(\[[0-9,]*\])/g, "").trim() || undefined
    : (row.note ?? undefined);

  const academicYear = row.academic_year || row.academicYear || undefined;
  const semester = row.semester;
  const isPast = isPastSemester(semester, academicYear);
  const isCompleted = isPast ? true : Boolean(row.is_completed ?? row.isCompleted ?? false);

  return {
    id: row.id,
    code: row.code,
    name: row.name,
    semester: row.semester,
    academicYear,
    term: row.term || undefined,
    credits: row.credits ?? undefined,
    category: row.category || undefined,
    color: row.color || "#7D39EB",
    courseUrl: row.course_url || row.courseUrl || undefined,
    driveUrl: row.drive_url || row.driveUrl || undefined,
    imageUrl: imageUrl || row.image_url || row.imageUrl || undefined,
    startDate: row.start_date || row.startDate || undefined,
    endDate: row.end_date || row.endDate || undefined,
    totalWeeks: row.total_weeks ?? row.totalWeeks ?? undefined,
    scheduleDays,
    startTime,
    endTime,
    room,
    campus,
    mapUrl,
    weeklySlots,
    scheduleExceptions,
    instructor: row.instructor ?? undefined,
    targetHours: row.target_hours ?? row.targetHours ?? undefined,
    note: cleanNote,
    googleEventId: row.google_event_id || row.googleEventId || undefined,
    syncToGoogle,
    isCompleted,
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
  };
}

/**
 * Chuyển đổi dữ liệu SubjectFormData sang định dạng lưu trữ cơ sở dữ liệu Supabase
 */
export function mapSubjectToRow(data: Partial<SubjectFormData & { googleEventId?: string; isCompleted?: boolean }>) {
  const row: Record<string, any> = {};

  if (data.code !== undefined) row.code = data.code;
  if (data.name !== undefined) row.name = data.name;
  if (data.semester !== undefined) row.semester = data.semester;
  if (data.academicYear !== undefined) row.academic_year = data.academicYear || null;
  if (data.term !== undefined) row.term = data.term || null;
  if (data.credits !== undefined) row.credits = data.credits;
  if (data.category !== undefined) row.category = data.category;
  if (data.color !== undefined) row.color = data.color;
  if (data.courseUrl !== undefined) row.course_url = data.courseUrl || null;
  if (data.driveUrl !== undefined) row.drive_url = data.driveUrl || null;
  if (data.imageUrl !== undefined) row.image_url = data.imageUrl || null;
  if (data.startDate !== undefined) row.start_date = data.startDate || null;
  if (data.endDate !== undefined) row.end_date = data.endDate || null;
  if (data.totalWeeks !== undefined) row.total_weeks = data.totalWeeks ?? null;
  if (data.scheduleDays !== undefined) row.schedule_days = data.scheduleDays;
  if (data.startTime !== undefined) row.start_time = data.startTime || null;
  if (data.endTime !== undefined) row.end_time = data.endTime || null;
  if (data.room !== undefined) row.room = data.room || null;
  if (data.campus !== undefined) row.campus = data.campus || null;
  if (data.mapUrl !== undefined) row.map_url = data.mapUrl || null;
  if (data.weeklySlots !== undefined) row.weekly_slots = data.weeklySlots;
  if (data.scheduleExceptions !== undefined) row.schedule_exceptions = data.scheduleExceptions;
  if (data.googleEventId !== undefined) row.google_event_id = data.googleEventId || null;
  if (data.syncToGoogle !== undefined) row.sync_to_google = data.syncToGoogle;
  if (data.isCompleted !== undefined) {
    row.is_completed = data.isCompleted;
  } else if (isPastSemester(data.semester, data.academicYear)) {
    row.is_completed = true;
  }
  if (data.instructor !== undefined) row.instructor = data.instructor;
  if (data.targetHours !== undefined) row.target_hours = data.targetHours;
  
  let noteValue = data.note ?? "";
  const meta: Record<string, any> = {};
  if (data.scheduleDays && data.scheduleDays.length > 0) meta.scheduleDays = data.scheduleDays;
  if (data.startTime) meta.startTime = data.startTime;
  if (data.endTime) meta.endTime = data.endTime;
  if (data.room) meta.room = data.room;
  if (data.campus) meta.campus = data.campus;
  if (data.mapUrl) meta.mapUrl = data.mapUrl;
  if (data.imageUrl) meta.imageUrl = data.imageUrl;
  if (data.syncToGoogle !== undefined) meta.syncToGoogle = data.syncToGoogle;
  if (data.weeklySlots && data.weeklySlots.length > 0) meta.weeklySlots = data.weeklySlots;
  if (data.scheduleExceptions && data.scheduleExceptions.length > 0) meta.scheduleExceptions = data.scheduleExceptions;

  if (Object.keys(meta).length > 0) {
    const tag = `levrn_meta:${JSON.stringify(meta)}`;
    noteValue = noteValue ? `${noteValue} ${tag}` : tag;
  }
  if (noteValue) {
    row.note = noteValue;
  }

  return row;
}

/**
 * Chuyển đổi dữ liệu bảng course_grades từ Supabase sang CourseGrade interface
 */
export function mapRowToCourseGrade(row: any): CourseGrade {
  return {
    id: row.id,
    subjectId: row.subject_id || row.subjectId || undefined,
    subjectCode: row.subject_code || row.subjectCode || "",
    subjectName: row.subject_name || row.subjectName || "",
    credits: Number(row.credits) || 0,
    semester: row.semester || "",
    academicYear: row.academic_year || row.academicYear || undefined,
    term: row.term || undefined,
    gradingMethod: (row.grading_method || row.gradingMethod || "final_only") as any,
    finalScore: row.final_score !== null && row.final_score !== undefined ? Number(row.final_score) : null,
    components: Array.isArray(row.components) ? row.components : [],
    targetScore: row.target_score !== null && row.target_score !== undefined ? Number(row.target_score) : null,
    notes: row.notes || undefined,
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    updatedAt: row.updated_at || row.updatedAt || undefined,
  };
}

/**
 * Chuyển đổi CourseGradeFormData sang định dạng lưu trữ cơ sở dữ liệu Supabase
 */
export function mapCourseGradeToRow(data: Partial<CourseGradeFormData>) {
  const row: Record<string, any> = {};

  if (data.subjectId !== undefined) row.subject_id = data.subjectId || null;
  if (data.subjectCode !== undefined) row.subject_code = data.subjectCode;
  if (data.subjectName !== undefined) row.subject_name = data.subjectName;
  if (data.credits !== undefined) row.credits = data.credits;
  if (data.semester !== undefined) row.semester = data.semester;
  if (data.academicYear !== undefined) row.academic_year = data.academicYear || null;
  if (data.term !== undefined) row.term = data.term || null;
  if (data.gradingMethod !== undefined) row.grading_method = data.gradingMethod;
  if (data.finalScore !== undefined) row.final_score = data.finalScore !== null ? Number(data.finalScore) : null;
  if (data.components !== undefined) row.components = data.components;
  if (data.targetScore !== undefined) row.target_score = data.targetScore !== null ? Number(data.targetScore) : null;
  if (data.notes !== undefined) row.notes = data.notes || null;

  return row;
}

