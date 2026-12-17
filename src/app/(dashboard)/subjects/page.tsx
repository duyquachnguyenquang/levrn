"use client";

import React, { useState, useMemo } from "react";
import { toast } from "sonner";
import { useSubjects } from "@/hooks/useSubjects";
import { useCourseGrades } from "@/hooks/useCourseGrades";
import { useAttendance } from "@/hooks/useAttendance";
import { SubjectList } from "@/components/subjects/SubjectList";
import { SubjectForm } from "@/components/subjects/SubjectForm";
import { SubjectBatchEditDialog } from "@/components/subjects/SubjectBatchEditDialog";
import { Button } from "@/components/ui/button";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { AnimatedNumber } from "@/components/ui/motion";
import { isSubjectCompleted } from "@/lib/semesterUtils";
import { score10ToScore4 } from "@/lib/gradeUtils";
import { CourseGradeFormData, Subject, SubjectFormData } from "@/lib/types";
import { Plus, RefreshCw, AlertCircle, Layers, Download } from "lucide-react";

/**
 * Trang Quản lý Môn học (/subjects) kết nối trực tiếp với Supabase Database
 */
export default function SubjectsPage() {
  const {
    subjects,
    isLoading,
    isSupabaseActive,
    errorMessage,
    addSubject,
    updateSubject,
    batchUpdateSubjects,
    deleteSubject,
    availableSemesters,
    refreshSubjects,
  } = useSubjects();

  const {
    grades,
    cumulativeGPA,
    addCourseGrade,
    updateCourseGrade,
    syncAttendanceGradeForSubject,
    refreshGrades,
  } = useCourseGrades();
  const { records: attendanceRecords } = useAttendance(subjects);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [formInitialTab, setFormInitialTab] = useState<"info" | "grades">("info");
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleAddNew = () => {
    setSelectedSubject(null);
    setFormMode("create");
    setFormInitialTab("info");
    setFormOpen(true);
  };

  const handleEdit = (subject: Subject) => {
    setSelectedSubject(subject);
    setFormMode("edit");
    setFormInitialTab("info");
    setFormOpen(true);
  };

  const handleOpenGrades = (subject: Subject) => {
    setSelectedSubject(subject);
    setFormMode("edit");
    setFormInitialTab("grades");
    setFormOpen(true);
  };

  const handleFormSubmit = async (data: SubjectFormData) => {
    if (formMode === "create") {
      return await addSubject(data);
    } else if (selectedSubject) {
      return await updateSubject(selectedSubject.id, data);
    }
    return { success: false, error: "Đã xảy ra lỗi không xác định." };
  };

  const handleSaveGrade = async (subject: Subject, data: CourseGradeFormData) => {
    const existing = grades.find(
      (g) => g.subjectId === subject.id || g.subjectCode === subject.code
    );
    if (existing) {
      await updateCourseGrade(existing.id, data);
    } else {
      await addCourseGrade(data);
    }
    toast.success(`Đã lưu điểm môn [${subject.code}]`);
  };

  const handleAdjustParticipation = async (subject: Subject, delta: number) => {
    const synced = await syncAttendanceGradeForSubject(subject, attendanceRecords, {
      participationDelta: delta,
      autoLinkDefault: true,
    });
    if (synced.synced && synced.score !== undefined) {
      if (delta === 0) {
        toast.success(`Đã liên kết [${subject.code}] · ${synced.componentName}: ${synced.score.toFixed(2)}`);
      } else {
        toast.success(
          `Phát biểu [${subject.code}]: ${synced.participationCount} lần · ${synced.componentName}: ${synced.score.toFixed(2)}`
        );
      }
    }
  };

  const selectedCourseGrade = useMemo(() => {
    if (!selectedSubject) return null;
    return (
      grades.find(
        (g) => g.subjectId === selectedSubject.id || g.subjectCode === selectedSubject.code
      ) || null
    );
  }, [grades, selectedSubject]);

  const handleExportCSV = () => {
    if (grades.length === 0) return;
    const headers = ["Mã môn", "Tên môn", "Số tín chỉ", "Học kỳ", "Cơ chế", "Điểm hệ 10", "Điểm hệ 4", "Ghi chú"];
    const rows = grades.map((g) => [
      g.subjectCode,
      `"${g.subjectName}"`,
      g.credits,
      `"${g.semester}"`,
      g.gradingMethod === "final_only" ? "Điểm trung bình" : "Điểm thành phần",
      g.finalScore ?? "",
      g.finalScore !== null && g.finalScore !== undefined ? score10ToScore4(g.finalScore).toFixed(1) : "",
      `"${g.notes || ""}"`,
    ]);
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `bang_diem_levrn_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshSubjects(), refreshGrades()]);
    setIsRefreshing(false);
  };

  const subjectStats = useMemo(() => {
    let activeCount = 0;
    let completedCount = 0;
    let activeCredits = 0;
    let totalCredits = 0;
    subjects.forEach((s) => {
      const credits = Number(s.credits || 0);
      totalCredits += credits;
      if (isSubjectCompleted(s)) {
        completedCount += 1;
      } else {
        activeCount += 1;
        activeCredits += credits;
      }
    });
    return {
      total: subjects.length,
      activeCount,
      completedCount,
      activeCredits,
      totalCredits,
    };
  }, [subjects]);

  return (
    <div className="flex flex-col gap-3.5 h-[calc(100vh-3.5rem-1.75rem)] sm:h-[calc(100vh-3.5rem-2rem)] lg:h-[calc(100vh-3.5rem-2.5rem)] min-h-[480px] overflow-hidden">
      {/* 1. Header Trang (Ghim cố định phía trên) */}
      <div className="shrink-0 flex flex-row items-center justify-between gap-2 sm:gap-4 pb-2.5 border-b border-border/60">
        <h2 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight truncate">
          Môn học
        </h2>

        {/* Nút thao tác: Xuất CSV + Chỉnh sửa hàng loạt + Làm mới + Thêm môn học (+) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Button
            variant="outline"
            size="icon"
            onClick={handleExportCSV}
            disabled={grades.length === 0}
            className="rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 border-border/70 text-muted-foreground hover:text-foreground transition-colors active:scale-95 shrink-0"
            title="Xuất bảng điểm CSV"
            aria-label="Xuất bảng điểm CSV"
          >
            <Download className="h-4 w-4" />
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={() => setBatchDialogOpen(true)}
            className="rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 border-border/70 text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/10 transition-colors active:scale-95 shrink-0"
            title="Chỉnh sửa hàng loạt môn học"
            aria-label="Chỉnh sửa hàng loạt môn học"
          >
            <Layers className="h-4 w-4" />
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 border-border/70 text-muted-foreground hover:text-foreground transition-colors active:scale-95 shrink-0"
            title="Tải lại dữ liệu"
            aria-label="Tải lại dữ liệu"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </Button>

          <Button
            size="icon"
            onClick={handleAddNew}
            className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] rounded-md transition-colors duration-150 active:scale-95 shrink-0 cursor-pointer"
            title="Thêm môn học"
            aria-label="Thêm môn học"
          >
            <Plus className="h-4.5 w-4.5 stroke-[3]" />
          </Button>
        </div>
      </div>

      {/* 2. Thanh KPI Strip 4 chỉ số hợp nhất: GPA · Tín chỉ · Đang học · Đã hoàn thành */}
      <KpiStrip
        className="shrink-0"
        items={[
          {
            label: "GPA tích lũy",
            value:
              cumulativeGPA.totalCourses > 0 && cumulativeGPA.cumulativeGPA10 > 0 ? (
                <AnimatedNumber value={cumulativeGPA.cumulativeGPA4} decimals={2} />
              ) : (
                "--"
              ),
            meta:
              cumulativeGPA.totalCourses > 0 && cumulativeGPA.cumulativeGPA10 > 0
                ? `${cumulativeGPA.cumulativeGPA10.toFixed(1)}/10 · ${cumulativeGPA.academicStanding}`
                : "Chưa có điểm",
            valueTone:
              cumulativeGPA.cumulativeGPA4 >= 3.2 ? "accent" : "default",
          },
          {
            label: "Tín chỉ",
            value: (
              <>
                <AnimatedNumber value={cumulativeGPA.earnedCredits} />/{subjectStats.totalCredits}
              </>
            ),
            meta: "Đã tích lũy",
          },
          {
            label: "Đang học",
            value: <AnimatedNumber value={subjectStats.activeCount} />,
            meta: `${subjectStats.activeCredits} TC kỳ này`,
            valueTone: subjectStats.activeCount > 0 ? "accent" : "default",
          },
          {
            label: "Đã hoàn thành",
            value: <AnimatedNumber value={subjectStats.completedCount} />,
            meta:
              subjectStats.total > 0
                ? `${Math.round((subjectStats.completedCount / subjectStats.total) * 100)}%`
                : "0%",
          },
        ]}
      />

      {/* Thông báo hướng dẫn tạo bảng Supabase nếu bảng chưa được tạo */}
      {errorMessage && !isSupabaseActive && (
        <div className="shrink-0 p-4 rounded-lg bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Đã kết nối Supabase, cần khởi tạo bảng 'subjects':</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Vào <strong>Supabase Dashboard → SQL Editor</strong> và chạy nội dung file <code className="px-1.5 py-0.5 rounded bg-muted font-mono">supabase_schema.sql</code>. Ứng dụng hiện đang lưu tạm dữ liệu trên thiết bị.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={handleRefresh}
            className="shrink-0 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-md text-xs h-8 active:scale-95"
          >
            Kiểm tra lại
          </Button>
        </div>
      )}

      {/* 2. Danh sách môn học tích hợp cột Điểm */}
      <SubjectList
        subjects={subjects}
        grades={grades}
        attendanceRecords={attendanceRecords}
        isLoading={isLoading}
        onAddNew={handleAddNew}
        onEdit={handleEdit}
        onOpenGrades={handleOpenGrades}
        onDelete={deleteSubject}
        onUpdateSubject={updateSubject}
      />

      {/* 3. Dialog Chi tiết / Chỉnh sửa môn học (2 tab: Thông tin | Điểm số) */}
      <SubjectForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={handleFormSubmit}
        initialData={selectedSubject}
        mode={formMode}
        initialTab={formInitialTab}
        courseGrade={selectedCourseGrade}
        attendanceRecords={attendanceRecords}
        onSaveGrade={handleSaveGrade}
        onAdjustParticipation={handleAdjustParticipation}
        onDelete={deleteSubject}
        onUpdateSubject={updateSubject}
      />

      {/* 4. Dialog Chỉnh sửa hàng loạt môn học */}
      <SubjectBatchEditDialog
        open={batchDialogOpen}
        onOpenChange={setBatchDialogOpen}
        subjects={subjects}
        availableSemesters={availableSemesters}
        onBatchUpdate={batchUpdateSubjects}
      />
    </div>
  );
}
