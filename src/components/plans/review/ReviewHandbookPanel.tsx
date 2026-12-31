"use client";

import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ReviewChapter,
  ReviewReferenceMatrix2D,
  SubjectReviewSet,
} from "@/lib/reviewTypes";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Grid3X3,
  Plus,
  Scale,
  Search,
  Table2,
  Trash2,
  Pencil,
  AlertTriangle,
  Sigma,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ReviewHandbookPanelProps {
  reviewSet: SubjectReviewSet;
  initialChapterId?: string | null;
  onToggleChapterRead: (chapterId: string) => void;
  onAddChapter: () => void;
  onEditChapter: (chapter: ReviewChapter) => void;
  onDeleteChapter: (chapterId: string) => void;
}

type HandbookSubTab = "chapters" | "comparisons" | "references";

export function ReviewHandbookPanel({
  reviewSet,
  initialChapterId,
  onToggleChapterRead,
  onAddChapter,
  onEditChapter,
  onDeleteChapter,
}: ReviewHandbookPanelProps) {
  const { content, progress } = reviewSet;
  const [subTab, setSubTab] = useState<HandbookSubTab>("chapters");
  const [search, setSearch] = useState("");
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    initialChapterId || "ALL"
  );
  const [onlyHot, setOnlyHot] = useState(false);
  const [selectedMatrixCells, setSelectedMatrixCells] = useState<Record<string, string>>({});

  const hasReferences =
    content.referenceTables.length > 0 || content.referenceMatrices.length > 0;

  const filteredChapters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return content.chapters.filter((ch) => {
      if (selectedChapterId !== "ALL" && ch.id !== selectedChapterId) return false;
      if (onlyHot && ch.priority !== "core") return false;
      if (!q) return true;
      const inSummary =
        ch.title.toLowerCase().includes(q) ||
        ch.shortTitle.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q);
      const inPoints = ch.keyPoints.some(
        (kp) =>
          kp.heading.toLowerCase().includes(q) ||
          kp.bullets.some((b) => b.toLowerCase().includes(q))
      );
      const inFormulas = ch.formulas.some(
        (f) =>
          f.label.toLowerCase().includes(q) ||
          f.expression.toLowerCase().includes(q)
      );
      const inTraps = ch.examTraps.some((t) => t.toLowerCase().includes(q));
      return inSummary || inPoints || inFormulas || inTraps;
    });
  }, [content.chapters, selectedChapterId, onlyHot, search]);

  const filteredComparisons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return content.comparisons.filter((cmp) => {
      if (
        selectedChapterId !== "ALL" &&
        cmp.chapterIds.length > 0 &&
        !cmp.chapterIds.includes(selectedChapterId)
      ) {
        return false;
      }
      if (onlyHot && !cmp.isExamHot) return false;
      if (!q) return true;
      return (
        cmp.title.toLowerCase().includes(q) ||
        cmp.leftTitle.toLowerCase().includes(q) ||
        cmp.rightTitle.toLowerCase().includes(q) ||
        cmp.takeaway.toLowerCase().includes(q) ||
        cmp.rows.some(
          (r) =>
            r.criterion.toLowerCase().includes(q) ||
            r.left.toLowerCase().includes(q) ||
            r.right.toLowerCase().includes(q)
        )
      );
    });
  }, [content.comparisons, selectedChapterId, onlyHot, search]);

  const renderMatrix2D = (matrix: ReviewReferenceMatrix2D) => {
    const selectedCode =
      selectedMatrixCells[matrix.id] || matrix.cells[0]?.code || "";
    const activeCell =
      matrix.cells.find((c) => c.code === selectedCode) || matrix.cells[0];

    const toneClass = (tone?: string, active?: boolean) => {
      if (active) {
        return "bg-[#7D39EB] text-white border-[#7D39EB]";
      }
      if (tone === "low") return "bg-emerald-500/10 border-emerald-500/30 text-foreground";
      if (tone === "medium") return "bg-amber-500/10 border-amber-500/30 text-foreground";
      if (tone === "high") return "bg-orange-500/10 border-orange-500/30 text-foreground";
      if (tone === "critical") return "bg-rose-500/10 border-rose-500/30 text-foreground";
      return "bg-muted/30 border-border/70 text-foreground";
    };

    return (
      <div
        key={matrix.id}
        className="rounded-lg border border-border/80 bg-card p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded-xs bg-muted border border-border/70 font-mono text-[11px] font-semibold text-muted-foreground">
                {matrix.code}
              </span>
              <h4 className="text-sm font-semibold text-foreground">{matrix.title}</h4>
            </div>
            {matrix.description && (
              <p className="text-xs text-muted-foreground mt-1">{matrix.description}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* Lưới Ma trận 2D */}
          <div className="lg:col-span-7 overflow-x-auto">
            <div className="min-w-[280px] space-y-1.5">
              <div
                className="grid gap-1.5 items-center text-[11px] text-muted-foreground font-medium"
                style={{
                  gridTemplateColumns: `minmax(84px, 110px) repeat(${matrix.colHeaders.length}, minmax(0, 1fr))`,
                }}
              >
                <div className="truncate font-mono text-[10px]">
                  {matrix.rowAxisLabel}
                </div>
                {matrix.colHeaders.map((ch, idx) => (
                  <div key={idx} className="text-center truncate px-1">
                    {ch}
                  </div>
                ))}
              </div>

              {matrix.rowHeaders.map((rh, rIdx) => (
                <div
                  key={rIdx}
                  className="grid gap-1.5 items-stretch"
                  style={{
                    gridTemplateColumns: `minmax(84px, 110px) repeat(${matrix.colHeaders.length}, minmax(0, 1fr))`,
                  }}
                >
                  <div className="text-[11px] text-muted-foreground font-medium flex items-center pr-1 leading-tight">
                    {rh}
                  </div>
                  {matrix.colHeaders.map((_, cIdx) => {
                    const cell = matrix.cells.find(
                      (c) => c.rowIndex === rIdx && c.colIndex === cIdx
                    );
                    if (!cell) {
                      return (
                        <div
                          key={cIdx}
                          className="min-h-[48px] rounded-md border border-border/40 bg-muted/10"
                        />
                      );
                    }
                    const isSelected = activeCell?.code === cell.code;
                    return (
                      <button
                        key={cIdx}
                        type="button"
                        onClick={() =>
                          setSelectedMatrixCells((prev) => ({
                            ...prev,
                            [matrix.id]: cell.code,
                          }))
                        }
                        className={cn(
                          "min-h-[48px] p-2 rounded-md border text-center transition-colors cursor-pointer flex flex-col items-center justify-center",
                          toneClass(cell.tone, isSelected)
                        )}
                      >
                        <span className="font-mono font-semibold text-xs">
                          {cell.code}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Chi tiết ô đang chọn */}
          {activeCell && (
            <div className="lg:col-span-5 rounded-md border border-border/80 bg-muted/25 p-3.5 space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-xs bg-[#C6FF33] text-[#7D39EB] font-mono text-xs font-semibold">
                  {activeCell.code}
                </span>
                {activeCell.title && (
                  <span className="text-xs font-semibold text-foreground">
                    {activeCell.title}
                  </span>
                )}
              </div>
              <p className="text-xs text-foreground leading-relaxed">
                {activeCell.description}
              </p>
              {activeCell.policy && (
                <div className="pt-2 border-t border-border/60 text-xs text-muted-foreground leading-relaxed">
                  <span className="font-medium text-foreground">Chính sách áp dụng: </span>
                  {activeCell.policy}
                </div>
              )}
            </div>
          )}
        </div>

        {matrix.note && (
          <p className="text-xs text-muted-foreground pt-1 border-t border-border/50">
            {matrix.note}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Thanh điều khiển Sổ tay */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {/* Sub-tab: Kiến thức chương | Bảng so sánh | Bảng tra cứu & Ma trận */}
        <div className="inline-flex items-center p-0.5 rounded-md bg-muted/60 border border-border/70 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSubTab("chapters")}
            className={cn(
              "px-3 h-8 rounded-sm text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap",
              subTab === "chapters"
                ? "bg-card text-foreground font-semibold border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Chương ({content.chapters.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("comparisons")}
            className={cn(
              "px-3 h-8 rounded-sm text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap",
              subTab === "comparisons"
                ? "bg-card text-foreground font-semibold border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Scale className="h-3.5 w-3.5" />
            <span>So sánh ({content.comparisons.length})</span>
          </button>
          {hasReferences && (
            <button
              type="button"
              onClick={() => setSubTab("references")}
              className={cn(
                "px-3 h-8 rounded-sm text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap",
                subTab === "references"
                  ? "bg-card text-foreground font-semibold border border-border/60"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span>
                Tra cứu ({content.referenceTables.length + content.referenceMatrices.length})
              </span>
            </button>
          )}
        </div>

        {/* Tìm kiếm + Chỉ trọng tâm + Thêm chương */}
        <div className="flex items-center gap-2 flex-1 sm:max-w-md">
          <div className="relative flex-1 min-w-0">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm khái niệm, công thức, từ khóa..."
              className="h-9 pl-8 text-xs rounded-md bg-card border-border/80"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOnlyHot((v) => !v)}
            className={cn(
              "h-9 px-2.5 rounded-md text-xs font-medium shrink-0 cursor-pointer",
              onlyHot
                ? "border-[#7D39EB] bg-[#7D39EB]/10 text-foreground font-semibold"
                : "border-border/80 bg-card text-muted-foreground"
            )}
          >
            Trọng tâm
          </Button>
          {subTab === "chapters" && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onAddChapter}
              className="h-9 w-9 rounded-md border-border/80 bg-card hover:bg-muted shrink-0 cursor-pointer"
              title="Thêm chương mới"
              aria-label="Thêm chương mới"
            >
              <Plus className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Bộ lọc chương nhanh */}
      {content.chapters.length > 0 && subTab !== "references" && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedChapterId("ALL")}
            className={cn(
              "h-7 px-2.5 rounded-md border text-xs font-medium shrink-0 cursor-pointer transition-colors",
              selectedChapterId === "ALL"
                ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB] font-semibold"
                : "bg-card border-border/70 text-muted-foreground hover:text-foreground"
            )}
          >
            Tất cả
          </button>
          {content.chapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setSelectedChapterId(ch.id)}
              className={cn(
                "h-7 px-2.5 rounded-md border text-xs font-medium shrink-0 cursor-pointer transition-colors inline-flex items-center gap-1.5",
                selectedChapterId === ch.id
                  ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB] font-semibold"
                  : "bg-card border-border/70 text-muted-foreground hover:text-foreground"
              )}
            >
              <span className="font-mono text-[11px]">{ch.code}</span>
              <span className="hidden sm:inline max-w-[140px] truncate">{ch.shortTitle}</span>
            </button>
          ))}
        </div>
      )}

      {/* NỘI DUNG TAB 1: CHƯƠNG */}
      {subTab === "chapters" && (
        <div className="space-y-3.5">
          {filteredChapters.length > 0 ? (
            filteredChapters.map((ch) => {
              const isRead = progress.handbookReadChapters.includes(ch.id);
              const visiblePoints = onlyHot
                ? ch.keyPoints.filter((kp) => kp.isExamHot)
                : ch.keyPoints;

              return (
                <article
                  key={ch.id}
                  className="rounded-lg border border-border/80 bg-card overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-border/60 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-xs font-mono text-xs font-semibold shrink-0",
                          ch.priority === "core"
                            ? "bg-[#7D39EB] text-white"
                            : "bg-muted text-muted-foreground border border-border/70"
                        )}
                      >
                        {ch.code}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-semibold text-foreground truncate">
                          {ch.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground font-mono">
                          {ch.examWeightPercent !== undefined && (
                            <span>Tỷ trọng ~{ch.examWeightPercent}%</span>
                          )}
                          {ch.fileSource && <span>· {ch.fileSource}</span>}
                          {ch.pageCount && <span>· {ch.pageCount} tr</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onToggleChapterRead(ch.id)}
                        className={cn(
                          "h-8 px-2.5 rounded-md text-xs font-medium cursor-pointer gap-1.5",
                          isRead
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "border-border/80 bg-background text-muted-foreground"
                        )}
                      >
                        {isRead ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Circle className="h-3.5 w-3.5" />
                        )}
                        <span>{isRead ? "Đã đọc" : "Đánh dấu đã đọc"}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onEditChapter(ch)}
                        className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                        title="Sửa chương"
                        aria-label="Sửa chương"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onDeleteChapter(ch.id)}
                        className="h-8 w-8 rounded-md text-muted-foreground hover:text-destructive cursor-pointer"
                        title="Xóa chương"
                        aria-label="Xóa chương"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="p-4 space-y-4">
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {ch.summary}
                    </p>

                    {/* Các mục trọng tâm */}
                    {visiblePoints.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {visiblePoints.map((kp, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-md border border-border/70 bg-background/60 space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                                {kp.heading}
                              </h4>
                              {kp.slideRef && (
                                <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                                  {kp.slideRef}
                                </span>
                              )}
                            </div>
                            <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4 leading-relaxed">
                              {kp.bullets.map((b, bIdx) => (
                                <li key={bIdx}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Công thức */}
                    {ch.formulas.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                          <Sigma className="h-3.5 w-3.5" />
                          <span>Công thức & Quy tắc cần nhớ</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {ch.formulas.map((f, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-md border border-border/70 bg-muted/25 space-y-1"
                            >
                              <div className="text-xs font-medium text-foreground">{f.label}</div>
                              <div className="font-mono text-xs text-[#7D39EB] dark:text-[#C6FF33] font-semibold">
                                {f.expression}
                              </div>
                              {f.note && (
                                <div className="text-[11px] text-muted-foreground">{f.note}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Bẫy đề thi */}
                    {ch.examTraps.length > 0 && (
                      <div className="p-3 rounded-md border border-amber-500/30 bg-amber-500/5 space-y-1.5">
                        <div className="text-xs font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span>Bẫy dễ nhầm khi thi</span>
                        </div>
                        <ul className="space-y-1 text-xs text-foreground/90 list-disc pl-4 leading-relaxed">
                          {ch.examTraps.map((trap, idx) => (
                            <li key={idx}>{trap}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <div className="py-12 text-center text-xs text-muted-foreground rounded-lg border border-border/80 bg-card">
              Không có chương phù hợp với bộ lọc hiện tại.
            </div>
          )}
        </div>
      )}

      {/* NỘI DUNG TAB 2: BẢNG SO SÁNH CẶP DỄ NHẦM */}
      {subTab === "comparisons" && (
        <div className="space-y-3.5">
          {filteredComparisons.length > 0 ? (
            filteredComparisons.map((cmp) => (
              <div
                key={cmp.id}
                className="rounded-lg border border-border/80 bg-card overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-1.5 py-0.5 rounded-xs bg-muted border border-border/70 font-mono text-[11px] font-semibold text-muted-foreground shrink-0">
                      {cmp.code}
                    </span>
                    <h4 className="text-sm font-semibold text-foreground truncate">
                      {cmp.title}
                    </h4>
                  </div>
                  {cmp.isExamHot && (
                    <span className="px-1.5 py-0.5 rounded-xs bg-[#C6FF33]/25 text-foreground font-mono text-[10px] shrink-0">
                      Trọng tâm
                    </span>
                  )}
                </div>

                {/* Desktop table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border/60 bg-muted/25 text-left text-muted-foreground">
                        <th className="py-2 px-4 font-medium w-[22%]">Tiêu chí</th>
                        <th className="py-2 px-4 font-semibold text-foreground w-[39%]">
                          {cmp.leftTitle}
                        </th>
                        <th className="py-2 px-4 font-semibold text-foreground w-[39%]">
                          {cmp.rightTitle}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {cmp.rows.map((r, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-4 font-medium text-muted-foreground align-top">
                            {r.criterion}
                          </td>
                          <td className="py-2.5 px-4 text-foreground leading-relaxed align-top">
                            {r.left}
                          </td>
                          <td className="py-2.5 px-4 text-foreground leading-relaxed align-top">
                            {r.right}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile stacked cards */}
                <div className="sm:hidden divide-y divide-border/60">
                  {cmp.rows.map((r, idx) => (
                    <div key={idx} className="p-3 space-y-2 text-xs">
                      <div className="font-semibold text-foreground">{r.criterion}</div>
                      <div className="p-2 rounded-md bg-muted/25 border border-border/50">
                        <div className="text-[11px] font-medium text-muted-foreground">
                          {cmp.leftTitle}
                        </div>
                        <div className="text-foreground mt-0.5 leading-relaxed">{r.left}</div>
                      </div>
                      <div className="p-2 rounded-md bg-muted/25 border border-border/50">
                        <div className="text-[11px] font-medium text-muted-foreground">
                          {cmp.rightTitle}
                        </div>
                        <div className="text-foreground mt-0.5 leading-relaxed">{r.right}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {cmp.takeaway && (
                  <div className="px-4 py-2.5 bg-muted/20 border-t border-border/60 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">Ghi nhớ nhanh: </span>
                    {cmp.takeaway}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="py-12 text-center text-xs text-muted-foreground rounded-lg border border-border/80 bg-card">
              Chưa có bảng so sánh nào cho bộ lọc này.
            </div>
          )}
        </div>
      )}

      {/* NỘI DUNG TAB 3: BẢNG TRA CỨU & MA TRẬN 2D */}
      {subTab === "references" && (
        <div className="space-y-4">
          {content.referenceMatrices.map((matrix) => renderMatrix2D(matrix))}

          {content.referenceTables.map((tbl) => (
            <div
              key={tbl.id}
              className="rounded-lg border border-border/80 bg-card overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <Table2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="px-1.5 py-0.5 rounded-xs bg-muted border border-border/70 font-mono text-[11px] font-semibold text-muted-foreground">
                    {tbl.code}
                  </span>
                  <h4 className="text-sm font-semibold text-foreground">{tbl.title}</h4>
                </div>
                {tbl.description && (
                  <p className="text-xs text-muted-foreground mt-1">{tbl.description}</p>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border/60 bg-muted/25 text-left text-muted-foreground">
                      {tbl.columns.map((col) => (
                        <th key={col.key} className="py-2 px-4 font-medium">
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {tbl.rows.map((row, idx) => (
                      <tr key={idx}>
                        {tbl.columns.map((col) => (
                          <td
                            key={col.key}
                            className={cn(
                              "py-2.5 px-4 align-top leading-relaxed",
                              col.mono
                                ? "font-mono font-semibold text-foreground whitespace-nowrap"
                                : "text-foreground"
                            )}
                          >
                            {row[col.key] || "--"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
