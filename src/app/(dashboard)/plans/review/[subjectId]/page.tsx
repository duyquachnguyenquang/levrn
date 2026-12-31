"use client";

import React, { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useSubjects } from "@/hooks/useSubjects";
import { useSubjectReviews } from "@/hooks/useSubjectReviews";
import { useStudyPlans } from "@/hooks/useStudyPlans";
import {
  ReviewChapter,
  ReviewEssayQuestion,
  ReviewMcqQuestion,
  ReviewQuantDrill,
  ReviewTabKey,
  createEmptyReviewProgress,
} from "@/lib/reviewTypes";
import {
  buildAiReviewPrompt,
  downloadReviewSetJson,
} from "@/lib/reviewImportExport";
import { ReviewOverviewPanel } from "@/components/plans/review/ReviewOverviewPanel";
import { ReviewHandbookPanel } from "@/components/plans/review/ReviewHandbookPanel";
import { ReviewMcqPanel } from "@/components/plans/review/ReviewMcqPanel";
import { ReviewEssayPanel } from "@/components/plans/review/ReviewEssayPanel";
import { ReviewPracticePanel } from "@/components/plans/review/ReviewPracticePanel";
import { ReviewMockExamPanel } from "@/components/plans/review/ReviewMockExamPanel";
import { ReviewSetModal } from "@/components/plans/review/ReviewSetModal";
import {
  ReviewEditorTarget,
  ReviewItemEditorModal,
} from "@/components/plans/review/ReviewItemEditorModal";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  FlaskConical,
  LayoutGrid,
  Settings2,
  Sparkles,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { LAYOUT_SPRING } from "@/components/ui/motion";
import { toast } from "sonner";

