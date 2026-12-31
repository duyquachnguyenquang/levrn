export type ChapterId = 'c1' | 'c2' | 'c3' | 'c4' | 'c5' | 'c6';

export type StrategyId = 'avoid' | 'mitigate' | 'transfer' | 'accept';

export type RiskZone = 'low' | 'medium' | 'high' | 'critical';

export type AppTab = 'dashboard' | 'handbook' | 'mcq' | 'essay' | 'strategy' | 'mock';

export type EssayMastery = 'unstarted' | 'review' | 'mastered';

export interface ChapterMeta {
  id: ChapterId;
  code: string;
  shortTitle: string;
  title: string;
  fileSource: string;
  pageCount: number;
  priority: 'core' | 'foundation';
  examWeightPercent: number;
  examRole: string;
  summary: string;
  keyPoints: {
    heading: string;
    bullets: string[];
    slideRef: string;
    isExamHot?: boolean;
  }[];
  formulas: {
    label: string;
    expression: string;
    note: string;
  }[];
  examTraps: string[];
}

export interface ComparisonPair {
  id: string;
  code: string;
  title: string;
  chapterIds: ChapterId[];
  isExamHot: boolean;
  leftTitle: string;
  rightTitle: string;
  rows: {
    criterion: string;
    left: string;
    right: string;
  }[];
  takeaway: string;
}

export interface FireClassItem {
  code: string;
  fuel: string;
  examples: string;
  recommendedControl: string;
}

export interface AbcXyzCell {
  code: string;
  valueLevel: 'A' | 'B' | 'C';
  demandStability: 'X' | 'Y' | 'Z';
  description: string;
  inventoryPolicy: string;
}

export interface McqQuestion {
  id: string;
  code: string;
  chapterId: ChapterId;
  priority: 'core' | 'foundation';
  sourceRef: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface EssayRubricItem {
  id: string;
  partLabel: string;
  questionSubpart: string;
  points: number;
  keyBullets: string[];
  modelParagraph: string;
}

export interface EssayQuestion {
  id: string;
  code: string;
  chapterId: ChapterId;
  priority: 'core' | 'foundation';
  isLecturerSample?: boolean;
  title: string;
  prompt: string;
  sourceRef: string;
  totalPoints: number;
  keywords: string[];
  rubric: EssayRubricItem[];
  caseStudy: {
    name: string;
    context: string;
    actions: string;
    lesson: string;
  };
}

export interface CaseActionOption {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface CaseRiskScenario {
  id: string;
  code: string;
  title: string;
  description: string;
  expectedLikelihood: 1 | 2 | 3 | 4 | 5;
  expectedImpact: 1 | 2 | 3 | 4 | 5;
  expectedZone: RiskZone;
  primaryStrategy: StrategyId;
  acceptableSecondary?: StrategyId;
  strategyExplanation: string;
  actionOptions: CaseActionOption[];
  trigger: string;
  contingencyPlan: string;
  rtoRpoNote?: string;
}

export interface CaseStudy {
  id: string;
  code: string;
  chapterId: ChapterId;
  priority: 'core' | 'foundation';
  title: string;
  sourceRef: string;
  companyContext: string;
  risks: CaseRiskScenario[];
  overallTakeaway: string;
}

export interface QuantStep {
  id: string;
  label: string;
  unit: string;
  expected: number;
  tolerance: number;
  formulaHint: string;
  explanation: string;
}

export interface QuantDrill {
  id: string;
  code: string;
  chapterId: ChapterId;
  kind: 'emv' | 'collision';
  title: string;
  sourceRef: string;
  scenario: string;
  given: { label: string; value: string }[];
  steps: QuantStep[];
  decision?: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface MockExamPaper {
  id: string;
  code: string;
  title: string;
  durationMinutes: number;
  focusSummary: string;
  mcqIds: string[];
  essayIds: string[];
  caseId: string;
  quantDrillId: string;
}

export interface CaseRiskAttempt {
  likelihood: number;
  impact: number;
  strategy: StrategyId | null;
  selectedActions: string[];
  checked: boolean;
  score: number; // 0 to 100
}

export interface QuantAttempt {
  inputs: Record<string, string>;
  decisionIndex: number | null;
  checked: boolean;
  correctSteps: number;
  totalSteps: number;
}

export interface MockExamResult {
  id: string;
  paperId: string;
  paperTitle: string;
  completedAt: string;
  mcqScore: number; // out of 3.0
  essayScore: number; // out of 3.0
  analysisScore: number; // out of 4.0
  totalScore: number; // out of 10.0
  durationSeconds: number;
}

export interface StudyState {
  mcqAnswers: Record<string, number>;
  mcqWrongIds: string[];
  mcqBookmarks: string[];
  essayDrafts: Record<string, string>;
  essayCheckedRubric: Record<string, string[]>;
  essayMastery: Record<string, EssayMastery>;
  caseAttempts: Record<string, CaseRiskAttempt>;
  quantAttempts: Record<string, QuantAttempt>;
  mockHistory: MockExamResult[];
  handbookReadChapters: ChapterId[];
  updatedAt: string;
}
