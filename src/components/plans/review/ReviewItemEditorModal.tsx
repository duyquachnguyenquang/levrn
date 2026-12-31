"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  ReviewChapter,
  ReviewEssayQuestion,
  ReviewMcqQuestion,
  ReviewQuantDrill,
} from "@/lib/reviewTypes";
import {
  BookOpen,
  Calculator,
  Check,
  FileText,
  Hash,
  HelpCircle,
  Layers,
  ListChecks,
  Tag,
  Type,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ReviewEditorTarget =
  | { kind: "chapter"; initial?: ReviewChapter | null }
  | { kind: "mcq"; initial?: ReviewMcqQuestion | null }
  | { kind: "essay"; initial?: ReviewEssayQuestion | null }
  | { kind: "quant"; initial?: ReviewQuantDrill | null };

interface ReviewItemEditorModalProps {
  target: ReviewEditorTarget | null;
  onClose: () => void;
  chapters: ReviewChapter[];
  onSaveChapter: (chapter: ReviewChapter) => void;
  onSaveMcq: (mcq: ReviewMcqQuestion) => void;
  onSaveEssay: (essay: ReviewEssayQuestion) => void;
  onSaveQuant: (quant: ReviewQuantDrill) => void;
}

const LETTERS = ["A", "B", "C", "D"];

export function ReviewItemEditorModal({
  target,
  onClose,
  chapters,
  onSaveChapter,
  onSaveMcq,
  onSaveEssay,
  onSaveQuant,
}: ReviewItemEditorModalProps) {
  // Chapter fields
  const [chCode, setChCode] = useState("");
  const [chTitle, setChTitle] = useState("");
  const [chPriority, setChPriority] = useState<"core" | "foundation">("core");
  const [chSummary, setChSummary] = useState("");
  const [chBullets, setChBullets] = useState("");
  const [chTraps, setChTraps] = useState("");

  // MCQ fields
  const [mcqChapterId, setMcqChapterId] = useState("");
  const [mcqQuestion, setMcqQuestion] = useState("");
  const [mcqOptions, setMcqOptions] = useState<[string, string, string, string]>(["", "", "", ""]);
  const [mcqCorrect, setMcqCorrect] = useState(0);
  const [mcqExplanation, setMcqExplanation] = useState("");
  const [mcqSource, setMcqSource] = useState("");

  // Essay fields
  const [esChapterId, setEsChapterId] = useState("");
  const [esTitle, setEsTitle] = useState("");
  const [esPrompt, setEsPrompt] = useState("");
  const [esKeywords, setEsKeywords] = useState("");
  const [esRubricText, setEsRubricText] = useState("");

  // Quant fields
  const [qChapterId, setQChapterId] = useState("");
  const [qKindLabel, setQKindLabel] = useState("Định lượng");
  const [qTitle, setQTitle] = useState("");
  const [qScenario, setQScenario] = useState("");
  const [qStepLabel, setQStepLabel] = useState("Bước 1: Tính kết quả");
  const [qExpected, setQExpected] = useState("");
  const [qUnit, setQUnit] = useState("");
  const [qFormula, setQFormula] = useState("");
  const [qExplain, setQExplain] = useState("");

  useEffect(() => {
    if (!target) return;
    const defaultChId = chapters[0]?.id || "c1";

    if (target.kind === "chapter") {
      const init = target.initial;
      setChCode(init?.code || `C${chapters.length + 1}`);
      setChTitle(init?.title || "");
      setChPriority(init?.priority || "core");
      setChSummary(init?.summary || "");
      setChBullets(
        init?.keyPoints
          ?.flatMap((kp) => kp.bullets)
          .join("\n") || ""
      );
      setChTraps(init?.examTraps?.join("\n") || "");
    } else if (target.kind === "mcq") {
      const init = target.initial;
      setMcqChapterId(init?.chapterId || defaultChId);
      setMcqQuestion(init?.question || "");
      setMcqOptions([
        init?.options[0] || "",
        init?.options[1] || "",
        init?.options[2] || "",
        init?.options[3] || "",
      ]);
      setMcqCorrect(init?.correctIndex ?? 0);
      setMcqExplanation(init?.explanation || "");
      setMcqSource(init?.sourceRef || "");
    } else if (target.kind === "essay") {
      const init = target.initial;
      setEsChapterId(init?.chapterId || defaultChId);
      setEsTitle(init?.title || "");
      setEsPrompt(init?.prompt || "");
      setEsKeywords(init?.keywords?.join(", ") || "");
      setEsRubricText(
        init?.rubric
          ?.map((r) => `${r.questionSubpart} | ${r.points} | ${r.keyBullets.join("; ")}`)
          .join("\n") || ""
      );
    } else if (target.kind === "quant") {
      const init = target.initial;
      setQChapterId(init?.chapterId || defaultChId);
      setQKindLabel(init?.kindLabel || "Định lượng");
      setQTitle(init?.title || "");
      setQScenario(init?.scenario || "");
      const s0 = init?.steps[0];
      setQStepLabel(s0?.label || "Bước 1: Tính giá trị mục tiêu");
      setQExpected(s0 !== undefined ? String(s0.expected) : "");
      setQUnit(s0?.unit || "");
      setQFormula(s0?.formulaHint || "");
      setQExplain(s0?.explanation || "");
    }
  }, [target, chapters]);

  if (!target) return null;

  const titleText =
    target.kind === "chapter"
      ? target.initial
        ? "Chỉnh sửa chương"
        : "Thêm chương mới"
      : target.kind === "mcq"
      ? target.initial
        ? "Chỉnh sửa câu trắc nghiệm"
        : "Thêm câu trắc nghiệm"
      : target.kind === "essay"
      ? target.initial
        ? "Chỉnh sửa đề tự luận"
        : "Thêm đề tự luận"
      : target.initial
      ? "Chỉnh sửa bài tập định lượng"
      : "Thêm bài tập định lượng";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (target.kind === "chapter") {
      if (!chTitle.trim()) return;
      const bullets = chBullets
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const traps = chTraps
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const base = target.initial;
      onSaveChapter({
        id: base?.id || `ch-${Date.now().toString(36)}`,
        code: (chCode.trim() || `C${chapters.length + 1}`).toUpperCase(),
        shortTitle: base?.shortTitle || chTitle.trim().slice(0, 40),
        title: chTitle.trim(),
        priority: chPriority,
        examWeightPercent: base?.examWeightPercent,
        examRole: base?.examRole,
        fileSource: base?.fileSource,
        pageCount: base?.pageCount,
        summary: chSummary.trim(),
        keyPoints:
          bullets.length > 0
            ? [
                {
                  heading: "Kiến thức trọng tâm",
                  bullets,
                  isExamHot: chPriority === "core",
                },
              ]
            : base?.keyPoints || [],
        formulas: base?.formulas || [],
        examTraps: traps,
      });
      onClose();
      return;
    }

    if (target.kind === "mcq") {
      if (!mcqQuestion.trim() || mcqOptions.some((o) => !o.trim())) return;
      const base = target.initial;
      const ch = chapters.find((c) => c.id === mcqChapterId);
      onSaveMcq({
        id: base?.id || `mcq-${Date.now().toString(36)}`,
        code: base?.code || `${ch?.code || "TN"} · ${Math.floor(Math.random() * 90 + 10)}`,
        chapterId: mcqChapterId || chapters[0]?.id || "c1",
        priority: ch?.priority || "core",
        sourceRef: mcqSource.trim() || ch?.code,
        question: mcqQuestion.trim(),
        options: mcqOptions.map((o) => o.trim()),
        correctIndex: mcqCorrect,
        explanation: mcqExplanation.trim(),
      });
      onClose();
      return;
    }

    if (target.kind === "essay") {
      if (!esPrompt.trim()) return;
      const base = target.initial;
      const ch = chapters.find((c) => c.id === esChapterId);
      const parsedLines = esRubricText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const rubric =
        parsedLines.length > 0
          ? parsedLines.map((line, idx) => {
              const parts = line.split("|").map((p) => p.trim());
              const subpart = parts[0] || `Ý ${idx + 1}`;
              const pts = Number(parts[1]) || Number((1 / parsedLines.length).toFixed(2));
              const bullets = (parts[2] || subpart)
                .split(";")
                .map((b) => b.trim())
                .filter(Boolean);
              return {
                id: `rub-${Date.now().toString(36)}-${idx}`,
                partLabel: `Ý ${idx + 1}`,
                questionSubpart: subpart,
                points: pts,
                keyBullets: bullets,
                modelParagraph: "",
              };
            })
          : base?.rubric || [
              {
                id: `rub-${Date.now().toString(36)}-0`,
                partLabel: "Ý 1",
                questionSubpart: "Nội dung trọng tâm",
                points: 1,
                keyBullets: ["Trình bày đầy đủ ý chính theo bài giảng."],
                modelParagraph: "",
              },
            ];

      const totalPoints = Number(
        rubric.reduce((acc, r) => acc + r.points, 0).toFixed(2)
      );

      onSaveEssay({
        id: base?.id || `essay-${Date.now().toString(36)}`,
        code: base?.code || `TL · ${Math.floor(Math.random() * 90 + 10)}`,
        chapterId: esChapterId || chapters[0]?.id || "c1",
        priority: ch?.priority || "core",
        isLecturerSample: base?.isLecturerSample,
        title: esTitle.trim() || esPrompt.trim().slice(0, 60),
        prompt: esPrompt.trim(),
        sourceRef: base?.sourceRef || ch?.code,
        totalPoints: totalPoints > 0 ? totalPoints : 1,
        keywords: esKeywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        rubric,
        caseStudy: base?.caseStudy,
      });
      onClose();
      return;
    }

    if (target.kind === "quant") {
      if (!qTitle.trim() || !qScenario.trim()) return;
      const base = target.initial;
      const expectedNum = Number(qExpected.replace(/,/g, "."));
      onSaveQuant({
        id: base?.id || `quant-${Date.now().toString(36)}`,
        code: base?.code || `ĐT · ${Math.floor(Math.random() * 90 + 10)}`,
        chapterId: qChapterId || chapters[0]?.id || "c1",
        kindLabel: qKindLabel.trim() || "Định lượng",
        title: qTitle.trim(),
        sourceRef: base?.sourceRef,
        scenario: qScenario.trim(),
        given: base?.given || [],
        steps: [
          {
            id: base?.steps[0]?.id || `st-${Date.now().toString(36)}`,
            label: qStepLabel.trim() || "Bước 1",
            unit: qUnit.trim(),
            expected: Number.isFinite(expectedNum) ? expectedNum : 0,
            tolerance: Math.max(0.05, Math.abs(expectedNum || 1) * 0.01),
            formulaHint: qFormula.trim() || "Áp dụng công thức từ bài giảng",
            explanation: qExplain.trim(),
          },
          ...(base?.steps.slice(1) || []),
        ],
        decision: base?.decision,
      });
      onClose();
    }
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex flex-col gap-0 w-[calc(100vw-2rem)] sm:max-w-xl max-h-[88vh] p-0 rounded-lg border border-border/80 bg-card shadow-sm overflow-hidden [&>button.absolute]:hidden">
        <DialogHeader className="flex flex-row items-center justify-between gap-2 px-5 py-3.5 border-b border-border/70 space-y-0 shrink-0">
          <DialogTitle className="text-base font-semibold text-foreground tracking-tight">
            {titleText}
          </DialogTitle>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 rounded-md border-border/80 bg-background hover:bg-muted shrink-0 cursor-pointer"
            title="Đóng"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3.5">
            {target.kind === "chapter" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-3 space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Hash className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Mã chương</span>
                    </Label>
                    <Input
                      value={chCode}
                      onChange={(e) => setChCode(e.target.value)}
                      placeholder="C1"
                      className="h-9 rounded-md font-mono text-xs bg-background border-border/80"
                    />
                  </div>
                  <div className="sm:col-span-6 space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Type className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Tên chương</span>
                    </Label>
                    <Input
                      value={chTitle}
                      onChange={(e) => setChTitle(e.target.value)}
                      placeholder="Chương 1: Tổng quan..."
                      required
                      className="h-9 rounded-md text-xs bg-background border-border/80"
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Mức độ</span>
                    </Label>
                    <select
                      value={chPriority}
                      onChange={(e) => setChPriority(e.target.value as "core" | "foundation")}
                      className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground"
                    >
                      <option value="core">Trọng tâm</option>
                      <option value="foundation">Nền tảng</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Tóm tắt cốt lõi</span>
                  </Label>
                  <Textarea
                    value={chSummary}
                    onChange={(e) => setChSummary(e.target.value)}
                    rows={2}
                    placeholder="Tóm tắt trọng tâm chương..."
                    className="text-xs rounded-md bg-background border-border/80"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <ListChecks className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Ý trọng tâm (mỗi dòng 1 ý)</span>
                  </Label>
                  <Textarea
                    value={chBullets}
                    onChange={(e) => setChBullets(e.target.value)}
                    rows={4}
                    placeholder="Ý chính 1&#10;Ý chính 2"
                    className="text-xs rounded-md bg-background border-border/80"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Bẫy dễ nhầm (mỗi dòng 1 lưu ý)</span>
                  </Label>
                  <Textarea
                    value={chTraps}
                    onChange={(e) => setChTraps(e.target.value)}
                    rows={2}
                    placeholder="Lưu ý tránh nhầm khi làm bài..."
                    className="text-xs rounded-md bg-background border-border/80"
                  />
                </div>
              </>
            )}

            {target.kind === "mcq" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Chương</span>
                    </Label>
                    <select
                      value={mcqChapterId}
                      onChange={(e) => setMcqChapterId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground"
                    >
                      {chapters.length > 0 ? (
                        chapters.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.code} · {ch.shortTitle}
                          </option>
                        ))
                      ) : (
                        <option value="c1">Chương 1</option>
                      )}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Nguồn slide (tuỳ chọn)</span>
                    </Label>
                    <Input
                      value={mcqSource}
                      onChange={(e) => setMcqSource(e.target.value)}
                      placeholder="VD: C4 · tr.12"
                      className="h-9 rounded-md text-xs bg-background border-border/80"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Nội dung câu hỏi</span>
                  </Label>
                  <Textarea
                    value={mcqQuestion}
                    onChange={(e) => setMcqQuestion(e.target.value)}
                    rows={2}
                    required
                    placeholder="Nhập câu hỏi trắc nghiệm..."
                    className="text-xs rounded-md bg-background border-border/80"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <ListChecks className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>4 đáp án (bấm ô chữ cái để chọn đáp án đúng)</span>
                  </Label>
                  {mcqOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMcqCorrect(idx)}
                        className={cn(
                          "h-9 w-9 rounded-md border font-mono text-xs font-semibold flex items-center justify-center shrink-0 cursor-pointer",
                          mcqCorrect === idx
                            ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB]"
                            : "bg-background border-border/80 text-muted-foreground"
                        )}
                      >
                        {mcqCorrect === idx ? <Check className="h-4 w-4 stroke-[3]" /> : LETTERS[idx]}
                      </button>
                      <Input
                        value={opt}
                        onChange={(e) => {
                          const next = [...mcqOptions] as [string, string, string, string];
                          next[idx] = e.target.value;
                          setMcqOptions(next);
                        }}
                        required
                        placeholder={`Đáp án ${LETTERS[idx]}...`}
                        className="h-9 rounded-md text-xs bg-background border-border/80 flex-1"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Giải thích đáp án</span>
                  </Label>
                  <Textarea
                    value={mcqExplanation}
                    onChange={(e) => setMcqExplanation(e.target.value)}
                    rows={2}
                    placeholder="Giải thích ngắn gọn lý do đáp án đúng..."
                    className="text-xs rounded-md bg-background border-border/80"
                  />
                </div>
              </>
            )}

            {target.kind === "essay" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Chương</span>
                    </Label>
                    <select
                      value={esChapterId}
                      onChange={(e) => setEsChapterId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-md border border-border/80 bg-background text-xs font-medium text-foreground"
                    >
                      {chapters.length > 0 ? (
                        chapters.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {ch.code} · {ch.shortTitle}
                          </option>
                        ))
                      ) : (
                        <option value="c1">Chương 1</option>
                      )}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Type className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Tên ngắn đề</span>
                    </Label>
                    <Input
                      value={esTitle}
                      onChange={(e) => setEsTitle(e.target.value)}
                      placeholder="VD: Phân tích rủi ro tồn kho"
                      className="h-9 rounded-md text-xs bg-background border-border/80"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Đề bài tự luận</span>
                  </Label>
                  <Textarea
                    value={esPrompt}
                    onChange={(e) => setEsPrompt(e.target.value)}
                    rows={3}
                    required
                    placeholder="Nhập đề bài đầy đủ các ý hỏi..."
                    className="text-xs rounded-md bg-background border-border/80"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Từ khóa gợi ý (ngăn cách bằng dấu phẩy)</span>
                  </Label>
                  <Input
                    value={esKeywords}
                    onChange={(e) => setEsKeywords(e.target.value)}
                    placeholder="Từ khóa 1, Từ khóa 2..."
                    className="h-9 rounded-md text-xs bg-background border-border/80"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <ListChecks className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Rubric (mỗi dòng: Tên ý | Điểm | Ý chuẩn 1; Ý chuẩn 2)</span>
                  </Label>
                  <Textarea
                    value={esRubricText}
                    onChange={(e) => setEsRubricText(e.target.value)}
                    rows={4}
                    placeholder="Khái niệm | 0.25 | Nêu đủ 2 quan điểm truyền thống và hiện đại&#10;Phân tích giải pháp | 0.5 | Biện pháp phòng ngừa; Biện pháp kiểm soát"
                    className="font-mono text-xs rounded-md bg-background border-border/80"
                  />
                </div>
              </>
            )}

            {target.kind === "quant" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Dạng bài</span>
                    </Label>
                    <Input
                      value={qKindLabel}
                      onChange={(e) => setQKindLabel(e.target.value)}
                      placeholder="VD: EMV / EOQ / NPV"
                      className="h-9 rounded-md text-xs bg-background border-border/80"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Type className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Tiêu đề bài tập</span>
                    </Label>
                    <Input
                      value={qTitle}
                      onChange={(e) => setQTitle(e.target.value)}
                      required
                      placeholder="VD: Tính lượng đặt hàng kinh tế EOQ"
                      className="h-9 rounded-md text-xs bg-background border-border/80"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Đề bài & số liệu</span>
                  </Label>
                  <Textarea
                    value={qScenario}
                    onChange={(e) => setQScenario(e.target.value)}
                    rows={3}
                    required
                    placeholder="Nhập đề bài số liệu đầy đủ..."
                    className="text-xs rounded-md bg-background border-border/80"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6 space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Calculator className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Tên bước tính</span>
                    </Label>
                    <Input
                      value={qStepLabel}
                      onChange={(e) => setQStepLabel(e.target.value)}
                      className="h-9 rounded-md text-xs bg-background border-border/80"
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Hash className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Đáp số</span>
                    </Label>
                    <Input
                      value={qExpected}
                      onChange={(e) => setQExpected(e.target.value)}
                      required
                      placeholder="120"
                      className="h-9 rounded-md font-mono text-xs bg-background border-border/80"
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span>Đơn vị</span>
                    </Label>
                    <Input
                      value={qUnit}
                      onChange={(e) => setQUnit(e.target.value)}
                      placeholder="triệu đ"
                      className="h-9 rounded-md text-xs bg-background border-border/80"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>Công thức gợi ý & Lời giải</span>
                  </Label>
                  <Input
                    value={qFormula}
                    onChange={(e) => setQFormula(e.target.value)}
                    placeholder="VD: EMV = Xác suất × Thiệt hại"
                    className="h-9 rounded-md font-mono text-xs bg-background border-border/80"
                  />
                  <Textarea
                    value={qExplain}
                    onChange={(e) => setQExplain(e.target.value)}
                    rows={2}
                    placeholder="Chi tiết phép tính..."
                    className="text-xs rounded-md bg-background border-border/80"
                  />
                </div>
              </>
            )}
          </div>

          <div className="shrink-0 px-5 py-3.5 border-t border-border/60 flex items-center justify-end gap-2 bg-card">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9 px-4 rounded-md text-xs font-medium cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              className="h-9 px-4 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
            >
              Lưu
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
