"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Award,
  Layers,
  Zap,
  Target,
  SlidersHorizontal,
  Plus,
  Trash2,
  Link2,
  Unlink,
  Scale,
  MinusCircle,
  ShieldCheck,
  MessageSquarePlus,
  Minus,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AttendanceGradeLinkConfig,
  AttendanceRecord,
  CourseGrade,
  CourseGradeFormData,
  GradeComponent,
  GradingMethod,
  Subject,
} from "@/lib/types";
import {
  calculateComponentsScore,
  score10ToScore4,
  score10ToLetter,
  getLetterGradeStyle,
  isNonGPACourse,
} from "@/lib/gradeUtils";
import {
  calculateOptOutAttendanceStats,
  computeLinkedAttendanceGradeScore,
  DEFAULT_ATTENDANCE_LINK_CONFIG,
  findDefaultAttendanceComponent,
  findLinkedAttendanceComponent,
} from "@/lib/attendanceGradeUtils";
import { getLocalDateKey } from "@/lib/checkinUtils";
import { cn } from "@/lib/utils";

interface SubjectGradePanelProps {
  subject: Subject;
  courseGrade: CourseGrade | null;
  attendanceRecords: AttendanceRecord[];
  isEditing: boolean;
  onSaveGrade: (data: CourseGradeFormData) => Promise<void>;
  onAdjustParticipation?: (subject: Subject, delta: number) => Promise<void>;
  onRequestEdit: () => void;
  onCancelEdit: () => void;
}

const DEFAULT_COMPONENTS: GradeComponent[] = [
  { id: "c1", name: "Chuyên cần", weight: 10, score: null, maxScore: 10 },
  { id: "c2", name: "Giữa kỳ", weight: 30, score: null, maxScore: 10 },
  { id: "c3", name: "Cuối kỳ", weight: 60, score: null, maxScore: 10 },
];

