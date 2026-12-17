"use client";

import React, { useState } from "react";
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
  ExternalActivityTask,
  EXTERNAL_ACTIVITY_CATEGORIES,
  StudyPriority,
  STUDY_PRIORITIES,
} from "@/lib/types";
import {
  Pencil,
  X,
  Trash2,
  Plus,
  CheckCircle2,
  Circle,
  CalendarClock,
  UserCheck,
  Folder,
  ExternalLink,
  Flag,
  Layers,
  Link2,
  Type,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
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
}: ExternalActivityDetailDialogProps) {
  const [addingTask, setAddingTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskMilestone, setTaskMilestone] = useState("");
  const [taskDeadline, setTaskDeadline] = useState<string | undefined>(undefined);
  const [taskPriority, setTaskPriority] = useState<StudyPriority>("medium");
  const [taskMaterialUrl, setTaskMaterialUrl] = useState("");
  const [taskSubmissionUrl, setTaskSubmissionUrl] = useState("");
  const [submittingTask, setSubmittingTask] = useState(false);

  if (!activity) return null;

  const catMeta =
    EXTERNAL_ACTIVITY_CATEGORIES[activity.category] ||
    EXTERNAL_ACTIVITY_CATEGORIES.other;
  const tasks = activity.tasks || [];
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const todayStr = new Date().toISOString().slice(0, 10);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setSubmittingTask(true);
    const res = await onAddTask(activity.id, {
      title: taskTitle.trim(),
      milestone: taskMilestone.trim() || undefined,
      deadline: taskDeadline,
      priority: taskPriority,
      status: "todo",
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
      setAddingTask(false);
    }
  };

  const handleDelete = async () => {
    await onDeleteActivity(activity.id);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 rounded-lg border-border/80 bg-card overflow-hidden [&>button.absolute]:hidden">
        {/* Header 3 thành phần cùng hàng: Tiêu đề + Sửa (Pencil) + Đóng (X) theo Rule 1.10 & 1.12 */}
        <DialogHeader className="flex flex-row items-center justify-between gap-2 px-4 py-3 border-b border-border/70 space-y-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-14 h-5 inline-flex items-center justify-center rounded-xs text-[10px] font-mono font-bold text-white shrink-0 truncate"
              style={{ backgroundColor: catMeta.color }}
            >
              {activity.code}
            </span>
            <DialogTitle className="text-base font-semibold text-foreground tracking-tight truncate">
              {activity.name}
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
          {/* Thông tin tổng quan đồng cấp (Rule 1.9: không bọc box nền phụ) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-3 border-b border-border/60">
            <div>
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                <span>Phân loại</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-foreground">
                {catMeta.label}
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

          {/* Danh sách đầu việc / Mốc tiến độ */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h4 className="text-sm font-semibold text-foreground">
                  Đầu việc & Mốc tiến độ
                </h4>
                <span className="text-xs font-mono tabular-nums text-muted-foreground">
                  {tasks.length}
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
            {tasks.length > 0 ? (
              <div className="space-y-1.5">
                {tasks.map((task) => {
                  const isDone = task.status === "done";
                  const isOverdue =
                    !isDone && Boolean(task.deadline && task.deadline.slice(0, 10) < todayStr);
                  return (
                    <div
                      key={task.id}
                      className={cn(
                        "px-2.5 py-2 rounded-md border flex items-center justify-between gap-2 transition-colors",
                        isDone
                          ? "bg-muted/20 border-border/40 opacity-70"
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
                  );
                })}
              </div>
            ) : (
              <div className="py-6 rounded-md border border-dashed border-border/70 text-center text-xs text-muted-foreground">
                Chưa có đầu việc nào
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
