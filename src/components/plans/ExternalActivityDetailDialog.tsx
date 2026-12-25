"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DateTimePicker } from "./DateTimePicker";
import {
  ExternalActivity,
  ExternalActivityMember,
  ExternalActivityTask,
  EXTERNAL_ACTIVITY_CATEGORIES,
  GroupMemberRole,
  StudyPriority,
  STUDY_PRIORITIES,
} from "@/lib/types";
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
  Type,
  FileText,
  ChevronDown,
  ChevronRight,
  ListChecks,
  Calendar,
  Users,
  User,
  UserPlus,
  Crown,
} from "lucide-react";
import { cn } from "@/lib/utils";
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
  onAddSubtask?: (
    activityId: string,
    taskId: string,
    text: string,
    deadline?: string,
    assigneeMemberId?: string
  ) => Promise<{ success: boolean; error?: string }>;
  onToggleSubtask?: (
    activityId: string,
    taskId: string,
    subtaskId: string
  ) => Promise<void>;
  onDeleteSubtask?: (
    activityId: string,
    taskId: string,
    subtaskId: string
  ) => Promise<void>;
  // Quản lý thành viên & phân việc (cho chế độ Nhóm)
  onAddMembers?: (
    activityId: string,
    members: Omit<ExternalActivityMember, "id">[]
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
    memberId?: string
  ) => Promise<{ success: boolean }>;
  onAssignSubtask?: (
    activityId: string,
    taskId: string,
    subtaskId: string,
    memberId?: string
  ) => Promise<{ success: boolean }>;
  onSwitchToGroup?: (activityId: string) => Promise<{ success: boolean }>;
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

function formatDeadlineVi(val?: string): string {
  if (!val) return "--";
  const datePart = val.slice(0, 10);
  const parts = datePart.split("-");
  if (parts.length !== 3) return val;
  const timePart = val.includes("T") ? val.split("T")[1].slice(0, 5) : "";
  return `${parts[2]}/${parts[1]}/${parts[0]}${timePart && timePart !== "23:59" ? ` · ${timePart}` : ""}`;
}

