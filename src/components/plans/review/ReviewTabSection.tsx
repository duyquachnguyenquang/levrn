"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { AnimatedNumber, EASE_OUT_EXPO } from "@/components/ui/motion";
import { MarqueeText } from "@/components/ui/marquee-text";
import {
  SubjectReviewSet,
  computeReviewReadiness,
} from "@/lib/reviewTypes";
import { downloadReviewSetJson } from "@/lib/reviewImportExport";
import {
  Download,
  Settings2,
  Trash2,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { Subject } from "@/lib/types";
import { isRiskManagementSubject } from "@/data/rmaReviewSeed";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { toast } from "sonner";

interface ReviewTabSectionProps {
  reviewSets: SubjectReviewSet[];
  subjects: Subject[];
  isLoading: boolean;
  schemaNotice?: string | null;
  onCreateNew: () => void;
  onEditConfig: (set: SubjectReviewSet) => void;
  onDeleteSet: (id: string) => Promise<{ success: boolean }>;
  onRestoreRmaSeed?: (subject: Pick<Subject, "id" | "code" | "name">) => Promise<void>;
}

export function ReviewTabSection({
  reviewSets,
  subjects,
  isLoading,
  schemaNotice,
  onCreateNew,
  onEditConfig,
  onDeleteSet,
  onRestoreRmaSeed,
}: ReviewTabSectionProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"readiness_desc" | "name_asc" | "updated_desc">(
    "updated_desc"
  );
  const [moduleFilter, setModuleFilter] = useState<"ALL" | "mcq" | "essay" | "practice" | "mock">(
    "ALL"
  );

  const enriched = useMemo(() => {
    return reviewSets.map((set) => ({
      set,
      metrics: computeReviewReadiness(set),
    }));
  }, [reviewSets]);

  const totals = useMemo(() => {
    const totalSubjects = enriched.length;
    const totalQuestions = enriched.reduce(
      (acc, { set }) =>
        acc +
        set.content.mcqs.length +
        set.content.essays.length +
        set.content.cases.reduce((s, c) => s + c.scenarios.length, 0) +
        set.content.quantDrills.length,
      0
    );
    const avgReadiness =
      totalSubjects > 0
        ? Math.round(
            enriched.reduce((acc, { metrics }) => acc + metrics.overallPercent, 0) /
              totalSubjects
          )
        : 0;
    const totalMockRuns = enriched.reduce(
      (acc, { set }) => acc + set.progress.mockHistory.length,
      0
    );
    return { totalSubjects, totalQuestions, avgReadiness, totalMockRuns };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enriched.filter(({ set }) => {
      if (moduleFilter !== "ALL" && !set.config.modules[moduleFilter]) {
        return false;
      }
      if (!q) return true;
      return (
        set.subjectName.toLowerCase().includes(q) ||
        set.subjectCode.toLowerCase().includes(q) ||
        (set.config.subtitle || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "readiness_desc") {
        return b.metrics.overallPercent - a.metrics.overallPercent;
      }
      if (sortBy === "name_asc") {
        return a.set.subjectName.localeCompare(b.set.subjectName, "vi");
      }
      return (
        new Date(b.set.updatedAt).getTime() - new Date(a.set.updatedAt).getTime()
      );
    });
  }, [enriched, search, sortBy, moduleFilter]);

  // Kiểm tra môn RMA có trong danh sách môn nhưng chưa có bộ ôn tập
  const rmaSubjectMissing = useMemo(() => {
    const rmaSub = subjects.find((s) => isRiskManagementSubject(s));
    if (!rmaSub) return null;
    const hasSet = reviewSets.some((r) => r.subjectId === rmaSub.id);
    return hasSet ? null : rmaSub;
  }, [subjects, reviewSets]);

  const handleDelete = async (set: SubjectReviewSet) => {
    if (!window.confirm(`Xóa bộ ôn tập [${set.subjectCode}] ${set.subjectName}?`)) return;
    await onDeleteSet(set.id);
    toast.success(`Đã xóa bộ ôn tập [${set.subjectCode}]`);
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center space-y-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-xs text-muted-foreground font-medium">Đang tải kho ôn tập...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3.5 overflow-hidden">
      {schemaNotice && (
        <div className="shrink-0 p-2.5 rounded-md bg-amber-500/10 border border-amber-500/25 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{schemaNotice}</span>
        </div>
      )}

      {/* 1. Hairline KPI Strip */}
      <KpiStrip
        className="shrink-0"
        items={[
          {
            label: "Môn ôn tập",
            value: <AnimatedNumber value={totals.totalSubjects} />,
            meta: `${subjects.length} môn học`,
          },
          {
            label: "Ngân hàng bài tập",
            value: <AnimatedNumber value={totals.totalQuestions} />,
            meta: "TN · TL · Thực hành",
          },
          {
            label: "Độ sẵn sàng TB",
            value: (
              <span className="text-[#7D39EB] dark:text-[#C6FF33]">
                <AnimatedNumber value={totals.avgReadiness} suffix="%" />
              </span>
            ),
            meta: "Theo trọng số môn",
          },
          {
            label: "Lượt thi thử",
            value: <AnimatedNumber value={totals.totalMockRuns} />,
            meta: "Đề bấm giờ",
          },
        ]}
      />

      {/* 2. Thanh tìm kiếm, sắp xếp & bộ lọc */}
      <ListToolbar
        className="shrink-0"
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm môn ôn tập, mã môn..."
        sortValue={sortBy}
        defaultSortValue="updated_desc"
        onSortChange={(v) => setSortBy(v as typeof sortBy)}
        sortOptions={[
          { value: "updated_desc", label: "Cập nhật gần nhất" },
          { value: "readiness_desc", label: "Độ sẵn sàng giảm dần" },
          { value: "name_asc", label: "Tên môn A–Z" },
        ]}
        activeFilterCount={moduleFilter !== "ALL" ? 1 : 0}
        onResetFilters={() => setModuleFilter("ALL")}
        filterContent={
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-muted-foreground">Chế độ ôn tập</div>
            <div className="grid grid-cols-1 gap-1">
              {(
                [
                  { id: "ALL", label: "Tất cả bộ ôn tập" },
                  { id: "mcq", label: "Có Trắc nghiệm" },
                  { id: "essay", label: "Có Tự luận Rubric" },
                  { id: "practice", label: "Có Thực hành Case / ĐL" },
                  { id: "mock", label: "Có Phòng Thi thử" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setModuleFilter(opt.id)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-md text-xs text-left cursor-pointer transition-colors",
                    moduleFilter === opt.id
                      ? "bg-[#C6FF33] text-[#7D39EB] font-semibold"
                      : "text-foreground hover:bg-muted"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {/* 3. Bảng danh sách môn ôn tập ghim cố định header */}
      <div className="flex-1 min-h-0 flex flex-col rounded-lg border border-border/80 bg-card overflow-hidden">
        {/* Header bảng (Desktop) */}
        <div className="hidden md:grid md:grid-cols-12 gap-3 px-4 py-2.5 border-b border-border/70 bg-muted/30 text-xs font-medium text-muted-foreground shrink-0">
          <div className="md:col-span-5">Môn học</div>
          <div className="md:col-span-2">Cấu trúc điểm</div>
          <div className="md:col-span-2">Kho nội dung</div>
          <div className="md:col-span-2">Độ sẵn sàng</div>
          <div className="md:col-span-1 text-right">Thao tác</div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/60">
          {filtered.length > 0 ? (
            filtered.map(({ set, metrics }, idx) => {
              const practiceCount =
                set.content.cases.length + set.content.quantDrills.length;
              const weightParts = [
                set.config.modules.mcq && set.config.weights.mcq > 0
                  ? `${set.config.weights.mcq}% TN`
                  : null,
                set.config.modules.essay && set.config.weights.essay > 0
                  ? `${set.config.weights.essay}% TL`
                  : null,
                set.config.modules.practice && set.config.weights.practice > 0
                  ? `${set.config.weights.practice}% TH`
                  : null,
              ].filter(Boolean);

              return (
                <div
                  key={set.id}
                  onClick={() => router.push(`/plans/review/${set.subjectId}`)}
                  className="px-3.5 sm:px-4 py-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-3 items-center hover:bg-muted/30 transition-colors cursor-pointer"
                >
                  {/* Mã cố định w-14 + Tên môn */}
                  <div className="md:col-span-5 flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex items-center justify-center text-center shrink-0 w-14 h-5 rounded-xs font-mono font-semibold text-[10px] sm:text-[11px] bg-[#7D39EB] text-white truncate px-1">
                      {set.subjectCode}
                    </span>
                    <div className="min-w-0 flex-1">
                      <MarqueeText
                        text={set.subjectName}
                        className="text-sm font-semibold text-foreground"
                      />
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate mt-0.5">
                        <span className="truncate">
                          {set.config.subtitle || "Bộ ôn tập môn học"}
                        </span>
                        {metrics.latestMockScore !== null && (
                          <span className="shrink-0 font-mono tabular-nums text-foreground font-medium">
                            · Thi thử {metrics.latestMockScore.toFixed(1)}/10
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Cấu trúc điểm */}
                  <div className="md:col-span-2 text-xs font-mono tabular-nums text-muted-foreground">
                    {weightParts.length > 0 ? weightParts.join(" · ") : "Linh hoạt"}
                  </div>

                  {/* Kho nội dung */}
                  <div className="md:col-span-2 text-xs font-mono tabular-nums text-muted-foreground">
                    {set.content.chapters.length}C · {set.content.mcqs.length} TN ·{" "}
                    {set.content.essays.length} TL · {practiceCount} TH
                  </div>

                  {/* Độ sẵn sàng */}
                  <div className="md:col-span-2 space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-muted-foreground">Tiến độ</span>
                      <span className="font-semibold text-foreground">
                        {metrics.overallPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-xs bg-muted overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: 0.32,
                          delay: Math.min(idx, 7) * 0.03,
                          ease: EASE_OUT_EXPO,
                        }}
                        className="h-full rounded-xs bg-[#7D39EB] dark:bg-[#C6FF33]"
                        style={{
                          width: `${metrics.overallPercent}%`,
                          transformOrigin: "left",
                        }}
                      />
                    </div>
                  </div>

                  {/* Thao tác icon-only */}
                  <div
                    className="md:col-span-1 flex items-center md:justify-end gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onEditConfig(set)}
                      className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                      title="Cấu hình & Import JSON"
                      aria-label="Cấu hình và Import JSON"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        downloadReviewSetJson(set, true);
                        toast.success(`Đã xuất JSON bộ ôn [${set.subjectCode}]`);
                      }}
                      className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                      title="Xuất file JSON sao lưu"
                      aria-label="Xuất file JSON sao lưu"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(set)}
                      className="h-8 w-8 rounded-md text-muted-foreground hover:text-destructive cursor-pointer"
                      title="Xóa bộ ôn tập"
                      aria-label="Xóa bộ ôn tập"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 px-4 text-center space-y-3">
              <p className="text-xs text-muted-foreground">
                {reviewSets.length === 0
                  ? "Chưa có bộ ôn tập nào — bấm nút + ở góc trên để tạo hoặc Import JSON từ bài giảng"
                  : "Không tìm thấy môn ôn tập phù hợp"}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {rmaSubjectMissing && onRestoreRmaSeed && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onRestoreRmaSeed(rmaSubjectMissing)}
                    className="h-8 rounded-md text-xs font-medium gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Khôi phục bộ ôn [{rmaSubjectMissing.code}] Quản trị rủi ro</span>
                  </Button>
                )}
                {reviewSets.length === 0 && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={onCreateNew}
                    className="h-8 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
                  >
                    Tạo bộ ôn tập đầu tiên
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
