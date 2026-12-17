"use client";

import React, { useState, useMemo } from "react";
import { AttendanceRecord, CourseGrade, Subject, SUBJECT_CATEGORIES } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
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
import {
  Search,
  BookOpen,
  Plus,
  Filter,
  ArrowUpDown,
  Check,
  X,
  Folder,
  Globe,
  ExternalLink,
  Pencil,
  Trash2,
  GraduationCap,
  Calendar,
  Tag,
  Clock,
  CheckCircle2,
  Eye,
  MapPin,
} from "lucide-react";
import {
  calculateComponentsScore,
  score10ToLetter,
  getLetterGradeStyle,
} from "@/lib/gradeUtils";
import { calculateOptOutAttendanceStats } from "@/lib/attendanceGradeUtils";
import { getLocalDateKey } from "@/lib/checkinUtils";
import {
  isSubjectCompleted,
  isPastSemester,
  CURRENT_SEMESTER,
  parseSemesterParts,
  compareSemesters,
} from "@/lib/semesterUtils";
import { MarqueeText } from "@/components/ui/marquee-text";
import { ListToolbar } from "@/components/ui/list-toolbar";

interface SubjectListProps {
  subjects: Subject[];
  grades: CourseGrade[];
  attendanceRecords: AttendanceRecord[];
  isLoading: boolean;
  onAddNew: () => void;
  onEdit: (subject: Subject) => void;
  onOpenGrades: (subject: Subject) => void;
  onDelete: (id: string) => void;
  onUpdateSubject?: (id: string, updates: Partial<Subject>) => void;
}

// Hàm phân tích năm học và kỳ học từ dữ liệu môn học
function parseSemester(subject: Subject): { year: string; term: string } {
  const { year, term } = parseSemesterParts(subject);
  return { year, term };
}

