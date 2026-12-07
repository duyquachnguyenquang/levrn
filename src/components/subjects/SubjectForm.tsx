"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Subject,
  SubjectFormData,
  SubjectCategory,
  SUBJECT_CATEGORIES,
  DEFAULT_CATEGORY_COLORS,
  ACADEMIC_TERMS,
  AcademicTerm,
  WEEKDAYS,
  WeeklyScheduleSlot,
  ScheduleException,
  ScheduleExceptionType,
} from "@/lib/types";
import {
  STUDY_SHIFTS,
  CAMPUSES,
  getShiftByTimes,
  formatShiftLabel,
  getCampusByName,
} from "@/lib/studyShifts";
import {
  getEffectiveWeeklySlots,
  getWeekdayLabel,
  formatDateShortVi,
} from "@/lib/scheduleUtils";
import { CURRENT_ACADEMIC_YEAR, CURRENT_TERM } from "@/lib/semesterUtils";
import {
  Sparkles,
  ExternalLink,
  Calendar,
  CheckCircle2,
  Info,
  BookOpen,
  Hash,
  GraduationCap,
  CalendarRange,
  Clock,
  Tag,
  Globe,
  Folder,
  Plus,
  Hourglass,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  MapPin,
  Image as ImageIcon,
  Pencil,
  Trash2,
  CalendarSync,
  CalendarDays,
  CalendarClock,
  CalendarPlus,
  CalendarX2,
  ArrowLeftRight,
  FileText,
  Check,
} from "lucide-react";
import { IMAGE_PRESETS, getSubjectCoverImage } from "@/lib/imagePresets";
import { ChangeCoverDialog } from "@/components/ui/change-cover-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Danh sách năm học gợi ý
const PRESET_ACADEMIC_YEARS = [
  "2023-2024",
  "2024-2025",
  "2025-2026",
  "2026-2027",
  "2027-2028",
  "2028-2029",
];

const CATEGORY_COLORS_STORAGE_KEY = "levrn_category_colors";

interface SubjectFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    data: SubjectFormData
  ) => Promise<{ success: boolean; error?: string }> | { success: boolean; error?: string };
  initialData?: Subject | null;
  mode: "create" | "edit";
  onDelete?: (id: string) => void;
  onUpdateSubject?: (id: string, updates: Partial<Subject>) => void;
}

// Tính ngày kết thúc dự kiến dựa vào ngày bắt đầu và số tuần
function computeEndDate(startStr: string, weeks: number): string {
  if (!startStr || isNaN(weeks) || weeks <= 0) return "";
  const d = new Date(startStr);
  if (isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + weeks * 7 - 1);
  return d.toISOString().split("T")[0];
}

