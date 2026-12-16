"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { TaskQuizQuestion, TaskQuizMode, TaskQuizAttempt } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Award,
  Send,
  ArrowLeft,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

export interface PreparedQuizQuestion {
  originalId: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function prepareQuizSession(
  questions: TaskQuizQuestion[],
  shuffleQuestions: boolean,
  shuffleOptions: boolean
): PreparedQuizQuestion[] {
  const ordered = shuffleQuestions ? shuffleArray(questions) : [...questions];
  return ordered.map((q) => {
    if (!shuffleOptions) {
      return {
        originalId: q.id,
        question: q.question,
        options: [...q.options],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      };
    }

    const indexed = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));
    const mixed = shuffleArray(indexed);
    return {
      originalId: q.id,
      question: q.question,
      options: mixed.map((m) => m.text),
      correctIndex: mixed.findIndex((m) => m.isCorrect),
      explanation: q.explanation,
    };
  });
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface TaskQuizRunnerProps {
  mode: TaskQuizMode;
  questions: PreparedQuizQuestion[];
  examDurationMinutes: number;
  isTaskCompleted: boolean;
  onFinish: (attempt: TaskQuizAttempt) => void;
  onRetryWrong: (wrongIds: string[]) => void;
  onRestart: () => void;
  onExit: () => void;
  onMarkTaskCompleted: () => void;
}