export function SubjectList({
  subjects,
  grades,
  attendanceRecords,
  isLoading,
  onAddNew,
  onEdit,
  onOpenGrades,
  onDelete,
  onUpdateSubject,
}: SubjectListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSemester, setSelectedSemester] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedCredits, setSelectedCredits] = useState<string>("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);
  const todayKey = useMemo(() => getLocalDateKey(new Date()), []);

  const hasUnassigned = useMemo(() => {
    return subjects.some((s) => !s.semester || s.semester.trim() === "" || s.semester === "Chưa xếp kỳ");
  }, [subjects]);

  const semesterOptions = useMemo(() => {
    const standard = Array.from(
      new Set(
        subjects
          .map((s) => (s.semester ? s.semester.trim() : ""))
          .filter((sem) => sem && sem !== "Chưa xếp kỳ")
      )
    ).sort((a, b) => compareSemesters(a, b, true));

    if (hasUnassigned) {
      return [...standard, "Chưa xếp kỳ"];
    }
    return standard;
  }, [subjects, hasUnassigned]);

  const creditOptions = useMemo(() => {
    const set = new Set<number>();
    subjects.forEach((s) => {
      if (s.credits !== undefined) set.add(s.credits);
    });
    if (set.size === 0) return [1, 2, 3, 4, 5];
    return Array.from(set).sort((a, b) => a - b);
  }, [subjects]);

  const isFilterActive =
    selectedSemester !== "ALL" ||
    selectedCategory !== "ALL" ||
    selectedCredits !== "ALL";

  const activeFilterCount =
    (selectedSemester !== "ALL" ? 1 : 0) +
    (selectedCategory !== "ALL" ? 1 : 0) +
    (selectedCredits !== "ALL" ? 1 : 0);

  type SortOption = "default" | "name_asc" | "name_desc" | "progress" | "score_desc" | "score_asc";
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [sortOpen, setSortOpen] = useState(false);

  // Xác định phân loại tiến độ môn học theo thứ tự ưu tiên hiển thị:
  // 1: Đang học (ưu tiên cao nhất lên đầu trang để người dùng dễ theo dõi)
  // 2: Chưa học (các môn sắp diễn ra)
  // 3: Học xong (đã hoàn thành / thuộc các học kỳ trước)
  const getSubjectProgressCategory = (subject: Subject): number => {
    const stats = calculateOptOutAttendanceStats(subject, attendanceRecords, todayKey);
    const isCompleted = isSubjectCompleted({
      isCompleted: subject.isCompleted,
      semester: subject.semester,
      academicYear: subject.academicYear,
      endDate: subject.endDate,
      attendedCount: stats.attendedCount,
      totalWeeks: stats.totalScheduled,
    });

    if (isCompleted) return 3; // Học xong -> xếp sau cùng

    const isStarted =
      stats.attendedCount > 0 ||
      Boolean(
        subject.startDate &&
        !isNaN(new Date(subject.startDate).getTime()) &&
        new Date(subject.startDate).getTime() <= Date.now()
      ) ||
      (subject.semester && (subject.semester.includes("2026-2027") || subject.semester === CURRENT_SEMESTER));

    if (isStarted) return 1; // Đang học -> Ưu tiên 1 lên đầu trang!

    return 2; // Chưa học -> ở giữa
  };

  // Lấy điểm tổng kết thực tế (hệ 10) của môn học từ bảng điểm (null nếu chưa có điểm)
  const getSubjectActualScore = (subject: Subject): number | null => {
    const grade = grades.find(
      (g) =>
        g.subjectId === subject.id ||
        (g.subjectCode && subject.code && g.subjectCode.toLowerCase() === subject.code.toLowerCase())
    );
    if (!grade) return null;
    if (grade.gradingMethod === "final_only") {
      return grade.finalScore !== null && grade.finalScore !== undefined
        ? Number(grade.finalScore)
        : null;
    }
    if (grade.components && grade.components.length > 0) {
      const compScore = calculateComponentsScore(grade.components).finalScore;
      if (compScore !== null) return compScore;
    }
    if (grade.finalScore !== null && grade.finalScore !== undefined) {
      return Number(grade.finalScore);
    }
    return null;
  };

  // Lấy điểm số để sắp xếp
  const getSubjectScore = (subject: Subject): number => {
    const actual = getSubjectActualScore(subject);
    return actual !== null ? actual : -1;
  };

  const filteredSubjects = useMemo(() => {
    const list = subjects.filter((subject) => {
      const query = searchQuery.toLowerCase().trim();
      const matchSearch =
        !query ||
        subject.name.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query) ||
        (subject.category && subject.category.toLowerCase().includes(query));

      const matchSemester =
        selectedSemester === "ALL" ||
        (selectedSemester === "Chưa xếp kỳ"
          ? (!subject.semester || subject.semester.trim() === "" || subject.semester === "Chưa xếp kỳ")
          : subject.semester === selectedSemester);

      const matchCategory =
        selectedCategory === "ALL" || subject.category === selectedCategory;

      const matchCredits =
        selectedCredits === "ALL" ||
        (subject.credits !== undefined &&
          String(subject.credits) === selectedCredits);

      return matchSearch && matchSemester && matchCategory && matchCredits;
    });

    if (sortBy === "name_asc") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, "vi"));
    }
    if (sortBy === "name_desc") {
      return [...list].sort((a, b) => b.name.localeCompare(a.name, "vi"));
    }
    if (sortBy === "progress") {
      // Đang học (1) -> Chưa học (2) -> Học xong (3)
      return [...list].sort((a, b) => {
        const catA = getSubjectProgressCategory(a);
        const catB = getSubjectProgressCategory(b);
        if (catA !== catB) return catA - catB;
        return a.name.localeCompare(b.name, "vi");
      });
    }
    if (sortBy === "score_desc") {
      return [...list].sort((a, b) => {
        const scoreA = getSubjectScore(a);
        const scoreB = getSubjectScore(b);
        if (scoreA !== scoreB) return scoreB - scoreA;
        return a.name.localeCompare(b.name, "vi");
      });
    }
    if (sortBy === "score_asc") {
      return [...list].sort((a, b) => {
        const scoreA = getSubjectScore(a);
        const scoreB = getSubjectScore(b);
        if (scoreA !== scoreB) return scoreA - scoreB;
        return a.name.localeCompare(b.name, "vi");
      });
    }

    // Mặc định: Sắp xếp từ học kỳ mới nhất đến học kỳ cũ nhất (HK1 -> HK2 -> HK hè trong từng năm học)
    return [...list].sort((a, b) => {
      const semDiff = compareSemesters(a, b, true);
      if (semDiff !== 0) return semDiff;
      return a.name.localeCompare(b.name, "vi");
    });
  }, [
    subjects,
    searchQuery,
    selectedSemester,
    selectedCategory,
    selectedCredits,
    sortBy,
    grades,
    attendanceRecords,
  ]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] space-y-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#7D39EB] border-t-transparent" />
        <p className="text-xs text-muted-foreground font-medium">Đang tải danh sách môn học...</p>
      </div>
    );
  }

  if (subjects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] rounded-lg border border-dashed border-border/80 bg-card p-8 text-center animate-in fade-in-50 duration-300">
        <div className="h-14 w-14 rounded-md bg-[#7D39EB]/10 flex items-center justify-center text-[#7D39EB] mb-4 shadow-inner">
          <BookOpen className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-bold text-foreground">
          Chưa có môn học nào được tạo
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-6">
          Bắt đầu hành trình học tập bằng cách thêm môn học đầu tiên để theo dõi tiến độ và số giờ học.
        </p>
        <Button
          onClick={onAddNew}
          className="gap-2 bg-[#C6FF33] hover:bg-[#B5F51B] text-black font-bold rounded-md shadow-md text-xs h-10 px-5 transition-colors duration-200 active:scale-95"
        >
          <Plus className="h-4 w-4 stroke-[3]" />
          <span>Thêm môn học đầu tiên</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3.5 overflow-hidden">
      {/* Bộ 3 công cụ chuẩn LEVRN: Tìm kiếm · Sắp xếp · Bộ lọc (không box bao quanh, trải dài 100%) */}
      <ListToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Tìm môn học"
        sortValue={sortBy}
        defaultSortValue="default"
        onSortChange={(val) => setSortBy(val as any)}
        sortTitle="Sắp xếp môn học"
        sortOptions={[
          { value: "default", label: "Học kỳ mới nhất" },
          { value: "name_asc", label: "Tên môn (A → Z)" },
          { value: "name_desc", label: "Tên môn (Z → A)" },
          { value: "progress", label: "Tiến độ học" },
          { value: "score_desc", label: "Điểm số (Cao → Thấp)" },
          { value: "score_asc", label: "Điểm số (Thấp → Cao)" },
        ]}
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setSelectedSemester("ALL");
          setSelectedCategory("ALL");
          setSelectedCredits("ALL");
        }}
        filterTitle="Bộ lọc môn học"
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
                <option value="ALL">Tất cả học kỳ</option>
                {semesterOptions.map((sem) => {
                  const isCurrent = sem === CURRENT_SEMESTER || sem.includes("2026-2027");
                  const isPast = isPastSemester(sem);
                  const labelSuffix = isCurrent ? " (Hiện tại)" : isPast ? " (Học xong)" : "";
                  return (
                    <option key={sem} value={sem}>
                      {sem}{labelSuffix}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Phân loại</span>
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full h-9 text-xs font-medium rounded-md border border-border/80 bg-background px-2.5 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
              >
                <option value="ALL">Tất cả phân loại</option>
                {SUBJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Số tín chỉ</span>
              </label>
              <select
                value={selectedCredits}
                onChange={(e) => setSelectedCredits(e.target.value)}
                className="w-full h-9 text-xs font-medium rounded-md border border-border/80 bg-background px-2.5 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB]"
              >
                <option value="ALL">Tất cả tín chỉ</option>
                {creditOptions.map((c) => (
                  <option key={c} value={String(c)}>
                    {c} tín chỉ
                  </option>
                ))}
              </select>
            </div>
          </div>
        }
      />

      {/* Hiển thị danh sách môn học dạng Danh sách (List) với Header và toàn bộ thanh trên được ghim cố định */}
      {filteredSubjects.length > 0 ? (
        <div className="flex-1 min-h-0 flex flex-col w-full overflow-hidden">
          {/* Giao diện Mobile (dưới md): Header ghim cố định, chỉ cuộn phần danh sách bên dưới */}
          <div className="md:hidden flex-1 min-h-0 flex flex-col gap-2 w-full overflow-hidden">
            <div className="shrink-0 rounded-md border border-border/80 bg-card px-3 py-2 flex items-center justify-between text-[11px] font-bold text-muted-foreground shadow-xs">
              <span>Môn học ({filteredSubjects.length})</span>
              <span>Liên kết</span>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 pr-0.5">
              {filteredSubjects.map((subject) => {
                const cardColor = subject.color || "#7D39EB";
                const scheduleDaysText =
                  subject.scheduleDays && subject.scheduleDays.length > 0
                    ? subject.scheduleDays.map((d) => (d === 0 ? "CN" : `T${d + 1}`)).join(", ")
                    : subject.startDate && !isNaN(new Date(subject.startDate).getTime())
                    ? new Date(subject.startDate).getDay() === 0 ? "CN" : `T${new Date(subject.startDate).getDay() + 1}`
                    : "";
                const timeText =
                  subject.startTime && subject.endTime
                    ? `${subject.startTime} - ${subject.endTime}`
                    : subject.startTime || "";
                const scheduleText =
                  scheduleDaysText && timeText
                    ? `${scheduleDaysText} • ${timeText}`
                    : scheduleDaysText || timeText || "Chưa có lịch";
                const locationText =
                  subject.room && subject.campus
                    ? `P.${subject.room} • ${subject.campus}`
                    : subject.room
                    ? `Phòng ${subject.room}`
                    : subject.campus || "Chưa cập nhật";

                return (
                  <div
                    key={subject.id}
                    onClick={() => onEdit(subject)}
                    className="w-full rounded-lg border border-border/80 bg-card p-3 flex items-center justify-between gap-3 hover:border-primary/45 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-14 h-5 inline-flex items-center justify-center font-mono font-semibold text-[10px] rounded-md shrink-0 text-center truncate px-1 bg-muted/70 text-foreground border border-border/80"
                          title={subject.code}
                        >
                          {subject.code}
                        </span>
                        <div className="min-w-0 flex-1">
                          <MarqueeText
                            text={subject.name}
                            className="font-bold text-sm text-foreground"
                          />
                        </div>
                      </div>

                      {/* Thông tin cơ bản Tầng 1: Thời gian & Địa điểm */}
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-0.5 flex-wrap">
                        <span className="flex items-center gap-1 truncate max-w-[170px]">
                          <Clock className="h-3 w-3 text-muted-foreground shrink-0" />
                          <span className="truncate">{scheduleText}</span>
                        </span>
                        <span className="flex items-center gap-1 truncate max-w-[140px]">
                          <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
                          <span className="truncate">{locationText}</span>
                        </span>
                      </div>
                    </div>

                    {/* Nút Điểm & liên kết nhanh trên mobile list view */}
                    <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {(() => {
                        const actualScore = getSubjectActualScore(subject);
                        const letter = actualScore !== null ? score10ToLetter(actualScore) : null;
                        const style = letter ? getLetterGradeStyle(letter) : null;
                        return (
                          <button
                            type="button"
                            onClick={() => onOpenGrades(subject)}
                            className="min-h-[36px] h-9 px-2 rounded-md border border-border/80 bg-muted/40 hover:border-[#7D39EB]/60 flex items-center gap-1 transition-colors cursor-pointer"
                            title="Xem & sửa điểm môn học"
                          >
                            <span className="text-xs font-mono font-semibold tabular-nums text-foreground">
                              {actualScore !== null ? actualScore.toFixed(1) : "--"}
                            </span>
                            {letter && style && (
                              <span className={`text-[10px] font-semibold px-1 py-0 rounded-xs border ${style.badgeClass}`}>
                                {letter}
                              </span>
                            )}
                          </button>
                        );
                      })()}
                      {subject.courseUrl && (
                        <a
                          href={subject.courseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] min-w-[36px] h-9 w-9 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary bg-muted/50 hover:bg-primary/10 border border-border/80 hover:border-primary/40 transition-colors"
                          title="Mở Course môn học"
                          aria-label="Mở Course môn học"
                        >
                          <Globe className="h-4 w-4" />
                        </a>
                      )}
                      {subject.driveUrl && (
                        <a
                          href={subject.driveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] min-w-[36px] h-9 w-9 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary bg-muted/50 hover:bg-primary/10 border border-border/80 hover:border-primary/40 transition-colors"
                          title="Mở Google Drive môn học"
                          aria-label="Mở Google Drive môn học"
                        >
                          <Folder className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

            {/* Giao diện Desktop (md trở lên): Bảng phân chia cột cố định (table-fixed w-full), Header ghim cố định, chỉ cuộn thân bảng */}
            <div className="hidden md:flex flex-col flex-1 min-h-0 w-full rounded-lg border border-border/80 bg-card shadow-xs overflow-hidden">
              <div className="flex-1 min-h-0 overflow-y-auto">
              <table className="w-full table-fixed text-left border-collapse">
              <thead className="sticky top-0 z-20">
                <tr className="border-b border-border/80 bg-card text-[11px] font-bold text-muted-foreground shadow-xs">
                  <th className="w-[82px] py-3 px-3 whitespace-nowrap bg-muted/95 backdrop-blur-md border-b border-border/80 first:rounded-tl-lg">Mã môn</th>
                  <th className="py-3 px-3 bg-muted/95 backdrop-blur-md border-b border-border/80">Tên môn</th>
                  <th className="w-[60px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">HK</th>
                  <th className="w-[94px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">Năm học</th>
                  <th className="hidden xl:table-cell w-[156px] py-3 px-2.5 whitespace-nowrap bg-muted/95 backdrop-blur-md border-b border-border/80">Phân loại</th>
                  <th className="w-[56px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">TC</th>
                  <th className="w-[88px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">Liên kết</th>
                  <th className="w-[92px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">Điểm</th>
                  <th className="w-[92px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">Tiến độ</th>
                  <th className="w-[72px] py-3 px-3 pr-4 whitespace-nowrap text-right bg-muted/95 backdrop-blur-md border-b border-border/80 last:rounded-tr-lg">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 text-xs">
                {filteredSubjects.map((subject) => {
                  const cardColor = subject.color || "#7D39EB";
                  const { year, term } = parseSemester(subject);
                  return (
                    <tr
                      key={subject.id}
                      className="group hover:bg-muted/30 transition-colors"
                    >
                      {/* Mã môn đơn sắc trung tính */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEdit(subject)}
                          className="w-14 h-6 inline-flex items-center justify-center font-mono font-semibold text-[11px] rounded-md bg-muted/70 text-foreground border border-border/80 hover:border-primary/50 hover:text-primary active:scale-95 transition-colors cursor-pointer text-center truncate px-1"
                          title={`Xem chi tiết môn học [${subject.code}] ${subject.name}`}
                        >
                          {subject.code}
                        </button>
                      </td>

                      {/* Tên môn */}
                      <td className="py-3 px-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => onEdit(subject)}
                          className="font-semibold text-sm text-foreground hover:text-primary transition-colors text-left group-hover:text-primary w-full block min-w-0 cursor-pointer"
                          title={subject.name}
                        >
                          <MarqueeText text={subject.name} className="font-semibold text-sm" />
                        </button>
                      </td>

                      {/* HK (tách riêng cột) */}
                      <td className="py-3 px-2 whitespace-nowrap text-center">
                        <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-xs bg-muted font-bold text-[10px] text-foreground">
                          {term}
                        </span>
                      </td>

                      {/* Năm học (tách riêng cột) */}
                      <td className="py-3 px-2 whitespace-nowrap text-center">
                        <span className="text-[11px] text-muted-foreground font-mono font-semibold">
                          {year}
                        </span>
                      </td>

                      {/* Phân loại đơn sắc trung tính */}
                      <td className="hidden xl:table-cell py-3 px-2.5 whitespace-nowrap">
                        {subject.category ? (
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-muted/60 text-muted-foreground border border-border/70 max-w-full truncate"
                            title={subject.category}
                          >
                            <span className="truncate">{subject.category}</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40 font-mono">—</span>
                        )}
                      </td>

                      {/* Số tín chỉ */}
                      <td className="py-3 px-2 whitespace-nowrap text-center font-mono font-bold text-foreground">
                        {subject.credits !== undefined ? (
                          <span>{subject.credits} TC</span>
                        ) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </td>

                      {/* Liên kết (Course & Drive dạng icon-only gọn chuẩn LEVRN) */}
                      <td className="py-3 px-2 whitespace-nowrap text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          {subject.courseUrl ? (
                            <a
                              href={subject.courseUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-8 w-8 rounded-md inline-flex items-center justify-center bg-muted/50 text-muted-foreground hover:text-primary hover:bg-primary/10 border border-border/80 hover:border-primary/40 transition-colors active:scale-95"
                              title={`Mở Course: ${subject.courseUrl}`}
                              aria-label="Mở Course môn học"
                            >
                              <Globe className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <span className="h-8 w-8 rounded-md inline-flex items-center justify-center border border-border/40 text-muted-foreground/30">
                              <Globe className="h-3.5 w-3.5" />
                            </span>
                          )}
                          {subject.driveUrl ? (
                            <a
                              href={subject.driveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-8 w-8 rounded-md inline-flex items-center justify-center bg-muted/50 text-muted-foreground hover:text-primary hover:bg-primary/10 border border-border/80 hover:border-primary/40 transition-colors active:scale-95"
                              title={`Mở Google Drive: ${subject.driveUrl}`}
                              aria-label="Mở Google Drive môn học"
                            >
                              <Folder className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <span className="h-8 w-8 rounded-md inline-flex items-center justify-center border border-border/40 text-muted-foreground/30">
                              <Folder className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Điểm tổng kết (bấm mở thẳng tab Điểm số) */}
                      <td className="py-3 px-2 whitespace-nowrap text-center">
                        {(() => {
                          const actualScore = getSubjectActualScore(subject);
                          const letter = actualScore !== null ? score10ToLetter(actualScore) : null;
                          const style = letter ? getLetterGradeStyle(letter) : null;
                          return (
                            <button
                              type="button"
                              onClick={() => onOpenGrades(subject)}
                              className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md border border-transparent hover:border-[#7D39EB]/50 hover:bg-[#7D39EB]/10 transition-colors cursor-pointer"
                              title="Xem & chỉnh sửa điểm môn học"
                            >
                              <span
                                className={`font-mono text-xs tabular-nums ${
                                  actualScore !== null
                                    ? "font-semibold text-foreground"
                                    : "text-muted-foreground/50"
                                }`}
                              >
                                {actualScore !== null ? actualScore.toFixed(1) : "--"}
                              </span>
                              {letter && style && (
                                <span
                                  className={`text-[10px] font-semibold px-1 py-0 rounded-xs border ${style.badgeClass}`}
                                >
                                  {letter}
                                </span>
                              )}
                            </button>
                          );
                        })()}
                      </td>

                      {/* Tiến độ chuyên cần tự động */}
                      <td className="py-3 px-2 whitespace-nowrap text-center">
                        {(() => {
                          const stats = calculateOptOutAttendanceStats(
                            subject,
                            attendanceRecords,
                            todayKey
                          );
                          return (
                            <span
                              className="font-mono text-xs tabular-nums font-medium text-muted-foreground"
                              title={
                                stats.totalAbsences > 0
                                  ? `Có mặt ${stats.attendedCount}/${stats.totalScheduled} · Vắng ${stats.totalAbsences}`
                                  : `Có mặt ${stats.attendedCount}/${stats.totalScheduled}`
                              }
                            >
                              {stats.attendedCount}/{stats.totalScheduled}
                              {stats.totalAbsences > 0 && (
                                <span className="ml-1 text-rose-500 font-semibold">
                                  -{stats.totalAbsences}
                                </span>
                              )}
                            </span>
                          );
                        })()}
                      </td>

                      {/* Thao tác: Nút Xoá môn học (Chuẩn Icon-only theo Design System) */}
                      <td className="py-3 px-3 pr-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end">
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setSubjectToDelete(subject)}
                            className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 transition-colors active:scale-95 cursor-pointer"
                            title={`Xoá môn học [${subject.code}] ${subject.name}`}
                            aria-label={`Xoá môn học [${subject.code}] ${subject.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
              </div>
            </div>
          </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-lg border border-border/60 bg-card">
          <Search className="h-10 w-10 text-muted-foreground/60 mb-3" />
          <h4 className="font-bold text-base text-foreground">
            Không tìm thấy môn học phù hợp
          </h4>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
            Không có môn học nào khớp với điều kiện tìm kiếm. Hãy thử tìm từ khóa khác hoặc thiết lập lại bộ lọc.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setSelectedSemester("ALL");
              setSelectedCategory("ALL");
              setSelectedCredits("ALL");
            }}
            className="rounded-md text-xs transition-colors active:scale-95"
          >
            Xóa bộ lọc tìm kiếm
          </Button>
        </div>
      )}

      {/* Dialog xác nhận xoá môn học (cho List view) */}
      <AlertDialog
        open={!!subjectToDelete}
        onOpenChange={(open) => !open && setSubjectToDelete(null)}
      >
        <AlertDialogContent className="rounded-lg max-w-md border border-border/80">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-foreground">
              Xác nhận xoá môn học
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              Bạn có chắc chắn muốn xoá môn học{" "}
              <strong className="text-foreground">
                {subjectToDelete?.code} - {subjectToDelete?.name}
              </strong>
              ? Toàn bộ dữ liệu của môn học này sẽ bị xoá và không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="text-xs h-9 rounded-md font-semibold">
              Huỷ
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (subjectToDelete) {
                  onDelete(subjectToDelete.id);
                  setSubjectToDelete(null);
                }
              }}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs h-9 rounded-md font-bold"
            >
              Xoá môn học
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

