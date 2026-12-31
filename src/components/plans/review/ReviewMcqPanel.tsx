"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  ReviewMcqQuestion,
  SubjectReviewSet,
} from "@/lib/reviewTypes";
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Import,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ReviewMcqPanelProps {
  reviewSet: SubjectReviewSet;
  initialChapterId?: string | null;
  initialOnlyWrong?: boolean;
  importableTaskQuizCount: number;
  onAnswerMcq: (questionId: string, optionIndex: number, isCorrect: boolean) => void;
  onToggleBookmark: (questionId: string) => void;
  onImportFromTaskQuizzes: () => void;
  onAddMcq: () => void;
  onEditMcq: (q: ReviewMcqQuestion) => void;
  onDeleteMcq: (id: string) => void;
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function ReviewMcqPanel({
  reviewSet,
  initialChapterId,
  initialOnlyWrong,
  importableTaskQuizCount,
  onAnswerMcq,
  onToggleBookmark,
  onImportFromTaskQuizzes,
  onAddMcq,
  onEditMcq,
  onDeleteMcq,
}: ReviewMcqPanelProps) {
  const { content, progress, config } = reviewSet;
  const [mode, setMode] = useState<"study" | "sprint">("study");
  const [chapterFilter, setChapterFilter] = useState<string>(initialChapterId || "ALL");
  const [statusFilter, setStatusFilter] = useState<"all" | "unanswered" | "wrong" | "bookmarked">(
    initialOnlyWrong ? "wrong" : "all"
  );
  const [currentIndex, setCurrentIndex] = useState(0);

  // Chế độ Đấu nhanh bấm giờ
  const [sprintQuestions, setSprintQuestions] = useState<ReviewMcqQuestion[]>([]);
  const [sprintAnswers, setSprintAnswers] = useState<Record<string, number>>({});
  const [sprintTimeLeft, setSprintTimeLeft] = useState(15 * 60);
  const [sprintSubmitted, setSprintSubmitted] = useState(false);

  const filteredQuestions = useMemo(() => {
    return content.mcqs.filter((q) => {
      if (chapterFilter !== "ALL" && q.chapterId !== chapterFilter) return false;
      if (statusFilter === "unanswered") return progress.mcqAnswers[q.id] === undefined;
      if (statusFilter === "wrong") return progress.mcqWrongIds.includes(q.id);
      if (statusFilter === "bookmarked") return progress.mcqBookmarks.includes(q.id);
      return true;
    });
  }, [content.mcqs, chapterFilter, statusFilter, progress.mcqAnswers, progress.mcqWrongIds, progress.mcqBookmarks]);

  const safeIndex = Math.min(currentIndex, Math.max(0, filteredQuestions.length - 1));
  const currentQuestion = filteredQuestions[safeIndex] || null;

  useEffect(() => {
    setCurrentIndex(0);
  }, [chapterFilter, statusFilter]);

  const handleSelectOption = useCallback(
    (q: ReviewMcqQuestion, optIdx: number) => {
      onAnswerMcq(q.id, optIdx, optIdx === q.correctIndex);
    },
    [onAnswerMcq]
  );

  // Phím tắt 1-4 và mũi tên trái/phải trong chế độ Học sâu
  useEffect(() => {
    if (mode !== "study" || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      if (e.key === "ArrowRight") {
        setCurrentIndex((i) => Math.min(filteredQuestions.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < currentQuestion.options.length) {
          handleSelectOption(currentQuestion, idx);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, currentQuestion, filteredQuestions.length, handleSelectOption]);

  // Timer cho Đấu nhanh
  useEffect(() => {
    if (mode !== "sprint" || sprintQuestions.length === 0 || sprintSubmitted) return;
    const timer = window.setInterval(() => {
      setSprintTimeLeft((t) => {
        if (t <= 1) {
          setSprintSubmitted(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, sprintQuestions.length, sprintSubmitted]);

  const startSprint = () => {
    const core = [...content.mcqs.filter((q) => q.priority === "core")].sort(
      () => Math.random() - 0.5
    );
    const foundation = [...content.mcqs.filter((q) => q.priority !== "core")].sort(
      () => Math.random() - 0.5
    );
    const targetCount = Math.min(20, content.mcqs.length);
    const coreCount = Math.min(core.length, Math.round(targetCount * 0.7));
    const foundationCount = Math.min(foundation.length, targetCount - coreCount);
    const picked = [
      ...core.slice(0, coreCount),
      ...foundation.slice(0, foundationCount),
      ...core.slice(coreCount),
      ...foundation.slice(foundationCount),
    ]
      .slice(0, targetCount)
      .sort(() => Math.random() - 0.5);

    setSprintQuestions(picked);
    setSprintAnswers({});
    setSprintTimeLeft(Math.max(5, Math.round(targetCount * 0.75)) * 60);
    setSprintSubmitted(false);
    setMode("sprint");
  };

  const submitSprint = () => {
    setSprintSubmitted(true);
    sprintQuestions.forEach((q) => {
      const chosen = sprintAnswers[q.id];
      if (chosen !== undefined) {
        onAnswerMcq(q.id, chosen, chosen === q.correctIndex);
      }
    });
  };

  const formatClock = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  const sprintCorrectCount = sprintQuestions.filter(
    (q) => sprintAnswers[q.id] === q.correctIndex
  ).length;
  const maxMcqScale = (config.weights.mcq || 30) / 10;

  return (
    <div className="space-y-4">
      {/* Thanh chế độ + Công cụ */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center p-0.5 rounded-md bg-muted/60 border border-border/70">
          <button
            type="button"
            onClick={() => setMode("study")}
            className={cn(
              "px-3 h-8 rounded-sm text-xs font-medium cursor-pointer",
              mode === "study"
                ? "bg-card text-foreground font-semibold border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Học sâu ({content.mcqs.length})
          </button>
          <button
            type="button"
            onClick={() => {
              if (sprintQuestions.length === 0) startSprint();
              else setMode("sprint");
            }}
            disabled={content.mcqs.length === 0}
            className={cn(
              "px-3 h-8 rounded-sm text-xs font-medium cursor-pointer disabled:opacity-50",
              mode === "sprint"
                ? "bg-card text-foreground font-semibold border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Đấu nhanh bấm giờ
          </button>
        </div>

        <div className="flex items-center gap-2">
          {importableTaskQuizCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onImportFromTaskQuizzes}
              className="h-8 px-2.5 rounded-md text-xs font-medium border-border/80 bg-card hover:bg-muted cursor-pointer gap-1.5"
              title="Nhập thêm câu trắc nghiệm từ các nhiệm vụ Trắc nghiệm cùng môn"
            >
              <Import className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Nhập từ nhiệm vụ ({importableTaskQuizCount})</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onAddMcq}
            className="h-8 w-8 rounded-md border-border/80 bg-card hover:bg-muted cursor-pointer"
            title="Thêm câu trắc nghiệm"
            aria-label="Thêm câu trắc nghiệm"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* CHẾ ĐỘ 1: HỌC SÂU */}
      {mode === "study" && (
        <div className="space-y-3.5">
          {/* Bộ lọc trạng thái & chương */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "all", label: `Tất cả (${content.mcqs.length})` },
                  {
                    id: "unanswered",
                    label: `Chưa làm (${
                      content.mcqs.filter((q) => progress.mcqAnswers[q.id] === undefined).length
                    })`,
                  },
                  { id: "wrong", label: `Làm sai (${progress.mcqWrongIds.length})` },
                  { id: "bookmarked", label: `Đánh dấu (${progress.mcqBookmarks.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={cn(
                    "h-7 px-2.5 rounded-md border text-xs font-medium whitespace-nowrap cursor-pointer",
                    statusFilter === f.id
                      ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB] font-semibold"
                      : "bg-card border-border/70 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {content.chapters.length > 0 && (
              <select
                value={chapterFilter}
                onChange={(e) => setChapterFilter(e.target.value)}
                className="h-8 px-2.5 rounded-md border border-border/80 bg-card text-xs font-medium text-foreground"
              >
                <option value="ALL">Tất cả chương</option>
                {content.chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.code} · {ch.shortTitle}
                  </option>
                ))}
              </select>
            )}
          </div>

          {currentQuestion ? (
            <div className="rounded-lg border border-border/80 bg-card overflow-hidden">
              {/* Header câu hỏi */}
              <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-xs bg-[#7D39EB] text-white font-mono text-xs font-semibold shrink-0">
                    {currentQuestion.code}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-muted-foreground">
                    Câu {safeIndex + 1}/{filteredQuestions.length}
                  </span>
                  {currentQuestion.sourceRef && (
                    <span className="hidden sm:inline text-xs font-mono text-muted-foreground truncate">
                      · {currentQuestion.sourceRef}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onToggleBookmark(currentQuestion.id)}
                    className={cn(
                      "h-8 w-8 rounded-md cursor-pointer",
                      progress.mcqBookmarks.includes(currentQuestion.id)
                        ? "text-[#7D39EB] dark:text-[#C6FF33]"
                        : "text-muted-foreground"
                    )}
                    title="Đánh dấu ôn lại"
                    aria-label="Đánh dấu ôn lại"
                  >
                    <Bookmark
                      className={cn(
                        "h-4 w-4",
                        progress.mcqBookmarks.includes(currentQuestion.id) && "fill-current"
                      )}
                    />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onEditMcq(currentQuestion)}
                    className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Sửa câu hỏi"
                    aria-label="Sửa câu hỏi"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onDeleteMcq(currentQuestion.id)}
                    className="h-8 w-8 rounded-md text-muted-foreground hover:text-destructive cursor-pointer"
                    title="Xóa câu hỏi"
                    aria-label="Xóa câu hỏi"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Nội dung & 4 đáp án */}
              <div className="p-4 sm:p-5 space-y-4">
                <p className="text-sm sm:text-base font-medium text-foreground leading-relaxed">
                  {currentQuestion.question}
                </p>

                <div className="space-y-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const selectedIdx = progress.mcqAnswers[currentQuestion.id];
                    const hasAnswered = selectedIdx !== undefined;
                    const isSelected = selectedIdx === idx;
                    const isCorrectOpt = idx === currentQuestion.correctIndex;

                    let stateStyle =
                      "border-border/80 bg-background hover:bg-muted/40 text-foreground";
                    if (hasAnswered) {
                      if (isCorrectOpt) {
                        stateStyle =
                          "border-emerald-500/60 bg-emerald-500/10 text-foreground font-medium";
                      } else if (isSelected) {
                        stateStyle =
                          "border-rose-500/60 bg-rose-500/10 text-foreground";
                      } else {
                        stateStyle = "border-border/50 bg-background/50 text-muted-foreground";
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(currentQuestion, idx)}
                        className={cn(
                          "w-full min-h-[44px] px-3.5 py-2.5 rounded-md border text-left text-xs sm:text-sm transition-colors cursor-pointer flex items-start gap-3",
                          stateStyle
                        )}
                      >
                        <span
                          className={cn(
                            "h-6 w-6 rounded-xs border font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5",
                            hasAnswered && isCorrectOpt
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : hasAnswered && isSelected
                              ? "bg-rose-500 border-rose-500 text-white"
                              : "bg-muted/50 border-border/80 text-muted-foreground"
                          )}
                        >
                          {LETTERS[idx] || idx + 1}
                        </span>
                        <span className="flex-1 leading-relaxed">{opt}</span>
                        {hasAnswered && isCorrectOpt && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-1" />
                        )}
                        {hasAnswered && isSelected && !isCorrectOpt && (
                          <XCircle className="h-4 w-4 text-rose-500 shrink-0 mt-1" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Giải thích chi tiết ngay sau khi chọn */}
                {progress.mcqAnswers[currentQuestion.id] !== undefined && (
                  <div className="p-3.5 rounded-md border border-border/80 bg-muted/25 space-y-1">
                    <div className="text-xs font-semibold text-foreground">
                      Giải thích đáp án {LETTERS[currentQuestion.correctIndex]}
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {currentQuestion.explanation || "Không có giải thích bổ sung."}
                    </p>
                  </div>
                )}

                {/* Điều hướng Trước / Sau */}
                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={safeIndex <= 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="h-9 px-3 rounded-md text-xs font-medium cursor-pointer gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Câu trước</span>
                  </Button>
                  <span className="hidden sm:inline text-[11px] font-mono text-muted-foreground">
                    Phím tắt: 1–4 chọn đáp án · ←/→ chuyển câu
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={safeIndex >= filteredQuestions.length - 1}
                    onClick={() =>
                      setCurrentIndex((i) => Math.min(filteredQuestions.length - 1, i + 1))
                    }
                    className="h-9 px-3 rounded-md text-xs font-medium cursor-pointer gap-1"
                  >
                    <span>Câu tiếp</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-muted-foreground rounded-lg border border-border/80 bg-card">
              Không có câu trắc nghiệm nào khớp bộ lọc.
            </div>
          )}
        </div>
      )}

      {/* CHẾ ĐỘ 2: ĐẤU NHANH BẤM GIỜ */}
      {mode === "sprint" && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg border border-border/80 bg-card flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted font-mono tabular-nums text-xs font-semibold text-foreground">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{formatClock(sprintTimeLeft)}</span>
              </div>
              <span className="text-xs font-mono tabular-nums text-muted-foreground">
                Đã chọn {Object.keys(sprintAnswers).length}/{sprintQuestions.length} câu
              </span>
            </div>

            <div className="flex items-center gap-2">
              {sprintSubmitted ? (
                <>
                  <span className="px-2.5 py-1 rounded-md bg-[#C6FF33] text-[#7D39EB] font-mono tabular-nums text-xs font-semibold">
                    {sprintCorrectCount}/{sprintQuestions.length} đúng ·{" "}
                    {((sprintCorrectCount / Math.max(1, sprintQuestions.length)) * maxMcqScale).toFixed(2)}
                    /{maxMcqScale.toFixed(1)}đ
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={startSprint}
                    className="h-8 px-3 rounded-md text-xs font-medium cursor-pointer gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Làm đề mới</span>
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={submitSprint}
                  className="h-8 px-3.5 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer gap-1.5"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Nộp bài chấm điểm</span>
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {sprintQuestions.map((q, qIdx) => {
              const chosen = sprintAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="p-4 rounded-lg border border-border/80 bg-card space-y-3"
                >
                  <div className="flex items-start gap-2">
                    <span className="px-1.5 py-0.5 rounded-xs bg-muted font-mono text-[11px] font-semibold text-muted-foreground shrink-0">
                      {qIdx + 1}
                    </span>
                    <p className="text-xs sm:text-sm font-medium text-foreground leading-relaxed">
                      {q.question}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const isChosen = chosen === oIdx;
                      const isCorrect = oIdx === q.correctIndex;
                      let cls = "border-border/80 bg-background hover:bg-muted/40 text-foreground";
                      if (!sprintSubmitted && isChosen) {
                        cls = "border-[#7D39EB] bg-[#7D39EB]/10 text-foreground font-medium";
                      } else if (sprintSubmitted) {
                        if (isCorrect) {
                          cls = "border-emerald-500/60 bg-emerald-500/10 text-foreground font-medium";
                        } else if (isChosen) {
                          cls = "border-rose-500/60 bg-rose-500/10 text-foreground";
                        } else {
                          cls = "border-border/50 bg-background/50 text-muted-foreground";
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={sprintSubmitted}
                          onClick={() =>
                            setSprintAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={cn(
                            "min-h-[40px] px-3 py-2 rounded-md border text-left text-xs transition-colors cursor-pointer flex items-start gap-2",
                            cls
                          )}
                        >
                          <span className="font-mono font-semibold text-muted-foreground shrink-0">
                            {LETTERS[oIdx]}.
                          </span>
                          <span className="leading-relaxed">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {sprintSubmitted && q.explanation && (
                    <div className="text-xs text-muted-foreground bg-muted/25 p-2.5 rounded-md border border-border/60">
                      <span className="font-medium text-foreground">Đáp án {LETTERS[q.correctIndex]}: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
