import {
  SubjectReviewConfig,
  SubjectReviewContent,
  SubjectReviewProgress,
  SubjectReviewSet,
  createEmptyReviewContent,
  createEmptyReviewProgress,
  GENERIC_DECISION_FRAMEWORK,
} from "@/lib/reviewTypes";

export interface ReviewExportBundle {
  schemaVersion: "levrn-review-v1";
  exportedAt: string;
  subjectCode: string;
  subjectName: string;
  config: SubjectReviewConfig;
  content: SubjectReviewContent;
  progress?: SubjectReviewProgress;
}

/**
 * Xuất bộ ôn tập môn học ra file JSON chuẩn để sao lưu hoặc chia sẻ
 */
export function downloadReviewSetJson(
  set: SubjectReviewSet,
  includeProgress = true
) {
  const bundle: ReviewExportBundle = {
    schemaVersion: "levrn-review-v1",
    exportedAt: new Date().toISOString(),
    subjectCode: set.subjectCode,
    subjectName: set.subjectName,
    config: set.config,
    content: set.content,
    ...(includeProgress ? { progress: set.progress } : {}),
  };

  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const slug = (set.subjectCode || "review").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  a.href = url;
  a.download = `levrn-review-${slug}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Đọc & chuẩn hóa JSON được Import (hỗ trợ cả full bundle lẫn content-only do AI sinh)
 */
export function parseImportedReviewJson(rawText: string): {
  success: boolean;
  error?: string;
  data?: {
    config?: Partial<SubjectReviewConfig>;
    content: SubjectReviewContent;
    progress?: Partial<SubjectReviewProgress>;
  };
  stats?: {
    chapters: number;
    mcqs: number;
    essays: number;
    cases: number;
    quantDrills: number;
    mockExams: number;
  };
} {
  try {
    const cleaned = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== "object") {
      return { success: false, error: "JSON không hợp lệ: cần là một đối tượng (object)." };
    }

    const srcContent = parsed.content && typeof parsed.content === "object" ? parsed.content : parsed;
    const empty = createEmptyReviewContent();

    const content: SubjectReviewContent = {
      chapters: Array.isArray(srcContent.chapters) ? srcContent.chapters : empty.chapters,
      comparisons: Array.isArray(srcContent.comparisons) ? srcContent.comparisons : empty.comparisons,
      referenceTables: Array.isArray(srcContent.referenceTables)
        ? srcContent.referenceTables
        : empty.referenceTables,
      referenceMatrices: Array.isArray(srcContent.referenceMatrices)
        ? srcContent.referenceMatrices
        : empty.referenceMatrices,
      mcqs: Array.isArray(srcContent.mcqs) ? srcContent.mcqs : empty.mcqs,
      essays: Array.isArray(srcContent.essays) ? srcContent.essays : empty.essays,
      cases: Array.isArray(srcContent.cases) ? srcContent.cases : empty.cases,
      quantDrills: Array.isArray(srcContent.quantDrills)
        ? srcContent.quantDrills
        : empty.quantDrills,
      mockExams: Array.isArray(srcContent.mockExams) ? srcContent.mockExams : empty.mockExams,
    };

    const totalItems =
      content.chapters.length +
      content.mcqs.length +
      content.essays.length +
      content.cases.length +
      content.quantDrills.length;

    if (totalItems === 0) {
      return {
        success: false,
        error: "Không tìm thấy dữ liệu ôn tập hợp lệ (chapters, mcqs, essays, cases hoặc quantDrills).",
      };
    }

    const config: Partial<SubjectReviewConfig> | undefined =
      parsed.config && typeof parsed.config === "object" ? parsed.config : undefined;

    const progress: Partial<SubjectReviewProgress> | undefined =
      parsed.progress && typeof parsed.progress === "object"
        ? { ...createEmptyReviewProgress(), ...parsed.progress }
        : undefined;

    return {
      success: true,
      data: { config, content, progress },
      stats: {
        chapters: content.chapters.length,
        mcqs: content.mcqs.length,
        essays: content.essays.length,
        cases: content.cases.length,
        quantDrills: content.quantDrills.length,
        mockExams: content.mockExams.length,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      error: `Lỗi cú pháp JSON: ${err?.message || "Vui lòng kiểm tra lại định dạng."}`,
    };
  }
}

/**
 * Sinh Prompt chuẩn cho AI (ChatGPT / Gemini / Claude / Antigravity)
 * để chuyển đổi bài giảng PDF/Slide của BẤT KỲ môn học nào thành gói JSON Import 1 chạm cho LEVRN.
 */
export function buildAiReviewPrompt(params: {
  subjectCode: string;
  subjectName: string;
  config?: SubjectReviewConfig;
}): string {
  const { subjectCode, subjectName, config } = params;
  const weights = config?.weights || { mcq: 40, essay: 40, practice: 20 };
  const fw = config?.decisionFramework || GENERIC_DECISION_FRAMEWORK;

  return `Hãy đọc toàn bộ tài liệu / slide bài giảng đính kèm của môn [${subjectCode}] ${subjectName} và xuất DUY NHẤT một khối JSON hợp lệ (UTF-8, không thêm lời giải thích ngoài khối JSON) theo đúng schema LEVRN Review v1 bên dưới.

Yêu cầu chất lượng nội dung:
- Bám sát 100% slide bài giảng, ghi rõ nguồn chương/trang ở trường sourceRef.
- Cấu trúc điểm thi mục tiêu: ${weights.mcq}% Trắc nghiệm · ${weights.essay}% Tự luận · ${weights.practice}% Thực hành (Case/Định lượng).
- Không dùng emoji. Ngôn ngữ tiếng Việt học thuật ngắn gọn, súc tích.
- Đề xuất tối thiểu: đủ các chương chính (chapters), 4–6 bảng so sánh dễ nhầm (comparisons), 30–60 câu trắc nghiệm 4 đáp án (mcqs), 8–12 câu tự luận có Rubric chia nhỏ điểm từng ý (essays), 3–5 Case-study (cases) và/hoặc 3–5 bài tập tính toán từng bước (quantDrills) nếu môn có định lượng, và 1–2 đề thi thử (mockExams) tham chiếu đúng ID câu hỏi đã tạo.

JSON Schema chuẩn:
\`\`\`json
{
  "schemaVersion": "levrn-review-v1",
  "subjectCode": "${subjectCode}",
  "subjectName": "${subjectName}",
  "config": {
    "subtitle": "Ôn thi Cuối khóa · ${subjectName}",
    "modules": {
      "handbook": true,
      "mcq": ${weights.mcq > 0},
      "essay": ${weights.essay > 0},
      "practice": ${weights.practice > 0},
      "mock": true
    },
    "weights": { "mcq": ${weights.mcq}, "essay": ${weights.essay}, "practice": ${weights.practice} },
    "decisionFramework": ${JSON.stringify(fw, null, 2)}
  },
  "content": {
    "chapters": [
      {
        "id": "c1",
        "code": "C1",
        "shortTitle": "Tên ngắn chương 1",
        "title": "Chương 1: Tên đầy đủ",
        "priority": "core",
        "examWeightPercent": 20,
        "examRole": "Vai trò trong đề thi",
        "summary": "Tóm tắt 2-3 câu cốt lõi của chương",
        "keyPoints": [
          { "heading": "Mục trọng tâm", "bullets": ["Ý 1", "Ý 2"], "slideRef": "C1 · tr.12", "isExamHot": true }
        ],
        "formulas": [
          { "label": "Tên công thức", "expression": "A = B x C", "note": "Giải thích biến" }
        ],
        "examTraps": ["Bẫy dễ nhầm trong đề thi"]
      }
    ],
    "comparisons": [
      {
        "id": "cmp-1",
        "code": "SS · 01",
        "title": "Khái niệm A vs Khái niệm B",
        "chapterIds": ["c1"],
        "isExamHot": true,
        "leftTitle": "Khái niệm A",
        "rightTitle": "Khái niệm B",
        "rows": [{ "criterion": "Tiêu chí", "left": "Nội dung A", "right": "Nội dung B" }],
        "takeaway": "Mẹo phân biệt nhanh"
      }
    ],
    "referenceTables": [
      {
        "id": "ref-1",
        "code": "TR · 01",
        "title": "Bảng phân loại / tra cứu nhanh",
        "chapterIds": ["c1"],
        "columns": [{ "key": "col1", "label": "Cột 1", "mono": true }, { "key": "col2", "label": "Cột 2" }],
        "rows": [{ "col1": "Mã", "col2": "Mô tả" }]
      }
    ],
    "referenceMatrices": [],
    "mcqs": [
      {
        "id": "mcq-c1-01",
        "code": "C1 · 01",
        "chapterId": "c1",
        "priority": "core",
        "sourceRef": "C1 · tr.15",
        "question": "Nội dung câu hỏi trắc nghiệm?",
        "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
        "correctIndex": 0,
        "explanation": "Giải thích ngắn gọn căn cứ theo bài giảng."
      }
    ],
    "essays": [
      {
        "id": "essay-01",
        "code": "TL · 01",
        "chapterId": "c1",
        "priority": "core",
        "title": "Tên ngắn đề tự luận",
        "prompt": "Đề bài tự luận 3-4 ý cụ thể?",
        "sourceRef": "C1",
        "totalPoints": 1.0,
        "keywords": ["Từ khóa 1", "Từ khóa 2"],
        "rubric": [
          {
            "id": "e1-p1",
            "partLabel": "Ý 1",
            "questionSubpart": "Khái niệm...",
            "points": 0.25,
            "keyBullets": ["Ý chính cần nêu"],
            "modelParagraph": "Đoạn trả lời mẫu súc tích."
          }
        ],
        "caseStudy": {
          "name": "Tên ví dụ thực tế",
          "context": "Bối cảnh ngắn",
          "actions": "Cách doanh nghiệp xử lý",
          "lesson": "Bài học liên hệ lý thuyết"
        }
      }
    ],
    "cases": [
      {
        "id": "case-01",
        "code": "CS · 01",
        "chapterId": "c1",
        "priority": "core",
        "title": "Tên tình huống doanh nghiệp",
        "sourceRef": "C1",
        "context": "Mô tả bối cảnh tình huống",
        "overallTakeaway": "Kết luận rút ra",
        "scenarios": [
          {
            "id": "sc-01",
            "code": "TH · 01",
            "title": "Vấn đề cụ thể",
            "description": "Chi tiết sự cố / bài toán",
            "primaryDecisionId": "${fw.decisions[0]?.id || "opt-a"}",
            "decisionExplanation": "Lập luận chọn phương án",
            "actionOptions": [
              { "id": "a1", "label": "Hành động đúng", "isCorrect": true, "feedback": "Lý do đúng" },
              { "id": "a2", "label": "Hành động sai", "isCorrect": false, "feedback": "Lý do sai" }
            ],
            "extraField1": "Dấu hiệu kích hoạt",
            "extraField2": "Phương án dự phòng"
          }
        ]
      }
    ],
    "quantDrills": [
      {
        "id": "quant-01",
        "code": "ĐT · 01",
        "chapterId": "c1",
        "kindLabel": "Định lượng",
        "title": "Tên bài tính toán",
        "sourceRef": "C1",
        "scenario": "Đề bài số liệu",
        "given": [{ "label": "Thông số A", "value": "100" }],
        "steps": [
          {
            "id": "st-1",
            "label": "Bước 1: Tính X",
            "unit": "triệu đ",
            "expected": 50,
            "tolerance": 0.5,
            "formulaHint": "X = A / 2",
            "explanation": "100 / 2 = 50 triệu đ"
          }
        ]
      }
    ],
    "mockExams": [
      {
        "id": "mock-01",
        "code": "ĐỀ · 01",
        "title": "Đề thi thử 01",
        "durationMinutes": 60,
        "focusSummary": "Tóm tắt cấu trúc đề",
        "mcqIds": ["mcq-c1-01"],
        "essayIds": ["essay-01"],
        "caseId": "case-01",
        "quantDrillId": "quant-01"
      }
    ]
  }
}
\`\`\``;
}
