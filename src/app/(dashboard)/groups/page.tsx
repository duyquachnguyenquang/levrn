"use client";

import React, { useState, useMemo } from "react";
import { useSubjects } from "@/hooks/useSubjects";
import { useGroups } from "@/hooks/useGroups";
import { GroupProjectModal } from "@/components/groups/GroupProjectModal";
import { GroupDetailDialog } from "@/components/groups/GroupDetailDialog";
import {
  GroupProject,
  GroupProjectFormData,
  GroupProjectStatus,
} from "@/lib/types";

const GROUP_STATUS_META: Record<GroupProjectStatus, { label: string; color: string }> = {
  planning: { label: "Lên kế hoạch", color: "#64748B" },
  in_progress: { label: "Đang thực hiện", color: "#7D39EB" },
  submitted: { label: "Đã nộp bài", color: "#06B6D4" },
  completed: { label: "Hoàn thành", color: "#10B981" },
};
import { Card } from "@/components/ui/card";
import { LedTicker } from "@/components/ui/led-ticker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarqueeText } from "@/components/ui/marquee-text";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Users,
  Plus,
  Search,
  Filter,
  RefreshCw,
  CheckCircle2,
  Clock,
  TrendingUp,
  AlertCircle,
  Calendar,
  Pencil,
  Trash2,
  X,
  Flag,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function GroupsPage() {
  const { subjects } = useSubjects();
  const {
    groups,
    stats,
    isLoading,
    isSupabaseActive,
    addGroup,
    updateGroup,
    deleteGroup,
    addMember,
    addMembers,
    updateMemberRole,
    removeMember,
    addTask,
    updateTaskStatus,
    deleteTask,
    updateGroupGradeScore,
    refreshGroups,
  } = useGroups();

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [semesterFilter, setSemesterFilter] = useState<string>("");
  const [filterOpen, setFilterOpen] = useState(false);

  // Danh sách học kỳ duy nhất từ các nhóm
  const allSemesters = useMemo(() => {
    return Array.from(
      new Set(groups.map((g) => g.semester).filter(Boolean))
    ) as string[];
  }, [groups]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) + (semesterFilter !== "" ? 1 : 0);
  const isFilterActive = activeFilterCount > 0;

  // Modal states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [groupToEdit, setGroupToEdit] = useState<GroupProject | null>(null);
  const [detailGroup, setDetailGroup] = useState<GroupProject | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Lọc danh sách nhóm
  const filteredGroups = useMemo(() => {
    return groups.filter((g) => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.topic.toLowerCase().includes(q) ||
        g.subjectCode.toLowerCase().includes(q) ||
        g.subjectName.toLowerCase().includes(q);

      const matchStatus = statusFilter === "all" || g.status === statusFilter;
      const matchSemester = !semesterFilter || g.semester === semesterFilter;

      return matchQuery && matchStatus && matchSemester;
    });
  }, [groups, searchQuery, statusFilter, semesterFilter]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshGroups();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleOpenDetail = (group: GroupProject) => {
    setDetailGroup(group);
    setDetailOpen(true);
  };

  const handleOpenEdit = (group: GroupProject) => {
    setGroupToEdit(group);
    setCreateModalOpen(true);
  };

  const handleSaveGroup = async (data: GroupProjectFormData, id?: string) => {
    if (id) {
      await updateGroup(id, data);
    } else {
      await addGroup(data);
    }
  };

  // Đồng bộ detailGroup khi dữ liệu groups thay đổi
  const currentDetailGroup = useMemo(() => {
    if (!detailGroup) return null;
    return groups.find((g) => g.id === detailGroup.id) || null;
  }, [groups, detailGroup]);

  return (
    <div className="flex flex-col gap-4 h-[calc(100vh-4rem-2rem)] sm:h-[calc(100vh-4rem-3rem)] lg:h-[calc(100vh-4rem-4rem)] min-h-[480px] overflow-hidden">
      {/* 1. Header Trang (Ghim cố định phía trên) */}
      <div className="shrink-0 flex flex-row items-center justify-between gap-2 sm:gap-4 pb-2 border-b border-border/50">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-md bg-[#7D39EB]/15 flex items-center justify-center text-[#7D39EB] shrink-0">
            <Users className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-foreground tracking-tight truncate">
            Quản lý nhóm
          </h2>
        </div>

        {/* Cụm 2 nút thao tác bên phải: Đồng bộ + Tạo nhóm mới (+) chỉ icon, luôn ngang hàng */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="rounded-md min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 border-border/70 text-muted-foreground hover:text-foreground transition-all active:scale-95 shrink-0"
            title="Đồng bộ dữ liệu"
            aria-label="Đồng bộ dữ liệu"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </Button>

          <Button
            size="icon"
            onClick={() => {
              setGroupToEdit(null);
              setCreateModalOpen(true);
            }}
            className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 bg-[#C6FF33] hover:bg-[#B5F51B] text-black font-black rounded-md shadow-md transition-all duration-200 hover:-translate-y-0.5 active:scale-95 shrink-0"
            title="Tạo nhóm mới"
            aria-label="Tạo nhóm mới"
          >
            <Plus className="h-4.5 w-4.5 stroke-[3]" />
          </Button>
        </div>
      </div>

      {/* 2. 4 Box chỉ số tối giản tinh gọn (Ghim cố định) */}
      <div className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {/* Box 1: Tổng số nhóm đồ án */}
        <Card className="rounded-lg border border-border/80 bg-card p-3 sm:p-4 shadow-xs flex items-center justify-between transition-all hover:border-border/90">
          <div className="flex-1 min-w-0 pr-2 sm:pr-3">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block truncate">
              Nhóm đồ án
            </span>
            <LedTicker className="mt-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-3xl font-black text-foreground">
                  {stats.totalGroups}
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  ({stats.totalMembers} thành viên)
                </span>
              </div>
            </LedTicker>
          </div>
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-[#7D39EB]/15 text-[#7D39EB] flex items-center justify-center shrink-0">
            <Users className="h-4 w-4" />
          </div>
        </Card>

        {/* Box 2: Nhiệm vụ nhóm */}
        <Card className="rounded-lg border border-border/80 bg-card p-3 sm:p-4 shadow-xs flex items-center justify-between transition-all hover:border-border/90">
          <div className="flex-1 min-w-0 pr-2 sm:pr-3">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block truncate">
              Nhiệm vụ nhóm
            </span>
            <LedTicker className="mt-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-3xl font-black text-blue-500">
                  {stats.completedTasks}
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  /{stats.totalTasks} việc
                </span>
              </div>
            </LedTicker>
          </div>
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </Card>

        {/* Box 3: Tiến độ chung */}
        <Card className="rounded-lg border border-border/80 bg-card p-3 sm:p-4 shadow-xs flex items-center justify-between transition-all hover:border-border/90">
          <div className="flex-1 min-w-0 pr-2 sm:pr-3">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block truncate">
              Tiến độ chung
            </span>
            <LedTicker className="mt-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-3xl font-black text-[#10B981] dark:text-[#C6FF33]">
                  {stats.overallProgress}%
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  hoàn thành
                </span>
              </div>
            </LedTicker>
          </div>
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-[#C6FF33]/20 text-[#1F3E00] dark:text-[#C6FF33] flex items-center justify-center shrink-0">
            <TrendingUp className="h-4 w-4" />
          </div>
        </Card>

        {/* Box 4: Hạn nộp trong 7 ngày */}
        <Card className="rounded-lg border border-border/80 bg-card p-3 sm:p-4 shadow-xs flex items-center justify-between transition-all hover:border-border/90">
          <div className="flex-1 min-w-0 pr-2 sm:pr-3">
            <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block truncate">
              Hạn trong 7 ngày
            </span>
            <LedTicker className="mt-1">
              <div className="flex items-baseline gap-1.5">
                <span
                  className={cn(
                    "text-xl sm:text-3xl font-black",
                    stats.upcomingDeadlines > 0 ? "text-amber-500" : "text-foreground"
                  )}
                >
                  {stats.upcomingDeadlines}
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground">
                  đồ án
                </span>
              </div>
            </LedTicker>
          </div>
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <Clock className="h-4 w-4" />
          </div>
        </Card>
      </div>

      {/* 3. Thanh tìm kiếm và Nút Bộ lọc Popover (Ghim cố định, đồng bộ với trang Điểm số / Môn học) */}
      <div className="shrink-0 flex flex-row items-center justify-between gap-2.5 bg-card p-2 sm:p-2.5 rounded-lg border border-border/70 shadow-xs">
        {/* Input Tìm kiếm */}
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên nhóm, đề tài đồ án, mã môn..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-8 min-h-[40px] h-10 sm:h-9 text-xs bg-background/60 rounded-md border-border/60 focus-visible:ring-[#7D39EB] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              title="Xoá tìm kiếm"
              aria-label="Xoá tìm kiếm"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Nút Bộ lọc Popover */}
        <Popover open={filterOpen} onOpenChange={setFilterOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "min-h-[40px] h-10 sm:h-9 px-3 rounded-md text-xs font-bold gap-2 border-border/80 transition-all active:scale-95 shrink-0",
                isFilterActive
                  ? "border-[#7D39EB] text-[#7D39EB] bg-[#7D39EB]/10"
                  : "text-muted-foreground hover:text-foreground hover:border-[#7D39EB]/40"
              )}
              title="Bộ lọc nhóm"
              aria-label="Bộ lọc nhóm"
            >
              <Filter className="h-4 w-4" />
              <span className="hidden sm:inline">Bộ lọc</span>
              {activeFilterCount > 0 && (
                <span className="h-4 w-4 rounded-full bg-[#7D39EB] text-white text-[10px] flex items-center justify-center font-black">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-72 p-4 rounded-lg border border-border/80 shadow-2xl bg-card text-foreground space-y-3 z-50"
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Filter className="h-3.5 w-3.5 text-[#7D39EB]" />
                <span>Bộ lọc nhóm</span>
              </div>
              {isFilterActive && (
                <button
                  type="button"
                  onClick={() => {
                    setSemesterFilter("");
                    setStatusFilter("all");
                  }}
                  className="text-[11px] text-muted-foreground hover:text-destructive transition-colors font-semibold cursor-pointer"
                >
                  Đặt lại
                </button>
              )}
            </div>

            {/* Drop-box 1: Trạng thái */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-[#7D39EB]" />
                <span>Trạng thái</span>
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full h-9 text-xs font-semibold rounded-md border border-border/80 bg-background px-2.5 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB] transition-all"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="planning">Lên kế hoạch</option>
                <option value="in_progress">Đang thực hiện</option>
                <option value="submitted">Đã nộp bài</option>
                <option value="completed">Hoàn thành</option>
              </select>
            </div>

            {/* Drop-box 2: Học kỳ */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#7D39EB]" />
                <span>Học kỳ</span>
              </label>
              <select
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
                className="w-full h-9 text-xs font-semibold rounded-md border border-border/80 bg-background px-2.5 py-1 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7D39EB] transition-all"
              >
                <option value="">Tất cả học kỳ ({allSemesters.length} kỳ)</option>
                {allSemesters.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Danh sách các nhóm đồ án (Dạng bảng giống trang Môn học, Header ghim cố định, chỉ cuộn thân bảng) */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
          Đang tải danh sách nhóm đồ án...
        </div>
      ) : filteredGroups.length > 0 ? (
        <div className="flex-1 min-h-0 flex flex-col w-full overflow-hidden">
          {/* Giao diện Mobile (< md): Card hàng gọn đẹp, không kéo ngang */}
          <div className="md:hidden flex-1 min-h-0 overflow-y-auto space-y-2 pb-1">
            {filteredGroups.map((group) => {
              const statusMeta =
                GROUP_STATUS_META[group.status] || GROUP_STATUS_META.planning;
              const matchedSubject = subjects.find((s) => s.id === group.subjectId);
              const accentColor = matchedSubject?.color || "#7D39EB";
              const deadlineFormatted = group.deadline
                ? (() => {
                    const d = new Date(group.deadline);
                    if (isNaN(d.getTime())) return group.deadline.slice(0, 10);
                    return `${String(d.getDate()).padStart(2, "0")}/${String(
                      d.getMonth() + 1
                    ).padStart(2, "0")}/${d.getFullYear()}`;
                  })()
                : "";

              return (
                <div
                  key={group.id}
                  onClick={() => handleOpenDetail(group)}
                  className="w-full rounded-lg border border-border/80 bg-card p-3 flex items-center justify-between gap-2.5 shadow-2xs hover:border-[#7D39EB]/40 transition-all cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-14 h-5 inline-flex items-center justify-center font-mono font-black text-[10px] rounded-md shrink-0 text-center tracking-tight truncate px-1"
                        style={{
                          backgroundColor: `${accentColor}20`,
                          color: accentColor,
                          border: `1px solid ${accentColor}40`,
                        }}
                      >
                        {group.subjectCode || "GRP"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <MarqueeText
                          text={group.name}
                          className="font-bold text-sm text-foreground"
                        />
                      </div>
                    </div>
                    {group.topic && (
                      <MarqueeText
                        text={group.topic}
                        className="text-[11px] text-muted-foreground"
                      />
                    )}
                    <div className="flex items-center gap-2.5 text-[11px] text-muted-foreground font-mono pt-0.5">
                      <span
                        className="px-1.5 py-0.5 rounded-md text-[10px] font-sans font-bold border"
                        style={{
                          backgroundColor: `${statusMeta.color}18`,
                          color: statusMeta.color,
                          borderColor: `${statusMeta.color}40`,
                        }}
                      >
                        {statusMeta.label}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3 text-[#7D39EB]" />
                        {group.members?.length || 0}
                      </span>
                      {deadlineFormatted && <span>{deadlineFormatted}</span>}
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => handleOpenEdit(group)}
                      className="min-h-[40px] min-w-[40px] h-10 w-10 rounded-md border-border/80 text-muted-foreground hover:text-[#7D39EB] hover:border-[#7D39EB]/50 cursor-pointer"
                      title={`Chỉnh sửa nhóm ${group.name}`}
                      aria-label={`Chỉnh sửa nhóm ${group.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => deleteGroup(group.id)}
                      className="min-h-[40px] min-w-[40px] h-10 w-10 rounded-md border-border/80 text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 cursor-pointer"
                      title={`Xoá nhóm ${group.name}`}
                      aria-label={`Xoá nhóm ${group.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Giao diện Desktop (md trở lên): Bảng chuẩn giống trang Môn học */}
          <div className="hidden md:flex flex-col flex-1 min-h-0 w-full rounded-lg border border-border/80 bg-card shadow-xs overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <thead className="sticky top-0 z-20">
                  <tr className="border-b border-border/80 bg-card text-[11px] font-bold text-muted-foreground uppercase tracking-wider shadow-xs">
                    <th className="w-[84px] py-3 px-3 whitespace-nowrap bg-muted/95 backdrop-blur-md border-b border-border/80 first:rounded-tl-lg">
                      Mã môn
                    </th>
                    <th className="py-3 px-3 bg-muted/95 backdrop-blur-md border-b border-border/80">
                      Nhóm &amp; Đề tài ({filteredGroups.length})
                    </th>
                    <th className="w-[136px] py-3 px-2.5 whitespace-nowrap bg-muted/95 backdrop-blur-md border-b border-border/80">
                      Trạng thái
                    </th>
                    <th className="w-[144px] py-3 px-2.5 whitespace-nowrap bg-muted/95 backdrop-blur-md border-b border-border/80">
                      Tiến độ
                    </th>
                    <th className="w-[92px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                      Thành viên
                    </th>
                    <th className="w-[112px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                      Hạn nộp
                    </th>
                    <th className="w-[96px] py-3 px-3 pr-4 whitespace-nowrap text-right bg-muted/95 backdrop-blur-md border-b border-border/80 last:rounded-tr-lg">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50 text-xs">
                  {filteredGroups.map((group) => {
                    const statusMeta =
                      GROUP_STATUS_META[group.status] || GROUP_STATUS_META.planning;
                    const totalTasks = group.tasks?.length || 0;
                    const doneTasks = group.tasks?.filter((t) => t.status === "done").length || 0;
                    const progress =
                      totalTasks > 0
                        ? Math.round((doneTasks / totalTasks) * 100)
                        : group.status === "completed" || group.status === "submitted"
                        ? 100
                        : 0;
                    const matchedSubject = subjects.find((s) => s.id === group.subjectId);
                    const accentColor = matchedSubject?.color || "#7D39EB";
                    const deadlineFormatted = group.deadline
                      ? (() => {
                          const d = new Date(group.deadline);
                          if (isNaN(d.getTime())) return group.deadline.slice(0, 10);
                          return `${String(d.getDate()).padStart(2, "0")}/${String(
                            d.getMonth() + 1
                          ).padStart(2, "0")}/${d.getFullYear()}`;
                        })()
                      : "";

                    return (
                      <tr
                        key={group.id}
                        onClick={() => handleOpenDetail(group)}
                        className="group hover:bg-muted/30 transition-colors cursor-pointer"
                      >
                        {/* Mã môn (w-14 h-6 giống bảng Môn học) */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className="w-14 h-6 inline-flex items-center justify-center font-mono font-black text-[11px] rounded-md shadow-2xs text-center truncate px-1"
                            style={{
                              backgroundColor: `${accentColor}20`,
                              color: accentColor,
                              border: `1px solid ${accentColor}40`,
                            }}
                            title={group.subjectCode || "GRP"}
                          >
                            {group.subjectCode || "GRP"}
                          </span>
                        </td>

                        {/* Nhóm & Đề tài */}
                        <td className="py-3 px-3 min-w-0">
                          <div className="min-w-0">
                            <MarqueeText
                              text={group.name}
                              className="font-bold text-sm text-foreground group-hover:text-[#7D39EB] transition-colors"
                            />
                            {group.topic && (
                              <MarqueeText
                                text={group.topic}
                                className="text-[11px] text-muted-foreground mt-0.5"
                              />
                            )}
                          </div>
                        </td>

                        {/* Trạng thái */}
                        <td className="py-3 px-2.5 whitespace-nowrap">
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border"
                            style={{
                              backgroundColor: `${statusMeta.color}18`,
                              color: statusMeta.color,
                              borderColor: `${statusMeta.color}40`,
                            }}
                          >
                            {statusMeta.label}
                          </span>
                        </td>

                        {/* Tiến độ */}
                        <td className="py-3 px-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-sm bg-muted overflow-hidden">
                              <div
                                className="h-full bg-[#7D39EB] rounded-sm transition-all"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono font-bold text-foreground w-8 text-right shrink-0">
                              {progress}%
                            </span>
                          </div>
                        </td>

                        {/* Thành viên */}
                        <td className="py-3 px-2 whitespace-nowrap text-center font-mono font-bold text-foreground">
                          <span className="inline-flex items-center justify-center gap-1">
                            <Users className="h-3.5 w-3.5 text-[#7D39EB]" />
                            {group.members?.length || 0}
                          </span>
                        </td>

                        {/* Hạn nộp (dd/mm/yyyy) */}
                        <td className="py-3 px-2 whitespace-nowrap text-center font-mono font-semibold text-muted-foreground">
                          {deadlineFormatted || ""}
                        </td>

                        {/* Thao tác Icon-only: Chỉnh sửa & Xoá */}
                        <td
                          className="py-3 px-3 pr-4 whitespace-nowrap text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => handleOpenEdit(group)}
                              className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-[#7D39EB] hover:border-[#7D39EB]/50 cursor-pointer"
                              title={`Chỉnh sửa nhóm ${group.name}`}
                              aria-label={`Chỉnh sửa nhóm ${group.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => deleteGroup(group.id)}
                              className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 cursor-pointer"
                              title={`Xoá nhóm ${group.name}`}
                              aria-label={`Xoá nhóm ${group.name}`}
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
        <div className="text-center py-16 border border-dashed border-border/80 rounded-lg p-8">
          <AlertCircle className="h-8 w-8 mx-auto text-muted-foreground/60 mb-2" />
          <h3 className="text-sm font-bold text-foreground">Không tìm thấy nhóm đồ án nào</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {searchQuery || statusFilter !== "all"
              ? "Hãy thử xoá bộ lọc hoặc từ khoá tìm kiếm."
              : "Bạn chưa có nhóm đồ án nào. Hãy bấm 'Tạo nhóm mới' để bắt đầu làm việc nhóm hiệu quả."}
          </p>
          <Button
            onClick={() => {
              setGroupToEdit(null);
              setCreateModalOpen(true);
            }}
            className="mt-4 h-8 text-xs font-bold bg-[#7D39EB] text-white"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Tạo nhóm ngay
          </Button>
        </div>
      )}

      {/* Modal tạo/sửa nhóm */}
      <GroupProjectModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        groupToEdit={groupToEdit}
        subjects={subjects}
        onSave={handleSaveGroup}
      />

      {/* Dialog xem chi tiết nhóm & Kanban tasks */}
      <GroupDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        group={currentDetailGroup}
        onEdit={handleOpenEdit}
        onAddMember={addMember}
        onAddMembers={addMembers}
        onUpdateMemberRole={updateMemberRole}
        onRemoveMember={removeMember}
        onAddTask={addTask}
        onUpdateTaskStatus={updateTaskStatus}
        onDeleteTask={deleteTask}
        onUpdateGradeScore={updateGroupGradeScore}
      />
    </div>
  );
}
