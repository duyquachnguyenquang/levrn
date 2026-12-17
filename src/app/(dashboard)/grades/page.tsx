"use client";

import React, { useState } from "react";
import {
  GraduationCap,
  Plus,
  Search,
  RefreshCw,
  Download,
  AlertCircle,
  Filter,
  X,
  Calendar,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCourseGrades } from "@/hooks/useCourseGrades";
import { useSubjects } from "@/hooks/useSubjects";
import { GPASummaryCard } from "@/components/grades/GPASummaryCard";
import { SemesterGradeTable } from "@/components/grades/SemesterGradeTable";
import { CourseGradeModal } from "@/components/grades/CourseGradeModal";
import { CourseGrade, CourseGradeFormData } from "@/lib/types";

export default function GradesPage() {
  const {
    grades,
    isLoading,
    isSupabaseActive,
    errorMessage,
    cumulativeGPA,
    allSemesters,
    addCourseGrade,
    updateCourseGrade,
    deleteCourseGrade,
    refreshGrades,
  } = useCourseGrades();

  const { subjects } = useSubjects();

  // Search, Sort & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "score_desc" | "score_asc" | "credits_desc" | "name_asc">("default");
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [methodFilter, setMethodFilter] = useState<string>("all");

  const activeFilterCount =
    (selectedSemester !== "" ? 1 : 0) + (methodFilter !== "all" ? 1 : 0);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseGrade | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleOpenAddModal = () => {
    setEditingCourse(null);
    setIsModalOpen(true);
  };

  const handleEditCourse = (course: CourseGrade) => {
    setEditingCourse(course);
    setIsModalOpen(true);
  };

  const handleSaveCourse = async (data: CourseGradeFormData) => {
    if (editingCourse) {
      await updateCourseGrade(editingCourse.id, data);
    } else {
      await addCourseGrade(data);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshGrades();
    setIsRefreshing(false);
  };

  // Lọc & Sắp xếp danh sách môn theo phương thức và tiêu chí sắp xếp
  const filteredSemesters = cumulativeGPA.semesters
    .map((sem) => {
      const courses = sem.courses.filter((c) => {
        if (methodFilter === "final_only" && c.gradingMethod !== "final_only") return false;
        if (methodFilter === "components" && c.gradingMethod !== "components") return false;
        return true;
      });
      const sorted = [...courses].sort((a, b) => {
        if (sortBy === "score_desc") return (b.finalScore ?? -1) - (a.finalScore ?? -1);
        if (sortBy === "score_asc") return (a.finalScore ?? 99) - (b.finalScore ?? 99);
        if (sortBy === "credits_desc") return (b.credits || 0) - (a.credits || 0);
        if (sortBy === "name_asc") return a.subjectName.localeCompare(b.subjectName, "vi");
        return 0;
      });
      return { ...sem, courses: sorted };
    })
    .filter((sem) => sem.courses.length > 0);

  // Xuất file bảng điểm dạng CSV
  const handleExportCSV = () => {
    if (grades.length === 0) return;
    const headers = ["Mã môn", "Tên môn", "Số tín chỉ", "Học kỳ", "Cơ chế", "Điểm hệ 10", "Điểm hệ 4", "Ghi chú"];
    const rows = grades.map((g) => [
      g.subjectCode,
      `"${g.subjectName}"`,
      g.credits,
      `"${g.semester}"`,
      g.gradingMethod === "final_only" ? "Điểm Final" : "Điểm thành phần",
      g.finalScore ?? "",
      g.finalScore ? (g.finalScore >= 8.5 ? 4.0 : g.finalScore >= 8.0 ? 3.5 : g.finalScore >= 7.0 ? 3.0 : 2.0) : "",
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

  return (
    <div className="flex flex-col gap-3.5 h-[calc(100vh-3.5rem-1.75rem)] sm:h-[calc(100vh-3.5rem-2rem)] lg:h-[calc(100vh-3.5rem-2.5rem)] min-h-[480px] overflow-hidden">
      {/* 1. Header Trang (Ghim cố định phía trên) */}
      <div className="shrink-0 flex flex-row items-center justify-between gap-2 sm:gap-4 pb-2.5 border-b border-border/60">
        <h2 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight truncate">
          Điểm số
        </h2>

        {/* Nút thao tác bên phải: Tải lại, Tải dữ liệu xuống, Thêm môn học (+) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Nút Tải lại (icon Lặp lại) */}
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

          {/* Nút Tải dữ liệu xuống */}
          <Button
            variant="outline"
            size="icon"
            onClick={handleExportCSV}
            className="rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 border-border/70 text-muted-foreground hover:text-foreground transition-colors active:scale-95 shrink-0"
            title="Tải dữ liệu xuống (CSV)"
            aria-label="Tải dữ liệu xuống (CSV)"
          >
            <Download className="h-4 w-4" />
          </Button>

          {/* Nút Thêm môn học (dấu cộng chuẩn trang Môn học) */}
          <Button
            size="icon"
            onClick={handleOpenAddModal}
            className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 bg-[#7D39EB] hover:bg-[#6826d4] text-white rounded-md transition-colors duration-150 active:scale-95 shrink-0 cursor-pointer"
            title="Thêm môn học"
            aria-label="Thêm môn học"
          >
            <Plus className="h-4.5 w-4.5 stroke-[3]" />
          </Button>
        </div>
      </div>

      {/* Thông báo trạng thái cơ sở dữ liệu nếu có */}
      {errorMessage && (
        <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => refreshGrades()}
            className="font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* 2. 4 thẻ thống kê GPA tinh gọn (Ghim cố định) */}
      <div className="shrink-0">
        <GPASummaryCard summary={cumulativeGPA} />
      </div>

      {/* 3. Bộ 3 công cụ chuẩn LEVRN: Tìm kiếm · Sắp xếp · Bộ lọc */}
      <ListToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Tìm môn học"
        sortValue={sortBy}
        defaultSortValue="default"
        onSortChange={(v) => setSortBy(v as any)}
        sortTitle="Sắp xếp điểm số"
        sortOptions={[
          { value: "default", label: "Học kỳ mặc định" },
          { value: "score_desc", label: "Điểm số (Cao → Thấp)" },
          { value: "score_asc", label: "Điểm số (Thấp → Cao)" },
          { value: "credits_desc", label: "Số tín chỉ (Nhiều → Ít)" },
          { value: "name_asc", label: "Tên môn (A → Z)" },
        ]}
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setSelectedSemester("");
          setMethodFilter("all");
        }}
        filterTitle="Bộ lọc điểm số"
        filterContent={
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Học kỳ</span>
              </label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full h-9 text-xs font-medium rounded-md border border-border/80 bg-background px-2.5 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
              >
                <option value="">Tất cả học kỳ ({allSemesters.length} kỳ)</option>
                {allSemesters.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Cơ chế tính điểm</span>
              </label>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="w-full h-9 text-xs font-medium rounded-md border border-border/80 bg-background px-2.5 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
              >
                <option value="all">Tất cả cơ chế</option>
                <option value="final_only">Chỉ môn điểm Final</option>
                <option value="components">Chỉ môn có tỷ trọng thành phần</option>
              </select>
            </div>
          </div>
        }
      />

      {/* 4. Bảng danh sách điểm theo từng học kỳ (Chỉ cuộn bên trong vùng bảng) */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
        <SemesterGradeTable
          semesterSummaries={filteredSemesters}
          onEditCourse={handleEditCourse}
          onDeleteCourse={deleteCourseGrade}
          filterSemester={selectedSemester}
          searchQuery={searchQuery}
        />
      </div>

      {/* Modal Thêm/Sửa Môn học */}
      <CourseGradeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveCourse}
        onDelete={deleteCourseGrade}
        initialData={editingCourse}
        existingSubjects={subjects}
      />
    </div>
  );
}
