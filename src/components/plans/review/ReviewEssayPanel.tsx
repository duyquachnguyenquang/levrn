"use client";

import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  ReviewEssayMastery,
  ReviewEssayQuestion,
  SubjectReviewSet,
} from "@/lib/reviewTypes";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Lightbulb,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ReviewEssayPanelProps {
  reviewSet: SubjectReviewSet;
  onUpdateDraft: (essayId: string, draft: string) => void;
  onToggleRubricItem: (essayId: string, rubricItemId: string) => void;
  onSetMastery: (essayId: string, mastery: ReviewEssayMastery) => void;
  onAddEssay: () => void;
  onEditEssay: (essay: ReviewEssayQuestion) => void;
  onDeleteEssay: (id: string) => void;
}

export function ReviewEssayPanel({
  reviewSet,
  onUpdateDraft,
  onToggleRubricItem,
  onSetMastery,
  onAddEssay,
  onEditEssay,
  onDeleteEssay,
}: ReviewEssayPanelProps) {
  const { content, progress } = reviewSet;
  const [chapterFilter, setChapterFilter] = useState("ALL");
  const [masteryFilter, setMasteryFilter] = useState<"ALL" | ReviewEssayMastery>("ALL");
  const [selectedEssayId, setSelectedEssayId] = useState<string>(
    content.essays[0]?.id || ""
  );
  const [showKeywords, setShowKeywords] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [showCaseStudy, setShowCaseStudy] = useState(false);
  const [copied, setCopied] = useState(false);

  const filteredEssays = useMemo(() => {
    return content.essays.filter((e) => {
      if (chapterFilter !== "ALL" && e.chapterId !== chapterFilter) return false;
      const m = progress.essayMastery[e.id] || "unstarted";
      if (masteryFilter !== "ALL" && m !== masteryFilter) return false;
      return true;
    });
  }, [content.essays, chapterFilter, masteryFilter, progress.essayMastery]);

  const activeEssay =
    filteredEssays.find((e) => e.id === selectedEssayId) || filteredEssays[0] || null;

  const selectEssay = (id: string) => {
    setSelectedEssayId(id);
    setShowKeywords(false);
    setRevealedIds({});
    setShowCaseStudy(false);
  };

  const checkedIds = activeEssay ? progress.essayCheckedRubric[activeEssay.id] || [] : [];
  const earnedPoints = activeEssay
    ? activeEssay.rubric.reduce(
        (acc, r) => (checkedIds.includes(r.id) ? acc + r.points : acc),
        0
      )
    : 0;
  const currentMastery: ReviewEssayMastery = activeEssay
    ? progress.essayMastery[activeEssay.id] || "unstarted"
    : "unstarted";

  const handleCopyForAiGrading = async () => {
    if (!activeEssay) return;
    const draft = progress.essayDrafts[activeEssay.id] || "(Chưa viết nháp)";
    const rubricText = activeEssay.rubric
      .map(
        (r) =>
          `- ${r.partLabel} (${r.points}đ): ${r.questionSubpart}\n  Ý chuẩn: ${r.keyBullets.join("; ")}`
      )
      .join("\n");
    const text = `Hãy chấm điểm bài tự luận sau trên thang ${activeEssay.totalPoints} điểm theo Rubric chuẩn:\n\nĐỀ BÀI (${activeEssay.code}): ${activeEssay.prompt}\n\nRUBRIC CHUẨN:\n${rubricText}\n\nBÀI LÀM CỦA TÔI:\n${draft}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Đã sao chép bài làm kèm Rubric chuẩn");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Không thể sao chép");
    }
  };

  const toggleAllRubricReveal = () => {
    if (!activeEssay) return;
    const allOpen = activeEssay.rubric.every((r) => revealedIds[r.id]);
    const next: Record<string, boolean> = {};
    activeEssay.rubric.forEach((r) => {
      next[r.id] = !allOpen;
    });
    setRevealedIds(next);
    if (!allOpen) setShowCaseStudy(true);
  };

  return (
    <div className="space-y-4">
      {/* Thanh bộ lọc + nút Thêm đề */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: "ALL", label: `Tất cả (${content.essays.length})` },
              {
                id: "unstarted",
                label: `Chưa học (${
                  content.essays.filter(
                    (e) => (progress.essayMastery[e.id] || "unstarted") === "unstarted"
                  ).length
                })`,
              },
              {
                id: "review",
                label: `Cần ôn lại (${
                  content.essays.filter((e) => progress.essayMastery[e.id] === "review")
                    .length
                })`,
              },
              {
                id: "mastered",
                label: `Đã thuộc (${
                  content.essays.filter((e) => progress.essayMastery[e.id] === "mastered")
                    .length
                })`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setMasteryFilter(f.id)}
              className={cn(
                "h-7 px-2.5 rounded-md border text-xs font-medium whitespace-nowrap cursor-pointer",
                masteryFilter === f.id
                  ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB] font-semibold"
                  : "bg-card border-border/70 text-muted-foreground hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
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
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onAddEssay}
            className="h-8 w-8 rounded-md border-border/80 bg-card hover:bg-muted cursor-pointer"
            title="Thêm câu tự luận"
            aria-label="Thêm câu tự luận"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {filteredEssays.length > 0 && activeEssay ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Danh sách đề tự luận */}
          <div className="lg:col-span-4 rounded-lg border border-border/80 bg-card overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-border/60 text-xs font-medium text-muted-foreground bg-muted/25">
              Danh sách đề ({filteredEssays.length})
            </div>
            <div className="max-h-[300px] lg:max-h-[620px] overflow-y-auto divide-y divide-border/50">
              {filteredEssays.map((essay) => {
                const isSelected = essay.id === activeEssay.id;
                const m = progress.essayMastery[essay.id] || "unstarted";
                return (
                  <button
                    key={essay.id}
                    type="button"
                    onClick={() => selectEssay(essay.id)}
                    className={cn(
                      "w-full px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-start gap-2.5",
                      isSelected ? "bg-[#7D39EB]/10" : "hover:bg-muted/30"
                    )}
                  >
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-xs font-mono text-[10px] font-semibold shrink-0 mt-0.5",
                        isSelected
                          ? "bg-[#7D39EB] text-white"
                          : "bg-muted text-muted-foreground border border-border/70"
                      )}
                    >
                      {essay.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-foreground line-clamp-2 leading-snug">
                        {essay.title}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[10px] font-mono text-muted-foreground">
                        <span>{essay.rubric.length} ý</span>
                        {essay.isLecturerSample && (
                          <span className="text-[#7D39EB] dark:text-[#C6FF33] font-semibold">
                            · Đề mẫu
                          </span>
                        )}
                        {m === "mastered" && (
                          <span className="text-emerald-600 dark:text-emerald-400">· Đã thuộc</span>
                        )}
                        {m === "review" && (
                          <span className="text-amber-600 dark:text-amber-400">· Ôn lại</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Khung làm bài Active Recall + Rubric */}
          <div className="lg:col-span-8 rounded-lg border border-border/80 bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/60 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-xs bg-[#7D39EB] text-white font-mono text-xs font-semibold shrink-0">
                  {activeEssay.code}
                </span>
                <span className="text-xs font-mono tabular-nums text-muted-foreground">
                  Tự chấm: <strong className="text-foreground">{earnedPoints.toFixed(2)}</strong>/
                  {activeEssay.totalPoints.toFixed(1)}đ
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyForAiGrading}
                  className="h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer gap-1.5"
                  title="Sao chép bài nháp + Rubric để nhờ AI chấm chi tiết"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                  <span className="hidden sm:inline">Copy + Rubric</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onEditEssay(activeEssay)}
                  className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Sửa đề tự luận"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onDeleteEssay(activeEssay.id)}
                  className="h-8 w-8 rounded-md text-muted-foreground hover:text-destructive cursor-pointer"
                  title="Xóa đề tự luận"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {/* Đề bài */}
              <div className="space-y-1.5">
                <p className="text-sm sm:text-base font-semibold text-foreground leading-relaxed">
                  {activeEssay.prompt}
                </p>
                {activeEssay.sourceRef && (
                  <p className="text-[11px] font-mono text-muted-foreground">
                    Nguồn: {activeEssay.sourceRef}
                  </p>
                )}
              </div>

              {/* Khung gõ nháp Active Recall */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Phác thảo dàn ý / Tự viết trước khi lật đáp án
                  </span>
                  <div className="flex items-center gap-1.5">
                    {activeEssay.keywords.length > 0 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowKeywords((v) => !v)}
                        className="h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer gap-1"
                      >
                        <Lightbulb className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{showKeywords ? "Ẩn từ khóa" : "Gợi ý từ khóa"}</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={toggleAllRubricReveal}
                      className="h-7 px-2.5 rounded-md text-xs font-medium cursor-pointer gap-1"
                    >
                      {activeEssay.rubric.every((r) => revealedIds[r.id]) ? (
                        <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                      ) : (
                        <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                      )}
                      <span>
                        {activeEssay.rubric.every((r) => revealedIds[r.id])
                          ? "Ẩn đáp án"
                          : "Lật toàn bộ Rubric"}
                      </span>
                    </Button>
                  </div>
                </div>

                {showKeywords && activeEssay.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 p-2.5 rounded-md border border-border/70 bg-muted/25">
                    {activeEssay.keywords.map((kw, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-xs bg-background border border-border/70 text-xs text-foreground font-mono"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}

                <Textarea
                  value={progress.essayDrafts[activeEssay.id] || ""}
                  onChange={(e) => onUpdateDraft(activeEssay.id, e.target.value)}
                  placeholder="Gõ nhanh các ý chính bạn nhớ (tự động lưu)..."
                  rows={4}
                  className="text-xs sm:text-sm rounded-md bg-background border-border/80 resize-y"
                />
              </div>

              {/* Rubric chấm từng ý */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">
                  Rubric chấm điểm từng ý (tích ô khi bạn nhớ đúng ý)
                </div>

                <div className="space-y-2">
                  {activeEssay.rubric.map((item) => {
                    const isChecked = checkedIds.includes(item.id);
                    const isOpen = Boolean(revealedIds[item.id]);
                    return (
                      <div
                        key={item.id}
                        className="rounded-md border border-border/80 bg-background overflow-hidden"
                      >
                        <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => onToggleRubricItem(activeEssay.id, item.id)}
                              className={cn(
                                "h-5 w-5 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer transition-colors",
                                isChecked
                                  ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB]"
                                  : "border-border bg-card hover:border-foreground/50"
                              )}
                              title="Đánh dấu đạt ý này"
                            >
                              {isChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </button>
                            <div className="min-w-0">
                              <span className="font-mono text-xs font-semibold text-foreground">
                                {item.partLabel} ({item.points}đ):{" "}
                              </span>
                              <span className="text-xs text-foreground">
                                {item.questionSubpart}
                              </span>
                            </div>
                          </div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                          >
                            {isOpen ? "Ẩn" : "Xem ý chuẩn"}
                          </Button>
                        </div>

                        {isOpen && (
                          <div className="px-3.5 py-3 border-t border-border/60 bg-muted/20 space-y-2 text-xs">
                            <ul className="list-disc pl-4 space-y-1 text-foreground leading-relaxed">
                              {item.keyBullets.map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                            </ul>
                            {item.modelParagraph && (
                              <p className="text-muted-foreground pt-2 border-t border-border/50 leading-relaxed">
                                <span className="font-medium text-foreground">Đoạn mẫu: </span>
                                {item.modelParagraph}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Ví dụ / Case-study minh chứng */}
              {activeEssay.caseStudy && (
                <div className="rounded-md border border-border/80 bg-muted/20 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowCaseStudy((v) => !v)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-foreground cursor-pointer hover:bg-muted/30"
                  >
                    <span>Ví dụ / Case-study minh chứng: {activeEssay.caseStudy.name}</span>
                    <span className="text-muted-foreground font-normal">
                      {showCaseStudy ? "Thu gọn" : "Xem chi tiết"}
                    </span>
                  </button>
                  {showCaseStudy && (
                    <div className="px-3.5 pb-3.5 pt-1 space-y-1.5 text-xs text-muted-foreground leading-relaxed border-t border-border/50">
                      <p>
                        <strong className="text-foreground">Bối cảnh: </strong>
                        {activeEssay.caseStudy.context}
                      </p>
                      <p>
                        <strong className="text-foreground">Xử lý: </strong>
                        {activeEssay.caseStudy.actions}
                      </p>
                      <p>
                        <strong className="text-foreground">Bài học liên hệ: </strong>
                        {activeEssay.caseStudy.lesson}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Trạng thái mức độ thuộc */}
              <div className="pt-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">Mức độ ghi nhớ đề này:</span>
                <div className="inline-flex items-center p-0.5 rounded-md bg-muted/60 border border-border/70">
                  {(
                    [
                      { key: "unstarted", label: "Chưa học" },
                      { key: "review", label: "Cần ôn lại" },
                      { key: "mastered", label: "Đã thuộc" },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => onSetMastery(activeEssay.id, st.key)}
                      className={cn(
                        "h-7 px-2.5 rounded-sm text-xs font-medium cursor-pointer transition-colors",
                        currentMastery === st.key
                          ? "bg-[#C6FF33] text-[#7D39EB] font-semibold"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center text-xs text-muted-foreground rounded-lg border border-border/80 bg-card">
          Chưa có câu tự luận nào cho bộ lọc này.
        </div>
      )}
    </div>
  );
}
