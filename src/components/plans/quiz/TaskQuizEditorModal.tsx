"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TaskQuizQuestion } from "@/lib/types";
import {
  HelpCircle,
  ListChecks,
  FileText,
  Plus,
  Trash2,
  Check,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

interface TaskQuizEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuestion?: TaskQuizQuestion | null;
  onSave: (question: TaskQuizQuestion) => void;
}

export function TaskQuizEditorModal({
  open,
  onOpenChange,
  initialQuestion,
  onSave,
}: TaskQuizEditorModalProps) {
  const [questionText, setQuestionText] = useState("");
  const [options, setOptions] = useState<string[]>(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialQuestion) {
      setQuestionText(initialQuestion.question);
      setOptions(
        initialQuestion.options.length >= 2
          ? [...initialQuestion.options]
          : ["", "", "", ""]
      );
      setCorrectIndex(initialQuestion.correctIndex);
      setExplanation(initialQuestion.explanation || "");
    } else {
      setQuestionText("");
      setOptions(["", "", "", ""]);
      setCorrectIndex(0);
      setExplanation("");
    }
    setErrorMsg(null);
  }, [open, initialQuestion]);

  const handleUpdateOption = (idx: number, val: string) => {
    setOptions((prev) => prev.map((item, i) => (i === idx ? val : item)));
  };

  const handleAddOption = () => {
    if (options.length >= 6) return;
    setOptions((prev) => [...prev, ""]);
  };

  const handleRemoveOption = (idx: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
    if (correctIndex === idx) {
      setCorrectIndex(0);
    } else if (correctIndex > idx) {
      setCorrectIndex((prev) => prev - 1);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) {
      setErrorMsg("Vui lòng nhập nội dung câu hỏi.");
      return;
    }

    const cleanedOptions: string[] = [];
    let mappedCorrectIndex = -1;

    options.forEach((opt, idx) => {
      const trimmed = opt.trim();
      if (trimmed) {
        if (idx === correctIndex) {
          mappedCorrectIndex = cleanedOptions.length;
        }
        cleanedOptions.push(trimmed);
      }
    });

    if (cleanedOptions.length < 2) {
      setErrorMsg("Cần nhập ít nhất 2 đáp án.");
      return;
    }

    if (mappedCorrectIndex < 0) {
      setErrorMsg("Đáp án được chọn là đáp án đúng đang bị bỏ trống.");
      return;
    }

    onSave({
      id:
        initialQuestion?.id ||
        `qq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      question: questionText.trim(),
      options: cleanedOptions,
      correctIndex: mappedCorrectIndex,
      explanation: explanation.trim() || undefined,
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto p-5 rounded-lg border border-border/80 bg-card shadow-sm [&>button.absolute]:hidden">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 pb-3 border-b border-border/60 space-y-0">
          <DialogTitle className="text-base font-bold text-foreground">
            {initialQuestion ? "Chỉnh sửa câu hỏi" : "Thêm câu hỏi mới"}
          </DialogTitle>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-8 w-8 rounded-md border border-border/80 bg-background hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            title="Đóng"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </DialogHeader>

        {errorMsg && (
          <div className="p-2.5 rounded-md bg-destructive/15 border border-destructive/30 text-destructive text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nội dung câu hỏi */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <HelpCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Nội dung câu hỏi *</span>
            </Label>
            <Textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
              rows={3}
              className="text-sm rounded-md bg-background/80 border-input focus-visible:ring-primary"
              autoFocus
            />
          </div>

          {/* Danh sách đáp án */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <ListChecks className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>Các đáp án (chọn 1 đáp án đúng) *</span>
              </Label>
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="h-7 w-7 rounded-md border border-border/80 bg-background hover:bg-primary/15 hover:text-primary text-muted-foreground flex items-center justify-center transition-colors cursor-pointer"
                  title="Thêm lựa chọn"
                  aria-label="Thêm lựa chọn"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="space-y-2">
              {options.map((opt, idx) => {
                const isCorrect = correctIndex === idx;
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCorrectIndex(idx)}
                      className={cn(
                        "h-9 w-9 rounded-md border font-mono font-bold text-xs flex items-center justify-center shrink-0 transition-colors cursor-pointer",
                        isCorrect
                          ? "bg-[#C6FF33] border-[#C6FF33] text-black shadow-xs"
                          : "bg-background border-border/80 text-muted-foreground hover:border-primary/60 hover:text-foreground"
                      )}
                      title={`Đặt ${OPTION_LETTERS[idx]} là đáp án đúng`}
                      aria-label={`Đặt ${OPTION_LETTERS[idx]} là đáp án đúng`}
                    >
                      {isCorrect ? <Check className="h-4 w-4 stroke-[3]" /> : OPTION_LETTERS[idx]}
                    </button>
                    <Input
                      value={opt}
                      onChange={(e) => handleUpdateOption(idx, e.target.value)}
                      placeholder={`Đáp án ${OPTION_LETTERS[idx]}...`}
                      className={cn(
                        "h-9 text-xs sm:text-sm rounded-md bg-background/80 flex-1 min-w-0",
                        isCorrect && "border-[#C6FF33]/70"
                      )}
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(idx)}
                        className="h-9 w-9 rounded-md border border-border/70 bg-background hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        title="Xoá lựa chọn"
                        aria-label="Xoá lựa chọn"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Giải thích (tuỳ chọn) */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>Giải thích đáp án (tuỳ chọn)</span>
            </Label>
            <Textarea
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Ghi chú ngắn giải thích vì sao đáp án này đúng..."
              rows={2}
              className="text-xs sm:text-sm rounded-md bg-background/80 border-input focus-visible:ring-primary"
            />
          </div>

          {/* Nút hành động */}
          <div className="pt-3 border-t border-border/60 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 text-xs font-bold rounded-md"
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              className="h-9 px-5 text-xs font-bold rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] cursor-pointer"
            >
              {initialQuestion ? "Lưu thay đổi" : "Thêm câu hỏi"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
