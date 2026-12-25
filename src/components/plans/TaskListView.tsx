"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Pencil,
  Trash2,
  Folder,
  UploadCloud,
  FolderArchive,
  ExternalLink,
  ArrowRight,
  AlertTriangle,
  Play,
  ChevronDown,
  ChevronRight,
  ListChecks,
  Plus,
  X,
  Calendar,
} from "lucide-react";
import {
  StudyTask,
  Subject,
  GroupProject,
  ExternalActivity,
  ExternalSubtaskItem,
  TaskMaterialItem,
  StudyPriority,
  normalizeStudyClassification,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MarqueeText } from "@/components/ui/marquee-text";
import { AnimatedCheckbox } from "@/components/ui/motion";
import { cn } from "@/lib/utils";

export interface UnifiedPlanTask {
  id: string;
  source: "personal" | "group" | "external";
  title: string;
  code: string;
  codeTooltip?: string;
  categoryLabel: string;
  shortCategoryLabel: string;
  deadline?: string;
  date?: string;
  durationMinutes?: number;
  priority?: StudyPriority;
  completed: boolean;
  materials?: TaskMaterialItem[];
  submissionUrl?: string;
  subtasks?: ExternalSubtaskItem[];
  milestone?: string;
  assigneeName?: string;
  // Context links
  personalTask?: StudyTask;
  groupId?: string;
  groupProject?: GroupProject;
  activityId?: string;
  externalActivity?: ExternalActivity;
}

interface TaskListViewProps {
  items: UnifiedPlanTask[];
  subjects: Subject[];
  onToggleComplete: (item: UnifiedPlanTask) => void;
  onOpenItem: (item: UnifiedPlanTask) => void;
  onDeleteItem: (item: UnifiedPlanTask) => void;
  onToggleExternalSubtask?: (
    activityId: string,
    taskId: string,
    subtaskId: string
  ) => Promise<void>;
  onAddExternalSubtask?: (
    activityId: string,
    taskId: string,
    text: string,
    deadline?: string
  ) => Promise<{ success: boolean; error?: string }>;
  onDeleteExternalSubtask?: (
    activityId: string,
    taskId: string,
    subtaskId: string
  ) => Promise<void>;
}

/**
 * Tách hạn chót thành Ngày (dd/mm/yyyy) và Giờ (hh:mm).
 * Nếu là cả ngày (chỉ có YYYY-MM-DD hoặc giờ 23:59) thì ô Giờ trả về chuỗi rỗng.
 */
function parseDeadlineDateTime(deadline?: string): { dateText: string; timeText: string } {
  if (!deadline) return { dateText: "", timeText: "" };
  const trimmed = deadline.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [y, m, d] = trimmed.split("-");
    return { dateText: `${d}/${m}/${y}`, timeText: "" };
  }

  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) {
    return { dateText: trimmed, timeText: "" };
  }

  const dd = String(parsed.getDate()).padStart(2, "0");
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const yyyy = parsed.getFullYear();
  const hh = parsed.getHours();
  const mi = parsed.getMinutes();

  const isAllDay = hh === 23 && mi === 59;
  return {
    dateText: `${dd}/${mm}/${yyyy}`,
    timeText: isAllDay
      ? ""
      : `${String(hh).padStart(2, "0")}:${String(mi).padStart(2, "0")}`,
  };
}

function formatShortDate(val?: string): string {
  if (!val) return "";
  const parts = val.slice(0, 10).split("-");
  if (parts.length !== 3) return val;
  return `${parts[2]}/${parts[1]}`;
}

function checkItemOverdue(item: UnifiedPlanTask, nowTs: number, todayStr: string): boolean {
  if (item.completed) return false;
  if (item.deadline) {
    const trimmed = item.deadline.trim();
    let ts: number;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, d] = trimmed.split("-").map(Number);
      ts = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
    } else {
      ts = new Date(trimmed).getTime();
    }
    return !isNaN(ts) && ts < nowTs;
  }
  if (item.date && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
    return item.date < todayStr;
  }
  return false;
}

