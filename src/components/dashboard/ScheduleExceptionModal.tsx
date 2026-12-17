"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Subject,
  ScheduleException,
  ScheduleExceptionType,
} from "@/lib/types";
import {
  STUDY_SHIFTS,
  CAMPUSES,
  getShiftByTimes,
  getCampusByName,
} from "@/lib/studyShifts";
import {
  BookOpen,
  Calendar,
  Clock,
  MapPin,
  Building2,
  FileText,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ScheduleExceptionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "extra" | "reschedule";
  subjects: Subject[];
  initialDate: string; // YYYY-MM-DD (ngày đang chọn)
  lockedSubject?: Subject | null; // Khi đổi lịch / sửa ngoại lệ của 1 môn cụ thể
  originalDate?: string; // YYYY-MM-DD (dùng cho mode === "reschedule")
  editingException?: ScheduleException | null; // Khi sửa 1 ngoại lệ đã có
  initialStartTime?: string;
  initialEndTime?: string;
  initialRoom?: string;
  initialCampus?: string;
  initialMapUrl?: string;
  onSave: (payload: {
    subjectId: string;
    exception: ScheduleException;
    isEdit: boolean;
  }) => Promise<{ success: boolean; error?: string }>;
}

const MONTH_NAMES = [
  "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
  "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12",
];
const DAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function parseLocalDate(dateStr?: string): { y: number; m: number; d: number } | null {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return { y: parts[0], m: parts[1] - 1, d: parts[2] };
}

function formatDateDisplayVi(dateStr?: string): string {
  const p = parseLocalDate(dateStr);
  if (!p) return "";
  return `${String(p.d).padStart(2, "0")}/${String(p.m + 1).padStart(2, "0")}/${p.y}`;
}

