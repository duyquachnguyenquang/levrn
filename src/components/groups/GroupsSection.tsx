"use client";

import React, { useState, useMemo } from "react";
import { GroupProject, GroupProjectStatus } from "@/lib/types";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { AnimatedNumber } from "@/components/ui/motion";
import { Button } from "@/components/ui/button";
import { MarqueeText } from "@/components/ui/marquee-text";
import { Users, Calendar, Pencil, Trash2, Flag } from "lucide-react";

const GROUP_STATUS_LABELS: Record<GroupProjectStatus, string> = {
  planning: "Lên kế hoạch",
  in_progress: "Đang thực hiện",
  submitted: "Đã nộp bài",
  completed: "Hoàn thành",
};

interface GroupsSectionProps {
  groups: GroupProject[];
  stats: {
    totalGroups: number;
    totalMembers: number;
    totalTasks: number;
    completedTasks: number;
    overallProgress: number;
    upcomingDeadlines: number;
  };
  isLoading?: boolean;
  onSelectGroup: (group: GroupProject) => void;
  onEditGroup: (group: GroupProject) => void;
  onDeleteGroup: (id: string) => void;
  onCreateGroup: () => void;
}

function formatDeadline(val?: string): string {
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return val.slice(0, 10);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}/${d.getFullYear()}`;
}

export function GroupsSection({
  groups,
  stats,
  isLoading = false,
  onSelectGroup,
  onEditGroup,
  onDeleteGroup,
  onCreateGroup,
}: GroupsSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"deadline" | "progress_desc" | "name_asc">("deadline");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [semesterFilter, setSemesterFilter] = useState<string>("");

  const allSemesters = useMemo(() => {
    return Array.from(new Set(groups.map((g) => g.semester).filter(Boolean))) as string[];
  }, [groups]);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) + (semesterFilter !== "" ? 1 : 0);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = groups.filter((g) => {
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

    return [...list].sort((a, b) => {
      if (sortBy === "name_asc") return a.name.localeCompare(b.name, "vi");
      if (sortBy === "progress_desc") {
        const pA = a.tasks?.length
          ? a.tasks.filter((t) => t.status === "done").length / a.tasks.length
          : 0;
        const pB = b.tasks?.length
          ? b.tasks.filter((t) => t.status === "done").length / b.tasks.length
          : 0;
        return pB - pA;
      }
      return (a.deadline || "9999").localeCompare(b.deadline || "9999");
    });
  }, [groups, searchQuery, statusFilter, semesterFilter, sortBy]);

  const { activeGroupsCount, completedGroupsCount } = useMemo(() => {
    let active = 0;
    let completed = 0;
    groups.forEach((g) => {
      if (g.status === "completed" || g.status === "submitted") completed += 1;
      else active += 1;
    });
    return { activeGroupsCount: active, completedGroupsCount: completed };
  }, [groups]);

  const progressPct =
    stats.totalTasks > 0
      ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
      : stats.overallProgress;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3.5 overflow-hidden">
      {/* 1. Thanh KPI Strip 4 chỉ số */}
      <KpiStrip
        className="shrink-0"
        items={[
          {
            label: "Nhóm",
            value: <AnimatedNumber value={stats.totalGroups} />,
            meta: `${completedGroupsCount} hoàn thành`,
          },
          {
            label: "Đang làm",
            value: <AnimatedNumber value={activeGroupsCount} />,
            meta: `${stats.upcomingDeadlines} sắp hạn`,
            valueTone: activeGroupsCount > 0 ? "accent" : "default",
          },
          {
            label: "Đầu việc",
            value: (
              <>
                <AnimatedNumber value={stats.completedTasks} />/{stats.totalTasks}
              </>
            ),
            meta: "Đã xong",
          },
          {
            label: "Tiến độ",
            value: <AnimatedNumber value={progressPct} suffix="%" />,
            meta: "Tổng hoàn thành",
            valueTone: progressPct > 0 ? "accent" : "default",
          },
        ]}
      />

      {/* 2. Bộ 3 công cụ chuẩn LEVRN: Tìm kiếm · Sắp xếp · Bộ lọc */}
      <ListToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Tìm nhóm, đề tài, môn học"
        sortValue={sortBy}
        defaultSortValue="deadline"
        onSortChange={(v) => setSortBy(v as "deadline" | "progress_desc" | "name_asc")}
        sortTitle="Sắp xếp nhóm"
        sortOptions={[
          { value: "deadline", label: "Hạn nộp gần nhất" },
          { value: "progress_desc", label: "Tiến độ cao nhất" },
          { value: "name_asc", label: "Tên nhóm (A → Z)" },
        ]}
        activeFilterCount={activeFilterCount}
        onResetFilters={() => {
          setStatusFilter("all");
          setSemesterFilter("");
        }}
        filterTitle="Bộ lọc nhóm"
        filterContent={
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Trạng thái</span>
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full h-9 text-xs font-medium rounded-md border border-border/80 bg-background px-2.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="planning">Lên kế hoạch</option>
                <option value="in_progress">Đang thực hiện</option>
                <option value="submitted">Đã nộp bài</option>
                <option value="completed">Hoàn thành</option>
              </select>
            </div>

            {allSemesters.length > 0 && (
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Học kỳ</span>
                </label>
                <select
                  value={semesterFilter}
                  onChange={(e) => setSemesterFilter(e.target.value)}
                  className="w-full h-9 text-xs font-medium rounded-md border border-border/80 bg-background px-2.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="">Tất cả học kỳ</option>
                  {allSemesters.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        }
      />

      {/* 3. Danh sách nhóm (List-Only, ghim Header cố định) */}
      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center space-y-2">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-xs text-muted-foreground">Đang tải danh sách nhóm...</p>
        </div>
      ) : filteredGroups.length > 0 ? (
        <div className="flex-1 min-h-0 flex flex-col w-full overflow-hidden">
          {/* Mobile (< md) */}
          <div className="md:hidden flex-1 min-h-0 overflow-y-auto space-y-2 pb-1">
            {filteredGroups.map((group) => {
              const statusLabel = GROUP_STATUS_LABELS[group.status] || "Lên kế hoạch";
              const deadlineFormatted = formatDeadline(group.deadline);

              return (
                <div
                  key={group.id}
                  onClick={() => onSelectGroup(group)}
                  className="w-full rounded-lg border border-border/80 bg-card p-3 flex items-center justify-between gap-2.5 hover:border-primary/45 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-14 h-5 inline-flex items-center justify-center font-mono font-semibold text-[10px] rounded-md shrink-0 text-center truncate px-1 bg-muted/70 text-foreground border border-border/80">
                        {group.subjectCode || "GRP"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <MarqueeText
                          text={group.name}
                          className="font-semibold text-sm text-foreground"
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
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-sans font-medium bg-muted/60 text-foreground border border-border/80">
                        {statusLabel}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3 text-muted-foreground" />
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
                      onClick={() => onEditGroup(group)}
                      className="min-h-[40px] min-w-[40px] h-10 w-10 rounded-md border-border/80 text-muted-foreground hover:text-primary hover:border-primary/50 cursor-pointer"
                      title={`Chỉnh sửa nhóm ${group.name}`}
                      aria-label={`Chỉnh sửa nhóm ${group.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => onDeleteGroup(group.id)}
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

          {/* Desktop (>= md) */}
          <div className="hidden md:flex flex-col flex-1 min-h-0 w-full rounded-lg border border-border/80 bg-card overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <thead className="sticky top-0 z-20">
                  <tr className="border-b border-border/80 bg-card text-[11px] font-semibold text-muted-foreground">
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
                    const statusLabel = GROUP_STATUS_LABELS[group.status] || "Lên kế hoạch";
                    const totalTasks = group.tasks?.length || 0;
                    const doneTasks = group.tasks?.filter((t) => t.status === "done").length || 0;
                    const progress =
                      totalTasks > 0
                        ? Math.round((doneTasks / totalTasks) * 100)
                        : group.status === "completed" || group.status === "submitted"
                        ? 100
                        : 0;
                    const deadlineFormatted = formatDeadline(group.deadline);

                    return (
                      <tr
                        key={group.id}
                        onClick={() => onSelectGroup(group)}
                        className="group hover:bg-muted/30 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className="w-14 h-6 inline-flex items-center justify-center font-mono font-semibold text-[11px] rounded-md bg-muted/70 text-foreground border border-border/80 text-center truncate px-1"
                            title={group.subjectCode || "GRP"}
                          >
                            {group.subjectCode || "GRP"}
                          </span>
                        </td>

                        <td className="py-3 px-3 min-w-0">
                          <div className="min-w-0">
                            <MarqueeText
                              text={group.name}
                              className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors"
                            />
                            {group.topic && (
                              <MarqueeText
                                text={group.topic}
                                className="text-[11px] text-muted-foreground mt-0.5"
                              />
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-muted/60 text-foreground border border-border/80">
                            {statusLabel}
                          </span>
                        </td>

                        <td className="py-3 px-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-sm bg-muted overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-sm transition-colors"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono tabular-nums font-semibold text-foreground w-8 text-right shrink-0">
                              {progress}%
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-2 whitespace-nowrap text-center">
                          <span className="inline-flex items-center justify-center gap-1 font-mono tabular-nums font-semibold text-foreground">
                            <Users className="h-3.5 w-3.5 text-muted-foreground" />
                            {group.members?.length || 0}
                          </span>
                        </td>

                        <td className="py-3 px-2 whitespace-nowrap text-center font-mono tabular-nums font-medium text-muted-foreground">
                          {deadlineFormatted || ""}
                        </td>

                        <td
                          className="py-3 px-3 pr-4 whitespace-nowrap text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => onEditGroup(group)}
                              className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-primary hover:border-primary/50 cursor-pointer"
                              title={`Chỉnh sửa nhóm ${group.name}`}
                              aria-label={`Chỉnh sửa nhóm ${group.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => onDeleteGroup(group.id)}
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
        <div className="flex-1 flex flex-col items-center justify-center rounded-lg border border-dashed border-border/80 bg-card/50 p-8 text-center">
          <Users className="h-8 w-8 text-muted-foreground/50 mb-2" />
          <p className="text-sm font-semibold text-foreground">Chưa có nhóm đồ án nào</p>
          <Button
            type="button"
            onClick={onCreateGroup}
            className="mt-4 h-8 px-4 text-xs font-semibold bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] rounded-md"
          >
            Tạo nhóm mới
          </Button>
        </div>
      )}
    </div>
  );
}
