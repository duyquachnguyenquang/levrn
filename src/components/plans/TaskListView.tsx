"use client";

import React from "react";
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
} from "lucide-react";
import {
  StudyTask,
  Subject,
  STUDY_CLASSIFICATIONS,
  normalizeStudyClassification,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MarqueeText } from "@/components/ui/marquee-text";
import { cn } from "@/lib/utils";

interface TaskListViewProps {
  tasks: StudyTask[];
  subjects: Subject[];
  onToggleComplete: (id: string) => void;
  onEditTask: (task: StudyTask) => void;
  onDeleteTask: (id: string) => void;
  onRescheduleTomorrow: (id: string) => void;
}

/**
 * Tách hạn chót thành Ngày (dd/mm/yyyy) và Giờ (hh:mm).
 * Nếu là cả ngày (chỉ có YYYY-MM-DD hoặc giờ 23:59) thì ô Giờ trả về chuỗi rỗng.
 */
function parseDeadlineDateTime(deadline?: string): { dateText: string; timeText: string } {
  if (!deadline) return { dateText: "", timeText: "" };
  const trimmed = deadline.trim();

  // Định dạng chỉ có ngày YYYY-MM-DD => cả ngày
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

/**
 * Kiểm tra nhiệm vụ có đang quá hạn hay không (chưa hoàn thành & đã qua deadline/date)
 */
function checkTaskOverdue(task: StudyTask, nowTs: number, todayStr: string): boolean {
  if (task.status === "completed") return false;
  if (task.deadline) {
    const trimmed = task.deadline.trim();
    let ts: number;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, d] = trimmed.split("-").map(Number);
      ts = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
    } else {
      ts = new Date(trimmed).getTime();
    }
    return !isNaN(ts) && ts < nowTs;
  }
  if (task.date && /^\d{4}-\d{2}-\d{2}$/.test(task.date)) {
    return task.date < todayStr;
  }
  return false;
}

