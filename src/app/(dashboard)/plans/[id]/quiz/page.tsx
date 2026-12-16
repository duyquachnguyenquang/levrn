"use client";

import React, { useState, useMemo, use } from "react";
import Link from "next/link";
import { useStudyPlans } from "@/hooks/useStudyPlans";
import { useSubjects } from "@/hooks/useSubjects";
import {
  STUDY_CLASSIFICATIONS,
  normalizeStudyClassification,
  TaskQuizQuestion,
  TaskQuizMode,
  TaskQuizAttempt,
} from "@/lib/types";
import { TaskQuizEditorModal } from "@/components/plans/quiz/TaskQuizEditorModal";
import { TaskQuizBulkImportModal } from "@/components/plans/quiz/TaskQuizBulkImportModal";
import {
  TaskQuizRunner,
  PreparedQuizQuestion,
  prepareQuizSession,
} from "@/components/plans/quiz/TaskQuizRunner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MarqueeText } from "@/components/ui/marquee-text";
import {
  ArrowLeft,
  Plus,
  Upload,
  Play,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  Shuffle,
  History,
  ListChecks,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}p ${String(s).padStart(2, "0")}s`;
}

export default function TaskQuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const {
    tasks,
    isLoading,
    saveTaskQuizQuestions,
    recordTaskQuizAttempt,
    updateTask,
  } = useStudyPlans();
  const { subjects } = useSubjects();

  const task = useMemo(() => tasks.find((t) => t.id === id) || null, [tasks, id]);
  const subject = useMemo(
    () => (task ? subjects.find((s) => s.id === task.subjectId) || null : null),
    [subjects, task]
  );

  // Cấu hình trước khi bắt đầu làm bài
  const [selectedMode, setSelectedMode] = useState<TaskQuizMode>("practice");
  const [examMinutes, setExamMinutes] = useState<number>(30);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [activeTab, setActiveTab] = useState<"questions" | "history">("questions");

  // Trạng thái phiên làm bài
  const [runningQuestions, setRunningQuestions] = useState<PreparedQuizQuestion[] | null>(null);
  const [runningMode, setRunningMode] = useState<TaskQuizMode>("practice");
  const [runningDuration, setRunningDuration] = useState<number>(30);

  // Modals quản lý câu hỏi
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<TaskQuizQuestion | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  // Đồng bộ thời lượng mặc định theo nhiệm vụ khi task tải xong
  React.useEffect(() => {
    if (task?.durationMinutes && task.durationMinutes > 0) {
      setExamMinutes(task.durationMinutes);
    }
  }, [task?.durationMinutes]);

  const questions = task?.quizQuestions || [];
  const attempts = task?.quizAttempts || [];
  const latestWrongIds = attempts[0]?.wrongQuestionIds || [];

  const handleSaveSingleQuestion = async (q: TaskQuizQuestion) => {
    if (!task) return;
    const exists = questions.some((item) => item.id === q.id);
    const next = exists
      ? questions.map((item) => (item.id === q.id ? q : item))
      : [...questions, q];
    await saveTaskQuizQuestions(task.id, next);
  };

  const handleImportQuestions = async (imported: TaskQuizQuestion[]) => {
    if (!task || imported.length === 0) return;
    await saveTaskQuizQuestions(task.id, [...questions, ...imported]);
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!task) return;
    const next = questions.filter((q) => q.id !== qId);
    await saveTaskQuizQuestions(task.id, next);
  };

  const startSession = (
    sourceQuestions: TaskQuizQuestion[],
    modeToRun: TaskQuizMode = selectedMode
  ) => {
    if (sourceQuestions.length === 0) return;
    const prepared = prepareQuizSession(sourceQuestions, shuffleQuestions, shuffleOptions);
    setRunningMode(modeToRun);
    setRunningDuration(Math.max(1, Number(examMinutes) || 30));
    setRunningQuestions(prepared);
  };

  const handleRetryWrong = (wrongIds: string[]) => {
    const wrongSet = new Set(wrongIds);
    const subset = questions.filter((q) => wrongSet.has(q.id));
    if (subset.length > 0) {
      startSession(subset, "practice");
    }
  };

  const handleFinishAttempt = async (attempt: TaskQuizAttempt) => {
    if (!task) return;
    await recordTaskQuizAttempt(task.id, attempt);
  };

  const handleMarkTaskCompleted = async () => {
    if (!task) return;
    await updateTask(task.id, { status: "completed" });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#7D39EB] border-t-transparent" />
        <p className="text-xs text-muted-foreground font-medium">Đang tải bộ câu hỏi...</p>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center">
        <p className="text-sm font-bold text-foreground">Không tìm thấy nhiệm vụ học tập này.</p>
        <Link href="/plans">
          <Button variant="outline" className="h-9 text-xs font-bold rounded-md">
            Quay lại Kế hoạch học tập
          </Button>
        </Link>
      </div>
    );
  }

  const normalizedCls = normalizeStudyClassification(task.classification);
  const clsMeta = STUDY_CLASSIFICATIONS[normalizedCls];
  const subColor = subject?.color || "#7D39EB";
  const bestScore =
    attempts.length > 0 ? Math.max(...attempts.map((a) => a.score10)) : null;

  return (
    <div className="flex flex-col gap-4 h-[calc(100vh-4rem-2rem)] sm:h-[calc(100vh-4rem-3rem)] lg:h-[calc(100vh-4rem-4rem)] min-h-[500px] overflow-hidden animate-in fade-in-50 duration-200">
      {/* Header trang cố định */}
      <div className="shrink-0 flex flex-row items-center justify-between gap-2 sm:gap-4 pb-2 border-b border-border/50">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <Link
            href="/plans"
            className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 rounded-md border border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center shrink-0 transition-colors"
            title="Quay lại Kế hoạch học tập"
            aria-label="Quay lại Kế hoạch học tập"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <span
            className="w-14 h-6 inline-flex items-center justify-center font-mono font-bold text-[11px] rounded-md shrink-0 text-center truncate px-1"
            style={{
              backgroundColor: `${subColor}20`,
              color: subColor,
              border: `1px solid ${subColor}40`,
            }}
          >
            {subject?.code || "MÔN"}
          </span>

          <span
            className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border shrink-0"
            style={{
              backgroundColor: clsMeta.bgColor,
              borderColor: clsMeta.borderColor,
              color: clsMeta.color,
            }}
          >
            {clsMeta.label}
          </span>

          <div className="min-w-0 flex-1">
            <MarqueeText
              text={task.title}
              className="text-base sm:text-xl font-bold text-foreground tracking-tight"
            />
          </div>
        </div>

        {/* Cụm nút quản lý câu hỏi (chỉ hiện khi không đang làm bài) */}
        {!runningQuestions && (
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setBulkOpen(true)}
              className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 rounded-md border-border/80 text-muted-foreground hover:text-[#7D39EB] hover:border-[#7D39EB]/60 cursor-pointer"
              title="Nhập câu hỏi hàng loạt (Văn bản / CSV / JSON)"
              aria-label="Nhập câu hỏi hàng loạt"
            >
              <Upload className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              onClick={() => {
                setEditingQuestion(null);
                setEditorOpen(true);
              }}
              className="min-h-[40px] min-w-[40px] h-10 w-10 sm:h-9 sm:w-9 bg-[#C6FF33] hover:bg-[#B5F51B] text-black font-bold rounded-md shadow-md cursor-pointer"
              title="Thêm câu hỏi mới"
              aria-label="Thêm câu hỏi mới"
            >
              <Plus className="h-4.5 w-4.5 stroke-[3]" />
            </Button>
          </div>
        )}
      </div>

      {/* Nếu đang làm bài -> hiển thị TaskQuizRunner */}
      {runningQuestions ? (
        <TaskQuizRunner
          mode={runningMode}
          questions={runningQuestions}
          examDurationMinutes={runningDuration}
          isTaskCompleted={task.status === "completed"}
          onFinish={handleFinishAttempt}
          onRetryWrong={handleRetryWrong}
          onRestart={() => startSession(questions, runningMode)}
          onExit={() => setRunningQuestions(null)}
          onMarkTaskCompleted={handleMarkTaskCompleted}
        />
      ) : (
        /* Màn hình thiết lập phiên làm bài + Danh sách câu hỏi & Lịch sử */
        <div className="flex-1 min-h-0 flex flex-col gap-3.5 overflow-hidden">
          {/* Thanh cấu hình & Bắt đầu làm bài (ghim cố định) */}
          <Card className="shrink-0 rounded-lg border border-border/80 bg-card p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Chọn chế độ */}
              <div className="inline-flex rounded-md border border-border/80 bg-background p-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedMode("practice")}
                  className={cn(
                    "h-8 px-3 rounded text-xs font-bold transition-colors cursor-pointer",
                    selectedMode === "practice"
                      ? "bg-[#7D39EB] text-white"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Ôn tập
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMode("exam")}
                  className={cn(
                    "h-8 px-3 rounded text-xs font-bold transition-colors cursor-pointer",
                    selectedMode === "exam"
                      ? "bg-[#7D39EB] text-white"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Thi thử
                </button>
              </div>

              {/* Thời lượng cho chế độ Thi thử */}
              {selectedMode === "exam" && (
                <div className="inline-flex items-center gap-1.5 text-xs">
                  <Clock className="h-3.5 w-3.5 text-[#7D39EB]" />
                  <Input
                    type="number"
                    min={1}
                    max={240}
                    value={examMinutes}
                    onChange={(e) => setExamMinutes(Math.max(1, Number(e.target.value) || 1))}
                    className="h-8 w-16 text-center font-mono font-bold text-xs rounded-md bg-background"
                  />
                  <span className="text-muted-foreground font-semibold">phút</span>
                </div>
              )}

              {/* Tuỳ chọn trộn */}
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground cursor-pointer select-none px-2 py-1 rounded-md border border-border/60 bg-background/60">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="rounded border-input accent-[#7D39EB]"
                />
                <Shuffle className="h-3 w-3 text-[#7D39EB]" />
                <span>Trộn câu</span>
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground cursor-pointer select-none px-2 py-1 rounded-md border border-border/60 bg-background/60">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="rounded border-input accent-[#7D39EB]"
                />
                <span>Trộn đáp án</span>
              </label>

              {bestScore !== null && (
                <span className="text-xs font-mono font-bold text-emerald-500 px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30">
                  Cao nhất: {bestScore.toFixed(2)}/10
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {latestWrongIds.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleRetryWrong(latestWrongIds)}
                  className="h-9 px-3 text-xs font-bold rounded-md border-amber-500/40 text-amber-500 hover:bg-amber-500/10 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  Ôn {latestWrongIds.length} câu sai
                </Button>
              )}
              <Button
                type="button"
                disabled={questions.length === 0}
                onClick={() => startSession(questions, selectedMode)}
                className="h-9 px-4 text-xs font-bold rounded-md bg-[#C6FF33] hover:bg-[#B5F51B] text-black shadow-sm cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Play className="h-3.5 w-3.5 fill-black" />
                <span>Bắt đầu làm bài</span>
              </Button>
            </div>
          </Card>

          {/* Thanh chuyển Tab Câu hỏi / Lịch sử */}
          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("questions")}
              className={cn(
                "h-8 px-3 rounded-md text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer",
                activeTab === "questions"
                  ? "bg-[#7D39EB] text-white border-[#7D39EB]"
                  : "bg-card text-muted-foreground border-border/80 hover:text-foreground"
              )}
            >
              <ListChecks className="h-3.5 w-3.5" />
              <span>Bộ câu hỏi ({questions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={cn(
                "h-8 px-3 rounded-md text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer",
                activeTab === "history"
                  ? "bg-[#7D39EB] text-white border-[#7D39EB]"
                  : "bg-card text-muted-foreground border-border/80 hover:text-foreground"
              )}
            >
              <History className="h-3.5 w-3.5" />
              <span>Lịch sử ({attempts.length})</span>
            </button>
          </div>

          {/* Nội dung Tab (Bảng ghim Header cố định, chỉ cuộn thân bảng) */}
          {activeTab === "questions" ? (
            questions.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center rounded-lg border border-dashed border-border/80 bg-card p-8 text-center gap-3">
                <p className="text-sm font-bold text-foreground">
                  Chưa có câu hỏi nào cho nhiệm vụ này
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setBulkOpen(true)}
                    className="h-9 px-4 text-xs font-bold rounded-md cursor-pointer"
                  >
                    Nhập hàng loạt
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setEditingQuestion(null);
                      setEditorOpen(true);
                    }}
                    className="h-9 px-4 text-xs font-bold rounded-md bg-[#C6FF33] hover:bg-[#B5F51B] text-black cursor-pointer"
                  >
                    Thêm câu hỏi
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 rounded-lg border border-border/80 bg-card flex flex-col overflow-hidden">
                <div className="flex-1 min-h-0 overflow-y-auto">
                  <table className="w-full table-fixed text-left border-collapse">
                    <thead className="sticky top-0 z-20">
                      <tr className="border-b border-border/80 bg-card text-[11px] font-bold text-muted-foreground shadow-xs">
                        <th className="w-[52px] py-3 px-3 text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                          #
                        </th>
                        <th className="py-3 px-3 bg-muted/95 backdrop-blur-md border-b border-border/80">
                          Câu hỏi &amp; Đáp án đúng
                        </th>
                        <th className="w-[96px] py-3 px-3 pr-4 text-right bg-muted/95 backdrop-blur-md border-b border-border/80">
                          Thao tác
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50 text-xs">
                      {questions.map((q, idx) => (
                        <tr key={q.id} className="hover:bg-muted/30 transition-colors">
                          <td className="py-3 px-3 text-center font-mono font-bold text-muted-foreground align-top">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 space-y-1.5">
                            <p className="text-sm font-bold text-foreground leading-snug">
                              {q.question}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {q.options.map((opt, oIdx) => {
                                const isRight = oIdx === q.correctIndex;
                                return (
                                  <span
                                    key={oIdx}
                                    className={cn(
                                      "px-2 py-0.5 rounded-md text-[11px] border inline-flex items-center gap-1",
                                      isRight
                                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-[#C6FF33] font-bold"
                                        : "bg-background/60 border-border/60 text-muted-foreground"
                                    )}
                                  >
                                    <span className="font-mono font-bold">
                                      {OPTION_LETTERS[oIdx]}.
                                    </span>
                                    <span>{opt}</span>
                                    {isRight && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                                  </span>
                                );
                              })}
                            </div>
                            {q.explanation && (
                              <p className="text-[11px] text-muted-foreground">
                                Giải thích: {q.explanation}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3 pr-4 text-right align-top">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => {
                                  setEditingQuestion(q);
                                  setEditorOpen(true);
                                }}
                                className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-[#7D39EB] hover:border-[#7D39EB]/50 cursor-pointer"
                                title="Chỉnh sửa câu hỏi"
                                aria-label="Chỉnh sửa câu hỏi"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => handleDeleteQuestion(q.id)}
                                className="h-8 w-8 rounded-md border-border/80 text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 cursor-pointer"
                                title="Xoá câu hỏi"
                                aria-label="Xoá câu hỏi"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          ) : attempts.length === 0 ? (
            <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-border/80 bg-card p-8 text-xs text-muted-foreground">
              Chưa có lượt làm bài nào.
            </div>
          ) : (
            <div className="flex-1 min-h-0 rounded-lg border border-border/80 bg-card flex flex-col overflow-hidden">
              <div className="flex-1 min-h-0 overflow-y-auto">
                <table className="w-full table-fixed text-left border-collapse">
                  <thead className="sticky top-0 z-20">
                    <tr className="border-b border-border/80 bg-card text-[11px] font-bold text-muted-foreground shadow-xs">
                      <th className="py-3 px-3 bg-muted/95 backdrop-blur-md border-b border-border/80">
                        Thời điểm
                      </th>
                      <th className="w-[110px] py-3 px-2 text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                        Chế độ
                      </th>
                      <th className="w-[110px] py-3 px-2 text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                        Kết quả
                      </th>
                      <th className="w-[100px] py-3 px-2 text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                        Điểm
                      </th>
                      <th className="w-[100px] py-3 px-2 text-center bg-muted/95 backdrop-blur-md border-b border-border/80">
                        Thời gian
                      </th>
                      <th className="w-[96px] py-3 px-3 pr-4 text-right bg-muted/95 backdrop-blur-md border-b border-border/80">
                        Ôn lại
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50 text-xs">
                    {attempts.map((att) => (
                      <tr key={att.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-3 font-mono text-foreground">
                          {new Date(att.completedAt).toLocaleString("vi-VN")}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-md text-[10px] font-bold border",
                              att.mode === "exam"
                                ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                                : "bg-[#7D39EB]/15 text-[#7D39EB] border-[#7D39EB]/30"
                            )}
                          >
                            {att.mode === "exam" ? "Thi thử" : "Ôn tập"}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center font-mono font-bold text-foreground">
                          {att.correctCount}/{att.totalQuestions} ({att.percentage}%)
                        </td>
                        <td className="py-3 px-2 text-center font-mono font-bold text-[#7D39EB] dark:text-[#C6FF33]">
                          {att.score10.toFixed(2)}
                        </td>
                        <td className="py-3 px-2 text-center font-mono text-muted-foreground">
                          {formatDuration(att.durationSeconds)}
                        </td>
                        <td className="py-3 px-3 pr-4 text-right">
                          {att.wrongQuestionIds.length > 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => handleRetryWrong(att.wrongQuestionIds)}
                              className="h-8 w-8 rounded-md border-amber-500/40 text-amber-500 hover:bg-amber-500/10 cursor-pointer"
                              title={`Làm lại ${att.wrongQuestionIds.length} câu sai`}
                              aria-label={`Làm lại ${att.wrongQuestionIds.length} câu sai`}
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal thêm / sửa từng câu hỏi */}
      <TaskQuizEditorModal
        open={editorOpen}
        onOpenChange={setEditorOpen}
        initialQuestion={editingQuestion}
        onSave={handleSaveSingleQuestion}
      />

      {/* Modal nhập hàng loạt */}
      <TaskQuizBulkImportModal
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        onImport={handleImportQuestions}
      />
    </div>
  );
}
