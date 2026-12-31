"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { KpiStrip } from "@/components/ui/kpi-strip";
import { AnimatedNumber } from "@/components/ui/motion";
import {
  ReviewTabKey,
  SubjectReviewSet,
  computeReviewReadiness,
} from "@/lib/reviewTypes";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  RotateCcw,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ReviewOverviewPanelProps {
  reviewSet: SubjectReviewSet;
  onNavigateTab: (tab: ReviewTabKey, filter?: { chapterId?: string; onlyWrong?: boolean }) => void;
  onResetProgress: () => void;
}

export function ReviewOverviewPanel({
  reviewSet,
  onNavigateTab,
  onResetProgress,
}: ReviewOverviewPanelProps) {
  const { config, content, progress } = reviewSet;
  const metrics = computeReviewReadiness(reviewSet);

  const kpiItems = [
    {
      label: "Độ sẵn sàng tổng",
      value: (
        <span className="text-[#7D39EB] dark:text-[#C6FF33]">
          <AnimatedNumber value={metrics.overallPercent} suffix="%" />
        </span>
      ),
      meta: `Sổ tay ${metrics.handbookPercent}%`,
    },
    ...(config.modules.mcq
      ? [
          {
            label: `Trắc nghiệm (${config.weights.mcq}%)`,
            value: (
              <span className="font-mono tabular-nums">
                {metrics.mcqCorrect}/{metrics.mcqTotal}
              </span>
            ),
            meta:
              progress.mcqWrongIds.length > 0
                ? `${progress.mcqWrongIds.length} câu cần ôn lại`
                : `${metrics.mcqPercent}% đạt`,
          },
        ]
      : []),
    ...(config.modules.essay
      ? [
          {
            label: `Tự luận (${config.weights.essay}%)`,
            value: (
              <span className="font-mono tabular-nums">
                {metrics.essayMastered}/{metrics.essayTotal}
              </span>
            ),
            meta: `${metrics.essayPercent}% đã thuộc`,
          },
        ]
      : []),
    ...(config.modules.practice
      ? [
          {
            label: `Thực hành (${config.weights.practice}%)`,
            value: (
              <span className="font-mono tabular-nums">
                {metrics.practiceDone}/{metrics.practiceTotal}
              </span>
            ),
            meta: `${metrics.practicePercent}% hoàn thành`,
          },
        ]
      : []),
  ];

  // Đảm bảo tối đa 4 cột gọn đẹp trên KpiStrip
  const displayKpis = kpiItems.slice(0, 4);

  return (
    <div className="space-y-4">
      {/* 1. Thanh KPI độ sẵn sàng theo đúng tỷ trọng điểm của môn */}
      <KpiStrip items={displayKpis} />

      {/* 2. Lối tắt ôn nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {config.modules.mcq && progress.mcqWrongIds.length > 0 && (
          <button
            type="button"
            onClick={() => onNavigateTab("mcq", { onlyWrong: true })}
            className="p-3.5 rounded-lg border border-border/80 bg-card hover:bg-muted/40 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">Ưu tiên sửa sai</div>
              <div className="text-sm font-semibold text-foreground mt-0.5 truncate">
                Ôn {progress.mcqWrongIds.length} câu làm sai
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        )}

        {config.modules.handbook && (
          <button
            type="button"
            onClick={() => onNavigateTab("handbook")}
            className="p-3.5 rounded-lg border border-border/80 bg-card hover:bg-muted/40 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Sổ tay trọng tâm</span>
              </div>
              <div className="text-sm font-semibold text-foreground mt-0.5 truncate">
                {content.chapters.length} chương · {content.comparisons.length} bảng so sánh
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        )}

        {config.modules.essay && (
          <button
            type="button"
            onClick={() => onNavigateTab("essay")}
            className="p-3.5 rounded-lg border border-border/80 bg-card hover:bg-muted/40 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                <span>Xưởng Tự luận</span>
              </div>
              <div className="text-sm font-semibold text-foreground mt-0.5 truncate">
                {content.essays.length} đề có Rubric chuẩn
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        )}

        {config.modules.practice && (
          <button
            type="button"
            onClick={() => onNavigateTab("practice")}
            className="p-3.5 rounded-lg border border-border/80 bg-card hover:bg-muted/40 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                <FlaskConical className="h-3.5 w-3.5" />
                <span>Phòng Thực hành</span>
              </div>
              <div className="text-sm font-semibold text-foreground mt-0.5 truncate">
                {content.cases.length} Case · {content.quantDrills.length} bài tính
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
          </button>
        )}

        {config.modules.mock && (
          <button
            type="button"
            onClick={() => onNavigateTab("mock")}
            className="p-3.5 rounded-lg border border-[#7D39EB]/40 bg-[#7D39EB]/5 hover:bg-[#7D39EB]/10 text-left transition-colors cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Timer className="h-3.5 w-3.5" />
                <span>Phòng Thi thử</span>
              </div>
              <div className="text-sm font-semibold text-foreground mt-0.5 truncate">
                {content.mockExams.length > 0
                  ? `${content.mockExams.length} đề bấm giờ 10đ`
                  : "Tạo đề thi thử nhanh"}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#7D39EB] dark:text-[#C6FF33] shrink-0" />
          </button>
        )}
      </div>

      {/* 3. Bản đồ độ phủ kiến thức theo từng chương */}
      <div className="rounded-lg border border-border/80 bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">Độ phủ kiến thức theo chương</h3>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              if (window.confirm("Đặt lại toàn bộ tiến độ làm bài của môn này?")) {
                onResetProgress();
              }
            }}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive cursor-pointer gap-1"
            title="Đặt lại tiến độ làm bài"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Đặt lại tiến độ</span>
          </Button>
        </div>

        {content.chapters.length > 0 ? (
          <div className="divide-y divide-border/60">
            {content.chapters.map((ch) => {
              const chMcqs = content.mcqs.filter((m) => m.chapterId === ch.id);
              const chMcqCorrect = chMcqs.filter(
                (m) => progress.mcqAnswers[m.id] === m.correctIndex
              ).length;
              const chEssays = content.essays.filter((e) => e.chapterId === ch.id);
              const chEssayDone = chEssays.filter(
                (e) => progress.essayMastery[e.id] === "mastered"
              ).length;
              const isRead = progress.handbookReadChapters.includes(ch.id);
              const pct =
                chMcqs.length > 0
                  ? Math.round((chMcqCorrect / chMcqs.length) * 100)
                  : isRead
                  ? 100
                  : 0;

              return (
                <div
                  key={ch.id}
                  onClick={() => onNavigateTab("handbook", { chapterId: ch.id })}
                  className="px-4 py-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center hover:bg-muted/30 transition-colors cursor-pointer"
                >
                  <div className="md:col-span-6 flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        "inline-flex items-center justify-center shrink-0 w-12 h-5 rounded-xs font-mono text-[11px] font-semibold",
                        ch.priority === "core"
                          ? "bg-[#7D39EB] text-white"
                          : "bg-muted text-muted-foreground border border-border/70"
                      )}
                    >
                      {ch.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-medium text-foreground truncate">
                          {ch.shortTitle || ch.title}
                        </span>
                        {ch.priority === "core" && (
                          <span className="shrink-0 px-1.5 py-0.5 rounded-xs bg-[#C6FF33]/25 text-foreground text-[10px] font-mono">
                            Trọng tâm
                          </span>
                        )}
                      </div>
                      {ch.examRole && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {ch.examRole}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-3 flex items-center gap-3 text-xs font-mono tabular-nums text-muted-foreground">
                    <span>
                      TN {chMcqCorrect}/{chMcqs.length}
                    </span>
                    <span>
                      TL {chEssayDone}/{chEssays.length}
                    </span>
                    {isRead && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="md:col-span-3 flex items-center gap-2.5">
                    <div className="h-1.5 flex-1 rounded-xs bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-xs bg-[#7D39EB] dark:bg-[#C6FF33]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono tabular-nums text-foreground w-9 text-right">
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center text-xs text-muted-foreground">
            Chưa có chương nào — vào mục Sổ tay hoặc Cấu hình & Import JSON để nạp nội dung môn học.
          </div>
        )}
      </div>

      {/* 4. Lịch sử điểm Thi thử gần đây */}
      {progress.mockHistory.length > 0 && (
        <div className="rounded-lg border border-border/80 bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border/70 flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Lịch sử Thi thử gần nhất</h3>
          </div>
          <div className="divide-y divide-border/60">
            {progress.mockHistory.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-foreground truncate">{item.paperTitle}</div>
                  <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
                    {new Date(item.completedAt).toLocaleString("vi-VN")} ·{" "}
                    {Math.floor(item.durationSeconds / 60)}p {item.durationSeconds % 60}s
                  </div>
                </div>
                <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                  <span className="text-muted-foreground">
                    TN {item.mcqScore.toFixed(2)} · TL {item.essayScore.toFixed(2)} · TH{" "}
                    {item.practiceScore.toFixed(2)}
                  </span>
                  <span className="px-2 py-0.5 rounded-xs bg-[#C6FF33] text-[#7D39EB] font-semibold">
                    {item.totalScore.toFixed(2)} / 10
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