export function TaskQuizRunner({
  mode,
  questions,
  examDurationMinutes,
  isTaskCompleted,
  onFinish,
  onRetryWrong,
  onRestart,
  onExit,
  onMarkTaskCompleted,
}: TaskQuizRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong" | "correct" | "unanswered">("all");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(
    Math.max(1, examDurationMinutes) * 60
  );

  const submittedRef = useRef(false);
  const startTimeRef = useRef(Date.now());

  // Reset khi bộ câu hỏi thay đổi
  useEffect(() => {
    setCurrentIndex(0);
    setAnswers({});
    setFlagged(new Set());
    setIsSubmitted(false);
    setReviewFilter("all");
    setElapsedSeconds(0);
    setRemainingSeconds(Math.max(1, examDurationMinutes) * 60);
    submittedRef.current = false;
    startTimeRef.current = Date.now();
  }, [questions, examDurationMinutes, mode]);

  const finishAndRecord = useCallback(
    (finalAnswers: Record<number, number>) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setIsSubmitted(true);

      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - startTimeRef.current) / 1000)
      );
      setElapsedSeconds(durationSeconds);

      let correctCount = 0;
      const wrongIds: string[] = [];

      questions.forEach((q, idx) => {
        if (finalAnswers[idx] === q.correctIndex) {
          correctCount++;
        } else {
          wrongIds.push(q.originalId);
        }
      });

      const total = questions.length;
      const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
      const score10 = total > 0 ? Math.round((correctCount / total) * 1000) / 100 : 0;

      onFinish({
        id: `att-${Date.now().toString(36)}`,
        mode,
        totalQuestions: total,
        correctCount,
        score10,
        percentage,
        durationSeconds,
        wrongQuestionIds: wrongIds,
        completedAt: new Date().toISOString(),
      });
    },
    [questions, mode, onFinish]
  );

  // Đồng hồ đếm giờ
  useEffect(() => {
    if (isSubmitted) return;
    const timer = setInterval(() => {
      const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setElapsedSeconds(secs);
      if (mode === "exam") {
        const left = Math.max(1, examDurationMinutes) * 60 - secs;
        setRemainingSeconds(Math.max(0, left));
        if (left <= 0) {
          clearInterval(timer);
          finishAndRecord(answers);
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isSubmitted, mode, examDurationMinutes, answers, finishAndRecord]);

  const currentQuestion = questions[currentIndex];
  const selectedOption = answers[currentIndex];
  const isCurrentAnswered = selectedOption !== undefined;

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (isSubmitted) return;
      // Ở chế độ Ôn tập: chọn 1 lần hiện kết quả ngay
      if (mode === "practice" && answers[currentIndex] !== undefined) return;
      setAnswers((prev) => ({ ...prev, [currentIndex]: optIdx }));
    },
    [isSubmitted, mode, answers, currentIndex]
  );

  const handleToggleFlag = () => {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(currentIndex)) next.delete(currentIndex);
      else next.add(currentIndex);
      return next;
    });
  };

  // Phím tắt 1..6 chọn đáp án, mũi tên trái/phải chuyển câu
  useEffect(() => {
    if (isSubmitted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key >= "1" && e.key <= "6") {
        const idx = parseInt(e.key, 10) - 1;
        if (currentQuestion && idx < currentQuestion.options.length) {
          handleSelectOption(idx);
        }
      } else if (e.key === "ArrowRight") {
        if (currentIndex < questions.length - 1) setCurrentIndex((i) => i + 1);
      } else if (e.key === "ArrowLeft") {
        if (currentIndex > 0) setCurrentIndex((i) => i - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSubmitted, currentQuestion, currentIndex, questions.length, handleSelectOption]);

  const summary = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    const wrongIds: string[] = [];

    questions.forEach((q, idx) => {
      const ans = answers[idx];
      if (ans === undefined) {
        unanswered++;
        wrongIds.push(q.originalId);
      } else if (ans === q.correctIndex) {
        correct++;
      } else {
        wrong++;
        wrongIds.push(q.originalId);
      }
    });

    const total = questions.length;
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
    const score10 = total > 0 ? Math.round((correct / total) * 1000) / 100 : 0;

    return { correct, wrong, unanswered, total, percentage, score10, wrongIds };
  }, [questions, answers]);

  const answeredCount = Object.keys(answers).length;

  // =========================================================================
  // MÀN HÌNH KẾT QUẢ & XEM LẠI CHI TIẾT
  // =========================================================================
  if (isSubmitted) {
    const filteredReview = questions
      .map((q, idx) => ({ q, idx, userAns: answers[idx] }))
      .filter(({ q, userAns }) => {
        if (reviewFilter === "correct") return userAns === q.correctIndex;
        if (reviewFilter === "wrong") return userAns !== undefined && userAns !== q.correctIndex;
        if (reviewFilter === "unanswered") return userAns === undefined;
        return true;
      });

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-hidden">
        {/* Thanh tóm tắt kết quả (ghim cố định) */}
        <Card className="shrink-0 rounded-lg border border-border/80 bg-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-lg bg-[#7D39EB]/15 text-[#7D39EB] flex items-center justify-center shrink-0">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl sm:text-3xl font-bold font-mono text-foreground">
                    {summary.score10.toFixed(2)}
                  </span>
                  <span className="text-xs font-mono font-bold text-muted-foreground">/ 10</span>
                  <span className="px-2 py-0.5 rounded-md text-xs font-bold font-mono bg-[#C6FF33]/20 text-[#1F3E00] dark:text-[#C6FF33] border border-[#C6FF33]/40">
                    {summary.percentage}%
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono mt-0.5">
                  <span className="text-emerald-500 font-bold">Đúng: {summary.correct}</span>
                  <span className="text-destructive font-bold">Sai: {summary.wrong}</span>
                  {summary.unanswered > 0 && <span>Bỏ qua: {summary.unanswered}</span>}
                  <span>Thời gian: {formatSeconds(elapsedSeconds)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center flex-wrap gap-2">
              {summary.wrongIds.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onRetryWrong(summary.wrongIds)}
                  className="h-9 px-3.5 text-xs font-bold rounded-md border-amber-500/40 text-amber-500 hover:bg-amber-500/10 cursor-pointer"
                >
                  Làm lại {summary.wrongIds.length} câu sai
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={onRestart}
                className="h-9 px-3.5 text-xs font-bold rounded-md cursor-pointer"
              >
                Làm lại toàn bộ
              </Button>
              {!isTaskCompleted && (
                <Button
                  type="button"
                  onClick={onMarkTaskCompleted}
                  className="h-9 px-4 text-xs font-bold rounded-md bg-[#C6FF33] hover:bg-[#B5F51B] text-black cursor-pointer"
                >
                  Đánh dấu hoàn thành nhiệm vụ
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={onExit}
                className="h-9 px-3 text-xs font-bold rounded-md cursor-pointer"
              >
                Quay lại bộ câu hỏi
              </Button>
            </div>
          </div>

          {/* Bộ lọc xem lại */}
          <div className="flex items-center gap-1.5 pt-2 border-t border-border/50 flex-wrap">
            {[
              { key: "all", label: `Tất cả (${summary.total})` },
              { key: "wrong", label: `Câu sai (${summary.wrong})` },
              { key: "correct", label: `Câu đúng (${summary.correct})` },
              ...(summary.unanswered > 0
                ? [{ key: "unanswered", label: `Chưa làm (${summary.unanswered})` }]
                : []),
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setReviewFilter(tab.key as any)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer",
                  reviewFilter === tab.key
                    ? "bg-[#7D39EB] text-white"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </Card>

        {/* Danh sách xem lại chi tiết (cuộn nội bộ) */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
          {filteredReview.map(({ q, idx, userAns }) => {
            const isCorrect = userAns === q.correctIndex;
            return (
              <Card
                key={`${q.originalId}-${idx}`}
                className={cn(
                  "rounded-lg border p-4 space-y-2.5 bg-card",
                  isCorrect ? "border-emerald-500/30" : "border-destructive/40"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-foreground leading-snug">
                    <span className="font-mono text-[#7D39EB] mr-2">Câu {idx + 1}.</span>
                    {q.question}
                  </p>
                  {isCorrect ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500 text-[11px] font-bold shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Đúng
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-destructive/15 text-destructive text-[11px] font-bold shrink-0">
                      <XCircle className="h-3.5 w-3.5" /> {userAns === undefined ? "Chưa làm" : "Sai"}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((opt, oIdx) => {
                    const isRightOpt = oIdx === q.correctIndex;
                    const isPicked = oIdx === userAns;
                    return (
                      <div
                        key={oIdx}
                        className={cn(
                          "px-3 py-2 rounded-md border text-xs flex items-center gap-2",
                          isRightOpt
                            ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-600 dark:text-[#C6FF33] font-bold"
                            : isPicked
                            ? "bg-destructive/15 border-destructive/50 text-destructive font-bold"
                            : "bg-background/50 border-border/60 text-muted-foreground"
                        )}
                      >
                        <span className="font-mono font-bold shrink-0">
                          {OPTION_LETTERS[oIdx]}.
                        </span>
                        <span className="flex-1 break-words">{opt}</span>
                        {isRightOpt && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                        {isPicked && !isRightOpt && <XCircle className="h-3.5 w-3.5 shrink-0" />}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <div className="p-2.5 rounded-md bg-muted/50 border border-border/60 text-xs text-muted-foreground">
                    <span className="font-bold text-foreground mr-1">Giải thích:</span>
                    {q.explanation}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH ĐANG LÀM BÀI (ÔN TẬP / THI THỬ)
  // =========================================================================
  if (!currentQuestion) return null;

  const isLowTime = mode === "exam" && remainingSeconds <= 60;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
      {/* Thanh trạng thái trên cùng */}
      <div className="shrink-0 flex items-center justify-between gap-2 bg-card border border-border/80 rounded-lg px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="h-8 w-8 rounded-md border border-border/80 bg-background hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
            title="Thoát phiên làm bài"
            aria-label="Thoát phiên làm bài"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span
            className={cn(
              "px-2 py-0.5 rounded-md text-[11px] font-bold border",
              mode === "exam"
                ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                : "bg-[#7D39EB]/15 text-[#7D39EB] border-[#7D39EB]/30"
            )}
          >
            {mode === "exam" ? "Thi thử" : "Ôn tập"}
          </span>
          <span className="text-xs font-mono font-bold text-muted-foreground">
            Câu {currentIndex + 1}/{questions.length} • Đã chọn {answeredCount}/{questions.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono text-xs font-bold",
              isLowTime
                ? "bg-destructive/15 border-destructive/50 text-destructive"
                : "bg-background border-border/80 text-foreground"
            )}
          >
            {isLowTime ? <AlertTriangle className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5 text-[#7D39EB]" />}
            <span>
              {mode === "exam" ? formatSeconds(remainingSeconds) : formatSeconds(elapsedSeconds)}
            </span>
          </div>

          <Button
            type="button"
            onClick={() => finishAndRecord(answers)}
            className="h-8 px-3 text-xs font-bold rounded-md bg-[#C6FF33] hover:bg-[#B5F51B] text-black cursor-pointer inline-flex items-center gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Nộp bài</span>
          </Button>
        </div>
      </div>

      {/* Khu vực làm bài: Câu hỏi bên trái + Lưới điều hướng bên phải */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
        {/* Cột câu hỏi chính */}
        <Card className="lg:col-span-8 xl:col-span-9 rounded-lg border border-border/80 bg-card p-4 sm:p-6 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-1">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base sm:text-lg font-bold text-foreground leading-relaxed">
                <span className="font-mono text-[#7D39EB] mr-2">Câu {currentIndex + 1}.</span>
                {currentQuestion.question}
              </h3>
              <button
                type="button"
                onClick={handleToggleFlag}
                className={cn(
                  "h-8 w-8 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
                  flagged.has(currentIndex)
                    ? "bg-amber-500/20 border-amber-500/50 text-amber-500"
                    : "bg-background border-border/80 text-muted-foreground hover:text-foreground"
                )}
                title={flagged.has(currentIndex) ? "Bỏ đánh dấu cờ" : "Đánh dấu xem lại"}
                aria-label="Đánh dấu xem lại"
              >
                <Flag className="h-4 w-4" />
              </button>
            </div>

            {/* Danh sách đáp án */}
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrectOpt = idx === currentQuestion.correctIndex;
                const showPracticeFeedback = mode === "practice" && isCurrentAnswered;

                let stateClass =
                  "border-border/80 bg-background/60 hover:border-[#7D39EB]/60 hover:bg-[#7D39EB]/5 text-foreground";
                if (showPracticeFeedback) {
                  if (isCorrectOpt) {
                    stateClass =
                      "border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-[#C6FF33] font-bold";
                  } else if (isSelected) {
                    stateClass =
                      "border-destructive bg-destructive/15 text-destructive font-bold";
                  } else {
                    stateClass = "border-border/50 bg-background/40 text-muted-foreground opacity-70";
                  }
                } else if (isSelected) {
                  stateClass =
                    "border-[#7D39EB] bg-[#7D39EB]/15 text-foreground font-bold ring-1 ring-[#7D39EB]/40";
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    className={cn(
                      "w-full text-left p-3.5 rounded-lg border flex items-center gap-3 transition-colors cursor-pointer",
                      stateClass
                    )}
                  >
                    <span
                      className={cn(
                        "h-7 w-7 rounded-md font-mono font-bold text-xs flex items-center justify-center shrink-0 border",
                        showPracticeFeedback && isCorrectOpt
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : showPracticeFeedback && isSelected
                          ? "bg-destructive border-destructive text-white"
                          : isSelected
                          ? "bg-[#7D39EB] border-[#7D39EB] text-white"
                          : "bg-card border-border/80 text-muted-foreground"
                      )}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-sm flex-1 break-words">{opt}</span>
                    {showPracticeFeedback && isCorrectOpt && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    )}
                    {showPracticeFeedback && isSelected && !isCorrectOpt && (
                      <XCircle className="h-4 w-4 text-destructive shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Giải thích ngay ở chế độ Ôn tập */}
            {mode === "practice" && isCurrentAnswered && currentQuestion.explanation && (
              <div className="p-3.5 rounded-lg bg-[#7D39EB]/10 border border-[#7D39EB]/30 text-xs sm:text-sm text-foreground space-y-1">
                <p className="font-bold text-[#7D39EB] text-xs">
                  Giải thích
                </p>
                <p className="leading-relaxed">{currentQuestion.explanation}</p>
              </div>
            )}
          </div>

          {/* Điều hướng câu trước / câu sau */}
          <div className="shrink-0 pt-3 mt-3 border-t border-border/60 flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="h-9 px-3.5 text-xs font-bold rounded-md cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Câu trước
            </Button>

            {currentIndex < questions.length - 1 ? (
              <Button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="h-9 px-4 text-xs font-bold rounded-md bg-[#7D39EB] hover:bg-[#6D28D9] text-white cursor-pointer"
              >
                Câu tiếp
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => finishAndRecord(answers)}
                className="h-9 px-4 text-xs font-bold rounded-md bg-[#C6FF33] hover:bg-[#B5F51B] text-black cursor-pointer"
              >
                Hoàn thành &amp; Chấm điểm
              </Button>
            )}
          </div>
        </Card>

        {/* Cột lưới câu hỏi (Question Navigator) */}
        <Card className="lg:col-span-4 xl:col-span-3 rounded-lg border border-border/80 bg-card p-3.5 flex flex-col min-h-0 overflow-hidden">
          <div className="shrink-0 flex items-center justify-between pb-2 mb-2 border-b border-border/60">
            <span className="text-xs font-bold text-muted-foreground">
              Danh sách câu
            </span>
            <button
              type="button"
              onClick={onRestart}
              className="h-7 w-7 rounded-md border border-border/70 bg-background hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer"
              title="Làm lại từ đầu"
              aria-label="Làm lại từ đầu"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
              {questions.map((q, idx) => {
                const ans = answers[idx];
                const isCurrent = idx === currentIndex;
                const isFlagged = flagged.has(idx);
                const isPracticeAnswered = mode === "practice" && ans !== undefined;

                let cellStyle =
                  "bg-background border-border/70 text-muted-foreground hover:border-[#7D39EB]/60";
                if (isPracticeAnswered) {
                  cellStyle =
                    ans === q.correctIndex
                      ? "bg-emerald-500/20 border-emerald-500/60 text-emerald-500"
                      : "bg-destructive/20 border-destructive/60 text-destructive";
                } else if (ans !== undefined) {
                  cellStyle = "bg-[#7D39EB]/20 border-[#7D39EB]/60 text-[#7D39EB]";
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={cn(
                      "relative h-8 rounded-md border font-mono text-xs font-bold flex items-center justify-center transition-colors cursor-pointer",
                      cellStyle,
                      isCurrent && "ring-2 ring-[#C6FF33] border-[#C6FF33] text-foreground"
                    )}
                  >
                    {idx + 1}
                    {isFlagged && (
                      <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-amber-500" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
