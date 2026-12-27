"use client";

import React, { useState, useMemo, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TaskQuizQuestion } from "@/lib/types";
import {
  parseQuizFromText,
  parseQuizFromCSV,
  parseQuizFromJSON,
  SAMPLE_TEXT_TEMPLATE,
  SAMPLE_CSV_TEMPLATE,
  SAMPLE_JSON_TEMPLATE,
} from "@/lib/quizImportParser";
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Download,
  ClipboardPaste,
  X,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

interface TaskQuizBulkImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (questions: TaskQuizQuestion[]) => void;
}

export function TaskQuizBulkImportModal({
  open,
  onOpenChange,
  onImport,
}: TaskQuizBulkImportModalProps) {
  const [mode, setMode] = useState<"text" | "file">("text");
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileParseResult, setFileParseResult] = useState<{
    questions: TaskQuizQuestion[];
    warnings: string[];
  }>({ questions: [], warnings: [] });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const textParseResult = useMemo(() => {
    if (!rawText.trim()) return { questions: [], warnings: [] };
    return parseQuizFromText(rawText);
  }, [rawText]);

  const activeResult = mode === "text" ? textParseResult : fileParseResult;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const content = await file.text();
    const lowerName = file.name.toLowerCase();

    if (lowerName.endsWith(".json")) {
      setFileParseResult(parseQuizFromJSON(content));
    } else if (lowerName.endsWith(".csv") || lowerName.endsWith(".tsv")) {
      setFileParseResult(parseQuizFromCSV(content));
    } else {
      setFileParseResult(parseQuizFromText(content));
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDownloadSample = (type: "csv" | "json") => {
    const isCsv = type === "csv";
    const content = isCsv ? "\uFEFF" + SAMPLE_CSV_TEMPLATE : SAMPLE_JSON_TEMPLATE;
    const blob = new Blob([content], {
      type: isCsv ? "text/csv;charset=utf-8;" : "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = isCsv ? "levrn_quiz_template.csv" : "levrn_quiz_template.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = () => {
    if (activeResult.questions.length === 0) return;
    onImport(activeResult.questions);
    setRawText("");
    setFileName(null);
    setFileParseResult({ questions: [], warnings: [] });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-5 rounded-lg border border-border/80 bg-card shadow-sm overflow-hidden [&>button.absolute]:hidden">
        <DialogHeader className="shrink-0 flex flex-row items-center justify-between gap-2 pb-3 border-b border-border/60 space-y-0">
          <DialogTitle className="text-base font-bold text-foreground">
            Nhập câu hỏi hàng loạt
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

        {/* Thanh chọn nguồn nhập */}
        <div className="shrink-0 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5">
            <Button
              type="button"
              variant={mode === "text" ? "default" : "outline"}
              size="sm"
              onClick={() => setMode("text")}
              className={cn(
                "h-8 text-xs font-bold rounded-md",
                mode === "text" && "bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33]"
              )}
            >
              Dán văn bản
            </Button>
            <Button
              type="button"
              variant={mode === "file" ? "default" : "outline"}
              size="sm"
              onClick={() => setMode("file")}
              className={cn(
                "h-8 text-xs font-bold rounded-md",
                mode === "file" && "bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33]"
              )}
            >
              Tải file CSV / JSON
            </Button>
          </div>

          {mode === "text" ? (
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_TEXT_TEMPLATE)}
              className="h-8 px-2.5 rounded-md border border-border/80 bg-background hover:bg-muted text-xs font-bold text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Điền văn bản mẫu để xem định dạng"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Dán mẫu</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleDownloadSample("csv")}
                className="h-8 px-2.5 rounded-md border border-border/80 bg-background hover:bg-muted text-xs font-bold text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Mẫu CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadSample("json")}
                className="h-8 px-2.5 rounded-md border border-border/80 bg-background hover:bg-muted text-xs font-bold text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Mẫu JSON</span>
              </button>
            </div>
          )}
        </div>

        {/* Nội dung 2 cột: Nhập dữ liệu & Xem trước */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4 overflow-hidden">
          {/* Cột trái: Input */}
          <div className="flex flex-col min-h-0 space-y-2">
            {mode === "text" ? (
              <>
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 shrink-0">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>Dán danh sách câu hỏi (đánh dấu * hoặc ghi Đáp án: B)</span>
                </Label>
                <Textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={`Câu 1: Nội dung câu hỏi...\nA. Đáp án A\n*B. Đáp án B (đúng)\nC. Đáp án C\nD. Đáp án D\nGiải thích: ...`}
                  className="flex-1 min-h-[260px] resize-none font-mono text-xs rounded-md bg-background/80 border-input focus-visible:ring-primary"
                />
              </>
            ) : (
              <>
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 shrink-0">
                  <Upload className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span>Chọn file .CSV, .JSON hoặc .TXT</span>
                </Label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 min-h-[260px] rounded-lg border-2 border-dashed border-border/80 hover:border-primary/70 bg-background/50 flex flex-col items-center justify-center gap-3 p-6 text-center cursor-pointer transition-colors"
                >
                  <div className="h-12 w-12 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                    <Upload className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-foreground">
                      {fileName ? fileName : "Bấm để chọn file câu hỏi"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Hỗ trợ .csv, .json, .txt (UTF-8)
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.json,.txt,.tsv"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </>
            )}
          </div>

          {/* Cột phải: Xem trước trực tiếp */}
          <div className="flex flex-col min-h-0 space-y-2">
            <div className="flex items-center justify-between shrink-0">
              <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>Xem trước ({activeResult.questions.length} câu hợp lệ)</span>
              </Label>
              {activeResult.warnings.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
                  <AlertTriangle className="h-3 w-3" />
                  {activeResult.warnings.length} lưu ý
                </span>
              )}
            </div>

            <div className="flex-1 min-h-[260px] overflow-y-auto rounded-lg border border-border/80 bg-background/60 p-3 space-y-2.5">
              {activeResult.warnings.length > 0 && (
                <div className="p-2.5 rounded-md bg-muted/60 border border-border/80 space-y-1">
                  {activeResult.warnings.map((w, i) => (
                    <p key={i} className="text-[11px] text-muted-foreground font-medium">
                      • {w}
                    </p>
                  ))}
                </div>
              )}

              {activeResult.questions.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground py-12">
                  Chưa có câu hỏi nào được nhận diện.
                </div>
              ) : (
                activeResult.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-md border border-border/70 bg-card space-y-2"
                  >
                    <p className="text-xs font-bold text-foreground leading-snug">
                      <span className="font-mono text-primary mr-1.5">#{idx + 1}</span>
                      {q.question}
                    </p>
                    <div className="grid grid-cols-1 gap-1">
                      {q.options.map((opt, optIdx) => {
                        const isCorrect = optIdx === q.correctIndex;
                        return (
                          <div
                            key={optIdx}
                            className={cn(
                              "px-2 py-1 rounded text-[11px] flex items-center gap-1.5",
                              isCorrect
                                ? "bg-muted/60 text-primary dark:text-[#C6FF33] font-bold border border-border/80"
                                : "text-muted-foreground"
                            )}
                          >
                            <span className="font-mono font-bold shrink-0">
                              {OPTION_LETTERS[optIdx]}.
                            </span>
                            <span className="break-words">{opt}</span>
                            {isCorrect && <CheckCircle2 className="h-3 w-3 ml-auto shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                    {q.explanation && (
                      <p className="text-[11px] text-muted-foreground border-t border-border/50 pt-1.5">
                        Giải thích: {q.explanation}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 pt-3 border-t border-border/60 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-9 px-4 text-xs font-bold rounded-md"
          >
            Huỷ
          </Button>
          <Button
            type="button"
            disabled={activeResult.questions.length === 0}
            onClick={handleConfirmImport}
            className="h-9 px-5 text-xs font-bold rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] cursor-pointer disabled:opacity-50"
          >
            Nhập {activeResult.questions.length} câu hỏi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
