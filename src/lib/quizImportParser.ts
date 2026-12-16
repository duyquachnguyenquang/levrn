import { TaskQuizQuestion } from "@/lib/types";

export interface QuizParseResult {
  questions: TaskQuizQuestion[];
  warnings: string[];
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function makeQuestionId(index: number): string {
  return `qq-${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

function letterToIndex(token: string): number {
  const clean = token.trim().toUpperCase().replace(/[^A-F0-9]/g, "");
  if (!clean) return -1;
  const letterIdx = OPTION_LETTERS.indexOf(clean[0]);
  if (letterIdx >= 0) return letterIdx;
  const num = parseInt(clean, 10);
  if (!isNaN(num) && num >= 1 && num <= 6) return num - 1;
  return -1;
}

/**
 * Phân tích văn bản dán vào thành danh sách câu hỏi trắc nghiệm.
 * Hỗ trợ:
 * - Câu 1: ... / 1. ... / 1) ... / Q1: ...
 * - A. ... / A) ... / *B. ... (đánh dấu * trước đáp án đúng)
 * - Đáp án: B / Answer: B / Key: B / ĐA: B
 * - Giải thích: ... / Explanation: ...
 */
export function parseQuizFromText(rawText: string): QuizParseResult {
  const warnings: string[] = [];
  const questions: TaskQuizQuestion[] = [];

  const normalized = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) {
    return { questions, warnings };
  }

  const lines = normalized.split("\n");
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  const questionStartRe = /^(?:câu\s*\d+|bài\s*\d+|q\d+|question\s*\d+|\d+)\s*[:.)\-]\s*/i;
  const optionLineRe = /^(\*?\s*)([A-Fa-f])\s*(\*?)\s*[.)\-:]\s+(.+)$/;
  const answerLineRe = /^(?:đáp\s*án|dap\s*an|đa|answer|key|correct)\s*[:=\-]\s*(.+)$/i;
  const explanationLineRe = /^(?:giải\s*thích|giai\s*thich|gt|explanation|note)\s*[:=\-]\s*(.+)$/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (currentBlock.length > 0) {
        blocks.push(currentBlock);
        currentBlock = [];
      }
      continue;
    }

    // Nếu gặp dòng bắt đầu câu hỏi mới trong khi block hiện tại đã có ít nhất 2 lựa chọn
    if (
      questionStartRe.test(line) &&
      currentBlock.some((l) => optionLineRe.test(l))
    ) {
      blocks.push(currentBlock);
      currentBlock = [line];
      continue;
    }

    currentBlock.push(line);
  }

  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  blocks.forEach((block, idx) => {
    const questionLines: string[] = [];
    const options: string[] = [];
    let correctIndex = -1;
    let explanationParts: string[] = [];
    let seenOption = false;
    let inExplanation = false;

    for (const line of block) {
      const expMatch = line.match(explanationLineRe);
      if (expMatch) {
        inExplanation = true;
        explanationParts.push(expMatch[1].trim());
        continue;
      }

      const ansMatch = line.match(answerLineRe);
      if (ansMatch) {
        inExplanation = false;
        const parsedIdx = letterToIndex(ansMatch[1]);
        if (parsedIdx >= 0) {
          correctIndex = parsedIdx;
        }
        continue;
      }

      const optMatch = line.match(optionLineRe);
      if (optMatch) {
        seenOption = true;
        inExplanation = false;
        const starBefore = optMatch[1].includes("*");
        const starAfter = optMatch[3].includes("*");
        const text = optMatch[4].trim();
        if (options.length < 6) {
          if (starBefore || starAfter) {
            correctIndex = options.length;
          }
          options.push(text);
        }
        continue;
      }

      if (inExplanation) {
        explanationParts.push(line);
      } else if (!seenOption) {
        const cleaned =
          questionLines.length === 0 ? line.replace(questionStartRe, "").trim() : line;
        if (cleaned) questionLines.push(cleaned);
      } else if (options.length > 0) {
        // Nối dòng dài thuộc lựa chọn trước đó
        options[options.length - 1] = `${options[options.length - 1]} ${line}`;
      }
    }

    const questionText = questionLines.join(" ").trim();
    if (!questionText) {
      warnings.push(`Khối #${idx + 1}: Không tìm thấy nội dung câu hỏi.`);
      return;
    }
    if (options.length < 2) {
      warnings.push(`Câu #${idx + 1} ("${questionText.slice(0, 40)}..."): Cần ít nhất 2 đáp án.`);
      return;
    }

