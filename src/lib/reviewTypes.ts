// ============================================================================
// LEVRN MULTI-SUBJECT EXAM REVIEW STUDIO — CORE TYPES & HELPERS
// Thiết kế mô-đun linh hoạt cho nhiều môn học (Lý thuyết, Trắc nghiệm, Tự luận
// Rubric, Case-study gắn khung quyết định tuỳ biến, Bài tính định lượng, Thi thử)
// ============================================================================

export type ReviewTabKey = "overview" | "handbook" | "mcq" | "essay" | "practice" | "mock";
export type ReviewEssayMastery = "unstarted" | "review" | "mastered";
export type ReviewTone = "low" | "medium" | "high" | "critical" | "info" | "neutral";

export interface ReviewModuleFlags {
  handbook: boolean;
  mcq: boolean;
  essay: boolean;
  practice: boolean;
  mock: boolean;
}

export interface ReviewScoreWeights {
  mcq: number;      // 0..100
  essay: number;    // 0..100
  practice: number; // 0..100
}

export interface ReviewMatrixZone {
  id: string;
  label: string;
  minScore: number;
  maxScore: number;
  tone: "low" | "medium" | "high" | "critical";
  hint?: string;
}

export interface ReviewDecisionOption {
  id: string;
  label: string;
  shortLabel?: string;
  description?: string;
  tone: "low" | "medium" | "high" | "critical" | "info";
}

export interface ReviewDecisionFramework {
  name: string;
  matrix?: {
    enabled: boolean;
    yAxisLabel: string; // VD: "Xác suất xảy ra (P)"
    xAxisLabel: string; // VD: "Mức độ ảnh hưởng (I)"
    yLevels: string[];  // VD: ["1 · Rất thấp", ..., "5 · Rất cao"]
    xLevels: string[];  // VD: ["1 · Không đáng kể", ..., "5 · Nghiêm trọng"]
    zones: ReviewMatrixZone[];
  };
  decisions: ReviewDecisionOption[];
  decisionStepLabel?: string; // VD: "Chọn chiến lược ứng phó"
  actionStepLabel?: string;   // VD: "Chọn gói biện pháp triển khai"
  extraField1Label?: string;  // VD: "Ngưỡng kích hoạt (Trigger)"
  extraField2Label?: string;  // VD: "Kế hoạch dự phòng (Contingency / BCP)"
  extraField3Label?: string;  // VD: "Mục tiêu phục hồi (RTO / RPO)"
}

export interface ReviewChapterKeyPoint {
  heading: string;
  bullets: string[];
  slideRef?: string;
  isExamHot?: boolean;
}

export interface ReviewFormulaItem {
  label: string;
  expression: string;
  note?: string;
}

export interface ReviewChapter {
  id: string;
  code: string;
  shortTitle: string;
  title: string;
  fileSource?: string;
  pageCount?: number;
  priority: "core" | "foundation";
  examWeightPercent?: number;
  examRole?: string;
  summary: string;
  keyPoints: ReviewChapterKeyPoint[];
  formulas: ReviewFormulaItem[];
  examTraps: string[];
}

export interface ReviewComparisonPair {
  id: string;
  code: string;
  title: string;
  chapterIds: string[];
  isExamHot?: boolean;
  leftTitle: string;
  rightTitle: string;
  rows: {
    criterion: string;
    left: string;
    right: string;
  }[];
  takeaway: string;
}

export interface ReviewReferenceTable {
  id: string;
  code: string;
  title: string;
  description?: string;
  chapterIds?: string[];
  columns: { key: string; label: string; mono?: boolean }[];
  rows: Record<string, string>[];
  note?: string;
}

export interface ReviewReferenceMatrix2DCell {
  rowIndex: number;
  colIndex: number;
  code: string;
  title?: string;
  description: string;
  policy?: string;
  tone?: ReviewTone;
}

export interface ReviewReferenceMatrix2D {
  id: string;
  code: string;
  title: string;
  description?: string;
  chapterIds?: string[];
  rowAxisLabel: string;
  colAxisLabel: string;
  rowHeaders: string[];
  colHeaders: string[];
  cells: ReviewReferenceMatrix2DCell[];
  note?: string;
}