export function TaskListView({
  tasks,
  subjects,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
}: TaskListViewProps) {
  const subjectsMap = React.useMemo(() => {
    const map = new Map<string, Subject>();
    subjects.forEach((s) => map.set(s.id, s));
    return map;
  }, [subjects]);

  const nowTs = Date.now();
  const todayDate = new Date(nowTs);
  const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(todayDate.getDate()).padStart(2, "0")}`;

  if (tasks.length === 0) {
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

  return (
    <div className="flex-1 min-h-0 flex flex-col w-full overflow-hidden">
      {/* =====================================================================
          GIAO DIỆN MOBILE (< md): Danh sách vừa khít chiều ngang, không kéo ngang
      ===================================================================== */}
      <div className="md:hidden flex-1 min-h-0 overflow-y-auto space-y-2 pb-1">
        {tasks.map((task) => {
          const sub = subjectsMap.get(task.subjectId);
          const subColor = sub?.color || "#7D39EB";
          const normalizedCls = normalizeStudyClassification(task.classification);
          const clsMeta = STUDY_CLASSIFICATIONS[normalizedCls];
          const isDone = task.status === "completed";
          const isOverdue = checkTaskOverdue(task, nowTs, todayStr);
          const { dateText, timeText } = parseDeadlineDateTime(task.deadline);
          const showDuration =
            normalizedCls !== "theory" &&
            typeof task.durationMinutes === "number" &&
            task.durationMinutes > 0;

          return (
            <div
              key={task.id}
              onClick={() => onEditTask(task)}
              className={cn(
                "w-full rounded-lg border p-3 flex items-center justify-between gap-2.5 shadow-2xs transition-colors cursor-pointer",
                isOverdue
                  ? "border-destructive/60 bg-destructive/[0.07] hover:border-destructive"
                  : "border-border/80 bg-card hover:border-[#7D39EB]/40",
                isDone && "opacity-70"
              )}
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleComplete(task.id);
                  }}
                  className={cn(
                    "mt-0.5 h-5 w-5 rounded flex items-center justify-center border transition-colors cursor-pointer shrink-0",
                    isDone
                      ? "bg-[#C6FF33] border-[#C6FF33] text-black"
                      : "border-border/80 bg-background hover:border-[#C6FF33]"
                  )}
                  title={isDone ? "Đánh dấu chưa xong" : "Đánh dấu đã hoàn thành"}
                  aria-label={isDone ? "Đánh dấu chưa xong" : "Đánh dấu đã hoàn thành"}
                >
                  <CheckCircle2
                    className={cn("h-3.5 w-3.5", isDone ? "stroke-[2.5]" : "opacity-0")}
                  />
                </button>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-14 h-5 inline-flex items-center justify-center font-mono font-bold text-[10px] rounded-md shrink-0 text-center truncate px-1"
                      style={{
                        backgroundColor: `${subColor}20`,
                        color: subColor,
                        border: `1px solid ${subColor}40`,
                      }}
                    >
                      {sub?.code || "MÔN"}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-md text-[10px] font-bold border shrink-0"
                      style={{
                        backgroundColor: clsMeta.bgColor,
                        borderColor: clsMeta.borderColor,
                        color: clsMeta.color,
                      }}
                    >
                      {clsMeta.shortLabel}
                    </span>
                    {isOverdue && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-destructive/15 text-destructive border border-destructive/40 shrink-0">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        Quá hạn
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <MarqueeText
                      text={task.title}
                      className={cn(
                        "font-bold text-sm text-foreground",
                        isDone && "line-through text-muted-foreground"
                      )}
                    />
                  </div>

                  {(dateText || showDuration) && (
                    <div className="flex items-center gap-2.5 text-[11px] font-mono text-muted-foreground">
                      {dateText && (
                        <span>
                          {dateText}
                          {timeText ? ` • ${timeText}` : ""}
                        </span>
                      )}
                      {showDuration && (
                        <span className="inline-flex items-center gap-1 text-foreground font-semibold">
                          <Clock className="h-3 w-3 text-[#7D39EB]" />
                          {task.durationMinutes}p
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
                {(normalizedCls === "quiz" || normalizedCls === "review") && (
                  <Link
                    href={`/plans/${task.id}/quiz`}
                    className="relative min-h-[40px] min-w-[40px] h-10 w-10 rounded-md inline-flex items-center justify-center bg-[#C6FF33]/15 text-[#1F3E00] dark:text-[#C6FF33] hover:bg-[#C6FF33] hover:text-black border border-[#C6FF33]/40 transition-colors"
                    title={`Ôn tập trắc nghiệm (${task.quizQuestions?.length || 0} câu)`}
                    aria-label="Ôn tập trắc nghiệm"
                  >
                    <Play className="h-4 w-4 fill-current" />
                  </Link>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => onEditTask(task)}
                  className="min-h-[40px] min-w-[40px] h-10 w-10 rounded-md border-border/80 text-muted-foreground hover:text-[#7D39EB] hover:border-[#7D39EB]/50 cursor-pointer"
                  title="Chỉnh sửa nhiệm vụ"
                  aria-label="Chỉnh sửa nhiệm vụ"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => onDeleteTask(task.id)}
                  className="min-h-[40px] min-w-[40px] h-10 w-10 rounded-md border-border/80 text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 cursor-pointer"
                  title="Xoá nhiệm vụ"
                  aria-label="Xoá nhiệm vụ"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* =====================================================================
          GIAO DIỆN DESKTOP (md trở lên): Bảng chuẩn giống trang Môn học
          Header ghim cố định (sticky top-0), chỉ cuộn phần thân bảng
      ===================================================================== */}
      <div className="hidden md:flex flex-col flex-1 min-h-0 w-full rounded-lg border border-border/80 bg-card shadow-xs overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto">
          <table className="w-full table-fixed text-left border-collapse">
            <thead className="sticky top-0 z-20">
              <tr className="border-b border-border/80 bg-card text-[11px] font-bold text-muted-foreground shadow-xs">
                <th className="w-[44px] py-3 pl-3.5 pr-1 text-center bg-muted/95 backdrop-blur-md border-b border-border/80 first:rounded-tl-lg" />
                <th className="w-[78px] py-3 px-2 whitespace-nowrap bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Mã môn
                </th>
                <th className="w-[138px] py-3 px-2.5 whitespace-nowrap bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Phân loại
                </th>
                <th className="py-3 px-3 bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Nhiệm vụ ({tasks.length})
                </th>
                <th className="w-[104px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Ngày
                </th>
                <th className="w-[68px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                  Giờ
                </th>
                <th className="w-[90px] py-3 px-2 whitespace-nowrap text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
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
              {tasks.map((task) => {
                const sub = subjectsMap.get(task.subjectId);
                const subColor = sub?.color || "#7D39EB";
                const normalizedCls = normalizeStudyClassification(task.classification);
                const clsMeta = STUDY_CLASSIFICATIONS[normalizedCls];
                const isDone = task.status === "completed";
                const isOverdue = checkTaskOverdue(task, nowTs, todayStr);
                const { dateText, timeText } = parseDeadlineDateTime(task.deadline);
                const showDuration =
                  normalizedCls !== "theory" &&
                  typeof task.durationMinutes === "number" &&
                  task.durationMinutes > 0;
                const materialsCount = task.materials?.length || 0;

                return (
                  <tr
                    key={task.id}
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
                        onClick={() => onToggleComplete(task.id)}
                        className={cn(
                          "h-5 w-5 rounded inline-flex items-center justify-center border transition-colors cursor-pointer",
                          isDone
                            ? "bg-[#C6FF33] border-[#C6FF33] text-black"
                            : "border-border/80 bg-background hover:border-[#C6FF33]"
                        )}
                        title={isDone ? "Đánh dấu chưa xong" : "Đánh dấu đã hoàn thành"}
                        aria-label={isDone ? "Đánh dấu chưa xong" : "Đánh dấu đã hoàn thành"}
                      >
                        <CheckCircle2
                          className={cn("h-3.5 w-3.5", isDone ? "stroke-[2.5]" : "opacity-0")}
                        />
                      </button>
                    </td>

                    {/* Mã môn (w-14 cố định giống bảng Môn học) */}
                    <td className="py-3 px-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="w-14 h-6 inline-flex items-center justify-center font-mono font-bold text-[11px] rounded-md shadow-2xs active:scale-95 transition-colors cursor-pointer text-center truncate px-1"
                        style={{
                          backgroundColor: `${subColor}20`,
                          color: subColor,
                          border: `1px solid ${subColor}40`,
                        }}
                        title={sub ? `[${sub.code}] ${sub.name}` : "Môn học"}
                      >
                        {sub?.code || "MÔN"}
                      </button>
                    </td>

                    {/* Phân loại (đưa lên trước cột Nhiệm vụ) */}
                    <td className="py-3 px-2.5 whitespace-nowrap">
                      <span
                        className="inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[11px] font-bold border max-w-full truncate"
                        style={{
                          backgroundColor: clsMeta.bgColor,
                          borderColor: clsMeta.borderColor,
                          color: clsMeta.color,
                        }}
                        title={clsMeta.label}
                      >
                        {clsMeta.label}
                      </span>
                    </td>

                    {/* Tiêu đề Nhiệm vụ */}
                    <td className="py-3 px-3 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className={cn(
                            "font-bold text-sm transition-colors text-left flex-1 min-w-0 cursor-pointer",
                            isOverdue
                              ? "text-destructive hover:text-destructive/80"
                              : "text-foreground hover:text-[#7D39EB] group-hover:text-[#7D39EB]"
                          )}
                          title={task.title}
                        >
                          <MarqueeText
                            text={task.title}
                            className={cn(
                              "font-bold text-sm",
                              isDone && "line-through text-muted-foreground"
                            )}
                          />
                        </button>
                        {isOverdue && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-destructive/15 text-destructive border border-destructive/40 shrink-0">
                            <AlertTriangle className="h-3 w-3" />
                            Quá hạn
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Ngày (dd/mm/yyyy) */}
                    <td
                      className={cn(
                        "py-3 px-2 whitespace-nowrap text-center font-mono font-semibold",
                        isOverdue ? "text-destructive font-bold" : "text-foreground"
                      )}
                    >
                      {dateText || ""}
                    </td>

                    {/* Giờ (hh:mm, cả ngày thì để trống) */}
                    <td
                      className={cn(
                        "py-3 px-2 whitespace-nowrap text-center font-mono font-semibold",
                        isOverdue ? "text-destructive font-bold" : "text-muted-foreground"
                      )}
                    >
                      {timeText || ""}
                    </td>

                    {/* Thời lượng (Tự học lý thuyết hoặc không có thông tin -> để trống) */}
                    <td className="py-3 px-2 whitespace-nowrap text-center font-mono font-bold text-foreground">
                      {showDuration ? `${task.durationMinutes}p` : ""}
                    </td>

                    {/* Tài liệu & Link nộp bài (icon-only gọn giống cột Liên kết trang Môn học) */}
                    <td className="py-3 px-2 whitespace-nowrap text-center">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        {materialsCount > 0 ? (
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                className="relative h-8 w-8 rounded-md inline-flex items-center justify-center bg-cyan-500/10 text-cyan-500 hover:bg-cyan-500/20 border border-cyan-500/30 transition-colors active:scale-95 cursor-pointer"
                                title={`${materialsCount} tài liệu đính kèm`}
                                aria-label={`${materialsCount} tài liệu đính kèm`}
                              >
                                <FolderArchive className="h-3.5 w-3.5" />
                                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-cyan-500 text-black text-[9px] font-mono font-bold flex items-center justify-center">
                                  {materialsCount}
                                </span>
                              </button>
                            </PopoverTrigger>
                            <PopoverContent
                              align="end"
                              side="bottom"
                              className="w-64 p-2 rounded-lg border border-border/80 bg-card text-foreground shadow-2xl z-50 space-y-1"
                            >
                              <div className="px-2 py-1 text-[10px] font-bold text-muted-foreground border-b border-border/50 mb-1 flex items-center justify-between">
                                <span className="flex items-center gap-1.5">
                                  <FolderArchive className="h-3 w-3 text-cyan-400" />
                                  <span>Tài liệu đính kèm</span>
                                </span>
                                <span className="font-mono text-[10px] font-bold bg-cyan-500/20 text-cyan-400 px-1.5 rounded-full">
                                  {materialsCount}
                                </span>
                              </div>
                              <div className="max-h-48 overflow-y-auto space-y-1">
                                {task.materials!.map((m) => (
                                  <a
                                    key={m.id}
                                    href={m.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between gap-2 p-1.5 rounded-md text-xs font-semibold hover:bg-[#7D39EB]/15 hover:text-[#C6FF33] transition-colors group/mat"
                                  >
                                    <div className="flex items-center gap-1.5 truncate min-w-0">
                                      <ExternalLink className="h-3 w-3 shrink-0 text-cyan-400 group-hover/mat:text-[#C6FF33]" />
                                      <span className="truncate">{m.title || m.url}</span>
                                    </div>
                                    <ArrowRight className="h-3 w-3 opacity-0 group-hover/mat:opacity-100 shrink-0 text-[#C6FF33] transition-opacity" />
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

                        {task.submissionUrl && normalizedCls !== "theory" ? (
                          <a
                            href={task.submissionUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 w-8 rounded-md inline-flex items-center justify-center bg-[#7D39EB]/10 text-[#7D39EB] hover:bg-[#7D39EB]/20 border border-[#7D39EB]/30 transition-colors active:scale-95"
                            title={`Mở link nộp bài: ${task.submissionUrl}`}
                            aria-label="Mở link nộp bài"
                          >
                            <UploadCloud className="h-3.5 w-3.5" />
                          </a>
                        ) : null}
                      </div>
                    </td>

                    {/* Thao tác: Ôn tập trắc nghiệm (cho Trắc nghiệm / Kiểm tra) + Chỉnh sửa & Xoá */}
                    <td className="py-3 px-3 pr-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {(normalizedCls === "quiz" || normalizedCls === "review") && (
                          <Link
                            href={`/plans/${task.id}/quiz`}
                            className="relative h-8 w-8 rounded-md inline-flex items-center justify-center bg-[#C6FF33]/15 text-[#1F3E00] dark:text-[#C6FF33] hover:bg-[#C6FF33] hover:text-black border border-[#C6FF33]/40 transition-colors active:scale-95"
                            title={`Ôn tập trắc nghiệm (${task.quizQuestions?.length || 0} câu)`}
                            aria-label={`Ôn tập trắc nghiệm: ${task.title}`}
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            {(task.quizQuestions?.length || 0) > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#7D39EB] text-white text-[9px] font-mono font-bold flex items-center justify-center">
                                {task.quizQuestions!.length}
                              </span>
                            )}
                          </Link>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => onEditTask(task)}
                          className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-[#7D39EB] hover:border-[#7D39EB]/50 cursor-pointer"
                          title={`Chỉnh sửa: ${task.title}`}
                          aria-label={`Chỉnh sửa: ${task.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => onDeleteTask(task.id)}
                          className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 cursor-pointer"
                          title={`Xoá: ${task.title}`}
                          aria-label={`Xoá: ${task.title}`}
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
  );
}
