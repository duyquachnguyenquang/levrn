"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarqueeText } from "@/components/ui/marquee-text";
import {
  BookOpen,
  Calendar,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Hash,
  Layers,
  ListChecks,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { AttendanceRecord, Subject, WEEKDAYS } from "@/lib/types";
import { BulkMakeupItem } from "@/hooks/useAttendance";
import { formatLocalDateKey, getEffectiveWeeklySlots } from "@/lib/scheduleUtils";
import { calculateAttendedCount, hasValidAttendanceCheckin } from "@/lib/checkinUtils";
import { cn } from "@/lib/utils";

export interface MissedSessionItem {
  key: string; // `${subject.id}__${dateStr}`
  dateStr: string; // YYYY-MM-DD
  subject: Subject;
  startTime?: string;
  endTime?: string;
  room?: string;
  weekNumber: number;
}

interface SchedulePhase {
  id: string;
  fromWeek: number;
  toWeek: number;
  days: number[]; // 0: CN, 1: T2 .. 6: T7
}

interface BulkMakeupAttendanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  missedSessions: MissedSessionItem[];
  subjects: Subject[];
  attendanceRecords: AttendanceRecord[];
  todayKey: string;
  onConfirm: (
    items: BulkMakeupItem[]
  ) => Promise<{ success: boolean; count?: number; message?: string }>;
}

function formatDateShort(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return dateStr;
  const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const dd = String(parts[2]).padStart(2, "0");
  const mm = String(parts[1]).padStart(2, "0");
  return `${dayNames[d.getDay()]}, ${dd}/${mm}/${parts[0]}`;
}

function parseDateKey(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return null;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return isNaN(d.getTime()) ? null : d;
}

