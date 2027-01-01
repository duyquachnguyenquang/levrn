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
import { DateTimePicker } from "@/components/plans/DateTimePicker";
import { ExternalMultiAssigneePicker } from "@/components/plans/ExternalMultiAssigneePicker";
import {
  GroupProject,
  GroupMember,
  GroupMemberRole,
  GroupTaskPriority,
  GroupTaskStatus,
} from "@/lib/types";
import {
  getAssigneeIds,
  resolveGroupCurrentUserMemberId,
} from "@/lib/externalActivityUtils";
import { useUserProfile } from "@/hooks/useUserProfile";
import {
  Users,
  Plus,
  Trash2,
  Folder,
  Flag,
  UserPlus,
  Award,
  ExternalLink,
  Pencil,
  X,
  FileText,
  CalendarClock,
  CheckCircle2,
  ListChecks,
  Calendar,
  SlidersHorizontal,
  Filter,
  Check,
  Crown,
  MessageCircle,
} from "lucide-react";
import { MarqueeText } from "@/components/ui/marquee-text";
import { cn, formatDeadlineVi } from "@/lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { EASE_OUT_EXPO, AnimatedCheckbox } from "@/components/ui/motion";
import { toast } from "sonner";

interface GroupDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: GroupProject | null;
  onEdit?: (group: GroupProject) => void;
  onAddMember: (groupId: string, memberData: Omit<GroupMember, "id">) => void;
  onAddMembers?: (groupId: string, membersData: Omit<GroupMember, "id">[]) => void;
  onUpdateMember?: (
    groupId: string,
    memberId: string,
    updates: { name?: string; studentId?: string; role?: GroupMemberRole }
  ) => void;
  onUpdateMemberRole?: (groupId: string, memberId: string, role: GroupMemberRole) => void;
  onSetCurrentUserMember?: (groupId: string, memberId: string) => void;
  onRemoveMember: (groupId: string, memberId: string) => void;
  onAddTask: (groupId: string, taskData: any) => void;
  onAssignTask?: (groupId: string, taskId: string, memberIds: string[]) => void;
  onUpdateTaskStatus: (groupId: string, taskId: string, status: GroupTaskStatus) => void;
  onDeleteTask: (groupId: string, taskId: string) => void;
  onUpdateGradeScore?: (groupId: string, score: number | null) => void;
}

interface MemberDraft {
  id: string;
  name: string;
  studentId: string;
  role: GroupMemberRole;
}

function createEmptyMemberDraft(): MemberDraft {
  return {
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    studentId: "",
    role: "member",
  };
}