    if (correctIndex < 0 || correctIndex >= options.length) {
      correctIndex = 0;
      warnings.push(
        `Câu #${idx + 1} ("${questionText.slice(0, 35)}..."): Chưa thấy đáp án đúng, tạm đặt là A.`
      );
    }

    questions.push({
      id: makeQuestionId(idx),
      question: questionText,
      options,
      correctIndex,
      explanation: explanationParts.join(" ").trim() || undefined,
    });
  });

  return { questions, warnings };
}

/**
 * Parse 1 dòng CSV chuẩn hỗ trợ dấu ngoặc kép
 */
function parseCsvLines(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  // Tự đoán dấu phân cách (phẩy hoặc chấm phẩy) từ dòng đầu
  const firstLine = text.split("\n")[0] || "";
  const delimiter =
    (firstLine.match(/;/g)?.length || 0) > (firstLine.match(/,/g)?.length || 0) ? ";" : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\n") {
        row.push(cell.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  return rows;
}

/**
 * Nhập danh sách câu hỏi từ file CSV
 * Cột chuẩn: question, option_a, option_b, option_c, option_d, answer, explanation
 */
export function parseQuizFromCSV(csvText: string): QuizParseResult {
  const warnings: string[] = [];
  const questions: TaskQuizQuestion[] = [];
  const rows = parseCsvLines(csvText);

  if (rows.length === 0) {
    return { questions, warnings: ["File CSV trống."] };
  }

  // Kiểm tra dòng đầu có phải header không
  const headerLower = rows[0].map((c) => c.toLowerCase().trim());
  const hasHeader =
    headerLower.some((h) => h.includes("question") || h.includes("câu hỏi") || h.includes("cau hoi")) ||
    headerLower.some((h) => h === "a" || h.includes("option_a"));

  const dataRows = hasHeader ? rows.slice(1) : rows;

  // Xác định chỉ số cột
  const findCol = (patterns: string[], fallback: number) => {
    if (!hasHeader) return fallback;
    const found = headerLower.findIndex((h) => patterns.some((p) => h === p || h.includes(p)));
    return found >= 0 ? found : fallback;
  };

  const qCol = findCol(["question", "câu hỏi", "cau hoi", "nội dung"], 0);
  const aCol = findCol(["option_a", "option a", "đáp án a", "dap an a", "a"], 1);
  const bCol = findCol(["option_b", "option b", "đáp án b", "dap an b", "b"], 2);
  const cCol = findCol(["option_c", "option c", "đáp án c", "dap an c", "c"], 3);
  const dCol = findCol(["option_d", "option d", "đáp án d", "dap an d", "d"], 4);
  const ansCol = findCol(["answer", "correct", "đáp án đúng", "đáp án", "dap an", "key"], 5);
  const expCol = findCol(["explanation", "giải thích", "giai thich", "note"], 6);

  dataRows.forEach((cols, idx) => {
    const qText = (cols[qCol] || "").trim();
    if (!qText) return;

    const options = [cols[aCol], cols[bCol], cols[cCol], cols[dCol]]
      .map((s) => (s || "").trim())
      .filter((s) => s.length > 0);

    if (options.length < 2) {
      warnings.push(`Dòng ${idx + (hasHeader ? 2 : 1)}: Cần ít nhất 2 lựa chọn A và B.`);
      return;
    }

    let correctIndex = letterToIndex(cols[ansCol] || "");
    if (correctIndex < 0 || correctIndex >= options.length) {
      correctIndex = 0;
      warnings.push(`Dòng ${idx + (hasHeader ? 2 : 1)}: Không nhận diện được cột đáp án, tạm đặt là A.`);
    }

    const explanation = (cols[expCol] || "").trim() || undefined;

    questions.push({
      id: makeQuestionId(idx),
      question: qText,
      options,
      correctIndex,
      explanation,
    });
  });

  return { questions, warnings };
}

/**
 * Nhập danh sách câu hỏi từ file JSON
 */
export function parseQuizFromJSON(jsonText: string): QuizParseResult {
  const warnings: string[] = [];
  const questions: TaskQuizQuestion[] = [];

  try {
    const parsed = JSON.parse(jsonText);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.questions)
      ? parsed.questions
      : null;

    if (!list) {
      return { questions, warnings: ["JSON phải là một mảng câu hỏi hoặc đối tượng chứa mảng 'questions'."] };
    }

    list.forEach((item: any, idx: number) => {
      const qText = String(item?.question || item?.title || "").trim();
      const rawOptions = Array.isArray(item?.options)
        ? item.options.map((o: any) => String(o || "").trim()).filter(Boolean)
        : [item?.a, item?.b, item?.c, item?.d]
            .map((o: any) => String(o || "").trim())
            .filter(Boolean);

      if (!qText || rawOptions.length < 2) {
        warnings.push(`Mục #${idx + 1}: Thiếu nội dung câu hỏi hoặc ít hơn 2 đáp án.`);
        return;
      }

      let correctIndex =
        typeof item?.correctIndex === "number"
          ? item.correctIndex
          : letterToIndex(String(item?.answer ?? item?.correct ?? ""));

      if (correctIndex < 0 || correctIndex >= rawOptions.length) {
        correctIndex = 0;
        warnings.push(`Mục #${idx + 1}: Không rõ đáp án đúng, tạm đặt là A.`);
      }

      questions.push({
        id: makeQuestionId(idx),
        question: qText,
        options: rawOptions.slice(0, 6),
        correctIndex,
        explanation: item?.explanation ? String(item.explanation).trim() : undefined,
      });
    });

    return { questions, warnings };
  } catch (err: any) {
    return {
      questions: [],
      warnings: [`JSON không hợp lệ: ${err?.message || "Lỗi cú pháp"}`],
    };
  }
}