export function BulkMakeupAttendanceModal({
  open,
  onOpenChange,
  missedSessions,
  subjects,
  attendanceRecords,
  todayKey,
  onConfirm,
}: BulkMakeupAttendanceModalProps) {
  // Chế độ: "schedule" (Theo lịch học) | "phases" (Theo giai đoạn)
  const [activeTab, setActiveTab] = useState<"schedule" | "phases">("schedule");

  // --- STATE TAB 1: THEO LỊCH HỌC ---
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");
  const [fromWeekFilter, setFromWeekFilter] = useState<string>("");
  const [toWeekFilter, setToWeekFilter] = useState<string>("");
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  // --- STATE TAB 2: THEO GIAI ĐOẠN ---
  const [phaseSubjectId, setPhaseSubjectId] = useState<string>("");
  const [phaseStartDate, setPhaseStartDate] = useState<string>("");
  const [phases, setPhases] = useState<SchedulePhase[]>([]);
  const [extraDateInput, setExtraDateInput] = useState<string>("");
  const [extraDates, setExtraDates] = useState<string[]>([]);
  const [excludedPhaseDates, setExcludedPhaseDates] = useState<Set<string>>(new Set());

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Kiểm tra 1 môn + ngày đã điểm danh chưa
  const isAlreadyCheckedIn = React.useCallback(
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

  // Số buổi đã học hiện tại của 1 môn
  const getAttendedCount = React.useCallback(
    (subjectId: string) => {
      const subRecords = attendanceRecords.filter((r) => r.subjectId === subjectId);
      return calculateAttendedCount(subRecords, todayKey);
    },
    [attendanceRecords, todayKey]
  );

  // Khởi tạo phases mặc định khi chọn môn ở Tab 2
  const initPhasesForSubject = React.useCallback(
    (sub: Subject | undefined) => {
      if (!sub) {
        setPhaseStartDate("");
        setPhases([]);
        setExtraDates([]);
        setExcludedPhaseDates(new Set());
        return;
      }

      const startStr = sub.startDate || todayKey;
      setPhaseStartDate(startStr);

      const slots = getEffectiveWeeklySlots(sub);
      const defaultDays = Array.from(new Set(slots.map((s) => s.dayOfWeek)));
      const fallbackDay = parseDateKey(startStr)?.getDay() ?? 1;
      const days = defaultDays.length > 0 ? defaultDays : [fallbackDay];

      // Tính tuần hiện tại dựa trên startDate và todayKey
      const startD = parseDateKey(startStr);
      const todayD = parseDateKey(todayKey);
      let currentWeek = sub.totalWeeks || 15;
      if (startD && todayD && todayD >= startD) {
        const diffDays = Math.floor((todayD.getTime() - startD.getTime()) / 86400000);
        currentWeek = Math.max(1, Math.min(sub.totalWeeks || 15, Math.floor(diffDays / 7) + 1));
      }

      // Nếu slot của môn đã có cấu hình fromWeek/toWeek riêng thì nhóm theo giai đoạn sẵn
      const hasCustomRanges = slots.some((s) => s.fromWeek || s.toWeek);
      if (hasCustomRanges && slots.length > 0) {
        const grouped = new Map<string, SchedulePhase>();
        slots.forEach((s, idx) => {
          const fw = s.fromWeek || 1;
          const tw = Math.min(s.toWeek || sub.totalWeeks || 15, currentWeek);
          const gKey = `${fw}__${Math.max(fw, tw)}`;
          const existing = grouped.get(gKey);
          if (existing) {
            if (!existing.days.includes(s.dayOfWeek)) {
              existing.days.push(s.dayOfWeek);
            }
          } else {
            grouped.set(gKey, {
              id: `phase-init-${idx}-${Date.now()}`,
              fromWeek: fw,
              toWeek: Math.max(fw, tw),
              days: [s.dayOfWeek],
            });
          }
        });
        setPhases(Array.from(grouped.values()).sort((a, b) => a.fromWeek - b.fromWeek));
      } else {
        setPhases([
          {
            id: `phase-1-${Date.now()}`,
            fromWeek: 1,
            toWeek: currentWeek,
            days,
          },
        ]);
      }

      setExtraDates([]);
      setExtraDateInput("");
      setExcludedPhaseDates(new Set());
    },
    [todayKey]
  );

  // Reset khi mở modal
  useEffect(() => {
    if (open) {
      setSelectedSubjectId("all");
      setFromWeekFilter("");
      setToWeekFilter("");
      setSelectedKeys(new Set(missedSessions.map((s) => s.key)));
      setActiveTab(missedSessions.length > 0 ? "schedule" : "phases");
      setIsSubmitting(false);

      const defaultSub =
        missedSessions[0]?.subject ||
        subjects.find((s) => !s.isCompleted) ||
        subjects[0];
      if (defaultSub) {
        setPhaseSubjectId(defaultSub.id);
        initPhasesForSubject(defaultSub);
      } else {
        setPhaseSubjectId("");
        initPhasesForSubject(undefined);
      }
    }
  }, [open, missedSessions, subjects, initPhasesForSubject]);

  // --- LOGIC TAB 1: THEO LỊCH HỌC ---
  const availableSubjects = useMemo(() => {
    const map = new Map<string, Subject>();
    missedSessions.forEach((item) => {
      if (!map.has(item.subject.id)) {
        map.set(item.subject.id, item.subject);
      }
    });
    return Array.from(map.values()).sort((a, b) => a.code.localeCompare(b.code));
  }, [missedSessions]);

  const filteredSessions = useMemo(() => {
    const fw = fromWeekFilter ? parseInt(fromWeekFilter, 10) : null;
    const tw = toWeekFilter ? parseInt(toWeekFilter, 10) : null;
    return missedSessions.filter((item) => {
      if (selectedSubjectId !== "all" && item.subject.id !== selectedSubjectId) {
        return false;
      }
      if (fw && !isNaN(fw) && item.weekNumber < fw) return false;
      if (tw && !isNaN(tw) && item.weekNumber > tw) return false;
      return true;
    });
  }, [missedSessions, selectedSubjectId, fromWeekFilter, toWeekFilter]);

  const selectedInFilteredCount = useMemo(() => {
    let count = 0;
    filteredSessions.forEach((s) => {
      if (selectedKeys.has(s.key)) count++;
    });
    return count;
  }, [filteredSessions, selectedKeys]);

  const isAllFilteredSelected =
    filteredSessions.length > 0 && selectedInFilteredCount === filteredSessions.length;

  const handleToggleItem = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleToggleSelectAllFiltered = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (isAllFilteredSelected) {
        filteredSessions.forEach((s) => next.delete(s.key));
      } else {
        filteredSessions.forEach((s) => next.add(s.key));
      }
      return next;
    });
  };

  // --- LOGIC TAB 2: THEO GIAI ĐOẠN ---
  const selectedPhaseSubject = useMemo(
    () => subjects.find((s) => s.id === phaseSubjectId),
    [subjects, phaseSubjectId]
  );

  const handleSelectPhaseSubject = (subId: string) => {
    setPhaseSubjectId(subId);
    const sub = subjects.find((s) => s.id === subId);
    initPhasesForSubject(sub);
  };

  const handleAddPhase = () => {
    const lastPhase = phases[phases.length - 1];
    const nextFrom = lastPhase ? lastPhase.toWeek + 1 : 1;
    const maxW = selectedPhaseSubject?.totalWeeks || 15;
    const nextTo = Math.max(nextFrom, Math.min(maxW, nextFrom + 4));
    const defaultDays = lastPhase?.days ? [...lastPhase.days] : [1];

    setPhases((prev) => [
      ...prev,
      {
        id: `phase-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        fromWeek: nextFrom,
        toWeek: nextTo,
        days: defaultDays,
      },
    ]);
  };

  const handleUpdatePhase = (id: string, patch: Partial<SchedulePhase>) => {
    setPhases((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleTogglePhaseDay = (phaseId: string, dayVal: number) => {
    setPhases((prev) =>
      prev.map((p) => {
        if (p.id !== phaseId) return p;
        const exists = p.days.includes(dayVal);
        const nextDays = exists
          ? p.days.filter((d) => d !== dayVal)
          : [...p.days, dayVal];
        return { ...p, days: nextDays };
      })
    );
  };

  const handleRemovePhase = (id: string) => {
    setPhases((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAddExtraDate = () => {
    if (!extraDateInput || extraDateInput > todayKey) return;
    if (!extraDates.includes(extraDateInput)) {
      setExtraDates((prev) => [...prev, extraDateInput].sort());
    }
    setExcludedPhaseDates((prev) => {
      const next = new Set(prev);
      next.delete(extraDateInput);
      return next;
    });
    setExtraDateInput("");
  };

  // Sinh danh sách ngày từ các giai đoạn + ngày lẻ
  const generatedPhaseDates = useMemo(() => {
    if (!selectedPhaseSubject) return [];
    const dateMap = new Map<
      string,
      { dateStr: string; weekNumber: number; isChecked: boolean; isExtra: boolean }
    >();

    const startD = parseDateKey(phaseStartDate);
    if (startD) {
      phases.forEach((phase) => {
        const fw = Math.max(1, phase.fromWeek || 1);
        const tw = Math.max(fw, phase.toWeek || fw);
        for (let w = fw; w <= tw; w++) {
          phase.days.forEach((dow) => {
            const dayDiff = (dow - startD.getDay() + 7) % 7;
            const sessionTime = startD.getTime() + ((w - 1) * 7 + dayDiff) * 86400000;
            const d = new Date(sessionTime);
            const dateStr = formatLocalDateKey(d);
            if (dateStr > todayKey) return;
            if (!dateMap.has(dateStr)) {
              dateMap.set(dateStr, {
                dateStr,
                weekNumber: w,
                isChecked: isAlreadyCheckedIn(selectedPhaseSubject.id, dateStr),
                isExtra: false,
              });
            }
          });
        }
      });
    }

    extraDates.forEach((dateStr) => {
      if (dateStr > todayKey) return;
      let weekNumber = 1;
      const d = parseDateKey(dateStr);
      if (startD && d) {
        const diffDays = Math.floor((d.getTime() - startD.getTime()) / 86400000);
        weekNumber = Math.max(1, Math.floor(diffDays / 7) + 1);
      }
      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, {
          dateStr,
          weekNumber,
          isChecked: isAlreadyCheckedIn(selectedPhaseSubject.id, dateStr),
          isExtra: true,
        });
      }
    });

    return Array.from(dateMap.values()).sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  }, [selectedPhaseSubject, phaseStartDate, phases, extraDates, todayKey, isAlreadyCheckedIn]);

  const phaseSelectableDates = useMemo(
    () => generatedPhaseDates.filter((d) => !d.isChecked),
    [generatedPhaseDates]
  );

  const selectedPhaseItems = useMemo(
    () => phaseSelectableDates.filter((d) => !excludedPhaseDates.has(d.dateStr)),
    [phaseSelectableDates, excludedPhaseDates]
  );

  const handleTogglePhaseDate = (dateStr: string) => {
    setExcludedPhaseDates((prev) => {
      const next = new Set(prev);
      if (next.has(dateStr)) next.delete(dateStr);
      else next.add(dateStr);
      return next;
    });
  };

  // Tổng số buổi sẽ được điểm danh bù theo tab hiện tại
  const submitCount =
    activeTab === "schedule" ? selectedInFilteredCount : selectedPhaseItems.length;

  // Dự kiến tiến độ môn học đang chọn
  const progressPreview = useMemo(() => {
    if (activeTab === "schedule") {
      if (selectedSubjectId === "all") return null;
      const sub = availableSubjects.find((s) => s.id === selectedSubjectId);
      if (!sub) return null;
      const current = getAttendedCount(sub.id);
      const total = sub.totalWeeks || 15;
      return {
        code: sub.code,
        current,
        after: current + selectedInFilteredCount,
        total,
      };
    } else {
      if (!selectedPhaseSubject) return null;
      const current = getAttendedCount(selectedPhaseSubject.id);
      const total = selectedPhaseSubject.totalWeeks || 15;
      return {
        code: selectedPhaseSubject.code,
        current,
        after: current + selectedPhaseItems.length,
        total,
      };
    }
  }, [
    activeTab,
    selectedSubjectId,
    availableSubjects,
    selectedInFilteredCount,
    selectedPhaseSubject,
    selectedPhaseItems.length,
    getAttendedCount,
  ]);

  const handleSubmit = async () => {
    let itemsToSubmit: BulkMakeupItem[] = [];

    if (activeTab === "schedule") {
      itemsToSubmit = filteredSessions
        .filter((s) => selectedKeys.has(s.key))
        .map((s) => ({
          dateStr: s.dateStr,
          subject: s.subject,
          startTime: s.startTime,
          endTime: s.endTime,
          room: s.room,
        }));
    } else if (selectedPhaseSubject) {
      itemsToSubmit = selectedPhaseItems.map((d) => ({
        dateStr: d.dateStr,
        subject: selectedPhaseSubject,
        startTime: selectedPhaseSubject.startTime,
        endTime: selectedPhaseSubject.endTime,
        room: selectedPhaseSubject.room,
      }));
    }

    if (itemsToSubmit.length === 0) return;

    setIsSubmitting(true);
    try {
      const res = await onConfirm(itemsToSubmit);
      if (res.success) {
        onOpenChange(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-w-[calc(100vw-24px)] p-4 sm:p-5 rounded-lg border border-border bg-card shadow-2xl [&>button.absolute]:hidden overflow-hidden">
        {/* Header cùng hàng đồng kích thước với nút Thoát */}
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-3 border-b border-border/60">
          <DialogTitle className="flex items-center gap-2 text-base sm:text-lg font-black tracking-tight text-foreground">
            <ListChecks className="h-4 w-4 text-[#7D39EB] shrink-0" />
            <span>Điểm danh bù hàng loạt</span>
          </DialogTitle>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
            className="h-8 w-8 rounded-md border border-border/80 bg-background hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
            title="Đóng"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        {/* Chuyển chế độ: Theo lịch học / Theo giai đoạn */}
        <div className="flex items-center rounded-md bg-muted/60 p-0.5 border border-border/70">
          <button
            type="button"
            onClick={() => setActiveTab("schedule")}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer",
              activeTab === "schedule"
                ? "bg-[#7D39EB] text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
            <span>Theo lịch ({missedSessions.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("phases")}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer",
              activeTab === "phases"
                ? "bg-[#7D39EB] text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Layers className="h-3.5 w-3.5 shrink-0" />
            <span>Theo giai đoạn</span>
          </button>
        </div>

        {/* TAB 1: THEO LỊCH HỌC */}
        {activeTab === "schedule" && (
          <div className="space-y-3.5">
            {missedSessions.length === 0 ? (
              <div className="py-8 flex flex-col items-center justify-center text-center gap-2">
                <div className="h-10 w-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="text-sm font-bold text-foreground">
                  Không có buổi quá khứ nào chưa điểm danh theo lịch
                </p>
              </div>
            ) : (
              <>
                {/* Bộ lọc đồng cấp (flat fields) */}
                <div className="grid grid-cols-12 gap-2.5">
                  <div className="col-span-12 sm:col-span-6 space-y-1.5">
                    <Label
                      htmlFor="bulk-makeup-subject"
                      className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>Môn học</span>
                    </Label>
                    <select
                      id="bulk-makeup-subject"
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md border border-border bg-background text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-[#7D39EB] cursor-pointer"
                    >
                      <option value="all">Tất cả ({missedSessions.length})</option>
                      {availableSubjects.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.code} - {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-6 sm:col-span-3 space-y-1.5">
                    <Label
                      htmlFor="bulk-makeup-from-week"
                      className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                    >
                      <Hash className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>Từ tuần</span>
                    </Label>
                    <Input
                      id="bulk-makeup-from-week"
                      type="number"
                      min={1}
                      max={52}
                      placeholder="1"
                      value={fromWeekFilter}
                      onChange={(e) => setFromWeekFilter(e.target.value)}
                      className="h-9 rounded-md text-xs font-mono font-bold border-border bg-background"
                    />
                  </div>

                  <div className="col-span-6 sm:col-span-3 space-y-1.5">
                    <Label
                      htmlFor="bulk-makeup-to-week"
                      className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                    >
                      <Hash className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>Đến tuần</span>
                    </Label>
                    <Input
                      id="bulk-makeup-to-week"
                      type="number"
                      min={1}
                      max={52}
                      placeholder="15"
                      value={toWeekFilter}
                      onChange={(e) => setToWeekFilter(e.target.value)}
                      className="h-9 rounded-md text-xs font-mono font-bold border-border bg-background"
                    />
                  </div>
                </div>

                {/* Danh sách buổi chưa điểm danh */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <ListChecks className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>
                        Buổi chưa điểm danh ({selectedInFilteredCount}/{filteredSessions.length})
                      </span>
                    </Label>

                    {filteredSessions.length > 0 && (
                      <button
                        type="button"
                        onClick={handleToggleSelectAllFiltered}
                        className="text-xs font-bold text-[#7D39EB] hover:underline cursor-pointer shrink-0"
                      >
                        {isAllFilteredSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                      </button>
                    )}
                  </div>

                  {filteredSessions.length === 0 ? (
                    <div className="py-6 px-3 rounded-md border border-dashed border-border/70 text-center text-xs text-muted-foreground">
                      Không có buổi học nào khớp bộ lọc.
                    </div>
                  ) : (
                    <div className="max-h-[38vh] overflow-y-auto space-y-1.5 pr-1">
                      {filteredSessions.map((item) => {
                        const isChecked = selectedKeys.has(item.key);

                        return (
                          <div
                            key={item.key}
                            role="checkbox"
                            aria-checked={isChecked}
                            tabIndex={0}
                            onClick={() => handleToggleItem(item.key)}
                            onKeyDown={(e) => {
                              if (e.key === " " || e.key === "Enter") {
                                e.preventDefault();
                                handleToggleItem(item.key);
                              }
                            }}
                            className={cn(
                              "p-2.5 rounded-md border transition-all flex items-center justify-between gap-2.5 cursor-pointer select-none",
                              isChecked
                                ? "border-[#7D39EB] bg-[#7D39EB]/8"
                                : "border-border/70 bg-background hover:border-border"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <span
                                className={cn(
                                  "h-4 w-4 rounded-xs border flex items-center justify-center shrink-0 transition-colors",
                                  isChecked
                                    ? "bg-[#7D39EB] border-[#7D39EB] text-white"
                                    : "border-border bg-background"
                                )}
                              >
                                {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                              </span>

                              <span
                                className="w-14 h-5 inline-flex items-center justify-center text-center shrink-0 font-mono font-black text-[10px] sm:text-[11px] rounded-xs text-white truncate"
                                style={{ backgroundColor: item.subject.color || "#7D39EB" }}
                                title={item.subject.code}
                              >
                                {item.subject.code}
                              </span>

                              <div className="min-w-0 flex-1">
                                <MarqueeText
                                  text={item.subject.name}
                                  className="text-xs font-bold text-foreground"
                                />
                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
                                  <span>{formatDateShort(item.dateStr)}</span>
                                  {(item.startTime || item.subject.startTime) && (
                                    <span className="flex items-center gap-0.5">
                                      <Clock className="h-2.5 w-2.5 shrink-0" />
                                      {item.startTime || item.subject.startTime}
                                      {item.endTime || item.subject.endTime
                                        ? `-${item.endTime || item.subject.endTime}`
                                        : ""}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <span className="text-[10px] font-mono font-bold text-muted-foreground shrink-0">
                              T{item.weekNumber}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: SINH THEO GIAI ĐOẠN (VD: TUẦN 1-4: 1 BUỔI/TUẦN, TUẦN 5+: 2 BUỔI/TUẦN) */}
        {activeTab === "phases" && (
          <div className="space-y-3.5 max-h-[58vh] overflow-y-auto pr-1">
            {/* Môn học & Ngày bắt đầu tuần 1 */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-7 space-y-1.5">
                <Label
                  htmlFor="phase-subject"
                  className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                >
                  <BookOpen className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span>Môn học</span>
                </Label>
                <select
                  id="phase-subject"
                  value={phaseSubjectId}
                  onChange={(e) => handleSelectPhaseSubject(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-md border border-border bg-background text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-[#7D39EB] cursor-pointer"
                >
                  {subjects.length === 0 && <option value="">Chưa có môn học</option>}
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code} - {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5 space-y-1.5">
                <Label
                  htmlFor="phase-start-date"
                  className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                >
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span>Ngày bắt đầu (T1)</span>
                </Label>
                <Input
                  id="phase-start-date"
                  type="date"
                  max={todayKey}
                  value={phaseStartDate}
                  onChange={(e) => setPhaseStartDate(e.target.value)}
                  className="h-9 rounded-md text-xs font-mono font-bold border-border bg-background"
                />
              </div>
            </div>

            {/* Danh sách các giai đoạn theo tuần */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <Layers className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span>Giai đoạn học ({phases.length})</span>
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleAddPhase}
                  className="h-7 w-7 rounded-md border-border/80 hover:border-[#7D39EB] hover:text-[#7D39EB] cursor-pointer"
                  title="Thêm giai đoạn tuần mới (VD: Tuần 5-9 học 2 buổi/tuần)"
                  aria-label="Thêm giai đoạn tuần mới"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>

              <div className="space-y-2">
                {phases.map((phase, idx) => (
                  <div
                    key={phase.id}
                    className={cn(
                      "space-y-2",
                      idx > 0 && "pt-2.5 border-t border-border/50"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-black text-[#7D39EB] shrink-0">
                        GĐ {idx + 1}
                      </span>
                      <div className="flex items-center gap-1.5 flex-1">
                        <span className="text-[11px] text-muted-foreground font-semibold shrink-0">
                          Tuần
                        </span>
                        <Input
                          type="number"
                          min={1}
                          max={52}
                          value={phase.fromWeek}
                          onChange={(e) =>
                            handleUpdatePhase(phase.id, {
                              fromWeek: Math.max(1, parseInt(e.target.value, 10) || 1),
                            })
                          }
                          className="h-8 w-16 rounded-md text-xs font-mono font-bold text-center px-1.5"
                          aria-label="Từ tuần"
                        />
                        <span className="text-xs text-muted-foreground font-bold">–</span>
                        <Input
                          type="number"
                          min={phase.fromWeek}
                          max={52}
                          value={phase.toWeek}
                          onChange={(e) =>
                            handleUpdatePhase(phase.id, {
                              toWeek: Math.max(
                                phase.fromWeek,
                                parseInt(e.target.value, 10) || phase.fromWeek
                              ),
                            })
                          }
                          className="h-8 w-16 rounded-md text-xs font-mono font-bold text-center px-1.5"
                          aria-label="Đến tuần"
                        />
                        <span className="text-[10px] font-mono text-muted-foreground ml-auto shrink-0">
                          {phase.days.length} buổi/tuần
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={phases.length <= 1}
                        onClick={() => handleRemovePhase(phase.id)}
                        className="h-8 w-8 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-30 shrink-0 cursor-pointer"
                        title="Xóa giai đoạn"
                        aria-label="Xóa giai đoạn"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    {/* Chọn các thứ trong giai đoạn này */}
                    <div className="grid grid-cols-7 gap-1">
                      {WEEKDAYS.map((wd) => {
                        const active = phase.days.includes(wd.value);
                        return (
                          <button
                            key={wd.value}
                            type="button"
                            onClick={() => handleTogglePhaseDay(phase.id, wd.value)}
                            className={cn(
                              "h-8 rounded-md text-[11px] font-mono font-bold border transition-all cursor-pointer",
                              active
                                ? "bg-[#7D39EB] text-white border-[#7D39EB]"
                                : "bg-background text-muted-foreground border-border/80 hover:border-[#7D39EB]/60 hover:text-foreground"
                            )}
                            title={wd.fullLabel}
                          >
                            {wd.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Thêm ngày lẻ đột xuất */}
            <div className="space-y-1.5 pt-2 border-t border-border/50">
              <Label
                htmlFor="phase-extra-date"
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span>Thêm ngày học lẻ</span>
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="phase-extra-date"
                  type="date"
                  max={todayKey}
                  value={extraDateInput}
                  onChange={(e) => setExtraDateInput(e.target.value)}
                  className="h-9 flex-1 rounded-md text-xs font-mono font-bold border-border bg-background"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={!extraDateInput || extraDateInput > todayKey}
                  onClick={handleAddExtraDate}
                  className="h-9 w-9 rounded-md border-border/80 hover:border-[#7D39EB] hover:text-[#7D39EB] shrink-0 cursor-pointer"
                  title="Thêm ngày này vào danh sách"
                  aria-label="Thêm ngày lẻ"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Danh sách ngày được sinh ra để kiểm tra & chọn/bỏ chọn */}
            <div className="space-y-2 pt-2 border-t border-border/50">
              <div className="flex items-center justify-between gap-2">
                <Label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <ListChecks className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span>
                    Ngày sẽ điểm danh ({selectedPhaseItems.length}/{generatedPhaseDates.length})
                  </span>
                </Label>
                {phaseSelectableDates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedPhaseItems.length === phaseSelectableDates.length) {
                        setExcludedPhaseDates(new Set(phaseSelectableDates.map((d) => d.dateStr)));
                      } else {
                        setExcludedPhaseDates(new Set());
                      }
                    }}
                    className="text-xs font-bold text-[#7D39EB] hover:underline cursor-pointer shrink-0"
                  >
                    {selectedPhaseItems.length === phaseSelectableDates.length
                      ? "Bỏ chọn tất cả"
                      : "Chọn tất cả"}
                  </button>
                )}
              </div>

              {generatedPhaseDates.length === 0 ? (
                <div className="py-5 px-3 rounded-md border border-dashed border-border/70 text-center text-xs text-muted-foreground">
                  Không có ngày học nào ≤ hôm nay trong giai đoạn đã chọn.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {generatedPhaseDates.map((item) => {
                    const isSelected = !item.isChecked && !excludedPhaseDates.has(item.dateStr);

                    return (
                      <button
                        key={item.dateStr}
                        type="button"
                        disabled={item.isChecked}
                        onClick={() => handleTogglePhaseDate(item.dateStr)}
                        className={cn(
                          "px-2 py-1.5 rounded-md border text-left transition-all flex items-center justify-between gap-1.5",
                          item.isChecked
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-default opacity-80"
                            : isSelected
                            ? "border-[#7D39EB] bg-[#7D39EB]/10 text-foreground cursor-pointer"
                            : "border-border/70 bg-background text-muted-foreground hover:border-border cursor-pointer"
                        )}
                      >
                        <div className="min-w-0">
                          <span className="text-[11px] font-mono font-bold block truncate">
                            {formatDateShort(item.dateStr)}
                          </span>
                          <span className="text-[9.5px] font-mono text-muted-foreground">
                            {item.isExtra ? "Ngày lẻ" : `Tuần ${item.weekNumber}`}
                          </span>
                        </div>
                        {item.isChecked ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <span
                            className={cn(
                              "h-3.5 w-3.5 rounded-xs border flex items-center justify-center shrink-0",
                              isSelected
                                ? "bg-[#7D39EB] border-[#7D39EB] text-white"
                                : "border-border bg-background"
                            )}
                          >
                            {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer tiến độ dự kiến & nút hành động (Text-only theo quy chuẩn 1.2) */}
        <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
          <div className="text-xs font-mono font-bold text-muted-foreground truncate">
            {progressPreview && (
              <span>
                [{progressPreview.code}] {progressPreview.current} →{" "}
                <span className="text-[#7D39EB] font-black">{progressPreview.after}</span>/
                {progressPreview.total} buổi
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="h-9 px-4 rounded-md text-xs font-bold cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || submitCount === 0}
              className="h-9 px-4 rounded-md bg-[#7D39EB] hover:bg-[#6826d4] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Đang lưu..." : `Điểm danh bù (${submitCount})`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