export function GroupDetailDialog({
  open,
  onOpenChange,
  group,
  onEdit,
  onAddMember,
  onAddMembers,
  onUpdateMember,
  onUpdateMemberRole,
  onSetCurrentUserMember,
  onRemoveMember,
  onAddTask,
  onAssignTask,
  onUpdateTaskStatus,
  onDeleteTask,
  onUpdateGradeScore,
}: GroupDetailDialogProps) {
  const { profile } = useUserProfile();
  const [activeTab, setActiveTab] = useState<"tasks" | "members">("tasks");
  const [memberFilterId, setMemberFilterId] = useState<string>("ALL");
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);

  // Thanh nhập nhanh 1 dòng (Quick-Add) đồng bộ y hệt Hoạt động ngoài
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAssigneeIds, setTaskAssigneeIds] = useState<string[]>([]);
  const [taskDueDate, setTaskDueDate] = useState<string | undefined>(undefined);
  const [taskPriority, setTaskPriority] = useState<GroupTaskPriority>("medium");
  const [taskDesc, setTaskDesc] = useState("");
  const [showQuickDeadline, setShowQuickDeadline] = useState(false);
  const [showQuickDetails, setShowQuickDetails] = useState(false);
  const quickInputRef = useRef<HTMLInputElement | null>(null);

  // Sửa nhanh điểm số liên kết
  const [editingScore, setEditingScore] = useState(false);
  const [scoreInput, setScoreInput] = useState("");

  // Form thêm nhiều thành viên cùng lúc (Shift+Enter)
  const [memberDrafts, setMemberDrafts] = useState<MemberDraft[]>(() => [
    createEmptyMemberDraft(),
  ]);
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const nameInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const pendingFocusDraftIdRef = useRef<string | null>(null);

  // Chỉnh sửa nhanh tại chỗ (inline) thông tin thành viên (Tên, MSSV, Vai trò)
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editMemberName, setEditMemberName] = useState("");
  const [editMemberStudentId, setEditMemberStudentId] = useState("");
  const [editMemberRole, setEditMemberRole] = useState<GroupMemberRole>("member");

  const startEditingMember = (m: GroupMember) => {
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

  const saveEditingMember = async (groupId: string, memberId: string) => {
    if (!onUpdateMember || !editMemberName.trim()) return;
    await onUpdateMember(groupId, memberId, {
      name: editMemberName.trim(),
      studentId: editMemberStudentId.trim(),
      role: editMemberRole,
    });
    cancelEditingMember();
    toast.success("Đã cập nhật thông tin thành viên");
  };

  const myMemberId = useMemo(
    () => (group ? resolveGroupCurrentUserMemberId(group, profile) : undefined),
    [group, profile]
  );

  // Reset form & mặc định gán sẵn "Tôi" khi mở pop-up hoặc đổi nhóm
  useEffect(() => {
    if (!open || !group) return;
    setMemberFilterId("ALL");
    setTaskTitle("");
    setTaskDueDate(undefined);
    setTaskPriority("medium");
    setTaskDesc("");
    setShowQuickDeadline(false);
    setShowQuickDetails(false);
    setEditingScore(false);
    setScoreInput(
      group.gradeScore !== null && group.gradeScore !== undefined
        ? String(group.gradeScore)
        : ""
    );
    setTaskAssigneeIds(myMemberId ? [myMemberId] : []);
  }, [open, group?.id, myMemberId]);

  useEffect(() => {
    if (!pendingFocusDraftIdRef.current) return;
    const targetId = pendingFocusDraftIdRef.current;
    const el = nameInputRefs.current[targetId];
    if (el) {
      el.focus();
      pendingFocusDraftIdRef.current = null;
    }
  }, [memberDrafts, showAddMemberForm]);

  const membersWithSelfFlag = useMemo(() => {
    if (!group) return [];
    return (group.members || []).map((m) => ({
      ...m,
      isCurrentUser: Boolean(m.isCurrentUser || (myMemberId && m.id === myMemberId)),
    }));
  }, [group, myMemberId]);

  const tasks = group?.tasks || [];

  const filteredTasks = useMemo(() => {
    if (memberFilterId === "ALL") return tasks;
    if (memberFilterId === "ME") {
      if (!myMemberId) return [];
      return tasks.filter((t) => getAssigneeIds(t).includes(myMemberId));
    }
    if (memberFilterId === "UNASSIGNED") {
      return tasks.filter((t) => getAssigneeIds(t).length === 0);
    }
    return tasks.filter((t) => getAssigneeIds(t).includes(memberFilterId));
  }, [tasks, memberFilterId, myMemberId]);

  if (!group) return null;

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const todayStr = new Date().toISOString().slice(0, 10);

  const handleQuickAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    const validMembers = taskAssigneeIds
      .map((id) => membersWithSelfFlag.find((m) => m.id === id))
      .filter((m): m is (typeof membersWithSelfFlag)[number] => Boolean(m));

    await onAddTask(group.id, {
      title: taskTitle.trim(),
      description: taskDesc.trim() || undefined,
      assigneeMemberId: validMembers[0]?.id,
      assigneeName: validMembers[0]?.name,
      assigneeMemberIds:
        validMembers.length > 0 ? validMembers.map((m) => m.id) : undefined,
      assigneeNames:
        validMembers.length > 0 ? validMembers.map((m) => m.name) : undefined,
      status: "todo",
      priority: taskPriority,
      dueDate: taskDueDate || undefined,
    });

    setTaskTitle("");
    setTaskDesc("");
    setTaskDueDate(undefined);
    setShowQuickDeadline(false);
    setShowQuickDetails(false);
    setTimeout(() => quickInputRef.current?.focus(), 20);
  };

  const handleToggleAddMemberForm = () => {
    setShowAddMemberForm((prev) => {
      const next = !prev;
      if (next) {
        const freshDraft = createEmptyMemberDraft();
        setMemberDrafts([freshDraft]);
        pendingFocusDraftIdRef.current = freshDraft.id;
      }
      return next;
    });
  };

  const handleAppendDraftRow = (afterIndex?: number) => {
    const newDraft = createEmptyMemberDraft();
    pendingFocusDraftIdRef.current = newDraft.id;
    setMemberDrafts((prev) => {
      if (afterIndex === undefined || afterIndex >= prev.length - 1) {
        return [...prev, newDraft];
      }
      const copy = [...prev];
      copy.splice(afterIndex + 1, 0, newDraft);
      return copy;
    });
  };

  const handleSaveMembers = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = memberDrafts
      .map((d) => ({
        name: d.name.trim(),
        studentId: d.studentId.trim() || undefined,
        role: d.role,
      }))
      .filter((d) => d.name.length > 0);
    if (valid.length === 0) return;

    if (onAddMembers) {
      await onAddMembers(group.id, valid);
    } else {
      for (const m of valid) {
        await onAddMember(group.id, m);
      }
    }
    toast.success(`Đã thêm ${valid.length} thành viên`);
    setMemberDrafts([createEmptyMemberDraft()]);
    setShowAddMemberForm(false);
  };

  const activeFilterLabel =
    memberFilterId === "ALL"
      ? "Tất cả"
      : memberFilterId === "ME"
      ? "Của tôi"
      : memberFilterId === "UNASSIGNED"
      ? "Chưa giao"
      : membersWithSelfFlag.find((m) => m.id === memberFilterId)?.name || "Lọc";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-2xl p-0 rounded-lg border border-border/80 bg-card shadow-sm overflow-hidden [&>button.absolute]:hidden">
        {/* Header 3 thành phần cùng hàng chuẩn LEVRN */}
        <DialogHeader className="flex flex-row items-center justify-between gap-2 px-4 py-3 border-b border-border/70 space-y-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="inline-flex items-center justify-center shrink-0 w-14 h-5 rounded-xs font-mono font-semibold text-[11px] bg-[#7D39EB] text-white px-1 truncate">
              {group.subjectCode || "NHÓM"}
            </span>
            <DialogTitle className="text-base font-semibold text-foreground tracking-tight min-w-0 flex-1">
              <MarqueeText text={group.name} />
            </DialogTitle>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onEdit && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => onEdit(group)}
                className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                title="Chỉnh sửa thông tin nhóm"
                aria-label="Chỉnh sửa"
              >
                <Pencil className="h-4 w-4" />
              </Button>
            )}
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
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span>Đề tài</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-foreground truncate" title={group.topic}>
                {group.topic || "--"}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                <span>Hạn nộp</span>
              </div>
              <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-foreground">
                {formatDeadlineVi(group.deadline)}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>Điểm nhóm</span>
              </div>
              {editingScore && onUpdateGradeScore ? (
                <div className="mt-1 flex items-center gap-1">
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={scoreInput}
                    onChange={(e) => setScoreInput(e.target.value)}
                    className="h-7 w-16 px-2 text-xs font-mono"
                    autoFocus
                  />
                  <Button
                    type="button"
                    size="icon"
                    className="h-7 w-7 rounded-md bg-[#C6FF33] text-[#7D39EB]"
                    onClick={() => {
                      const val = scoreInput.trim() === "" ? null : Number(scoreInput);
                      onUpdateGradeScore(group.id, Number.isFinite(val as number) ? val : null);
                      setEditingScore(false);
                    }}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onUpdateGradeScore && setEditingScore(true)}
                  className="mt-1 text-sm font-mono tabular-nums font-semibold text-foreground hover:text-primary cursor-pointer text-left"
                  title="Bấm để cập nhật điểm nhóm"
                >
                  {group.gradeScore !== null && group.gradeScore !== undefined
                    ? `${group.gradeScore}/10`
                    : "--"}
                  {group.gradeWeight ? (
                    <span className="text-[11px] text-muted-foreground ml-1">
                      ({group.gradeWeight}%)
                    </span>
                  ) : null}
                </button>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Tiến độ</span>
              </div>
              <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-foreground">
                {doneCount}/{tasks.length} ({pct}%)
              </div>
            </div>
          </div>

          {/* Liên kết nhanh Drive / Chat / Repo */}
          {(group.driveUrl || group.chatUrl || group.repoUrl) && (
            <div className="flex flex-wrap items-center justify-end gap-1.5 pb-3 border-b border-border/60">
              {group.driveUrl && (
                <a
                  href={group.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-2.5 rounded-md border border-border/80 bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors"
                >
                  <Folder className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Drive</span>
                </a>
              )}
              {group.chatUrl && (
                <a
                  href={group.chatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-2.5 rounded-md border border-border/80 bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Nhóm chat</span>
                </a>
              )}
              {group.repoUrl && (
                <a
                  href={group.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-2.5 rounded-md border border-border/80 bg-background hover:bg-muted text-xs font-medium text-foreground inline-flex items-center gap-1.5 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Tài liệu</span>
                </a>
              )}
            </div>
          )}

          {/* Thanh chuyển Tab: Đầu việc | Thành viên */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center p-0.5 rounded-md bg-muted/60 border border-border/70">
              <button
                type="button"
                onClick={() => setActiveTab("tasks")}
                className={cn(
                  "px-3 h-8 rounded-sm text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors",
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
                  "px-3 h-8 rounded-sm text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                  activeTab === "members"
                    ? "bg-[#C6FF33] text-[#7D39EB] font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Thành viên</span>
                <span className="font-mono text-[10px] tabular-nums">
                  {membersWithSelfFlag.length}
                </span>
              </button>
            </div>

            {activeTab === "tasks" ? (
              <Popover open={filterMenuOpen} onOpenChange={setFilterMenuOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={cn(
                      "h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer gap-1.5",
                      memberFilterId !== "ALL"
                        ? "border-primary/50 bg-primary/10 text-foreground font-semibold"
                        : "border-border/80 bg-background text-muted-foreground"
                    )}
                  >
                    <Filter className="h-3.5 w-3.5" />
                    <span className="max-w-[110px] truncate">{activeFilterLabel}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="w-52 p-1.5 rounded-lg border border-border/80 bg-card shadow-lg space-y-0.5 z-50"
                >
                  {[
                    { id: "ALL", label: `Tất cả (${tasks.length})` },
                    ...(myMemberId
                      ? [
                          {
                            id: "ME",
                            label: `Của tôi (${
                              tasks.filter((t) => getAssigneeIds(t).includes(myMemberId)).length
                            })`,
                          },
                        ]
                      : []),
                    ...membersWithSelfFlag
                      .filter((m) => m.id !== myMemberId)
                      .map((m) => ({
                        id: m.id,
                        label: `${m.name} (${
                          tasks.filter((t) => getAssigneeIds(t).includes(m.id)).length
                        })`,
                      })),
                    {
                      id: "UNASSIGNED",
                      label: `Chưa giao (${
                        tasks.filter((t) => getAssigneeIds(t).length === 0).length
                      })`,
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setMemberFilterId(opt.id);
                        setFilterMenuOpen(false);
                      }}
                      className={cn(
                        "w-full px-2.5 py-1.5 rounded-md text-xs text-left flex items-center justify-between gap-2 cursor-pointer transition-colors",
                        memberFilterId === opt.id
                          ? "bg-[#C6FF33] text-[#7D39EB] font-semibold"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <span className="truncate">{opt.label}</span>
                      {memberFilterId === opt.id && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleToggleAddMemberForm}
                className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted cursor-pointer"
                title={showAddMemberForm ? "Đóng" : "Thêm thành viên"}
                aria-label="Thêm thành viên"
              >
                {showAddMemberForm ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              </Button>
            )}
          </div>

          {/* TAB 1: ĐẦU VIỆC (1-LINE QUICK ADD + DANH SÁCH GỌN) */}
          {activeTab === "tasks" && (
            <div className="space-y-3">
              {/* Thanh thêm nhanh 1 dòng */}
              <form onSubmit={handleQuickAddTask} className="space-y-2">
                <div className="flex items-center gap-1.5 w-full">
                  <Input
                    ref={quickInputRef}
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Thêm đầu việc mới rồi nhấn Enter..."
                    className="h-9 flex-1 min-w-0 text-xs rounded-md bg-background border-border/80"
                  />

                  <ExternalMultiAssigneePicker
                    members={membersWithSelfFlag}
                    selectedIds={taskAssigneeIds}
                    onChange={setTaskAssigneeIds}
                    emptyLabel="Giao"
                    size="md"
                    title="Chọn người phụ trách"
                  />

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setShowQuickDeadline((v) => !v)}
                    className={cn(
                      "h-9 w-9 rounded-md border-border/80 shrink-0 cursor-pointer",
                      taskDueDate || showQuickDeadline
                        ? "border-primary/60 bg-primary/10 text-primary"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    )}
                    title="Đặt hạn chót"
                    aria-label="Đặt hạn chót"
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
                      showQuickDetails || taskDesc
                        ? "border-primary/60 bg-primary/10 text-primary"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    )}
                    title="Ưu tiên & ghi chú"
                    aria-label="Ưu tiên và ghi chú"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </Button>

                  <Button
                    type="submit"
                    size="icon"
                    disabled={!taskTitle.trim()}
                    className="h-9 w-9 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] shrink-0 cursor-pointer"
                    title="Thêm đầu việc"
                    aria-label="Thêm đầu việc"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                  </Button>
                </div>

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
                          value={taskDueDate}
                          onChange={setTaskDueDate}
                          placeholder="Chọn ngày & giờ hạn chót"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence initial={false}>
                  {showQuickDetails && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className="pl-3 border-l-2 border-primary py-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
                    >
                      <div className="sm:col-span-4 space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <Flag className="h-3.5 w-3.5" />
                          <span>Mức ưu tiên</span>
                        </Label>
                        <select
                          value={taskPriority}
                          onChange={(e) => setTaskPriority(e.target.value as GroupTaskPriority)}
                          className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground"
                        >
                          <option value="low">Thấp</option>
                          <option value="medium">Bình thường</option>
                          <option value="high">Quan trọng</option>
                          <option value="urgent">Khẩn cấp</option>
                        </select>
                      </div>
                      <div className="sm:col-span-8 space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5" />
                          <span>Ghi chú ngắn</span>
                        </Label>
                        <Input
                          value={taskDesc}
                          onChange={(e) => setTaskDesc(e.target.value)}
                          placeholder="Yêu cầu cụ thể..."
                          className="h-9 rounded-md text-xs"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>

              {/* Danh sách đầu việc gọn */}
              {filteredTasks.length > 0 ? (
                <div className="space-y-1.5">
                  {filteredTasks.map((task) => {
                    const isDone = task.status === "done";
                    const isOverdue =
                      !isDone && Boolean(task.dueDate && task.dueDate.slice(0, 10) < todayStr);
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
                            : "bg-background border-border/70"
                        )}
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <div className="mt-0.5 shrink-0">
                            <AnimatedCheckbox
                              checked={isDone}
                              onClick={() =>
                                onUpdateTaskStatus(
                                  group.id,
                                  task.id,
                                  isDone ? "todo" : "done"
                                )
                              }
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div
                              className={cn(
                                "text-xs sm:text-sm font-medium leading-snug",
                                isDone
                                  ? "line-through text-muted-foreground"
                                  : "text-foreground"
                              )}
                            >
                              {task.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] font-mono tabular-nums text-muted-foreground">
                              {task.dueDate && (
                                <span className={cn(isOverdue && "text-rose-500 font-medium")}>
                                  {formatDeadlineVi(task.dueDate)}
                                </span>
                              )}
                              {task.description && (
                                <span className="font-sans truncate max-w-[220px]">
                                  · {task.description}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {onAssignTask && (
                            <ExternalMultiAssigneePicker
                              members={membersWithSelfFlag}
                              selectedIds={taskAssignIds}
                              onChange={(nextIds) => onAssignTask(group.id, task.id, nextIds)}
                              emptyLabel="Giao"
                              size="sm"
                              title="Đổi người phụ trách"
                            />
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => onDeleteTask(group.id, task.id)}
                            className="h-7 w-7 rounded-md text-muted-foreground hover:text-destructive cursor-pointer"
                            title="Xóa đầu việc"
                            aria-label="Xóa đầu việc"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-muted-foreground rounded-md border border-dashed border-border/70">
                  {tasks.length === 0
                    ? "Chưa có đầu việc nào — gõ tên đầu việc phía trên rồi nhấn Enter"
                    : "Không có đầu việc nào khớp bộ lọc"}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: THÀNH VIÊN */}
          {activeTab === "members" && (
            <div className="space-y-3">
              {showAddMemberForm && (
                <form
                  onSubmit={handleSaveMembers}
                  className="p-3 rounded-md border border-border/80 bg-muted/20 space-y-2.5"
                >
                  <div className="space-y-2">
                    {memberDrafts.map((draft, idx) => (
                      <div key={draft.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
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
                              handleAppendDraftRow(idx);
                            }
                          }}
                          placeholder="Họ và tên (Shift+Enter thêm dòng)"
                          className="sm:col-span-5 h-9 rounded-md text-xs bg-background"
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
                          className="sm:col-span-4 h-9 rounded-md text-xs bg-background"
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
                          className="sm:col-span-3 h-9 px-2 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground"
                        >
                          <option value="member">Thành viên</option>
                          <option value="leader">Trưởng nhóm</option>
                          <option value="secretary">Thư ký</option>
                        </select>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleAppendDraftRow()}
                      className="h-8 px-2.5 rounded-md text-xs cursor-pointer gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Thêm dòng</span>
                    </Button>
                    <div className="flex items-center gap-1.5">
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
                        className="h-8 px-3 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
                      >
                        Lưu thành viên
                      </Button>
                    </div>
                  </div>
                </form>
              )}

              <div className="space-y-1.5">
                {membersWithSelfFlag.map((m) => {
                  const assignedTasks = tasks.filter((t) =>
                    getAssigneeIds(t).includes(m.id)
                  );
                  const doneTasks = assignedTasks.filter((t) => t.status === "done").length;
                  const isEditingThis = editingMemberId === m.id;

                  if (isEditingThis) {
                    return (
                      <form
                        key={m.id}
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveEditingMember(group.id, m.id);
                        }}
                        className="p-2.5 rounded-md border border-primary/50 bg-muted/20 space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <Input
                            value={editMemberName}
                            onChange={(e) => setEditMemberName(e.target.value)}
                            placeholder="Họ và tên"
                            className="sm:col-span-5 h-8 rounded-md text-xs bg-background"
                            autoFocus
                            required
                          />
                          <Input
                            value={editMemberStudentId}
                            onChange={(e) => setEditMemberStudentId(e.target.value)}
                            placeholder="MSSV / Liên hệ"
                            className="sm:col-span-4 h-8 rounded-md text-xs font-mono bg-background"
                          />
                          <select
                            value={editMemberRole}
                            onChange={(e) =>
                              setEditMemberRole(e.target.value as GroupMemberRole)
                            }
                            className="sm:col-span-3 h-8 px-2 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground"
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
                      key={m.id}
                      className="px-3 py-2.5 rounded-md border border-border/70 bg-background flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {m.role === "leader" && (
                            <Crown className="h-3.5 w-3.5 text-primary shrink-0" />
                          )}
                          <span className="text-xs sm:text-sm font-medium text-foreground truncate">
                            {m.name}
                          </span>
                          {m.isCurrentUser ? (
                            <span className="px-1.5 py-0.5 rounded-xs bg-[#C6FF33] text-[#7D39EB] font-mono text-[10px] font-semibold shrink-0">
                              Tôi
                            </span>
                          ) : (
                            onSetCurrentUserMember && (
                              <button
                                type="button"
                                onClick={() => onSetCurrentUserMember(group.id, m.id)}
                                className="px-1.5 py-0.5 rounded-xs border border-border/70 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                                title="Đánh dấu là Tôi"
                              >
                                Đặt là Tôi
                              </button>
                            )
                          )}
                          {m.studentId && (
                            <span className="text-[11px] font-mono text-muted-foreground truncate">
                              · {m.studentId}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono tabular-nums mt-0.5">
                          Phụ trách: {doneTasks}/{assignedTasks.length} đầu việc
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {onUpdateMemberRole && (
                          <select
                            value={m.role}
                            onChange={(e) =>
                              onUpdateMemberRole(
                                group.id,
                                m.id,
                                e.target.value as GroupMemberRole
                              )
                            }
                            className="h-8 px-2 rounded-md border border-border/80 bg-card text-xs text-foreground"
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
                            onClick={() => startEditingMember(m)}
                            className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                            title="Chỉnh sửa thông tin thành viên"
                            aria-label="Chỉnh sửa thông tin thành viên"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => onRemoveMember(group.id, m.id)}
                          className="h-8 w-8 rounded-md text-muted-foreground hover:text-destructive cursor-pointer"
                          title="Xóa thành viên"
                          aria-label="Xóa thành viên"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
