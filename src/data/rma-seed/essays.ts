import type { EssayQuestion } from './rmaTypes';

export const ESSAY_BANK: EssayQuestion[] = [
  // ===================== ĐỀ MẪU TRỰC TIẾP TỪ GVHD =====================
  {
    id: 'essay-01',
    code: 'TL · 01',
    chapterId: 'c6',
    priority: 'core',
    isLecturerSample: true,
    title: 'Đề mẫu GVHD: Rủi ro là gì? Rủi ro kho hàng, cách quản lý/kiểm soát & Case-study',
    prompt:
      'Thế nào là rủi ro? Rủi ro trong kho hàng là gì? Cách quản lý và kiểm soát rủi ro trong kho? Đưa ra case-study minh chứng?',
    sourceRef: 'Đề mẫu GVHD · C1 + C6 (Tr. 5–34)',
    totalPoints: 1.0,
    keywords: [
      'Quan điểm truyền thống vs hiện đại',
      '5 nhóm nguyên nhân kho',
      '6 dạng hư hỏng',
      '5 đám cháy A–F',
      'Mất cắp (con người + môi trường)',
      'JIT / ABC–XYZ',
      '4 chiến lược & Tài trợ rủi ro',
    ],
    rubric: [
      {
        id: 'e01-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Thế nào là rủi ro?',
        points: 0.25,
        keyBullets: [
          'Nêu cả 2 quan điểm: Truyền thống (tổn thất/thiệt hại tiêu cực) và Hiện đại (sự không chắc chắn mang cả nguy cơ tổn thất lẫn cơ hội).',
          'Nhắc định nghĩa học thuật (Frank H. Knight: sự không chắc chắn có thể đo lường được) và đặc điểm rủi ro logistics (bất định, đa nguồn gốc, tác động đa chiều, dễ lan truyền).',
        ],
        modelParagraph:
          'Theo quan điểm truyền thống, rủi ro là những biến cố bất ngờ gây ra tổn thất, thiệt hại về tài chính, tài sản hoặc con người. Theo quan điểm hiện đại (như ISO 31000), rủi ro là tác động của sự không chắc chắn lên mục tiêu — vừa tiềm ẩn nguy cơ thiệt hại, vừa có thể mở ra cơ hội nếu được quản trị tốt. Trong logistics, rủi ro có tính không chắc chắn cao, đa nguồn gốc (nội bộ và bên ngoài), tác động đa chiều và có khả năng lan truyền dây chuyền trong toàn chuỗi cung ứng.',
      },
      {
        id: 'e01-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Rủi ro trong kho hàng là gì?',
        points: 0.25,
        keyBullets: [
          'Nêu định nghĩa rủi ro kho: các biến cố làm gián đoạn lưu trữ, hư hỏng/mất mát hàng hóa, cháy nổ hoặc mất an toàn lao động trong kho.',
          'Chỉ ra 5 nhóm nguyên nhân (điều kiện kho bãi, chứng từ thiếu/sai, giá kệ sai đặc tính SP, vị trí kho, chậm trễ di chuyển/bảo quản).',
          'Liệt kê nhóm rủi ro chính: 6 dạng hư hỏng (bốc xếp cẩu thả, đè nén, rung xe nâng, ẩm, nhiệt độ, dây bẩn), Cháy nổ (5 loại đám cháy A–F), Hóa chất (7 nguy hại sức khỏe, 2 môi trường), Mất cắp (con người + môi trường) và Tồn kho (dư thừa/thiếu hụt).',
        ],
        modelParagraph:
          'Rủi ro trong kho hàng là tập hợp các nguy cơ xảy ra trong quá trình tiếp nhận, lưu trữ, xếp dỡ và xuất hàng gây tổn thất hàng hóa, đe dọa an toàn con người hoặc gián đoạn đơn hàng. Năm nguyên nhân cốt lõi gồm: điều kiện kho không đạt chuẩn, sai lệch chứng từ, giá kệ không phù hợp đặc tính sản phẩm, vị trí kho bất lợi và chậm trễ bảo quản. Biểu hiện trực tiếp bao gồm 6 dạng hư hỏng (bốc xếp cẩu thả, đè nén quá tải, rung xe nâng, độ ẩm, nhiệt độ, dây bẩn), rủi ro cháy nổ (5 đám cháy A–F), rủi ro hóa chất, mất cắp (từ cả nhân sự nội bộ lẫn lỗ hổng môi trường) và rủi ro tồn kho thừa/thiếu.',
      },
      {
        id: 'e01-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Cách quản lý và kiểm soát rủi ro trong kho?',
        points: 0.25,
        keyBullets: [
          'Áp dụng 4 chiến lược QTRR: Tránh (tách hóa chất khỏi hàng dễ cháy/PS), Giảm thiểu (PCCC 4 phương pháp Làm lạnh/Làm ngạt/Cách ly/Ngừng phản ứng; quy tắc xếp hàng nặng gần cửa/tầng thấp, giá trị cao khung khóa, camera + phân quyền), Chuyển giao (bảo hiểm cháy nổ/hàng tồn kho), Chấp nhận (quỹ dự phòng).',
          'Kiểm soát tồn kho bằng kỹ thuật JIT và Ma trận ABC–XYZ (A: 15% SL/80% GT; X <15%, Y 15–50%, Z >50%) kết hợp WMS/mã vạch.',
          'Tài trợ rủi ro: lập quỹ dự phòng, dự trù chi phí đền bù tai nạn và mua bảo hiểm.',
        ],
        modelParagraph:
          'Quản lý và kiểm soát rủi ro kho hàng cần kết hợp đồng bộ 4 trụ cột: (1) Xếp dỡ và lưu trữ an toàn: đặt hàng nặng/xuất nhập thường xuyên gần cửa và tầng thấp, hàng giá trị cao cất khung khóa, thùng mở dở phải ghi lại nhãn, tách nhựa PS khỏi dung môi, hàng y tế vô trùng xuất nguyên thùng; (2) Phòng cháy chữa cháy & hóa chất: trang bị phương tiện đúng loại đám cháy A–F, áp dụng 4 biện pháp Làm lạnh–Làm ngạt–Cách ly–Ngừng phản ứng cháy và tường ngăn cháy; (3) Phòng chống mất cắp & kiểm soát tồn kho: lắp camera 24/7, kiểm soát ra vào, phân quyền chứng từ kết hợp hệ thống WMS, kỹ thuật JIT và ma trận ABC–XYZ để kiểm soát sát nhóm A và AZ; (4) Tài trợ rủi ro: mua bảo hiểm cháy nổ/hàng hóa và lập quỹ dự phòng.',
      },
      {
        id: 'e01-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Đưa ra case-study minh chứng?',
        points: 0.25,
        keyBullets: [
          'Nêu rõ bối cảnh sự cố thực tế tại một kho cụ thể (VD: Kho trung tâm phân phối bị cháy/mất điện kho lạnh Công ty A – Logistics ABC hoặc Vinamilk ứng dụng kho thông minh IoT/WMS).',
          'Chỉ rõ nguyên nhân rủi ro, giải pháp kiểm soát đã áp dụng và bài học rút ra.',
        ],
        modelParagraph:
          'Case minh chứng — Hệ thống kho lạnh & WMS (Case Logistics ABC / Vinamilk): Tại Công ty A – Logistics ABC, sự cố mất điện container/kho lạnh 5 tiếng đã làm hỏng 10% lô thực phẩm và lỗi WMS 1 ngày làm ách tắc toàn bộ đơn xuất. Ngược lại, Vinamilk đã kiểm soát rủi ro kho chuỗi lạnh hiệu quả bằng kho thông minh kết hợp cảm biến IoT giám sát nhiệt độ–độ ẩm theo thời gian thực, phân khu hàng hóa tự động, sao lưu dữ liệu WMS với RTO/RPO ngắn và mua bảo hiểm tài sản kho. Bài học rút ra là phải kết hợp đồng thời phòng ngừa kỹ thuật (giảm xác suất), kế hoạch dự phòng BCP (giảm ảnh hưởng) và bảo hiểm (chuyển giao tài chính).',
      },
    ],
    caseStudy: {
      name: 'Kho lạnh Logistics ABC & Kho thông minh Vinamilk',
      context:
        'Logistics ABC mất điện 5 giờ làm hỏng 10% hàng lạnh và sập WMS 1 ngày; Vinamilk vận hành kho lạnh khép kín quy mô lớn đòi hỏi kiểm soát nhiệt độ nghiêm ngặt.',
      actions:
        'Lắp cảm biến IoT cảnh báo nhiệt độ 24/7, máy phát dự phòng, chuẩn hóa WMS kèm sao lưu định kỳ, phân khu kệ an toàn và mua bảo hiểm kho hàng.',
      lesson:
        'Quản trị kho hiệu quả đòi hỏi phối hợp đồng bộ hạ tầng vật lý, quy trình con người, phần mềm kiểm soát tồn kho và lớp bảo vệ tài chính.',
    },
  },

  // ===================== CHƯƠNG 4 (4 câu — TRỌNG TÂM) =====================
  {
    id: 'essay-02',
    code: 'TL · 02',
    chapterId: 'c4',
    priority: 'core',
    title: '4 chiến lược đối phó rủi ro, ánh xạ Ma trận 5×5 & Case Gốm sứ An Bình',
    prompt:
      'Trình bày 4 chiến lược đối phó rủi ro trong logistics? Cách ánh xạ từ Ma trận rủi ro 5×5 sang lựa chọn chiến lược? Phân biệt Chấp nhận chủ động và bị động? Minh họa bằng Case Công ty Gốm sứ An Bình?',
    sourceRef: 'C4 · Tr. 3–13, 24–28',
    totalPoints: 1.0,
    keywords: ['Tránh (Avoid)', 'Giảm thiểu (Mitigate)', 'Chuyển giao (Transfer)', 'Chấp nhận (Accept)', 'Đỏ–Vàng–Xanh', 'Gốm sứ An Bình'],
    rubric: [
      {
        id: 'e02-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Trình bày 4 chiến lược đối phó rủi ro',
        points: 0.25,
        keyBullets: [
          'Tránh (Avoid): loại bỏ hoàn toàn nguyên nhân hoặc đổi kế hoạch khi thiệt hại thảm họa/bất khả thi.',
          'Giảm thiểu (Mitigate): phổ biến nhất — giảm Xác suất hoặc giảm Mức độ ảnh hưởng.',
          'Chuyển giao (Transfer): chuyển gánh nặng TÀI CHÍNH (không chuyển bản thân rủi ro) qua bảo hiểm, 3PL, hợp đồng.',
          'Chấp nhận (Accept): giữ lại rủi ro khi thiệt hại nhỏ hoặc chi phí xử lý > lợi ích.',
        ],
        modelParagraph:
          'Bốn chiến lược đối phó rủi ro trong logistics gồm: (1) Tránh (Avoid) — loại bỏ nguyên nhân hoặc dừng hoạt động gây rủi ro quá lớn; (2) Giảm thiểu (Mitigate) — chủ động hạ xác suất xảy ra hoặc giảm mức độ tổn thất khi sự cố xảy ra; (3) Chuyển giao (Transfer) — chuyển gánh nặng tài chính sang bên thứ ba qua bảo hiểm, thuê ngoài 3PL hoặc điều khoản hợp đồng (lưu ý không chuyển được rủi ro uy tín và gián đoạn vận hành); (4) Chấp nhận (Accept) — chấp nhận sống chung khi rủi ro thấp hoặc chi phí phòng ngừa cao hơn thiệt hại.',
      },
      {
        id: 'e02-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Ánh xạ Ma trận rủi ro 5×5 sang chiến lược',
        points: 0.25,
        keyBullets: [
          'Vùng Đỏ (16–25 — Rất cao): ưu tiên Tránh hoặc Giảm thiểu triệt để khẩn cấp.',
          'Vùng Vàng/Cam (6–15 — Trung bình đến Cao): ưu tiên Giảm thiểu kết hợp Chuyển giao.',
          'Vùng Xanh (1–5 — Thấp): ưu tiên Chấp nhận rủi ro và theo dõi định kỳ.',
        ],
        modelParagraph:
          'Trên Ma trận 5×5 (Điểm = Xác suất × Ảnh hưởng): nhóm Vùng Đỏ (16–25) bắt buộc ưu tiên Tránh hoặc Giảm thiểu mạnh ngay lập tức; nhóm Vùng Vàng/Cao (6–15) kết hợp Giảm thiểu và Chuyển giao (bảo hiểm/3PL) kèm phân tích CBA; nhóm Vùng Xanh (1–5) áp dụng Chấp nhận rủi ro để tiết kiệm nguồn lực cho các rủi ro trọng yếu hơn.',
      },
      {
        id: 'e02-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Phân biệt Chấp nhận Chủ động và Chấp nhận Bị động',
        points: 0.25,
        keyBullets: [
          'Chấp nhận Bị động (Passive): không hành động trước, không lập quỹ hay kế hoạch riêng.',
          'Chấp nhận Chủ động (Active): lập sẵn Kế hoạch dự phòng (Contingency Plan) và trích lập Quỹ dự phòng tài chính/thời gian.',
        ],
        modelParagraph:
          'Chấp nhận Bị động (Passive) là không chuẩn bị trước biện pháp nào mà để sự cố xảy ra rồi xử lý tùy tình huống (phù hợp với rủi ro rất nhỏ). Ngược lại, Chấp nhận Chủ động (Active) thừa nhận rủi ro tồn tại nhưng chủ động trích lập quỹ dự phòng tài chính, biên độ thời gian và soạn sẵn Kế hoạch dự phòng (Contingency Plan) để kích hoạt ngay khi cần.',
      },
      {
        id: 'e02-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Minh họa bằng Case Công ty Gốm sứ An Bình',
        points: 0.25,
        keyBullets: [
          'RR1 (Vùng Đỏ): Phụ thuộc 1 mỏ đất sét → Tránh + Giảm thiểu (ký thêm mỏ thay thế, dự trữ an toàn).',
          'RR2 (Vùng Vàng): Vỡ 10% khi vận chuyển → Giảm thiểu (đóng gói chống sốc) + Chuyển giao (bảo hiểm/3PL) + Contingency Plan 3 mốc.',
          'RR3 (Vùng Xanh): Trễ 1–2 ngày do tắc đường nhỏ → Chấp nhận rủi ro.',
        ],
        modelParagraph:
          'Tại Workshop Công ty Gốm sứ An Bình: (1) Rủi ro Vùng Đỏ phụ thuộc 1 mỏ đất sét được xử lý bằng Tránh (tìm thêm mỏ cung ứng khác vùng) kết hợp Giảm thiểu (tồn kho đất sét an toàn); (2) Rủi ro Vùng Vàng vỡ 10% khi vận chuyển được xử lý bằng Giảm thiểu (chèn xốp, chuẩn hóa xếp dỡ) kết hợp Chuyển giao (bảo hiểm hàng dễ vỡ/3PL) và Kế hoạch dự phòng 3 mốc khi lô >500 triệu vỡ >50%; (3) Rủi ro Vùng Xanh trễ 1–2 ngày do tắc đường nhỏ áp dụng Chấp nhận rủi ro.',
      },
    ],
    caseStudy: {
      name: 'Workshop Công ty Gốm sứ An Bình (Chương 4)',
      context: 'Doanh nghiệp gốm xuất khẩu đối mặt cùng lúc 3 mức rủi ro ở cả 3 vùng Đỏ – Vàng – Xanh.',
      actions: 'Phân tách chiến lược theo đúng vùng Ma trận 5×5 và gắn ngưỡng Trigger cho rủi ro vận chuyển.',
      lesson: 'Không bao giờ dùng một chiến lược duy nhất cho toàn doanh nghiệp; nguồn lực phải ưu tiên Vùng Đỏ trước.',
    },
  },
  {
    id: 'essay-03',
    code: 'TL · 03',
    chapterId: 'c4',
    priority: 'core',
    title: 'Phân tích Chi phí – Lợi ích (CBA), công thức EMV & Case đội 10 xe tải GPS',
    prompt:
      'Phân tích Chi phí – Lợi ích (CBA) trong quản trị rủi ro là gì? Trình bày công thức EMV và nguyên tắc ra quyết định đầu tư? Thứ tự phân bổ nguồn lực khi ngân sách hạn chế? Minh chứng bằng bài toán gắn GPS cho đội 10 xe tải?',
    sourceRef: 'C4 · Tr. 14–17',
    totalPoints: 1.0,
    keywords: ['CBA', 'EMV = P × Thiệt hại', 'Lợi ích = EMV trước − EMV sau', 'Ưu tiên 3 mức', '10 xe tải 1,5 tỷ', '135tr > 100tr'],
    rubric: [
      {
        id: 'e03-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Khái niệm CBA trong quản trị rủi ro',
        points: 0.25,
        keyBullets: [
          'CBA là phương pháp so sánh giữa chi phí bỏ ra để triển khai biện pháp phòng ngừa với giá trị tổn thất dự kiến tiết kiệm được.',
          'Giúp tránh lãng phí đầu tư quá mức cho rủi ro nhỏ (đảm bảo tính kinh tế).',
        ],
        modelParagraph:
          'Phân tích Chi phí – Lợi ích (CBA) trong QTRR là quá trình định lượng và đối chiếu chi phí triển khai biện pháp kiểm soát rủi ro với phần thiệt hại kỳ vọng cắt giảm được, nhằm đảm bảo mọi quyết định quản trị rủi ro đều tối ưu về mặt kinh tế.',
      },
      {
        id: 'e03-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Công thức EMV và nguyên tắc ra quyết định',
        points: 0.25,
        keyBullets: [
          'EMV = Xác suất xảy ra (%) × Giá trị thiệt hại.',
          'Lợi ích = EMV trước − EMV sau.',
          'Quy tắc: Nếu Lợi ích > Chi phí → Nên đầu tư; nếu Lợi ích < Chi phí → Không đầu tư (chuyển sang Chấp nhận hoặc tìm giải pháp rẻ hơn).',
        ],
        modelParagraph:
          'Giá trị tiền tệ kỳ vọng được tính bằng công thức: EMV = Xác suất xảy ra × Giá trị thiệt hại. Lợi ích của biện pháp phòng ngừa bằng (EMV trước − EMV sau). Doanh nghiệp chỉ nên đầu tư khi Lợi ích lớn hơn Chi phí triển khai (Lợi ích ròng > 0); ngược lại nếu chi phí cao hơn lợi ích thì cân nhắc chấp nhận rủi ro hoặc tìm phương án tối ưu hơn.',
      },
      {
        id: 'e03-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Thứ tự phân bổ nguồn lực khi ngân sách có hạn',
        points: 0.25,
        keyBullets: [
          'Mức ưu tiên 1: Bắt buộc xử lý các rủi ro Vùng Đỏ (nguy cơ sống còn/pháp lý/an toàn tính mạng).',
          'Mức ưu tiên 2: Xếp hạng các rủi ro Vùng Vàng theo tỷ số Lợi ích / Chi phí (B/C) từ cao xuống thấp.',
          'Mức ưu tiên 3: Rủi ro Vùng Xanh áp dụng Chấp nhận để giữ ngân sách.',
        ],
        modelParagraph:
          'Khi nguồn lực hữu hạn, phân bổ theo 3 tầng ưu tiên: (1) Tập trung xử lý ngay các rủi ro Vùng Đỏ mang tính sống còn hoặc vi phạm an toàn/pháp lý; (2) Đầu tư vào các biện pháp ở Vùng Vàng có tỷ số Lợi ích/Chi phí cao nhất; (3) Áp dụng chiến lược Chấp nhận đối với Vùng Xanh.',
      },
      {
        id: 'e03-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Minh chứng bằng bài toán đội 10 xe tải gắn GPS',
        points: 0.25,
        keyBullets: [
          'Đội 10 xe, giá trị 1,5 tỷ/xe, mất trộm 10%/năm → EMV trước = 150 triệu/năm.',
          'Gắn GPS tốn 10tr × 10 xe = 100 triệu/năm, giảm tỷ lệ mất trộm còn 1% → EMV sau = 15 triệu/năm.',
          'Lợi ích = 150 − 15 = 135 triệu > Chi phí 100 triệu → Lãi ròng +35 triệu/năm → Nên đầu tư.',
        ],
        modelParagraph:
          'Ví dụ bài toán chuẩn Chương 4: Doanh nghiệp vận tải có 10 xe tải (1,5 tỷ đồng/xe), xác suất mất trộm 10%/năm nên EMV trước = 10% × 1,5 tỷ = 150 triệu đồng/năm. Lắp GPS tốn 10 triệu/xe × 10 xe = 100 triệu đồng/năm giúp hạ xác suất còn 1%, đưa EMV sau về 15 triệu đồng/năm. Lợi ích thu được là 150 − 15 = 135 triệu đồng > Chi phí 100 triệu đồng (lợi ích ròng +35 triệu/năm) → Nên quyết định đầu tư.',
      },
    ],
    caseStudy: {
      name: 'Đầu tư hệ thống định vị GPS cho đội 10 xe tải (C4)',
      context: 'Đội xe tải trị giá 1,5 tỷ/xe đối mặt rủi ro mất trộm 10%/năm.',
      actions: 'Tính toán định lượng EMV trước (150tr), EMV sau (15tr) so với chi phí 100tr.',
      lesson: 'Định lượng bằng EMV giúp thuyết phục ban lãnh đạo cấp ngân sách bằng con số rõ ràng thay vì cảm tính.',
    },
  },
  {
    id: 'essay-04',
    code: 'TL · 04',
    chapterId: 'c4',
    priority: 'core',
    title: 'Phân biệt Contingency Plan vs BCP, 4 thành phần kịch bản & RTO / RPO',
    prompt:
      'Phân biệt Kế hoạch dự phòng (Contingency Plan) và Kế hoạch kinh doanh liên tục (BCP)? Nêu 4 thành phần của một kịch bản ứng phó sự cố? Giải thích hai chỉ số khôi phục RTO và RPO? Minh họa bằng tình huống cháy kho trung tâm hoặc sập WMS?',
    sourceRef: 'C4 · Tr. 18–23',
    totalPoints: 1.0,
    keywords: ['Contingency Plan', 'BCP', '4 thành phần kịch bản', 'Trigger', 'RTO', 'RPO', 'Hỏa hoạn kho trung tâm'],
    rubric: [
      {
        id: 'e04-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Phân biệt Contingency Plan và BCP',
        points: 0.25,
        keyBullets: [
          'Contingency Plan: tập trung xử lý MỘT sự cố cụ thể theo kịch bản "Nếu X xảy ra → làm Y".',
          'BCP (Business Continuity Plan): kế hoạch tổng thể duy trì các chức năng kinh doanh thiết yếu trong và sau thảm họa lớn.',
        ],
        modelParagraph:
          'Kế hoạch dự phòng (Contingency Plan) là tập hợp bước hành động cụ thể cho từng sự cố riêng lẻ theo logic "Nếu X xảy ra thì làm Y" nhằm dập tắt và khoanh vùng thiệt hại tức thời. Trong khi đó, Kế hoạch kinh doanh liên tục (BCP) có phạm vi tổng thể hơn, nhằm bảo đảm các hoạt động sống còn của doanh nghiệp (giao đơn, chăm sóc khách hàng, dữ liệu) vẫn tiếp diễn trong và sau thảm họa.',
      },
      {
        id: 'e04-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: '4 thành phần của một kịch bản ứng phó',
        points: 0.25,
        keyBullets: [
          '(1) Sự cố tiềm tàng được xác định rõ.',
          '(2) Các bước hành động cụ thể theo trình tự.',
          '(3) Vai trò và trách nhiệm rõ ràng của từng cá nhân/bộ phận.',
          '(4) Ngưỡng kích hoạt (Trigger) cụ thể để ra lệnh thực thi.',
        ],
        modelParagraph:
          'Một kịch bản ứng phó chuẩn gồm 4 thành phần không thể thiếu: (1) Mô tả sự cố tiềm tàng; (2) Các bước hành động chi tiết theo mốc thời gian; (3) Phân công vai trò, trách nhiệm và đầu mối liên lạc; (4) Ngưỡng kích hoạt (Trigger) rõ ràng để đội ngũ kích hoạt kế hoạch kịp thời không lúng túng.',
      },
      {
        id: 'e04-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Giải thích RTO và RPO trong khôi phục hoạt động',
        points: 0.25,
        keyBullets: [
          'RTO (Recovery Time Objective): thời gian gián đoạn tối đa cho phép để khôi phục hệ thống/quy trình (VD: 1 giờ).',
          'RPO (Recovery Point Objective): lượng dữ liệu tối đa chấp nhận bị mất / chu kỳ sao lưu dữ liệu gần nhất (VD: 15 phút).',
        ],
        modelParagraph:
          'RTO (Mục tiêu thời gian khôi phục) xác định thời gian tối đa doanh nghiệp cho phép để đưa hệ thống hoặc vận hành quay lại hoạt động sau sự cố (ví dụ: RTO = 1 giờ đối với hệ thống WMS). RPO (Mục tiêu điểm khôi phục) xác định khoảng thời gian dữ liệu tối đa chấp nhận bị mất tính ngược về lần sao lưu gần nhất (ví dụ: RPO = 15 phút đồng nghĩa hệ thống phải sao lưu ít nhất mỗi 15 phút).',
      },
      {
        id: 'e04-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Minh họa tình huống cháy kho trung tâm / lỗi WMS',
        points: 0.25,
        keyBullets: [
          'Tách bạch rõ phần Contingency Plan (sơ tán, gọi 114, chữa cháy tại chỗ) và phần BCP (chuyển đơn sang kho vệ tinh, thông báo khách hàng, khôi phục WMS theo RTO 1h / RPO 15p).',
        ],
        modelParagraph:
          'Ví dụ hỏa hoạn kho trung tâm (Slide C4): Khi cảm biến nhiệt báo cháy (Trigger), Contingency Plan lập tức kích hoạt: ngắt điện, sơ tán nhân viên, chữa cháy tại chỗ và gọi 114. Song song đó, BCP được vận hành: điều chuyển tồn kho và đơn hàng khẩn sang kho vệ tinh liên kết, thông báo tiến độ cho khách hàng và khôi phục dữ liệu đơn hàng WMS từ bản sao lưu đám mây gần nhất trong vòng 1 giờ (RTO = 1h, RPO = 15 phút).',
      },
    ],
    caseStudy: {
      name: 'Kịch bản Hỏa hoạn Kho trung tâm & Khôi phục WMS (C4)',
      context: 'Kho phân phối chính bị cháy cục bộ và ngắt kết nối máy chủ kho.',
      actions: 'Phối hợp Contingency Plan (xử lý hiện trường) với BCP (kho vệ tinh + khôi phục dữ liệu RTO 1h / RPO 15p).',
      lesson: 'Không tách bạch Contingency và BCP dễ khiến doanh nghiệp dập được lửa nhưng vẫn mất sạch khách hàng vì ngừng cung ứng.',
    },
  },
  {
    id: 'essay-05',
    code: 'TL · 05',
    chapterId: 'c4',
    priority: 'core',
    title: 'Xây dựng hệ thống Quản trị rủi ro khép kín cho Doanh nghiệp Logistics',
    prompt:
      'Vì sao doanh nghiệp logistics cần xây dựng chiến lược QTRR chủ động? Quy trình từ đánh giá rủi ro đến lựa chọn chiến lược và kiểm soát diễn ra như thế nào? Phân biệt vai trò của Giảm xác suất và Giảm mức độ ảnh hưởng? Đưa ra ví dụ minh họa?',
    sourceRef: 'C1 + C3 + C4',
    totalPoints: 1.0,
    keywords: ['Chủ động vs thụ động', 'Ma trận 5×5 → 4 chiến lược → CBA → BCP', 'Giảm Xác suất vs Giảm Ảnh hưởng', 'An toàn xe tải / PCCC kho'],
    rubric: [
      {
        id: 'e05-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Vai trò chiến lược QTRR chủ động',
        points: 0.25,
        keyBullets: [
          'Ổn định vận hành chuỗi cung ứng, giảm tổn thất tài chính & bảo vệ uy tín.',
          'Tăng năng lực phục hồi (Resilience) và nâng cao lợi thế cạnh tranh (đáp ứng cam kết giao đúng hạn với đối tác).',
        ],
        modelParagraph:
          'Chiến lược QTRR chủ động giúp doanh nghiệp logistics giữ ổn định luồng hàng trước biến động bên ngoài, hạn chế thiệt hại tài chính–danh tiếng, rút ngắn thời gian phục hồi (Resilience) và tạo ưu thế cạnh tranh khi cam kết mức dịch vụ (SLA) đáng tin cậy hơn đối thủ.',
      },
      {
        id: 'e05-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Quy trình khép kín từ đánh giá đến thực thi',
        points: 0.25,
        keyBullets: [
          'Nhận diện rủi ro → Chấm điểm Ma trận 5×5 → Chọn 4 chiến lược phù hợp từng vùng → Kiểm tra hiệu quả bằng CBA/EMV → Lập Contingency Plan/BCP → Giám sát & cải tiến.',
        ],
        modelParagraph:
          'Quy trình khép kín đi qua 5 mắt xích: nhận diện rủi ro theo chuỗi giá trị, định lượng bằng Ma trận 5×5 (Xác suất × Ảnh hưởng), lựa chọn và phối hợp 4 chiến lược (Tránh, Giảm thiểu, Chuyển giao, Chấp nhận), thẩm định hiệu quả kinh tế bằng CBA/EMV, cuối cùng thiết lập Contingency Plan/BCP kèm Trigger để theo dõi liên tục.',
      },
      {
        id: 'e05-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Phân biệt Giảm Xác suất và Giảm Mức độ ảnh hưởng',
        points: 0.25,
        keyBullets: [
          'Giảm Xác suất: can thiệp vào NGUYÊN NHÂN GỐC trước khi sự cố xảy ra (phòng ngừa).',
          'Giảm Mức độ ảnh hưởng: giới hạn quy mô thiệt hại KHI sự cố đã xảy ra (bảo vệ/ứng phó).',
        ],
        modelParagraph:
          'Trong chiến lược Giảm thiểu (Mitigate), "Giảm Xác suất" tập trung triệt tiêu hoặc làm yếu nguyên nhân gốc để sự cố ít xảy ra hơn (tương ứng rào cản phòng ngừa bên trái Bow-Tie). "Giảm Mức độ ảnh hưởng" chuẩn bị lớp bảo vệ và ứng phó để nếu sự cố vẫn bùng phát thì thiệt hại được khống chế ở mức thấp nhất (rào cản giảm thiểu bên phải).',
      },
      {
        id: 'e05-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Ví dụ minh họa trong vận tải hoặc kho bãi',
        points: 0.25,
        keyBullets: [
          'VD tai nạn xe tải (C4): Giảm xác suất = bảo dưỡng định kỳ, đào tạo lái xe, giới hạn giờ lái; Giảm ảnh hưởng = túi khí, dây an toàn, thùng xe gia cố, bảo hiểm trách nhiệm.',
          'Hoặc VD cháy kho: Giảm xác suất = cấm hút thuốc, kiểm tra điện; Giảm ảnh hưởng = Sprinkler, chia ngăn chống cháy.',
        ],
        modelParagraph:
          'Ví dụ quản trị rủi ro tai nạn đội xe tải (Slide C4): Để giảm xác suất, doanh nghiệp bảo dưỡng phanh/lốp định kỳ, đào tạo lái xe an toàn và lắp cảnh báo tốc độ/buồn ngủ. Để giảm mức độ ảnh hưởng nếu va chạm xảy ra, xe được trang bị khung thùng gia cố, chằng buộc hàng chuẩn, định vị GPS hỗ trợ cứu hộ nhanh và kết hợp bảo hiểm thân vỏ–hàng hóa.',
      },
    ],
    caseStudy: {
      name: 'Quản trị rủi ro tai nạn đội xe tải & cháy kho (Ví dụ chuẩn C4)',
      context: 'Doanh nghiệp vận tải đường dài cần kiểm soát đồng thời rủi ro tai nạn xe và hỏa hoạn kho.',
      actions: 'Phân tách rõ gói phòng ngừa (giảm xác suất) và gói bảo vệ/ứng phó (giảm ảnh hưởng).',
      lesson: 'Phòng ngừa tốt giảm tần suất sự cố, nhưng luôn cần lớp giảm ảnh hưởng để sống sót trước tình huống bất khả kháng.',
    },
  },

  // ===================== CHƯƠNG 5 (5 câu — TRỌNG TÂM) =====================
  {
    id: 'essay-06',
    code: 'TL · 06',
    chapterId: 'c5',
    priority: 'core',
    title: 'Phân biệt Rủi ro – Hiểm họa (Peril) – Nguy cơ (Hazard) & Quy trình 6 bước vận tải',
    prompt:
      'Phân biệt Rủi ro, Hiểm họa (Peril) và Nguy cơ (Hazard)? Phân loại rủi ro thuần túy và rủi ro đầu cơ? Trình bày quy trình 6 bước quản trị rủi ro trong vận tải? Đưa ra ví dụ minh họa cụ thể?',
    sourceRef: 'C5 · Tr. 3–13',
    totalPoints: 1.0,
    keywords: ['Rủi ro', 'Hiểm họa (Peril)', 'Nguy cơ (Hazard)', 'Thuần túy vs Đầu cơ', 'Quy trình 6 bước', 'Kho sát xưởng hóa chất'],
    rubric: [
      {
        id: 'e06-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Phân biệt Rủi ro, Hiểm họa (Peril) và Nguy cơ (Hazard)',
        points: 0.25,
        keyBullets: [
          'Rủi ro: sự không chắc chắn về biến cố có thể gây tổn thất.',
          'Hiểm họa (Peril): nguyên nhân chính trực tiếp gây tổn thất (cháy, bão, đâm va).',
          'Nguy cơ (Hazard): điều kiện/nhân tố làm tăng hoặc giảm khả năng/mức độ tổn thất (kho cạnh xưởng hóa chất, lái xe quá giờ).',
        ],
        modelParagraph:
          'Rủi ro là khả năng xảy ra biến cố bất ngờ gây tổn thất. Hiểm họa (Peril) là nguyên nhân trực tiếp gây ra tổn thất đó (ví dụ: hỏa hoạn, bão, tai nạn đâm va). Còn Nguy cơ (Hazard) là các yếu tố, điều kiện làm tăng hoặc giảm xác suất xảy ra cũng như mức độ nghiêm trọng của hiểm họa (ví dụ: kho đặt sát xưởng hóa chất dễ cháy, xe chở quá tải).',
      },
      {
        id: 'e06-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Phân loại rủi ro thuần túy và rủi ro đầu cơ',
        points: 0.25,
        keyBullets: [
          'Rủi ro thuần túy (Pure): chỉ có 2 khả năng — tổn thất hoặc không tổn thất (thường có thể mua bảo hiểm).',
          'Rủi ro đầu cơ (Speculative): có 3 kết cục — lỗ, lãi hoặc hòa vốn (VD: biến động giá cước/nhiên liệu, mở tuyến vận tải mới).',
        ],
        modelParagraph:
          'Rủi ro thuần túy chỉ tồn tại hai kết cục là bị tổn thất hoặc giữ nguyên không tổn thất (như tai nạn, cháy nổ, chìm tàu) và là đối tượng chính của bảo hiểm. Ngược lại, rủi ro đầu cơ có ba khả năng là lãi, lỗ hoặc không đổi (như đầu tư đội tàu mới, biến động giá dầu/tỷ giá) và thường không thể bảo hiểm truyền thống.',
      },
      {
        id: 'e06-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Quy trình QTRR 6 bước trong vận tải',
        points: 0.25,
        keyBullets: [
          'Bước 1: Xác định phạm vi & mục tiêu vận tải.',
          'Bước 2: Nhận dạng rủi ro trên toàn tuyến.',
          'Bước 3: Đánh giá rủi ro (xác suất & hậu quả).',
          'Bước 4: Chọn 4 giải pháp (Tránh, Giảm thiểu, Kiềm chế/Chấp nhận, Chuyển giao).',
          'Bước 5: Lập và triển khai kế hoạch hành động.',
          'Bước 6: Kiểm soát, giám sát và đánh giá lại.',
        ],
        modelParagraph:
          'Quy trình QTRR vận tải gồm 6 bước khép kín: (1) Xác định phạm vi/bối cảnh; (2) Nhận dạng các rủi ro tiềm ẩn; (3) Đánh giá xác suất và mức độ hậu quả; (4) Lựa chọn giải pháp xử lý từ 4 nhóm (Tránh, Giảm thiểu, Kiềm chế/Chấp nhận, Chuyển giao); (5) Lập kế hoạch và triển khai thực tế; (6) Kiểm soát, theo dõi và điều chỉnh định kỳ.',
      },
      {
        id: 'e06-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Ví dụ minh họa trong vận tải/kho bãi',
        points: 0.25,
        keyBullets: [
          'Minh họa trực quan 1 tình huống tách rõ Peril, Hazard và bước kiểm soát (VD: vận tải hàng lạnh Bắc–Nam hoặc kho hàng cạnh xưởng hóa chất).',
        ],
        modelParagraph:
          'Ví dụ vận tải đường bộ Bắc–Nam: Hiểm họa (Peril) là tai nạn va chạm giao thông; Nguy cơ (Hazard) là tài xế chạy đêm liên tục quá 10 giờ, xe chở quá tải và phanh mòn. Áp dụng quy trình 6 bước, doanh nghiệp nhận diện nguy cơ trên tuyến đêm, đánh giá ở mức Cao, chọn giải pháp Giảm thiểu (bố trí 2 tài xế thay ca, giới hạn tốc độ bằng GPS, bảo dưỡng phanh) kết hợp Chuyển giao (mua bảo hiểm trách nhiệm và hàng hóa) và kiểm tra định kỳ nhật ký hành trình.',
      },
    ],
    caseStudy: {
      name: 'Kiểm soát Peril & Hazard trên tuyến vận tải đường dài Bắc–Nam',
      context: 'Đội xe container chạy tuyến Bắc–Nam hơn 2 ngày dễ phát sinh tai nạn vào ban đêm.',
      actions: 'Triệt tiêu các Hazard (chạy quá giờ, quá tải, thiếu bảo dưỡng) để hạ xác suất xảy ra Peril (va chạm).',
      lesson: 'Quản trị rủi ro hiệu quả nhất là tấn công vào Nguy cơ (Hazard) trước khi Hiểm họa (Peril) kịp bùng phát.',
    },
  },
  {
    id: 'essay-07',
    code: 'TL · 07',
    chapterId: 'c5',
    priority: 'core',
    title: 'Các tai nạn bất ngờ trên biển trong Vận tải Hàng hải & Nguyên tắc Đâm va',
    prompt:
      'Trình bày các tai nạn bất ngờ chính trong vận tải hàng hải? Phân biệt Mắc cạn (Stranding) với Nằm cạn (Grounding) và Vứt hàng xuống biển (Jettison) với Sóng cuốn? Trình bày nguyên tắc giải quyết Đâm va khi hai tàu cùng có lỗi và minh họa bằng số liệu?',
    sourceRef: 'C5 · Tr. 17–31',
    totalPoints: 1.0,
    keywords: ['Gió cấp ≥8', 'Stranding vs Grounding', 'Chìm đắm (trừ gỗ diêm)', 'Mất tích Anh/Pháp', 'Jettison vs Sóng cuốn', 'Trách nhiệm đơn'],
    rubric: [
      {
        id: 'e07-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Các tai nạn bất ngờ chính trên biển',
        points: 0.25,
        keyBullets: [
          'Kể đủ 6 nhóm: Mắc cạn, Chìm đắm (toàn bộ phần nổi chìm, trừ hàng gỗ diêm/thùng rỗng), Đâm va, Cháy nổ, Mất tích (Luật Pháp 6 tháng/1 năm; Luật Anh gấp 3 hành trình tối thiểu 3 tháng, chiến tranh 6 tháng; Luật 1906 điều 58 = tổn thất toàn bộ thực tế) và Vứt hàng xuống biển.',
          'Nhắc thiên tai bão gió từ cấp 8 trở lên.',
        ],
        modelParagraph:
          'Các tai nạn bất ngờ chủ yếu trên biển gồm: Mắc cạn, Chìm đắm (toàn bộ phần nổi chìm dưới mặt nước, ngoại lệ hàng gỗ diêm hoặc thùng rỗng), Đâm va giữa tàu với tàu hoặc vật thể khác, Cháy nổ trên tàu, Mất tích (theo Luật Pháp là 6 tháng tuyến thường/1 năm tuyến xa; theo Luật Anh là gấp 3 hành trình, tối thiểu 3 tháng, chiến tranh 6 tháng; Luật Hàng hải 1906 điều 58 coi là tổn thất toàn bộ thực tế) và Vứt hàng xuống biển. Về thiên tai, thời tiết khắc nghiệt được tính khi gió bão từ cấp 8 trở lên.',
      },
      {
        id: 'e07-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Phân biệt Mắc cạn vs Nằm cạn và Jettison vs Sóng cuốn',
        points: 0.25,
        keyBullets: [
          'Mắc cạn (Stranding): đâm đá/bãi cạn bất ngờ, PHẢI có ngoại lực kéo → rủi ro chính được BH. Nằm cạn (Grounding): chạm đáy do thủy triều rút, chờ nước lên tự nổi.',
          'Jettison: tự nguyện vứt hàng theo lệnh thuyền trưởng cứu tàu/hàng (không BH nếu do bản chất hàng như thịt thối). Sóng cuốn (Washing Overboard): sóng đánh rơi hàng trên boong ngoài ý muốn.',
        ],
        modelParagraph:
          'Mắc cạn (Stranding) là việc tàu chạm đáy/đá ngầm bất ngờ không thể tự thoát và bắt buộc cần ngoại lực hỗ trợ (tàu kéo, dỡ bớt hàng) — thuộc rủi ro chính được bảo hiểm; còn Nằm cạn (Grounding) xảy ra do thủy triều rút tại vùng nước nông, tàu tự nổi khi nước lên. Vứt hàng xuống biển (Jettison) là hành động tự nguyện theo lệnh thuyền trưởng để cứu nguy chung (nhưng không được bảo hiểm nếu vứt do bản chất hàng tự hỏng như thịt thối), khác với Sóng cuốn (Washing Overboard) là tai nạn bất ngờ do sóng lớn cuốn trôi hàng xếp trên boong.',
      },
      {
        id: 'e07-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Nguyên tắc giải quyết Đâm va khi hai tàu cùng có lỗi',
        points: 0.25,
        keyBullets: [
          'Nêu 3 trường hợp đâm va: 2 tàu không lỗi (tự chịu), 1 bên lỗi 100% (đền hết), 2 bên cùng lỗi.',
          'Khi 2 bên cùng lỗi áp dụng nguyên tắc Trách nhiệm đơn (Single Liability): tính nghĩa vụ mỗi bên theo tỷ lệ lỗi rồi bù trừ, bên có nghĩa vụ lớn hơn trả phần chênh lệch ròng duy nhất.',
        ],
        modelParagraph:
          'Trong tai nạn đâm va có 3 trường hợp: hai bên không lỗi (mỗi bên tự chịu), một bên lỗi hoàn toàn (đền 100% cho bên vô tội) và hai bên cùng có lỗi. Khi hai bên cùng lỗi, pháp luật hàng hải áp dụng nguyên tắc Trách nhiệm đơn (Single Liability): xác định nghĩa vụ bồi thường của mỗi tàu bằng (Tỷ lệ lỗi của mình × Thiệt hại của tàu kia), sau đó bù trừ hai chiều để bên có nghĩa vụ lớn hơn chỉ thanh toán một khoản chênh lệch duy nhất.',
      },
      {
        id: 'e07-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Ví dụ số liệu minh họa Trách nhiệm đơn',
        points: 0.25,
        keyBullets: [
          'VD chuẩn C5: Tàu A lỗi 80% (thiệt hại 100.000 USD) đâm tàu B lỗi 20% (thiệt hại 200.000 USD).',
          'A trả B = 80% × 200.000 = 160.000 USD; B trả A = 20% × 100.000 = 20.000 USD → A trả ròng cho B = 140.000 USD.',
        ],
        modelParagraph:
          'Minh họa số liệu: Tàu A (lỗi 80%, thiệt hại 100.000 USD) đâm va Tàu B (lỗi 20%, thiệt hại 200.000 USD). Nghĩa vụ của A đối với B là 80% × 200.000 = 160.000 USD; nghĩa vụ của B đối với A là 20% × 100.000 = 20.000 USD. Áp dụng Trách nhiệm đơn, Tàu A chỉ phải thanh toán khoản chênh lệch ròng là 160.000 − 20.000 = 140.000 USD cho Tàu B.',
      },
    ],
    caseStudy: {
      name: 'Giải quyết bồi thường đâm va tỷ lệ lỗi 80/20 (C5)',
      context: 'Hai tàu hàng đâm va trên luồng hẹp với tỷ lệ lỗi không cân xứng 80% và 20%.',
      actions: 'Áp dụng Single Liability để tính nhanh khoản thanh toán ròng 140.000 USD giữa hai chủ tàu/hội P&I.',
      lesson: 'Phân biệt chính xác lỗi và loại tai nạn (mắc cạn vs nằm cạn, đâm va) quyết định quyền lợi hàng trăm nghìn USD bảo hiểm.',
    },
  },
  {
    id: 'essay-08',
    code: 'TL · 08',
    chapterId: 'c5',
    priority: 'core',
    title: '4 nhóm rủi ro theo nghiệp vụ Bảo hiểm Hàng hải & Nguyên tắc Nguyên nhân trực tiếp',
    prompt:
      'Phân loại 4 nhóm rủi ro theo nghiệp vụ bảo hiểm hàng hải? Giải thích nguyên tắc "Nguyên nhân trực tiếp" khi giải quyết bồi thường? Doanh nghiệp xuất nhập khẩu cần kiểm soát những điểm nào để tránh rơi vào rủi ro loại trừ? Đưa ra ví dụ minh chứng?',
    sourceRef: 'C5 · Tr. 34–38',
    totalPoints: 1.0,
    keywords: ['Rủi ro chính', 'Rủi ro phụ', 'Rủi ro đặc biệt', 'Rủi ro loại trừ', 'Nguyên nhân trực tiếp', 'Bao bì / Chậm trễ'],
    rubric: [
      {
        id: 'e08-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Phân loại 4 nhóm rủi ro bảo hiểm hàng hải',
        points: 0.25,
        keyBullets: [
          '(1) Rủi ro chính được bảo hiểm: mắc cạn, chìm đắm, cháy nổ, đâm va.',
          '(2) Rủi ro phụ có thể mua thêm: rách, vỡ, gỉ, bẹp, hấp hơi, nước mưa, trộm cắp, móc cẩu.',
          '(3) Rủi ro đặc biệt (mua riêng): chiến tranh, đình công, bạo loạn.',
          '(4) Rủi ro loại trừ (không BH): buôn lậu, cố ý, bao bì sai quy cách, chậm trễ mất thị trường, tàu không đủ khả năng đi biển, đi chệch hướng, chủ tàu phá sản.',
        ],
        modelParagraph:
          'Theo nghiệp vụ bảo hiểm hàng hải, rủi ro được chia thành 4 nhóm: (1) Rủi ro chính được bảo hiểm thông thường (mắc cạn, chìm đắm, cháy nổ, đâm va); (2) Rủi ro phụ có thể thỏa thuận mua thêm (rách, vỡ, han gỉ, hấp hơi, nước mưa, móc cẩu, trộm cắp); (3) Rủi ro đặc biệt chỉ được bảo hiểm khi mua điều khoản riêng (chiến tranh, đình công, bạo loạn); (4) Rủi ro loại trừ tuyệt đối không bồi thường (buôn lậu, lỗi cố ý, bao bì không chuẩn, chậm trễ mất thị trường, tàu không đủ khả năng đi biển, đi chệch hướng vô lý, chủ tàu phá sản).',
      },
      {
        id: 'e08-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Giải thích nguyên tắc Nguyên nhân trực tiếp',
        points: 0.25,
        keyBullets: [
          'Doanh nghiệp bảo hiểm chỉ bồi thường khi rủi ro nằm trong phạm vi bảo hiểm là NGUYÊN NHÂN TRỰC TIẾP (chủ yếu, gần nhất về mặt nhân quả) gây ra tổn thất.',
          'Nếu nguyên nhân trực tiếp thuộc nhóm loại trừ (như chậm trễ hoặc bao bì kém) thì bị từ chối bồi thường.',
        ],
        modelParagraph:
          'Nguyên tắc Nguyên nhân trực tiếp (Proximate Cause) quy định công ty bảo hiểm chỉ chịu trách nhiệm bồi thường khi tổn thất phát sinh trực tiếp từ một rủi ro được bảo hiểm trong đơn, không bị gián đoạn bởi một nguyên nhân loại trừ độc lập. Nếu nguyên nhân trực tiếp dẫn đến hỏng hàng là chậm trễ mất mùa vụ hay bao bì đóng sai chuẩn thì hồ sơ sẽ bị từ chối.',
      },
      {
        id: 'e08-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Biện pháp kiểm soát để tránh bị loại trừ bảo hiểm',
        points: 0.25,
        keyBullets: [
          'Đóng gói bao bì đúng quy chuẩn xuất khẩu, chèn lót chống ẩm/va đập và chụp ảnh kiểm chứng trước khi niêm seal.',
          'Chọn hãng tàu uy tín có tàu đạt chuẩn khả năng đi biển (seaworthiness), tình hình tài chính lành mạnh.',
          'Mua đúng phạm vi bảo hiểm phù hợp đặc tính hàng (mua thêm rủi ro phụ cho hàng dễ ẩm mốc/vỡ và điều khoản chiến tranh nếu đi qua vùng nóng).',
        ],
        modelParagraph:
          'Để không bị từ chối bồi thường do rơi vào nhóm loại trừ, chủ hàng cần: đóng gói đúng quy chuẩn kỹ thuật phù hợp chặng biển và lưu bằng chứng hình ảnh; lựa chọn hãng tàu uy tín bảo đảm tàu đủ khả năng đi biển và minh bạch tài chính; rà soát kỹ đặc tính hàng hóa và tuyến đi để mua thêm rủi ro phụ (hấp hơi, nước mưa) hoặc điều khoản đặc biệt (chiến tranh, đình công) khi cần.',
      },
      {
        id: 'e08-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Case-study minh chứng thực tế',
        points: 0.25,
        keyBullets: [
          'VD lô nông sản xuất khẩu đi châu Âu bị ẩm mốc hấp hơi do thiếu túi hút ẩm và bao bì mỏng hoặc kẹt vùng chiến sự mà không mua điều khoản chiến tranh.',
        ],
        modelParagraph:
          'Case minh chứng: Một lô nông sản khô xuất khẩu đi châu Âu bị hư hỏng do hấp hơi và rách bao bì khi gặp thời tiết xấu. Khi giám định, công ty bảo hiểm phát hiện chủ hàng chỉ mua điều khoản cơ bản (chỉ gồm rủi ro chính) đồng thời đóng bao bì mỏng không đạt quy chuẩn vận tải biển. Kết quả là tổn thất rơi vào nhóm loại trừ "bao bì sai quy cách" và không thuộc rủi ro chính nên không được bồi thường — cho thấy việc mua bảo hiểm không đúng phạm vi và coi nhẹ khâu đóng gói có thể khiến chiến lược Chuyển giao thất bại hoàn toàn.',
      },
    ],
    caseStudy: {
      name: 'Tranh chấp bồi thường lô nông sản xuất khẩu bị hấp hơi & bao bì sai chuẩn',
      context: 'Chủ hàng mua bảo hiểm cơ bản nhưng cắt giảm chất lượng bao bì khi xuất đường biển.',
      actions: 'Cần đồng bộ chuẩn hóa đóng gói (Giảm thiểu) với mua đúng phạm vi bảo hiểm phụ/đặc biệt (Chuyển giao).',
      lesson: 'Bảo hiểm không bảo vệ những sai phạm chủ quan về bao bì, chứng từ hay chọn tàu kém chất lượng.',
    },
  },
  {
    id: 'essay-09',
    code: 'TL · 09',
    chapterId: 'c5',
    priority: 'core',
    title: 'Rủi ro trong Vận tải Hàng không (3 giai đoạn) & Biện pháp kiểm soát 3 bên',
    prompt:
      'Trình bày các nhóm rủi ro chính trong vận tải hàng không theo 3 giai đoạn (giao hàng/booking, vận chuyển, nhận hàng)? Phân tích biện pháp giảm thiểu từ 3 phía (người thuê, người vận chuyển, người nhận)? Đưa ra case-study minh chứng?',
    sourceRef: 'C5 · Tr. 39–51',
    totalPoints: 1.0,
    keywords: ['Booking / đá khô / rớt tải', 'Thiên tai / chim chui động cơ', 'Sai AWB / thông quan Nhật >10kg, TQ >100kg', '3 bên', 'US Airways Hudson'],
    rubric: [
      {
        id: 'e09-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Rủi ro khâu giao hàng/booking và vận chuyển',
        points: 0.25,
        keyBullets: [
          'Giao hàng/booking: hàng quá khổ (oversize), bảo quản lạnh đá khô/gel, hàng nguy hiểm, rớt hàng mùa căng tải, đóng gói sai chuẩn, thiếu C/O hoặc Health Cert; hãng hủy/sai booking.',
          'Vận chuyển: thời tiết xấu (sương mù, bão), tai nạn/chim chui động cơ, chiến tranh, nhân sự (tổ lái/không lưu), trễ transit time, mất mát khi chuyển tải.',
        ],
        modelParagraph:
          'Ở khâu giao hàng và booking, rủi ro gồm hàng quá khổ, yêu cầu bảo quản lạnh bằng đá khô/gel hoặc hàng nguy hiểm đóng sai chuẩn, thiếu chứng từ (C/O, Health Cert), rớt hàng vào mùa cao điểm hoặc hãng hủy/nhầm booking. Ở khâu vận chuyển trên không, rủi ro đến từ thời tiết xấu (sương mù, bão), tai nạn bất ngờ (chim chui động cơ), chiến tranh, sai sót tổ lái/không lưu, trễ thời gian nối chuyến (transit) và mất mát khi chuyển tải.',
      },
      {
        id: 'e09-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Rủi ro khâu nhận hàng & thông quan',
        points: 0.25,
        keyBullets: [
          'Sai lệch số lượng/chất lượng so với Packing List & Manifest.',
          'Không thông quan được do thiếu giấy phép chuyên ngành (VD: thực phẩm >10kg đi Nhật cần kiểm dịch; đồ gỗ >100kg đi Trung Quốc cần giấy phép nhập khẩu).',
          'Sai thông tin trên vận đơn hàng không AWB (airport-to-airport) hoặc hãng không thu được cước.',
        ],
        modelParagraph:
          'Tại khâu nhận hàng, rủi ro nổi bật là sai khác số lượng/chất lượng so với Packing List và Manifest, sai sót thông tin trên vận đơn hàng không AWB (airport-to-airport), hãng vận chuyển không thu được cước và đặc biệt là ách tắc thông quan do thiếu chứng từ đặc thù của nước nhập khẩu (ví dụ thực phẩm trên 10 kg vào Nhật cần kiểm dịch, đồ gỗ trên 100 kg vào Trung Quốc cần giấy phép nhập khẩu).',
      },
      {
        id: 'e09-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Biện pháp giảm thiểu của 3 bên liên quan',
        points: 0.25,
        keyBullets: [
          'Người thuê vận chuyển: đóng gói chuẩn IATA, đặt booking sớm mùa cao điểm, kiểm tra kỹ bộ chứng từ/AWB, mua bảo hiểm.',
          'Người vận chuyển (Hãng bay/Forwarder): bảo dưỡng tàu bay nghiêm ngặt, cập nhật cảnh báo thời tiết, minh bạch lịch bay và phương án nối chuyến dự phòng.',
          'Người nhận hàng: kiểm tra trước quy định nhập khẩu nước đến, đối chiếu Packing List/Manifest và nhận hàng kịp thời tránh phí lưu kho sân bay.',
        ],
        modelParagraph:
          'Kiểm soát rủi ro hàng không cần sự phối hợp của 3 phía: Người thuê vận chuyển phải đóng gói đúng quy chuẩn hàng không (đặc biệt với đá khô/hàng nguy hiểm), đặt chỗ sớm, rà soát kỹ chứng từ/AWB và mua bảo hiểm; Hãng vận chuyển tuân thủ bảo dưỡng kỹ thuật nghiêm ngặt, quản trị năng lực tải và cảnh báo sớm khi delay; Người nhận chủ động kiểm tra quy định kiểm dịch/giấy phép nhập khẩu của nước đến và đối chiếu ngay khi nhận hàng.',
      },
      {
        id: 'e09-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Case-study minh chứng',
        points: 0.25,
        keyBullets: [
          'Case US Airways A320 (chuyến bay 1549 hạ cánh khẩn cấp trên sông Hudson do đàn chim chui hỏng cả 2 động cơ — Slide C5).',
          'Hoặc bổ sung case kẹt thông quan thực phẩm >10kg đi Nhật / gỗ >100kg đi Trung Quốc.',
        ],
        modelParagraph:
          'Case minh chứng (Slide C5): Chuyến bay US Airways A320 (chuyến 1549) ngay sau khi cất cánh đã đâm phải đàn chim khiến cả hai động cơ ngừng hoạt động, buộc cơ trưởng phải hạ cánh khẩn cấp xuống sông Hudson. Sự cố cho thấy dù vận tải hàng không có tiêu chuẩn kỹ thuật cực cao vẫn tồn tại rủi ro bất khả kháng từ thiên nhiên; khả năng đào tạo nhân sự tổ lái và quy trình ứng phó khẩn cấp chuẩn mực đã cứu toàn bộ hành khách và giảm thiểu tối đa thảm họa.',
      },
    ],
    caseStudy: {
      name: 'US Airways A320 sông Hudson & Chứng từ thông quan Nhật/Trung Quốc (C5)',
      context: 'Tai nạn động vật trên không và rủi ro kẹt thông quan tại sân bay quốc tế.',
      actions: 'Đào tạo kịch bản ứng phó khẩn cấp cho phi hành đoàn; áp dụng checklist chứng từ theo ngưỡng quy định nước nhập khẩu.',
      lesson: 'Vận tải hàng không có tốc độ cao nhưng sai sót nhỏ về chứng từ hay thời tiết đều gây chi phí lưu kho và tổn thất rất lớn.',
    },
  },
  {
    id: 'essay-10',
    code: 'TL · 10',
    chapterId: 'c5',
    priority: 'core',
    title: 'Rủi ro Vận tải Đường bộ & Đường sắt — 4 nhóm hàng kỵ đường sắt & Giải pháp',
    prompt:
      'Phân tích 5 rủi ro chính trong vận tải đường bộ? Trình bày các rủi ro đặc thù của vận tải đường sắt và nêu rõ 4 loại hàng KHÔNG NÊN đi đường sắt? Đề xuất giải pháp kiểm soát cho từng phương thức và đưa ví dụ minh chứng?',
    sourceRef: 'C5 · Tr. 52–62',
    totalPoints: 1.0,
    keywords: ['5 rủi ro đường bộ', 'Bắc–Nam ≥2 ngày', 'Giờ cấm xe lớn', 'Hàng lẻ đóng ghép đường sắt', '4 loại hàng không nên đi đường sắt', 'Đóng gói 5 bước & nhãn 5 thông tin'],
    rubric: [
      {
        id: 'e10-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: '5 rủi ro chính trong vận tải đường bộ',
        points: 0.25,
        keyBullets: [
          '(1) Va chạm/tai nạn giao thông.',
          '(2) Hàng dễ hư hỏng trên tuyến đường dài Bắc–Nam (≥ 2 ngày).',
          '(3) Chậm trễ thời gian do tắc đường và khung giờ cấm xe tải lớn vào thành phố.',
          '(4) Cướp giật hàng hóa trên tuyến vắng, ban đêm.',
          '(5) Hư hỏng phương tiện giữa đường.',
        ],
        modelParagraph:
          'Vận tải đường bộ đối mặt 5 rủi ro trọng yếu: (1) Va chạm giao thông; (2) Hư hỏng hàng nhạy cảm nhiệt độ trên các tuyến dài như Bắc–Nam kéo dài từ 2 ngày trở lên; (3) Trễ tiến độ do ùn tắc và khung giờ cấm xe tải trọng lớn vào nội đô; (4) Cướp giật, mất cắp trên các đoạn đường vắng ban đêm; (5) Hư hỏng kỹ thuật phương tiện giữa hành trình.',
      },
      {
        id: 'e10-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Rủi ro đường sắt & 4 loại hàng không nên đi đường sắt',
        points: 0.25,
        keyBullets: [
          'Rủi ro đường sắt: hư hỏng hàng hóa (tỷ lệ tăng dần: Nguyên container < Nguyên toa < Hàng lẻ đóng ghép), thất lạc hàng lẻ, đến muộn (do tai nạn tác động bên ngoài), thời tiết mưa bão dừng tàu.',
          '4 loại hàng KHÔNG NÊN đi đường sắt: (1) Hàng giá trị cao, (2) Rau củ quả tươi, (3) Thực phẩm đông lạnh (toa tàu VN thiếu thiết bị làm lạnh), (4) Thực phẩm tươi sống.',
        ],
        modelParagraph:
          'Trong vận tải đường sắt, rủi ro gồm hư hỏng hàng hóa (nguyên container thấp nhất < nguyên toa < hàng lẻ đóng ghép cao nhất), thất lạc kiện lẻ qua nhiều ga trung gian, chậm trễ do tai nạn giao cắt bên ngoài và dừng tàu khi mưa bão/sương mù. Đặc biệt tại Việt Nam, 4 nhóm hàng KHÔNG NÊN đi đường sắt là: hàng giá trị cao, rau củ quả tươi, thực phẩm đông lạnh (do khoang tàu thiếu hệ thống làm lạnh) và thực phẩm tươi sống.',
      },
      {
        id: 'e10-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Giải pháp kiểm soát cho đường bộ và đường sắt',
        points: 0.25,
        keyBullets: [
          'Đường bộ: GPS giám sát hành trình & chống trộm, bố trí 2 tài xế/xe lạnh cho tuyến Bắc–Nam, lập lịch chạy tránh giờ cấm tải, hợp đồng trạm xe thay thế dự phòng.',
          'Đường sắt: tránh gửi 4 nhóm hàng kỵ tàu hỏa; ưu tiên gom đi nguyên container; với hàng lẻ áp dụng đóng gói 5 bước chắc chắn và dán nhãn đủ 5 thông tin chi tiết.',
        ],
        modelParagraph:
          'Để kiểm soát đường bộ: lắp GPS theo dõi lộ trình, dùng xe lạnh kèm 2 tài xế thay ca cho tuyến Bắc–Nam, hoạch định giờ xuất phát tránh khung giờ cấm nội đô và có mạng lưới phương tiện thay thế dự phòng. Để kiểm soát đường sắt: áp dụng chiến lược Tránh với 4 nhóm hàng cấm kỵ, ưu tiên đóng nguyên container; trường hợp gửi hàng lẻ bắt buộc đóng gói 5 bước chống sốc và dán nhãn ghi đủ 5 thông tin chi tiết để chống thất lạc.',
      },
      {
        id: 'e10-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Ví dụ / Case-study minh chứng',
        points: 0.25,
        keyBullets: [
          'So sánh thực tiễn tuyến phân phối Bắc–Nam: chuyển thực phẩm đông lạnh sang xe tải lạnh đường bộ có kế hoạch xe dự phòng, còn hàng gia dụng bền gom nguyên container đi đường sắt.',
        ],
        modelParagraph:
          'Case minh chứng: Một doanh nghiệp phân phối hàng tiêu dùng tuyến TP.HCM – Hà Nội đã tách riêng 2 luồng vận chuyển: nhóm thủy sản đông lạnh và rau củ tươi tuyệt đối không đưa lên tàu hỏa thường mà dùng đội xe lạnh đường bộ có cảm biến nhiệt độ, gắn GPS và trạm xe dự phòng dọc quốc lộ 1A; trong khi nhóm hàng gia dụng đóng hộp bền được gom đủ chuyến đi nguyên container đường sắt giúp giảm chi phí mà tỷ lệ hư hỏng xuống mức thấp nhất.',
      },
    ],
    caseStudy: {
      name: 'Phân luồng tuyến Bắc–Nam: Xe lạnh đường bộ vs Nguyên container đường sắt',
      context: 'Doanh nghiệp cần cân bằng chi phí và an toàn hàng hóa trên hành trình hơn 1.700 km.',
      actions: 'Áp dụng Tránh (không gửi hàng tươi/lạnh bằng đường sắt) và Giảm thiểu (gom nguyên container, xe lạnh có GPS + xe dự phòng).',
      lesson: 'Chọn đúng phương thức vận tải ngay từ đầu là biện pháp phòng ngừa rủi ro rẻ và hiệu quả nhất.',
    },
  },

  // ===================== CHƯƠNG 6 (3 câu thêm — TRỌNG TÂM) =====================
  {
    id: 'essay-11',
    code: 'TL · 11',
    chapterId: 'c6',
    priority: 'core',
    title: 'Rủi ro Cháy nổ (5 đám cháy A–F, 4 cách chữa cháy) & An toàn Hóa chất trong kho',
    prompt:
      'Trình bày phân loại 5 đám cháy và 4 phương pháp chữa cháy cơ bản trong kho bãi? Phân tích các nguy hại của rủi ro hóa chất trong kho? Doanh nghiệp cần tổ chức kiểm soát cháy nổ và hóa chất như thế nào? Nêu ví dụ minh chứng?',
    sourceRef: 'C6 · Tr. 12–17',
    totalPoints: 1.0,
    keywords: ['5 đám cháy A/B/C/D/F', 'Làm lạnh / Làm ngạt / Cách ly / Ngừng phản ứng', '7 nguy hại sức khỏe', '2 nguy hại môi trường', 'Kho hóa chất tách biệt'],
    rubric: [
      {
        id: 'e11-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Phân loại 5 đám cháy và 4 phương pháp chữa cháy',
        points: 0.25,
        keyBullets: [
          '5 đám cháy: A (chất rắn hữu cơ có than hồng), B (chất lỏng/rắn hóa lỏng), C (chất khí), D (kim loại), F (dầu mỡ động thực vật).',
          '4 phương pháp chữa cháy: Làm lạnh, Làm ngạt, Cách ly và Làm ngừng phản ứng hóa học của sự cháy.',
        ],
        modelParagraph:
          'Năm loại đám cháy trong kho bãi gồm: Loại A (chất rắn hữu cơ như gỗ, giấy, carton có than hồng), Loại B (chất lỏng/rắn hóa lỏng như xăng dầu, dung môi), Loại C (chất khí cháy như gas LPG), Loại D (kim loại cháy như magie, natri) và Loại F (dầu mỡ động thực vật). Bốn phương pháp chữa cháy cơ bản là: Làm lạnh (hạ nhiệt độ), Làm ngạt (giảm oxy), Cách ly (tách chất cháy) và Làm ngừng phản ứng hóa học của đám cháy.',
      },
      {
        id: 'e11-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Phân tích rủi ro hóa chất (7 sức khỏe + 2 môi trường)',
        points: 0.25,
        keyBullets: [
          '7 nguy hại sức khỏe: độc cấp tính, ăn mòn da, tổn thương mắt nghiêm trọng, nhạy cảm hô hấp/da, đột biến tế bào mầm, gây ung thư, độc tính sinh sản.',
          '2 nguy hại môi trường: nguy hại môi trường nước và suy giảm tầng Ozôn.',
        ],
        modelParagraph:
          'Rủi ro hóa chất trong kho gây tác động nghiêm trọng trên hai phương diện: (1) 7 nguy hại đối với sức khỏe con người gồm độc cấp tính, ăn mòn da, tổn thương mắt, nhạy cảm hô hấp/da, đột biến tế bào mầm, gây ung thư và độc tính sinh sản; (2) 2 nguy hại đối với môi trường gồm ô nhiễm nguồn nước và phá hủy tầng Ozôn.',
      },
      {
        id: 'e11-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Giải pháp kiểm soát cháy nổ và hóa chất trong kho',
        points: 0.25,
        keyBullets: [
          'Tách biệt khu hóa chất/dung môi khỏi hàng dễ cháy (carton, giấy, nhựa PS), xây tường ngăn cháy.',
          'Trang bị đúng loại bình chữa cháy theo từng nhóm đám cháy A–F, hệ thống báo khói tự động & Sprinkler, cấm nguồn lửa/hút thuốc.',
          'Niêm yết phiếu an toàn hóa chất (MSDS), trang bị đồ bảo hộ PPE, diễn tập PCCC định kỳ và mua bảo hiểm cháy nổ bắt buộc.',
        ],
        modelParagraph:
          'Kiểm soát toàn diện gồm: thiết kế phân khu tách biệt hóa chất dễ cháy khỏi kho hàng carton/nhựa PS kèm tường ngăn cháy; lắp cảm biến khói–nhiệt, hệ thống Sprinkler và bố trí bình chữa cháy đúng chủng loại từng đám cháy A–F (không dùng nước cho đám cháy loại B, D hay điện); quản lý chặt phiếu an toàn hóa chất (MSDS), trang bị bảo hộ lao động, tập huấn ứng phó sự cố định kỳ và mua bảo hiểm cháy nổ bắt buộc.',
      },
      {
        id: 'e11-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Ví dụ / Case-study minh chứng',
        points: 0.25,
        keyBullets: [
          'VD sự cố cháy lan kho hóa chất/dung môi đặt chung kho carton hoặc kho công nghiệp tách riêng khu dung môi và lắp hệ thống Foam tự động.',
        ],
        modelParagraph:
          'Case minh chứng: Một trung tâm phân phối tổng hợp trước đây để chung thùng dung môi hữu cơ cạnh khu pallet gỗ và thùng carton nhựa PS; khi phát sinh sự cố rò rỉ dung môi kết hợp tia lửa điện xe nâng, nhân viên dùng vòi nước dập lửa khiến dung môi cháy loang rộng hơn. Sau sự cố, doanh nghiệp đã di dời toàn bộ hóa chất sang kho tách biệt đạt chuẩn chống nổ, lắp hệ thống chữa cháy bọt Foam chuyên cho đám cháy loại B và tường ngăn cháy — giảm thiểu triệt để nguy cơ cháy lan và bảo vệ an toàn nhân sự.',
      },
    ],
    caseStudy: {
      name: 'Phân tách kho dung môi (Loại B) và kho carton (Loại A) tại trung tâm phân phối',
      context: 'Lưu chung chất lỏng dễ cháy và vật liệu rắn hữu cơ dẫn đến cháy hỗn hợp khó kiểm soát.',
      actions: 'Di dời kho hóa chất tách biệt, trang bị Foam/CO₂ cho loại B, Sprinkler cho loại A và diễn tập PCCC.',
      lesson: 'Hiểu sai loại đám cháy dẫn đến chọn sai chất chữa cháy, khiến thiệt hại tăng gấp nhiều lần.',
    },
  },
  {
    id: 'essay-12',
    code: 'TL · 12',
    chapterId: 'c6',
    priority: 'core',
    title: 'Hư hỏng hàng hóa, Quy tắc Xếp dỡ An toàn & Phòng chống Mất cắp trong kho',
    prompt:
      'Trình bày 6 dạng hư hỏng sản phẩm trong kho và các quy tắc xếp dỡ – lưu trữ an toàn cho hàng đặc thù? Phân tích nguyên nhân mất cắp/trộm cắp trong kho bãi? Đề xuất giải pháp kiểm soát tổng hợp và nêu case minh chứng?',
    sourceRef: 'C6 · Tr. 9–11, 18–25',
    totalPoints: 1.0,
    keywords: ['6 dạng hư hỏng', 'Hàng nặng gần cửa/tầng thấp', 'PE/PP vs PS', 'Hàng y tế vô trùng', 'Mất cắp: Con người + Môi trường', 'Khung khóa & Camera'],
    rubric: [
      {
        id: 'e12-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: '6 dạng hư hỏng hàng hóa và quy tắc xếp dỡ chung',
        points: 0.25,
        keyBullets: [
          '6 dạng hư hỏng: bốc xếp cẩu thả, đè nén quá tải, lăn/rung xe nâng, độ ẩm, nhiệt độ, dây bẩn/nhiễm mùi.',
          'Quy tắc chung: chọn thiết bị bốc xếp phù hợp 7 yếu tố; hàng nặng & xuất nhập thường xuyên đặt gần cửa và tầng thấp; thùng mở dở phải ghi lại nhãn; hàng cồng kềnh để ngoài bãi có mái che.',
        ],
        modelParagraph:
          'Sáu dạng hư hỏng phổ biến trong kho là bốc xếp cẩu thả, xếp chồng đè nén quá tải, rung lắc/lăn từ xe nâng, độ ẩm cao, nhiệt độ không đạt chuẩn và dây bẩn/nhiễm mùi. Quy tắc xếp dỡ an toàn yêu cầu: xếp hàng theo chủng loại lên pallet, đặt hàng nặng và tần suất xuất nhập cao ở tầng thấp gần cửa ra vào, thùng mở dở bắt buộc ghi lại nhãn số lượng và để hàng cồng kềnh chịu thời tiết ở bãi có mái che.',
      },
      {
        id: 'e12-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Quy tắc lưu trữ cho hàng hóa đặc thù',
        points: 0.25,
        keyBullets: [
          'Chất dẻo: PE/PP bền, còn PS dễ hỏng bởi dung môi hữu cơ và khi lưu lâu trong thùng carton.',
          'Hàng y tế vô trùng: bắt buộc xuất nguyên thùng, không mở lẻ mất vô trùng.',
          'Giấy: xếp khu riêng khô ráo tránh ẩm mốc; Thủy tinh: đệm chống va đập; Hàng giá trị cao: cất khung khóa riêng.',
        ],
        modelParagraph:
          'Với hàng đặc thù: chất dẻo PE/PP có độ bền cao nhưng nhựa PS rất dễ hỏng khi tiếp xúc dung môi hữu cơ hoặc lưu trong thùng carton quá lâu nên phải tách biệt; vật tư y tế vô trùng phải xuất nguyên thùng để đảm bảo vô khuẩn; giấy xếp khu riêng kiểm soát ẩm; thủy tinh lót chống va đập và hàng giá trị cao bắt buộc lưu trong khu khung khóa riêng.',
      },
      {
        id: 'e12-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Nguyên nhân mất cắp (Con người + Môi trường) & Giải pháp',
        points: 0.25,
        keyBullets: [
          '2 nhóm nguyên nhân: Con người (gian lận nội bộ + trộm bên ngoài) và Môi trường (thiếu tường rào, vị trí vắng, sắp xếp lộn xộn, thiếu camera/giám sát).',
          'Giải pháp: tường rào + camera 24/7 + chiếu sáng, khu khung khóa riêng cho hàng giá trị cao, phân quyền thẻ từ, tách người giữ kho với người lập chứng từ và kiểm kê đột xuất.',
        ],
        modelParagraph:
          'Mất cắp trong kho phát sinh từ hai nhóm nguyên nhân: yếu tố con người (cả nội bộ thông đồng lẫn trộm bên ngoài) và yếu tố môi trường (thiếu tường rào, khu vực vắng vẻ, hàng hóa xếp lộn xộn khó kiểm đếm, thiếu giám sát). Biện pháp kiểm soát đồng bộ gồm: nâng cấp hàng rào/camera 24/7, đưa hàng giá trị cao vào khung khóa kiểm soát bằng thẻ từ, tách bạch chức năng thủ kho với kế toán chứng từ và kiểm kê định kỳ/đột xuất.',
      },
      {
        id: 'e12-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Case-study minh chứng',
        points: 0.25,
        keyBullets: [
          'VD kho linh kiện điện tử giảm thất thoát và tỷ lệ vỡ hỏng sau khi thiết lập khung khóa nhóm A, dán nhãn thùng mở dở và đào tạo lái xe nâng.',
        ],
        modelParagraph:
          'Case minh chứng: Một kho phân phối linh kiện điện tử và thiết bị gia dụng từng ghi nhận thất thoát gần 3% giá trị hàng nhỏ đắt tiền và nhiều thùng hàng tầng cao bị móp do xe nâng va chạm. Sau khi tái quy hoạch theo nguyên tắc Chương 6 — đưa hàng nặng xuống tầng 1 gần cửa xuất, gom toàn bộ linh kiện đắt tiền vào lồng sắt có khóa thẻ từ kèm camera góc rộng và yêu cầu ký xác nhận mọi thùng mở dở — tỷ lệ thất thoát giảm xuống dưới 0,2% và giảm hơn 70% hư hỏng do xếp dỡ.',
      },
    ],
    caseStudy: {
      name: 'Tái quy hoạch an toàn và chống thất thoát tại Kho linh kiện điện tử',
      context: 'Kho gặp đồng thời hư hỏng khi nâng hạ hàng nặng tầng cao và thất thoát linh kiện nhỏ giá trị cao.',
      actions: 'Áp dụng quy tắc tầng thấp/gần cửa, khung khóa riêng thẻ từ, camera 24/7 và ghi nhãn lại thùng mở dở.',
      lesson: 'Kỷ luật bố trí mặt bằng (layout) giải quyết đồng thời rủi ro hư hỏng vật lý lẫn rủi ro mất cắp.',
    },
  },
  {
    id: 'essay-13',
    code: 'TL · 13',
    chapterId: 'c6',
    priority: 'core',
    title: 'Rủi ro Tồn kho, Kỹ thuật JIT – ABC – XYZ & Tài trợ rủi ro',
    prompt:
      'Rủi ro hàng tồn kho là gì và biểu hiện ở hai thái cực nào? Trình bày kỹ thuật phân loại ABC, XYZ và cách kết hợp Ma trận 9 ô ABC–XYZ với JIT để kiểm soát tồn kho? Nêu các công cụ tài trợ rủi ro và ví dụ minh họa?',
    sourceRef: 'C6 · Tr. 29–34',
    totalPoints: 1.0,
    keywords: ['Dư thừa vs Thiếu hụt', 'A: 15%/80%, B: 30%/20%, C: 55%/5%', 'X <15%, Y 15–50%, Z >50%', 'AX (JIT) vs AZ (MTO)', 'Quỹ dự phòng / Bảo hiểm'],
    rubric: [
      {
        id: 'e13-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Rủi ro hàng tồn kho và hai thái cực',
        points: 0.25,
        keyBullets: [
          'Hai thái cực: Tồn kho quá mức (ứ đọng vốn, tốn chi phí lưu kho, hết hạn/lỗi thời) vs Thiếu hụt tồn kho (dừng sản xuất vì thiếu NVL, mất đơn hàng và uy tín).',
          'Các nguyên nhân đi kèm: kho không phù hợp, sự cố phần mềm/an ninh, dự báo sai lệch.',
        ],
        modelParagraph:
          'Rủi ro hàng tồn kho là nguy cơ mất cân đối giữa mức dự trữ thực tế và nhu cầu sản xuất–kinh doanh, biểu hiện qua hai thái cực: tồn kho dư thừa (chôn vốn, tăng chi phí bảo quản, hàng hết hạn hoặc lỗi thời) và thiếu hụt tồn kho (gián đoạn dây chuyền sản xuất, giao trễ và mất khách hàng).',
      },
      {
        id: 'e13-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Kỹ thuật ABC, XYZ và kết hợp JIT',
        points: 0.25,
        keyBullets: [
          'ABC theo giá trị (C6 tr.31): A (~15% SL, 80% GT), B (~30% SL, ~20% GT), C (~55% SL, 5% GT).',
          'XYZ theo độ biến thiên cầu: X (ổn định <15%), Y (theo mùa/thị hiếu 15–50%), Z (bất thường khó đoán >50%).',
          'Kết hợp 9 ô ABC–XYZ với JIT: AX lý tưởng nhất cho JIT và đặt hàng tự động; AY cần tồn kho an toàn theo mùa; AZ đặt theo đơn/kiểm soát cực sát; CX mua lô lớn ít lần giảm chi phí đặt hàng.',
        ],
        modelParagraph:
          'Phân loại ABC chia hàng theo tỷ trọng giá trị: nhóm A (~15% số lượng nhưng 80% giá trị), nhóm B (~30% số lượng, ~20% giá trị), nhóm C (~55% số lượng, 5% giá trị). Phân loại XYZ chia theo độ ổn định nhu cầu: nhóm X (biến thiên dưới 15%, dễ dự báo), nhóm Y (theo mùa vụ, biến thiên 15–50%) và nhóm Z (bất thường, biến thiên trên 50%). Khi kết hợp thành ma trận 9 ô: nhóm AX có giá trị cao và cầu ổn định nên áp dụng JIT và đặt hàng tự động tối ưu nhất; nhóm AZ giá trị cao nhưng cầu bất thường nên đặt theo đơn thực tế để tránh đọng vốn; nhóm CX đặt gộp lô lớn ít lần để tiết kiệm chi phí quản lý.',
      },
      {
        id: 'e13-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Các công cụ tài trợ rủi ro (Risk Financing)',
        points: 0.25,
        keyBullets: [
          '3 công cụ chính theo slide C6: (1) Quỹ dự phòng tài chính, (2) Dự trù chi phí đền bù tai nạn/sự cố, (3) Bảo hiểm kho bãi và hàng tồn kho.',
        ],
        modelParagraph:
          'Song song với kiểm soát kỹ thuật, tài trợ rủi ro giúp đảm bảo nguồn tài chính bù đắp tổn thất bất ngờ thông qua 3 công cụ cốt lõi: trích lập Quỹ dự phòng tài chính (tự bảo hiểm cho các hao hụt nhỏ), dự trù khoản Chi phí đền bù tai nạn/sự cố và mua Bảo hiểm kho bãi–hàng tồn kho để chuyển giao tổn thất thảm họa.',
      },
      {
        id: 'e13-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Ví dụ minh họa doanh nghiệp áp dụng ABC–XYZ & JIT',
        points: 0.25,
        keyBullets: [
          'VD doanh nghiệp phân phối thiết bị điện/FMCG phân tách AX (áp JIT với NCC chính), AZ (đặt khi có đơn/ký gửi) và CX (tồn kho đệm rẻ tiền) giúp giảm 20–25% chi phí lưu kho mà không đứt hàng.',
        ],
        modelParagraph:
          'Case minh chứng: Một doanh nghiệp phân phối thiết bị công nghiệp áp dụng ma trận ABC–XYZ đã tách 15% mã linh kiện chủ lực cầu ổn định (AX) sang cơ chế giao hàng JIT định kỳ hàng tuần giúp giảm mạnh vốn lưu kho; chuyển nhóm máy móc đắt tiền cầu thất thường (AZ) sang đặt hàng khi có cọc hoặc hợp đồng ký gửi để tránh tồn đọng; còn nhóm vật tư phụ (CX) nhập lô lớn theo quý để tiết kiệm chi phí đặt hàng và dành nhân lực kiểm kê cho nhóm A.',
      },
    ],
    caseStudy: {
      name: 'Phân tầng chính sách tồn kho bằng Ma trận ABC–XYZ & JIT',
      context: 'Doanh nghiệp thương mại vừa bị đọng vốn ở hàng giá trị cao chậm luân chuyển, vừa thiếu hàng bán chạy.',
      actions: 'Áp dụng JIT cho AX, đặt theo đơn/ký gửi cho AZ, mua gộp ít lần cho CX và trích quỹ dự phòng.',
      lesson: 'Phân loại chính xác theo cả giá trị (ABC) lẫn độ biến thiên nhu cầu (XYZ) giải quyết triệt để nghịch lý thừa–thiếu tồn kho.',
    },
  },

  // ===================== CHƯƠNG 1 – 3 (3 câu nền tảng) =====================
  {
    id: 'essay-14',
    code: 'TL · 14',
    chapterId: 'c1',
    priority: 'foundation',
    title: '4 yếu tố tạo rủi ro Chuỗi cung ứng, Chuẩn ISO 31000 / COSO ERM & Tính phục hồi',
    prompt:
      'Phân tích 4 yếu tố chính làm gia tăng rủi ro trong chuỗi cung ứng hiện đại? So sánh phạm vi trọng tâm của chuẩn mực ISO 31000, COSO ERM và Basel II/III? Trình bày 4 giai đoạn của Tính phục hồi (Resilience) và minh chứng qua Brexit / COVID-19?',
    sourceRef: 'C1 · Tr. 19–39',
    totalPoints: 1.0,
    keywords: ['Biến động thị trường', 'Giá nhiên liệu', 'Pháp lý (Brexit +20–30%)', 'Thiên tai/COVID-19 (70%)', 'ISO 31000 / COSO ERM / Basel', 'Chuẩn bị → Ứng phó → Phục hồi → Học hỏi'],
    rubric: [
      {
        id: 'e14-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: '4 yếu tố tạo rủi ro chuỗi cung ứng',
        points: 0.25,
        keyBullets: [
          '(1) Biến động thị trường (25% tăng chi phí, 40% giảm LN, 60% ảnh hưởng KH, 15% mất KH).',
          '(2) Biến động tăng giá nguyên vật liệu và nhiên liệu.',
          '(3) Thay đổi pháp lý – chính trị – thương mại (VD: Brexit).',
          '(4) Thiên tai và dịch bệnh quy mô lớn (VD: COVID-19).',
        ],
        modelParagraph:
          'Bốn động lực chính tạo nên rủi ro chuỗi cung ứng gồm: biến động nhu cầu thị trường (làm 25% DN tăng chi phí, 40% giảm lợi nhuận và 60% bị ảnh hưởng dịch vụ khách hàng); tăng giá nguyên/nhiên liệu đội chi phí vận tải; biến động pháp lý–chính trị và rào cản thương mại; cùng các cú sốc thiên tai, dịch bệnh toàn cầu.',
      },
      {
        id: 'e14-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'So sánh ISO 31000, COSO ERM và Basel II/III',
        points: 0.25,
        keyBullets: [
          'ISO 31000 (2018): chuẩn toàn cầu cho mọi ngành, tích hợp QTRR vào ra quyết định mọi cấp.',
          'COSO ERM (2017): gắn chặt QTRR với Chiến lược và Hiệu suất doanh nghiệp.',
          'Basel II/III: chuyên sâu tài chính–ngân hàng (an toàn vốn, thanh khoản LCR/NSFR).',
        ],
        modelParagraph:
          'ISO 31000 (phiên bản 2018) cung cấp khung nguyên tắc linh hoạt áp dụng cho mọi ngành nghề, nhấn mạnh lồng ghép QTRR vào quản trị và ra quyết định. COSO ERM (2017) tập trung gắn kết quản trị rủi ro trực tiếp với hoạch định chiến lược và hiệu suất kinh doanh. Trong khi đó, Basel II/III là chuẩn chuyên biệt cho hệ thống tài chính–ngân hàng nhằm kiểm soát rủi ro tín dụng, an toàn vốn và thanh khoản (LCR, NSFR).',
      },
      {
        id: 'e14-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: '4 giai đoạn của Tính phục hồi (Resilience)',
        points: 0.25,
        keyBullets: [
          'Chu trình 4 bước: Chuẩn bị (Prepare) → Ứng phó (Respond) → Phục hồi (Recover) → Học hỏi (Learn).',
          'Kết hợp số hóa (3PL/4PL, TMS/WMS/CRM, AI/Big Data) để nâng năng lực cạnh tranh.',
        ],
        modelParagraph:
          'Tính phục hồi (Resilience) là khả năng hấp thụ cú sốc và nhanh chóng quay lại hoạt động bình thường thông qua chu trình 4 giai đoạn: Chuẩn bị (xây kịch bản, đa dạng nguồn cung) → Ứng phó (kích hoạt kế hoạch khẩn cấp) → Phục hồi (tái lập chuỗi cung ứng) → Học hỏi (cập nhật quy trình và đầu tư công nghệ như TMS/WMS, AI/Big Data).',
      },
      {
        id: 'e14-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Case-study Brexit, COVID-19 hoặc Viettel Post',
        points: 0.25,
        keyBullets: [
          'Brexit: rào cản hải quan mới làm tăng 20–30% chi phí vận hành.',
          'COVID-19: 70% DN gián đoạn chuỗi cung ứng, 45% tăng cước, 60% đổi nhu cầu và 30% đẩy mạnh đầu tư công nghệ.',
          'Viettel Post: ứng dụng TMS/WMS và số hóa quản lý vận đơn tăng khả năng thích ứng.',
        ],
        modelParagraph:
          'Minh chứng thực tế trong Chương 1: Sự kiện Brexit làm thủ tục hải quan phức tạp khiến chi phí vận hành chuỗi cung ứng châu Âu tăng 20–30%. Đại dịch COVID-19 khiến 70% doanh nghiệp toàn cầu bị gián đoạn chuỗi cung ứng, 45% chịu cước tăng cao và thúc đẩy 30% doanh nghiệp đầu tư mạnh vào số hóa. Tại Việt Nam, Viettel Post đã đẩy mạnh hệ thống quản lý vận tải/kho (TMS/WMS) và phân tích dữ liệu giúp rút ngắn thời gian xử lý đơn và nâng cao năng lực cạnh tranh.',
      },
    ],
    caseStudy: {
      name: 'Cú sốc Brexit, COVID-19 & Chuyển đổi số tại Viettel Post (C1)',
      context: 'Các cú sốc địa chính trị và dịch bệnh phơi bày sự mong manh của chuỗi cung ứng phụ thuộc đơn tuyến.',
      actions: 'Áp dụng khung ISO 31000, xây dựng chu trình Resilience 4 bước và đầu tư công nghệ TMS/WMS.',
      lesson: 'Doanh nghiệp phục hồi nhanh nhất không phải doanh nghiệp không gặp rủi ro, mà là đơn vị có chuẩn bị và số hóa sớm.',
    },
  },
  {
    id: 'essay-15',
    code: 'TL · 15',
    chapterId: 'c2',
    priority: 'foundation',
    title: 'Công cụ Nhận diện Rủi ro chuyên sâu: Biểu đồ Bow-Tie & FMEA (DFMEA / PFMEA)',
    prompt:
      'Trình bày cấu trúc và nguyên tắc xây dựng Biểu đồ Bow-Tie? Phân tích phương pháp FMEA (công thức RPN, phân biệt Failure mode vs Defect, DFMEA vs PFMEA)? Nêu điểm mạnh của từng công cụ trong quản trị rủi ro logistics và ví dụ minh họa?',
    sourceRef: 'C2-03 · Tr. 1–49',
    totalPoints: 1.0,
    keywords: ['Top Event', 'Threats + LHS', 'Consequences PAER + RHS', '3 tiêu chí rào cản', 'RPN = O×S×D', 'Failure mode vs Defect', 'DFMEA vs PFMEA'],
    rubric: [
      {
        id: 'e15-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Cấu trúc và quy tắc vàng của Biểu đồ Bow-Tie',
        points: 0.25,
        keyBullets: [
          'Trung tâm: Sự kiện hàng đầu (Top Event — mất kiểm soát mối nguy). Trái: Mối đe dọa (Threats) + Rào cản phòng ngừa (LHS). Phải: Hậu quả PAER (Con người, Tài sản, Môi trường, Danh tiếng) + Rào cản giảm thiểu/phục hồi (RHS).',
          'Quy tắc: hoạt động KHÔNG phải mối nguy; rào cản hợp lệ phải Hiệu quả, Độc lập, Có thể kiểm tra được; không dùng "lỗi con người" làm yếu tố leo thang.',
        ],
        modelParagraph:
          'Biểu đồ Bow-Tie đặt Sự kiện hàng đầu (Top Event — thời điểm mất kiểm soát mối nguy) ở trung tâm. Bên trái liệt kê các Mối đe dọa và Rào cản phòng ngừa (LHS); bên phải thể hiện các Hậu quả theo 4 nhóm PAER (Con người, Tài sản, Môi trường, Danh tiếng) cùng Rào cản giảm thiểu/phục hồi (RHS) và các Yếu tố leo thang. Quy tắc bắt buộc là không nhầm hoạt động với mối nguy, rào cản hợp lệ phải hiệu quả–độc lập–kiểm tra được và không dùng cụm chung chung "lỗi con người" làm yếu tố leo thang.',
      },
      {
        id: 'e15-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: 'Phương pháp FMEA, RPN và DFMEA vs PFMEA',
        points: 0.25,
        keyBullets: [
          'Công thức RPN = Occurrence (O) × Severity (S) × Detection (D).',
          'Phân biệt Failure mode (nguyên nhân/cơ chế lỗi tiềm ẩn) vs Defect (phế phẩm đã xảy ra); lợi thế lớn nhất là TÍNH KỊP THỜI.',
          'DFMEA phân tích thiết kế (vật liệu, hình học, dung sai) vs PFMEA phân tích quy trình vận hành/sản xuất.',
        ],
        modelParagraph:
          'FMEA đánh giá mức ưu tiên rủi ro bằng chỉ số RPN = Occurrence × Severity × Detection. Công cụ phân biệt rõ Failure mode (kiểu lỗi tiềm ẩn) với Defect (lỗi đã phát sinh thành phế phẩm), mang lợi thế lớn nhất là tính kịp thời nhờ phòng ngừa trước. FMEA chia thành DFMEA (phân tích khâu thiết kế: vật liệu, hình học, dung sai) và PFMEA (phân tích khâu quy trình đóng gói, bốc xếp, vận hành) triển khai theo Bước 0 + 5 bước chuẩn.',
      },
      {
        id: 'e15-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Điểm mạnh khi kết hợp Bow-Tie và FMEA trong Logistics',
        points: 0.25,
        keyBullets: [
          'Bow-Tie trực quan hóa toàn cảnh từ nguyên nhân đến hậu quả và chỉ rõ lỗ hổng rào cản bảo vệ.',
          'FMEA định lượng thứ tự ưu tiên xử lý lỗi kỹ thuật/quy trình thông qua điểm RPN.',
        ],
        modelParagraph:
          'Trong logistics, Bow-Tie cực mạnh ở khả năng trực quan hóa mạch lạc các lớp rào cản phòng ngừa và giảm thiểu cho các rủi ro an toàn lớn (cháy kho, rò rỉ nhiên liệu), còn FMEA nổi bật ở việc định lượng thứ tự ưu tiên khắc phục từng điểm lỗi chi tiết trong quy trình đóng gói, bảo quản lạnh hoặc vận hành WMS qua chỉ số RPN.',
      },
      {
        id: 'e15-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Ví dụ minh họa (Kho khí dễ cháy / Quy trình đóng gói)',
        points: 0.25,
        keyBullets: [
          'VD Bow-Tie khí dễ cháy (C2-03): Mối nguy = Khí dễ cháy; Top Event = Rò rỉ khí; LHS = van áp suất, kiểm tra đường ống; RHS = cảm biến khí, ngắt điện tự động, sơ tán.',
          'Hoặc VD PFMEA đóng gói hàng dễ vỡ có RPN cao được ưu tiên cải tiến trước.',
        ],
        modelParagraph:
          'Ví dụ Bow-Tie lưu trữ khí dễ cháy (Slide C2-03): Mối nguy là "Khí dễ cháy dưới áp suất" (không phải hoạt động bơm nạp), Sự kiện hàng đầu là "Rò rỉ khí ra khỏi bồn chứa". Bên trái bố trí rào cản phòng ngừa (van an toàn, kiểm định đường ống định kỳ); bên phải bố trí rào cản giảm thiểu (đầu dò rò khí, hệ thống ngắt nguồn tia lửa tự động, quy trình sơ tán) để ngăn hậu quả cháy nổ lên con người và tài sản.',
      },
    ],
    caseStudy: {
      name: 'Biểu đồ Bow-Tie cho bồn khí dễ cháy (C2-03)',
      context: 'Kho lưu trữ khí/nhiên liệu đối mặt nguy cơ rò rỉ gây cháy nổ diện rộng.',
      actions: 'Tách biệt rào cản phòng ngừa (LHS) với rào cản giảm thiểu (RHS) đảm bảo tính độc lập và kiểm tra được.',
      lesson: 'Nhìn rõ từng lớp rào cản giúp phát hiện ngay điểm yếu trước khi tai nạn thật xảy ra.',
    },
  },
  {
    id: 'essay-16',
    code: 'TL · 16',
    chapterId: 'c3',
    priority: 'foundation',
    title: 'Đánh giá Rủi ro bằng Ma trận 5×5, 5 trục Tính chất rủi ro & Case Logistics ABC',
    prompt:
      'Trình bày cấu trúc Ma trận rủi ro 5×5 và 5 khía cạnh đánh giá mức độ ảnh hưởng? Phân tích 5 trục tính chất rủi ro trong Chương 3? Tại sao đánh giá rủi ro là bước bản lề trước khi chọn chiến lược? Minh họa bằng Case Công ty A – Logistics ABC?',
    sourceRef: 'C3 · Tr. 3–26',
    totalPoints: 1.0,
    keywords: ['Ma trận 5×5 (1–5 / 6–10 / 11–15 / 16–25)', '5 khía cạnh Impact', '5 trục tính chất', 'Logistics ABC (5 sự cố)'],
    rubric: [
      {
        id: 'e16-p1',
        partLabel: 'Ý 1 (0,25đ)',
        questionSubpart: 'Ma trận rủi ro 5×5 và 5 khía cạnh ảnh hưởng',
        points: 0.25,
        keyBullets: [
          'Công thức: Điểm rủi ro = Xác suất (1–5) × Mức độ ảnh hưởng (1–5).',
          '4 ngưỡng chuẩn C3: 1–5 Thấp · 6–10 Trung bình · 11–15 Cao · 16–25 Rất cao.',
          '5 khía cạnh Impact: Tài chính, Vận hành, Uy tín–Khách hàng, Pháp lý, An toàn–Môi trường.',
        ],
        modelParagraph:
          'Ma trận rủi ro 5×5 xác định mức độ nghiêm trọng bằng tích số (Xác suất 1–5 × Mức độ ảnh hưởng 1–5), phân thành 4 cấp chuẩn: 1–5 Thấp, 6–10 Trung bình, 11–15 Cao và 16–25 Rất cao. Khi chấm Mức độ ảnh hưởng không chỉ nhìn vào thiệt hại tiền mà phải đánh giá toàn diện 5 khía cạnh: Tài chính, Vận hành, Uy tín–Khách hàng, Pháp lý và An toàn–Môi trường.',
      },
      {
        id: 'e16-p2',
        partLabel: 'Ý 2 (0,25đ)',
        questionSubpart: '5 trục phân loại tính chất rủi ro',
        points: 0.25,
        keyBullets: [
          '(1) Kiểm soát được vs Không kiểm soát được.',
          '(2) Nội bộ vs Bên ngoài.',
          '(3) Thuần túy (Pure) vs Suy đoán (Speculative).',
          '(4) Ngắn hạn vs Dài hạn.',
          '(5) Cục bộ (Local) vs Hệ thống (Systemic).',
        ],
        modelParagraph:
          'Tính chất rủi ro trong logistics được phân tích qua 5 trục: Kiểm soát được vs Không kiểm soát được; Nội bộ vs Bên ngoài; Thuần túy vs Suy đoán; Ngắn hạn vs Dài hạn; và Cục bộ (xảy ra ở một khâu riêng lẻ) vs Hệ thống (lan truyền làm tê liệt toàn mạng lưới).',
      },
      {
        id: 'e16-p3',
        partLabel: 'Ý 3 (0,25đ)',
        questionSubpart: 'Vai trò bản lề của đánh giá rủi ro',
        points: 0.25,
        keyBullets: [
          'Giúp xếp hạng ưu tiên rủi ro nào cần nguồn lực khẩn cấp (Vùng Đỏ) và rủi ro nào có thể chấp nhận (Vùng Xanh).',
          'Định hướng trực tiếp chọn chiến lược phù hợp (rủi ro nội bộ kiểm soát được → Giảm thiểu; rủi ro bên ngoài tài chính lớn → Chuyển giao/BCP).',
        ],
        modelParagraph:
          'Đánh giá rủi ro là cầu nối bắt buộc từ nhận diện sang hành động: nhờ chấm điểm trên Ma trận 5×5 và xác định tính chất (nội bộ/bên ngoài, cục bộ/hệ thống), doanh nghiệp biết chính xác cần dồn ngân sách xử lý rủi ro nào trước và lựa chọn đúng chiến lược trong 4 chiến lược đối phó.',
      },
      {
        id: 'e16-p4',
        partLabel: 'Ý 4 (0,25đ)',
        questionSubpart: 'Minh họa Case Công ty A – Logistics ABC',
        points: 0.25,
        keyBullets: [
          'Nêu ít nhất 3/5 sự cố Logistics ABC: tàu trễ 3 ngày có điều khoản phạt, container lạnh mất điện 5h hỏng 10% hàng, lỗi WMS 1 ngày (rủi ro hệ thống), giá nhiên liệu tăng 15% (rủi ro suy đoán/bên ngoài), hải quan đổi quy định lưu cảng 2 ngày.',
        ],
        modelParagraph:
          'Trong Case Công ty A – Logistics ABC (Slide C3), doanh nghiệp gặp 5 sự cố khác hẳn nhau về tính chất: lỗi WMS 1 ngày là rủi ro nội bộ mang tính Hệ thống cần ưu tiên Giảm thiểu & BCP (RTO/RPO); container lạnh mất điện 5 tiếng hỏng 10% hàng tác động mạnh lên tài chính–uy tín cần cảm biến IoT/máy phát dự phòng kết hợp bảo hiểm; tàu trễ 3 ngày do kẹt cảng và hải quan đổi quy định là rủi ro bên ngoài cần đàm phán điều khoản bất khả kháng và biên độ thời gian; còn giá nhiên liệu tăng 15% là rủi ro suy đoán dài hạn cần phụ phí nhiên liệu (BAF) và tối ưu tuyến.',
      },
    ],
    caseStudy: {
      name: '5 sự cố đa chiều tại Công ty A – Logistics ABC (C3)',
      context: 'Cùng một quý phát sinh đủ các loại rủi ro nội bộ, bên ngoài, hệ thống, cục bộ và suy đoán.',
      actions: 'Chấm điểm Ma trận 5×5 và phân loại 5 trục tính chất để ưu tiên xử lý lỗi WMS và chuỗi lạnh trước.',
      lesson: 'Đánh giá đúng bản chất và mức độ giúp tránh tình trạng dàn trải nguồn lực hoặc chọn sai công cụ xử lý.',
    },
  },
];