export function SubjectGradePanel({
  subject,
  courseGrade,
  attendanceRecords,
  isEditing,
  onSaveGrade,
  onAdjustParticipation,
  onRequestEdit,
  onCancelEdit,
}: SubjectGradePanelProps) {
  const [gradingMethod, setGradingMethod] = useState<GradingMethod>("components");
  const [finalScoreInput, setFinalScoreInput] = useState<string>("");
  const [targetScore, setTargetScore] = useState<string>("");
  const [components, setComponents] = useState<GradeComponent[]>(DEFAULT_COMPONENTS);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const todayKey = useMemo(() => getLocalDateKey(new Date()), []);
  const isConditionCourse = useMemo(
    () => isNonGPACourse({ category: subject.category }) || Number(subject.credits ?? 3) === 0,
    [subject.category, subject.credits]
  );

  // Đồng bộ state form từ courseGrade hiện có
  useEffect(() => {
    if (courseGrade) {
      setGradingMethod(courseGrade.gradingMethod || "components");
      setFinalScoreInput(
        courseGrade.finalScore !== null && courseGrade.finalScore !== undefined
          ? String(courseGrade.finalScore)
          : ""
      );
      setTargetScore(
        courseGrade.targetScore !== null && courseGrade.targetScore !== undefined
          ? String(courseGrade.targetScore)
          : ""
      );
      setComponents(
        courseGrade.components && courseGrade.components.length > 0
          ? courseGrade.components
          : DEFAULT_COMPONENTS
      );
    } else {
      setGradingMethod("components");
      setFinalScoreInput("");
      setTargetScore("8.5");
      setComponents(DEFAULT_COMPONENTS);
    }
  }, [courseGrade, isEditing]);

  // Thống kê chuyên cần tự động để tính preview cột liên kết
  const attendanceStats = useMemo(() => {
    const subRecords = attendanceRecords.filter((r) => r.subjectId === subject.id);
    return calculateOptOutAttendanceStats(subject, subRecords, todayKey);
  }, [subject, attendanceRecords, todayKey]);

  const compCalc = useMemo(() => calculateComponentsScore(components), [components]);

  const effectiveFinalScore10 = useMemo(() => {
    if (gradingMethod === "final_only") {
      const parsed = parseFloat(finalScoreInput);
      return !isNaN(parsed) ? parsed : null;
    }
    return compCalc.finalScore;
  }, [gradingMethod, finalScoreInput, compCalc.finalScore]);

  const score4 = score10ToScore4(effectiveFinalScore10);
  const letterGrade = effectiveFinalScore10 !== null ? score10ToLetter(effectiveFinalScore10) : "--";
  const letterStyle = getLetterGradeStyle(letterGrade);

  // Dữ liệu hiển thị trong View mode
  const viewScore10 = useMemo(() => {
    if (!courseGrade) return null;
    if (courseGrade.gradingMethod === "final_only") {
      return courseGrade.finalScore !== null && courseGrade.finalScore !== undefined
        ? Number(courseGrade.finalScore)
        : null;
    }
    if (courseGrade.components && courseGrade.components.length > 0) {
      const calc = calculateComponentsScore(courseGrade.components).finalScore;
      if (calc !== null) return calc;
    }
    return courseGrade.finalScore !== null && courseGrade.finalScore !== undefined
      ? Number(courseGrade.finalScore)
      : null;
  }, [courseGrade]);

  const viewScore4 = score10ToScore4(viewScore10);
  const viewLetter = viewScore10 !== null ? score10ToLetter(viewScore10) : "--";
  const viewLetterStyle = getLetterGradeStyle(viewLetter);

  const linkedComp = useMemo(
    () => (courseGrade ? findLinkedAttendanceComponent(courseGrade) : null),
    [courseGrade]
  );
  const defaultAttendanceComp = useMemo(
    () => (courseGrade ? findDefaultAttendanceComponent(courseGrade) : null),
    [courseGrade]
  );

  // Thao tác cột điểm thành phần
  const handleAddComponent = () => {
    setComponents((prev) => [
      ...prev,
      {
        id: `comp-${Date.now()}`,
        name: "Cột điểm mới",
        weight: 10,
        score: null,
        maxScore: 10,
      },
    ]);
  };

  const handleUpdateComponent = (
    id: string,
    field: keyof GradeComponent,
    value: any
  ) => {
    setComponents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleDeleteComponent = (id: string) => {
    setComponents((prev) => prev.filter((c) => c.id !== id));
  };

  const handleToggleAttendanceLink = (id: string) => {
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          const enabled = !c.attendanceLink?.enabled;
          const nextCfg: AttendanceGradeLinkConfig = {
            ...DEFAULT_ATTENDANCE_LINK_CONFIG,
            ...(c.attendanceLink || {}),
            enabled,
          };
          const autoScore = enabled
            ? computeLinkedAttendanceGradeScore(
                nextCfg,
                attendanceStats.absentCount,
                attendanceStats.excusedCount,
                attendanceStats.totalScheduled
              ).totalScore
            : c.score;
          return { ...c, score: autoScore, attendanceLink: nextCfg };
        }
        if (c.attendanceLink?.enabled) {
          return { ...c, attendanceLink: { ...c.attendanceLink, enabled: false } };
        }
        return c;
      })
    );
  };

  const handleUpdateAttendanceLink = (
    id: string,
    patch: Partial<AttendanceGradeLinkConfig>
  ) => {
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextCfg: AttendanceGradeLinkConfig = {
          ...DEFAULT_ATTENDANCE_LINK_CONFIG,
          ...(c.attendanceLink || {}),
          ...patch,
        };
        const nextScore = nextCfg.enabled
          ? computeLinkedAttendanceGradeScore(
              nextCfg,
              attendanceStats.absentCount,
              attendanceStats.excusedCount,
              attendanceStats.totalScheduled
            ).totalScore
          : c.score;
        return { ...c, score: nextScore, attendanceLink: nextCfg };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const formData: CourseGradeFormData = {
        subjectId: subject.id,
        subjectCode: subject.code,
        subjectName: subject.name,
        category: subject.category,
        credits:
          subject.credits !== undefined && subject.credits !== null && !isNaN(Number(subject.credits))
            ? Number(subject.credits)
            : 3,
        semester: subject.semester?.trim() || "Chưa xếp kỳ",
        academicYear: subject.academicYear,
        term: subject.term,
        gradingMethod,
        finalScore: effectiveFinalScore10,
        components: gradingMethod === "components" ? components : [],
        targetScore: targetScore ? parseFloat(targetScore) : null,
      };
      await onSaveGrade(formData);
      onCancelEdit();
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- CHẾ ĐỘ XEM CỐ ĐỊNH (VIEW MODE) ---
  if (!isEditing) {
    const viewComponents = courseGrade?.components || [];
    const showComponents =
      courseGrade?.gradingMethod === "components" && viewComponents.length > 0;

    return (
      <div className="space-y-4">
        {/* Tóm tắt điểm phẳng 3 cột (Rule 1.9 Flat fields) */}
        <div className="grid grid-cols-3 gap-3 pb-3 border-b border-border/60">
          <div className="space-y-1">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Hệ 10</span>
            </Label>
            <div className="text-lg font-semibold font-mono tabular-nums text-foreground">
              {viewScore10 !== null ? viewScore10.toFixed(2) : "--"}
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Hệ 4 · Chữ</span>
            </Label>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-semibold font-mono tabular-nums text-foreground">
                {viewScore10 !== null ? viewScore4.toFixed(1) : "--"}
              </span>
              {viewScore10 !== null && (
                <Badge
                  variant="outline"
                  className={cn("text-xs font-semibold px-1.5 py-0 rounded-md", viewLetterStyle.badgeClass)}
                >
                  {viewLetter}
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Mục tiêu</span>
            </Label>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-semibold font-mono tabular-nums text-foreground">
                {courseGrade?.targetScore !== null && courseGrade?.targetScore !== undefined
                  ? Number(courseGrade.targetScore).toFixed(1)
                  : "--"}
              </span>
              {isConditionCourse && (
                <span className="text-[11px] text-muted-foreground">Không tính GPA</span>
              )}
            </div>
          </div>
        </div>

        {/* Chi tiết các cột điểm thành phần */}
        {showComponents ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Thành phần điểm</span>
              </Label>
              {!linkedComp && defaultAttendanceComp && onAdjustParticipation && (
                <button
                  type="button"
                  onClick={() => onAdjustParticipation(subject, 0)}
                  className="text-xs font-medium text-primary hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Link2 className="h-3 w-3" />
                  <span>Liên kết điểm danh</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-border/60 rounded-lg border border-border/80 bg-card overflow-hidden">
              {viewComponents.map((comp) => {
                const isLinked = Boolean(comp.attendanceLink?.enabled);
                const linkedBreakdown =
                  isLinked && comp.attendanceLink
                    ? computeLinkedAttendanceGradeScore(
                        comp.attendanceLink,
                        attendanceStats.absentCount,
                        attendanceStats.excusedCount,
                        attendanceStats.totalScheduled
                      )
                    : null;

                return (
                  <div key={comp.id} className="px-3 py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-medium text-foreground truncate">
                          {comp.name}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0">
                          {comp.weight}%
                        </span>
                        {isLinked && (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-xs bg-primary/12 text-primary shrink-0"
                            title="Tự động đồng bộ từ Điểm danh & Phát biểu"
                          >
                            <Link2 className="h-2.5 w-2.5" />
                            <span>Tự động</span>
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-semibold font-mono tabular-nums text-foreground shrink-0">
                        {comp.score !== null && comp.score !== undefined
                          ? Number(comp.score).toFixed(2).replace(/\.00$/, "")
                          : "--"}
                        <span className="text-xs font-normal text-muted-foreground">
                          /{comp.maxScore || 10}
                        </span>
                      </span>
                    </div>

                    {isLinked && comp.attendanceLink && linkedBreakdown && (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40">
                        <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                          Điểm danh {linkedBreakdown.attendanceScore}/{comp.attendanceLink.maxAttendancePoints}
                          {linkedBreakdown.participationScore > 0
                            ? ` · Phát biểu +${linkedBreakdown.participationScore}`
                            : ""}
                          {attendanceStats.totalAbsences > 0
                            ? ` · Vắng ${attendanceStats.totalAbsences}`
                            : ""}
                        </span>

                        {onAdjustParticipation && (
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[11px] text-muted-foreground mr-0.5">Phát biểu</span>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => onAdjustParticipation(subject, -1)}
                              disabled={(comp.attendanceLink.participationCount || 0) <= 0}
                              className="h-7 w-7 rounded-md border-border/80"
                              title="Giảm 1 lần phát biểu"
                              aria-label="Giảm 1 lần phát biểu"
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-6 text-center text-xs font-mono font-semibold tabular-nums">
                              {comp.attendanceLink.participationCount || 0}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => onAdjustParticipation(subject, 1)}
                              className="h-7 w-7 rounded-md border-primary/60 text-primary hover:bg-primary/10"
                              title={`Cộng 1 lần phát biểu (+${comp.attendanceLink.pointsPerParticipation}đ)`}
                              aria-label="Cộng 1 lần phát biểu"
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="py-5 text-center space-y-2 rounded-lg border border-dashed border-border/80">
            <p className="text-xs text-muted-foreground">
              {viewScore10 !== null
                ? "Đang tính theo điểm trung bình cuối môn"
                : "Chưa nhập điểm cho môn học này"}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={onRequestEdit}
              className="h-8 px-3 rounded-md text-xs font-medium border-border/80 gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{viewScore10 !== null ? "Chỉnh sửa điểm" : "Nhập điểm ngay"}</span>
            </Button>
          </div>
        )}
      </div>
    );
  }

  // --- CHẾ ĐỘ CHỈNH SỬA (EDIT MODE) ---
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* 1. Chế độ tính điểm & Điểm mục tiêu */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2 space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Phương thức tính điểm</span>
          </Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setGradingMethod("final_only")}
              className={cn(
                "h-9 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                gradingMethod === "final_only"
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border/80 bg-background text-muted-foreground hover:text-foreground hover:bg-muted/40"
              )}
            >
              <Zap className="h-3.5 w-3.5 text-primary" />
              <span>Điểm trung bình</span>
            </button>
            <button
              type="button"
              onClick={() => setGradingMethod("components")}
              className={cn(
                "h-9 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
                gradingMethod === "components"
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border/80 bg-background text-muted-foreground hover:text-foreground hover:bg-muted/40"
              )}
            >
              <Layers className="h-3.5 w-3.5 text-primary" />
              <span>Điểm thành phần</span>
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Điểm mục tiêu</span>
          </Label>
          <Input
            type="number"
            step="0.1"
            min="0"
            max="10"
            placeholder="8.5"
            value={targetScore}
            onChange={(e) => setTargetScore(e.target.value)}
            className="h-9 text-xs font-mono font-semibold tabular-nums"
          />
        </div>
      </div>

      {/* 2. Khu vực nhập điểm */}
      {gradingMethod === "final_only" ? (
        <div className="space-y-2 pt-2 border-t border-border/60">
          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Điểm trung bình (hệ 10)</span>
          </Label>
          <div
            className={cn(
              "grid gap-3 items-center w-full",
              effectiveFinalScore10 !== null ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1"
            )}
          >
            <Input
              type="number"
              step="0.05"
              min="0"
              max="10"
              placeholder="8.5"
              value={finalScoreInput}
              onChange={(e) => setFinalScoreInput(e.target.value)}
              className="w-full h-10 text-base font-mono font-semibold tabular-nums text-center"
            />
            {effectiveFinalScore10 !== null && (
              <>
                <div className="space-y-0.5 text-xs">
                  <span className="text-muted-foreground block text-[11px]">Hệ 4</span>
                  <span className="font-mono font-semibold tabular-nums text-sm">{score4.toFixed(1)}</span>
                </div>
                <div className="space-y-0.5 text-xs">
                  <span className="text-muted-foreground block text-[11px]">Điểm chữ</span>
                  <Badge variant="outline" className={cn("text-xs font-semibold px-1.5 py-0 rounded-md", letterStyle.badgeClass)}>
                    {letterGrade}
                  </Badge>
                </div>
                <div className="space-y-0.5 text-xs">
                  <span className="text-muted-foreground block text-[11px]">Kết quả</span>
                  <span className={cn("font-semibold text-sm", score4 >= 1.0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500")}>
                    {score4 >= 1.0 ? "Đạt" : "Học lại"}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5 pt-2 border-t border-border/60">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Cấu trúc thành phần điểm</span>
            </Label>
            <span
              className={cn(
                "text-xs font-mono tabular-nums font-semibold",
                compCalc.totalWeight === 100
                  ? "text-emerald-600 dark:text-emerald-400"
                  : compCalc.totalWeight > 100
                  ? "text-rose-500"
                  : "text-amber-600 dark:text-amber-400"
              )}
            >
              Tổng: {compCalc.totalWeight}%
            </span>
          </div>

          <div className="w-full bg-muted rounded-xs h-1 overflow-hidden">
            <div
              style={{ width: `${Math.min(100, compCalc.totalWeight)}%` }}
              className={cn(
                "h-full transition-all duration-200",
                compCalc.totalWeight === 100
                  ? "bg-emerald-500"
                  : compCalc.totalWeight > 100
                  ? "bg-rose-500"
                  : "bg-amber-500"
              )}
            />
          </div>

          <div className="space-y-2">
            {components.map((comp) => {
              const linkCfg = comp.attendanceLink;
              const isLinked = Boolean(linkCfg?.enabled);

              return (
                <div
                  key={comp.id}
                  className={cn(
                    "p-2.5 rounded-lg border bg-card space-y-2 transition-colors",
                    isLinked ? "border-primary/60" : "border-border/70"
                  )}
                >
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="flex-1">
                      <Input
                        placeholder="Tên cột điểm"
                        value={comp.name}
                        onChange={(e) => handleUpdateComponent(comp.id, "name", e.target.value)}
                        className="text-xs h-8 font-medium"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-20 flex items-center gap-1">
                        <Input
                          type="number"
                          min="1"
                          max="100"
                          value={comp.weight}
                          onChange={(e) =>
                            handleUpdateComponent(comp.id, "weight", parseInt(e.target.value) || 0)
                          }
                          className="text-xs h-8 text-center font-mono font-semibold tabular-nums"
                        />
                        <span className="text-xs text-muted-foreground">%</span>
                      </div>
                      <div className="w-24 flex items-center gap-1">
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          max={comp.maxScore || 10}
                          placeholder={isLinked ? "Tự động" : "Điểm"}
                          value={comp.score !== null && comp.score !== undefined ? comp.score : ""}
                          onChange={(e) => {
                            const val = e.target.value === "" ? null : parseFloat(e.target.value);
                            handleUpdateComponent(comp.id, "score", val);
                          }}
                          className="text-xs h-8 text-center font-mono font-semibold tabular-nums"
                        />
                        <span className="text-[11px] text-muted-foreground font-mono">
                          /{comp.maxScore || 10}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleToggleAttendanceLink(comp.id)}
                        title={isLinked ? "Bỏ liên kết Điểm danh" : "Liên kết Điểm danh & Phát biểu"}
                        aria-label={isLinked ? "Bỏ liên kết Điểm danh" : "Liên kết Điểm danh & Phát biểu"}
                        className={cn(
                          "h-8 w-8 rounded-md border shrink-0",
                          isLinked
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted"
                        )}
                      >
                        {isLinked ? <Link2 className="h-3.5 w-3.5" /> : <Unlink className="h-3.5 w-3.5" />}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteComponent(comp.id)}
                        title="Xóa cột điểm"
                        aria-label="Xóa cột điểm"
                        className="h-8 w-8 text-muted-foreground hover:text-rose-500 rounded-md shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {isLinked && linkCfg && (
                    <div className="pt-2 border-t border-border/60 grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                          <Scale className="h-3 w-3 shrink-0" />
                          <span>Trần điểm danh</span>
                        </Label>
                        <Input
                          type="number"
                          step="0.5"
                          min="0"
                          max="10"
                          value={linkCfg.maxAttendancePoints}
                          onChange={(e) =>
                            handleUpdateAttendanceLink(comp.id, {
                              maxAttendancePoints: Math.min(10, Math.max(0, parseFloat(e.target.value) || 0)),
                            })
                          }
                          className="h-8 text-xs font-mono tabular-nums"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                          <MinusCircle className="h-3 w-3 shrink-0" />
                          <span>Cách trừ vắng</span>
                        </Label>
                        <select
                          value={linkCfg.deductionMode}
                          onChange={(e) =>
                            handleUpdateAttendanceLink(comp.id, {
                              deductionMode: e.target.value as "proportional" | "fixed",
                            })
                          }
                          className="w-full h-8 rounded-md border border-border/80 bg-background px-2 text-xs font-medium"
                        >
                          <option value="proportional">Theo tỷ lệ</option>
                          <option value="fixed">Cố định / buổi</option>
                        </select>
                      </div>

                      {linkCfg.deductionMode === "fixed" ? (
                        <div className="space-y-1">
                          <Label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                            <MinusCircle className="h-3 w-3 shrink-0" />
                            <span>Trừ / buổi</span>
                          </Label>
                          <Input
                            type="number"
                            step="0.25"
                            min="0"
                            max="10"
                            value={linkCfg.fixedDeductionPerAbsence}
                            onChange={(e) =>
                              handleUpdateAttendanceLink(comp.id, {
                                fixedDeductionPerAbsence: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="h-8 text-xs font-mono tabular-nums"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <Label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                            <ShieldCheck className="h-3 w-3 shrink-0" />
                            <span>Vắng có phép</span>
                          </Label>
                          <select
                            value={String(linkCfg.excusedWeight)}
                            onChange={(e) =>
                              handleUpdateAttendanceLink(comp.id, {
                                excusedWeight: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="w-full h-8 rounded-md border border-border/80 bg-background px-2 text-xs font-medium"
                          >
                            <option value="0">Không trừ</option>
                            <option value="0.5">Nửa buổi</option>
                            <option value="1">Như vắng</option>
                          </select>
                        </div>
                      )}

                      <div className="space-y-1">
                        <Label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                          <MessageSquarePlus className="h-3 w-3 shrink-0" />
                          <span>Điểm / phát biểu</span>
                        </Label>
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            step="0.25"
                            min="0"
                            max="5"
                            value={linkCfg.pointsPerParticipation}
                            onChange={(e) =>
                              handleUpdateAttendanceLink(comp.id, {
                                pointsPerParticipation: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="h-8 text-xs font-mono tabular-nums"
                          />
                          <span
                            className="text-[10px] font-mono text-muted-foreground shrink-0 tabular-nums"
                            title="Số lần phát biểu"
                          >
                            ×{linkCfg.participationCount || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <Button
              type="button"
              variant="outline"
              onClick={handleAddComponent}
              className="w-full text-xs font-medium h-8 border-dashed rounded-md gap-1.5 hover:bg-muted/40"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm cột điểm</span>
            </Button>
          </div>
        </div>
      )}

      {/* Footer nút hành động: Text-only (Rule 1.2) */}
      <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
        <Button
          type="button"
          variant="outline"
          onClick={onCancelEdit}
          disabled={isSubmitting}
          className="h-9 px-4 rounded-md text-xs font-medium"
        >
          Hủy
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-9 px-4 rounded-md text-xs font-semibold bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33]"
        >
          {isSubmitting ? "Đang lưu..." : "Lưu điểm"}
        </Button>
      </div>
    </form>
  );
}
