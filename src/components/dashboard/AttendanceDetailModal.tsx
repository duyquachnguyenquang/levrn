"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Subject,
  AttendanceRecord,
  AttendanceStatus,
  ATTENDANCE_STATUS_MAP,
  CourseGrade,
} from "@/lib/types";
import {
  Pencil,
  X,
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  FileText,
  History,
  MapPin,
  User,
  Trash2,
  Link2,
  MessageSquarePlus,
  Minus,
  Plus,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getLocalDateKey } from "@/lib/checkinUtils";
import {
  calculateOptOutAttendanceStats,
  computeLinkedAttendanceGradeScore,
  findDefaultAttendanceComponent,
  findLinkedAttendanceComponent,
} from "@/lib/attendanceGradeUtils";

interface AttendanceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  subject: Subject | null;
  attendanceRecords: AttendanceRecord[];
  courseGrade?: CourseGrade | null;
  onSave: (params: {
    subject: Subject;
    date: string;
    time?: string;
    status: AttendanceStatus;
    notes?: string;
    recordId?: string;
  }) => Promise<{ success: boolean; message: string }>;
  onDeleteRecord?: (recordId: string) => Promise<void>;
  onMarkAbsence?: (
    subject: Subject,
    dateStr: string,
    status: "absent" | "excused" | "late",
    notes?: string
  ) => Promise<void>;
  onClearAbsence?: (subjectId: string, dateStr: string) => Promise<void>;
  onAdjustParticipation?: (subject: Subject, delta: number) => Promise<void>;
}