function ScheduleDatePicker({
  value,
  onChange,
  placeholder = "Chọn ngày...",
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const parsed = useMemo(() => parseLocalDate(value), [value]);
  const today = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState(() => parsed?.y ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => parsed?.m ?? today.getMonth());

  useEffect(() => {
    if (parsed) {
      setViewYear(parsed.y);
      setViewMonth(parsed.m);
    }
  }, [parsed]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDow = new Date(viewYear, viewMonth, 1).getDay();
  const leading = (firstDow + 6) % 7;

  const handlePrev = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNext = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const mm = String(viewMonth + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    onChange(`${viewYear}-${mm}-${dd}`);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="w-full h-10 px-3 rounded-md border border-border/80 bg-background text-left text-xs font-semibold flex items-center justify-between gap-2 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors cursor-pointer"
        >
          <span className={cn("truncate font-mono", value ? "text-foreground" : "text-muted-foreground")}>
            {value ? formatDateDisplayVi(value) : placeholder}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[272px] p-3 rounded-lg border border-border/80 shadow-sm bg-card text-foreground z-50"
      >
        <div className="flex items-center justify-between pb-2 border-b border-border/60">
          <button
            type="button"
            onClick={handlePrev}
            className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Tháng trước"
            aria-label="Tháng trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs font-bold text-foreground">
            <span className="text-primary">{MONTH_NAMES[viewMonth]}</span> {viewYear}
          </span>
          <button
            type="button"
            onClick={handleNext}
            className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Tháng sau"
            aria-label="Tháng sau"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center py-1.5 text-[10px] font-bold text-muted-foreground">
          {DAY_HEADERS.map((d, idx) => (
            <div key={d} className={idx >= 5 ? "text-muted-foreground/80" : ""}>
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {Array.from({ length: leading }).map((_, i) => (
            <div key={`e-${i}`} className="h-7 w-7" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const isSelected =
              parsed?.y === viewYear && parsed?.m === viewMonth && parsed?.d === day;
            const isToday =
              today.getFullYear() === viewYear &&
              today.getMonth() === viewMonth &&
              today.getDate() === day;

            return (
              <button
                key={day}
                type="button"
                onClick={() => handleSelectDay(day)}
                className={cn(
                  "h-7 w-7 rounded-md font-semibold flex items-center justify-center transition-colors cursor-pointer text-xs",
                  isSelected
                    ? "bg-[#C6FF33] text-[#7D39EB] border border-[#C6FF33] font-bold shadow-xs"
                    : isToday
                    ? "border border-[#C6FF33] bg-[#C6FF33]/15 text-foreground font-bold"
                    : "hover:bg-muted text-foreground/90"
                )}
              >
                {day}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function ScheduleExceptionModal({
  open,
  onOpenChange,
  mode,
  subjects,
  initialDate,
  lockedSubject,
  originalDate,
  editingException,
  initialStartTime,
  initialEndTime,
  initialRoom,
  initialCampus,
  initialMapUrl,
  onSave,
}: ScheduleExceptionModalProps) {
  // Chỉ lấy các môn đang học (!isCompleted) khi thêm buổi mới
  const activeSubjects = useMemo(
    () => subjects.filter((s) => !s.isCompleted),
    [subjects]
  );

  const [subjectId, setSubjectId] = useState<string>("");
  const [date, setDate] = useState<string>(initialDate);
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [customShift, setCustomShift] = useState<boolean>(false);
  const [room, setRoom] = useState<string>("");
  const [campus, setCampus] = useState<string>("");
  const [mapUrl, setMapUrl] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const applySubjectDefaults = (sub: Subject | undefined) => {
    if (!sub) return;
    const slot0 = sub.weeklySlots && sub.weeklySlots.length > 0 ? sub.weeklySlots[0] : undefined;
    const st = slot0?.startTime || sub.startTime || "";
    const et = slot0?.endTime || sub.endTime || "";
    const rm = slot0?.room || sub.room || "";
    const cp = slot0?.campus || sub.campus || "";
    const mu = slot0?.mapUrl || sub.mapUrl || "";

    setStartTime(st);
    setEndTime(et);
    setCustomShift(Boolean(st && !getShiftByTimes(st, et)));
    setRoom(rm);
    const matchedCampus = getCampusByName(cp);
    setCampus(matchedCampus ? matchedCampus.name : cp);
    setMapUrl(matchedCampus ? matchedCampus.mapUrl : mu);
  };

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSaving(false);

    if (editingException && lockedSubject) {
      setSubjectId(lockedSubject.id);
      setDate(editingException.date || initialDate);
      const st = editingException.startTime || lockedSubject.startTime || "";
      const et = editingException.endTime || lockedSubject.endTime || "";
      setStartTime(st);
      setEndTime(et);
      setCustomShift(Boolean(st && !getShiftByTimes(st, et)));
      setRoom(editingException.room || "");
      const matchedCampus = getCampusByName(editingException.campus);
      setCampus(matchedCampus ? matchedCampus.name : editingException.campus || "");
      setMapUrl(
        editingException.mapUrl || (matchedCampus ? matchedCampus.mapUrl : "")
      );
      setNote(editingException.note || "");
      return;
    }

    if (mode === "reschedule" && lockedSubject) {
      setSubjectId(lockedSubject.id);
      setDate(initialDate);
      const st = initialStartTime || lockedSubject.startTime || "";
      const et = initialEndTime || lockedSubject.endTime || "";
      setStartTime(st);
      setEndTime(et);
      setCustomShift(Boolean(st && !getShiftByTimes(st, et)));
      setRoom(initialRoom ?? lockedSubject.room ?? "");
      const cpRaw = initialCampus ?? lockedSubject.campus ?? "";
      const matchedCampus = getCampusByName(cpRaw);
      setCampus(matchedCampus ? matchedCampus.name : cpRaw);
      setMapUrl(
        initialMapUrl || (matchedCampus ? matchedCampus.mapUrl : lockedSubject.mapUrl || "")
      );
      setNote("");
      return;
    }

    // Mode "extra": Thêm buổi học bù / tăng cường
    const defaultSub = lockedSubject || activeSubjects[0];
    setSubjectId(defaultSub?.id || "");
    setDate(initialDate);
    setNote("");
    applySubjectDefaults(defaultSub);
  }, [
    open,
    mode,
    initialDate,
    lockedSubject,
    editingException,
    initialStartTime,
    initialEndTime,
    initialRoom,
    initialCampus,
    initialMapUrl,
    activeSubjects,
  ]);

  const handleSubjectChange = (newId: string) => {
    setSubjectId(newId);
    const sub = activeSubjects.find((s) => s.id === newId);
    applySubjectDefaults(sub);
  };

  const handleShiftSelect = (val: string) => {
    if (val === "custom") {
      setCustomShift(true);
      return;
    }
    setCustomShift(false);
    const found = STUDY_SHIFTS.find((s) => String(s.id) === val);
    if (found) {
      setStartTime(found.startTime);
      setEndTime(found.endTime);
    } else {
      setStartTime("");
      setEndTime("");
    }
  };

  const handleCampusSelect = (val: string) => {
    setCampus(val);
    const found = CAMPUSES.find((c) => c.name === val);
    setMapUrl(found ? found.mapUrl : "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const targetSubId = lockedSubject?.id || subjectId;
    if (!targetSubId) {
      setError("Vui lòng chọn môn học.");
      return;
    }
    if (!date) {
      setError("Vui lòng chọn ngày học.");
      return;
    }

    const exType: ScheduleExceptionType = editingException
      ? editingException.type
      : mode;

    const exception: ScheduleException = {
      id:
        editingException?.id ||
        `ex-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: exType,
      ...(exType === "reschedule"
        ? { originalDate: editingException?.originalDate || originalDate || initialDate }
        : {}),
      date,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      room: room.trim() || undefined,
      campus: campus || undefined,
      mapUrl: mapUrl || undefined,
      note: note.trim() || undefined,
    };

    setSaving(true);
    const res = await onSave({
      subjectId: targetSubId,
      exception,
      isEdit: Boolean(editingException),
    });
    setSaving(false);

    if (res.success) {
      onOpenChange(false);
    } else {
      setError(res.error || "Không thể lưu điều chỉnh lịch học.");
    }
  };

  const titleText = editingException
    ? editingException.type === "extra"
      ? "Chỉnh sửa buổi học bù"
      : "Chỉnh sửa buổi đổi lịch"
    : mode === "reschedule"
    ? "Đổi lịch buổi học"
    : "Thêm buổi học";

  const shiftSelectValue = customShift
    ? "custom"
    : getShiftByTimes(startTime, endTime)
    ? String(getShiftByTimes(startTime, endTime)!.id)
    : "";

  const effectiveOriginalDate = editingException?.originalDate || originalDate;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 rounded-lg border-border/80 bg-card overflow-hidden [&>button.absolute]:hidden">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 px-4 py-3 border-b border-border/70 space-y-0">
          <DialogTitle className="text-base font-bold text-foreground tracking-tight truncate">
            {titleText}
          </DialogTitle>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => onOpenChange(false)}
            className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted shrink-0 cursor-pointer"
            title="Đóng"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          {error && (
            <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Môn học */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Môn học</span>
            </Label>
            {lockedSubject ? (
              <div className="h-10 px-3 rounded-md border border-border/70 bg-muted/40 flex items-center gap-2 min-w-0">
                <span
                  className="w-14 h-5 inline-flex items-center justify-center rounded-xs text-[10px] font-mono font-bold text-white shrink-0 truncate"
                  style={{ backgroundColor: lockedSubject.color || "#7D39EB" }}
                >
                  {lockedSubject.code}
                </span>
                <span className="text-sm font-semibold text-foreground truncate">
                  {lockedSubject.name}
                </span>
              </div>
            ) : activeSubjects.length > 0 ? (
              <select
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-border/80 bg-background text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {activeSubjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    [{sub.code}] {sub.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-2.5 rounded-md border border-dashed border-border/70 text-xs text-muted-foreground">
                Chưa có môn học nào đang học để thêm buổi.
              </div>
            )}
          </div>

          {/* Ngày gốc (nếu đổi lịch) & Ngày học mới */}
          <div
            className={cn(
              "grid gap-3",
              mode === "reschedule" || editingException?.type === "reschedule"
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-1"
            )}
          >
            {(mode === "reschedule" || editingException?.type === "reschedule") && (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Ngày gốc</span>
                </Label>
                <div className="h-10 px-3 rounded-md border border-border/70 bg-muted/40 flex items-center text-sm font-mono font-semibold text-muted-foreground">
                  {formatDateDisplayVi(effectiveOriginalDate || initialDate)}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <span>
                  {mode === "reschedule" || editingException?.type === "reschedule"
                    ? "Ngày học mới"
                    : "Ngày học"}
                </span>
              </Label>
              <ScheduleDatePicker value={date} onChange={setDate} />
            </div>
          </div>

          {/* Ca học, Phòng, Cơ sở */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Ca học</span>
              </Label>
              <select
                value={shiftSelectValue}
                onChange={(e) => handleShiftSelect(e.target.value)}
                className="w-full h-10 px-2.5 rounded-md border border-border/80 bg-background text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Phòng</span>
              </Label>
              <Input
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="VD: B.304"
                className="h-10 rounded-md text-xs font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Cơ sở</span>
              </Label>
              <select
                value={campus}
                onChange={(e) => handleCampusSelect(e.target.value)}
                className="w-full h-10 px-2.5 rounded-md border border-border/80 bg-background text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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

          {/* Giờ tùy chỉnh */}
          {customShift && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Giờ bắt đầu</span>
                </Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-10 rounded-md text-xs font-mono font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Giờ kết thúc</span>
                </Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="h-10 rounded-md text-xs font-mono font-semibold"
                />
              </div>
            </div>
          )}

          {/* Ghi chú */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Ghi chú</span>
            </Label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                mode === "reschedule"
                  ? "VD: Đổi phòng, Dời sang chiều..."
                  : "VD: Học bù, Ôn thi..."
              }
              className="h-10 rounded-md text-xs"
            />
          </div>

          {/* Nút hành động */}
          <div className="pt-2 border-t border-border/60 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-10 sm:h-9 px-4 rounded-md text-xs font-semibold cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={saving || (!lockedSubject && activeSubjects.length === 0)}
              className="h-10 sm:h-9 px-4 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-bold cursor-pointer"
            >
              {saving ? "Đang lưu..." : "Lưu"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