export interface ReviewMcqQuestion {
  id: string;
  code: string;
  chapterId: string;
  priority: "core" | "foundation";
  sourceRef?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ReviewEssayRubricItem {
  id: string;
  partLabel: string;
  questionSubpart: string;
  points: number;
  keyBullets: string[];
  modelParagraph: string;
}

export interface ReviewEssayQuestion {
  id: string;
  code: string;
  chapterId: string;
  priority: "core" | "foundation";
  isLecturerSample?: boolean;
  title: string;
  prompt: string;
  sourceRef?: string;
  totalPoints: number;
  keywords: string[];
  rubric: ReviewEssayRubricItem[];
  caseStudy?: {
    name: string;
    context: string;
    actions: string;
    lesson: string;
  };
}

export interface ReviewCaseActionOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface ReviewCaseScenario {
  id: string;
  code: string;
  title: string;
  description: string;
  expectedY?: number; // 1..N (VD: Xác suất P)
  expectedX?: number; // 1..M (VD: Tác động I)
  expectedZoneId?: string;
  primaryDecisionId?: string;
  acceptableSecondaryDecisionId?: string;
  decisionExplanation: string;
  actionOptions: ReviewCaseActionOption[];
  extraField1?: string;
  extraField2?: string;
  extraField3?: string;
}

export interface ReviewCaseStudy {
  id: string;
  code: string;
  chapterId: string;
  priority: "core" | "foundation";
  title: string;
  sourceRef?: string;
  context: string;
  scenarios: ReviewCaseScenario[];
  overallTakeaway: string;
}

export interface ReviewQuantStep {
  id: string;
  label: string;
  unit: string;
  expected: number;
  tolerance: number;
  formulaHint: string;
  explanation: string;
}

export interface ReviewQuantDrill {
  id: string;
  code: string;
  chapterId: string;
  kindLabel: string;
  title: string;
  sourceRef?: string;
  scenario: string;
  given: { label: string; value: string }[];
  steps: ReviewQuantStep[];
  decision?: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface ReviewMockExamPaper {
  id: string;
  code: string;
  title: string;
  durationMinutes: number;
  focusSummary: string;
  mcqIds: string[];
  essayIds: string[];
  caseId?: string;
  quantDrillId?: string;
}

export interface ReviewCaseAttempt {
  y: number;
  x: number;
  decisionId: string | null;
  selectedActions: string[];
  checked: boolean;
  score: number; // 0..100
}

export interface ReviewQuantAttempt {
  inputs: Record<string, string>;
  decisionIndex: number | null;
  checked: boolean;
  correctSteps: number;
  totalSteps: number;
}

export interface ReviewMockExamResult {
  id: string;
  paperId: string;
  paperTitle: string;
  completedAt: string;
  mcqScore: number;
  essayScore: number;
  practiceScore: number;
  totalScore: number;
  durationSeconds: number;
}

export interface SubjectReviewConfig {
  subtitle?: string;
  modules: ReviewModuleFlags;
  weights: ReviewScoreWeights;
  decisionFramework?: ReviewDecisionFramework;
}

export interface SubjectReviewContent {
  chapters: ReviewChapter[];
  comparisons: ReviewComparisonPair[];
  referenceTables: ReviewReferenceTable[];
  referenceMatrices: ReviewReferenceMatrix2D[];
  mcqs: ReviewMcqQuestion[];
  essays: ReviewEssayQuestion[];
  cases: ReviewCaseStudy[];
  quantDrills: ReviewQuantDrill[];
  mockExams: ReviewMockExamPaper[];
}

export interface SubjectReviewProgress {
  mcqAnswers: Record<string, number>;
  mcqWrongIds: string[];
  mcqBookmarks: string[];
  essayDrafts: Record<string, string>;
  essayCheckedRubric: Record<string, string[]>;
  essayMastery: Record<string, ReviewEssayMastery>;
  caseAttempts: Record<string, ReviewCaseAttempt>;
  quantAttempts: Record<string, ReviewQuantAttempt>;
  mockHistory: ReviewMockExamResult[];
  handbookReadChapters: string[];
  updatedAt: string;
}

export interface SubjectReviewSet {
  id: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  config: SubjectReviewConfig;
  content: SubjectReviewContent;
  progress: SubjectReviewProgress;
  seedKey?: string; // VD: "rma-default-v1" để chống nạp trùng
  createdAt: string;
  updatedAt: string;
}

export const RMA_DECISION_FRAMEWORK: ReviewDecisionFramework = {
  name: "Ma trận rủi ro 5×5 & 4 Chiến lược QTRR",
  matrix: {
    enabled: true,
    yAxisLabel: "Xác suất xảy ra (P)",
    xAxisLabel: "Mức độ ảnh hưởng (I)",
    yLevels: ["1 · Rất thấp", "2 · Thấp", "3 · Trung bình", "4 · Cao", "5 · Rất cao"],
    xLevels: ["1 · Rất nhẹ", "2 · Nhẹ", "3 · Trung bình", "4 · Nặng", "5 · Nghiêm trọng"],
    zones: [
      { id: "low", label: "Thấp (1–5)", minScore: 1, maxScore: 5, tone: "low", hint: "Ưu tiên Chấp nhận (Accept) & theo dõi" },
      { id: "medium", label: "Trung bình (6–10)", minScore: 6, maxScore: 10, tone: "medium", hint: "Ưu tiên Giảm thiểu (Mitigate) hoặc Chấp nhận chủ động" },
      { id: "high", label: "Cao (11–15)", minScore: 11, maxScore: 15, tone: "high", hint: "Ưu tiên Giảm thiểu mạnh kết hợp Chuyển giao (Transfer)" },
      { id: "critical", label: "Rất cao (16–25)", minScore: 16, maxScore: 25, tone: "critical", hint: "Ưu tiên Né tránh (Avoid) hoặc Chuyển giao bắt buộc" },
    ],
  },
  decisions: [
    { id: "avoid", label: "Né tránh rủi ro (Avoid)", shortLabel: "Né tránh", description: "Loại bỏ nguồn gây rủi ro, không tham gia hoạt động hoặc đổi phương án hoàn toàn.", tone: "critical" },
    { id: "mitigate", label: "Giảm thiểu rủi ro (Mitigate)", shortLabel: "Giảm thiểu", description: "Hạ xác suất xảy ra hoặc giảm mức độ thiệt hại bằng quy trình, công nghệ, kiểm soát.", tone: "medium" },
    { id: "transfer", label: "Chuyển giao rủi ro (Transfer)", shortLabel: "Chuyển giao", description: "Chuyển gánh nặng tài chính sang bên thứ ba qua bảo hiểm, thuê ngoài (3PL), điều khoản hợp đồng.", tone: "info" },
    { id: "accept", label: "Chấp nhận rủi ro (Accept)", shortLabel: "Chấp nhận", description: "Chấp nhận mức rủi ro trong ngưỡng chịu đựng (Chủ động lập quỹ dự phòng / Bị động).", tone: "low" },
  ],
  decisionStepLabel: "Chọn chiến lược xử lý rủi ro",
  actionStepLabel: "Chọn gói biện pháp triển khai",
  extraField1Label: "Ngưỡng kích hoạt (Trigger)",
  extraField2Label: "Kế hoạch dự phòng (Contingency / BCP)",
  extraField3Label: "Mục tiêu phục hồi (RTO / RPO)",
};

export const GENERIC_DECISION_FRAMEWORK: ReviewDecisionFramework = {
  name: "Khung phân tích tình huống chuẩn",
  decisions: [
    { id: "opt-a", label: "Phương án ưu tiên (Chiến lược chủ động)", shortLabel: "Chủ động", tone: "info" },
    { id: "opt-b", label: "Phương án tối ưu hóa / Cải tiến", shortLabel: "Tối ưu", tone: "medium" },
    { id: "opt-c", label: "Phương án phòng vệ / Kiểm soát", shortLabel: "Phòng vệ", tone: "low" },
    { id: "opt-d", label: "Phương án tái cấu trúc / Loại bỏ", shortLabel: "Loại bỏ", tone: "critical" },
  ],
  decisionStepLabel: "Chọn hướng quyết định chính",
  actionStepLabel: "Chọn các bước hành động phù hợp",
  extraField1Label: "Điều kiện kích hoạt / Dấu hiệu",
  extraField2Label: "Phương án dự phòng / Theo dõi",
  extraField3Label: "Chỉ số đánh giá (KPI)",
};

export function createEmptyReviewProgress(): SubjectReviewProgress {
  return {
    mcqAnswers: {},
    mcqWrongIds: [],
    mcqBookmarks: [],
    essayDrafts: {},
    essayCheckedRubric: {},
    essayMastery: {},
    caseAttempts: {},
    quantAttempts: {},
    mockHistory: [],
    handbookReadChapters: [],
    updatedAt: new Date().toISOString(),
  };
}

export function createEmptyReviewContent(): SubjectReviewContent {
  return {
    chapters: [],
    comparisons: [],
    referenceTables: [],
    referenceMatrices: [],
    mcqs: [],
    essays: [],
    cases: [],
    quantDrills: [],
    mockExams: [],
  };
}

export function createEmptyReviewSet(params: {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  config?: Partial<SubjectReviewConfig>;
}): SubjectReviewSet {
  const now = new Date().toISOString();
  return {
    id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    subjectId: params.subjectId,
    subjectCode: params.subjectCode.toUpperCase(),
    subjectName: params.subjectName,
    config: {
      subtitle: params.config?.subtitle || "Bộ ôn tập môn học",
      modules: {
        handbook: true,
        mcq: true,
        essay: true,
        practice: true,
        mock: true,
        ...(params.config?.modules || {}),
      },
      weights: {
        mcq: 40,
        essay: 40,
        practice: 20,
        ...(params.config?.weights || {}),
      },
      decisionFramework: params.config?.decisionFramework || GENERIC_DECISION_FRAMEWORK,
    },
    content: createEmptyReviewContent(),
    progress: createEmptyReviewProgress(),
    createdAt: now,
    updatedAt: now,
  };
}

export interface ReviewReadinessMetrics {
  mcqPercent: number;
  mcqAnswered: number;
  mcqCorrect: number;
  mcqTotal: number;
  essayPercent: number;
  essayMastered: number;
  essayTotal: number;
  practicePercent: number;
  practiceDone: number;
  practiceTotal: number;
  handbookPercent: number;
  overallPercent: number;
  latestMockScore: number | null;
}

export function computeReviewReadiness(set: SubjectReviewSet): ReviewReadinessMetrics {
  const { content, progress, config } = set;

  // 1. Trắc nghiệm
  const mcqTotal = content.mcqs.length;
  let mcqAnswered = 0;
  let mcqCorrect = 0;
  for (const q of content.mcqs) {
    const ans = progress.mcqAnswers[q.id];
    if (ans !== undefined) {
      mcqAnswered += 1;
      if (ans === q.correctIndex) mcqCorrect += 1;
    }
  }
  const mcqPercent = mcqTotal > 0 ? Math.round((mcqCorrect / mcqTotal) * 100) : 0;

  // 2. Tự luận
  const essayTotal = content.essays.length;
  let essayPointsSum = 0;
  let essayMastered = 0;
  for (const e of content.essays) {
    const m = progress.essayMastery[e.id];
    if (m === "mastered") {
      essayMastered += 1;
      essayPointsSum += 1;
    } else if (m === "review") {
      essayPointsSum += 0.5;
    } else if ((progress.essayCheckedRubric[e.id]?.length || 0) > 0) {
      const ratio = Math.min(
        1,
        (progress.essayCheckedRubric[e.id]?.length || 0) / Math.max(1, e.rubric.length)
      );
      essayPointsSum += ratio * 0.7;
    }
  }
  const essayPercent = essayTotal > 0 ? Math.round((essayPointsSum / essayTotal) * 100) : 0;

  // 3. Thực hành (Case scenarios + Quant drills)
  const totalScenarios = content.cases.reduce((acc, c) => acc + c.scenarios.length, 0);
  const totalQuants = content.quantDrills.length;
  const practiceTotal = totalScenarios + totalQuants;
  let practiceScoreSum = 0;
  let practiceDone = 0;

  for (const c of content.cases) {
    for (const sc of c.scenarios) {
      const att = progress.caseAttempts[sc.id];
      if (att?.checked) {
        practiceDone += 1;
        practiceScoreSum += (att.score || 0) / 100;
      }
    }
  }
  for (const qd of content.quantDrills) {
    const att = progress.quantAttempts[qd.id];
    if (att?.checked) {
      practiceDone += 1;
      const ratio = att.totalSteps > 0 ? att.correctSteps / att.totalSteps : 1;
      practiceScoreSum += ratio;
    }
  }
  const practicePercent =
    practiceTotal > 0 ? Math.round((practiceScoreSum / practiceTotal) * 100) : 0;

  // 4. Sổ tay
  const handbookTotal = content.chapters.length;
  const handbookRead = progress.handbookReadChapters.filter((id) =>
    content.chapters.some((c) => c.id === id)
  ).length;
  const handbookPercent =
    handbookTotal > 0 ? Math.round((handbookRead / handbookTotal) * 100) : 0;

  // 5. Tổng hợp theo trọng số các mô-đun đang bật & có dữ liệu
  let weightedSum = 0;
  let weightTotal = 0;
  if (config.modules.mcq && mcqTotal > 0 && config.weights.mcq > 0) {
    weightedSum += mcqPercent * config.weights.mcq;
    weightTotal += config.weights.mcq;
  }
  if (config.modules.essay && essayTotal > 0 && config.weights.essay > 0) {
    weightedSum += essayPercent * config.weights.essay;
    weightTotal += config.weights.essay;
  }
  if (config.modules.practice && practiceTotal > 0 && config.weights.practice > 0) {
    weightedSum += practicePercent * config.weights.practice;
    weightTotal += config.weights.practice;
  }

  const overallPercent =
    weightTotal > 0
      ? Math.round(weightedSum / weightTotal)
      : handbookTotal > 0
      ? handbookPercent
      : 0;

  const latestMockScore =
    progress.mockHistory.length > 0 ? progress.mockHistory[0].totalScore : null;

  return {
    mcqPercent,
    mcqAnswered,
    mcqCorrect,
    mcqTotal,
    essayPercent,
    essayMastered,
    essayTotal,
    practicePercent,
    practiceDone,
    practiceTotal,
    handbookPercent,
    overallPercent,
    latestMockScore,
  };
}

export function resolveMatrixZone(
  framework: ReviewDecisionFramework | undefined,
  score: number
): ReviewMatrixZone | null {
  const zones = framework?.matrix?.zones || [];
  return zones.find((z) => score >= z.minScore && score <= z.maxScore) || zones[0] || null;
}