export function AttendanceDetailModal({
  isOpen,
  onClose,
  subject,
  attendanceRecords,
  courseGrade,
  onSave,
  onDeleteRecord,
  onMarkAbsence,
  onClearAbsence,
  onAdjustParticipation,
}: AttendanceDetailModalProps) {
  // Chế độ: Mặc định ở dạng Cố định (View mode) theo Rule 1.10
  const [isEditing, setIsEditing] = useState<boolean>(false);

  // State form chỉnh sửa
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [date, setDate] = useState<string>("");
  const [time, setTime] = useState<string>("");
  const [status, setStatus] = useState<AttendanceStatus>("absent");
  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const todayKey = useMemo(() => getLocalDateKey(new Date()), []);

  // Danh sách các bản ghi ngoại lệ (vắng / có phép / đi trễ) của môn học
  const subjectRecords = useMemo(() => {
    if (!subject) return [];
    return attendanceRecords
      .filter((r) => r.subjectId === subject.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [subject, attendanceRecords]);

  const exceptionRecords = useMemo(() => {
    return subjectRecords.filter(
      (r) => r.status === "absent" || r.status === "excused" || r.status === "late"
    );
  }, [subjectRecords]);

  // Thống kê chuyên cần tự động (Opt-out)
  const stats = useMemo(() => {
    if (!subject) {
      return {
        totalScheduled: 15,
        elapsedSessions: 0,
        lateCount: 0,
        absentCount: 0,
        excusedCount: 0,
        attendedCount: 0,
        totalAbsences: 0,
        attendanceRate: 100,
      };
    }
    return calculateOptOutAttendanceStats(subject, subjectRecords, todayKey);
  }, [subject, subjectRecords, todayKey]);

  const linkedComp = useMemo(
    () => (courseGrade ? findLinkedAttendanceComponent(courseGrade) : null),
    [courseGrade]
  );
  const defaultAttendanceComp = useMemo(
    () => (courseGrade ? findDefaultAttendanceComponent(courseGrade) : null),
    [courseGrade]
  );
  const linkedCalc = useMemo(() => {
    if (!linkedComp?.attendanceLink?.enabled) return null;
    return computeLinkedAttendanceGradeScore(
      linkedComp.attendanceLink,
      stats.absentCount,
      stats.excusedCount,
      stats.totalScheduled
    );
  }, [linkedComp, stats.absentCount, stats.excusedCount, stats.totalScheduled]);

  // Reset form khi mở modal
  useEffect(() => {
    if (isOpen && subject) {
      setIsEditing(false);
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");

      setSelectedRecordId(null);
      setDate(getLocalDateKey(now));
      setTime(subject.startTime || `${hours}:${minutes}`);
      setStatus("absent");
      setNotes("");
    }
  }, [isOpen, subject]);

  if (!subject) return null;

  // Chuyển sang sửa một buổi cụ thể
  const handleEditRecord = (rec: AttendanceRecord) => {
    setSelectedRecordId(rec.id);
    setDate(rec.date);
    if (rec.checkinTime) {
      const d = new Date(rec.checkinTime);
      if (!isNaN(d.getTime())) {
        const hh = String(d.getHours()).padStart(2, "0");
        const mm = String(d.getMinutes()).padStart(2, "0");
        setTime(`${hh}:${mm}`);
      } else if (/^\d{1,2}:\d{2}/.test(rec.checkinTime)) {
        setTime(rec.checkinTime.slice(0, 5));
      } else {
        setTime(rec.startTime || "07:30");
      }
    } else {
      setTime(rec.startTime || "07:30");
    }
    setStatus(rec.status);
    setNotes(rec.notes || "");
    setIsEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) {
      alert("Vui lòng chọn ngày học");
      return;
    }

    setIsSubmitting(true);
    try {
      if (status === "present" && onClearAbsence) {
        await onClearAbsence(subject.id, date);
        setIsEditing(false);
      } else if (
        (status === "absent" || status === "excused" || status === "late") &&
        onMarkAbsence
      ) {
        await onMarkAbsence(subject, date, status, notes.trim() || undefined);
        setIsEditing(false);
      } else {
        const res = await onSave({
          subject,
          date,
          time,
          status,
          notes: notes.trim() || undefined,
          recordId: selectedRecordId || undefined,
        });
        if (res.success) {
          setIsEditing(false);
        }
      }
    } catch (err) {
      console.error("Lỗi cập nhật chuyên cần:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearRecord = async (rec: AttendanceRecord) => {
    if (onClearAbsence) {
      await onClearAbsence(rec.subjectId, rec.date);
    } else if (onDeleteRecord) {
      await onDeleteRecord(rec.id);
    }
    if (selectedRecordId === rec.id) {
      setSelectedRecordId(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {/* Bo góc 5-10% (rounded-lg) và ẩn nút đóng mặc định theo Rule 1.6 & 1.12 */}
      <DialogContent className="sm:max-w-[560px] rounded-lg border border-border/80 bg-card p-6 shadow-sm [&>button.absolute]:hidden max-h-[90vh] overflow-y-auto">
        {/* Header 3 thành phần cùng hàng đồng kích thước (Rule 1.10 & 1.12) */}
        <DialogHeader className="p-0 space-y-0">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-border/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
              {/* Header tinh gọn, không dòng chữ dư thừa (Rule 1.1) */}
              <DialogTitle className="text-base font-semibold text-foreground truncate">
                {isEditing ? "Ghi nhận ngày vắng" : "Chi tiết chuyên cần"}
              </DialogTitle>
            </div>

            {/* Nút Chỉnh sửa và Nút Thoát CÙNG HÀNG ĐỒNG KÍCH THƯỚC (Rule 1.10, 1.12) */}
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                type="button"
                variant={isEditing ? "default" : "outline"}
                size="icon"
                onClick={() => setIsEditing(!isEditing)}
                className={cn(
                  "h-8 w-8 rounded-md transition-colors active:scale-95",
                  isEditing
                    ? "bg-[#C6FF33] text-[#7D39EB] border-[#C6FF33] hover:bg-[#b8f224]"
                    : "border-border/80 hover:bg-muted text-muted-foreground hover:text-foreground"
                )}
                title={isEditing ? "Quay lại chế độ xem chi tiết" : "Chỉnh sửa thời gian điểm danh"}
                aria-label={isEditing ? "Quay lại" : "Chỉnh sửa"}
              >
                <Pencil className="h-4 w-4" />
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onClose}
                className="h-8 w-8 rounded-md border border-border/80 hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 transition-colors active:scale-95"
                title="Đóng"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* 1. CHẾ ĐỘ XEM CỐ ĐỊNH (VIEW MODE - Rule 1.10) */}
        {!isEditing ? (
          <div className="space-y-4 pt-3 text-left">
            {/* THÔNG TIN MÔN HỌC */}
            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                Môn học
              </Label>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-semibold text-xs px-2 py-0.5 rounded-md bg-muted/70 text-foreground border border-border/80">
                  #{subject.code}
                </span>
                <span className="text-base font-bold text-foreground">
                  {subject.name}
                </span>
                {subject.credits !== undefined && subject.credits !== null && (
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-md bg-muted text-muted-foreground"
                    title={subject.credits === 0 ? "Môn điều kiện (không tính GPA)" : undefined}
                  >
                    {subject.credits} tín chỉ
                  </span>
                )}
              </div>
            </div>

            {/* THÔNG SỐ CHUYÊN CẦN TỰ ĐỘNG (Rule 1.9 Flat fields) */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  Có mặt
                </Label>
                <div className="text-sm font-semibold text-foreground font-mono tabular-nums">
                  {stats.attendedCount}/{stats.totalScheduled} buổi
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                  Vắng
                </Label>
                <div className="text-sm font-semibold text-foreground font-mono tabular-nums">
                  {stats.totalAbsences} buổi
                  {stats.excusedCount > 0 && (
                    <span className="text-xs text-muted-foreground font-normal ml-1">
                      ({stats.excusedCount} phép)
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                  Đi trễ
                </Label>
                <div className="text-sm font-semibold text-foreground font-mono tabular-nums">
                  {stats.lateCount} buổi
                </div>
              </div>
            </div>

            {/* LIÊN KẾT ĐIỂM CHUYÊN CẦN & PHÁT BIỂU */}
            {courseGrade && courseGrade.gradingMethod === "components" && (
              <div className="pt-3 border-t border-border/50 space-y-2">
                {linkedComp && linkedComp.attendanceLink?.enabled && linkedCalc ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="space-y-0.5 min-w-0">
                      <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                        <Link2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate">{linkedComp.name} ({linkedComp.weight}%)</span>
                      </Label>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-base font-semibold font-mono tabular-nums text-primary">
                          {linkedCalc.totalScore.toFixed(2)}/10
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                          Điểm danh {linkedCalc.attendanceScore}/{linkedComp.attendanceLink.maxAttendancePoints}
                          {linkedCalc.participationScore > 0
                            ? ` · Phát biểu +${linkedCalc.participationScore}`
                            : ""}
                        </span>
                      </div>
                    </div>

                    {onAdjustParticipation && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs text-muted-foreground flex items-center gap-1 mr-1">
                          <MessageSquarePlus className="w-3.5 h-3.5" />
                          <span>Phát biểu</span>
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => onAdjustParticipation(subject, -1)}
                          disabled={(linkedComp.attendanceLink.participationCount || 0) <= 0}
                          className="h-8 w-8 rounded-md border-border/80"
                          title="Giảm 1 lần phát biểu"
                          aria-label="Giảm 1 lần phát biểu"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </Button>
                        <span className="w-7 text-center text-sm font-mono font-semibold tabular-nums">
                          {linkedComp.attendanceLink.participationCount || 0}
                        </span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => onAdjustParticipation(subject, 1)}
                          className="h-8 w-8 rounded-md border-primary/60 text-primary hover:bg-primary/10"
                          title={`Cộng 1 lần phát biểu (+${linkedComp.attendanceLink.pointsPerParticipation}đ)`}
                          aria-label="Cộng 1 lần phát biểu"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                ) : defaultAttendanceComp && onAdjustParticipation ? (
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>Chưa liên kết bảng điểm</span>
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onAdjustParticipation(subject, 0)}
                      className="h-8 px-3 rounded-md text-xs font-medium border-primary/50 text-primary hover:bg-primary/10"
                    >
                      Liên kết cột {defaultAttendanceComp.name}
                    </Button>
                  </div>
                ) : null}
              </div>
            )}

            {/* THỜI GIAN & ĐỊA ĐIỂM HỌC */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/40">
              {(subject.startTime || subject.endTime) && (
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                    Khung giờ học
                  </Label>
                  <div className="text-xs font-semibold text-foreground font-mono">
                    {subject.startTime} - {subject.endTime}
                  </div>
                </div>
              )}

              {(subject.room || subject.campus) && (
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                    Địa điểm học
                  </Label>
                  <div className="text-xs font-semibold text-foreground truncate">
                    {subject.room ? `P.${subject.room}` : ""}
                    {subject.room && subject.campus ? " • " : ""}
                    {subject.campus || ""}
                  </div>
                </div>
              )}

              {subject.instructor && (
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-muted-foreground" />
                    Giảng viên
                  </Label>
                  <div className="text-xs font-semibold text-foreground">
                    {subject.instructor}
                  </div>
                </div>
              )}
            </div>

            {/* DANH SÁCH NGÀY VẮNG / ĐI TRỄ */}
            <div className="space-y-2 pt-2 border-t border-border/50">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-muted-foreground" />
                  Ngày vắng & đi trễ ({exceptionRecords.length})
                </Label>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRecordId(null);
                    setStatus("absent");
                    setIsEditing(true);
                  }}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ghi nhận vắng</span>
                </button>
              </div>

              {exceptionRecords.length > 0 ? (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {exceptionRecords.map((rec) => {
                    const statusMeta = ATTENDANCE_STATUS_MAP[rec.status];

                    return (
                      <div
                        key={rec.id}
                        className="p-2.5 rounded-md border border-border/60 hover:bg-muted/30 text-xs flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-foreground font-mono tabular-nums shrink-0">
                            {rec.date}
                          </span>
                          {rec.notes && (
                            <span className="text-[11px] text-muted-foreground truncate">
                              {rec.notes}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[10px] font-semibold",
                              statusMeta.color
                            )}
                          >
                            {statusMeta.label}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => handleEditRecord(rec)}
                            className="h-7 w-7 rounded-md border-border/70 hover:bg-muted text-muted-foreground hover:text-foreground"
                            title="Chỉnh sửa"
                            aria-label="Chỉnh sửa"
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => handleClearRecord(rec)}
                            className="h-7 w-7 rounded-md border-border/70 hover:bg-rose-500/10 hover:text-rose-500 text-muted-foreground"
                            title="Gỡ ghi nhận (trả về có mặt)"
                            aria-label="Gỡ ghi nhận"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-5 text-center text-muted-foreground text-xs">
                  Chưa vắng buổi nào · Các buổi đã học tự động tính có mặt
                </div>
              )}
            </div>

            {/* Footer hành động xem: Text-only Đóng (Rule 1.2) */}
            <div className="flex items-center justify-end pt-3 border-t border-border/60">
              <Button
                type="button"
                onClick={onClose}
                className="rounded-md h-9 px-4 text-xs font-bold bg-muted text-foreground hover:bg-muted/80 border border-border/70"
              >
                Đóng
              </Button>
            </div>
          </div>
        ) : (
          /* 2. CHẾ ĐỘ CHỈNH SỬA (EDIT MODE - Rule 1.10) */
          <form onSubmit={handleSubmit} className="space-y-4 pt-3 text-left">
            {/* Thông tin môn học view mode */}
            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                Môn học
              </Label>
              <div className="flex items-center gap-2 py-1">
                <span
                  className="font-mono font-bold text-xs px-2 py-0.5 rounded-md shrink-0"
                  style={{
                    backgroundColor: `${subject.color || "#7D39EB"}20`,
                    color: subject.color || "#7D39EB",
                  }}
                >
                  {subject.code}
                </span>
                <span className="text-sm font-bold text-foreground truncate">
                  {subject.name}
                </span>
              </div>
            </div>

            {/* Ngày điểm danh */}
            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                Ngày điểm danh
              </Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="rounded-md border-border/80 h-9 text-sm font-medium focus-visible:ring-primary"
              />
            </div>

            {/* Thời gian điểm danh */}
            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                Giờ điểm danh (Giờ : Phút)
              </Label>
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                className="rounded-md border-border/80 h-9 text-sm font-mono font-medium focus-visible:ring-primary"
              />
            </div>

            {/* Trạng thái chuyên cần */}
            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground" />
                Trạng thái
              </Label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
                className="w-full h-9 rounded-md border border-border/80 bg-background px-3 text-sm font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="absent">Vắng không phép</option>
                <option value="excused">Vắng có phép</option>
                <option value="late">Đi trễ</option>
                <option value="present">Có mặt (Gỡ vắng)</option>
              </select>
            </div>

            {/* Ghi chú */}
            <div className="space-y-1">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-muted-foreground" />
                Ghi chú
              </Label>
              <Input
                type="text"
                placeholder="VD: Nghỉ ốm có giấy phép..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded-md border-border/80 h-9 text-sm focus-visible:ring-primary"
              />
            </div>

            {/* Footer hành động: Text-only theo Rule 1.2 */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditing(false)}
                className="rounded-md h-9 px-4 text-xs font-bold border-border/80 text-muted-foreground hover:text-foreground active:scale-95"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-md h-9 px-4 text-xs font-semibold bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] active:scale-95"
              >
                {isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