// Định dạng hiển thị ngày tiếng Việt (DD/MM/YYYY)
function formatDateVi(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

/**
 * Component chọn ngày thông minh (Smart Date Picker) theo nhận diện thương hiệu LEVRN
 */
interface SmartDatePickerProps {
  id?: string;
  value: string;
  onChange: (val: string) => void;
}

function SmartDatePicker({ id, value, onChange }: SmartDatePickerProps) {
  const [open, setOpen] = useState(false);
  const initialDate = value ? new Date(value) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear() || new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(
    !isNaN(initialDate.getMonth()) ? initialDate.getMonth() : new Date().getMonth()
  );

  useEffect(() => {
    if (value) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
  }, [value]);

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.preventDefault();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const formattedMonth = String(viewMonth + 1).padStart(2, "0");
    const formattedDay = String(day).padStart(2, "0");
    onChange(`${viewYear}-${formattedMonth}-${formattedDay}`);
    setOpen(false);
  };

  const handleSelectToday = (e: React.MouseEvent) => {
    e.preventDefault();
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    onChange(`${y}-${m}-${d}`);
    setViewYear(y);
    setViewMonth(today.getMonth());
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onChange("");
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayIndex = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;

  const monthNames = [
    "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
    "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
  ];
  const dayNames = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  const today = new Date();
  const isCurrentMonthToday = today.getFullYear() === viewYear && today.getMonth() === viewMonth;
  const todayDate = today.getDate();

  const selectedDateObj = value ? new Date(value) : null;
  const isSelectedMonth = selectedDateObj && selectedDateObj.getFullYear() === viewYear && selectedDateObj.getMonth() === viewMonth;
  const selectedDay = isSelectedMonth ? selectedDateObj.getDate() : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          className="flex h-10 w-full items-center justify-between rounded-md border border-border/80 bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#7D39EB] transition-all hover:border-[#7D39EB]/50"
        >
          <div className="flex items-center gap-2 truncate">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className={value ? "text-foreground font-semibold" : "text-muted-foreground"}>
              {value ? formatDateVi(value) : "Chọn ngày..."}
            </span>
          </div>
          {value ? (
            <span
              role="button"
              onClick={handleClear}
              className="p-1 hover:bg-muted rounded-sm text-muted-foreground hover:text-foreground transition-colors"
              title="Xóa ngày"
            >
              <X className="h-3 w-3" />
            </span>
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground opacity-50" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-3 rounded-lg border border-border/80 shadow-2xl bg-card text-foreground z-50">
        {/* Thanh điều hướng tháng/năm */}
        <div className="flex items-center justify-between pb-2 border-b border-border/60">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
            aria-label="Tháng trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-black tracking-tight">
            {monthNames[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
            aria-label="Tháng sau"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Thứ trong tuần */}
        <div className="grid grid-cols-7 gap-1 text-center py-2 text-[10px] font-bold text-muted-foreground">
          {dayNames.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        {/* Các ngày trong tháng */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div key={`empty-${i}`} className="h-7 w-7" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const isSelected = selectedDay === day;
            const isToday = isCurrentMonthToday && todayDate === day;
            return (
              <button
                key={day}
                type="button"
                onClick={() => handleSelectDay(day)}
                className={`h-7 w-7 rounded-md text-xs font-semibold flex items-center justify-center transition-all ${
                  isSelected
                    ? "bg-[#7D39EB] text-white shadow-sm font-bold"
                    : isToday
                    ? "border border-[#C6FF33] text-[#7D39EB] dark:text-[#C6FF33] font-bold hover:bg-muted"
                    : "hover:bg-muted text-foreground/90"
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Phím tắt chọn nhanh */}
        <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-border/60 text-[11px]">
          <button
            type="button"
            onClick={handleSelectToday}
            className="font-bold text-[#7D39EB] hover:underline"
          >
            Hôm nay
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="text-muted-foreground hover:text-destructive transition-colors"
            >
              Xóa chọn
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function SubjectForm({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  mode,
  onDelete,
  onUpdateSubject,
}: SubjectFormProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showCoverDialog, setShowCoverDialog] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [academicYear, setAcademicYear] = useState(CURRENT_ACADEMIC_YEAR);
  const [term, setTerm] = useState<AcademicTerm>(CURRENT_TERM);
  const [credits, setCredits] = useState<string>("");
  
  // Phân loại và màu theo phân loại
  const [category, setCategory] = useState<SubjectCategory>("Môn chuyên ngành");
  const [categoryColors, setCategoryColors] = useState<Record<SubjectCategory, string>>(DEFAULT_CATEGORY_COLORS);

  // Link Course và Google Drive & Ảnh bìa
  const [courseUrl, setCourseUrl] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [previewError, setPreviewError] = useState(false);
  const [driveHelpNotice, setDriveHelpNotice] = useState<string | null>(null);

  // Lịch học
  const [startDate, setStartDate] = useState("");
  const [totalWeeks, setTotalWeeks] = useState<string>("15");
  const [weeklySlots, setWeeklySlots] = useState<WeeklyScheduleSlot[]>([]);
  const [customShiftSlotIds, setCustomShiftSlotIds] = useState<Record<string, boolean>>({});
  const [scheduleExceptions, setScheduleExceptions] = useState<ScheduleException[]>([]);

  // Form inline thêm / sửa ngoại lệ lịch học
  const [exceptionEditorOpen, setExceptionEditorOpen] = useState(false);
  const [editingExceptionId, setEditingExceptionId] = useState<string | null>(null);
  const [exType, setExType] = useState<ScheduleExceptionType>("reschedule");
  const [exOriginalDate, setExOriginalDate] = useState("");
  const [exDate, setExDate] = useState("");
  const [exStartTime, setExStartTime] = useState("");
  const [exEndTime, setExEndTime] = useState("");
  const [exCustomShift, setExCustomShift] = useState(false);
  const [exRoom, setExRoom] = useState("");
  const [exCampus, setExCampus] = useState("");
  const [exMapUrl, setExMapUrl] = useState("");
  const [exNote, setExNote] = useState("");

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [syncToGoogle, setSyncToGoogle] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(mode === "create");

  // Tải bảng màu phân loại từ localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CATEGORY_COLORS_STORAGE_KEY);
      if (saved) {
        setCategoryColors({ ...DEFAULT_CATEGORY_COLORS, ...JSON.parse(saved) });
      }
    } catch {
      // ignore
    }
  }, []);

  // Cập nhật màu cho phân loại
  const handleCategoryColorChange = (newColor: string) => {
    const updated = { ...categoryColors, [category]: newColor };
    setCategoryColors(updated);
    try {
      localStorage.setItem(CATEGORY_COLORS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  // Khởi tạo dữ liệu form khi mở hoặc chuyển mode
  useEffect(() => {
    setIsEditing(mode === "create");
    if (initialData && mode === "edit") {
      setCode(initialData.code);
      setName(initialData.name);
      
      // Tách học kỳ thành Năm học và Kỳ học
      if (initialData.academicYear && initialData.term) {
        setAcademicYear(initialData.academicYear);
        setTerm(initialData.term);
      } else if (initialData.semester) {
        const parts = initialData.semester.split(" ");
        if (parts.length >= 2) {
          const possibleTerm = parts[0] as AcademicTerm;
          if (ACADEMIC_TERMS.includes(possibleTerm)) {
            setTerm(possibleTerm);
            setAcademicYear(parts.slice(1).join(" "));
          } else {
            setAcademicYear(initialData.semester);
          }
        } else {
          setAcademicYear(initialData.semester);
        }
      } else {
        setAcademicYear(CURRENT_ACADEMIC_YEAR);
        setTerm(CURRENT_TERM);
      }

      setCredits(
        initialData.credits !== undefined && initialData.credits !== null
          ? String(initialData.credits)
          : ""
      );
      setCategory(initialData.category || "Môn chuyên ngành");
      setCourseUrl(initialData.courseUrl || "");
      setDriveUrl(initialData.driveUrl || "");
      setImageUrl(initialData.imageUrl || "");
      setPreviewError(false);
      setStartDate(initialData.startDate || "");
      setTotalWeeks(initialData.totalWeeks ? String(initialData.totalWeeks) : "15");
      const loadedSlots = getEffectiveWeeklySlots(initialData).map((slot, idx) => {
        const matchedCampus = getCampusByName(slot.campus) || getCampusByName(slot.mapUrl);
        return {
          ...slot,
          id: slot.id || `slot-${Date.now()}-${idx}`,
          campus: matchedCampus ? matchedCampus.name : (slot.campus || ""),
          mapUrl: matchedCampus ? matchedCampus.mapUrl : (slot.mapUrl || ""),
        };
      });
      setWeeklySlots(
        loadedSlots.length > 0
          ? loadedSlots
          : [
              {
                id: `slot-${Date.now()}-0`,
                dayOfWeek: initialData.startDate ? new Date(initialData.startDate).getDay() : 1,
                startTime: initialData.startTime || "",
                endTime: initialData.endTime || "",
                room: initialData.room || "",
                campus: initialData.campus || "",
                mapUrl: initialData.mapUrl || "",
              },
            ]
      );
      const customMap: Record<string, boolean> = {};
      loadedSlots.forEach((s) => {
        if (s.startTime && !getShiftByTimes(s.startTime, s.endTime)) {
          customMap[s.id] = true;
        }
      });
      setCustomShiftSlotIds(customMap);
      setScheduleExceptions(
        Array.isArray(initialData.scheduleExceptions)
          ? [...initialData.scheduleExceptions].sort((a, b) =>
              (a.date || a.originalDate || "").localeCompare(b.date || b.originalDate || "")
            )
          : []
      );
      setSyncToGoogle(initialData.syncToGoogle !== false);
    } else {
      setCode("");
      setName("");
      setAcademicYear(CURRENT_ACADEMIC_YEAR);
      setTerm(CURRENT_TERM);
      setCredits("");
      setCategory("Môn chuyên ngành");
      setCourseUrl("");
      setDriveUrl("");
      setImageUrl("");
      setPreviewError(false);
      setStartDate("");
      setTotalWeeks("15");
      setWeeklySlots([
        {
          id: `slot-${Date.now()}-0`,
          dayOfWeek: 1,
          startTime: "",
          endTime: "",
          room: "",
          campus: "",
          mapUrl: "",
        },
      ]);
      setCustomShiftSlotIds({});
      setScheduleExceptions([]);
      setSyncToGoogle(true);
    }
    setExceptionEditorOpen(false);
    setEditingExceptionId(null);
    setErrorMessage(null);
    setDriveHelpNotice(null);
  }, [initialData, mode, open]);

  // Xử lý khi đổi ngày bắt đầu: tự động gán thứ của buổi đầu tiên nếu chỉ có 1 buổi chưa cấu hình
  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (val) {
      const parts = val.split("-").map(Number);
      if (parts.length === 3) {
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        if (!isNaN(d.getTime())) {
          setWeeklySlots((prev) => {
            if (prev.length === 0) {
              return [
                {
                  id: `slot-${Date.now()}-0`,
                  dayOfWeek: d.getDay(),
                  startTime: "",
                  endTime: "",
                  room: "",
                  campus: "",
                  mapUrl: "",
                },
              ];
            }
            if (prev.length === 1 && !prev[0].startTime && !prev[0].room) {
              return [{ ...prev[0], dayOfWeek: d.getDay() }];
            }
            return prev;
          });
        }
      }
    }
  };

  // Thêm 1 buổi cố định mới trong tuần (hỗ trợ đẩy lên 2, 3+ buổi/tuần cực nhanh)
  const handleAddWeeklySlot = () => {
    setWeeklySlots((prev) => {
      const last = prev[prev.length - 1];
      const usedDays = new Set(prev.map((s) => s.dayOfWeek));
      const candidateOrder = [1, 2, 3, 4, 5, 6, 0];
      const nextDay =
        candidateOrder.find((d) => !usedDays.has(d)) ??
        (last ? (last.dayOfWeek + 2) % 7 : 1);

      return [
        ...prev,
        {
          id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          dayOfWeek: nextDay,
          startTime: last?.startTime || "",
          endTime: last?.endTime || "",
          room: last?.room || "",
          campus: last?.campus || "",
          mapUrl: last?.mapUrl || "",
        },
      ];
    });
  };

  const handleUpdateWeeklySlot = (
    slotId: string,
    updates: Partial<WeeklyScheduleSlot>
  ) => {
    setWeeklySlots((prev) =>
      prev.map((slot) => (slot.id === slotId ? { ...slot, ...updates } : slot))
    );
  };

  const handleRemoveWeeklySlot = (slotId: string) => {
    setWeeklySlots((prev) => prev.filter((slot) => slot.id !== slotId));
    setCustomShiftSlotIds((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  };

  const handleSlotShiftSelect = (slotId: string, value: string) => {
    if (value === "custom") {
      setCustomShiftSlotIds((prev) => ({ ...prev, [slotId]: true }));
      return;
    }
    setCustomShiftSlotIds((prev) => ({ ...prev, [slotId]: false }));
    const shift = STUDY_SHIFTS.find((s) => String(s.id) === value);
    if (shift) {
      handleUpdateWeeklySlot(slotId, {
        startTime: shift.startTime,
        endTime: shift.endTime,
      });
    } else {
      handleUpdateWeeklySlot(slotId, { startTime: "", endTime: "" });
    }
  };

  const handleSlotCampusSelect = (slotId: string, campusName: string) => {
    const matched = CAMPUSES.find((c) => c.name === campusName);
    handleUpdateWeeklySlot(slotId, {
      campus: campusName,
      mapUrl: matched ? matched.mapUrl : "",
    });
  };

  // Mở trình soạn thảo ngoại lệ theo loại (Đổi lịch / Học bù / Nghỉ buổi)
  const openNewExceptionEditor = (type: ScheduleExceptionType) => {
    const defaultSlot = weeklySlots[0];
    setEditingExceptionId(null);
    setExType(type);
    setExOriginalDate("");
    setExDate("");
    setExStartTime(type === "cancel" ? "" : defaultSlot?.startTime || "");
    setExEndTime(type === "cancel" ? "" : defaultSlot?.endTime || "");
    setExCustomShift(
      Boolean(
        type !== "cancel" &&
          defaultSlot?.startTime &&
          !getShiftByTimes(defaultSlot.startTime, defaultSlot.endTime)
      )
    );
    setExRoom(type === "cancel" ? "" : defaultSlot?.room || "");
    setExCampus(type === "cancel" ? "" : defaultSlot?.campus || "");
    setExMapUrl(type === "cancel" ? "" : defaultSlot?.mapUrl || "");
    setExNote("");
    setExceptionEditorOpen(true);
  };

  const openEditExceptionEditor = (ex: ScheduleException) => {
    setEditingExceptionId(ex.id);
    setExType(ex.type);
    setExOriginalDate(ex.originalDate || "");
    setExDate(ex.date || "");
    setExStartTime(ex.startTime || "");
    setExEndTime(ex.endTime || "");
    setExCustomShift(Boolean(ex.startTime && !getShiftByTimes(ex.startTime, ex.endTime)));
    setExRoom(ex.room || "");
    setExCampus(ex.campus || "");
    setExMapUrl(ex.mapUrl || "");
    setExNote(ex.note || "");
    setExceptionEditorOpen(true);
  };

  const handleExShiftSelect = (value: string) => {
    if (value === "custom") {
      setExCustomShift(true);
      return;
    }
    setExCustomShift(false);
    const shift = STUDY_SHIFTS.find((s) => String(s.id) === value);
    if (shift) {
      setExStartTime(shift.startTime);
      setExEndTime(shift.endTime);
    } else {
      setExStartTime("");
      setExEndTime("");
    }
  };

  const handleExCampusSelect = (campusName: string) => {
    setExCampus(campusName);
    const matched = CAMPUSES.find((c) => c.name === campusName);
    setExMapUrl(matched ? matched.mapUrl : "");
  };

  const handleSaveException = () => {
    setErrorMessage(null);
    if (exType === "cancel") {
      const target = exOriginalDate || exDate;
      if (!target) {
        setErrorMessage("Vui lòng chọn ngày nghỉ học.");
        return;
      }
      const item: ScheduleException = {
        id: editingExceptionId || `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: "cancel",
        originalDate: target,
        date: target,
        note: exNote.trim() || undefined,
      };
      setScheduleExceptions((prev) => {
        const next = editingExceptionId
          ? prev.map((e) => (e.id === editingExceptionId ? item : e))
          : [...prev, item];
        return next.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      });
      setExceptionEditorOpen(false);
      setEditingExceptionId(null);
      return;
    }

    if (exType === "reschedule" && !exOriginalDate) {
      setErrorMessage("Vui lòng chọn ngày học gốc bị thay đổi.");
      return;
    }
    const finalDate = exDate || exOriginalDate;
    if (!finalDate) {
      setErrorMessage("Vui lòng chọn ngày học.");
      return;
    }

    const item: ScheduleException = {
      id: editingExceptionId || `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: exType,
      originalDate: exType === "reschedule" ? exOriginalDate : undefined,
      date: finalDate,
      startTime: exStartTime.trim() || undefined,
      endTime: exEndTime.trim() || undefined,
      room: exRoom.trim() || undefined,
      campus: exCampus.trim() || undefined,
      mapUrl:
        exMapUrl.trim() ||
        (exCampus.trim()
          ? `https://maps.google.com/?q=${encodeURIComponent(exCampus.trim())}`
          : undefined),
      note: exNote.trim() || undefined,
    };

    setScheduleExceptions((prev) => {
      const next = editingExceptionId
        ? prev.map((e) => (e.id === editingExceptionId ? item : e))
        : [...prev, item];
      return next.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    });
    setExceptionEditorOpen(false);
    setEditingExceptionId(null);
  };

  const handleDeleteException = (id: string) => {
    setScheduleExceptions((prev) => prev.filter((e) => e.id !== id));
    if (editingExceptionId === id) {
      setExceptionEditorOpen(false);
      setEditingExceptionId(null);
    }
  };

  // Xử lý mã môn: Viết hoa, tối đa 10 ký tự chữ và số
  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (rawValue.length <= 10) {
      setCode(rawValue);
      setErrorMessage(null);
    }
  };

  // Nút '+' (Tạo Drive)
  const handleCreateDrive = () => {
    const folderName = `[${code.trim() || "MÔN"}] ${name.trim() || "Môn học"}`;
    
    // Sao chép tên thư mục vào clipboard
    if (navigator.clipboard) {
      navigator.clipboard.writeText(folderName).catch(() => {});
    }

    // Mở Google Drive trong tab mới
    window.open("https://drive.google.com/drive/my-drive", "_blank", "noopener,noreferrer");

    // Thông báo hướng dẫn
    setDriveHelpNotice(
      `Đã sao chép "${folderName}" vào bộ nhớ tạm và mở Google Drive! Hãy dán tên tạo thư mục rồi dán link vào ô Google Drive.`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanCode = code.trim().toUpperCase();
    if (!name.trim()) {
      setErrorMessage("Vui lòng nhập tên môn học.");
      return;
    }
    if (cleanCode.length < 2) {
      setErrorMessage("Mã môn học phải gồm ít nhất 2 ký tự (VD: MAT, CS101).");
      return;
    }
    if (!academicYear.trim()) {
      setErrorMessage("Vui lòng chọn hoặc nhập năm học.");
      return;
    }

    const weeksNum = totalWeeks ? parseInt(totalWeeks, 10) : 15;
    const computedEndDate = startDate ? computeEndDate(startDate, weeksNum) : undefined;
    const activeColor = categoryColors[category] || DEFAULT_CATEGORY_COLORS[category] || "#7D39EB";
    const combinedSemester = `${term} ${academicYear.trim()}`;

    const cleanedSlots: WeeklyScheduleSlot[] = weeklySlots.map((s) => {
      const matchedCampus = getCampusByName(s.campus) || getCampusByName(s.mapUrl);
      const campusStr = s.campus?.trim() || undefined;
      const fromW = s.fromWeek && s.fromWeek > 0 ? Math.floor(s.fromWeek) : undefined;
      const toW = s.toWeek && s.toWeek > 0 ? Math.floor(s.toWeek) : undefined;
      return {
        id: s.id,
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime?.trim() || undefined,
        endTime: s.endTime?.trim() || undefined,
        room: s.room?.trim() || undefined,
        campus: matchedCampus ? matchedCampus.name : campusStr,
        mapUrl:
          matchedCampus?.mapUrl ||
          s.mapUrl?.trim() ||
          (campusStr ? `https://maps.google.com/?q=${encodeURIComponent(campusStr)}` : undefined),
        ...(fromW ? { fromWeek: fromW } : {}),
        ...(toW ? { toWeek: toW } : {}),
      };
    });

    const primarySlot = cleanedSlots[0];
    const derivedScheduleDays = Array.from(new Set(cleanedSlots.map((s) => s.dayOfWeek)));

    const payload: SubjectFormData = {
      code: cleanCode,
      name: name.trim(),
      academicYear: academicYear.trim(),
      term,
      semester: combinedSemester,
      credits: credits !== "" && credits !== undefined ? parseInt(credits, 10) : undefined,
      category,
      color: activeColor,
      courseUrl: courseUrl.trim() || undefined,
      driveUrl: driveUrl.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      startDate: startDate || undefined,
      totalWeeks: weeksNum > 0 ? weeksNum : undefined,
      endDate: computedEndDate,
      scheduleDays:
        derivedScheduleDays.length > 0
          ? derivedScheduleDays
          : startDate
          ? [new Date(startDate).getDay()]
          : undefined,
      startTime: primarySlot?.startTime || undefined,
      endTime: primarySlot?.endTime || undefined,
      room: primarySlot?.room || undefined,
      campus: primarySlot?.campus || undefined,
      mapUrl: primarySlot?.mapUrl || undefined,
      weeklySlots: cleanedSlots,
      scheduleExceptions,
      syncToGoogle,
    };

    setIsSubmitting(true);
    try {
      const result = await onSubmit(payload);
      if (result.success) {
        onOpenChange(false);
      } else if (result.error) {
        setErrorMessage(result.error);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Đã xảy ra lỗi khi lưu môn học.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeColor = categoryColors[category] || DEFAULT_CATEGORY_COLORS[category] || "#7D39EB";
  const weeksNum = parseInt(totalWeeks || "0", 10);
  const previewEndDate = startDate && weeksNum > 0 ? computeEndDate(startDate, weeksNum) : "";

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[580px] max-h-[92vh] overflow-y-auto rounded-lg p-6 border-border shadow-2xl animate-in fade-in-50 zoom-in-95 duration-150 [&>button.absolute]:hidden">
        {/* HEADER: Tiêu đề, Chỉnh sửa và Thoát trên CÙNG MỘT HÀNG, 2 nút cùng kích thước h-8 w-8 */}
        <DialogHeader className="pb-3 border-b border-border/50">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl font-bold text-foreground min-w-0 truncate">
              {mode === "create" ? (
                <>
                  <Sparkles className="h-5 w-5 text-[#7D39EB] shrink-0" />
                  <span className="truncate">Thêm môn học mới</span>
                </>
              ) : isEditing ? (
                <>
                  <Pencil className="h-5 w-5 text-[#7D39EB] shrink-0" />
                  <span className="truncate">Chỉnh sửa môn học</span>
                </>
              ) : (
                <>
                  <BookOpen className="h-5 w-5 text-[#7D39EB] shrink-0" />
                  <span className="truncate">Chi tiết môn học</span>
                </>
              )}
            </DialogTitle>

            {/* Cặp nút [Chỉnh sửa] và [Thoát/X]: CÙNG HÀNG, CÙNG KÍCH THƯỚC CHUẨN h-8 w-8 */}
            <div className="flex items-center gap-1.5 shrink-0">
              {mode === "edit" && (
                <Button
                  type="button"
                  variant={isEditing ? "default" : "outline"}
                  size="icon"
                  onClick={() => {
                    setIsEditing(!isEditing);
                    setErrorMessage(null);
                  }}
                  className={`h-8 w-8 rounded-md transition-all active:scale-95 ${
                    isEditing
                      ? "bg-[#7D39EB] text-white hover:bg-[#682BCA] border-[#7D39EB]"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted border border-border/80 shadow-2xs"
                  }`}
                  title={isEditing ? "Hủy chỉnh sửa, quay lại xem chi tiết" : "Chỉnh sửa thông tin môn học"}
                  aria-label={isEditing ? "Hủy chỉnh sửa" : "Chỉnh sửa thông tin môn học"}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted border border-border/80 transition-all active:scale-95 shadow-2xs"
                title="Đóng hộp thoại"
                aria-label="Đóng hộp thoại"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <DialogDescription className="sr-only">
            {mode === "create" ? "Thêm môn học mới" : isEditing ? "Chỉnh sửa môn học" : "Chi tiết môn học"}
          </DialogDescription>
        </DialogHeader>

        {/* 1. CHẾ ĐỘ XEM CỐ ĐỊNH (VIEW MODE): Phân cấp rõ nét, tinh gọn, khoa học, đầy đủ chức năng */}
        {!isEditing && mode === "edit" ? (
          <div className="space-y-4 pt-3">
            {/* KHỐI 1: TÊN MÔN HỌC & CÁC BADGE NHẬN DIỆN */}
            <div className="space-y-2">
              <div className="space-y-1">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Tên môn học</span>
                </Label>
                <div className="text-lg sm:text-xl font-black text-foreground tracking-tight leading-snug py-0.5">
                  {name || "—"}
                </div>
              </div>

              {/* Hàng 3 badges: Mã môn, Tín chỉ, Phân loại */}
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                <span className="font-mono font-black text-xs px-2.5 py-1 rounded-md bg-[#7D39EB]/15 text-[#7D39EB] border border-[#7D39EB]/30 shadow-2xs">
                  #{code || "MÃ MÔN"}
                </span>

                <span className="font-bold text-xs px-2.5 py-1 rounded-md bg-muted/80 text-foreground border border-border/70 flex items-center gap-1.5 shadow-2xs">
                  <GraduationCap className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{credits !== "" && credits !== undefined ? `${credits} tín chỉ` : "Chưa có tín chỉ"}</span>
                </span>

                <span
                  className="font-bold text-xs px-2.5 py-1 rounded-md flex items-center gap-1.5 border shadow-2xs"
                  style={{
                    backgroundColor: `${activeColor}15`,
                    color: activeColor,
                    borderColor: `${activeColor}30`,
                  }}
                >
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: activeColor }} />
                  <span>{category}</span>
                </span>
              </div>
            </div>

            {/* KHỐI 2: HỌC KỲ & THỜI GIAN KHÓA HỌC (2 CỘT CÂN ĐỐI) */}
            <div className="border-t border-border/50 pt-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1.5">
                    <CalendarRange className="h-3.5 w-3.5 text-[#7D39EB]" />
                    <span>Học kỳ & Năm học</span>
                  </Label>
                  <div className="text-sm font-bold text-foreground">
                    {term === "HK1" ? "Học kỳ 1 (HK1)" : term === "HK2" ? "Học kỳ 2 (HK2)" : "Học kỳ hè"} • {academicYear || "—"}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#7D39EB]" />
                    <span>Thời gian khóa học</span>
                  </Label>
                  <div className="text-sm font-bold text-foreground">
                    {startDate ? formatDateVi(startDate) : "Chưa có ngày bắt đầu"}
                    {previewEndDate && ` → ${formatDateVi(previewEndDate)}`}
                    <span className="text-xs text-muted-foreground font-normal ml-1">
                      ({totalWeeks ? `${totalWeeks} tuần` : "15 tuần"})
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* KHỐI 3: LỊCH CỐ ĐỊNH HÀNG TUẦN & CA ĐIỀU CHỈNH */}
            <div className="border-t border-border/50 pt-3 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-[#7D39EB]" />
                    <span>Lịch cố định hàng tuần</span>
                  </Label>
                  <span className="text-[11px] font-mono font-bold text-[#7D39EB]">
                    {weeklySlots.length} buổi/tuần
                  </span>
                </div>

                {weeklySlots.length > 0 ? (
                  <div className="divide-y divide-border/40">
                    {weeklySlots.map((slot) => {
                      const campusInfo = getCampusByName(slot.campus) || getCampusByName(slot.mapUrl);
                      const targetMapUrl =
                        campusInfo?.mapUrl ||
                        slot.mapUrl ||
                        (slot.campus ? `https://maps.google.com/?q=${encodeURIComponent(slot.campus)}` : "");

                      return (
                        <div
                          key={slot.id}
                          className="py-1.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="w-10 h-6 inline-flex items-center justify-center rounded-md bg-[#7D39EB] text-white font-mono font-black text-[11px] shrink-0">
                              {getWeekdayLabel(slot.dayOfWeek)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-bold text-foreground truncate">
                                  {formatShiftLabel(slot.startTime, slot.endTime)}
                                </span>
                                {(slot.fromWeek || slot.toWeek) && (
                                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-xs bg-[#7D39EB]/15 text-[#7D39EB] border border-[#7D39EB]/30 shrink-0">
                                    T{slot.fromWeek || 1}–T{slot.toWeek || totalWeeks || 15}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-muted-foreground truncate">
                                {slot.room ? `P.${slot.room}` : "Chưa có phòng"}
                                {slot.campus ? ` • ${slot.campus}` : ""}
                              </div>
                            </div>
                          </div>

                          {targetMapUrl && (
                            <a
                              href={targetMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-7 w-7 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0 transition-all"
                              title={`Mở Google Maps: ${campusInfo?.name || slot.campus}`}
                              aria-label="Mở Google Maps cơ sở"
                            >
                              <MapPin className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground italic">
                    Chưa thiết lập lịch cố định hàng tuần.
                  </div>
                )}
              </div>

              {/* Danh sách các ca học được điều chỉnh ngoài khung cố định */}
              {scheduleExceptions.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-border/40">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5 text-[#7D39EB]" />
                      <span>Ca học điều chỉnh</span>
                    </Label>
                    <span className="text-[11px] font-mono font-bold text-muted-foreground">
                      {scheduleExceptions.length} mục
                    </span>
                  </div>

                  <div className="divide-y divide-border/40">
                    {scheduleExceptions.map((ex) => {
                      const badgeCls =
                        ex.type === "reschedule"
                          ? "bg-[#7D39EB]/15 text-[#7D39EB] border-[#7D39EB]/30"
                          : ex.type === "extra"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                          : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30";
                      const typeLabel =
                        ex.type === "reschedule"
                          ? "Đổi lịch"
                          : ex.type === "extra"
                          ? "Học bù"
                          : "Nghỉ";

                      return (
                        <div key={ex.id} className="py-1.5 flex items-center gap-2 text-xs">
                          <span
                            className={`w-16 h-5 inline-flex items-center justify-center rounded-xs border font-mono font-bold text-[10px] shrink-0 ${badgeCls}`}
                          >
                            {typeLabel}
                          </span>
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-foreground">
                              {ex.type === "reschedule" && ex.originalDate && ex.originalDate !== ex.date
                                ? `${formatDateShortVi(ex.originalDate)} → ${formatDateShortVi(ex.date)}`
                                : formatDateVi(ex.date || ex.originalDate || "")}
                            </span>
                            {ex.type !== "cancel" && (ex.startTime || ex.room) && (
                              <span className="text-muted-foreground ml-1.5">
                                {ex.startTime ? `• ${formatShiftLabel(ex.startTime, ex.endTime)}` : ""}
                                {ex.room ? ` • P.${ex.room}` : ""}
                              </span>
                            )}
                            {ex.note && (
                              <span className="text-muted-foreground italic ml-1.5">
                                ({ex.note})
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* KHỐI 4: TÀI NGUYÊN MÔN HỌC */}
            <div className="border-t border-border/50 pt-3">
              <div className="space-y-1.5">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Tài nguyên môn học</span>
                </Label>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {courseUrl ? (
                    <a
                      href={courseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7.5 px-2.5 rounded-md bg-[#7D39EB]/10 hover:bg-[#7D39EB]/20 text-[#7D39EB] border border-[#7D39EB]/30 flex items-center gap-1.5 text-xs font-bold transition-all shadow-2xs"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Mở LMS Course</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground/60 italic py-1">Chưa có LMS</span>
                  )}

                  {driveUrl && (
                    <a
                      href={driveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-7.5 px-2.5 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center gap-1.5 text-xs font-bold transition-all shadow-2xs"
                    >
                      <Folder className="h-3.5 w-3.5" />
                      <span>Google Drive</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Trạng thái Google Calendar */}
            <div className="border-t border-border/50 pt-2.5 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1.5">
                <CalendarSync className="h-3.5 w-3.5 text-[#7D39EB]" />
                <span>Google Calendar</span>
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                  initialData?.syncToGoogle !== false
                    ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/30"
                    : "bg-muted text-muted-foreground border border-border"
                }`}
              >
                {initialData?.syncToGoogle !== false ? "Đang đồng bộ" : "Bỏ qua (Thủ công)"}
              </span>
            </div>

            {/* KHỐI 4: QUẢN LÝ ẢNH BÌA */}
            <div className="border-t border-border/50 pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Ảnh bìa môn học</span>
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCoverDialog(true)}
                  className="h-7 px-2.5 rounded-md text-xs font-semibold gap-1.5 text-[#7D39EB] border-[#7D39EB]/40 hover:bg-[#7D39EB]/10 transition-all shadow-2xs"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>Đổi ảnh bìa</span>
                </Button>
              </div>

              {/* Khung xem trước ảnh bìa */}
              <div className="relative w-full h-24 rounded-lg overflow-hidden border border-border/70 bg-muted/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl || getSubjectCoverImage(initialData || undefined)}
                  alt={name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-2 left-2.5 text-[11px] text-white/90 font-medium truncate max-w-[90%]">
                  {imageUrl ? imageUrl : "Ảnh mặc định theo danh mục môn học"}
                </div>
              </div>
            </div>

            {/* FOOTER: Nút Xoá môn học bên trái, Nút Đóng bên phải */}
            <DialogFooter className="pt-3 border-t border-border/50 flex flex-row items-center justify-between sm:justify-between w-full">
              {initialData?.id && onDelete ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 rounded-md gap-1.5 px-2.5 h-8 transition-all"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xoá môn học</span>
                </Button>
              ) : (
                <div />
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-md h-8 text-xs font-semibold px-4"
              >
                Đóng
              </Button>
            </DialogFooter>
          </div>
        ) : (
          /* 2. CHẾ ĐỘ CHỈNH SỬA / TẠO MỚI (EDIT MODE): Tất cả trường đồng cấp, KHÔNG có ô lớn bao quanh */
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            {errorMessage && (
              <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs font-semibold animate-in fade-in-50">
                {errorMessage}
              </div>
            )}

            {/* HÀNG 1: Tên môn học, Mã môn, Tín chỉ */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* Tên môn học */}
              <div className="space-y-1.5 sm:col-span-6">
                <Label htmlFor="name" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Tên môn học</span>
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="Ví dụ: Quản trị vận tải đa phương thức..."
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="rounded-md"
                  required
                />
              </div>

              {/* Mã môn */}
              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="code" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Mã môn</span>
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="code"
                  placeholder="MAT"
                  value={code}
                  onChange={handleCodeChange}
                  maxLength={10}
                  className="font-mono uppercase font-black tracking-wider text-center rounded-md"
                  required
                />
              </div>

              {/* Tín chỉ */}
              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="credits" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Tín chỉ</span>
                </Label>
                <Input
                  id="credits"
                  type="number"
                  min={0}
                  max={20}
                  placeholder="3"
                  value={credits}
                  onChange={(e) => setCredits(e.target.value)}
                  className="rounded-md text-center font-bold"
                />
              </div>
            </div>

            {/* HÀNG 2: Năm học, Kỳ học, Phân loại */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Năm học */}
              <div className="space-y-1.5">
                <Label htmlFor="academicYear" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <CalendarRange className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Năm học</span>
                  <span className="text-destructive">*</span>
                </Label>
                <select
                  id="academicYear"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full h-10 text-xs font-semibold rounded-md border border-border/80 bg-background px-3 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB] transition-all"
                  required
                >
                  {PRESET_ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              {/* Kỳ học */}
              <div className="space-y-1.5">
                <Label htmlFor="term" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Kỳ học</span>
                  <span className="text-destructive">*</span>
                </Label>
                <select
                  id="term"
                  value={term}
                  onChange={(e) => setTerm(e.target.value as AcademicTerm)}
                  className="w-full h-10 text-xs font-semibold rounded-md border border-border/80 bg-background px-3 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB] transition-all"
                  required
                >
                  {ACADEMIC_TERMS.map((t) => (
                    <option key={t} value={t}>
                      {t === "HK1" ? "HK1 (Học kỳ 1)" : t === "HK2" ? "HK2 (Học kỳ 2)" : "HK hè (Học kỳ hè)"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Phân loại */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="category" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-[#7D39EB]" />
                    <span>Phân loại</span>
                    <span className="text-destructive">*</span>
                  </Label>
                  <label
                    htmlFor="category-color-input"
                    className="h-4 w-4 rounded-full cursor-pointer border border-border/80 shadow-xs flex items-center justify-center transition-transform hover:scale-125"
                    style={{ backgroundColor: activeColor }}
                    title={`Đổi màu cho "${category}"`}
                  >
                    <span className="sr-only">Đổi màu</span>
                    <input
                      id="category-color-input"
                      type="color"
                      value={activeColor}
                      onChange={(e) => handleCategoryColorChange(e.target.value)}
                      className="sr-only"
                    />
                  </label>
                </div>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SubjectCategory)}
                  className="w-full h-10 text-xs font-semibold rounded-md border border-border/80 bg-background px-3 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB] transition-all"
                  required
                >
                  {SUBJECT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* HÀNG 3: Course, Google Drive; + (Tạo Drive) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Course */}
              <div className="space-y-1.5">
                <Label htmlFor="courseUrl" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Course</span>
                </Label>
                <div className="relative">
                  <Input
                    id="courseUrl"
                    type="url"
                    placeholder="https://lms.university.edu.vn/courses/..."
                    value={courseUrl}
                    onChange={(e) => setCourseUrl(e.target.value)}
                    className="rounded-md pr-9"
                  />
                  {courseUrl && (
                    <a
                      href={courseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-[#7D39EB] transition-colors"
                      title="Mở Course"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>

              {/* Google Drive + Nút '+' */}
              <div className="space-y-1.5">
                <Label htmlFor="driveUrl" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Folder className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Google Drive</span>
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="driveUrl"
                    type="url"
                    placeholder="https://drive.google.com/drive/folders/..."
                    value={driveUrl}
                    onChange={(e) => setDriveUrl(e.target.value)}
                    className="rounded-md flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleCreateDrive}
                    className="h-10 w-10 rounded-md shrink-0 border-border/80 hover:border-[#7D39EB] hover:text-[#7D39EB] active:scale-95 transition-all"
                    title="Tạo Drive"
                    aria-label="Tạo Drive"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Thông báo hướng dẫn tạo Drive nếu có */}
            {driveHelpNotice && (
              <div className="p-2.5 rounded-md bg-[#7D39EB]/10 border border-[#7D39EB]/25 text-[11px] text-[#7D39EB] dark:text-[#A775F8] flex items-start gap-2 animate-in fade-in-50">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <p>{driveHelpNotice}</p>
              </div>
            )}

            {/* HÀNG 4: Ảnh bìa môn học (Permanent Link) - ĐỒNG CẤP, KHÔNG Ô BAO QUANH */}
            <div className="space-y-1.5">
              <Label htmlFor="subjectImageUrl" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-[#7D39EB]" />
                <span>Ảnh bìa môn học (Permanent Link)</span>
              </Label>

              <div className="space-y-2">
                <div className="relative">
                  <Input
                    id="subjectImageUrl"
                    type="url"
                    placeholder="https://images.unsplash.com/... (link ảnh vĩnh viễn)"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setPreviewError(false);
                    }}
                    className="rounded-md font-mono text-xs pr-8"
                  />
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Xem trước ảnh */}
                {imageUrl && !previewError && (
                  <div className="relative w-full h-24 rounded-lg overflow-hidden border border-border/70">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt="Preview cover"
                      className="w-full h-full object-cover"
                      onError={() => setPreviewError(true)}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* HÀNG 5: Ngày bắt đầu, Số tuần học - ĐỒNG CẤP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Ngày bắt đầu (Smart Date Picker) */}
              <div className="space-y-1.5">
                <Label htmlFor="startDate" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Ngày bắt đầu</span>
                </Label>
                <SmartDatePicker
                  id="startDate"
                  value={startDate}
                  onChange={handleStartDateChange}
                />
              </div>

              {/* Số tuần học */}
              <div className="space-y-1.5">
                <Label htmlFor="totalWeeks" className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Hourglass className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Số tuần học</span>
                </Label>
                <Input
                  id="totalWeeks"
                  type="number"
                  min={1}
                  max={52}
                  placeholder="15"
                  value={totalWeeks}
                  onChange={(e) => setTotalWeeks(e.target.value)}
                  className="rounded-md font-bold"
                />
              </div>
            </div>

            {/* HÀNG 6: LỊCH CỐ ĐỊNH HÀNG TUẦN (HỖ TRỢ 1, 2+ BUỔI/TUẦN KHÁC CA/PHÒNG) */}
            <div className="space-y-2 pt-1 border-t border-border/50">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-[#7D39EB]" />
                    <span>Lịch cố định hàng tuần</span>
                  </Label>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-xs bg-[#7D39EB]/15 text-[#7D39EB]">
                    {weeklySlots.length} buổi/tuần
                  </span>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleAddWeeklySlot}
                  className="min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-[32px] sm:min-w-[32px] sm:h-8 sm:w-8 rounded-md border-[#7D39EB]/40 text-[#7D39EB] hover:bg-[#7D39EB]/10 shrink-0 active:scale-95 transition-all"
                  title="Thêm buổi học trong tuần (VD: đẩy lên 2 tiết/tuần)"
                  aria-label="Thêm buổi học trong tuần"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-2.5">
                {weeklySlots.map((slot, idx) => {
                  const matchedShift = getShiftByTimes(slot.startTime, slot.endTime);
                  const isCustom = Boolean(customShiftSlotIds[slot.id]);
                  const shiftSelectValue = isCustom
                    ? "custom"
                    : matchedShift
                    ? String(matchedShift.id)
                    : "";

                  return (
                    <div
                      key={slot.id}
                      className={`space-y-2 ${idx > 0 ? "pt-2.5 border-t border-border/40" : ""}`}
                    >
                      <div className="grid grid-cols-12 gap-2 items-end">
                        {/* Thứ */}
                        <div className="col-span-4 sm:col-span-2 space-y-1">
                          {idx === 0 && (
                            <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-[#7D39EB]" />
                              <span>Thứ</span>
                            </Label>
                          )}
                          <select
                            value={slot.dayOfWeek}
                            onChange={(e) =>
                              handleUpdateWeeklySlot(slot.id, {
                                dayOfWeek: Number(e.target.value),
                              })
                            }
                            className="w-full h-10 text-xs font-bold rounded-md border border-border/80 bg-background px-2 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
                            aria-label="Chọn thứ học"
                          >
                            {WEEKDAYS.map((wd) => (
                              <option key={wd.value} value={wd.value}>
                                {wd.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Ca học */}
                        <div className="col-span-8 sm:col-span-3 space-y-1">
                          {idx === 0 && (
                            <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#7D39EB]" />
                              <span>Ca học</span>
                            </Label>
                          )}
                          <select
                            value={shiftSelectValue}
                            onChange={(e) => handleSlotShiftSelect(slot.id, e.target.value)}
                            className="w-full h-10 text-xs font-semibold rounded-md border border-border/80 bg-background px-2 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
                            aria-label="Chọn ca học"
                          >
                            <option value="">-- Ca --</option>
                            {STUDY_SHIFTS.map((shift) => (
                              <option key={shift.id} value={String(shift.id)}>
                                {shift.name}
                              </option>
                            ))}
                            <option value="custom">Tùy chỉnh</option>
                          </select>
                        </div>

                        {/* Phòng học */}
                        <div className="col-span-5 sm:col-span-3 space-y-1">
                          {idx === 0 && (
                            <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[#7D39EB]" />
                              <span>Phòng</span>
                            </Label>
                          )}
                          <Input
                            placeholder="VD: B.304"
                            value={slot.room || ""}
                            onChange={(e) =>
                              handleUpdateWeeklySlot(slot.id, { room: e.target.value })
                            }
                            className="rounded-md h-10 text-xs"
                          />
                        </div>

                        {/* Cơ sở */}
                        <div className="col-span-5 sm:col-span-3 space-y-1">
                          {idx === 0 && (
                            <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[#7D39EB]" />
                              <span>Cơ sở</span>
                            </Label>
                          )}
                          <select
                            value={slot.campus || ""}
                            onChange={(e) => handleSlotCampusSelect(slot.id, e.target.value)}
                            className="w-full h-10 text-xs font-semibold rounded-md border border-border/80 bg-background px-2 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
                            aria-label="Chọn cơ sở"
                          >
                            <option value="">-- Cơ sở --</option>
                            {CAMPUSES.map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Nút xóa buổi */}
                        <div className="col-span-2 sm:col-span-1 flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            disabled={weeklySlots.length <= 1}
                            onClick={() => handleRemoveWeeklySlot(slot.id)}
                            className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-10 sm:w-full rounded-md border-border/80 text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 disabled:opacity-35 transition-all"
                            title="Xóa buổi cố định này"
                            aria-label="Xóa buổi cố định này"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Phạm vi tuần áp dụng cho ca này (hỗ trợ môn đổi từ 1 buổi/tuần sang 2 buổi/tuần) */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-[#7D39EB]" />
                            <span>Từ tuần</span>
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            max={52}
                            placeholder="1 (cả khóa)"
                            value={slot.fromWeek ?? ""}
                            onChange={(e) => {
                              const raw = e.target.value;
                              handleUpdateWeeklySlot(slot.id, {
                                fromWeek: raw ? Math.max(1, parseInt(raw, 10) || 1) : undefined,
                              });
                            }}
                            className="h-9 rounded-md text-xs font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-[#7D39EB]" />
                            <span>Đến tuần</span>
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            max={52}
                            placeholder={`${totalWeeks || 15} (hết khóa)`}
                            value={slot.toWeek ?? ""}
                            onChange={(e) => {
                              const raw = e.target.value;
                              handleUpdateWeeklySlot(slot.id, {
                                toWeek: raw ? Math.max(1, parseInt(raw, 10) || 1) : undefined,
                              });
                            }}
                            className="h-9 rounded-md text-xs font-mono"
                          />
                        </div>
                      </div>

                      {/* Giờ tùy chỉnh nếu không thuộc 5 ca cố định */}
                      {isCustom && (
                        <div className="grid grid-cols-2 gap-2 pl-2 border-l-2 border-[#7D39EB]/60">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#7D39EB]" />
                              <span>Giờ bắt đầu</span>
                            </Label>
                            <Input
                              type="time"
                              value={slot.startTime || ""}
                              onChange={(e) =>
                                handleUpdateWeeklySlot(slot.id, { startTime: e.target.value })
                              }
                              className="h-9 rounded-md text-xs font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#7D39EB]" />
                              <span>Giờ kết thúc</span>
                            </Label>
                            <Input
                              type="time"
                              value={slot.endTime || ""}
                              onChange={(e) =>
                                handleUpdateWeeklySlot(slot.id, { endTime: e.target.value })
                              }
                              className="h-9 rounded-md text-xs font-mono"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* HÀNG 7: CA HỌC ĐIỀU CHỈNH NGOÀI KHUNG CỐ ĐỊNH (ĐỔI LỊCH / HỌC BÙ / NGHỈ BUỔI) */}
            <div className="space-y-2.5 pt-2 border-t border-border/50">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-[#7D39EB]" />
                    <span>Ca học điều chỉnh</span>
                  </Label>
                  {scheduleExceptions.length > 0 && (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-xs bg-muted text-foreground">
                      {scheduleExceptions.length}
                    </span>
                  )}
                </div>

                {/* Cụm 3 nút icon-only: Đổi lịch, Học bù/Tăng cường, Nghỉ buổi */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant={exceptionEditorOpen && exType === "reschedule" ? "default" : "outline"}
                    size="icon"
                    onClick={() => openNewExceptionEditor("reschedule")}
                    className={`min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-[32px] sm:min-w-[32px] sm:h-8 sm:w-8 rounded-md transition-all active:scale-95 ${
                      exceptionEditorOpen && exType === "reschedule"
                        ? "bg-[#7D39EB] text-white border-[#7D39EB]"
                        : "border-[#7D39EB]/40 text-[#7D39EB] hover:bg-[#7D39EB]/10"
                    }`}
                    title="Đổi ngày / Đổi ca / Đổi phòng một buổi"
                    aria-label="Đổi lịch một buổi"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                  </Button>

                  <Button
                    type="button"
                    variant={exceptionEditorOpen && exType === "extra" ? "default" : "outline"}
                    size="icon"
                    onClick={() => openNewExceptionEditor("extra")}
                    className={`min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-[32px] sm:min-w-[32px] sm:h-8 sm:w-8 rounded-md transition-all active:scale-95 ${
                      exceptionEditorOpen && exType === "extra"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                    }`}
                    title="Thêm buổi học bù / tăng cường"
                    aria-label="Thêm buổi học bù hoặc tăng cường"
                  >
                    <CalendarPlus className="h-4 w-4" />
                  </Button>

                  <Button
                    type="button"
                    variant={exceptionEditorOpen && exType === "cancel" ? "default" : "outline"}
                    size="icon"
                    onClick={() => openNewExceptionEditor("cancel")}
                    className={`min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-[32px] sm:min-w-[32px] sm:h-8 sm:w-8 rounded-md transition-all active:scale-95 ${
                      exceptionEditorOpen && exType === "cancel"
                        ? "bg-rose-600 text-white border-rose-600"
                        : "border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                    }`}
                    title="Báo nghỉ / Hủy một buổi học"
                    aria-label="Báo nghỉ buổi học"
                  >
                    <CalendarX2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Form inline thêm / sửa 1 ca điều chỉnh (đồng cấp, viền trái nổi bật, không bọc card nền xám) */}
              {exceptionEditorOpen && (
                <div className="pl-3 border-l-2 border-[#7D39EB] space-y-2.5 py-1 animate-in fade-in-50 duration-150">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {exType === "reschedule" && (
                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#7D39EB]" />
                          <span>Ngày gốc bị đổi</span>
                        </Label>
                        <SmartDatePicker
                          value={exOriginalDate}
                          onChange={(val) => {
                            setExOriginalDate(val);
                            if (!exDate) setExDate(val);
                          }}
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#7D39EB]" />
                        <span>
                          {exType === "cancel"
                            ? "Ngày nghỉ học"
                            : exType === "reschedule"
                            ? "Ngày học mới"
                            : "Ngày học bù / tăng cường"}
                        </span>
                      </Label>
                      <SmartDatePicker
                        value={exType === "cancel" ? (exOriginalDate || exDate) : exDate}
                        onChange={(val) => {
                          if (exType === "cancel") {
                            setExOriginalDate(val);
                            setExDate(val);
                          } else {
                            setExDate(val);
                          }
                        }}
                      />
                    </div>
                  </div>

                  {exType !== "cancel" && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[#7D39EB]" />
                            <span>Ca học</span>
                          </Label>
                          <select
                            value={
                              exCustomShift
                                ? "custom"
                                : getShiftByTimes(exStartTime, exEndTime)
                                ? String(getShiftByTimes(exStartTime, exEndTime)!.id)
                                : ""
                            }
                            onChange={(e) => handleExShiftSelect(e.target.value)}
                            className="w-full h-10 text-xs font-semibold rounded-md border border-border/80 bg-background px-2 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
                          >
                            <option value="">-- Ca --</option>
                            {STUDY_SHIFTS.map((shift) => (
                              <option key={shift.id} value={String(shift.id)}>
                                {shift.name}
                              </option>
                            ))}
                            <option value="custom">Tùy chỉnh</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#7D39EB]" />
                            <span>Phòng</span>
                          </Label>
                          <Input
                            placeholder="VD: C.201"
                            value={exRoom}
                            onChange={(e) => setExRoom(e.target.value)}
                            className="rounded-md h-10 text-xs"
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#7D39EB]" />
                            <span>Cơ sở</span>
                          </Label>
                          <select
                            value={exCampus}
                            onChange={(e) => handleExCampusSelect(e.target.value)}
                            className="w-full h-10 text-xs font-semibold rounded-md border border-border/80 bg-background px-2 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
                          >
                            <option value="">-- Cơ sở --</option>
                            {CAMPUSES.map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {exCustomShift && (
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#7D39EB]" />
                              <span>Giờ bắt đầu</span>
                            </Label>
                            <Input
                              type="time"
                              value={exStartTime}
                              onChange={(e) => setExStartTime(e.target.value)}
                              className="h-9 rounded-md text-xs font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#7D39EB]" />
                              <span>Giờ kết thúc</span>
                            </Label>
                            <Input
                              type="time"
                              value={exEndTime}
                              onChange={(e) => setExEndTime(e.target.value)}
                              className="h-9 rounded-md text-xs font-mono"
                            />
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-end gap-2">
                    <div className="flex-1 space-y-1">
                      <Label className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-[#7D39EB]" />
                        <span>Ghi chú</span>
                      </Label>
                      <Input
                        placeholder={
                          exType === "cancel"
                            ? "VD: Nghỉ lễ, GV bận..."
                            : exType === "reschedule"
                            ? "VD: Đổi phòng, Dời sang T6..."
                            : "VD: Học bù, Tăng cường..."
                        }
                        value={exNote}
                        onChange={(e) => setExNote(e.target.value)}
                        className="rounded-md h-9 text-xs"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 justify-end shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setExceptionEditorOpen(false);
                          setEditingExceptionId(null);
                        }}
                        className="h-9 rounded-md text-xs font-semibold px-3"
                      >
                        Hủy
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleSaveException}
                        className="h-9 rounded-md bg-[#7D39EB] hover:bg-[#682BCA] text-white text-xs font-bold px-3"
                      >
                        Xác nhận
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Danh sách các ca điều chỉnh đã lưu */}
              {scheduleExceptions.length > 0 && (
                <div className="divide-y divide-border/40">
                  {scheduleExceptions.map((ex) => {
                    const badgeCls =
                      ex.type === "reschedule"
                        ? "bg-[#7D39EB]/15 text-[#7D39EB] border-[#7D39EB]/30"
                        : ex.type === "extra"
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                        : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30";
                    const typeLabel =
                      ex.type === "reschedule"
                        ? "Đổi lịch"
                        : ex.type === "extra"
                        ? "Học bù"
                        : "Nghỉ";

                    return (
                      <div
                        key={ex.id}
                        className="py-1.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className={`w-16 h-5 inline-flex items-center justify-center rounded-xs border font-mono font-bold text-[10px] shrink-0 ${badgeCls}`}
                          >
                            {typeLabel}
                          </span>
                          <div className="min-w-0 flex-1 truncate">
                            <span className="font-bold text-foreground">
                              {ex.type === "reschedule" &&
                              ex.originalDate &&
                              ex.originalDate !== ex.date
                                ? `${formatDateShortVi(ex.originalDate)} → ${formatDateShortVi(ex.date)}`
                                : formatDateVi(ex.date || ex.originalDate || "")}
                            </span>
                            {ex.type !== "cancel" && (ex.startTime || ex.room) && (
                              <span className="text-muted-foreground ml-1.5">
                                {ex.startTime
                                  ? `• ${
                                      getShiftByTimes(ex.startTime, ex.endTime)?.name ||
                                      `${ex.startTime}${ex.endTime ? `-${ex.endTime}` : ""}`
                                    }`
                                  : ""}
                                {ex.room ? ` • P.${ex.room}` : ""}
                              </span>
                            )}
                            {ex.note && (
                              <span className="text-muted-foreground italic ml-1.5">
                                ({ex.note})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditExceptionEditor(ex)}
                            className="h-8 w-8 rounded-md text-muted-foreground hover:text-[#7D39EB] hover:bg-[#7D39EB]/10"
                            title="Sửa ca điều chỉnh"
                            aria-label="Sửa ca điều chỉnh"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteException(ex.id)}
                            className="h-8 w-8 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title="Xóa ca điều chỉnh"
                            aria-label="Xóa ca điều chỉnh"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Hiển thị tính toán ngày kết thúc dự kiến */}
            {previewEndDate && (
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-0.5">
                <Info className="h-3.5 w-3.5 text-[#7D39EB] shrink-0" />
                <span>
                  Dự kiến kết thúc:{" "}
                  <strong className="text-foreground">{formatDateVi(previewEndDate)}</strong> (sau{" "}
                  {weeksNum} tuần)
                </span>
              </div>
            )}

            {/* Tùy chọn Đồng bộ Google Calendar */}
            <div className="pt-2 border-t border-border/60 flex items-center justify-between">
              <div>
                <Label htmlFor="syncToGoogle" className="text-xs font-bold text-foreground flex items-center gap-1.5 cursor-pointer">
                  <CalendarSync className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <span>Đồng bộ lên Google Calendar</span>
                </Label>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {syncToGoogle ? "Tự động tạo sự kiện lên Google Calendar khi có lịch học" : "Bỏ qua (dành cho môn đã lên lịch thủ công)"}
                </div>
              </div>
              <button
                type="button"
                id="syncToGoogle"
                onClick={() => setSyncToGoogle((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  syncToGoogle ? "bg-[#7D39EB]" : "bg-muted"
                }`}
                role="switch"
                aria-checked={syncToGoogle}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                    syncToGoogle ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (mode === "edit") {
                    setIsEditing(false);
                  } else {
                    onOpenChange(false);
                  }
                }}
                className="rounded-md transition-colors active:scale-95"
              >
                {mode === "edit" ? "Hủy chỉnh sửa" : "Hủy"}
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-md bg-[#7D39EB] hover:bg-[#682BCA] text-white font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-95 shadow-md"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : mode === "create"
                  ? "Tạo môn học"
                  : "Lưu thay đổi"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>

    {/* Modal thay đổi link ảnh bìa vĩnh viễn */}
    <ChangeCoverDialog
      open={showCoverDialog}
      onOpenChange={setShowCoverDialog}
      currentUrl={imageUrl || ""}
      title="Đổi ảnh bìa môn học"
      subtitle={`Dán link ảnh vĩnh viễn cho môn "${name}" (${code}) để giao diện sinh động và ngăn nắp.`}
      onSave={(newUrl) => {
        setImageUrl(newUrl);
        if (initialData?.id && onUpdateSubject) {
          onUpdateSubject(initialData.id, { imageUrl: newUrl });
        }
      }}
    />

    {/* Alert Dialog xác nhận trước khi xoá an toàn */}
    <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
      <AlertDialogContent className="rounded-lg border-border shadow-2xl animate-in fade-in-50 zoom-in-95 duration-150">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base font-bold text-destructive">
            Xác nhận xoá môn học?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm">
            Bạn có chắc chắn muốn xoá môn học{" "}
            <strong className="text-foreground">
              [{code}] {name}
            </strong>{" "}
            không? Dữ liệu môn học và lịch học sẽ bị xoá khỏi hệ thống.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-md">Huỷ bỏ</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (initialData?.id && onDelete) {
                onDelete(initialData.id);
                onOpenChange(false);
              }
            }}
            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground rounded-md"
          >
            Xác nhận xoá
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}