export const SAMPLE_TEXT_TEMPLATE = `Câu 1: Chuỗi cung ứng (Supply Chain) bao gồm những thành phần cốt lõi nào?
A. Chỉ nhà sản xuất và khách hàng cuối cùng
*B. Nhà cung cấp, nhà sản xuất, kho vận, nhà phân phối và khách hàng
C. Chỉ bộ phận mua hàng và bán hàng nội bộ
D. Chỉ các đơn vị vận tải đường bộ
Giải thích: Chuỗi cung ứng là mạng lưới liên kết từ nguồn cung nguyên liệu đầu vào cho tới khách hàng cuối cùng.

Câu 2: Phương pháp EOQ (Economic Order Quantity) dùng để tối ưu hóa yếu tố nào?
A. Số lượng nhân sự kho
B. Thời gian vận chuyển quốc tế
C. Tổng chi phí đặt hàng và chi phí lưu kho
D. Giá bán lẻ sản phẩm
Đáp án: C
Giải thích: EOQ tìm lượng đặt hàng tối ưu nhằm cực tiểu hóa tổng chi phí đặt hàng và chi phí tồn trữ.`;

export const SAMPLE_CSV_TEMPLATE = `question,option_a,option_b,option_c,option_d,answer,explanation
"Chuỗi cung ứng bao gồm những thành phần nào?","Chỉ nhà sản xuất","Nhà cung cấp, sản xuất, phân phối và khách hàng","Chỉ kho bãi","Chỉ bán lẻ","B","Chuỗi cung ứng kết nối toàn bộ dòng vật chất và thông tin từ đầu vào đến khách hàng."
"EOQ giúp tối ưu yếu tố nào?","Chi phí marketing","Số lượng nhân sự","Tổng chi phí đặt hàng và lưu kho","Doanh thu quý","C","EOQ cân bằng giữa chi phí đặt hàng và chi phí tồn trữ."`;

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  [
    {
      question: "Chuỗi cung ứng bao gồm những thành phần nào?",
      options: [
        "Chỉ nhà sản xuất",
        "Nhà cung cấp, sản xuất, phân phối và khách hàng",
        "Chỉ kho bãi",
        "Chỉ bán lẻ",
      ],
      correctIndex: 1,
      explanation: "Chuỗi cung ứng kết nối toàn bộ dòng vật chất và thông tin.",
    },
  ],
  null,
  2
);