export function ExternalActivityDetailDialog({
  open,
  onOpenChange,
  activity,
  onEditActivity,
  onDeleteActivity,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onAddMembers,
  onUpdateMemberRole,
  onSetCurrentUserMember,
  onRemoveMember,
  onAssignTask,
  onAssignSubtask,
  onSwitchToGroup,
}: ExternalActivityDetailDialogProps) {
  const [activeTab, setActiveTab] = useState<"tasks" | "members">("tasks");
  const [memberFilterId, setMemberFilterId] = useState<string>("ALL");

  // Form thêm đầu việc
  const [addingTask, setAddingTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskMilestone, setTaskMilestone] = useState("");
  const [taskDeadline, setTaskDeadline] = useState<string | undefined>(undefined);
  const [taskPriority, setTaskPriority] = useState<StudyPriority>("medium");
  const [taskAssigneeId, setTaskAssigneeId] = useState<string>("");
  const [taskMaterialUrl, setTaskMaterialUrl] = useState("");
  const [taskSubmissionUrl, setTaskSubmissionUrl] = useState("");
  const [submittingTask, setSubmittingTask] = useState(false);

  // State mở rộng sub-task theo từng đầu việc
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});
  const [subtaskDeadlines, setSubtaskDeadlines] = useState<Record<string, string>>({});
  const [subtaskAssignees, setSubtaskAssignees] = useState<Record<string, string>>({});
  const [showSubtaskDateInput, setShowSubtaskDateInput] = useState<Record<string, boolean>>({});

  // Form thêm nhiều thành viên cùng lúc (Shift+Enter)
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [memberDrafts, setMemberDrafts] = useState<MemberDraft[]>(() => [createMemberDraft()]);
  const nameInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const pendingFocusIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      setActiveTab("tasks");
      setMemberFilterId("ALL");
      setAddingTask(false);
      setShowAddMemberForm(false);
    }
  }, [open, activity?.id]);

  useEffect(() => {
    if (!pendingFocusIdRef.current) return;
    const el = nameInputRefs.current[pendingFocusIdRef.current];
    if (el) {
      el.focus();
      pendingFocusIdRef.current = null;
    }
  }, [memberDrafts, showAddMemberForm]);

  const isGroupMode = activity?.participationMode === "group";
  const members = useMemo(
    () => (Array.isArray(activity?.members) ? activity!.members! : []),
    [activity]
  );
  const currentUserMember = useMemo(
    () => members.find((m) => m.isCurrentUser),
    [members]
  );

  const tasks = useMemo(
    () => (Array.isArray(activity?.tasks) ? activity!.tasks : []),
    [activity]
  );

  const filteredTasks = useMemo(() => {
    if (!isGroupMode || memberFilterId === "ALL") return tasks;
    if (memberFilterId === "MINE") {
      if (!currentUserMember) return tasks.filter((t) => !t.assigneeMemberId);
      return tasks.filter(
        (t) =>
          t.assigneeMemberId === currentUserMember.id ||
          (t.subtasks || []).some((s) => s.assigneeMemberId === currentUserMember.id)
      );
    }
    if (memberFilterId === "UNASSIGNED") {
      return tasks.filter((t) => !t.assigneeMemberId);
    }
    return tasks.filter(
      (t) =>
        t.assigneeMemberId === memberFilterId ||
        (t.subtasks || []).some((s) => s.assigneeMemberId === memberFilterId)
    );
  }, [tasks, isGroupMode, memberFilterId, currentUserMember]);

  if (!activity) return null;

  const catMeta =
    EXTERNAL_ACTIVITY_CATEGORIES[activity.category] ||
    EXTERNAL_ACTIVITY_CATEGORIES.other;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const todayStr = new Date().toISOString().slice(0, 10);

  const toggleExpandTask = (taskId: string) => {
    setExpandedTaskIds((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const handleQuickAddSubtask = async (taskId: string) => {
    if (!onAddSubtask) return;
    const draft = (subtaskDrafts[taskId] || "").trim();
    if (!draft) return;
    const deadlineVal = subtaskDeadlines[taskId] || undefined;
    const assigneeId = isGroupMode ? subtaskAssignees[taskId] || undefined : undefined;
    const res = await onAddSubtask(activity.id, taskId, draft, deadlineVal, assigneeId);
    if (res.success) {
      setSubtaskDrafts((prev) => ({ ...prev, [taskId]: "" }));
      setSubtaskDeadlines((prev) => ({ ...prev, [taskId]: "" }));
      setSubtaskAssignees((prev) => ({ ...prev, [taskId]: "" }));
      setShowSubtaskDateInput((prev) => ({ ...prev, [taskId]: false }));
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setSubmittingTask(true);
    const assignee = isGroupMode
      ? members.find((m) => m.id === taskAssigneeId)
      : undefined;
    const res = await onAddTask(activity.id, {
      title: taskTitle.trim(),
      milestone: taskMilestone.trim() || undefined,
      deadline: taskDeadline,
      priority: taskPriority,
      status: "todo",
      assigneeMemberId: assignee?.id,
      assigneeName: assignee?.name,
      materialUrl: taskMaterialUrl.trim() || undefined,
      submissionUrl: taskSubmissionUrl.trim() || undefined,
    });
    setSubmittingTask(false);
    if (res.success) {
      setTaskTitle("");
      setTaskMilestone("");
      setTaskDeadline(undefined);
      setTaskPriority("medium");
      setTaskAssigneeId("");
      setTaskMaterialUrl("");
      setTaskSubmissionUrl("");
      setAddingTask(false);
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
        {/* Header 3 thành phần cùng hàng: Tiêu đề + Sửa (Pencil) + Xóa + Đóng (X) */}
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
                <span>Hạn tổng</span>
              </div>
              <div className="mt-1 text-sm font-mono tabular-nums font-semibold text-foreground">
                {formatDeadlineVi(activity.deadline)}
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
              {/* Form thêm nhiều thành viên cùng lúc */}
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
                        <div key={draft.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <div className="sm:col-span-5">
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
                              className="h-9 text-xs rounded-md"
                            />
                          </div>
                          <div className="sm:col-span-3">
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
                              className="h-9 text-xs rounded-md font-mono"
                            />
                          </div>
                          <div className="sm:col-span-3">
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
                              className="w-full h-9 px-2 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground"
                            >
                              <option value="member">Thành viên</option>
                              <option value="leader">Trưởng nhóm</option>
                              <option value="secretary">Thư ký</option>
                            </select>
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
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
                                className="h-8 w-8 rounded-md text-muted-foreground hover:text-rose-600 cursor-pointer"
                                title="Bỏ dòng"
                              >
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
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

              {/* Danh sách thành viên */}
              {members.length > 0 ? (
                <div className="space-y-1.5">
                  {members.map((member) => {
                    const assignedTasks = tasks.filter((t) => t.assigneeMemberId === member.id);
                    const assignedDone = assignedTasks.filter((t) => t.status === "done").length;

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
               TAB ĐẦU VIỆC & MỐC TIẾN ĐỘ (CẢ CÁ NHÂN & NHÓM)
            ================================================================ */
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <h4 className="text-sm font-semibold text-foreground">
                    Đầu việc & Mốc tiến độ
                  </h4>
                  <span className="text-xs font-mono tabular-nums text-muted-foreground">
                    {filteredTasks.length}
                  </span>
                </div>

                <Button
                  type="button"
                  variant={addingTask ? "outline" : "default"}
                  size="icon"
                  onClick={() => setAddingTask((v) => !v)}
                  className={cn(
                    "h-8 w-8 rounded-md cursor-pointer",
                    addingTask
                      ? "border-border/80"
                      : "bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33]"
                  )}
                  title="Thêm đầu việc / mốc mới"
                  aria-label="Thêm đầu việc"
                >
                  {addingTask ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </Button>
              </div>

              {/* Thanh lọc nhanh theo thành viên (chế độ Nhóm) */}
              {isGroupMode && members.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {[
                    { id: "ALL", label: "Tất cả" },
                    ...(currentUserMember ? [{ id: "MINE", label: "Của tôi" }] : []),
                    ...members
                      .filter((m) => !m.isCurrentUser)
                      .map((m) => ({ id: m.id, label: m.name })),
                    { id: "UNASSIGNED", label: "Chưa giao" },
                  ].map((chip) => {
                    const active = memberFilterId === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setMemberFilterId(chip.id)}
                        className={cn(
                          "px-2.5 h-7 rounded-md text-[11px] font-medium border transition-colors shrink-0 cursor-pointer",
                          active
                            ? "bg-primary/12 border-primary text-primary font-semibold"
                            : "bg-background border-border/70 text-muted-foreground hover:text-foreground hover:bg-muted"
                        )}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Form inline thêm đầu việc mới */}
              <AnimatePresence initial={false}>
                {addingTask && (
                  <motion.form
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    onSubmit={handleCreateTask}
                    className="pl-3 border-l-2 border-primary space-y-2.5 py-1"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-8 space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <Type className="h-3.5 w-3.5" />
                          <span>Tên đầu việc</span>
                        </Label>
                        <Input
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          placeholder="VD: Nộp đề cương chi tiết, Thu thập 200 phiếu khảo sát..."
                          className="h-9 rounded-md text-xs"
                          required
                        />
                      </div>
                      <div className="sm:col-span-4 space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5" />
                          <span>Giai đoạn / Mốc</span>
                        </Label>
                        <Input
                          value={taskMilestone}
                          onChange={(e) => setTaskMilestone(e.target.value)}
                          placeholder="VD: Vòng loại"
                          className="h-9 rounded-md text-xs"
                        />
                      </div>
                    </div>

                    <div className={cn("grid grid-cols-1 gap-2.5", isGroupMode ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <CalendarClock className="h-3.5 w-3.5" />
                          <span>Hạn chót</span>
                        </Label>
                        <DateTimePicker
                          value={taskDeadline}
                          onChange={setTaskDeadline}
                          placeholder="Chọn hạn đầu việc"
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
                          className="w-full h-10 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {Object.entries(STUDY_PRIORITIES).map(([k, meta]) => (
                            <option key={k} value={k}>
                              {meta.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      {isGroupMode && (
                        <div className="space-y-1">
                          <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5" />
                            <span>Người phụ trách</span>
                          </Label>
                          <select
                            value={taskAssigneeId}
                            onChange={(e) => setTaskAssigneeId(e.target.value)}
                            className="w-full h-10 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <option value="">Chưa phân công</option>
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}{m.isCurrentUser ? " (Tôi)" : ""}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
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

                    <div className="flex justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setAddingTask(false)}
                        className="h-8 px-3 rounded-md text-xs cursor-pointer"
                      >
                        Hủy
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        disabled={submittingTask}
                        className="h-8 px-3 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
                      >
                        {submittingTask ? "Đang thêm..." : "Thêm"}
                      </Button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Danh sách các đầu việc */}
              {filteredTasks.length > 0 ? (
                <div className="space-y-1.5">
                  {filteredTasks.map((task) => {
                    const isDone = task.status === "done";
                    const isOverdue =
                      !isDone && Boolean(task.deadline && task.deadline.slice(0, 10) < todayStr);
                    const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
                    const subDoneCount = subtasks.filter((s) => s.done).length;
                    const isExpanded = Boolean(expandedTaskIds[task.id]);

                    return (
                      <div
                        key={task.id}
                        className={cn(
                          "rounded-md border transition-colors overflow-hidden",
                          isDone
                            ? "bg-muted/20 border-border/40 opacity-75"
                            : isOverdue
                            ? "bg-rose-500/5 border-rose-500/30"
                            : "bg-card border-border/70"
                        )}
                      >
                        <div className="px-2.5 py-2 flex items-center justify-between gap-2">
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
                                <button
                                  type="button"
                                  onClick={() => toggleExpandTask(task.id)}
                                  className={cn(
                                    "text-xs font-semibold truncate text-left hover:text-primary transition-colors cursor-pointer",
                                    isDone ? "line-through text-muted-foreground" : "text-foreground"
                                  )}
                                  title="Bấm để mở rộng / thêm sub-task"
                                >
                                  {task.title}
                                </button>
                                {subtasks.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => toggleExpandTask(task.id)}
                                    className="px-1.5 py-0.5 rounded-xs bg-muted/80 border border-border/70 text-[10px] font-mono tabular-nums text-muted-foreground hover:text-foreground inline-flex items-center gap-1 shrink-0 cursor-pointer"
                                    title={`${subDoneCount}/${subtasks.length} sub-task đã xong`}
                                  >
                                    <ListChecks className="h-3 w-3" />
                                    <span>
                                      {subDoneCount}/{subtasks.length}
                                    </span>
                                  </button>
                                )}
                              </div>

                              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-[10.5px] font-mono tabular-nums text-muted-foreground">
                                {task.deadline && (
                                  <span className={isOverdue ? "text-rose-600 dark:text-rose-400 font-medium" : ""}>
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
                            {/* Đổi nhanh người phụ trách trực tiếp trên dòng Đầu việc */}
                            {isGroupMode && members.length > 0 && onAssignTask && (
                              <select
                                value={task.assigneeMemberId || ""}
                                onChange={(e) =>
                                  onAssignTask(activity.id, task.id, e.target.value || undefined)
                                }
                                className="h-7 max-w-[112px] px-1.5 rounded-md border border-border/70 bg-background text-[10.5px] font-medium text-foreground truncate cursor-pointer"
                                title="Người phụ trách đầu việc"
                                aria-label="Người phụ trách đầu việc"
                              >
                                <option value="">Chưa giao</option>
                                {members.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name}{m.isCurrentUser ? " (Tôi)" : ""}
                                  </option>
                                ))}
                              </select>
                            )}

                            {onAddSubtask && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => toggleExpandTask(task.id)}
                                className={cn(
                                  "h-7 w-7 rounded-md shrink-0 cursor-pointer",
                                  isExpanded
                                    ? "bg-primary/10 text-primary"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                                )}
                                title={isExpanded ? "Thu gọn sub-task" : "Mở rộng / Thêm sub-task"}
                                aria-label="Mở rộng sub-task"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                              </Button>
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

                        {/* Khu vực Sub-task con mở rộng */}
                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                              className="border-t border-border/50 bg-muted/20 px-3 py-2 pl-8 space-y-1.5"
                            >
                              {subtasks.length > 0 && (
                                <div className="space-y-1">
                                  {subtasks.map((sub) => {
                                    const subOverdue =
                                      !sub.done &&
                                      Boolean(sub.deadline && sub.deadline.slice(0, 10) < todayStr);
                                    return (
                                      <div
                                        key={sub.id}
                                        className="flex items-center justify-between gap-2 py-1 px-2 rounded-sm bg-card/80 border border-border/50"
                                      >
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          <AnimatedCheckbox
                                            checked={sub.done}
                                            onClick={async () => {
                                              if (!onToggleSubtask) return;
                                              const willCompleteParent =
                                                !sub.done &&
                                                !isDone &&
                                                subDoneCount + 1 === subtasks.length;
                                              await onToggleSubtask(activity.id, task.id, sub.id);
                                              if (
                                                willCompleteParent &&
                                                doneCount + 1 === tasks.length &&
                                                tasks.length > 0
                                              ) {
                                                celebrateMilestone();
                                                toast.success(
                                                  `Hoàn thành 100% đầu việc [${activity.code}]`
                                                );
                                              }
                                            }}
                                            tone="violet"
                                            title={sub.done ? "Đánh dấu chưa xong" : "Hoàn thành sub-task"}
                                          />
                                          <span
                                            className={cn(
                                              "text-xs truncate",
                                              sub.done
                                                ? "line-through text-muted-foreground"
                                                : "text-foreground"
                                            )}
                                          >
                                            {sub.text}
                                          </span>
                                          {sub.deadline && (
                                            <span
                                              className={cn(
                                                "text-[10px] font-mono tabular-nums shrink-0",
                                                subOverdue
                                                  ? "text-rose-500 font-semibold"
                                                  : "text-muted-foreground"
                                              )}
                                            >
                                              {formatDeadlineVi(sub.deadline)}
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                          {isGroupMode && members.length > 0 && onAssignSubtask && (
                                            <select
                                              value={sub.assigneeMemberId || ""}
                                              onChange={(e) =>
                                                onAssignSubtask(
                                                  activity.id,
                                                  task.id,
                                                  sub.id,
                                                  e.target.value || undefined
                                                )
                                              }
                                              className="h-6 max-w-[100px] px-1 rounded-sm border border-border/70 bg-background text-[10px] text-foreground truncate cursor-pointer"
                                              title="Người phụ trách sub-task"
                                              aria-label="Người phụ trách sub-task"
                                            >
                                              <option value="">Theo cha</option>
                                              {members.map((m) => (
                                                <option key={m.id} value={m.id}>
                                                  {m.name}{m.isCurrentUser ? " (Tôi)" : ""}
                                                </option>
                                              ))}
                                            </select>
                                          )}

                                          {onDeleteSubtask && (
                                            <button
                                              type="button"
                                              onClick={() => onDeleteSubtask(activity.id, task.id, sub.id)}
                                              className="h-6 w-6 rounded-sm inline-flex items-center justify-center text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 shrink-0 cursor-pointer"
                                              title="Xóa sub-task"
                                              aria-label="Xóa sub-task"
                                            >
                                              <X className="h-3 w-3" />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Nhập nhanh 1 dòng sub-task (Enter để thêm) + hạn + người phụ trách */}
                              {onAddSubtask && (
                                <div className="flex items-center gap-1.5 pt-0.5 flex-wrap sm:flex-nowrap">
                                  <Input
                                    value={subtaskDrafts[task.id] || ""}
                                    onChange={(e) =>
                                      setSubtaskDrafts((prev) => ({
                                        ...prev,
                                        [task.id]: e.target.value,
                                      }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleQuickAddSubtask(task.id);
                                      }
                                    }}
                                    placeholder="Thêm sub-task rồi nhấn Enter..."
                                    className="h-8 text-xs rounded-md flex-1 min-w-[140px] bg-background"
                                  />
                                  {isGroupMode && members.length > 0 && (
                                    <select
                                      value={subtaskAssignees[task.id] || ""}
                                      onChange={(e) =>
                                        setSubtaskAssignees((prev) => ({
                                          ...prev,
                                          [task.id]: e.target.value,
                                        }))
                                      }
                                      className="h-8 max-w-[110px] px-1.5 rounded-md border border-border/80 bg-background text-[11px] text-foreground shrink-0"
                                      title="Giao sub-task cho thành viên"
                                    >
                                      <option value="">Theo cha</option>
                                      {members.map((m) => (
                                        <option key={m.id} value={m.id}>
                                          {m.name}{m.isCurrentUser ? " (Tôi)" : ""}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                  {showSubtaskDateInput[task.id] && (
                                    <Input
                                      type="date"
                                      value={subtaskDeadlines[task.id] || ""}
                                      onChange={(e) =>
                                        setSubtaskDeadlines((prev) => ({
                                          ...prev,
                                          [task.id]: e.target.value,
                                        }))
                                      }
                                      className="h-8 w-[126px] text-[11px] font-mono rounded-md bg-background shrink-0"
                                      title="Hạn chót sub-task (tuỳ chọn)"
                                    />
                                  )}
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    onClick={() =>
                                      setShowSubtaskDateInput((prev) => ({
                                        ...prev,
                                        [task.id]: !prev[task.id],
                                      }))
                                    }
                                    className={cn(
                                      "h-8 w-8 rounded-md border-border/80 shrink-0 cursor-pointer",
                                      subtaskDeadlines[task.id]
                                        ? "border-primary text-primary bg-primary/10"
                                        : "text-muted-foreground hover:text-foreground"
                                    )}
                                    title="Gắn hạn chót cho sub-task (tuỳ chọn)"
                                    aria-label="Gắn hạn chót"
                                  >
                                    <Calendar className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    size="icon"
                                    onClick={() => handleQuickAddSubtask(task.id)}
                                    disabled={!(subtaskDrafts[task.id] || "").trim()}
                                    className="h-8 w-8 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] shrink-0 cursor-pointer"
                                    title="Thêm sub-task"
                                    aria-label="Thêm sub-task"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 rounded-md border border-dashed border-border/70 text-center text-xs text-muted-foreground">
                  {tasks.length === 0
                    ? "Chưa có đầu việc nào"
                    : "Không có đầu việc phù hợp với thành viên đang lọc"}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
