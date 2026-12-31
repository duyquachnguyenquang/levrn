import type { ChapterMeta, StrategyId } from './rmaTypes';

export const STRATEGY_META: Record<
  StrategyId,
  {
    id: StrategyId;
    name: string;
    enName: string;
    shortDesc: string;
    whenToUse: string;
    typicalZones: string;
    examples: string[];
  }
> = {
  avoid: {
    id: 'avoid',
    name: 'Tránh rủi ro',
    enName: 'Avoid / Terminate',
    shortDesc: 'Loại bỏ hoàn toàn nguyên nhân phát sinh hoặc thay đổi kế hoạch để rủi ro không còn khả năng xảy ra.',
    whenToUse: 'Rủi ro nằm vùng Đỏ (rất cao/thảm họa), tác động sống còn hoặc chi phí giảm thiểu quá cao, không khả thi.',
    typicalZones: 'Vùng Đỏ (16–25)',
    examples: [
      'Đổi tuyến vận tải tránh khu vực xung đột vũ trang hoặc cướp biển',
      'Ngừng hợp tác với nhà cung cấp có lịch sử vi phạm chất lượng/phá sản nghiêm trọng',
      'Không vận chuyển thực phẩm tươi sống/đông lạnh bằng tàu hỏa thiếu khoang lạnh',
    ],
  },
  mitigate: {
    id: 'mitigate',
    name: 'Giảm thiểu rủi ro',
    enName: 'Mitigate / Treat',
    shortDesc: 'Chiến lược phổ biến nhất: hành động chủ động để giảm Xác suất xảy ra hoặc giảm Mức độ thiệt hại khi sự cố nổ ra.',
    whenToUse: 'Rủi ro vùng Cao/Trung bình (Đỏ–Vàng) không thể bỏ hoạt động kinh doanh nhưng có thể kiểm soát được bằng kỹ thuật/quy trình.',
    typicalZones: 'Vùng Đỏ – Vàng (6–25)',
    examples: [
      'Giảm xác suất: bảo dưỡng xe định kỳ, đào tạo tài xế, cấm hút thuốc trong kho, đa dạng hóa nhà cung cấp',
      'Giảm mức độ ảnh hưởng: lắp hệ thống Sprinkler, chia ngăn chống cháy, bao bì xốp chống sốc, gắn GPS giám sát',
    ],
  },
  transfer: {
    id: 'transfer',
    name: 'Chuyển giao rủi ro',
    enName: 'Transfer / Share',
    shortDesc: 'Chuyển gánh nặng tài chính của tổn thất sang bên thứ ba (không chuyển được bản thân sự cố vận hành hay uy tín).',
    whenToUse: 'Rủi ro có mức độ thiệt hại tài chính lớn nhưng xác suất xảy ra thấp đến trung bình.',
    typicalZones: 'Vùng Vàng – Cao (6–15)',
    examples: [
      'Mua bảo hiểm hàng hóa vận tải biển/hàng không, bảo hiểm cháy nổ kho bãi',
      'Thuê ngoài dịch vụ logistics chuyên nghiệp (3PL/4PL) cho chặng vận chuyển phức tạp',
      'Đưa điều khoản phạt chậm giao, bồi thường hư hỏng vào hợp đồng dịch vụ',
    ],
  },
  accept: {
    id: 'accept',
    name: 'Chấp nhận rủi ro',
    enName: 'Accept / Tolerate',
    shortDesc: 'Không can thiệp phòng ngừa tốn kém vì thiệt hại nhỏ hoặc chi phí xử lý lớn hơn lợi ích mang lại. Gồm Chủ động và Bị động.',
    whenToUse: 'Rủi ro vùng Xanh (1–5) hoặc chi phí giảm thiểu cao hơn giá trị tổn thất kỳ vọng (CBA âm).',
    typicalZones: 'Vùng Xanh (1–5)',
    examples: [
      'Chấp nhận bị động: không làm gì khi tắc đường nhỏ làm trễ 1–2 giờ không bị phạt',
      'Chấp nhận chủ động: trích lập quỹ dự phòng tài chính và viết sẵn kế hoạch dự phòng (Contingency Plan)',
    ],
  },
};

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'c1',
    code: 'C1',
    shortTitle: 'Tổng quan QTRR',
    title: 'Tổng quan về Quản trị rủi ro trong Logistics',
    fileSource: '261006-rma-c01-bai-giang.pdf',
    pageCount: 40,
    priority: 'foundation',
    examWeightPercent: 10,
    examRole: 'Nền tảng lý thuyết, định nghĩa mở đầu câu tự luận và trắc nghiệm chuẩn mực quốc tế',
    summary:
      'Đặt nền tảng khái niệm rủi ro và SCRM, so sánh quan điểm truyền thống với hiện đại, phân loại nguồn gốc rủi ro, đối chiếu ISO 31000 / COSO ERM / Basel II-III và phân tích tính phục hồi (Resilience) qua Brexit và COVID-19.',
    keyPoints: [
      {
        heading: 'Khái niệm & 2 quan điểm về rủi ro',
        slideRef: 'C1 · Tr. 3–7',
        isExamHot: true,
        bullets: [
          'Quan điểm truyền thống: rủi ro chỉ mang nghĩa tiêu cực (tổn thất, thiệt hại, tai nạn).',
          'Quan điểm hiện đại: rủi ro là sự không chắc chắn — có thể tạo tổn thất nhưng đồng thời mở ra cơ hội và lợi thế nếu quản trị tốt.',
          'Đặc điểm rủi ro logistics: tính không chắc chắn, đa dạng nguồn gốc (nội bộ/bên ngoài), tác động đa chiều (tài chính, vận hành, uy tín), tính bất định–phức tạp, khó dự đoán hoàn toàn và khả năng lan truyền dây chuyền.',
        ],
      },
      {
        heading: 'Nguồn gốc & Phân loại rủi ro',
        slideRef: 'C1 · Tr. 8–18',
        bullets: [
          'Theo nguồn gốc: Nội bộ (vận hành, quản lý, thông tin, nhân sự) vs Bên ngoài (thiên tai, kinh tế–chính trị, xã hội, pháp lý, đối tác/nhà cung cấp).',
          'Theo mức độ tác động: 4 cấp — Thảm họa, Cao, Trung bình, Thấp.',
          'Theo 4 nhóm đặc thù logistics: Kho bãi, Chuỗi cung ứng, Công nghệ và Vận chuyển.',
        ],
      },
      {
        heading: 'Chuẩn mực quốc tế: ISO 31000, COSO ERM, Basel II/III',
        slideRef: 'C1 · Tr. 19–25',
        isExamHot: true,
        bullets: [
          'ISO 31000 (cập nhật 2018 so với 2009): chuẩn mực toàn cầu, nhấn mạnh tích hợp QTRR vào quản trị và ra quyết định ở mọi cấp, linh hoạt áp dụng cho mọi ngành.',
          'COSO ERM (2017 so với 2004): gắn QTRR trực tiếp với Chiến lược và Hiệu suất doanh nghiệp (5 thành phần, 20 nguyên tắc).',
          'Basel II / III: trọng tâm ngành tài chính–ngân hàng, yêu cầu tỷ lệ an toàn vốn, quản trị thanh khoản (LCR, NSFR) và minh bạch báo cáo.',
        ],
      },
      {
        heading: '4 yếu tố tạo rủi ro & 4 vai trò cốt lõi (Tự học)',
        slideRef: 'C1 · Tr. 26–39',
        bullets: [
          '4 yếu tố chính: Biến động thị trường (25% tăng chi phí, 40% giảm lợi nhuận, 60% ảnh hưởng KH, 15% mất KH), Tăng giá nguyên/nhiên liệu, Pháp lý–chính trị (Brexit làm tăng 20–30% chi phí vận hành), Thiên tai–dịch bệnh (COVID-19: 70% doanh nghiệp gián đoạn, 45% tăng cước, 60% đổi nhu cầu, 30% đầu tư công nghệ).',
          'Tính phục hồi (Resilience) gồm 4 giai đoạn: Chuẩn bị → Ứng phó → Phục hồi → Học hỏi.',
          'Nâng cao năng lực cạnh tranh qua 3PL/4PL, TMS/WMS/CRM, AI/Big Data (ví dụ: Viettel Post số hóa quản lý vận đơn và tuyến giao).',
        ],
      },
    ],
    formulas: [
      {
        label: 'Chu trình phục hồi (Resilience)',
        expression: 'Chuẩn bị → Ứng phó → Phục hồi → Học hỏi',
        note: 'Dùng làm ý kết cho các câu tự luận về vai trò QTRR trong chuỗi cung ứng.',
      },
    ],
    examTraps: [
      'Nhầm rằng quan điểm hiện đại loại bỏ hoàn toàn rủi ro: thực tế chỉ quản trị sự không chắc chắn để giảm thiệt hại và nắm cơ hội.',
      'Nhầm phạm vi áp dụng của Basel II/III với ISO 31000: Basel chuyên cho tài chính–ngân hàng (LCR/NSFR), còn ISO 31000 áp dụng đa ngành bao gồm logistics.',
    ],
  },
  {
    id: 'c2',
    code: 'C2',
    shortTitle: 'Nhận diện rủi ro',
    title: 'Nhận diện rủi ro trong Logistics & Công cụ phân tích',
    fileSource: '261215-rma-c02-bai-giang-01/02/03.pdf',
    pageCount: 138,
    priority: 'foundation',
    examWeightPercent: 10,
    examRole: 'Nguồn câu trắc nghiệm phân biệt phương pháp nhận diện (FTA/ETA/FMEA/Bow-Tie/CLD/Delphi) và case doanh nghiệp',
    summary:
      'Bao gồm lý thuyết rủi ro (Knight, Willett), 7 phương pháp nhận diện nâng cao, sơ đồ chuỗi cung ứng (Samsung, Coca-Cola, Nike, Vinamilk, VinFast), Risk Checklist 7 cột, biểu đồ Bow-Tie và DFMEA/PFMEA.',
    keyPoints: [
      {
        heading: '7 phương pháp nhận diện nâng cao',
        slideRef: 'C2-01 · Tr. 22–59',
        isExamHot: true,
        bullets: [
          'Phân tích kịch bản (Scenario Analysis): xây dựng Best – Base – Worst và câu hỏi What-if (case công ty thiết bị y tế chuyển đường sắt châu Âu khi đóng cảng TQ; FMCG rút phục hồi từ 10 ngày xuống 48 giờ).',
          'Mô phỏng Black Swan: 3 yếu tố — hiếm gặp, khó dự đoán, tác động cực lớn (COVID-19, khủng hoảng 2008).',
          'FTA (từ trên xuống tìm nguyên nhân gốc) vs ETA (từ 1 sự kiện khởi phát vẽ chuỗi hệ quả) vs FMEA (tính RPN = O × S × D).',
          'Causal Loop (CLD): vòng khuếch đại (Reinforcing) và vòng cân bằng (Balancing), tìm điểm đòn bẩy (Leverage points).',
          'Big Data & Predictive Analytics: Descriptive (đã xảy ra) → Diagnostic (tại sao) → Predictive (sẽ xảy ra); giúp giảm 25% chi phí lưu kho và tăng 15% độ chính xác giao hàng.',
          'Dynamic Risk Mapping & Heat Map: giám sát thời gian thực với KPI MTTD và time-to-response (giảm 60% thời gian phát hiện).',
          'Delphi & Bayesian Elicitation: đồng thuận ẩn danh 3 nhóm (người ra quyết định, điều phối viên, chuyên gia), tránh áp đảo tâm lý nhưng mang tính chủ quan.',
        ],
      },
      {
        heading: 'Sơ đồ luồng chuỗi cung ứng & Risk Checklist',
        slideRef: 'C2-02 · Tr. 2–27',
        bullets: [
          '5 mắt xích: Nhà cung cấp → Nhà máy → Kho bãi → Cửa hàng/Phân phối → Khách hàng.',
          '5 case chuỗi cung ứng thực tế: Samsung (đa tầng, tự chủ chip), Coca-Cola (đóng chai địa phương), Nike (thuê ngoài >190 NCC & chuyển đổi xanh), Vinamilk (chuỗi khép kín + IoT & Blockchain), VinFast (tích hợp 4.0).',
          'Risk Checklist chuẩn gồm 7 cột, phân 5 nhóm (Vận hành, Tài chính, Pháp lý, Công nghệ/ERP, Thiên tai).',
        ],
      },
      {
        heading: 'Biểu đồ Bow-Tie & Quy tắc rào cản',
        slideRef: 'C2-03 · Tr. 1–28',
        isExamHot: true,
        bullets: [
          'Cấu trúc: Trung tâm là Sự kiện hàng đầu (Top Event — mất kiểm soát mối nguy); Trái là Mối đe dọa (Threats) + Rào cản phòng ngừa (LHS); Phải là Hậu quả PAER (Con người, Tài sản, Môi trường, Danh tiếng) + Rào cản giảm thiểu/phục hồi (RHS).',
          'Quy tắc vàng: bản thân hoạt động KHÔNG phải mối nguy (xăng dầu là mối nguy, bốc dỡ là hoạt động).',
          '3 tiêu chí của rào cản hợp lệ: Hiệu quả, Độc lập và Có thể kiểm tra được.',
          'Không dùng các cụm chung chung như "lỗi con người" hay "thiếu đào tạo" làm Yếu tố leo thang (Escalation factor).',
        ],
      },
      {
        heading: 'FMEA (DFMEA vs PFMEA)',
        slideRef: 'C2-03 · Tr. 29–49',
        isExamHot: true,
        bullets: [
          'Phân biệt Failure mode (cơ chế/nguyên nhân lỗi tiềm ẩn) vs Defect (phế phẩm đã phát sinh).',
          'Lợi thế lớn nhất của FMEA là tính kịp thời (phòng ngừa từ giai đoạn thiết kế/quy trình trước khi ra thị trường).',
          'DFMEA (Thiết kế: vật liệu, hình học, dung sai) vs PFMEA (Quy trình sản xuất/vận hành).',
          'Quy trình Bước 0 (Chuẩn bị) + 5 bước: Cấu trúc → Chức năng → Kiểu lỗi → Đánh giá RPN/Hành động → Tối ưu hóa.',
        ],
      },
    ],
    formulas: [
      {
        label: 'Chỉ số ưu tiên rủi ro FMEA (RPN)',
        expression: 'RPN = Occurrence (O) × Severity (S) × Detection (D)',
        note: 'Mỗi tham số thường chấm 1–10; RPN càng cao càng phải ưu tiên xử lý trước.',
      },
    ],
    examTraps: [
      'Nhầm lẫn chiều phân tích giữa FTA (từ hậu quả dò ngược nguyên nhân) và ETA (từ sự kiện khởi đầu suy ra chuỗi hậu quả).',
      'Trong Bow-Tie, chọn "bốc dỡ xăng dầu" làm mối nguy là sai — "xăng dầu dễ cháy" mới là mối nguy.',
      'Nhầm Predictive Analytics (dự báo tương lai) với Diagnostic Analytics (giải thích nguyên nhân quá khứ).',
    ],
  },
  {
    id: 'c3',
    code: 'C3',
    shortTitle: 'Đánh giá & Ma trận 5×5',
    title: 'Đánh giá và Phân tích rủi ro trong Logistics',
    fileSource: '261215-rma-c03-bai-giang.pdf',
    pageCount: 26,
    priority: 'foundation',
    examWeightPercent: 10,
    examRole: 'Cầu nối trực tiếp vào Bài tập 40%: chấm Xác suất × Ảnh hưởng trên Ma trận 5×5 trước khi chọn 4 chiến lược',
    summary:
      'Xây dựng thang đo định tính & định lượng cho Xác suất (1–5) và Mức độ ảnh hưởng (1–5), Ma trận rủi ro 5×5 (1–25), 5 trục tính chất rủi ro và phân tích Case Logistics ABC.',
    keyPoints: [
      {
        heading: 'Xác suất xảy ra (Likelihood — Thang 1 đến 5)',
        slideRef: 'C3 · Tr. 3–10',
        bullets: [
          'Định tính 5 bậc: 1 Rất thấp (~1 lần/10 năm) · 2 Thấp · 3 Trung bình · 4 Cao · 5 Rất cao (gần như chắc chắn).',
          'Định lượng: Tần suất lịch sử (Frequency), phân phối xác suất (Poisson, Normal, Binomial) và mô phỏng Monte Carlo.',
          '5 yếu tố ảnh hưởng xác suất: độ phức tạp chuỗi, chất lượng hạ tầng/thiết bị, trình độ nhân sự, biến động môi trường, mức độ phụ thuộc đối tác.',
        ],
      },
      {
        heading: 'Mức độ ảnh hưởng (Impact — Thang 1 đến 5) & 5 khía cạnh',
        slideRef: 'C3 · Tr. 11–18',
        isExamHot: true,
        bullets: [
          '5 khía cạnh tác động: Tài chính, Vận hành, Uy tín & Khách hàng, Pháp lý, An toàn & Môi trường.',
          'Thang 1–5: 1 Không đáng kể → 2 Nhỏ → 3 Trung bình → 4 Nghiêm trọng → 5 Rất nghiêm trọng / Thảm họa.',
        ],
      },
      {
        heading: 'Ma trận rủi ro 5×5 & Ngưỡng xếp loại',
        slideRef: 'C3 · Tr. 22–24',
        isExamHot: true,
        bullets: [
          'Điểm 1–5 (Thấp — Vùng Xanh): theo dõi, chấp nhận rủi ro.',
          'Điểm 6–10 (Trung bình — Vùng Vàng nhạt): lập kế hoạch giảm thiểu hoặc chuyển giao.',
          'Điểm 11–15 (Cao — Vùng Cam/Vàng đậm): ưu tiên giảm thiểu mạnh hoặc chuyển giao kèm dự phòng.',
          'Điểm 16–25 (Rất cao — Vùng Đỏ): xử lý khẩn cấp, ưu tiên Tránh hoặc Giảm thiểu triệt để.',
        ],
      },
      {
        heading: '5 trục tính chất rủi ro & Case Logistics ABC',
        slideRef: 'C3 · Tr. 19–26',
        bullets: [
          '5 trục phân loại: Kiểm soát được vs Không kiểm soát được · Nội bộ vs Bên ngoài · Thuần túy (Pure) vs Suy đoán (Speculative) · Ngắn hạn vs Dài hạn · Cục bộ (Local) vs Hệ thống (Systemic).',
          'Case Công ty A – Logistics ABC (5 sự cố): tàu trễ 3 ngày có điều khoản phạt; container lạnh mất điện 5h hỏng 10% hàng; lỗi WMS 1 ngày; giá nhiên liệu tăng 15%; hải quan đổi quy định lưu cảng 2 ngày.',
        ],
      },
    ],
    formulas: [
      {
        label: 'Mức độ rủi ro (Ma trận 5×5)',
        expression: 'Điểm rủi ro = Xác suất (1–5) × Mức độ ảnh hưởng (1–5)',
        note: 'Ngưỡng chuẩn slide C3 tr.23: 1–5 Thấp | 6–10 Trung bình | 11–15 Cao | 16–25 Rất cao.',
      },
      {
        label: 'Tổng thiệt hại định lượng/năm',
        expression: 'Tổng thiệt hại = Giá trị tổn thất trung bình × Số lần xảy ra / năm',
        note: 'Cơ sở định lượng giá trị thiệt hại kỳ vọng trước khi so sánh chi phí phòng ngừa ở Chương 4.',
      },
    ],
    examTraps: [
      'Nhầm ngưỡng xếp loại Ma trận 5×5: trong slide C3, mốc 1–5 là Thấp, 6–10 là Trung bình, 11–15 là Cao và 16–25 là Rất cao.',
      'Chỉ xét thiệt hại tiền trực tiếp mà bỏ sót 4 khía cạnh tác động khác (vận hành, uy tín KH, pháp lý, an toàn–môi trường).',
    ],
  },
  {
    id: 'c4',
    code: 'C4',
    shortTitle: 'Chiến lược QTRR',
    title: 'Xây dựng Chiến lược Quản trị rủi ro trong Logistics',
    fileSource: '261215-rma-c04-bai-giang.pdf',
    pageCount: 28,
    priority: 'core',
    examWeightPercent: 25,
    examRole: 'TRỌNG TÂM SỐ 1 cho 40% Bài tập phân tích 4 chiến lược + tính EMV/CBA + Contingency/BCP',
    summary:
      'Chương xương sống của bài tập phân tích 40%: 4 chiến lược đối phó rủi ro (Tránh, Giảm thiểu, Chuyển giao, Chấp nhận), ánh xạ vùng ma trận, tính CBA/EMV, phân biệt Contingency Plan vs BCP, RTO/RPO và Workshop Gốm sứ An Bình.',
    keyPoints: [
      {
        heading: '4 chiến lược đối phó rủi ro cốt lõi',
        slideRef: 'C4 · Tr. 3–13',
        isExamHot: true,
        bullets: [
          'Tránh (Avoid/Terminate): loại bỏ hoàn toàn nguyên nhân/hoạt động; dùng cho vùng Đỏ tác động thảm họa hoặc chi phí xử lý bất khả thi.',
          'Giảm thiểu (Mitigate/Treat): phổ biến nhất; tách rõ 2 nhánh — Giảm Xác suất (tác động nguyên nhân gốc) và Giảm Mức độ ảnh hưởng (hạn chế tổn thất khi đã xảy ra).',
          'Chuyển giao (Transfer/Share): chuyển gánh nặng TÀI CHÍNH sang bên thứ ba qua Bảo hiểm, Thuê ngoài (3PL) hoặc Hợp đồng — lưu ý KHÔNG chuyển được rủi ro uy tín/gián đoạn thực tế.',
          'Chấp nhận (Accept/Tolerate): dùng cho vùng Xanh hoặc khi chi phí xử lý > lợi ích; chia 2 loại: Bị động (không làm gì) vs Chủ động (lập quỹ dự phòng + Contingency Plan).',
        ],
      },
      {
        heading: 'Phân tích Chi phí – Lợi ích (CBA) & EMV',
        slideRef: 'C4 · Tr. 14–17',
        isExamHot: true,
        bullets: [
          'Bài mẫu chuẩn GPS 10 xe tải: giá trị 1,5 tỷ/xe, mất trộm 10%/năm → EMV trước = 150 triệu/năm. Lắp GPS tốn 100 triệu/năm (10tr×10 xe) giảm tỷ lệ còn 1% → EMV sau = 15 triệu/năm → Lợi ích = 135 triệu > Chi phí 100 triệu → Nên đầu tư.',
          'Thứ tự phân bổ nguồn lực 3 mức: (1) Bắt buộc xử lý Vùng Đỏ trước → (2) Ưu tiên các biện pháp có tỷ số Lợi ích/Chi phí cao nhất → (3) Vùng Xanh chấp nhận để tiết kiệm ngân sách.',
        ],
      },
      {
        heading: 'Contingency Plan vs BCP & RTO / RPO',
        slideRef: 'C4 · Tr. 18–23',
        isExamHot: true,
        bullets: [
          'Contingency Plan (Kế hoạch dự phòng): hành động tức thời theo cấu trúc "Nếu X xảy ra → làm Y" cho một sự cố cụ thể.',
          'BCP (Kế hoạch kinh doanh liên tục): chiến lược tổng thể duy trì các chức năng thiết yếu của doanh nghiệp trong và sau thảm họa lớn.',
          '4 thành phần bắt buộc của kịch bản ứng phó: Sự cố tiềm tàng · Các bước hành động · Vai trò & trách nhiệm · Ngưỡng kích hoạt (Trigger).',
          'RTO (Recovery Time Objective): thời gian tối đa cho phép khôi phục hoạt động (VD: 1 giờ). RPO (Recovery Point Objective): lượng dữ liệu tối đa chấp nhận mất / chu kỳ sao lưu (VD: 15 phút).',
        ],
      },
      {
        heading: 'Workshop chuẩn: Công ty Gốm sứ An Bình',
        slideRef: 'C4 · Tr. 24–28',
        isExamHot: true,
        bullets: [
          'RR1 (Vùng Đỏ): Phụ thuộc duy nhất 1 mỏ đất sét → Chiến lược: Tránh (tìm/ký thêm mỏ thay thế) + Giảm thiểu (tồn kho an toàn nguyên liệu).',
          'RR2 (Vùng Vàng): Vỡ hỏng 10% khi vận chuyển → Chiến lược: Giảm thiểu (đóng gói chèn xốp, quy chuẩn xếp dỡ) + Chuyển giao (mua bảo hiểm hàng dễ vỡ / thuê 3PL) + Kế hoạch dự phòng 3 mốc (2 giờ đầu / Ngày đầu / Tuần đầu) với Trigger lô >500 triệu vỡ >50%.',
          'RR3 (Vùng Xanh): Trễ 1–2 ngày do tắc đường nhỏ → Chiến lược: Chấp nhận (thông báo chủ động khách hàng, không đầu tư giải pháp tốn kém).',
        ],
      },
    ],
    formulas: [
      {
        label: 'Giá trị tiền tệ kỳ vọng (EMV)',
        expression: 'EMV = Xác suất xảy ra (%) × Giá trị thiệt hại',
        note: 'Với đội xe nhiều chiếc, chú ý tính tổng thiệt hại kỳ vọng trên toàn bộ đội xe/lô hàng.',
      },
      {
        label: 'Lợi ích của biện pháp giảm thiểu (CBA)',
        expression: 'Lợi ích = EMV trước − EMV sau  |  Đầu tư khi: Lợi ích > Chi phí',
        note: 'Lợi ích ròng = (EMV trước − EMV sau) − Chi phí đầu tư.',
      },
    ],
    examTraps: [
      'Nói rằng Chuyển giao rủi ro giúp doanh nghiệp "hết hẳn rủi ro": SAI — chỉ chuyển gánh nặng tài chính, doanh nghiệp vẫn chịu chậm đơn và ảnh hưởng uy tín.',
      'Nhầm lẫn giữa RTO (thời gian downtime tối đa) và RPO (khoảng dữ liệu mất tối đa tính ngược từ điểm sao lưu gần nhất).',
      'Quên nêu "Ngưỡng kích hoạt (Trigger)" khi lập Kế hoạch dự phòng trong bài tập 40%.',
    ],
  },
  {
    id: 'c5',
    code: 'C5',
    shortTitle: 'Rủi ro Vận tải',
    title: 'Quản trị rủi ro trong Vận tải (Hàng hải, Hàng không, Bộ, Sắt)',
    fileSource: '261215-rma-c05-bai-giang.pdf',
    pageCount: 62,
    priority: 'core',
    examWeightPercent: 25,
    examRole: 'TRỌNG TÂM CAO cho cả Trắc nghiệm (chi tiết luật hàng hải/bảo hiểm), Tự luận và Bài tập phân tích vận tải',
    summary:
      'Phân biệt Rủi ro – Hiểm họa (Peril) – Nguy cơ (Hazard), quy trình QTRR 6 bước, chuyên sâu rủi ro Hàng hải (tai nạn biển, đâm va Trách nhiệm đơn, 4 nhóm bảo hiểm), Hàng không, Đường bộ và Đường sắt.',
    keyPoints: [
      {
        heading: 'Khái quát rủi ro & Quy trình QTRR 6 bước',
        slideRef: 'C5 · Tr. 3–13',
        isExamHot: true,
        bullets: [
          'Phân biệt 3 khái niệm: Rủi ro (biến cố bất ngờ gây tổn thất) vs Hiểm họa / Peril (nguyên nhân chính gây tổn thất, VD: hỏa hoạn) vs Nguy cơ / Hazard (nhân tố làm tăng/giảm mức tổn thất, VD: kho nằm sát xưởng hóa chất).',
          'Rủi ro thuần túy (chỉ có lỗ hoặc không đổi) vs Rủi ro đầu cơ (3 kết cục: lỗ, lãi, hoặc không đổi).',
          'Quy trình 6 bước: (1) Xác định phạm vi → (2) Nhận dạng → (3) Đánh giá (xác suất & hậu quả) → (4) Chọn 4 giải pháp (Tránh / Giảm thiểu / Kiềm chế-Chấp nhận / Chuyển giao) → (5) Lập & triển khai kế hoạch → (6) Kiểm soát & đánh giá.',
        ],
      },
      {
        heading: 'Rủi ro Hàng hải — Thiên tai & Tai nạn bất ngờ trên biển',
        slideRef: 'C5 · Tr. 14–33',
        isExamHot: true,
        bullets: [
          'Thiên tai: Thời tiết khắc nghiệt (bão gió từ cấp 8 trở lên), động đất/núi lửa, sét đánh, sóng thần.',
          'Mắc cạn (Stranding): tàu chạm đáy/đá ngầm không tự thoát được, PHẢI có ngoại lực kéo → thuộc rủi ro chính bảo hiểm. Nằm cạn (Grounding): chạm đáy do thủy triều rút, chờ nước lên tự nổi → không coi là mắc cạn bất ngờ.',
          'Chìm đắm (Sinking): toàn bộ phần nổi của tàu chìm dưới mặt nước (ngoại lệ hàng gỗ diêm, thùng rỗng nổi trên mặt nước).',
          'Đâm va (Collision): phân biệt Rủi ro đâm va vs Trách nhiệm đâm va; 3 tình huống (2 tàu không lỗi / 1 bên lỗi 100% / 2 bên cùng lỗi áp dụng Trách nhiệm đơn — Single Liability).',
          'Mất tích (Missing): Luật Pháp (6 tháng tuyến thường / 1 năm tuyến xa); Luật Anh (gấp 3 thời gian hành trình, tối thiểu 3 tháng, thời chiến 6 tháng); Luật Hàng hải 1906 điều 58 coi là tổn thất toàn bộ thực tế.',
          'Vứt hàng xuống biển (Jettison): tự nguyện theo lệnh thuyền trưởng nhằm cứu tàu/hàng (không BH nếu vứt do bản chất hàng như thịt thối) vs Sóng cuốn (Washing Overboard): sóng đánh rơi hàng trên boong.',
        ],
      },
      {
        heading: '4 nhóm rủi ro theo nghiệp vụ Bảo hiểm Hàng hải',
        slideRef: 'C5 · Tr. 34–38',
        isExamHot: true,
        bullets: [
          '(1) Rủi ro chính được bảo hiểm: mắc cạn, chìm đắm, cháy nổ, đâm va (và mất tích/vứt hàng).',
          '(2) Rủi ro phụ có thể mua thêm: rách, vỡ, gỉ, bẹp, hấp hơi, nước mưa, trộm cắp, móc cẩu.',
          '(3) Rủi ro đặc biệt (mua bảo hiểm riêng): chiến tranh, đình công, bạo loạn.',
          '(4) Rủi ro loại trừ (KHÔNG bảo hiểm): buôn lậu, cố ý của người được BH, bao bì sai quy cách, chậm trễ mất thị trường, tàu không đủ khả năng đi biển, đi chệch hướng vô lý, chủ tàu phá sản.',
          'Nguyên tắc vàng bồi thường: rủi ro được bảo hiểm phải là NGUYÊN NHÂN TRỰC TIẾP gây tổn thất.',
        ],
      },
      {
        heading: 'Rủi ro Hàng không, Đường bộ và Đường sắt',
        slideRef: 'C5 · Tr. 39–62',
        isExamHot: true,
        bullets: [
          'Hàng không: rủi ro booking/giao hàng (oversize, đá khô/gel lạnh, hàng nguy hiểm, rớt hàng mùa cao điểm, thiếu C/O hoặc Health Cert); vận chuyển (sương mù/bão, chim chui động cơ — case US Airways A320 hạ cánh sông Hudson, trễ transit); nhận hàng (sai AWB airport-to-airport, không thông quan: thực phẩm >10kg đi Nhật cần kiểm dịch, đồ gỗ >100kg đi TQ cần giấy phép NK).',
          'Đường bộ: 5 rủi ro — va chạm giao thông, hàng dễ hỏng trên tuyến dài Bắc–Nam (≥2 ngày), tắc đường & khung giờ cấm xe tải lớn vào đô thị, cướp giật tuyến vắng ban đêm, hỏng xe giữa đường (giải pháp: xe dự phòng thay thế).',
          'Đường sắt: tỷ lệ hư hỏng tăng dần Nguyên container < Nguyên toa < Hàng lẻ đóng ghép (cao nhất, dễ thất lạc → cần đóng gói 5 bước và dán nhãn đủ 5 thông tin); 4 loại hàng KHÔNG nên đi đường sắt: (1) Hàng giá trị cao, (2) Rau củ quả tươi, (3) Thực phẩm đông lạnh (toa VN thiếu hệ thống lạnh), (4) Thực phẩm tươi sống.',
        ],
      },
    ],
    formulas: [
      {
        label: 'Bồi thường Đâm va — Trách nhiệm đơn (Single Liability)',
        expression: 'Nghĩa vụ A trả B = Tỷ lệ lỗi A × Thiệt hại B  |  Trả ròng = |A trả B − B trả A|',
        note: 'Bên có nghĩa vụ lớn hơn thanh toán phần chênh lệch duy nhất cho bên kia.',
      },
    ],
    examTraps: [
      'Nhầm gió bão được bảo hiểm hàng hải: slide quy định cụ thể gió từ CẤP 8 trở lên.',
      'Nhầm Mắc cạn (Stranding — cần ngoại lực kéo) với Nằm cạn (Grounding — chờ thủy triều lên).',
      'Quên rằng hàng bị vứt xuống biển do bản chất hàng tự hỏng (như thịt thối) KHÔNG được bảo hiểm bồi thường.',
      'Bỏ sót 1 trong 4 nhóm hàng không nên đi đường sắt (giá trị cao, rau củ tươi, đông lạnh, tươi sống).',
    ],
  },
  {
    id: 'c6',
    code: 'C6',
    shortTitle: 'Kho bãi & Tồn kho',
    title: 'Quản lý rủi ro Kho bãi và Hàng tồn kho',
    fileSource: '261215-rma-c06-bai-giang.pdf',
    pageCount: 34,
    priority: 'core',
    examWeightPercent: 20,
    examRole: 'TRỌNG TÂM TỰ LUẬN (khớp trực tiếp ví dụ đề thầy ra về rủi ro kho hàng) + Cháy nổ/Hóa chất + ABC–XYZ',
    summary:
      'Bao phủ toàn bộ rủi ro vận hành kho bãi (5 nhóm nguyên nhân, 6 dạng hư hỏng), phòng cháy chữa cháy (5 đám cháy A–F & 4 phương pháp chữa cháy), an toàn hóa chất, xếp dỡ & chống trộm cắp, kỹ thuật JIT / ABC–XYZ và tài trợ rủi ro.',
    keyPoints: [
      {
        heading: 'Rủi ro trong quản lý kho bãi & 6 dạng hư hỏng hàng hóa',
        slideRef: 'C6 · Tr. 5–11',
        isExamHot: true,
        bullets: [
          '5 nhóm nguyên nhân rủi ro kho: (1) Điều kiện kho bãi không đạt chuẩn, (2) Chứng từ thiếu/sai lệch, (3) Giá kệ không phù hợp đặc tính sản phẩm, (4) Vị trí kho bất lợi, (5) Chậm trễ trong di chuyển và bảo quản.',
          '6 dạng hư hỏng phổ biến trong kho: bốc xếp cẩu thả, xếp chồng đè nén quá tải, lăn/rung lắc từ xe nâng, độ ẩm cao, nhiệt độ không phù hợp, dây bẩn/nhiễm mùi.',
          'Bảng 8 loại tổn thất hàng hóa: Không giao hàng, Hàng thiếu, Đổ vỡ, Nước biển, Nước mưa/nước ngọt, Hấp hơi & hấp nhiệt, Dây bẩn, Han gỉ.',
        ],
      },
      {
        heading: 'Rủi ro Cháy nổ (5 đám cháy A–F) & Hóa chất nguy hiểm',
        slideRef: 'C6 · Tr. 12–17',
        isExamHot: true,
        bullets: [
          '5 loại đám cháy: A (chất rắn hữu cơ tạo than hồng), B (chất lỏng/rắn hóa lỏng), C (chất khí cháy), D (kim loại cháy), F (dầu mỡ động thực vật).',
          '4 phương pháp chữa cháy cơ bản: Làm lạnh (hạ nhiệt độ), Làm ngạt (giảm nồng độ oxy), Cách ly (tách chất cháy), Làm ngừng phản ứng hóa học của sự cháy.',
          'Rủi ro hóa chất: 7 nguy hại sức khỏe (độc cấp tính, ăn mòn da, tổn thương mắt, nhạy cảm hô hấp/da, đột biến tế bào mầm, gây ung thư, độc tính sinh sản) và 2 nguy hại môi trường (môi trường nước, tầng Ozôn).',
        ],
      },
      {
        heading: 'Quy tắc xếp dỡ an toàn & Phòng chống mất cắp kho',
        slideRef: 'C6 · Tr. 18–25',
        isExamHot: true,
        bullets: [
          'Nguyên tắc xếp kho: hàng xuất nhập thường xuyên hoặc nặng đặt gần cửa/tầng thấp; thùng mở dở phải ghi lại nhãn số lượng; hàng giá trị cao cất khung khóa riêng; hàng cồng kềnh đặt ngoài bãi có mái che.',
          'Hàng đặc thù: chất dẻo PE/PP bền hóa chất, còn PS dễ hỏng bởi dung môi hữu cơ và lưu trong thùng carton quá lâu; hàng y tế vô trùng xuất nguyên thùng; giấy xếp riêng tránh ẩm.',
          'Mất cắp/trộm cắp đến từ 2 nhóm yếu tố: Con người (nội bộ nhân viên và đối tượng bên ngoài) & Môi trường (thiếu tường rào, vị trí vắng vẻ, sắp xếp lộn xộn khó kiểm kê, thiếu camera/giám sát).',
        ],
      },
      {
        heading: 'Kiểm soát tồn kho (JIT, ABC–XYZ) & Tài trợ rủi ro',
        slideRef: 'C6 · Tr. 26–34',
        isExamHot: true,
        bullets: [
          'Phân loại ABC theo giá trị (slide tr.31): Nhóm A (~15% số lượng, 80% giá trị) · Nhóm B (~30% số lượng, 15–20% giá trị) · Nhóm C (~55% số lượng, 5% giá trị).',
          'Phân loại XYZ theo độ biến thiên nhu cầu: X (ổn định, biến thiên <15%) · Y (theo mùa/thị hiếu, biến thiên 15–50%) · Z (bất thường khó dự báo, biến thiên >50%).',
          'Kết hợp JIT + Ma trận 9 ô ABC–XYZ (AX quản lý tự động/JIT sát sao nhất; AZ cần tồn kho an toàn linh hoạt & theo dõi sát vì giá trị cao nhưng cầu bất thường).',
          'Tài trợ rủi ro: lập Quỹ dự phòng tài chính, dự trù Chi phí đền bù tai nạn và mua Bảo hiểm kho bãi/hàng tồn kho.',
        ],
      },
    ],
    formulas: [
      {
        label: 'Phân loại ABC (Giá trị) × XYZ (Độ biến thiên cầu)',
        expression: 'A: 15% SL / 80% GT · B: 30% SL / ~20% GT · C: 55% SL / 5% GT  |  X < 15% · Y: 15–50% · Z > 50%',
        note: 'Nhóm AX phù hợp nhất với JIT và đặt hàng tự động; nhóm AZ rủi ro thiếu/dư hàng cao nhất.',
      },
    ],
    examTraps: [
      'Nhầm nhựa PE/PP với PS: PS mới là loại dễ bị dung môi hữu cơ và thùng carton lâu ngày làm hỏng.',
      'Nhầm đám cháy loại C (chất khí) và loại F (dầu mỡ bếp/động thực vật) trong câu hỏi trắc nghiệm PCCC kho.',
      'Khi viết câu tự luận về kho hàng, nhiều bạn quên mất ý 4 (đưa ra case-study minh chứng cụ thể) hoặc chỉ nói chữa cháy mà bỏ qua kiểm soát tồn kho ABC–XYZ và bảo mật chống mất cắp.',
    ],
  },
];

export const CHAPTER_MAP: Record<ChapterMeta['id'], ChapterMeta> = CHAPTERS.reduce(
  (acc, ch) => {
    acc[ch.id] = ch;
    return acc;
  },
  {} as Record<ChapterMeta['id'], ChapterMeta>
);
