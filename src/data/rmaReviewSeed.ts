import { CHAPTERS } from "./rma-seed/chapters";
import {
  COMPARISON_PAIRS,
  FIRE_CLASSES,
  FIREFIGHTING_METHODS,
  ABC_XYZ_MATRIX,
} from "./rma-seed/comparisons";
import { MCQ_BANK } from "./rma-seed/mcqs";
import { ESSAY_BANK } from "./rma-seed/essays";
import { CASE_STUDIES } from "./rma-seed/cases";
import { QUANT_DRILLS } from "./rma-seed/quantitative";
import { MOCK_EXAM_PAPERS } from "./rma-seed/mockExams";
import {
  RMA_DECISION_FRAMEWORK,
  SubjectReviewSet,
  createEmptyReviewProgress,
  ReviewReferenceMatrix2DCell,
} from "@/lib/reviewTypes";
import { Subject } from "@/lib/types";

export const RMA_SEED_KEY = "rma-exam-studio-v1";

function normalizeVi(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

/**
 * Nhận diện môn Quản trị rủi ro (RMA) trong danh sách môn học của người dùng
 */
export function isRiskManagementSubject(subject: Pick<Subject, "code" | "name">): boolean {
  const code = (subject.code || "").trim().toUpperCase();
  const name = normalizeVi(subject.name || "");
  return (
    code === "RMA" ||
    name.includes("quan tri rui ro") ||
    name.includes("risk management")
  );
}

/**
 * Chuyển đổi trọn bộ dữ liệu RMA Exam Studio sang cấu trúc SubjectReviewSet đa môn của LEVRN
 */
export function buildRmaReviewSeedForSubject(subject: Pick<Subject, "id" | "code" | "name">): SubjectReviewSet {
  const now = new Date().toISOString();

  const rowMap: Record<"A" | "B" | "C", number> = { A: 0, B: 1, C: 2 };
  const colMap: Record<"X" | "Y" | "Z", number> = { X: 0, Y: 1, Z: 2 };

  const abcXyzCells: ReviewReferenceMatrix2DCell[] = ABC_XYZ_MATRIX.map((cell) => {
    const tone =
      cell.code === "AX"
        ? "low"
        : cell.code === "AZ" || cell.code === "CZ"
        ? "critical"
        : cell.valueLevel === "A"
        ? "high"
        : cell.valueLevel === "B"
        ? "medium"
        : "neutral";
    return {
      rowIndex: rowMap[cell.valueLevel],
      colIndex: colMap[cell.demandStability],
      code: cell.code,
      description: cell.description,
      policy: cell.inventoryPolicy,
      tone,
    };
  });

  return {
    id: `rev-rma-${subject.id}`,
    subjectId: subject.id,
    subjectCode: (subject.code || "RMA").toUpperCase(),
    subjectName: subject.name || "Quản trị rủi ro",
    seedKey: RMA_SEED_KEY,
    config: {
      subtitle: "Ôn thi Cuối khóa · 6 chương (70% trọng tâm C4–C6)",
      modules: {
        handbook: true,
        mcq: true,
        essay: true,
        practice: true,
        mock: true,
      },
      weights: {
        mcq: 30,
        essay: 30,
        practice: 40,
      },
      decisionFramework: RMA_DECISION_FRAMEWORK,
    },
    content: {
      chapters: CHAPTERS.map((ch) => ({
        id: ch.id,
        code: ch.code,
        shortTitle: ch.shortTitle,
        title: ch.title,
        fileSource: ch.fileSource,
        pageCount: ch.pageCount,
        priority: ch.priority,
        examWeightPercent: ch.examWeightPercent,
        examRole: ch.examRole,
        summary: ch.summary,
        keyPoints: ch.keyPoints,
        formulas: ch.formulas,
        examTraps: ch.examTraps,
      })),
      comparisons: COMPARISON_PAIRS.map((cmp) => ({
        id: cmp.id,
        code: cmp.code,
        title: cmp.title,
        chapterIds: cmp.chapterIds,
        isExamHot: cmp.isExamHot,
        leftTitle: cmp.leftTitle,
        rightTitle: cmp.rightTitle,
        rows: cmp.rows,
        takeaway: cmp.takeaway,
      })),
      referenceTables: [
        {
          id: "ref-fire-classes",
          code: "TR · 01",
          title: "Phân loại 5 đám cháy trong kho (A – F) & Phương tiện chữa cháy",
          description: "Trọng tâm Chương 6: phân biệt đúng loại đám cháy để tránh chọn sai chất chữa cháy.",
          chapterIds: ["c6"],
          columns: [
            { key: "code", label: "Nhóm", mono: true },
            { key: "fuel", label: "Chất cháy" },
            { key: "examples", label: "Ví dụ thực tế" },
            { key: "recommendedControl", label: "Phương tiện chữa cháy phù hợp" },
          ],
          rows: FIRE_CLASSES.map((f) => ({
            code: f.code,
            fuel: f.fuel,
            examples: f.examples,
            recommendedControl: f.recommendedControl,
          })),
        },
        {
          id: "ref-firefighting-methods",
          code: "TR · 02",
          title: "4 Nguyên lý chữa cháy cơ bản trong kho bãi",
          chapterIds: ["c6"],
          columns: [
            { key: "name", label: "Phương pháp", mono: true },
            { key: "mechanism", label: "Cơ chế tác động & ví dụ" },
          ],
          rows: FIREFIGHTING_METHODS.map((m) => ({
            name: m.name,
            mechanism: m.mechanism,
          })),
        },
      ],
      referenceMatrices: [
        {
          id: "ref-abc-xyz",
          code: "MT · 01",
          title: "Ma trận 9 ô phân loại tồn kho ABC – XYZ",
          description: "Kết hợp giá trị tồn kho (A/B/C) và độ ổn định nhu cầu (X/Y/Z) để chọn chính sách đặt hàng & JIT.",
          chapterIds: ["c6"],
          rowAxisLabel: "Giá trị (ABC)",
          colAxisLabel: "Độ ổn định nhu cầu (XYZ)",
          rowHeaders: ["Nhóm A (80% GT)", "Nhóm B (15% GT)", "Nhóm C (5% GT)"],
          colHeaders: ["X · Ổn định (<15%)", "Y · Theo mùa (15–50%)", "Z · Bất thường (>50%)"],
          cells: abcXyzCells,
          note: "Nhóm AX phù hợp nhất cho JIT; nhóm AZ cần kiểm soát sát theo từng đơn hàng để tránh đọng vốn lớn.",
        },
      ],
      mcqs: MCQ_BANK.map((q) => ({
        id: q.id,
        code: q.code,
        chapterId: q.chapterId,
        priority: q.priority,
        sourceRef: q.sourceRef,
        question: q.question,
        options: [...q.options],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      })),
      essays: ESSAY_BANK.map((e) => ({
        id: e.id,
        code: e.code,
        chapterId: e.chapterId,
        priority: e.priority,
        isLecturerSample: e.isLecturerSample,
        title: e.title,
        prompt: e.prompt,
        sourceRef: e.sourceRef,
        totalPoints: e.totalPoints,
        keywords: e.keywords,
        rubric: e.rubric,
        caseStudy: e.caseStudy,
      })),
      cases: CASE_STUDIES.map((cs) => ({
        id: cs.id,
        code: cs.code,
        chapterId: cs.chapterId,
        priority: cs.priority,
        title: cs.title,
        sourceRef: cs.sourceRef,
        context: cs.companyContext,
        overallTakeaway: cs.overallTakeaway,
        scenarios: cs.risks.map((r) => ({
          id: r.id,
          code: r.code,
          title: r.title,
          description: r.description,
          expectedY: r.expectedLikelihood,
          expectedX: r.expectedImpact,
          expectedZoneId: r.expectedZone,
          primaryDecisionId: r.primaryStrategy,
          acceptableSecondaryDecisionId: r.acceptableSecondary,
          decisionExplanation: r.strategyExplanation,
          actionOptions: r.actionOptions,
          extraField1: r.trigger,
          extraField2: r.contingencyPlan,
          extraField3: r.rtoRpoNote,
        })),
      })),
      quantDrills: QUANT_DRILLS.map((qd) => ({
        id: qd.id,
        code: qd.code,
        chapterId: qd.chapterId,
        kindLabel: qd.kind === "emv" ? "EMV / CBA" : "Đâm va Hàng hải",
        title: qd.title,
        sourceRef: qd.sourceRef,
        scenario: qd.scenario,
        given: qd.given,
        steps: qd.steps,
        decision: qd.decision,
      })),
      mockExams: MOCK_EXAM_PAPERS.map((m) => ({
        id: m.id,
        code: m.code,
        title: m.title,
        durationMinutes: m.durationMinutes,
        focusSummary: m.focusSummary,
        mcqIds: m.mcqIds,
        essayIds: m.essayIds,
        caseId: m.caseId,
        quantDrillId: m.quantDrillId,
      })),
    },
    progress: createEmptyReviewProgress(),
    createdAt: now,
    updatedAt: now,
  };
}
