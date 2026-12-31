"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ReviewMatrix2D } from "./ReviewMatrix2D";
import {
  GENERIC_DECISION_FRAMEWORK,
  ReviewCaseAttempt,
  ReviewQuantAttempt,
  SubjectReviewSet,
  resolveMatrixZone,
} from "@/lib/reviewTypes";
import {
  Calculator,
  Check,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Plus,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ReviewPracticePanelProps {
  reviewSet: SubjectReviewSet;
  onSaveCaseAttempt: (scenarioId: string, attempt: ReviewCaseAttempt) => void;
  onSaveQuantAttempt: (drillId: string, attempt: ReviewQuantAttempt) => void;
  onAddQuantDrill: () => void;
}

export function ReviewPracticePanel({
  reviewSet,
  onSaveCaseAttempt,
  onSaveQuantAttempt,
  onAddQuantDrill,
}: ReviewPracticePanelProps) {
  const { content, progress, config } = reviewSet;
  const framework = config.decisionFramework || GENERIC_DECISION_FRAMEWORK;
  const [subTab, setSubTab] = useState<"cases" | "quant">(
    content.cases.length > 0 ? "cases" : "quant"
  );
  const [selectedCaseId, setSelectedCaseId] = useState<string>(content.cases[0]?.id || "");
  const [selectedQuantId, setSelectedQuantId] = useState<string>(
    content.quantDrills[0]?.id || ""
  );
  const [showFormulaHints, setShowFormulaHints] = useState<Record<string, boolean>>({});

  const activeCase =
    content.cases.find((c) => c.id === selectedCaseId) || content.cases[0] || null;
  const activeQuant =
    content.quantDrills.find((q) => q.id === selectedQuantId) ||
    content.quantDrills[0] ||
    null;

  const getCaseAttempt = (scenarioId: string): ReviewCaseAttempt => {
    return (
      progress.caseAttempts[scenarioId] || {
        y: 0,
        x: 0,
        decisionId: null,
        selectedActions: [],
        checked: false,
        score: 0,
      }
    );
  };

  const getQuantAttempt = (drillId: string, totalSteps: number): ReviewQuantAttempt => {
    return (
      progress.quantAttempts[drillId] || {
        inputs: {},
        decisionIndex: null,
        checked: false,
        correctSteps: 0,
        totalSteps,
      }
    );
  };

  const parseNum = (raw?: string): number | null => {
    if (!raw || !raw.trim()) return null;
    const normalized = raw.trim().replace(/\s+/g, "").replace(/,/g, ".");
    const n = Number(normalized);
    return Number.isFinite(n) ? n : null;
  };

  return (
    <div className="space-y-4">
      {/* Thanh chuyển Case-study vs Định lượng */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center p-0.5 rounded-md bg-muted/60 border border-border/70">
          <button
            type="button"
            onClick={() => setSubTab("cases")}
            className={cn(
              "px-3 h-8 rounded-sm text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer",
              subTab === "cases"
                ? "bg-card text-foreground font-semibold border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span>Case-study ({content.cases.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("quant")}
            className={cn(
              "px-3 h-8 rounded-sm text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer",
              subTab === "quant"
                ? "bg-card text-foreground font-semibold border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>Bài tập Định lượng ({content.quantDrills.length})</span>
          </button>
        </div>

        {subTab === "quant" && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onAddQuantDrill}
            className="h-8 w-8 rounded-md border-border/80 bg-card hover:bg-muted cursor-pointer"
            title="Thêm bài tập định lượng"
            aria-label="Thêm bài tập định lượng"
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* TAB 1: CASE-STUDY GẮN KHUNG QUYẾT ĐỊNH */}
      {subTab === "cases" && (
        <div className="space-y-4">
          {content.cases.length > 0 && activeCase ? (
            <>
              {/* Bộ chọn Case */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {content.cases.map((cs) => (
                  <button
                    key={cs.id}
                    type="button"
                    onClick={() => setSelectedCaseId(cs.id)}
                    className={cn(
                      "h-8 px-3 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5",
                      cs.id === activeCase.id
                        ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB] font-semibold"
                        : "bg-card border-border/70 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span className="font-mono text-[11px]">{cs.code}</span>
                    <span className="max-w-[180px] truncate">{cs.title}</span>
                  </button>
                ))}
              </div>

              {/* Bối cảnh Case */}
              <div className="p-4 rounded-lg border border-border/80 bg-card space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-xs bg-[#7D39EB] text-white font-mono text-xs font-semibold">
                      {activeCase.code}
                    </span>
                    <h3 className="text-sm sm:text-base font-semibold text-foreground">
                      {activeCase.title}
                    </h3>
                  </div>
                  {activeCase.sourceRef && (
                    <span className="text-[11px] font-mono text-muted-foreground">
                      {activeCase.sourceRef}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {activeCase.context}
                </p>
              </div>

              {/* Từng tình huống trong Case */}
              <div className="space-y-4">
                {activeCase.scenarios.map((sc) => {
                  const att = getCaseAttempt(sc.id);
                  const hasMatrix = Boolean(
                    framework.matrix?.enabled && sc.expectedY && sc.expectedX
                  );

                  const handleCheck = () => {
                    let parts = 0;
                    let earned = 0;

                    if (hasMatrix) {
                      parts += 1;
                      const zone = resolveMatrixZone(framework, att.y * att.x);
                      if (zone?.id === sc.expectedZoneId) earned += 1;
                      else if (
                        Math.abs(att.y - (sc.expectedY || 0)) <= 1 &&
                        Math.abs(att.x - (sc.expectedX || 0)) <= 1
                      ) {
                        earned += 0.5;
                      }
                    }

                    if (sc.primaryDecisionId && framework.decisions.length > 0) {
                      parts += 1;
                      if (att.decisionId === sc.primaryDecisionId) earned += 1;
                      else if (
                        sc.acceptableSecondaryDecisionId &&
                        att.decisionId === sc.acceptableSecondaryDecisionId
                      ) {
                        earned += 0.75;
                      }
                    }

                    if (sc.actionOptions.length > 0) {
                      parts += 1;
                      const correctIds = sc.actionOptions
                        .filter((a) => a.isCorrect)
                        .map((a) => a.id);
                      const pickedCorrect = att.selectedActions.filter((id) =>
                        correctIds.includes(id)
                      ).length;
                      const pickedWrong = att.selectedActions.filter(
                        (id) => !correctIds.includes(id)
                      ).length;
                      const rawRatio =
                        (pickedCorrect - pickedWrong * 0.5) / Math.max(1, correctIds.length);
                      earned += Math.max(0, Math.min(1, rawRatio));
                    }

                    const score = parts > 0 ? Math.round((earned / parts) * 100) : 100;
                    onSaveCaseAttempt(sc.id, { ...att, checked: true, score });
                  };

                  return (
                    <div
                      key={sc.id}
                      className="rounded-lg border border-border/80 bg-card overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 rounded-xs bg-muted border border-border/70 font-mono text-[11px] font-semibold text-muted-foreground shrink-0">
                            {sc.code}
                          </span>
                          <h4 className="text-sm font-semibold text-foreground truncate">
                            {sc.title}
                          </h4>
                        </div>
                        {att.checked && (
                          <span className="px-2 py-0.5 rounded-xs bg-[#C6FF33] text-[#7D39EB] font-mono tabular-nums text-xs font-semibold shrink-0">
                            {att.score}%
                          </span>
                        )}
                      </div>

                      <div className="p-4 space-y-4">
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          {sc.description}
                        </p>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                          {/* Bước 1: Ma trận chấm điểm (nếu môn có bật) */}
                          {hasMatrix && (
                            <div className="lg:col-span-5 p-3.5 rounded-md border border-border/70 bg-background/60">
                              <ReviewMatrix2D
                                framework={framework}
                                selectedY={att.y}
                                selectedX={att.x}
                                expectedY={sc.expectedY}
                                expectedX={sc.expectedX}
                                showExpected={att.checked}
                                onSelect={(y, x) =>
                                  onSaveCaseAttempt(sc.id, { ...att, y, x, checked: false })
                                }
                              />
                            </div>
                          )}

                          {/* Bước 2 & 3: Chọn quyết định & Gói hành động */}
                          <div
                            className={cn(
                              "space-y-4",
                              hasMatrix ? "lg:col-span-7" : "lg:col-span-12"
                            )}
                          >
                            {framework.decisions.length > 0 && (
                              <div className="space-y-2">
                                <div className="text-xs font-medium text-muted-foreground">
                                  {framework.decisionStepLabel || "Chọn hướng quyết định"}
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  {framework.decisions.map((dec) => {
                                    const isPicked = att.decisionId === dec.id;
                                    const isPrimary = dec.id === sc.primaryDecisionId;
                                    return (
                                      <button
                                        key={dec.id}
                                        type="button"
                                        onClick={() =>
                                          onSaveCaseAttempt(sc.id, {
                                            ...att,
                                            decisionId: dec.id,
                                            checked: false,
                                          })
                                        }
                                        className={cn(
                                          "min-h-[40px] px-3 py-2 rounded-md border text-left text-xs font-medium transition-colors cursor-pointer flex items-center justify-between gap-2",
                                          att.checked && isPrimary
                                            ? "border-emerald-500/60 bg-emerald-500/10 text-foreground font-semibold"
                                            : isPicked
                                            ? "border-[#7D39EB] bg-[#7D39EB]/10 text-foreground font-semibold"
                                            : "border-border/80 bg-background hover:bg-muted/40 text-foreground"
                                        )}
                                      >
                                        <span className="truncate">
                                          {dec.shortLabel || dec.label}
                                        </span>
                                        {att.checked && isPrimary && (
                                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {sc.actionOptions.length > 0 && (
                              <div className="space-y-2">
                                <div className="text-xs font-medium text-muted-foreground">
                                  {framework.actionStepLabel || "Chọn gói hành động phù hợp"}
                                </div>
                                <div className="space-y-1.5">
                                  {sc.actionOptions.map((opt) => {
                                    const picked = att.selectedActions.includes(opt.id);
                                    return (
                                      <div
                                        key={opt.id}
                                        className={cn(
                                          "rounded-md border px-3 py-2 text-xs transition-colors",
                                          att.checked
                                            ? opt.isCorrect
                                              ? "border-emerald-500/50 bg-emerald-500/10"
                                              : picked
                                              ? "border-rose-500/50 bg-rose-500/10"
                                              : "border-border/60 bg-background/50"
                                            : picked
                                            ? "border-[#7D39EB] bg-[#7D39EB]/10"
                                            : "border-border/80 bg-background hover:bg-muted/40"
                                        )}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const nextActions = picked
                                              ? att.selectedActions.filter((i) => i !== opt.id)
                                              : [...att.selectedActions, opt.id];
                                            onSaveCaseAttempt(sc.id, {
                                              ...att,
                                              selectedActions: nextActions,
                                              checked: false,
                                            });
                                          }}
                                          className="w-full text-left flex items-start gap-2.5 cursor-pointer"
                                        >
                                          <span
                                            className={cn(
                                              "h-4 w-4 rounded-xs border flex items-center justify-center shrink-0 mt-0.5",
                                              picked
                                                ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB]"
                                                : "border-border bg-card"
                                            )}
                                          >
                                            {picked && <Check className="h-3 w-3 stroke-[3]" />}
                                          </span>
                                          <span className="text-foreground leading-relaxed">
                                            {opt.label}
                                          </span>
                                        </button>
                                        {att.checked && (
                                          <p className="text-[11px] text-muted-foreground mt-1.5 pl-6">
                                            {opt.feedback}
                                          </p>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Nút Chấm & Đáp án giải thích */}
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                          {att.checked && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                onSaveCaseAttempt(sc.id, {
                                  y: 0,
                                  x: 0,
                                  decisionId: null,
                                  selectedActions: [],
                                  checked: false,
                                  score: 0,
                                })
                              }
                              className="h-8 px-3 rounded-md text-xs font-medium cursor-pointer gap-1"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Làm lại</span>
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleCheck}
                            className="h-8 px-3.5 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
                          >
                            Kiểm tra & Chấm điểm
                          </Button>
                        </div>

                        {att.checked && (
                          <div className="p-3.5 rounded-md border border-border/80 bg-muted/25 space-y-2 text-xs leading-relaxed">
                            <p className="text-foreground">
                              <strong>Lập luận chuẩn: </strong>
                              {sc.decisionExplanation}
                            </p>
                            {sc.extraField1 && (
                              <p className="text-muted-foreground">
                                <strong className="text-foreground">
                                  {framework.extraField1Label || "Kích hoạt"}:{" "}
                                </strong>
                                {sc.extraField1}
                              </p>
                            )}
                            {sc.extraField2 && (
                              <p className="text-muted-foreground">
                                <strong className="text-foreground">
                                  {framework.extraField2Label || "Dự phòng"}:{" "}
                                </strong>
                                {sc.extraField2}
                              </p>
                            )}
                            {sc.extraField3 && (
                              <p className="text-muted-foreground">
                                <strong className="text-foreground">
                                  {framework.extraField3Label || "Mục tiêu"}:{" "}
                                </strong>
                                {sc.extraField3}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeCase.overallTakeaway && (
                <div className="p-3.5 rounded-lg border border-border/80 bg-muted/20 text-xs text-muted-foreground">
                  <strong className="text-foreground">Tổng kết tình huống: </strong>
                  {activeCase.overallTakeaway}
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-xs text-muted-foreground rounded-lg border border-border/80 bg-card">
              Môn này chưa có Case-study. Bạn có thể nạp qua Import JSON chuẩn.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BÀI TẬP ĐỊNH LƯỢNG TỪNG BƯỚC */}
      {subTab === "quant" && (
        <div className="space-y-4">
          {content.quantDrills.length > 0 && activeQuant ? (
            <>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {content.quantDrills.map((qd) => (
                  <button
                    key={qd.id}
                    type="button"
                    onClick={() => setSelectedQuantId(qd.id)}
                    className={cn(
                      "h-8 px-3 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5",
                      qd.id === activeQuant.id
                        ? "bg-[#C6FF33] border-[#C6FF33] text-[#7D39EB] font-semibold"
                        : "bg-card border-border/70 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span className="font-mono text-[11px]">{qd.code}</span>
                    <span className="max-w-[180px] truncate">{qd.title}</span>
                  </button>
                ))}
              </div>

              {(() => {
                const totalSteps =
                  activeQuant.steps.length + (activeQuant.decision ? 1 : 0);
                const att = getQuantAttempt(activeQuant.id, totalSteps);

                const handleCheckQuant = () => {
                  let correct = 0;
                  activeQuant.steps.forEach((st) => {
                    const num = parseNum(att.inputs[st.id]);
                    if (num !== null && Math.abs(num - st.expected) <= st.tolerance) {
                      correct += 1;
                    }
                  });
                  if (
                    activeQuant.decision &&
                    att.decisionIndex === activeQuant.decision.correctIndex
                  ) {
                    correct += 1;
                  }
                  onSaveQuantAttempt(activeQuant.id, {
                    ...att,
                    checked: true,
                    correctSteps: correct,
                    totalSteps,
                  });
                };

                return (
                  <div className="rounded-lg border border-border/80 bg-card overflow-hidden">
                    <div className="px-4 py-3 border-b border-border/60 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded-xs bg-[#7D39EB] text-white font-mono text-xs font-semibold shrink-0">
                          {activeQuant.code}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-xs bg-muted border border-border/70 font-mono text-[10px] text-muted-foreground shrink-0">
                          {activeQuant.kindLabel}
                        </span>
                        <h3 className="text-sm font-semibold text-foreground truncate">
                          {activeQuant.title}
                        </h3>
                      </div>
                      {att.checked && (
                        <span className="px-2 py-0.5 rounded-xs bg-[#C6FF33] text-[#7D39EB] font-mono tabular-nums text-xs font-semibold">
                          Đúng {att.correctSteps}/{att.totalSteps} bước
                        </span>
                      )}
                    </div>

                    <div className="p-4 sm:p-5 space-y-4">
                      <p className="text-xs sm:text-sm text-foreground leading-relaxed">
                        {activeQuant.scenario}
                      </p>

                      {activeQuant.given.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {activeQuant.given.map((g, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-md border border-border/70 bg-muted/20"
                            >
                              <div className="text-[11px] text-muted-foreground">{g.label}</div>
                              <div className="text-xs font-mono font-semibold tabular-nums text-foreground mt-0.5">
                                {g.value}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Các bước nhập kết quả */}
                      <div className="space-y-3">
                        {activeQuant.steps.map((st) => {
                          const val = att.inputs[st.id] || "";
                          const num = parseNum(val);
                          const isCorrect =
                            num !== null && Math.abs(num - st.expected) <= st.tolerance;
                          const hintOpen = Boolean(showFormulaHints[st.id]);

                          return (
                            <div
                              key={st.id}
                              className="p-3 rounded-md border border-border/80 bg-background space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <label className="text-xs font-medium text-foreground">
                                  {st.label}
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowFormulaHints((prev) => ({
                                      ...prev,
                                      [st.id]: !prev[st.id],
                                    }))
                                  }
                                  className="text-[11px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer shrink-0"
                                >
                                  <HelpCircle className="h-3 w-3" />
                                  <span>{hintOpen ? "Ẩn công thức" : "Gợi ý công thức"}</span>
                                </button>
                              </div>

                              {hintOpen && (
                                <div className="text-[11px] font-mono text-muted-foreground bg-muted/30 px-2.5 py-1.5 rounded-sm">
                                  {st.formulaHint}
                                </div>
                              )}

                              <div className="flex items-center gap-2">
                                <Input
                                  value={val}
                                  onChange={(e) =>
                                    onSaveQuantAttempt(activeQuant.id, {
                                      ...att,
                                      inputs: { ...att.inputs, [st.id]: e.target.value },
                                      checked: false,
                                    })
                                  }
                                  placeholder="Nhập giá trị số..."
                                  className="h-9 max-w-[220px] font-mono tabular-nums text-xs rounded-md bg-card border-border/80"
                                />
                                <span className="text-xs text-muted-foreground font-mono">
                                  {st.unit}
                                </span>
                                {att.checked &&
                                  (isCorrect ? (
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                                  ) : (
                                    <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                                  ))}
                              </div>

                              {att.checked && (
                                <div className="text-xs text-muted-foreground bg-muted/25 p-2 rounded-sm">
                                  <strong className="text-foreground font-mono tabular-nums">
                                    Đáp số: {st.expected} {st.unit}
                                  </strong>{" "}
                                  — {st.explanation}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Câu hỏi quyết định cuối cùng */}
                      {activeQuant.decision && (
                        <div className="p-3 rounded-md border border-border/80 bg-background space-y-2">
                          <div className="text-xs font-medium text-foreground">
                            {activeQuant.decision.prompt}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {activeQuant.decision.options.map((opt, idx) => {
                              const picked = att.decisionIndex === idx;
                              const isCorrect = idx === activeQuant.decision!.correctIndex;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() =>
                                    onSaveQuantAttempt(activeQuant.id, {
                                      ...att,
                                      decisionIndex: idx,
                                      checked: false,
                                    })
                                  }
                                  className={cn(
                                    "min-h-[40px] px-3 py-2 rounded-md border text-left text-xs transition-colors cursor-pointer",
                                    att.checked && isCorrect
                                      ? "border-emerald-500/60 bg-emerald-500/10 text-foreground font-semibold"
                                      : picked
                                      ? "border-[#7D39EB] bg-[#7D39EB]/10 text-foreground font-semibold"
                                      : "border-border/80 bg-card hover:bg-muted/40 text-foreground"
                                  )}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {att.checked && (
                            <p className="text-xs text-muted-foreground pt-1">
                              {activeQuant.decision.explanation}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                        {att.checked && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              onSaveQuantAttempt(activeQuant.id, {
                                inputs: {},
                                decisionIndex: null,
                                checked: false,
                                correctSteps: 0,
                                totalSteps,
                              })
                            }
                            className="h-8 px-3 rounded-md text-xs font-medium cursor-pointer gap-1"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Làm lại</span>
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleCheckQuant}
                          className="h-8 px-3.5 rounded-md bg-[#C6FF33] hover:bg-[#b8f224] text-[#7D39EB] border border-[#C6FF33] text-xs font-semibold cursor-pointer"
                        >
                          Chấm kết quả
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </>
          ) : (
            <div className="py-12 text-center text-xs text-muted-foreground rounded-lg border border-border/80 bg-card">
              Chưa có bài tập định lượng — bấm nút + ở góc trên để thêm bài tính toán mới.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