export function TaskListView({
  items,
  onToggleComplete,
  onOpenItem,
  onDeleteItem,
  onToggleExternalSubtask,
  onAddExternalSubtask,
  onDeleteExternalSubtask,
}: TaskListViewProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [draftDeadlines, setDraftDeadlines] = useState<Record<string, string>>({});
  const [showDateMap, setShowDateMap] = useState<Record<string, boolean>>({});

  const nowTs = Date.now();
  const todayDate = new Date(nowTs);
  const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(todayDate.getDate()).padStart(2, "0")}`;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleQuickAddSubtask = async (item: UnifiedPlanTask) => {
    if (!onAddExternalSubtask || !item.activityId) return;
    const text = (drafts[item.id] || "").trim();
    if (!text) return;
    const dl = draftDeadlines[item.id] || undefined;
    const res = await onAddExternalSubtask(item.activityId, item.id, text, dl);
    if (res.success) {
      setDrafts((prev) => ({ ...prev, [item.id]: "" }));
      setDraftDeadlines((prev) => ({ ...prev, [item.id]: "" }));
      setShowDateMap((prev) => ({ ...prev, [item.id]: false }));
    }
  };

  if (items.length === 0) {
    return (
      <div className="py-16 text-center space-y-3 bg-card rounded-lg border border-dashed border-border/80 p-8">
        <Folder className="h-10 w-10 text-muted-foreground mx-auto" />
        <h3 className="text-base font-bold text-foreground">Không tìm thấy nhiệm vụ nào</h3>
        <p className="text-xs text-muted-foreground">
          Thử xoá bộ lọc hoặc nhấn nút (+) để thêm nhiệm vụ mới.
        </p>
      </div>
    );
  }

  const renderInlineSubtasks = (item: UnifiedPlanTask) => {
    if (item.source !== "external" || !item.activityId) return null;
    const subtasks = item.subtasks || [];

    return (
      <div
        className="space-y-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        {subtasks.length > 0 && (
          <div className="space-y-1">
            {subtasks.map((sub) => {
              const subOverdue =
                !sub.done && Boolean(sub.deadline && sub.deadline.slice(0, 10) < todayStr);
              return (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-2 py-1 px-2 rounded-sm bg-card/80 border border-border/60"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <AnimatedCheckbox
                      checked={sub.done}
                      onClick={() =>
                        onToggleExternalSubtask?.(item.activityId!, item.id, sub.id)
                      }
                      tone="violet"
                      title={sub.done ? "Đánh dấu chưa xong" : "Hoàn thành sub-task"}
                    />
                    <span
                      className={cn(
                        "text-xs truncate",
                        sub.done ? "line-through text-muted-foreground" : "text-foreground"
                      )}
                    >
                      {sub.text}
                    </span>
                    {sub.deadline && (
                      <span
                        className={cn(
                          "text-[10px] font-mono tabular-nums shrink-0",
                          subOverdue ? "text-rose-500 font-semibold" : "text-muted-foreground"
                        )}
                      >
                        {formatShortDate(sub.deadline)}
                      </span>
                    )}
                  </div>
                  {onDeleteExternalSubtask && (
                    <button
                      type="button"
                      onClick={() =>
                        onDeleteExternalSubtask(item.activityId!, item.id, sub.id)
                      }
                      className="h-6 w-6 rounded-sm inline-flex items-center justify-center text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 shrink-0 cursor-pointer"
                      title="Xóa sub-task"
                      aria-label="Xóa sub-task"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {onAddExternalSubtask && (
          <div className="flex items-center gap-1.5 pt-0.5">
            <Input
              value={drafts[item.id] || ""}
              onChange={(e) =>
                setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleQuickAddSubtask(item);
                }
              }}
              placeholder="Thêm sub-task rồi nhấn Enter..."
              className="h-8 text-xs rounded-md flex-1 bg-background"
            />
            {showDateMap[item.id] && (
              <Input
                type="date"
                value={draftDeadlines[item.id] || ""}
                onChange={(e) =>
                  setDraftDeadlines((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                className="h-8 w-[128px] text-[11px] font-mono rounded-md bg-background shrink-0"
                title="Hạn chót sub-task (tuỳ chọn)"
              />
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() =>
                setShowDateMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
              }
              className={cn(
                "h-8 w-8 rounded-md border-border/80 shrink-0 cursor-pointer",
                draftDeadlines[item.id]
                  ? "border-primary text-primary bg-primary/10"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Gắn hạn chót (tuỳ chọn)"
              aria-label="Gắn hạn chót"
            >
              <Calendar className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              onClick={() => handleQuickAddSubtask(item)}
              disabled={!(drafts[item.id] || "").trim()}
              className="h-8 w-8 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] shrink-0 cursor-pointer"
              title="Thêm sub-task"
              aria-label="Thêm sub-task"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col w-full overflow-hidden">
      {/* =====================================================================
          GIAO DIỆN MOBILE (< md): Danh sách vừa khít chiều ngang, không kéo ngang
      ===================================================================== */}
      <div className="md:hidden flex-1 min-h-0 overflow-y-auto space-y-2 pb-1">
        {items.map((item) => {
          const isDone = item.completed;
          const isOverdue = checkItemOverdue(item, nowTs, todayStr);
          const { dateText, timeText } = parseDeadlineDateTime(item.deadline);
          const normalizedCls = item.personalTask
            ? normalizeStudyClassification(item.personalTask.classification)
            : null;
          const showDuration =
            item.source === "personal" &&
            normalizedCls !== "theory" &&
            typeof item.durationMinutes === "number" &&
            item.durationMinutes > 0;
          const subtasks = item.subtasks || [];
          const subDone = subtasks.filter((s) => s.done).length;
          const isExpanded = Boolean(expandedIds[item.id]);

          return (
            <div
              key={`${item.source}-${item.id}`}
              className={cn(
                "w-full rounded-lg border shadow-2xs transition-colors overflow-hidden",
                isOverdue
                  ? "border-rose-500/50 bg-rose-500/[0.06]"
                  : "border-border/80 bg-card",
                isDone && "opacity-70"
              )}
            >
              <div
                onClick={() => onOpenItem(item)}
                className="p-3 flex items-center justify-between gap-2.5 cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleComplete(item);
                    }}
                    className={cn(
                      "mt-0.5 h-5 w-5 rounded flex items-center justify-center border transition-colors cursor-pointer shrink-0",
                      isDone
                        ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB]"
                        : "border-border/80 bg-background hover:border-primary"
                    )}
                    title={isDone ? "Đánh dấu chưa xong" : "Đánh dấu đã hoàn thành"}
                    aria-label={isDone ? "Đánh dấu chưa xong" : "Đánh dấu đã hoàn thành"}
                  >
                    <CheckCircle2
                      className={cn("h-3.5 w-3.5", isDone ? "stroke-[2.5]" : "opacity-0")}
                    />
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span className="w-14 h-5 inline-flex items-center justify-center font-mono font-semibold text-[10px] rounded-md shrink-0 text-center truncate px-1 bg-muted/70 text-foreground border border-border/80">
                        {item.code}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-muted/60 text-muted-foreground border border-border/70 shrink-0">
                        {item.shortCategoryLabel}
                      </span>
                      {subtasks.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums bg-muted/70 text-foreground border border-border/70 inline-flex items-center gap-1 shrink-0">
                          <ListChecks className="h-2.5 w-2.5" />
                          {subDone}/{subtasks.length}
                        </span>
                      )}
                      {isOverdue && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-rose-500/10 text-rose-500 border border-rose-500/35 shrink-0">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Quá hạn
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <MarqueeText
                        text={item.milestone ? `[${item.milestone}] ${item.title}` : item.title}
                        className={cn(
                          "font-semibold text-sm text-foreground",
                          isDone && "line-through text-muted-foreground"
                        )}
                      />
                    </div>

                    {(dateText || showDuration) && (
                      <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums text-muted-foreground">
                        {dateText && (
                          <span>
                            {dateText}
                            {timeText ? ` • ${timeText}` : ""}
                          </span>
                        )}
                        {showDuration && (
                          <span className="inline-flex items-center gap-1 text-foreground font-medium">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            {item.durationMinutes}p
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  className="flex items-center gap-1.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {item.source === "external" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => toggleExpand(item.id)}
                      className={cn(
                        "min-h-[40px] min-w-[40px] h-10 w-10 rounded-md border-border/80 cursor-pointer",
                        isExpanded
                          ? "border-primary text-primary bg-primary/10"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                      title={isExpanded ? "Thu gọn sub-task" : "Mở rộng / Thêm sub-task"}
                      aria-label="Mở rộng sub-task"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                  {item.source === "personal" &&
                    item.personalTask &&
                    (normalizedCls === "quiz" || normalizedCls === "review") && (
                      <Link
                        href={`/plans/${item.id}/quiz`}
                        className="relative min-h-[40px] min-w-[40px] h-10 w-10 rounded-md inline-flex items-center justify-center bg-[#C6FF33] text-[#7D39EB] hover:bg-[#b8f224] border border-[#C6FF33] transition-colors"
                        title={`Ôn tập trắc nghiệm (${item.personalTask.quizQuestions?.length || 0} câu)`}
                        aria-label="Ôn tập trắc nghiệm"
                      >
                        <Play className="h-4 w-4 fill-current" />
                      </Link>
                    )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => onDeleteItem(item)}
                    className="min-h-[40px] min-w-[40px] h-10 w-10 rounded-md border-border/80 text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 cursor-pointer"
                    title="Xoá nhiệm vụ"
                    aria-label="Xoá nhiệm vụ"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {item.source === "external" && isExpanded && (
                <div className="border-t border-border/60 bg-muted/20 px-3 py-2.5">
                  {renderInlineSubtasks(item)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* =====================================================================
          GIAO DIỆN DESKTOP (md trở lên): Bảng chuẩn Swiss Tech
          Header ghim cố định (sticky top-0), chỉ cuộn phần thân bảng
      ===================================================================== */}
      <div className="hidden md:flex flex-col flex-1 min-h-0 w-full rounded-lg border border-border/80 bg-card shadow-xs overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead className="sticky top-0 z-20">
              <tr className="border-b border-border/80 bg-card text-[11px] font-bold text-muted-foreground shadow-xs">
                <th className="w-[44px] py-3 pl-3.5 pr-1 text-center bg-muted/95 backdrop-blur-md border-b border-border/80 first:rounded-tl-lg" />
                <th className="w-[78px] py-3 px-2 whitespace-nowrap bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Mã
                </th>
                <th className="w-[144px] py-3 px-2.5 whitespace-nowrap bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Phân loại
                </th>
                <th className="py-3 px-3 bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Nhiệm vụ ({items.length})
                </th>
                <th className="w-[104px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Ngày
                </th>
                <th className="w-[68px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Giờ
                </th>
                <th className="w-[88px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Thời lượng
                </th>
                <th className="w-[96px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Tài liệu
                </th>
                <th className="w-[128px] py-3 px-3 pr-4 whitespace-nowrap text-right bg-muted/95 backdrop-blur-md border-b border-border/80 last:rounded-tr-lg">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 text-xs">
              {items.map((item) => {
                const isDone = item.completed;
                const isOverdue = checkItemOverdue(item, nowTs, todayStr);
                const { dateText, timeText } = parseDeadlineDateTime(item.deadline);
                const normalizedCls = item.personalTask
                  ? normalizeStudyClassification(item.personalTask.classification)
                  : null;
                const showDuration =
                  item.source === "personal" &&
                  normalizedCls !== "theory" &&
                  typeof item.durationMinutes === "number" &&
                  item.durationMinutes > 0;
                const materialsCount = item.materials?.length || 0;
                const subtasks = item.subtasks || [];
                const subDone = subtasks.filter((s) => s.done).length;
                const isExpanded = Boolean(expandedIds[item.id]);

                return (
                  <React.Fragment key={`${item.source}-${item.id}`}>
                    <tr
                      className={cn(
                        "group transition-colors",
                        isOverdue
                          ? "bg-destructive/[0.07] hover:bg-destructive/[0.12] border-l-2 border-l-destructive"
                          : "hover:bg-muted/30",
                        isDone && "opacity-70"
                      )}
                    >
                      {/* Checkbox hoàn thành */}
                      <td className="py-3 pl-3.5 pr-1 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleComplete(item)}
                          className={cn(
                            "h-5 w-5 rounded inline-flex items-center justify-center border transition-colors cursor-pointer",
                            isDone
                              ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB]"
                              : "border-border/80 bg-background hover:border-primary"
                          )}
                          title={isDone ? "Đánh dấu chưa xong" : "Đánh dấu đã hoàn thành"}
                          aria-label={isDone ? "Đánh dấu chưa xong" : "Đánh dấu đã hoàn thành"}
                        >
                          <CheckCircle2
                            className={cn("h-3.5 w-3.5", isDone ? "stroke-[2.5]" : "opacity-0")}
                          />
                        </button>
                      </td>

                      {/* Mã cố định w-14 */}
                      <td className="py-3 px-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenItem(item)}
                          className="w-14 h-6 inline-flex items-center justify-center font-mono font-semibold text-[11px] rounded-md bg-muted/70 text-foreground border border-border/80 hover:border-primary/50 hover:text-primary active:scale-95 transition-colors cursor-pointer text-center truncate px-1"
                          title={item.codeTooltip || item.code}
                        >
                          {item.code}
                        </button>
                      </td>

                      {/* Phân loại đơn sắc trung tính */}
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <span
                          className="inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-muted/60 text-muted-foreground border border-border/70 max-w-full truncate"
                          title={item.categoryLabel}
                        >
                          {item.categoryLabel}
                        </span>
                      </td>

                      {/* Tiêu đề Nhiệm vụ + Sub-task counter / expand */}
                      <td className="py-3 px-3 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          {item.source === "external" && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(item.id)}
                              className={cn(
                                "h-5 w-5 rounded-sm inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer",
                                isExpanded
                                  ? "bg-primary/15 text-primary"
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
                            </button>
                          )}

                          {item.milestone && (
                            <span className="px-1.5 py-0.5 rounded-xs bg-muted text-muted-foreground font-mono text-[10px] font-semibold shrink-0">
                              {item.milestone}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenItem(item)}
                            className={cn(
                              "font-semibold text-sm transition-colors text-left flex-1 min-w-0 cursor-pointer",
                              isOverdue
                                ? "text-rose-500 hover:text-rose-400"
                                : "text-foreground hover:text-primary group-hover:text-primary"
                            )}
                            title={item.title}
                          >
                            <MarqueeText
                              text={item.title}
                              className={cn(
                                "font-semibold text-sm",
                                isDone && "line-through text-muted-foreground"
                              )}
                            />
                          </button>

                          {subtasks.length > 0 && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(item.id)}
                              className="px-1.5 py-0.5 rounded-xs bg-muted/70 border border-border/70 text-[10px] font-mono tabular-nums text-muted-foreground hover:text-foreground inline-flex items-center gap-1 shrink-0 cursor-pointer"
                              title={`${subDone}/${subtasks.length} sub-task đã xong`}
                            >
                              <ListChecks className="h-3 w-3" />
                              <span>
                                {subDone}/{subtasks.length}
                              </span>
                            </button>
                          )}

                          {isOverdue && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-rose-500/10 text-rose-500 border border-rose-500/35 shrink-0">
                              <AlertTriangle className="h-3 w-3" />
                              Quá hạn
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Ngày */}
                      <td
                        className={cn(
                          "py-3 px-2 whitespace-nowrap text-center font-mono tabular-nums font-semibold",
                          isOverdue ? "text-destructive font-bold" : "text-foreground"
                        )}
                      >
                        {dateText || ""}
                      </td>

                      {/* Giờ */}
                      <td
                        className={cn(
                          "py-3 px-2 whitespace-nowrap text-center font-mono tabular-nums font-semibold",
                          isOverdue ? "text-destructive font-bold" : "text-muted-foreground"
                        )}
                      >
                        {timeText || ""}
                      </td>

                      {/* Thời lượng */}
                      <td className="py-3 px-2 whitespace-nowrap text-center font-mono tabular-nums font-bold text-foreground">
                        {showDuration ? `${item.durationMinutes}p` : ""}
                      </td>

                      {/* Tài liệu & Link nộp bài */}
                      <td className="py-3 px-2 whitespace-nowrap text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          {materialsCount > 0 ? (
                            <Popover>
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  className="relative h-8 w-8 rounded-md inline-flex items-center justify-center bg-muted/50 text-muted-foreground hover:text-primary hover:bg-primary/10 border border-border/80 hover:border-primary/40 transition-colors active:scale-95 cursor-pointer"
                                  title={`${materialsCount} tài liệu đính kèm`}
                                  aria-label={`${materialsCount} tài liệu đính kèm`}
                                >
                                  <FolderArchive className="h-3.5 w-3.5" />
                                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-xs bg-[#C6FF33] text-[#7D39EB] text-[9px] font-mono font-bold flex items-center justify-center">
                                    {materialsCount}
                                  </span>
                                </button>
                              </PopoverTrigger>
                              <PopoverContent
                                align="end"
                                side="bottom"
                                className="w-64 p-2 rounded-lg border border-border/80 bg-card text-foreground shadow-sm z-50 space-y-1"
                              >
                                <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground border-b border-border/50 mb-1 flex items-center justify-between">
                                  <span className="flex items-center gap-1.5">
                                    <FolderArchive className="h-3 w-3 text-muted-foreground" />
                                    <span>Tài liệu đính kèm</span>
                                  </span>
                                  <span className="font-mono text-[10px] font-semibold bg-muted text-foreground px-1.5 rounded-xs">
                                    {materialsCount}
                                  </span>
                                </div>
                                <div className="max-h-48 overflow-y-auto space-y-1">
                                  {item.materials!.map((m) => (
                                    <a
                                      key={m.id}
                                      href={m.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center justify-between gap-2 p-1.5 rounded-md text-xs font-medium hover:bg-primary/10 hover:text-primary transition-colors group/mat"
                                    >
                                      <div className="flex items-center gap-1.5 truncate min-w-0">
                                        <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground group-hover/mat:text-primary" />
                                        <span className="truncate">{m.title || m.url}</span>
                                      </div>
                                      <ArrowRight className="h-3 w-3 opacity-0 group-hover/mat:opacity-100 shrink-0 text-primary transition-opacity" />
                                    </a>
                                  ))}
                                </div>
                              </PopoverContent>
                            </Popover>
                          ) : (
                            <span className="h-8 w-8 rounded-md inline-flex items-center justify-center border border-border/40 text-muted-foreground/30">
                              <FolderArchive className="h-3.5 w-3.5" />
                            </span>
                          )}

                          {item.submissionUrl && normalizedCls !== "theory" ? (
                            <a
                              href={item.submissionUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-8 w-8 rounded-md inline-flex items-center justify-center bg-muted/50 text-muted-foreground hover:text-primary hover:bg-primary/10 border border-border/80 hover:border-primary/40 transition-colors active:scale-95"
                              title={`Mở link nộp bài: ${item.submissionUrl}`}
                              aria-label="Mở link nộp bài"
                            >
                              <UploadCloud className="h-3.5 w-3.5" />
                            </a>
                          ) : null}
                        </div>
                      </td>

                      {/* Thao tác */}
                      <td className="py-3 px-3 pr-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.source === "personal" &&
                            item.personalTask &&
                            (normalizedCls === "quiz" || normalizedCls === "review") && (
                              <Link
                                href={`/plans/${item.id}/quiz`}
                                className="relative h-8 w-8 rounded-md inline-flex items-center justify-center bg-[#C6FF33] text-[#7D39EB] hover:bg-[#b8f224] border border-[#C6FF33] transition-colors active:scale-95"
                                title={`Ôn tập trắc nghiệm (${item.personalTask.quizQuestions?.length || 0} câu)`}
                                aria-label={`Ôn tập trắc nghiệm: ${item.title}`}
                              >
                                <Play className="h-3.5 w-3.5 fill-current" />
                                {(item.personalTask.quizQuestions?.length || 0) > 0 && (
                                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-xs bg-foreground text-background text-[9px] font-mono font-semibold flex items-center justify-center">
                                    {item.personalTask.quizQuestions!.length}
                                  </span>
                                )}
                              </Link>
                            )}
                          {item.source === "personal" && (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => onOpenItem(item)}
                              className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-primary hover:border-primary/50 cursor-pointer"
                              title={`Chỉnh sửa: ${item.title}`}
                              aria-label={`Chỉnh sửa: ${item.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => onDeleteItem(item)}
                            className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 cursor-pointer"
                            title={`Xoá: ${item.title}`}
                            aria-label={`Xoá: ${item.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>

                    {/* Hàng mở rộng Sub-task cho Hoạt động ngoài */}
                    {item.source === "external" && isExpanded && (
                      <tr className="bg-muted/15">
                        <td colSpan={9} className="py-2.5 pl-14 pr-4">
                          {renderInlineSubtasks(item)}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