export default function SubjectReviewStudioPage() {
  const params = useParams();
  const router = useRouter();
  const subjectId = typeof params?.subjectId === "string" ? params.subjectId : "";

  const { subjects } = useSubjects();
  const {
    reviewSets,
    isLoading,
    createReviewSet,
    updateReviewSet,
    updateProgress,
    updateContent,
  } = useSubjectReviews(subjects);
  const { tasks } = useStudyPlans();

  const [activeTab, setActiveTab] = useState<ReviewTabKey>("overview");
  const [navFilterChapter, setNavFilterChapter] = useState<string | null>(null);
  const [navOnlyWrong, setNavOnlyWrong] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [editorTarget, setEditorTarget] = useState<ReviewEditorTarget | null>(null);

  const reviewSet = useMemo(
    () =>
      reviewSets.find(
        (r) => r.subjectId === subjectId || r.id === subjectId
      ) || null,
    [reviewSets, subjectId]
  );

  // Gom các câu hỏi từ nhiệm vụ Trắc nghiệm cũ của cùng môn (tuỳ chọn nhập thêm)
  const importableTaskQuizzes = useMemo(() => {
    if (!reviewSet) return [];
    const existingSet = new Set(
      reviewSet.content.mcqs.map((m) => m.question.trim().toLowerCase())
    );
    const list: ReviewMcqQuestion[] = [];
    tasks
      .filter((t) => t.subjectId === reviewSet.subjectId && Array.isArray(t.quizQuestions))
      .forEach((t) => {
        (t.quizQuestions || []).forEach((q, idx) => {
          const norm = q.question.trim().toLowerCase();
          if (!norm || existingSet.has(norm)) return;
          existingSet.add(norm);
          list.push({
            id: `mcq-task-${q.id}`,
            code: `NV · ${idx + 1}`,
            chapterId: reviewSet.content.chapters[0]?.id || "c1",
            priority: "core",
            sourceRef: t.title,
            question: q.question,
            options: q.options.slice(0, 4),
            correctIndex: q.correctIndex,
            explanation: q.explanation || "",
          });
        });
      });
    return list;
  }, [reviewSet, tasks]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-xs text-muted-foreground font-medium">
          Đang mở không gian ôn tập...
        </p>
      </div>
    );
  }

  if (!reviewSet) {
    const matchedSubject = subjects.find((s) => s.id === subjectId);
    return (
      <div className="max-w-lg mx-auto my-12 p-6 rounded-lg border border-border/80 bg-card text-center space-y-4">
        <h2 className="text-base font-semibold text-foreground">
          Chưa có bộ ôn tập cho môn học này
        </h2>
        <div className="flex items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/plans?tab=review")}
            className="h-9 px-3.5 rounded-md text-xs font-medium cursor-pointer gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại Kế hoạch</span>
          </Button>
          {matchedSubject && (
            <Button
              type="button"
              size="sm"
              onClick={async () => {
                await createReviewSet({ subject: matchedSubject });
                toast.success(`Đã khởi tạo bộ ôn tập [${matchedSubject.code}]`);
              }}
              className="h-9 px-3.5 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
            >
              Khởi tạo ngay
            </Button>
          )}
        </div>
      </div>
    );
  }

  const tabs: Array<{ key: ReviewTabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: "overview", label: "Tổng quan", icon: LayoutGrid },
    ...(reviewSet.config.modules.handbook
      ? [{ key: "handbook" as const, label: "Sổ tay", icon: BookOpen }]
      : []),
    ...(reviewSet.config.modules.mcq
      ? [{ key: "mcq" as const, label: "Trắc nghiệm", icon: CheckCircle2 }]
      : []),
    ...(reviewSet.config.modules.essay
      ? [{ key: "essay" as const, label: "Tự luận", icon: FileText }]
      : []),
    ...(reviewSet.config.modules.practice
      ? [{ key: "practice" as const, label: "Thực hành", icon: FlaskConical }]
      : []),
    ...(reviewSet.config.modules.mock
      ? [{ key: "mock" as const, label: "Thi thử", icon: Timer }]
      : []),
  ];

  const handleNavigateTab = (
    tab: ReviewTabKey,
    filter?: { chapterId?: string; onlyWrong?: boolean }
  ) => {
    setNavFilterChapter(filter?.chapterId || null);
    setNavOnlyWrong(Boolean(filter?.onlyWrong));
    setActiveTab(tab);
  };

  const handleCopyPrompt = async () => {
    const prompt = buildAiReviewPrompt({
      subjectCode: reviewSet.subjectCode,
      subjectName: reviewSet.subjectName,
      config: reviewSet.config,
    });
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success("Đã sao chép Prompt AI kèm JSON schema chuẩn");
    } catch {
      toast.error("Không thể sao chép");
    }
  };

  const handleSaveChapter = (chapter: ReviewChapter) => {
    updateContent(reviewSet.id, (prev) => {
      const exists = prev.chapters.some((c) => c.id === chapter.id);
      return {
        ...prev,
        chapters: exists
          ? prev.chapters.map((c) => (c.id === chapter.id ? chapter : c))
          : [...prev.chapters, chapter],
      };
    });
    toast.success(`Đã lưu chương ${chapter.code}`);
  };

  const handleSaveMcq = (mcq: ReviewMcqQuestion) => {
    updateContent(reviewSet.id, (prev) => {
      const exists = prev.mcqs.some((m) => m.id === mcq.id);
      return {
        ...prev,
        mcqs: exists
          ? prev.mcqs.map((m) => (m.id === mcq.id ? mcq : m))
          : [...prev.mcqs, mcq],
      };
    });
    toast.success("Đã lưu câu trắc nghiệm");
  };

  const handleSaveEssay = (essay: ReviewEssayQuestion) => {
    updateContent(reviewSet.id, (prev) => {
      const exists = prev.essays.some((e) => e.id === essay.id);
      return {
        ...prev,
        essays: exists
          ? prev.essays.map((e) => (e.id === essay.id ? essay : e))
          : [...prev.essays, essay],
      };
    });
    toast.success("Đã lưu đề tự luận");
  };

  const handleSaveQuant = (quant: ReviewQuantDrill) => {
    updateContent(reviewSet.id, (prev) => {
      const exists = prev.quantDrills.some((q) => q.id === quant.id);
      return {
        ...prev,
        quantDrills: exists
          ? prev.quantDrills.map((q) => (q.id === quant.id ? quant : q))
          : [...prev.quantDrills, quant],
      };
    });
    toast.success("Đã lưu bài tập định lượng");
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header phòng ôn tập phẳng chuẩn Swiss Tech */}
      <div className="flex flex-row items-center justify-between gap-2 pb-3 border-b border-border/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => router.push("/plans?tab=review")}
            className="h-9 w-9 rounded-md border-border/80 bg-card hover:bg-muted shrink-0 cursor-pointer"
            title="Quay lại Kế hoạch · Ôn tập"
            aria-label="Quay lại"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="inline-flex items-center justify-center shrink-0 w-14 h-6 rounded-xs font-mono font-semibold text-xs bg-[#7D39EB] text-white px-1 truncate">
            {reviewSet.subjectCode}
          </span>
          <h1 className="text-base sm:text-xl font-semibold text-foreground tracking-tight truncate">
            {reviewSet.subjectName}
          </h1>
        </div>

        {/* Cụm nút công cụ icon-only gọn gàng */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleCopyPrompt}
            className="h-9 w-9 rounded-md border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
            title="Copy Prompt AI tạo/mở rộng bộ ôn tập JSON"
            aria-label="Copy Prompt AI"
          >
            <Sparkles className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => {
              downloadReviewSetJson(reviewSet, true);
              toast.success(`Đã xuất file sao lưu [${reviewSet.subjectCode}]`);
            }}
            className="h-9 w-9 rounded-md border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
            title="Xuất JSON sao lưu"
            aria-label="Xuất JSON"
          >
            <Download className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setConfigModalOpen(true)}
            className="h-9 w-9 rounded-md border-border/80 bg-card hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
            title="Cấu hình tỷ trọng & Import JSON"
            aria-label="Cấu hình"
          >
            <Settings2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Thanh chuyển 6 chế độ ôn tập (responsive ngang mượt trên cả Mobile & PC) */}
      <div className="flex items-center p-1 rounded-lg bg-muted/60 border border-border/70 overflow-x-auto no-scrollbar gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setNavFilterChapter(null);
                setNavOnlyWrong(false);
                setActiveTab(tab.key);
              }}
              className={cn(
                "relative flex-1 min-w-fit h-9 px-3 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors",
                isActive
                  ? "text-[#7D39EB] font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="review-studio-tab"
                  transition={LAYOUT_SPRING}
                  className="absolute inset-0 rounded-md bg-[#C6FF33]"
                  aria-hidden="true"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Vùng nội dung theo chế độ đang chọn */}
      {activeTab === "overview" && (
        <ReviewOverviewPanel
          reviewSet={reviewSet}
          onNavigateTab={handleNavigateTab}
          onResetProgress={() => {
            updateProgress(reviewSet.id, () => createEmptyReviewProgress());
            toast.success("Đã đặt lại tiến độ ôn tập");
          }}
        />
      )}

      {activeTab === "handbook" && (
        <ReviewHandbookPanel
          reviewSet={reviewSet}
          initialChapterId={navFilterChapter}
          onToggleChapterRead={(chId) => {
            updateProgress(reviewSet.id, (prev) => {
              const exists = prev.handbookReadChapters.includes(chId);
              return {
                ...prev,
                handbookReadChapters: exists
                  ? prev.handbookReadChapters.filter((id) => id !== chId)
                  : [...prev.handbookReadChapters, chId],
              };
            });
          }}
          onAddChapter={() => setEditorTarget({ kind: "chapter", initial: null })}
          onEditChapter={(ch) => setEditorTarget({ kind: "chapter", initial: ch })}
          onDeleteChapter={(chId) => {
            if (!window.confirm("Xóa chương này khỏi sổ tay?")) return;
            updateContent(reviewSet.id, (prev) => ({
              ...prev,
              chapters: prev.chapters.filter((c) => c.id !== chId),
            }));
          }}
        />
      )}

      {activeTab === "mcq" && (
        <ReviewMcqPanel
          reviewSet={reviewSet}
          initialChapterId={navFilterChapter}
          initialOnlyWrong={navOnlyWrong}
          importableTaskQuizCount={importableTaskQuizzes.length}
          onAnswerMcq={(qId, optIdx, isCorrect) => {
            updateProgress(reviewSet.id, (prev) => {
              const wrongSet = new Set(prev.mcqWrongIds);
              if (isCorrect) wrongSet.delete(qId);
              else wrongSet.add(qId);
              return {
                ...prev,
                mcqAnswers: { ...prev.mcqAnswers, [qId]: optIdx },
                mcqWrongIds: Array.from(wrongSet),
              };
            });
          }}
          onToggleBookmark={(qId) => {
            updateProgress(reviewSet.id, (prev) => {
              const exists = prev.mcqBookmarks.includes(qId);
              return {
                ...prev,
                mcqBookmarks: exists
                  ? prev.mcqBookmarks.filter((id) => id !== qId)
                  : [...prev.mcqBookmarks, qId],
              };
            });
          }}
          onImportFromTaskQuizzes={() => {
            if (importableTaskQuizzes.length === 0) return;
            updateContent(reviewSet.id, (prev) => ({
              ...prev,
              mcqs: [...prev.mcqs, ...importableTaskQuizzes],
            }));
            toast.success(
              `Đã gộp thêm ${importableTaskQuizzes.length} câu trắc nghiệm từ nhiệm vụ cùng môn`
            );
          }}
          onAddMcq={() => setEditorTarget({ kind: "mcq", initial: null })}
          onEditMcq={(q) => setEditorTarget({ kind: "mcq", initial: q })}
          onDeleteMcq={(id) => {
            if (!window.confirm("Xóa câu trắc nghiệm này?")) return;
            updateContent(reviewSet.id, (prev) => ({
              ...prev,
              mcqs: prev.mcqs.filter((m) => m.id !== id),
            }));
          }}
        />
      )}

      {activeTab === "essay" && (
        <ReviewEssayPanel
          reviewSet={reviewSet}
          onUpdateDraft={(essayId, draft) => {
            updateProgress(reviewSet.id, (prev) => ({
              ...prev,
              essayDrafts: { ...prev.essayDrafts, [essayId]: draft },
            }));
          }}
          onToggleRubricItem={(essayId, rubricId) => {
            updateProgress(reviewSet.id, (prev) => {
              const list = prev.essayCheckedRubric[essayId] || [];
              const next = list.includes(rubricId)
                ? list.filter((i) => i !== rubricId)
                : [...list, rubricId];
              return {
                ...prev,
                essayCheckedRubric: { ...prev.essayCheckedRubric, [essayId]: next },
              };
            });
          }}
          onSetMastery={(essayId, mastery) => {
            updateProgress(reviewSet.id, (prev) => ({
              ...prev,
              essayMastery: { ...prev.essayMastery, [essayId]: mastery },
            }));
          }}
          onAddEssay={() => setEditorTarget({ kind: "essay", initial: null })}
          onEditEssay={(e) => setEditorTarget({ kind: "essay", initial: e })}
          onDeleteEssay={(id) => {
            if (!window.confirm("Xóa đề tự luận này?")) return;
            updateContent(reviewSet.id, (prev) => ({
              ...prev,
              essays: prev.essays.filter((e) => e.id !== id),
            }));
          }}
        />
      )}

      {activeTab === "practice" && (
        <ReviewPracticePanel
          reviewSet={reviewSet}
          onSaveCaseAttempt={(scId, attempt) => {
            updateProgress(reviewSet.id, (prev) => ({
              ...prev,
              caseAttempts: { ...prev.caseAttempts, [scId]: attempt },
            }));
          }}
          onSaveQuantAttempt={(drillId, attempt) => {
            updateProgress(reviewSet.id, (prev) => ({
              ...prev,
              quantAttempts: { ...prev.quantAttempts, [drillId]: attempt },
            }));
          }}
          onAddQuantDrill={() => setEditorTarget({ kind: "quant", initial: null })}
        />
      )}

      {activeTab === "mock" && (
        <ReviewMockExamPanel
          reviewSet={reviewSet}
          onSaveMockResult={(result) => {
            updateProgress(reviewSet.id, (prev) => ({
              ...prev,
              mockHistory: [result, ...prev.mockHistory].slice(0, 30),
            }));
          }}
        />
      )}

      {/* Modal Cấu hình & Import JSON */}
      <ReviewSetModal
        open={configModalOpen}
        onOpenChange={setConfigModalOpen}
        subjects={subjects}
        existingSubjectIds={reviewSets.map((r) => r.subjectId)}
        editingSet={reviewSet}
        onCreate={createReviewSet}
        onUpdateConfig={async (id, nextConfig, importedContent) => {
          return await updateReviewSet(id, (prev) => ({
            ...prev,
            config: nextConfig,
            ...(importedContent ? { content: importedContent } : {}),
          }));
        }}
      />

      {/* Modal Thêm / Sửa lẻ Chương, TN, Tự luận, Bài tính */}
      <ReviewItemEditorModal
        target={editorTarget}
        onClose={() => setEditorTarget(null)}
        chapters={reviewSet.content.chapters}
        onSaveChapter={handleSaveChapter}
        onSaveMcq={handleSaveMcq}
        onSaveEssay={handleSaveEssay}
        onSaveQuant={handleSaveQuant}
      />
    </div>
  );
}
