"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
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
import { DateTimePicker } from "./DateTimePicker";
import { ExternalMultiAssigneePicker } from "./ExternalMultiAssigneePicker";
import {
  ExternalActivity,
  ExternalActivityMember,
  ExternalActivityTask,
  ExternalCompetitionRound,
  EXTERNAL_ACTIVITY_CATEGORIES,
  GroupMemberRole,
  StudyPriority,
  STUDY_PRIORITIES,
  getCompetitionActiveRound,
  sortCompetitionRounds,
} from "@/lib/types";
import { getAssigneeIds } from "@/lib/externalActivityUtils";
import {
  Pencil,
  X,
  Trash2,
  Plus,
  CheckCircle2,
  CalendarClock,
  UserCheck,
  Folder,
  ExternalLink,
  Flag,
  Layers,
  Link2,
  FileText,
  ListChecks,
  Calendar,
  Users,
  UserPlus,
  Crown,
  Check,
  Filter,
  SlidersHorizontal,
  List,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn, formatDeadlineVi } from "@/lib/utils";
import { MarqueeText } from "@/components/ui/marquee-text";
import { motion, AnimatePresence } from "motion/react";
import { EASE_OUT_EXPO, AnimatedCheckbox } from "@/components/ui/motion";
import { celebrateMilestone } from "@/lib/confetti";
import { toast } from "sonner";

interface ExternalActivityDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity: ExternalActivity | null;
  onEditActivity: (activity: ExternalActivity) => void;
  onDeleteActivity: (id: string) => Promise<void>;
  onAddTask: (
    activityId: string,
    task: Omit<ExternalActivityTask, "id" | "activityId" | "createdAt">
  ) => Promise<{ success: boolean; error?: string }>;
  onToggleTask: (activityId: string, taskId: string) => Promise<void>;
  onDeleteTask: (activityId: string, taskId: string) => Promise<void>;
  // Quản lý thành viên & phân việc (cho chế độ Nhóm)
  onAddMembers?: (
    activityId: string,
    members: Omit<ExternalActivityMember, "id">[]
  ) => Promise<{ success: boolean }>;
  onUpdateMember?: (
    activityId: string,
    memberId: string,
    updates: { name?: string; studentId?: string; role?: GroupMemberRole }
  ) => Promise<{ success: boolean }>;
  onUpdateMemberRole?: (
    activityId: string,
    memberId: string,
    role: GroupMemberRole
  ) => Promise<{ success: boolean }>;
  onSetCurrentUserMember?: (
    activityId: string,
    memberId: string
  ) => Promise<{ success: boolean }>;
  onRemoveMember?: (
    activityId: string,
    memberId: string
  ) => Promise<{ success: boolean }>;
  onAssignTask?: (
    activityId: string,
    taskId: string,
    memberIds: string[]
  ) => Promise<{ success: boolean }>;
  onSwitchToGroup?: (activityId: string) => Promise<{ success: boolean }>;
  onUpdateRounds?: (
    activityId: string,
    rounds: ExternalCompetitionRound[]
  ) => Promise<{ success: boolean; error?: string }>;
}

interface MemberDraft {
  id: string;
  name: string;
  studentId: string;
  role: GroupMemberRole;
}

function createMemberDraft(): MemberDraft {
  return {
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: "",
    studentId: "",
    role: "member",
  };
}

function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function getTaskDateKey(deadline?: string): string | null {
  if (!deadline) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return deadline;
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return null;
  return toLocalDateKey(parsed);
}

const WEEKDAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function ExternalActivityDetailDialog({
  open,
  onOpenChange,
  activity,
  onEditActivity,
  onDeleteActivity,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddMembers,
  onUpdateMember,
  onUpdateMemberRole,
  onSetCurrentUserMember,
  onRemoveMember,
  onAssignTask,
  onSwitchToGroup,
  onUpdateRounds,
}: ExternalActivityDetailDialogProps) {
  const [activeTab, setActiveTab] = useState<"tasks" | "members">("tasks");
  const [taskViewMode, setTaskViewMode] = useState<"list" | "calendar">("list");
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);
  const [memberFilterId, setMemberFilterId] = useState<string>("ALL");
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);

  // Thêm nhanh 1 vòng thi ngay trong Pop-up chi tiết (cho phân loại Cuộc thi)
  const [showAddRoundBar, setShowAddRoundBar] = useState(false);
  const [newRoundName, setNewRoundName] = useState("");
  const [newRoundDeadline, setNewRoundDeadline] = useState<string | undefined>(undefined);
  const [savingRound, setSavingRound] = useState(false);

  // Thanh nhập nhanh 1 dòng (Quick-Add) + tùy chọn chi tiết mở rộng
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAssigneeIds, setTaskAssigneeIds] = useState<string[]>([]);
  const [taskDeadline, setTaskDeadline] = useState<string | undefined>(undefined);
  const [showQuickDeadline, setShowQuickDeadline] = useState(false);
  const [showQuickDetails, setShowQuickDetails] = useState(false);
  const [taskMilestone, setTaskMilestone] = useState("");
  const [taskPriority, setTaskPriority] = useState<StudyPriority>("medium");
  const [taskMaterialUrl, setTaskMaterialUrl] = useState("");
  const [taskSubmissionUrl, setTaskSubmissionUrl] = useState("");
  const [submittingTask, setSubmittingTask] = useState(false);

  // Form thêm nhiều thành viên cùng lúc (Shift+Enter)
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [memberDrafts, setMemberDrafts] = useState<MemberDraft[]>(() => [createMemberDraft()]);
  const nameInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const pendingFocusIdRef = useRef<string | null>(null);

  // Chỉnh sửa nhanh tại chỗ (inline) thông tin thành viên (Tên, MSSV, Vai trò)
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editMemberName, setEditMemberName] = useState("");
  const [editMemberStudentId, setEditMemberStudentId] = useState("");
  const [editMemberRole, setEditMemberRole] = useState<GroupMemberRole>("member");

  const startEditingMember = (m: ExternalActivityMember) => {
    setEditingMemberId(m.id);
    setEditMemberName(m.name || "");
    setEditMemberStudentId(m.studentId || "");
    setEditMemberRole(m.role || "member");
  };

  const cancelEditingMember = () => {
    setEditingMemberId(null);
    setEditMemberName("");
    setEditMemberStudentId("");
    setEditMemberRole("member");
  };

  const saveEditingMember = async (activityId: string, memberId: string) => {
    if (!onUpdateMember || !editMemberName.trim()) return;
    const res = await onUpdateMember(activityId, memberId, {
      name: editMemberName.trim(),
      studentId: editMemberStudentId.trim(),
      role: editMemberRole,
    });
    if (res.success) {
      cancelEditingMember();
      toast.success("Đã cập nhật thông tin thành viên");
    }
  };

  const isGroupMode = activity?.participationMode === "group";
  const members = useMemo(
    () => (Array.isArray(activity?.members) ? activity!.members! : []),
    [activity]
  );
  const currentUserMember = useMemo(
    () => members.find((m) => m.isCurrentUser),
    [members]
  );

  useEffect(() => {
    if (!open) {
      setActiveTab("tasks");
      setTaskViewMode("list");
      setSelectedCalendarDate(null);
      setMemberFilterId("ALL");
      setShowQuickDetails(false);
      setShowQuickDeadline(false);
      setShowAddMemberForm(false);
      setTaskTitle("");
      setTaskAssigneeIds([]);
      setTaskDeadline(undefined);
    }
  }, [open, activity?.id]);

  // Tự động gán sẵn đúng thành viên đang lọc vào thanh nhập nhanh
  useEffect(() => {
    if (!isGroupMode) {
      setTaskAssigneeIds([]);
      return;
    }
    if (memberFilterId === "MINE" && currentUserMember) {
      setTaskAssigneeIds([currentUserMember.id]);
    } else if (memberFilterId !== "ALL" && memberFilterId !== "UNASSIGNED") {
      setTaskAssigneeIds([memberFilterId]);
    } else {
      setTaskAssigneeIds([]);
    }
  }, [memberFilterId, isGroupMode, currentUserMember]);

  useEffect(() => {
    if (!pendingFocusIdRef.current) return;
    const el = nameInputRefs.current[pendingFocusIdRef.current];
    if (el) {
      el.focus();
      pendingFocusIdRef.current = null;
    }
  }, [memberDrafts, showAddMemberForm]);

  const tasks = useMemo(
    () => (Array.isArray(activity?.tasks) ? activity!.tasks : []),
    [activity]
  );

  const filteredTasks = useMemo(() => {
    if (!isGroupMode || memberFilterId === "ALL") return tasks;
    if (memberFilterId === "MINE") {
      if (!currentUserMember) {
        return tasks.filter((t) => getAssigneeIds(t).length === 0);
      }
      return tasks.filter((t) => getAssigneeIds(t).includes(currentUserMember.id));
    }
    if (memberFilterId === "UNASSIGNED") {
      return tasks.filter((t) => getAssigneeIds(t).length === 0);
    }
    return tasks.filter((t) => getAssigneeIds(t).includes(memberFilterId));
  }, [tasks, isGroupMode, memberFilterId, currentUserMember]);

  const tasksByDateMap = useMemo(() => {
    const map = new Map<string, ExternalActivityTask[]>();
    for (const t of filteredTasks) {
      const key = getTaskDateKey(t.deadline);
      if (!key) continue;
      const list = map.get(key);
      if (list) list.push(t);
      else map.set(key, [t]);
    }
    return map;
  }, [filteredTasks]);

  const undatedTasks = useMemo(
    () => filteredTasks.filter((t) => !getTaskDateKey(t.deadline)),
    [filteredTasks]
  );

  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Monday-first index (0 = Mon ... 6 = Sun)
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const cells: { date: Date; dateKey: string; inCurrentMonth: boolean }[] = [];
    for (let i = 0; i < totalCells; i++) {
      const d = new Date(year, month, 1 - startOffset + i);
      cells.push({
        date: d,
        dateKey: toLocalDateKey(d),
        inCurrentMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [calendarMonth]);

  const currentMonthPrefix = useMemo(
    () =>
      `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(
        2,
        "0"
      )}`,
    [calendarMonth]
  );

  const calendarVisibleTasks = useMemo(() => {
    if (!selectedCalendarDate) return [];
    return tasksByDateMap.get(selectedCalendarDate) || [];
  }, [selectedCalendarDate, tasksByDateMap]);

  const switchToCalendarView = () => {
    setTaskViewMode("calendar");
    const sortedUndone = filteredTasks
      .filter((t) => t.status !== "done" && getTaskDateKey(t.deadline))
      .map((t) => getTaskDateKey(t.deadline)!)
      .sort();
    const fallbackAll = filteredTasks
      .map((t) => getTaskDateKey(t.deadline))
      .filter((k): k is string => Boolean(k))
      .sort();
    const targetKey = sortedUndone[0] || fallbackAll[0];
    if (targetKey) {
      const [y, m] = targetKey.split("-").map(Number);
      if (y && m) {
        setCalendarMonth(new Date(y, m - 1, 1));
      }
    } else {
      const now = new Date();
      setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    }
    setSelectedCalendarDate(null);
  };

  if (!activity) return null;

  const catMeta =
    EXTERNAL_ACTIVITY_CATEGORIES[activity.category] ||
    EXTERNAL_ACTIVITY_CATEGORIES.other;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const todayStr = toLocalDateKey(new Date());

  const activeFilterLabel =
    memberFilterId === "ALL"
      ? "Tất cả"
      : memberFilterId === "MINE"
      ? "Của tôi"
      : memberFilterId === "UNASSIGNED"
      ? "Chưa giao"
      : members.find((m) => m.id === memberFilterId)?.name || "Lọc";

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || submittingTask) return;
    setSubmittingTask(true);

    const validAssignees = isGroupMode
      ? taskAssigneeIds
          .map((id) => members.find((m) => m.id === id))
          .filter((m): m is ExternalActivityMember => Boolean(m))
      : [];

    const res = await onAddTask(activity.id, {
      title: taskTitle.trim(),
      milestone: taskMilestone.trim() || undefined,
      deadline: taskDeadline,
      priority: taskPriority,
      status: "todo",
      assigneeMemberId: validAssignees[0]?.id,
      assigneeName: validAssignees[0]?.name,
      assigneeMemberIds:
        validAssignees.length > 0 ? validAssignees.map((m) => m.id) : undefined,
      assigneeNames:
        validAssignees.length > 0 ? validAssignees.map((m) => m.name) : undefined,
      materialUrl: taskMaterialUrl.trim() || undefined,
      submissionUrl: taskSubmissionUrl.trim() || undefined,
    });
    setSubmittingTask(false);
    if (res.success) {
      setTaskTitle("");
      setTaskMilestone("");
      setTaskDeadline(undefined);
      setTaskPriority("medium");
      setTaskMaterialUrl("");
      setTaskSubmissionUrl("");
      setShowQuickDetails(false);
      setShowQuickDeadline(false);
      // Giữ nguyên người phụ trách nếu đang lọc theo 1 người để gõ liên tiếp cực nhanh
      if (memberFilterId === "ALL" || memberFilterId === "UNASSIGNED") {
        setTaskAssigneeIds([]);
      }
    }
  };

  const handleCreateMembers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddMembers) return;
    const valid = memberDrafts.filter((d) => d.name.trim().length > 0);
    if (valid.length === 0) return;
    await onAddMembers(
      activity.id,
      valid.map((d) => ({
        name: d.name.trim(),
        studentId: d.studentId.trim() || undefined,
        role: d.role,
      }))
    );
    setMemberDrafts([createMemberDraft()]);
    setShowAddMemberForm(false);
  };

  const handleDelete = async () => {
    await onDeleteActivity(activity.id);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col gap-0 w-[calc(100vw-2rem)] sm:max-w-2xl p-0 rounded-lg border-border/80 bg-card overflow-hidden [&>button.absolute]:hidden">
        {/* Header cùng hàng: Mã + Tên Marquee + Sửa + Chuyển nhóm + Xóa + Đóng */}
        <DialogHeader className="flex flex-row items-center justify-between gap-2 px-4 py-3 border-b border-border/70 space-y-0 min-w-0 w-full">
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
            <span
              className="w-14 h-5 inline-flex items-center justify-center rounded-xs text-[10px] font-mono font-bold text-white shrink-0 truncate"
              style={{ backgroundColor: catMeta.color }}
            >
              {activity.code}
            </span>
            <DialogTitle className="text-base font-semibold text-foreground tracking-tight min-w-0 flex-1 overflow-hidden">
              <MarqueeText text={activity.name} className="text-base font-semibold text-foreground" />
            </DialogTitle>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => onEditActivity(activity)}
              className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              title="Chỉnh sửa thông tin hoạt động"
              aria-label="Chỉnh sửa"
            >
              <Pencil className="h-4 w-4" />
            </Button>
            {!isGroupMode && onSwitchToGroup && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={async () => {
                  const res = await onSwitchToGroup(activity.id);
                  if (res.success) {
                    setActiveTab("members");
                    setShowAddMemberForm(true);
                    const d = createMemberDraft();
                    setMemberDrafts([d]);
                    pendingFocusIdRef.current = d.id;
                  }
                }}
                className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-primary/10 text-muted-foreground hover:text-primary cursor-pointer"
                title="Chuyển sang Nhóm & thêm thành viên"
                aria-label="Chuyển sang Nhóm và thêm thành viên"
              >
                <UserPlus className="h-4 w-4" />
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleDelete}
              className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-rose-500/10 text-muted-foreground hover:text-rose-600 cursor-pointer"
              title="Xóa hoạt động"
              aria-label="Xóa hoạt động"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted cursor-pointer"
              title="Đóng"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="p-4 space-y-4 max-h-[78vh] overflow-y-auto">
          {/* Thông tin tổng quan đồng cấp */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-3 border-b border-border/60">
            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                <span>Phân loại</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-foreground flex items-center gap-1.5">
                <span>{catMeta.label}</span>
                {isGroupMode && (
                  <span className="px-1.5 py-0.5 rounded-xs bg-muted border border-border/70 text-[10px] font-mono text-muted-foreground">
                    Nhóm
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5" />
                <span>{activity.category === "competition" ? "Vòng sắp tới" : "Hạn tổng"}</span>
              </div>
              <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-foreground truncate">
                {(() => {
                  if (activity.category === "competition") {
                    const activeRound = getCompetitionActiveRound(activity.rounds);
                    if (activeRound) {
                      return `${activeRound.round.name}${activeRound.round.deadline ? ` · ${formatDeadlineVi(activeRound.round.deadline)}` : ""}`;
                    }
                  }
                  return formatDeadlineVi(activity.deadline);
                })()}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5" />
                <span>Đơn vị / GVHD</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-foreground truncate">
                {activity.organizer || "--"}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Tiến độ</span>
              </div>
              <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-foreground">
                {doneCount}/{tasks.length} ({pct}%)
              </div>
            </div>
          </div>

          {/* Dải mốc các vòng thi gọn (chỉ hiện cho phân loại Cuộc thi) */}
          {activity.category === "competition" && (() => {
            const sortedRounds = sortCompetitionRounds(activity.rounds);
            const activeRoundInfo = getCompetitionActiveRound(activity.rounds);
            const nowTs = Date.now();

            const handleQuickAddRound = async (e: React.FormEvent) => {
              e.preventDefault();
              if (!onUpdateRounds || savingRound) return;
              const nameText = newRoundName.trim() || `Vòng ${sortedRounds.length + 1}`;
              setSavingRound(true);
              const nextRounds: ExternalCompetitionRound[] = [
                ...(activity.rounds || []),
                {
                  id: `round-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
                  name: nameText,
                  deadline: newRoundDeadline || undefined,
                },
              ];
              const res = await onUpdateRounds(activity.id, nextRounds);
              setSavingRound(false);
              if (res.success) {
                setNewRoundName("");
                setNewRoundDeadline(undefined);
                setShowAddRoundBar(false);
                toast.success(`Đã thêm ${nameText}`);
              }
            };

            const handleRemoveRoundInline = async (roundId: string) => {
              if (!onUpdateRounds) return;
              const nextRounds = (activity.rounds || []).filter((r) => r.id !== roundId);
              await onUpdateRounds(activity.id, nextRounds);
            };

            const handleToggleRoundCompleted = async (roundId: string) => {
              if (!onUpdateRounds) return;
              const nowIso = new Date().toISOString();
              const nextRounds = (activity.rounds || []).map((r) =>
                r.id === roundId
                  ? { ...r, completed: !r.completed, updatedAt: nowIso }
                  : r
              );
              await onUpdateRounds(activity.id, nextRounds);
            };

            return (
              <div className="pb-3 border-b border-border/60 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <Flag className="h-3.5 w-3.5" />
                    <span>Các vòng thi</span>
                    <span className="font-mono tabular-nums text-[11px] text-muted-foreground/80">
                      {sortedRounds.length}
                    </span>
                  </div>
                  {onUpdateRounds && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        setShowAddRoundBar((v) => {
                          const nextOpen = !v;
                          if (nextOpen) {
                            setNewRoundName(`Vòng ${sortedRounds.length + 1}`);
                            setNewRoundDeadline(undefined);
                          }
                          return nextOpen;
                        });
                      }}
                      className="h-7 w-7 rounded-md border-border/80 bg-background hover:bg-muted shrink-0 cursor-pointer"
                      title={showAddRoundBar ? "Đóng" : "Thêm vòng thi nhanh"}
                      aria-label={showAddRoundBar ? "Đóng" : "Thêm vòng thi nhanh"}
                    >
                      {showAddRoundBar ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    </Button>
                  )}
                </div>

                {sortedRounds.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {sortedRounds.map((round) => {
                      const isActive = activeRoundInfo?.isUpcoming && activeRoundInfo.round.id === round.id;
                      const roundTs = round.deadline
                        ? round.deadline.includes("T")
                          ? new Date(round.deadline).getTime()
                          : new Date(`${round.deadline}T23:59:59`).getTime()
                        : null;
                      const isPast = roundTs !== null && !Number.isNaN(roundTs) && roundTs < nowTs;
                      const isDoneRound = Boolean(round.completed);

                      return (
                        <div
                          key={round.id}
                          className={cn(
                            "group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs transition-colors",
                            isDoneRound
                              ? "border-border/50 bg-muted/25 text-muted-foreground"
                              : isActive
                              ? "border-primary/60 bg-primary/10 text-foreground font-semibold"
                              : isPast
                              ? "border-border/50 bg-muted/25 text-muted-foreground"
                              : "border-border/70 bg-background text-foreground"
                          )}
                        >
                          {onUpdateRounds && (
                            <button
                              type="button"
                              onClick={() => handleToggleRoundCompleted(round.id)}
                              className={cn(
                                "h-3.5 w-3.5 rounded-xs border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
                                isDoneRound
                                  ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB]"
                                  : "border-border hover:border-foreground/50 bg-background"
                              )}
                              title={isDoneRound ? "Đánh dấu chưa xong vòng" : "Đánh dấu hoàn thành vòng"}
                              aria-label={`Đánh dấu hoàn thành ${round.name}`}
                            >
                              {isDoneRound && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </button>
                          )}
                          <span className={cn((isPast || isDoneRound) && "line-through decoration-muted-foreground/50")}>
                            {round.name}
                          </span>
                          {round.deadline && (
                            <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
                              · {formatDeadlineVi(round.deadline)}
                            </span>
                          )}
                          {onUpdateRounds && (
                            <button
                              type="button"
                              onClick={() => handleRemoveRoundInline(round.id)}
                              className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity cursor-pointer ml-0.5"
                              title="Xóa vòng"
                              aria-label={`Xóa ${round.name}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Chưa có mốc vòng thi nào
                  </p>
                )}

                <AnimatePresence initial={false}>
                  {showAddRoundBar && onUpdateRounds && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                      onSubmit={handleQuickAddRound}
                      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1"
                    >
                      <Input
                        value={newRoundName}
                        onChange={(e) => setNewRoundName(e.target.value)}
                        placeholder={`Vòng ${sortedRounds.length + 1}`}
                        className="w-full sm:w-36 h-9 rounded-md text-xs font-medium bg-background border-border/80"
                        autoFocus
                      />
                      <div className="flex-1 min-w-0">
                        <DateTimePicker
                          value={newRoundDeadline}
                          onChange={setNewRoundDeadline}
                          placeholder="Thời gian / Hạn nộp"
                          className="h-9 text-xs"
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={savingRound}
                        className="h-9 px-3 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Lưu
                      </Button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            );
          })()}

          {/* Liên kết nhanh & Ghi chú */}
          {(activity.driveUrl || activity.referenceUrl || activity.notes) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
              {activity.notes && (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 min-w-0">
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{activity.notes}</span>
                </p>
              )}
              <div className="flex items-center gap-1.5 ml-auto shrink-0">
                {activity.driveUrl && (
                  <a
                    href={activity.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-2.5 rounded-md border border-border/80 bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Folder className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Drive</span>
                  </a>
                )}
                {activity.referenceUrl && (
                  <a
                    href={activity.referenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-2.5 rounded-md border border-border/80 bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Cổng nộp</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Thanh chuyển 2 tab (Đầu việc / Thành viên) khi ở chế độ Nhóm */}
          {isGroupMode && (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center p-0.5 rounded-md bg-muted/60 border border-border/70">
                <button
                  type="button"
                  onClick={() => setActiveTab("tasks")}
                  className={cn(
                    "px-3 h-7 rounded-sm text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5",
                    activeTab === "tasks"
                      ? "bg-[#C6FF33] text-[#7D39EB] font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <ListChecks className="h-3.5 w-3.5" />
                  <span>Đầu việc</span>
                  <span className="font-mono text-[10px] tabular-nums">{tasks.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("members")}
                  className={cn(
                    "px-3 h-7 rounded-sm text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5",
                    activeTab === "members"
                      ? "bg-[#C6FF33] text-[#7D39EB] font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>Thành viên</span>
                  <span className="font-mono text-[10px] tabular-nums">{members.length}</span>
                </button>
              </div>

              {activeTab === "members" && onAddMembers && (
                <Button
                  type="button"
                  variant={showAddMemberForm ? "outline" : "default"}
                  size="icon"
                  onClick={() => {
                    setShowAddMemberForm((prev) => {
                      const next = !prev;
                      if (next) {
                        const d = createMemberDraft();
                        setMemberDrafts([d]);
                        pendingFocusIdRef.current = d.id;
                      }
                      return next;
                    });
                  }}
                  className={cn(
                    "h-8 w-8 rounded-md cursor-pointer",
                    showAddMemberForm
                      ? "border-border/80"
                      : "bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33]"
                  )}
                  title="Thêm thành viên"
                  aria-label="Thêm thành viên"
                >
                  {showAddMemberForm ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                </Button>
              )}
            </div>
          )}

          {/* ================================================================
              TAB THÀNH VIÊN (CHẾ ĐỘ NHÓM)
          ================================================================ */}
          {isGroupMode && activeTab === "members" ? (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {showAddMemberForm && onAddMembers && (
                  <motion.form
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    onSubmit={handleCreateMembers}
                    className="pl-3 border-l-2 border-primary space-y-2 py-1"
                  >
                    <div className="space-y-2">
                      {memberDrafts.map((draft, idx) => (
                        <div
                          key={draft.id}
                          className="flex flex-col sm:flex-row sm:items-center gap-2 w-full"
                        >
                          <Input
                            ref={(el) => {
                              nameInputRefs.current[draft.id] = el;
                            }}
                            value={draft.name}
                            onChange={(e) =>
                              setMemberDrafts((prev) =>
                                prev.map((d) =>
                                  d.id === draft.id ? { ...d, name: e.target.value } : d
                                )
                              )
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && e.shiftKey) {
                                e.preventDefault();
                                const nextDraft = createMemberDraft();
                                pendingFocusIdRef.current = nextDraft.id;
                                setMemberDrafts((prev) => {
                                  const copy = [...prev];
                                  copy.splice(idx + 1, 0, nextDraft);
                                  return copy;
                                });
                              }
                            }}
                            placeholder="Họ và tên (Shift+Enter thêm dòng)"
                            className="h-9 text-xs rounded-md flex-1 min-w-0 w-full"
                          />
                          <Input
                            value={draft.studentId}
                            onChange={(e) =>
                              setMemberDrafts((prev) =>
                                prev.map((d) =>
                                  d.id === draft.id ? { ...d, studentId: e.target.value } : d
                                )
                              )
                            }
                            placeholder="MSSV / Liên hệ"
                            className="h-9 text-xs rounded-md font-mono w-full sm:w-36 shrink-0"
                          />
                          <select
                            value={draft.role}
                            onChange={(e) =>
                              setMemberDrafts((prev) =>
                                prev.map((d) =>
                                  d.id === draft.id
                                    ? { ...d, role: e.target.value as GroupMemberRole }
                                    : d
                                )
                              )
                            }
                            className="h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground w-full sm:w-32 shrink-0"
                          >
                            <option value="member">Thành viên</option>
                            <option value="leader">Trưởng nhóm</option>
                            <option value="secretary">Thư ký</option>
                          </select>
                          {memberDrafts.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setMemberDrafts((prev) =>
                                  prev.filter((d) => d.id !== draft.id)
                                )
                              }
                              className="h-9 w-9 rounded-md text-muted-foreground hover:text-rose-600 shrink-0 self-end sm:self-auto cursor-pointer"
                              title="Bỏ dòng"
                              aria-label="Bỏ dòng"
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const nextDraft = createMemberDraft();
                          pendingFocusIdRef.current = nextDraft.id;
                          setMemberDrafts((prev) => [...prev, nextDraft]);
                        }}
                        className="h-8 px-2.5 rounded-md text-xs cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" />
                        Thêm dòng
                      </Button>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowAddMemberForm(false)}
                          className="h-8 px-3 rounded-md text-xs cursor-pointer"
                        >
                          Hủy
                        </Button>
                        <Button
                          type="submit"
                          size="sm"
                          disabled={!memberDrafts.some((d) => d.name.trim().length > 0)}
                          className="h-8 px-3 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
                        >
                          Lưu thành viên
                        </Button>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {members.length > 0 ? (
                <div className="space-y-1.5">
                  {members.map((member) => {
                    const assignedTasks = tasks.filter((t) =>
                      getAssigneeIds(t).includes(member.id)
                    );
                    const assignedDone = assignedTasks.filter((t) => t.status === "done").length;
                    const isEditingThis = editingMemberId === member.id;

                    if (isEditingThis) {
                      return (
                        <form
                          key={member.id}
                          onSubmit={(e) => {
                            e.preventDefault();
                            saveEditingMember(activity.id, member.id);
                          }}
                          className="p-2.5 rounded-md border border-primary/50 bg-muted/20 space-y-2"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full">
                            <Input
                              value={editMemberName}
                              onChange={(e) => setEditMemberName(e.target.value)}
                              placeholder="Họ và tên"
                              className="h-8 text-xs rounded-md flex-1 min-w-0 w-full bg-background"
                              autoFocus
                              required
                            />
                            <Input
                              value={editMemberStudentId}
                              onChange={(e) => setEditMemberStudentId(e.target.value)}
                              placeholder="MSSV / Liên hệ"
                              className="h-8 text-xs rounded-md font-mono w-full sm:w-36 shrink-0 bg-background"
                            />
                            <select
                              value={editMemberRole}
                              onChange={(e) =>
                                setEditMemberRole(e.target.value as GroupMemberRole)
                              }
                              className="h-8 px-2 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground w-full sm:w-32 shrink-0"
                            >
                              <option value="leader">Trưởng nhóm</option>
                              <option value="member">Thành viên</option>
                              <option value="secretary">Thư ký</option>
                            </select>
                          </div>
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={cancelEditingMember}
                              className="h-7 px-2.5 rounded-md text-xs cursor-pointer"
                            >
                              Hủy
                            </Button>
                            <Button
                              type="submit"
                              size="sm"
                              disabled={!editMemberName.trim()}
                              className="h-7 px-2.5 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
                            >
                              Lưu
                            </Button>
                          </div>
                        </form>
                      );
                    }

                    return (
                      <div
                        key={member.id}
                        className="px-3 py-2 rounded-md border border-border/70 bg-card flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {member.role === "leader" && (
                              <Crown className="h-3.5 w-3.5 text-primary shrink-0" />
                            )}
                            <span className="text-xs font-semibold text-foreground truncate">
                              {member.name}
                            </span>
                            {member.isCurrentUser && (
                              <span className="px-1.5 py-0.5 rounded-xs bg-[#C6FF33] text-[#7D39EB] text-[10px] font-semibold shrink-0">
                                Tôi
                              </span>
                            )}
                            {member.studentId && (
                              <span className="text-[10.5px] font-mono text-muted-foreground shrink-0">
                                · {member.studentId}
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] font-mono tabular-nums text-muted-foreground mt-0.5">
                            Phụ trách: {assignedDone}/{assignedTasks.length} đầu việc
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!member.isCurrentUser && onSetCurrentUserMember && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => onSetCurrentUserMember(activity.id, member.id)}
                              className="h-7 px-2 rounded-md text-[10.5px] border-border/80 text-muted-foreground hover:text-foreground cursor-pointer"
                              title="Đánh dấu đây là bạn để lọc việc vào danh sách nhiệm vụ chung"
                            >
                              Là tôi
                            </Button>
                          )}

                          {onUpdateMemberRole && (
                            <select
                              value={member.role}
                              onChange={(e) =>
                                onUpdateMemberRole(
                                  activity.id,
                                  member.id,
                                  e.target.value as GroupMemberRole
                                )
                              }
                              className="h-7 px-2 rounded-md border border-border/80 bg-background text-[11px] font-medium text-foreground"
                              aria-label="Vai trò thành viên"
                            >
                              <option value="leader">Trưởng nhóm</option>
                              <option value="member">Thành viên</option>
                              <option value="secretary">Thư ký</option>
                            </select>
                          )}

                          {onUpdateMember && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => startEditingMember(member)}
                              className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                              title="Chỉnh sửa thông tin thành viên"
                              aria-label="Chỉnh sửa thông tin thành viên"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          )}

                          {onRemoveMember && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => onRemoveMember(activity.id, member.id)}
                              className="h-7 w-7 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                              title="Xóa thành viên"
                              aria-label="Xóa thành viên"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 rounded-md border border-dashed border-border/70 text-center text-xs text-muted-foreground">
                  Chưa có thành viên nào — bấm nút + ở góc trên để thêm
                </div>
              )}
            </div>
          ) : (
            /* ================================================================
               TAB ĐẦU VIỆC & MỐC TIẾN ĐỘ (NHẬP NHANH 1 DÒNG + MULTI-ASSIGNEE)
            ================================================================ */
            <div className="space-y-3">
              {/* Tiêu đề mục + Chuyển chế độ Danh sách / Lịch + Lọc thành viên */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2 min-w-0">
                  <h4 className="text-sm font-semibold text-foreground truncate">
                    Đầu việc & Mốc tiến độ
                  </h4>
                  <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
                    {filteredTasks.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isGroupMode && members.length > 0 && (
                    <Popover open={filterMenuOpen} onOpenChange={setFilterMenuOpen}>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer max-w-[160px]",
                            memberFilterId !== "ALL"
                              ? "border-primary bg-primary/10 text-primary font-semibold"
                              : "border-border/80 bg-background text-muted-foreground hover:text-foreground hover:bg-muted"
                          )}
                          title="Lọc đầu việc theo thành viên"
                        >
                          <Filter className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{activeFilterLabel}</span>
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        align="end"
                        className="w-56 p-1.5 rounded-lg border border-border/80 bg-card shadow-lg space-y-0.5 z-50"
                      >
                        {[
                          { id: "ALL", label: "Tất cả đầu việc" },
                          ...(currentUserMember ? [{ id: "MINE", label: "Của tôi" }] : []),
                          ...members
                            .filter((m) => !m.isCurrentUser)
                            .map((m) => ({ id: m.id, label: m.name })),
                          { id: "UNASSIGNED", label: "Chưa phân công" },
                        ].map((opt) => {
                          const active = memberFilterId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setMemberFilterId(opt.id);
                                setFilterMenuOpen(false);
                              }}
                              className={cn(
                                "w-full px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer text-left",
                                active
                                  ? "bg-primary/12 text-primary font-semibold"
                                  : "hover:bg-muted text-foreground/85"
                              )}
                            >
                              <span className="truncate">{opt.label}</span>
                              {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </PopoverContent>
                    </Popover>
                  )}

                  {/* Nút chuyển chế độ xem: Danh sách (List) / Lịch (Calendar) */}
                  <div
                    className="inline-flex items-center p-0.5 rounded-md bg-muted/60 border border-border/80 h-8 shrink-0"
                    role="group"
                    aria-label="Chế độ hiển thị đầu việc"
                  >
                    <button
                      type="button"
                      onClick={() => setTaskViewMode("list")}
                      className={cn(
                        "h-7 w-7 rounded-sm inline-flex items-center justify-center transition-colors cursor-pointer",
                        taskViewMode === "list"
                          ? "bg-[#7D39EB] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                      title="Xem theo danh sách"
                      aria-label="Xem theo danh sách"
                      aria-pressed={taskViewMode === "list"}
                    >
                      <List className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={switchToCalendarView}
                      className={cn(
                        "h-7 w-7 rounded-sm inline-flex items-center justify-center transition-colors cursor-pointer",
                        taskViewMode === "calendar"
                          ? "bg-[#7D39EB] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                      title="Xem theo lịch"
                      aria-label="Xem theo lịch"
                      aria-pressed={taskViewMode === "calendar"}
                    >
                      <CalendarDays className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Thanh nhập nhanh 1 dòng luôn hiện sẵn (1 bước gõ -> Enter) */}
              <form onSubmit={handleCreateTask} className="space-y-2">
                <div className="flex items-center gap-1.5 w-full">
                  <Input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Thêm đầu việc mới rồi nhấn Enter..."
                    className="h-9 text-xs rounded-md flex-1 min-w-0 bg-background"
                  />

                  {isGroupMode && members.length > 0 && (
                    <ExternalMultiAssigneePicker
                      members={members}
                      selectedIds={taskAssigneeIds}
                      onChange={setTaskAssigneeIds}
                      emptyLabel="Giao"
                      title="Giao cho 1 hoặc nhiều thành viên"
                    />
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setShowQuickDeadline((v) => !v)}
                    className={cn(
                      "h-9 w-9 rounded-md border-border/80 shrink-0 cursor-pointer",
                      taskDeadline || showQuickDeadline
                        ? "border-primary text-primary bg-primary/10"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    title="Chọn hạn chót"
                    aria-label="Chọn hạn chót"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setShowQuickDetails((v) => !v)}
                    className={cn(
                      "h-9 w-9 rounded-md border-border/80 shrink-0 cursor-pointer",
                      showQuickDetails || taskMilestone || taskMaterialUrl || taskSubmissionUrl
                        ? "border-primary text-primary bg-primary/10"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    title="Tùy chọn chi tiết (Mốc, Ưu tiên, Tài liệu, Nộp bài)"
                    aria-label="Tùy chọn chi tiết"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </Button>

                  <Button
                    type="submit"
                    size="icon"
                    disabled={!taskTitle.trim() || submittingTask}
                    className="h-9 w-9 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] shrink-0 cursor-pointer"
                    title="Thêm đầu việc"
                    aria-label="Thêm đầu việc"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                  </Button>
                </div>

                {/* Chọn hạn chót mở gọn khi bấm icon Lịch */}
                <AnimatePresence initial={false}>
                  {showQuickDeadline && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                      className="pl-3 border-l-2 border-primary py-1"
                    >
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <CalendarClock className="h-3.5 w-3.5" />
                          <span>Hạn chót đầu việc</span>
                        </Label>
                        <DateTimePicker
                          value={taskDeadline}
                          onChange={setTaskDeadline}
                          placeholder="Chọn ngày & giờ hạn chót"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Tùy chọn chi tiết mở rộng khi cần (Mốc, Ưu tiên, Link tài liệu, Link nộp bài) */}
                <AnimatePresence initial={false}>
                  {showQuickDetails && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className="pl-3 border-l-2 border-primary space-y-2.5 py-1"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5" />
                            <span>Giai đoạn / Mốc</span>
                          </Label>
                          <Input
                            value={taskMilestone}
                            onChange={(e) => setTaskMilestone(e.target.value)}
                            placeholder="VD: Đề cương, Vòng loại..."
                            className="h-9 rounded-md text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <Flag className="h-3.5 w-3.5" />
                            <span>Mức ưu tiên</span>
                          </Label>
                          <select
                            value={taskPriority}
                            onChange={(e) => setTaskPriority(e.target.value as StudyPriority)}
                            className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            {Object.entries(STUDY_PRIORITIES).map(([k, meta]) => (
                              <option key={k} value={k}>
                                {meta.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <Link2 className="h-3.5 w-3.5" />
                            <span>Link tài liệu</span>
                          </Label>
                          <Input
                            type="url"
                            value={taskMaterialUrl}
                            onChange={(e) => setTaskMaterialUrl(e.target.value)}
                            placeholder="https://..."
                            className="h-9 rounded-md text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Link nộp bài</span>
                          </Label>
                          <Input
                            type="url"
                            value={taskSubmissionUrl}
                            onChange={(e) => setTaskSubmissionUrl(e.target.value)}
                            placeholder="https://..."
                            className="h-9 rounded-md text-xs"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>

              {/* Hiển thị đầu việc theo Danh sách hoặc theo Lịch */}
              {(() => {
                const renderTaskItem = (task: ExternalActivityTask) => {
                  const isDone = task.status === "done";
                  const dateKey = getTaskDateKey(task.deadline);
                  const isOverdue = !isDone && Boolean(dateKey && dateKey < todayStr);
                  const taskAssignIds = getAssigneeIds(task);

                  return (
                    <div
                      key={task.id}
                      className={cn(
                        "px-2.5 py-2 rounded-md border flex items-center justify-between gap-2 transition-colors",
                        isDone
                          ? "bg-muted/20 border-border/40 opacity-75"
                          : isOverdue
                          ? "bg-rose-500/5 border-rose-500/30"
                          : "bg-card border-border/70"
                      )}
                    >
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <AnimatedCheckbox
                          checked={isDone}
                          onClick={async () => {
                            await onToggleTask(activity.id, task.id);
                            if (!isDone && doneCount + 1 === tasks.length && tasks.length > 0) {
                              celebrateMilestone();
                              toast.success(`Hoàn thành 100% đầu việc [${activity.code}]`);
                            }
                          }}
                          tone="violet"
                          title={isDone ? "Đánh dấu chưa xong" : "Hoàn thành"}
                          className="-mt-0.5"
                        />

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {task.milestone && (
                              <span className="px-1.5 py-0.5 rounded-xs bg-muted text-muted-foreground font-mono text-[10px] font-semibold shrink-0">
                                {task.milestone}
                              </span>
                            )}
                            <span
                              className={cn(
                                "text-xs font-semibold truncate",
                                isDone ? "line-through text-muted-foreground" : "text-foreground"
                              )}
                            >
                              {task.title}
                            </span>
                          </div>

                          <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-[10.5px] font-mono tabular-nums text-muted-foreground">
                            {task.deadline && (
                              <span
                                className={
                                  isOverdue
                                    ? "text-rose-600 dark:text-rose-400 font-medium"
                                    : ""
                                }
                              >
                                {formatDeadlineVi(task.deadline)}
                              </span>
                            )}
                            {task.materialUrl && (
                              <a
                                href={task.materialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline"
                              >
                                Tài liệu
                              </a>
                            )}
                            {task.submissionUrl && (
                              <a
                                href={task.submissionUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline"
                              >
                                Nộp bài
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {isGroupMode && members.length > 0 && onAssignTask && (
                          <ExternalMultiAssigneePicker
                            members={members}
                            selectedIds={taskAssignIds}
                            onChange={(ids) => onAssignTask(activity.id, task.id, ids)}
                            emptyLabel="Giao"
                            size="sm"
                            title="Người phụ trách đầu việc"
                          />
                        )}

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => onDeleteTask(activity.id, task.id)}
                          className="h-7 w-7 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 shrink-0 cursor-pointer"
                          title="Xóa đầu việc"
                          aria-label="Xóa đầu việc"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                };

                if (taskViewMode === "calendar") {
                  const monthLabel = `Tháng ${String(calendarMonth.getMonth() + 1).padStart(
                    2,
                    "0"
                  )} / ${calendarMonth.getFullYear()}`;
                  const selectedDateDisplay = selectedCalendarDate
                    ? selectedCalendarDate.split("-").reverse().join("/")
                    : null;

                  return (
                    <div className="space-y-3">
                      {/* Khung lịch tháng chuẩn LEVRN */}
                      <div className="rounded-lg border border-border/80 bg-background/60 p-2.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold font-mono tabular-nums text-foreground">
                            {monthLabel}
                          </span>

                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const now = new Date();
                                setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                                setSelectedCalendarDate(todayStr);
                              }}
                              className="h-7 px-2 rounded-md border-border/80 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              Hôm nay
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => {
                                setCalendarMonth(
                                  (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                                );
                                setSelectedCalendarDate(null);
                              }}
                              className="h-7 w-7 rounded-md border-border/80 bg-background hover:bg-muted cursor-pointer"
                              title="Tháng trước"
                              aria-label="Tháng trước"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => {
                                setCalendarMonth(
                                  (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                                );
                                setSelectedCalendarDate(null);
                              }}
                              className="h-7 w-7 rounded-md border-border/80 bg-background hover:bg-muted cursor-pointer"
                              title="Tháng sau"
                              aria-label="Tháng sau"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>

                        <div className="grid grid-cols-7 gap-1">
                          {WEEKDAY_LABELS.map((day) => (
                            <div
                              key={day}
                              className="text-center text-[10px] font-mono font-medium text-muted-foreground py-1"
                            >
                              {day}
                            </div>
                          ))}

                          {calendarCells.map((cell) => {
                            const dayTasks = tasksByDateMap.get(cell.dateKey) || [];
                            const isSelected = selectedCalendarDate === cell.dateKey;
                            const isToday = cell.dateKey === todayStr;
                            const hasTasks = dayTasks.length > 0;
                            const allDone =
                              hasTasks && dayTasks.every((t) => t.status === "done");
                            const hasOverdue =
                              hasTasks &&
                              dayTasks.some(
                                (t) => t.status !== "done" && cell.dateKey < todayStr
                              );

                            return (
                              <button
                                key={cell.dateKey}
                                type="button"
                                onClick={() => {
                                  if (!cell.inCurrentMonth) {
                                    setCalendarMonth(
                                      new Date(
                                        cell.date.getFullYear(),
                                        cell.date.getMonth(),
                                        1
                                      )
                                    );
                                    setSelectedCalendarDate(hasTasks ? cell.dateKey : null);
                                  } else if (hasTasks) {
                                    setSelectedCalendarDate((prev) =>
                                      prev === cell.dateKey ? null : cell.dateKey
                                    );
                                  } else {
                                    setSelectedCalendarDate(null);
                                  }
                                }}
                                className={cn(
                                  "relative h-10 rounded-md border text-xs font-mono tabular-nums flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer",
                                  !cell.inCurrentMonth && "opacity-35",
                                  isSelected
                                    ? "bg-[#7D39EB] text-white border-[#7D39EB] font-semibold"
                                    : isToday
                                    ? "border-[#C6FF33] bg-[#C6FF33]/10 text-foreground font-semibold"
                                    : hasTasks
                                    ? "border-border/80 bg-card hover:bg-muted text-foreground font-medium"
                                    : "border-transparent hover:border-border/60 hover:bg-muted/50 text-muted-foreground"
                                )}
                                title={
                                  hasTasks
                                    ? `${dayTasks.length} đầu việc ngày ${cell.dateKey
                                        .split("-")
                                        .reverse()
                                        .join("/")}`
                                    : cell.dateKey.split("-").reverse().join("/")
                                }
                              >
                                <span className="leading-none">{cell.date.getDate()}</span>
                                {hasTasks && (
                                  <span className="flex items-center gap-0.5">
                                    <span
                                      className={cn(
                                        "h-1.5 w-1.5 rounded-xs",
                                        isSelected
                                          ? "bg-[#C6FF33]"
                                          : allDone
                                          ? "bg-emerald-500"
                                          : hasOverdue
                                          ? "bg-rose-500"
                                          : "bg-[#7D39EB]"
                                      )}
                                    />
                                    {dayTasks.length > 1 && (
                                      <span
                                        className={cn(
                                          "text-[9px] leading-none font-semibold",
                                          isSelected ? "text-white/90" : "text-muted-foreground"
                                        )}
                                      >
                                        {dayTasks.length}
                                      </span>
                                    )}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Chỉ hiển thị danh sách đầu việc khi click vào ngày có việc */}
                      {selectedCalendarDate && calendarVisibleTasks.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-muted-foreground">
                              Ngày {selectedDateDisplay} ·{" "}
                              <span className="font-mono tabular-nums">
                                {calendarVisibleTasks.length}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedCalendarDate(null)}
                              className="h-6 w-6 rounded-md border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground inline-flex items-center justify-center cursor-pointer"
                              title="Đóng danh sách ngày"
                              aria-label="Đóng danh sách ngày"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="space-y-1.5">
                            {calendarVisibleTasks.map(renderTaskItem)}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                return filteredTasks.length > 0 ? (
                  <div className="space-y-1.5">
                    {filteredTasks.map(renderTaskItem)}
                  </div>
                ) : (
                  <div className="py-6 rounded-md border border-dashed border-border/70 text-center text-xs text-muted-foreground">
                    {tasks.length === 0
                      ? "Gõ tên đầu việc vào ô phía trên rồi nhấn Enter để bắt đầu"
                      : "Không có đầu việc phù hợp với thành viên đang lọc"}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
