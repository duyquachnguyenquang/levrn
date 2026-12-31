"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ReviewMatrix2D } from "./ReviewMatrix2D";
import {
  GENERIC_DECISION_FRAMEWORK,
  ReviewMockExamPaper,
  ReviewMockExamResult,
  SubjectReviewSet,
  resolveMatrixZone,
} from "@/lib/reviewTypes";
import {
  Check,
  Clock,
  Play,
  RotateCcw,
  Shuffle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ReviewMockExamPanelProps {
  reviewSet: SubjectReviewSet;
  onSaveMockResult: (result: ReviewMockExamResult) => void;
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function ReviewMockExamPanel({
  reviewSet,
  onSaveMockResult,
}: ReviewMockExamPanelProps) {
  const { content, config, progress } = reviewSet;
  const framework = config.decisionFramework || GENERIC_DECISION_FRAMEWORK;

  const [activePaper, setActivePaper] = useState<ReviewMockExamPaper | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(60 * 60);
  const [startedAtTs, setStartedAtTs] = useState<number>(0);
  const [submitted, setSubmitted] = useState(false);

  // Trạng thái làm bài trong phiên thi thử
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [essayDrafts, setEssayDrafts] = useState<Record<string, string>>({});
  const [essayRubricTicks, setEssayRubricTicks] = useState<Record<string, string[]>>({});
  const [caseAnswers, setCaseAnswers] = useState<
    Record<string, { y: number; x: number; decisionId: string | null; actions: string[] }>
  >({});
  const [quantInputs, setQuantInputs] = useState<Record<string, string>>({});
  const [quantDecision, setQuantDecision] = useState<number | null>(null);

  useEffect(() => {
    if (!activePaper || submitted) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [activePaper, submitted]);

  const startPaper = (paper: ReviewMockExamPaper) => {
    setActivePaper(paper);
    setSecondsLeft(paper.durationMinutes * 60);
    setStartedAtTs(Date.now());
    setSubmitted(false);
    setMcqAnswers({});
    setEssayDrafts({});
    setEssayRubricTicks({});
    setCaseAnswers({});
    setQuantInputs({});
    setQuantDecision(null);
  };

  // Sinh đề thi thử ngẫu nhiên từ kho câu hỏi của môn (hữu ích cho mọi môn mới!)
  const startGeneratedPaper = () => {
    const shuffledMcqs = [...content.mcqs].sort(() => Math.random() - 0.5).slice(0, 12);
    const shuffledEssays = [...content.essays].sort(() => Math.random() - 0.5).slice(0, 3);
    const pickedCase =
      content.cases.length > 0
        ? content.cases[Math.floor(Math.random() * content.cases.length)]
        : undefined;
    const pickedQuant =
      content.quantDrills.length > 0
        ? content.quantDrills[Math.floor(Math.random() * content.quantDrills.length)]
        : undefined;

    if (shuffledMcqs.length === 0 && shuffledEssays.length === 0 && !pickedCase && !pickedQuant) {
      toast.error("Kho câu hỏi đang trống, hãy thêm dữ liệu trước khi thi thử.");
      return;
    }

    startPaper({
      id: `mock-gen-${Date.now().toString(36)}`,
      code: "ĐỀ · TỰ ĐỘNG",
      title: `Đề thi thử ngẫu nhiên — [${reviewSet.subjectCode}] ${reviewSet.subjectName}`,
      durationMinutes: 60,
      focusSummary: `${shuffledMcqs.length} TN · ${shuffledEssays.length} TL${
        pickedCase ? " · 1 Case" : ""
      }${pickedQuant ? " · 1 Bài tính" : ""}`,
      mcqIds: shuffledMcqs.map((q) => q.id),
      essayIds: shuffledEssays.map((e) => e.id),
      caseId: pickedCase?.id,
      quantDrillId: pickedQuant?.id,
    });
  };

  const paperMcqs = useMemo(
    () =>
      activePaper
        ? activePaper.mcqIds
            .map((id) => content.mcqs.find((q) => q.id === id))
            .filter((q): q is NonNullable<typeof q> => Boolean(q))
        : [],
    [activePaper, content.mcqs]
  );

  const paperEssays = useMemo(
    () =>
      activePaper
        ? activePaper.essayIds
            .map((id) => content.essays.find((e) => e.id === id))
            .filter((e): e is NonNullable<typeof e> => Boolean(e))
        : [],
    [activePaper, content.essays]
  );

  const paperCase = useMemo(
    () => (activePaper?.caseId ? content.cases.find((c) => c.id === activePaper.caseId) : undefined),
    [activePaper, content.cases]
  );

  const paperQuant = useMemo(
    () =>
      activePaper?.quantDrillId
        ? content.quantDrills.find((q) => q.id === activePaper.quantDrillId)
        : undefined,
    [activePaper, content.quantDrills]
  );

  // Tính điểm quy đổi chuẩn theo tỷ trọng config.weights (chuẩn hóa thang 10)
  const scores = useMemo(() => {
    const wMcq = paperMcqs.length > 0 ? config.weights.mcq || 30 : 0;
    const wEssay = paperEssays.length > 0 ? config.weights.essay || 30 : 0;
    const wPractice = paperCase || paperQuant ? config.weights.practice || 40 : 0;
    const wTotal = Math.max(1, wMcq + wEssay + wPractice);

    const maxMcq = (wMcq / wTotal) * 10;
    const maxEssay = (wEssay / wTotal) * 10;
    const maxPractice = (wPractice / wTotal) * 10;

    // 1. Điểm TN
    const mcqCorrect = paperMcqs.filter((q) => mcqAnswers[q.id] === q.correctIndex).length;
    const mcqScore = paperMcqs.length > 0 ? (mcqCorrect / paperMcqs.length) * maxMcq : 0;

    // 2. Điểm TL (tự chấm theo Rubric)
    const totalEssayPts = paperEssays.reduce((acc, e) => acc + e.totalPoints, 0);
    const earnedEssayPts = paperEssays.reduce((acc, e) => {
      const ticked = essayRubricTicks[e.id] || [];
      return (
        acc +
        e.rubric.reduce((s, r) => (ticked.includes(r.id) ? s + r.points : s), 0)
      );
    }, 0);
    const essayScore = totalEssayPts > 0 ? (earnedEssayPts / totalEssayPts) * maxEssay : 0;

    // 3. Điểm Thực hành (Case + Quant)
    let practiceRatioSum = 0;
    let practiceParts = 0;

    if (paperCase) {
      let caseEarn = 0;
      paperCase.scenarios.forEach((sc) => {
        const ans = caseAnswers[sc.id];
        if (!ans) return;
        let scParts = 0;
        let scEarn = 0;
        if (framework.matrix?.enabled && sc.expectedY && sc.expectedX) {
          scParts += 1;
          const zone = resolveMatrixZone(framework, ans.y * ans.x);
          if (zone?.id === sc.expectedZoneId) scEarn += 1;
        }
        if (sc.primaryDecisionId) {
          scParts += 1;
          if (ans.decisionId === sc.primaryDecisionId) scEarn += 1;
          else if (
            sc.acceptableSecondaryDecisionId &&
            ans.decisionId === sc.acceptableSecondaryDecisionId
          ) {
            scEarn += 0.75;
          }
        }
        if (sc.actionOptions.length > 0) {
          scParts += 1;
          const correctIds = sc.actionOptions.filter((a) => a.isCorrect).map((a) => a.id);
          const good = ans.actions.filter((id) => correctIds.includes(id)).length;
          const bad = ans.actions.filter((id) => !correctIds.includes(id)).length;
          scEarn += Math.max(0, Math.min(1, (good - bad * 0.5) / Math.max(1, correctIds.length)));
        }
        caseEarn += scParts > 0 ? scEarn / scParts : 0;
      });
      const weightCase = paperQuant ? 0.75 : 1;
      practiceRatioSum += (caseEarn / Math.max(1, paperCase.scenarios.length)) * weightCase;
      practiceParts += weightCase;
    }

    if (paperQuant) {
      const totalQSteps = paperQuant.steps.length + (paperQuant.decision ? 1 : 0);
      let qEarn = 0;
      paperQuant.steps.forEach((st) => {
        const raw = quantInputs[st.id]?.trim().replace(/\s+/g, "").replace(/,/g, ".");
        const num = raw ? Number(raw) : NaN;
        if (Number.isFinite(num) && Math.abs(num - st.expected) <= st.tolerance) {
          qEarn += 1;
        }
      });
      if (paperQuant.decision && quantDecision === paperQuant.decision.correctIndex) {
        qEarn += 1;
      }
      const weightQuant = paperCase ? 0.25 : 1;
      practiceRatioSum += (qEarn / Math.max(1, totalQSteps)) * weightQuant;
      practiceParts += weightQuant;
    }

    const practiceScore =
      practiceParts > 0 ? (practiceRatioSum / practiceParts) * maxPractice : 0;

    return {
      maxMcq,
      maxEssay,
      maxPractice,
      mcqCorrect,
      mcqScore,
      essayScore,
      practiceScore,
      totalScore: mcqScore + essayScore + practiceScore,
    };
  }, [
    paperMcqs,
    paperEssays,
    paperCase,
    paperQuant,
    config.weights,
    mcqAnswers,
    essayRubricTicks,
    caseAnswers,
    quantInputs,
    quantDecision,
    framework,
  ]);

  const handleSaveCurrentScore = () => {
    if (!activePaper) return;
    const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtTs) / 1000));
    onSaveMockResult({
      id: `mres-${Date.now().toString(36)}`,
      paperId: activePaper.id,
      paperTitle: activePaper.title,
      completedAt: new Date().toISOString(),
      mcqScore: Number(scores.mcqScore.toFixed(2)),
      essayScore: Number(scores.essayScore.toFixed(2)),
      practiceScore: Number(scores.practiceScore.toFixed(2)),
      totalScore: Number(scores.totalScore.toFixed(2)),
      durationSeconds,
    });
    toast.success(`Đã lưu kết quả thi thử: ${scores.totalScore.toFixed(2)}/10`);
  };

  const formatClock = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  // Màn hình chọn đề thi thử
  if (!activePaper) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {content.mockExams.map((paper) => (
            <div
              key={paper.id}
              className="p-4 rounded-lg border border-border/80 bg-card flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-xs bg-[#7D39EB] text-white font-mono text-xs font-semibold">
                    {paper.code}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-muted-foreground inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {paper.durationMinutes} phút
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-foreground leading-snug">
                  {paper.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {paper.focusSummary}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => startPaper(paper)}
                className="w-full h-9 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer gap-1.5"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Bắt đầu làm đề</span>
              </Button>
            </div>
          ))}

          {/* Thẻ tự sinh đề ngẫu nhiên từ ngân hàng câu hỏi */}
          <div className="p-4 rounded-lg border border-dashed border-border/80 bg-card/60 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <span className="px-2 py-0.5 rounded-xs bg-muted border border-border/70 font-mono text-xs font-semibold text-muted-foreground">
                TỰ SINH ĐỀ
              </span>
              <h3 className="text-sm font-semibold text-foreground">
                Trộn đề ngẫu nhiên từ kho câu hỏi hiện có
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Rút ngẫu nhiên tối đa 12 TN · 3 Tự luận · 1 Case · 1 Bài tính theo đúng tỷ trọng{" "}
                {config.weights.mcq}/{config.weights.essay}/{config.weights.practice}.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={startGeneratedPaper}
              className="w-full h-9 rounded-md text-xs font-medium cursor-pointer gap-1.5"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Tạo & làm đề ngẫu nhiên</span>
            </Button>
          </div>
        </div>

        {/* Lịch sử điểm */}
        {progress.mockHistory.length > 0 && (
          <div className="rounded-lg border border-border/80 bg-card overflow-hidden">
            <div className="px-4 py-2.5 border-b border-border/60 text-xs font-medium text-muted-foreground bg-muted/25">
              Lịch sử điểm thi thử ({progress.mockHistory.length})
            </div>
            <div className="divide-y divide-border/50">
              {progress.mockHistory.map((h) => (
                <div
                  key={h.id}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-medium text-foreground">{h.paperTitle}</div>
                    <div className="text-[11px] font-mono text-muted-foreground">
                      {new Date(h.completedAt).toLocaleString("vi-VN")} ·{" "}
                      {Math.floor(h.durationSeconds / 60)}p {h.durationSeconds % 60}s
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-xs bg-[#C6FF33] text-[#7D39EB] font-mono font-semibold tabular-nums">
                    {h.totalScore.toFixed(2)} / 10
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Giao diện làm bài thi thử đang diễn ra
  return (
    <div className="space-y-4">
      {/* Thanh ghim đồng hồ & Nộp bài */}
      <div className="sticky top-0 z-20 p-3 rounded-lg border border-border/80 bg-card/95 backdrop-blur flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="px-2 py-0.5 rounded-xs bg-[#7D39EB] text-white font-mono text-xs font-semibold shrink-0">
            {activePaper.code}
          </span>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted font-mono tabular-nums text-xs font-semibold text-foreground shrink-0">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{formatClock(secondsLeft)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {submitted ? (
            <>
              <span className="px-2.5 py-1 rounded-md bg-[#C6FF33] text-[#7D39EB] font-mono tabular-nums text-xs font-semibold">
                Tổng: {scores.totalScore.toFixed(2)} / 10
              </span>
              <Button
                type="button"
                size="sm"
                onClick={handleSaveCurrentScore}
                className="h-8 px-3 rounded-md bg-[#7D39EB] hover:bg-[#6a2fd1] text-white text-xs font-medium cursor-pointer"
              >
                Lưu điểm vào lịch sử
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActivePaper(null)}
                className="h-8 px-3 rounded-md text-xs font-medium cursor-pointer gap-1"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Chọn đề khác</span>
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActivePaper(null)}
                className="h-8 px-3 rounded-md text-xs font-medium cursor-pointer"
              >
                Thoát đề
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setSubmitted(true)}
                className="h-8 px-3.5 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
              >
                Nộp bài & Chấm điểm
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tổng kết điểm chi tiết sau khi nộp */}
      {submitted && (
        <div className="p-4 rounded-lg border border-border/80 bg-card grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
          <div>
            <div className="text-muted-foreground">Trắc nghiệm</div>
            <div className="text-base font-semibold text-foreground mt-0.5">
              {scores.mcqScore.toFixed(2)} / {scores.maxMcq.toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Tự luận (tích Rubric bên dưới)</div>
            <div className="text-base font-semibold text-foreground mt-0.5">
              {scores.essayScore.toFixed(2)} / {scores.maxEssay.toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Thực hành</div>
            <div className="text-base font-semibold text-foreground mt-0.5">
              {scores.practiceScore.toFixed(2)} / {scores.maxPractice.toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Tổng điểm</div>
            <div className="text-base font-semibold text-[#7D39EB] dark:text-[#C6FF33] mt-0.5">
              {scores.totalScore.toFixed(2)} / 10.0
            </div>
          </div>
        </div>
      )}

      {/* PHẦN I: TRẮC NGHIỆM */}
      {paperMcqs.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">
            Phần I · Trắc nghiệm ({paperMcqs.length} câu — {scores.maxMcq.toFixed(1)} điểm)
          </h3>
          {paperMcqs.map((q, idx) => {
            const chosen = mcqAnswers[q.id];
            return (
              <div
                key={q.id}
                className="p-4 rounded-lg border border-border/80 bg-card space-y-2.5"
              >
                <div className="text-xs sm:text-sm font-medium text-foreground">
                  <span className="font-mono text-muted-foreground mr-2">Câu {idx + 1}.</span>
                  {q.question}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => {
                    const isChosen = chosen === oIdx;
                    const isCorrect = oIdx === q.correctIndex;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={submitted}
                        onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                        className={cn(
                          "min-h-[40px] px-3 py-2 rounded-md border text-left text-xs transition-colors cursor-pointer flex items-start gap-2",
                          !submitted && isChosen
                            ? "border-[#7D39EB] bg-[#7D39EB]/10 font-medium"
                            : submitted && isCorrect
                            ? "border-emerald-500/60 bg-emerald-500/10 font-medium"
                            : submitted && isChosen
                            ? "border-rose-500/60 bg-rose-500/10"
                            : "border-border/80 bg-background hover:bg-muted/40"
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
                {submitted && q.explanation && (
                  <p className="text-xs text-muted-foreground bg-muted/25 p-2.5 rounded-md">
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* PHẦN II: TỰ LUẬN */}
      {paperEssays.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">
            Phần II · Tự luận ({paperEssays.length} câu — {scores.maxEssay.toFixed(1)} điểm)
          </h3>
          {paperEssays.map((essay, idx) => {
            const ticked = essayRubricTicks[essay.id] || [];
            return (
              <div
                key={essay.id}
                className="p-4 rounded-lg border border-border/80 bg-card space-y-3"
              >
                <div className="text-xs sm:text-sm font-medium text-foreground leading-relaxed">
                  <span className="font-mono text-muted-foreground mr-2">Câu {idx + 1}.</span>
                  {essay.prompt}
                </div>
                <Textarea
                  value={essayDrafts[essay.id] || ""}
                  onChange={(e) =>
                    setEssayDrafts((prev) => ({ ...prev, [essay.id]: e.target.value }))
                  }
                  placeholder="Viết bài trả lời tự luận..."
                  rows={4}
                  className="text-xs sm:text-sm rounded-md bg-background border-border/80"
                />
                {submitted && (
                  <div className="space-y-1.5 pt-2 border-t border-border/60">
                    <div className="text-xs font-medium text-muted-foreground">
                      Tích Rubric tự chấm cho câu này:
                    </div>
                    {essay.rubric.map((r) => {
                      const isTicked = ticked.includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            const next = isTicked
                              ? ticked.filter((id) => id !== r.id)
                              : [...ticked, r.id];
                            setEssayRubricTicks((prev) => ({ ...prev, [essay.id]: next }));
                          }}
                          className="w-full p-2.5 rounded-md border border-border/70 bg-background text-left text-xs flex items-start gap-2.5 cursor-pointer hover:bg-muted/30"
                        >
                          <span
                            className={cn(
                              "h-4 w-4 rounded-xs border flex items-center justify-center shrink-0 mt-0.5",
                              isTicked
                                ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB]"
                                : "border-border bg-card"
                            )}
                          >
                            {isTicked && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <div className="space-y-0.5">
                            <div className="font-medium text-foreground">
                              {r.partLabel} ({r.points}đ): {r.questionSubpart}
                            </div>
                            <div className="text-muted-foreground">{r.keyBullets.join(" · ")}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* PHẦN III: THỰC HÀNH (CASE & ĐỊNH LƯỢNG) */}
      {(paperCase || paperQuant) && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">
            Phần III · Thực hành phân tích & Tính toán ({scores.maxPractice.toFixed(1)} điểm)
          </h3>

          {paperCase && (
            <div className="p-4 rounded-lg border border-border/80 bg-card space-y-4">
              <div>
                <div className="text-sm font-semibold text-foreground">{paperCase.title}</div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  {paperCase.context}
                </p>
              </div>
              {paperCase.scenarios.map((sc) => {
                const ans = caseAnswers[sc.id] || {
                  y: 0,
                  x: 0,
                  decisionId: null,
                  actions: [],
                };
                return (
                  <div
                    key={sc.id}
                    className="p-3.5 rounded-md border border-border/70 bg-background/60 space-y-3"
                  >
                    <div className="text-xs font-semibold text-foreground">
                      {sc.code} · {sc.title}
                    </div>
                    <p className="text-xs text-muted-foreground">{sc.description}</p>
                    {framework.matrix?.enabled && sc.expectedY && sc.expectedX && (
                      <ReviewMatrix2D
                        framework={framework}
                        selectedY={ans.y}
                        selectedX={ans.x}
                        expectedY={sc.expectedY}
                        expectedX={sc.expectedX}
                        showExpected={submitted}
                        disabled={submitted}
                        onSelect={(y, x) =>
                          setCaseAnswers((prev) => ({
                            ...prev,
                            [sc.id]: { ...ans, y, x },
                          }))
                        }
                      />
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {framework.decisions.map((dec) => (
                        <button
                          key={dec.id}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setCaseAnswers((prev) => ({
                              ...prev,
                              [sc.id]: { ...ans, decisionId: dec.id },
                            }))
                          }
                          className={cn(
                            "h-9 px-2.5 rounded-md border text-xs font-medium cursor-pointer truncate",
                            submitted && dec.id === sc.primaryDecisionId
                              ? "border-emerald-500/60 bg-emerald-500/10 font-semibold"
                              : ans.decisionId === dec.id
                              ? "border-[#7D39EB] bg-[#7D39EB]/10 font-semibold"
                              : "border-border/80 bg-card"
                          )}
                        >
                          {dec.shortLabel || dec.label}
                        </button>
                      ))}
                    </div>
                    {submitted && (
                      <p className="text-xs text-muted-foreground bg-muted/25 p-2.5 rounded-md">
                        {sc.decisionExplanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {paperQuant && (
            <div className="p-4 rounded-lg border border-border/80 bg-card space-y-3">
              <div className="text-sm font-semibold text-foreground">{paperQuant.title}</div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {paperQuant.scenario}
              </p>
              <div className="space-y-2">
                {paperQuant.steps.map((st) => {
                  const val = quantInputs[st.id] || "";
                  const num = Number(val.trim().replace(/\s+/g, "").replace(/,/g, "."));
                  const ok = Number.isFinite(num) && Math.abs(num - st.expected) <= st.tolerance;
                  return (
                    <div
                      key={st.id}
                      className="flex flex-wrap items-center gap-2 text-xs"
                    >
                      <span className="min-w-[180px] text-foreground">{st.label}:</span>
                      <Input
                        disabled={submitted}
                        value={val}
                        onChange={(e) =>
                          setQuantInputs((prev) => ({ ...prev, [st.id]: e.target.value }))
                        }
                        placeholder="Nhập số..."
                        className="h-8 w-36 font-mono tabular-nums text-xs rounded-md bg-background"
                      />
                      <span className="font-mono text-muted-foreground">{st.unit}</span>
                      {submitted &&
                        (ok ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-500 font-mono">
                            <XCircle className="h-4 w-4" />
                            <span>Đáp số: {st.expected}</span>
                          </span>
                        ))}
                    </div>
                  );
                })}
              </div>
              {paperQuant.decision && (
                <div className="space-y-1.5 pt-2 border-t border-border/60">
                  <div className="text-xs font-medium text-foreground">
                    {paperQuant.decision.prompt}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {paperQuant.decision.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={submitted}
                        onClick={() => setQuantDecision(idx)}
                        className={cn(
                          "min-h-[38px] px-3 py-1.5 rounded-md border text-left text-xs cursor-pointer",
                          submitted && idx === paperQuant.decision!.correctIndex
                            ? "border-emerald-500/60 bg-emerald-500/10 font-semibold"
                            : quantDecision === idx
                            ? "border-[#7D39EB] bg-[#7D39EB]/10 font-semibold"
                            : "border-border/80 bg-background"
                        )}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
