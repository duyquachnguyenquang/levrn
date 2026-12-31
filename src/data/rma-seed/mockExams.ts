import type { MockExamPaper } from './rmaTypes';

export const MOCK_EXAM_PAPERS: MockExamPaper[] = [
  {
    id: 'mock-01',
    code: 'ĐỀ · 01',
    title: 'Đề thi thử Cuối khóa 01 — Trọng tâm Chiến lược QTRR & Kho bãi (C4 · C6)',
    durationMinutes: 60,
    focusSummary:
      '30% Trắc nghiệm (12 câu × 0,25đ) · 30% Tự luận (3 câu × 1,0đ gồm Đề mẫu kho hàng của GVHD) · 40% Bài tập 4 chiến lược (Gốm sứ An Bình + Tính EMV GPS 10 xe tải).',
    mcqIds: [
      'mcq-c1-01',
      'mcq-c2-07',
      'mcq-c3-03',
      'mcq-c4-01',
      'mcq-c4-03',
      'mcq-c4-04',
      'mcq-c4-08',
      'mcq-c4-13',
      'mcq-c5-04',
      'mcq-c5-11',
      'mcq-c6-03',
      'mcq-c6-12',
    ],
    essayIds: ['essay-01', 'essay-02', 'essay-07'],
    caseId: 'case-an-binh',
    quantDrillId: 'quant-emv-gps',
  },
  {
    id: 'mock-02',
    code: 'ĐỀ · 02',
    title: 'Đề thi thử Cuối khóa 02 — Trọng tâm Vận tải, Bảo hiểm & Kho chuỗi lạnh (C5 · C6 · C4)',
    durationMinutes: 60,
    focusSummary:
      '30% Trắc nghiệm (12 câu × 0,25đ) · 30% Tự luận (3 câu × 1,0đ: Bảo hiểm Hàng hải, Cháy nổ/Hóa chất kho, Contingency/BCP & RTO/RPO) · 40% Bài tập phân tích (Trung tâm Phân phối Tổng hợp + Tính Đâm va Hàng hải 80/20).',
    mcqIds: [
      'mcq-c1-03',
      'mcq-c2-08',
      'mcq-c3-04',
      'mcq-c4-06',
      'mcq-c4-11',
      'mcq-c4-14',
      'mcq-c5-01',
      'mcq-c5-03',
      'mcq-c5-10',
      'mcq-c5-17',
      'mcq-c6-07',
      'mcq-c6-13',
    ],
    essayIds: ['essay-04', 'essay-08', 'essay-11'],
    caseId: 'case-warehouse-fire-theft',
    quantDrillId: 'quant-col-8020',
  },
];
