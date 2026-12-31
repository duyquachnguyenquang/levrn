import type { CaseStudy } from './rmaTypes';

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'case-an-binh',
    code: 'BT · 01',
    chapterId: 'c4',
    priority: 'core',
    title: 'Workshop Gốm sứ An Bình — Bộ 3 rủi ro Đỏ / Vàng / Xanh',
    sourceRef: 'C4 · Tr. 24–28 (Workshop chuẩn)',
    companyContext:
      'Công ty Gốm sứ An Bình chuyên sản xuất và xuất khẩu gốm mỹ nghệ cao cấp. Hoạt động chuỗi cung ứng hiện đối mặt đồng thời 3 nhóm rủi ro lớn: phụ thuộc nguồn đất sét độc quyền, vỡ hỏng hàng trên chặng vận tải đường dài và chậm giao nhẹ do tắc đường nội đô.',
    overallTakeaway:
      'Đây là bài tập mẫu kinh điển của Chương 4: một doanh nghiệp không bao giờ dùng 1 chiến lược duy nhất cho mọi rủi ro, mà phân tầng theo Ma trận 5×5 (Đỏ → Tránh/Giảm; Vàng → Giảm/Chuyển giao + Trigger; Xanh → Chấp nhận).',
    risks: [
      {
        id: 'ab-r1',
        code: 'RR · 01',
        title: 'Phụ thuộc duy nhất 1 mỏ đất sét nguyên liệu',
        description:
          'Toàn bộ dây chuyền sản xuất phụ thuộc vào 1 nhà cung cấp đất sét duy nhất. Nếu mỏ đóng cửa hoặc gặp thiên tai/tranh chấp (Xác suất 4/5), nhà máy phải ngừng sản xuất hoàn toàn và mất toàn bộ đơn xuất khẩu (Ảnh hưởng 5/5).',
        expectedLikelihood: 4,
        expectedImpact: 5,
        expectedZone: 'critical',
        primaryStrategy: 'avoid',
        acceptableSecondary: 'mitigate',
        strategyExplanation:
          'Điểm rủi ro = 4 × 5 = 20 (Vùng Đỏ — Rất cao). Cần ưu tiên TRÁNH sự phụ thuộc đơn nguồn bằng cách ký hợp đồng đa dạng hóa thêm mỏ đất sét thay thế, kết hợp GIẢM THIỂU bằng tồn kho nguyên liệu an toàn.',
        actionOptions: [
          {
            id: 'a1',
            label: 'Đa dạng hóa nguồn cung: khảo sát và ký hợp đồng với 2 mỏ đất sét dự phòng khác vùng địa lý',
            isCorrect: true,
            feedback: 'Chính xác — triệt tiêu nguyên nhân phụ thuộc duy nhất 1 nguồn cung (Tránh / Giảm xác suất).',
          },
          {
            id: 'a2',
            label: 'Xây dựng định mức tồn kho đất sét an toàn đủ sản xuất 30 ngày',
            isCorrect: true,
            feedback: 'Chính xác — đóng vai trò đệm giảm mức độ ảnh hưởng nếu nguồn chính gián đoạn đột ngột.',
          },
          {
            id: 'a3',
            label: 'Chấp nhận bị động vì mỏ hiện tại đang có giá rẻ nhất thị trường',
            isCorrect: false,
            feedback: 'Sai — rủi ro Vùng Đỏ (20 điểm) đe dọa ngừng toàn bộ nhà máy, tuyệt đối không được chấp nhận bị động.',
          },
        ],
        trigger: 'Mỏ đất sét chính thông báo giảm sản lượng giao > 20% hoặc trễ giao quá 5 ngày liên tiếp.',
        contingencyPlan:
          'Kích hoạt ngay đơn hàng dự phòng với nhà cung cấp thứ 2 và điều tiết sử dụng kho nguyên liệu an toàn cho các đơn xuất khẩu ưu tiên.',
      },
      {
        id: 'ab-r2',
        code: 'RR · 02',
        title: 'Hàng gốm sứ bị vỡ hỏng 10% trong quá trình vận chuyển',
        description:
          'Các lô hàng đi đường dài thường xuyên chịu rung lắc khi bốc xếp và vận tải đường bộ (Xác suất 3/5), gây tỷ lệ vỡ trung bình 10% làm mất lợi nhuận và phải sản xuất bù gấp (Ảnh hưởng 4/5).',
        expectedLikelihood: 3,
        expectedImpact: 4,
        expectedZone: 'high',
        primaryStrategy: 'mitigate',
        acceptableSecondary: 'transfer',
        strategyExplanation:
          'Điểm rủi ro = 3 × 4 = 12 (Vùng Cao / Vàng đậm). Không thể dừng bán hàng (không Tránh được), nên kết hợp GIẢM THIỂU (chuẩn hóa bao bì chống sốc, đào tạo xếp dỡ) với CHUYỂN GIAO (mua bảo hiểm hàng dễ vỡ, thuê 3PL có cam kết bồi thường).',
        actionOptions: [
          {
            id: 'b1',
            label: 'Nâng cấp bao bì: chèn xốp định hình, thùng carton 5 lớp và gắn tem hướng dẫn xếp dỡ',
            isCorrect: true,
            feedback: 'Chính xác — tác động trực tiếp giảm tỷ lệ vỡ hỏng khi va đập (Giảm thiểu).',
          },
          {
            id: 'b2',
            label: 'Mua bảo hiểm hàng hóa dễ vỡ và bổ sung điều khoản bồi thường vượt ngưỡng với đơn vị 3PL',
            isCorrect: true,
            feedback: 'Chính xác — chuyển gánh nặng tài chính khi phát sinh sự cố vỡ lô lớn (Chuyển giao).',
          },
          {
            id: 'b3',
            label: 'Ngừng hoàn toàn việc bán hàng đi các tỉnh xa và xuất khẩu',
            isCorrect: false,
            feedback: 'Sai — chiến lược Tránh ở đây làm mất luôn doanh thu cốt lõi của công ty.',
          },
        ],
        trigger: 'Lô hàng trị giá trên 500 triệu đồng có tỷ lệ vỡ vượt quá 50% khi bàn giao.',
        contingencyPlan:
          'Kế hoạch 3 mốc chuẩn C4: 2 giờ đầu (lập biên bản giám định hiện trường, báo bảo hiểm & khách hàng) → Ngày đầu (ưu tiên dây chuyền sản xuất bù gấp) → Tuần đầu (giao bù bằng phương án nhanh & rà soát lại tiêu chuẩn đóng gói).',
      },
      {
        id: 'ab-r3',
        code: 'RR · 03',
        title: 'Giao hàng nội địa trễ 1–2 ngày do tắc đường cục bộ',
        description:
          'Tắc đường ngắn hạn hoặc sửa chữa cầu đường làm vài chuyến hàng nội địa không gấp bị chậm 1–2 ngày (Xác suất 2/5), không bị phạt hợp đồng và thiệt hại tài chính không đáng kể (Ảnh hưởng 2/5).',
        expectedLikelihood: 2,
        expectedImpact: 2,
        expectedZone: 'low',
        primaryStrategy: 'accept',
        strategyExplanation:
          'Điểm rủi ro = 2 × 2 = 4 (Vùng Xanh — Thấp). Chi phí thuê đường hàng không hay mua xe dự phòng vượt xa thiệt hại → chọn CHẤP NHẬN (chủ động thông báo sớm cho khách và để biên độ thời gian giao hàng linh hoạt).',
        actionOptions: [
          {
            id: 'c1',
            label: 'Chấp nhận rủi ro, cộng biên độ dự phòng thời gian (buffer) và thông báo sớm cho khách khi kẹt xe',
            isCorrect: true,
            feedback: 'Chính xác — tối ưu chi phí theo đúng quy tắc Vùng Xanh.',
          },
          {
            id: 'c2',
            label: 'Chuyển toàn bộ hàng gốm nội địa sang vận chuyển bằng đường hàng không',
            isCorrect: false,
            feedback: 'Sai — chi phí quá đắt so với thiệt hại nhỏ (CBA âm nặng).',
          },
          {
            id: 'c3',
            label: 'Theo dõi định kỳ tỷ lệ trễ để đảm bảo rủi ro không leo thang lên vùng Vàng',
            isCorrect: true,
            feedback: 'Chính xác — chấp nhận rủi ro vẫn đi kèm giám sát định kỳ.',
          },
        ],
        trigger: 'Tần suất trễ tuyến nội địa vượt quá 15% tổng chuyến trong tháng hoặc khách hàng áp điều khoản phạt trễ.',
        contingencyPlan:
          'Nếu vượt ngưỡng kích hoạt, tái đánh giá lên Vùng Vàng và điều chỉnh lịch xuất kho sớm tránh khung giờ cao điểm/cấm tải.',
      },
    ],
  },
  {
    id: 'case-logistics-abc',
    code: 'BT · 02',
    chapterId: 'c3',
    priority: 'core',
    title: 'Công ty A – Logistics ABC (Chuỗi lạnh, Kẹt cảng & Lỗi WMS)',
    sourceRef: 'C3 · Tr. 25–26 + C4 (Áp dụng 4 chiến lược)',
    companyContext:
      'Logistics ABC điều phối chuỗi cung ứng thực phẩm nhập khẩu cho Công ty A. Trong quý gần nhất phát sinh các sự cố điển hình: container lạnh mất điện 5 giờ hỏng 10% lô hàng, hệ thống WMS lỗi 1 ngày và tàu biển đến trễ 3 ngày do kẹt cảng có điều khoản phạt.',
    overallTakeaway:
      'Khi phân tích Case Logistics ABC, cần đánh giá đủ 5 khía cạnh tác động (tài chính, vận hành, uy tín, pháp lý, an toàn) trước khi ghép cặp 4 chiến lược và xác định rõ RTO/RPO cho WMS.',
    risks: [
      {
        id: 'abc-r1',
        code: 'RR · 01',
        title: 'Container lạnh mất điện 5 tiếng làm hỏng 10% lô hàng',
        description:
          'Container lạnh mất nguồn điện tại bãi cảng/xe kéo suốt 5 giờ (Xác suất 3/5), khiến nhiệt độ tăng vượt chuẩn làm hỏng 10% giá trị lô thực phẩm và đối mặt khiếu nại an toàn thực phẩm (Ảnh hưởng 4/5).',
        expectedLikelihood: 3,
        expectedImpact: 4,
        expectedZone: 'high',
        primaryStrategy: 'mitigate',
        acceptableSecondary: 'transfer',
        strategyExplanation:
          'Điểm = 3 × 4 = 12 (Vùng Cao). Áp dụng GIẢM THIỂU bằng cảm biến IoT cảnh báo nhiệt độ tức thời + máy phát điện dự phòng (genset), kết hợp CHUYỂN GIAO qua bảo hiểm hàng đông lạnh có điều khoản hư hỏng máy lạnh.',
        actionOptions: [
          {
            id: 'abc1',
            label: 'Lắp cảm biến nhiệt độ IoT cảnh báo SMS/App theo thời gian thực khi lệch ±1°C và trang bị máy phát genset dự phòng',
            isCorrect: true,
            feedback: 'Chính xác — giảm mạnh cả xác suất mất điện kéo dài lẫn mức độ hư hỏng hàng.',
          },
          {
            id: 'abc2',
            label: 'Mua bảo hiểm hàng lạnh mở rộng rủi ro hỏng máy lạnh và ký SLA bồi thường với bãi cảng',
            isCorrect: true,
            feedback: 'Chính xác — chuyển giao tổn thất tài chính cho đơn vị bảo hiểm/đối tác khai thác.',
          },
          {
            id: 'abc3',
            label: 'Chấp nhận tỷ lệ hỏng 10% vì đây là đặc thù không thể can thiệp',
            isCorrect: false,
            feedback: 'Sai — 10% lô thực phẩm lạnh là thiệt hại tài chính và uy tín rất lớn, hoàn toàn kiểm soát được bằng kỹ thuật.',
          },
        ],
        trigger: 'Nhiệt độ container vượt ngưỡng chuẩn quá 30 phút hoặc mất tín hiệu nguồn điện.',
        contingencyPlan:
          'Điều đội kỹ thuật lạnh khẩn cấp kết nối nguồn dự phòng trong vòng 60 phút; nếu không sửa kịp, sang tải sang container lạnh dự phòng gần nhất.',
      },
      {
        id: 'abc-r2',
        code: 'RR · 02',
        title: 'Hệ thống phần mềm kho WMS lỗi ngừng hoạt động 1 ngày',
        description:
          'Sự cố máy chủ làm phần mềm WMS ngừng hoàn toàn 24 giờ (Xác suất 3/5), gây ách tắc toàn bộ đơn nhập–xuất, sai lệch tồn kho và trễ dây chuyền giao hàng (Ảnh hưởng 5/5 — rủi ro hệ thống).',
        expectedLikelihood: 3,
        expectedImpact: 5,
        expectedZone: 'high',
        primaryStrategy: 'mitigate',
        strategyExplanation:
          'Điểm = 3 × 5 = 15 (Vùng Cao cận Đỏ, tính chất Hệ thống). Ưu tiên GIẢM THIỂU qua kiến trúc sao lưu dự phòng (Cloud backup + thiết lập RTO/RPO rõ ràng) và quy trình BCP xuất nhập thủ công tạm thời.',
        actionOptions: [
          {
            id: 'abc4',
            label: 'Thiết lập máy chủ dự phòng tự động chuyển đổi (failover) với RTO ≤ 1 giờ và sao lưu định kỳ RPO ≤ 15 phút',
            isCorrect: true,
            feedback: 'Chính xác — đảm bảo thời gian dừng và lượng dữ liệu mất ở mức thấp nhất.',
          },
          {
            id: 'abc5',
            label: 'Xây dựng bộ biểu mẫu xuất nhập kho thủ công dự phòng (offline fallback) trong kế hoạch BCP',
            isCorrect: true,
            feedback: 'Chính xác — giúp hàng vẫn lưu thông trong thời gian IT khôi phục hệ thống.',
          },
          {
            id: 'abc6',
            label: 'Quay lại quản lý toàn bộ kho bằng sổ giấy vĩnh viễn để tránh lỗi phần mềm',
            isCorrect: false,
            feedback: 'Sai — bỏ WMS làm tăng sai sót chứng từ và giảm năng lực cạnh tranh nghiêm trọng.',
          },
        ],
        trigger: 'WMS mất kết nối toàn hệ thống quá 15 phút trong khung giờ cao điểm xuất hàng.',
        contingencyPlan:
          'Kích hoạt BCP: IT khôi phục từ bản backup gần nhất (RPO 15 phút) trong vòng 1 giờ (RTO 1 giờ); kho ưu tiên xuất tay các đơn hàng lạnh/khẩn cấp và đồng bộ lại số liệu ngay khi WMS sống lại.',
        rtoRpoNote: 'RTO khuyến nghị: ≤ 1 giờ | RPO khuyến nghị: ≤ 15 phút (sao lưu tự động định kỳ).',
      },
    ],
  },
  {
    id: 'case-warehouse-fire-theft',
    code: 'BT · 03',
    chapterId: 'c6',
    priority: 'core',
    title: 'Trung tâm Phân phối Tổng hợp — Cháy nổ, Hóa chất & Mất cắp',
    sourceRef: 'C6 · Tr. 12–25 + C4 (Áp dụng 4 chiến lược)',
    companyContext:
      'Kho trung tâm 12.000 m² chứa đồng thời hàng thùng carton (nhựa PS, giấy), dung môi đóng can và linh kiện điện tử giá trị cao. Hiện kho nằm gần khu dân cư, một số khu vực góc khuất thiếu camera và chưa tách tường ngăn cháy giữa khu dung môi với khu carton.',
    overallTakeaway:
      'Bài thực hành trọng tâm Chương 6: kết hợp PCCC theo đúng loại đám cháy (A/B), tách biệt hóa chất & nhựa PS, bịt lỗ hổng mất cắp (con người + môi trường) và tài trợ rủi ro bằng bảo hiểm cháy nổ.',
    risks: [
      {
        id: 'wh-r1',
        code: 'RR · 01',
        title: 'Cháy lan giữa khu dung môi hữu cơ (Loại B) và kho giấy/carton (Loại A)',
        description:
          'Dung môi dễ cháy để sát khu carton và nhựa PS mà không có tường ngăn cháy (Xác suất 4/5). Nếu phát sinh tia lửa điện, đám cháy bùng phát hỗn hợp loại A+B thiêu rụi toàn bộ kho hàng hàng chục tỷ đồng và đe dọa tính mạng (Ảnh hưởng 5/5).',
        expectedLikelihood: 4,
        expectedImpact: 5,
        expectedZone: 'critical',
        primaryStrategy: 'avoid',
        acceptableSecondary: 'mitigate',
        strategyExplanation:
          'Điểm = 4 × 5 = 20 (Vùng Đỏ — Thảm họa). Trước hết TRÁNH việc lưu chung dung môi với hàng carton/nhựa PS bằng cách di dời hóa chất sang kho chuyên biệt đạt chuẩn; đồng thời GIẢM THIỂU bằng Sprinkler, bình Foam/CO₂ cho loại B, tường ngăn cháy (Cách ly) và CHUYỂN GIAO phần tài chính qua bảo hiểm cháy nổ bắt buộc.',
        actionOptions: [
          {
            id: 'wh1',
            label: 'Di dời toàn bộ dung môi sang kho hóa chất tách biệt, có tường ngăn cháy và tách khỏi nhựa PS/giấy',
            isCorrect: true,
            feedback: 'Chính xác — loại bỏ trực tiếp nguy cơ cháy lan và tránh dung môi làm hỏng nhựa PS.',
          },
          {
            id: 'wh2',
            label: 'Trang bị đúng chủng loại chữa cháy: Sprinkler/nước cho Loại A và Foam/CO₂/bột BC cho Loại B, cấm tuyệt đối xịt nước mạnh vào dung môi cháy',
            isCorrect: true,
            feedback: 'Chính xác — áp dụng đúng 4 phương pháp chữa cháy (Làm lạnh, Làm ngạt, Cách ly, Ngừng phản ứng cháy).',
          },
          {
            id: 'wh3',
            label: 'Mua bảo hiểm cháy nổ bắt buộc cho kho bãi và hàng tồn kho (Tài trợ rủi ro)',
            isCorrect: true,
            feedback: 'Chính xác — bổ sung lớp chuyển giao tài chính nếu thảm họa xảy ra.',
          },
          {
            id: 'wh4',
            label: 'Chỉ trang bị vòi nước áp lực cao dùng chung cho cả đám cháy dung môi và điện',
            isCorrect: false,
            feedback: 'Sai nguy hiểm — xịt nước vào đám cháy chất lỏng loại B làm cháy lan rộng hơn và gây giật điện.',
          },
        ],
        trigger: 'Cảm biến khói/nhiệt báo động hoặc phát hiện rò rỉ mùi dung môi vượt ngưỡng an toàn.',
        contingencyPlan:
          'Ngắt cầu dao khu vực → sơ tán nhân sự theo lối thoát hiểm → kích hoạt chữa cháy tại chỗ đúng loại đám cháy và gọi 114 → kích hoạt BCP chuyển điều phối đơn sang kho vệ tinh.',
      },
      {
        id: 'wh-r2',
        code: 'RR · 02',
        title: 'Mất cắp linh kiện điện tử giá trị cao tại góc khuất kho',
        description:
          'Linh kiện điện tử nhóm A (giá trị cao, kích thước nhỏ) đang xếp lẫn với hàng phổ thông ở khu vực thiếu camera và không kiểm soát ra vào chặt (Xác suất 3/5), gây thất thoát định kỳ hàng trăm triệu đồng/quý (Ảnh hưởng 4/5).',
        expectedLikelihood: 3,
        expectedImpact: 4,
        expectedZone: 'high',
        primaryStrategy: 'mitigate',
        strategyExplanation:
          'Điểm = 3 × 4 = 12 (Vùng Cao). Áp dụng GIẢM THIỂU đồng bộ cả 2 yếu tố gây mất cắp (Chương 6): Môi trường (xếp hàng giá trị cao vào khung khóa riêng, phủ kín camera, hàng rào) và Con người (phân quyền thẻ từ, kiểm kê chu kỳ nhóm A, đối chiếu chứng từ 2 lớp).',
        actionOptions: [
          {
            id: 'wh5',
            label: 'Chuyển toàn bộ hàng giá trị cao (Nhóm A) vào khu khung khóa riêng biệt, lắp camera 24/7 và kiểm soát ra vào bằng thẻ từ',
            isCorrect: true,
            feedback: 'Chính xác — khớp đúng quy tắc lưu trữ an toàn hàng giá trị cao trong C6.',
          },
          {
            id: 'wh6',
            label: 'Áp dụng kiểm kê chu kỳ sát sao cho nhóm A, ghi nhãn lại ngay mọi thùng mở dở và tách quyền người giữ kho với người lập chứng từ',
            isCorrect: true,
            feedback: 'Chính xác — kiểm soát yếu tố con người nội bộ và chứng từ.',
          },
          {
            id: 'wh7',
            label: 'Xếp hàng giá trị cao ra bãi ngoài trời có mái che cho rộng kho',
            isCorrect: false,
            feedback: 'Sai — bãi ngoài trời có mái che chỉ dành cho hàng cồng kềnh chịu thời tiết, không bao giờ dùng cho hàng giá trị cao.',
          },
        ],
        trigger: 'Sai lệch kiểm kê nhóm A vượt quá 0,5% hoặc phát hiện thùng mở dở không có chữ ký xác nhận.',
        contingencyPlan:
          'Khoanh vùng khu vực, trích xuất dữ liệu camera và nhật ký thẻ từ trong 24 giờ, thực hiện kiểm kê đột xuất toàn bộ mã hàng nhóm A.',
      },
    ],
  },
  {
    id: 'case-maritime-export',
    code: 'BT · 04',
    chapterId: 'c5',
    priority: 'core',
    title: 'Lô hàng Xuất khẩu Đường biển — Chiến sự, Bão cấp 9 & Mất tích',
    sourceRef: 'C5 · Tr. 17–38 + C4 (Bảo hiểm & 4 chiến lược)',
    companyContext:
      'Doanh nghiệp xuất khẩu nông sản và linh kiện từ cảng Cát Lái sang châu Âu qua tuyến biển quốc tế có đi ngang vùng đang xảy ra xung đột vũ trang cục bộ, đồng thời chuẩn bị bước vào mùa bão gió cấp 9–10 trên biển Đông.',
    overallTakeaway:
      'Vận tải biển bắt buộc phân tách chính xác rủi ro nào được bảo hiểm chính (bão ≥ cấp 8, mắc cạn, chìm đắm, đâm va), rủi ro nào phải mua điều khoản đặc biệt (chiến tranh/đình công) và rủi ro nào nên Tránh ngay từ khâu chọn tuyến.',
    risks: [
      {
        id: 'sea-r1',
        code: 'RR · 01',
        title: 'Tuyến tàu đi qua eo biển có xung đột vũ trang và nguy cơ bắt giữ tàu',
        description:
          'Eo biển truyền thống đang xảy ra tấn công tàu thương mại và rủi ro chiến tranh (Xác suất 4/5). Nếu tàu bị tấn công hoặc bắt giữ, lô hàng có thể tổn thất toàn bộ và chậm hàng tháng (Ảnh hưởng 5/5).',
        expectedLikelihood: 4,
        expectedImpact: 5,
        expectedZone: 'critical',
        primaryStrategy: 'avoid',
        acceptableSecondary: 'transfer',
        strategyExplanation:
          'Điểm = 4 × 5 = 20 (Vùng Đỏ). Chiến lược ưu tiên là TRÁNH bằng cách chọn hãng tàu đổi tuyến vòng an toàn (chấp nhận tăng ngày chạy); nếu bất khả kháng đi qua vùng cảnh báo, bắt buộc CHUYỂN GIAO bằng điều khoản bảo hiểm ĐẶC BIỆT (rủi ro chiến tranh — không có trong đơn bảo hiểm thông thường).',
        actionOptions: [
          {
            id: 'sea1',
            label: 'Đổi tuyến vận tải tránh vùng xung đột vũ trang dù thời gian hành trình dài hơn',
            isCorrect: true,
            feedback: 'Chính xác — chiến lược Tránh rủi ro điển hình cho vùng Đỏ.',
          },
          {
            id: 'sea2',
            label: 'Nếu bắt buộc đi gần vùng cảnh báo, mua riêng điều khoản Bảo hiểm Rủi ro đặc biệt (Chiến tranh/Đình công)',
            isCorrect: true,
            feedback: 'Chính xác — chiến tranh/đình công không thuộc rủi ro chính mà phải mua điều khoản đặc biệt.',
          },
          {
            id: 'sea3',
            label: 'Yên tâm vì đơn bảo hiểm hàng hải cơ bản đã tự động chi trả mọi thiệt hại chiến tranh',
            isCorrect: false,
            feedback: 'Sai — theo C5, chiến tranh, đình công, bạo loạn là Rủi ro đặc biệt phải mua thêm riêng.',
          },
        ],
        trigger: 'Cảnh báo hàng hải nâng cấp độ rủi ro an ninh eo biển hoặc hãng tàu ra thông báo phụ phí chiến tranh khẩn cấp.',
        contingencyPlan:
          'Chuyển đơn hàng gấp sang kết hợp biển–không (Sea–Air) hoặc chia lô đi theo tuyến vòng an toàn và cập nhật lịch giao mới với khách hàng châu Âu.',
      },
      {
        id: 'sea-r2',
        code: 'RR · 02',
        title: 'Hàng bị hấp hơi, nước mưa và hư hại do bão gió cấp 9 trên biển',
        description:
          'Mùa mưa bão gió cấp 9–10 có thể gây rò rỉ nước, hấp hơi ẩm mốc nông sản trong container (Xác suất 3/5), ảnh hưởng chất lượng lô hàng và giá trị hợp đồng (Ảnh hưởng 4/5).',
        expectedLikelihood: 3,
        expectedImpact: 4,
        expectedZone: 'high',
        primaryStrategy: 'transfer',
        acceptableSecondary: 'mitigate',
        strategyExplanation:
          'Điểm = 3 × 4 = 12 (Vùng Cao). Không thể kiểm soát bão biển (bên ngoài) → kết hợp CHUYỂN GIAO (mua bảo hiểm chính cho bão gió ≥ cấp 8 kèm điều khoản rủi ro phụ cho hấp hơi/nước mưa) và GIẢM THIỂU (kiểm tra container kín nước, đặt túi hút ẩm, đóng gói đúng quy cách để không bị bảo hiểm loại trừ).',
        actionOptions: [
          {
            id: 'sea4',
            label: 'Đóng gói đúng quy cách chuẩn xuất khẩu, kiểm tra gioăng kín nước container và đặt hạt chống ẩm',
            isCorrect: true,
            feedback: 'Chính xác — vừa giảm thiệt hại vừa tránh rơi vào điều khoản loại trừ "bao bì sai quy cách".',
          },
          {
            id: 'sea5',
            label: 'Mua bảo hiểm hàng hóa mở rộng bao gồm cả rủi ro chính (bão ≥ cấp 8) và rủi ro phụ (nước mưa, hấp hơi)',
            isCorrect: true,
            feedback: 'Chính xác — hấp hơi và nước mưa thuộc nhóm rủi ro phụ, cần kiểm tra phạm vi đơn bảo hiểm.',
          },
          {
            id: 'sea6',
            label: 'Tiết kiệm chi phí bằng cách đóng bao bì mỏng hơn quy chuẩn vì đã có bảo hiểm lo',
            isCorrect: false,
            feedback: 'Sai — bao bì sai quy cách nằm trong danh sách RỦI RO LOẠI TRỪ, bảo hiểm sẽ từ chối bồi thường.',
          },
        ],
        trigger: 'Dự báo áp thấp nhiệt đới mạnh lên thành bão cấp ≥ 8 trên lộ trình tàu dự kiến.',
        contingencyPlan:
          'Phối hợp hãng tàu theo dõi hải trình tránh tâm bão; nếu phát sinh tổn thất tại cảng đến, mời giám định độc lập ngay trước khi dỡ hàng khỏi cảng để lập hồ sơ đòi bồi thường bảo hiểm.',
      },
    ],
  },
  {
    id: 'case-road-rail-fresh',
    code: 'BT · 05',
    chapterId: 'c5',
    priority: 'core',
    title: 'Vận chuyển Thực phẩm Tươi sống & Hàng lẻ Bắc – Nam',
    sourceRef: 'C5 · Tr. 52–62 + C4 (Đường bộ & Đường sắt)',
    companyContext:
      'Một công ty phân phối cần vận chuyển 2 luồng hàng từ TP.HCM ra Hà Nội (hơn 1.700 km): (1) Rau củ quả tươi & thực phẩm đông lạnh; (2) Hàng gia dụng lẻ đóng ghép (LCL). Phòng kế hoạch đang cân nhắc đưa cả 2 luồng lên đường sắt để giảm cước.',
    overallTakeaway:
      'Vận dụng trực tiếp kiến thức đường bộ & đường sắt Chương 5: dùng chiến lược TRÁNH để không đưa 4 nhóm hàng cấm kỵ lên tàu hỏa, và dùng GIẢM THIỂU cho hàng lẻ đường sắt & xe lạnh Bắc–Nam ≥ 2 ngày.',
    risks: [
      {
        id: 'rr-r1',
        code: 'RR · 01',
        title: 'Đưa rau củ tươi và thực phẩm đông lạnh lên toa đường sắt thường',
        description:
          'Toa tàu đường sắt nội địa thiếu hệ thống làm lạnh chuyên dụng và thời gian di chuyển dài (Xác suất hư hỏng 5/5), dẫn đến thối hỏng gần như toàn bộ lô thực phẩm (Ảnh hưởng 4/5).',
        expectedLikelihood: 5,
        expectedImpact: 4,
        expectedZone: 'critical',
        primaryStrategy: 'avoid',
        strategyExplanation:
          'Điểm = 5 × 4 = 20 (Vùng Đỏ). Theo C5, rau củ tươi, thực phẩm đông lạnh và tươi sống thuộc 4 nhóm KHÔNG NÊN đi đường sắt → áp dụng TRÁNH bằng cách chuyển sang xe tải đông lạnh chuyên dụng (đường bộ có kiểm soát nhiệt độ) hoặc đường hàng không cho hàng cao cấp.',
        actionOptions: [
          {
            id: 'rr1',
            label: 'Loại bỏ phương án đi đường sắt cho rau củ & hàng đông lạnh; chuyển sang xe tải lạnh đường bộ hoặc hàng không',
            isCorrect: true,
            feedback: 'Chính xác — áp dụng đúng chiến lược Tránh rủi ro cho 4 nhóm hàng kỵ đường sắt.',
          },
          {
            id: 'rr2',
            label: 'Với tuyến đường bộ Bắc–Nam ≥ 2 ngày, bố trí 2 tài xế thay ca, gắn GPS giám sát nhiệt độ và kế hoạch xe lạnh dự phòng thay thế',
            isCorrect: true,
            feedback: 'Chính xác — xử lý đúng rủi ro hỏng xe và hàng dễ hỏng tuyến dài của đường bộ.',
          },
          {
            id: 'rr3',
            label: 'Vẫn gửi đường sắt thường nhưng bọc thêm một lớp báo giấy cho đỡ tốn tiền',
            isCorrect: false,
            feedback: 'Sai — không đủ duy trì chuỗi lạnh suốt hành trình dài Bắc–Nam.',
          },
        ],
        trigger: 'Xe lạnh đường bộ gặp sự cố động cơ/máy lạnh không khắc phục được trong vòng 2 giờ.',
        contingencyPlan:
          'Điều động xe lạnh thay thế từ trạm liên kết gần nhất trên quốc lộ 1A để sang tải khẩn cấp và thông báo cập nhật ETA cho kho Hà Nội.',
      },
      {
        id: 'rr-r2',
        code: 'RR · 02',
        title: 'Hư hỏng và thất lạc hàng gia dụng lẻ đóng ghép (LCL) trên đường sắt',
        description:
          'Hàng gia dụng bền có thể đi đường sắt tiết kiệm cước, nhưng vì là hàng lẻ đóng ghép nên phải bốc xếp nhiều lần qua các ga trung gian (Xác suất 3/5), dễ va đập rách vỡ hoặc thất lạc kiện (Ảnh hưởng 3/5).',
        expectedLikelihood: 3,
        expectedImpact: 3,
        expectedZone: 'medium',
        primaryStrategy: 'mitigate',
        acceptableSecondary: 'transfer',
        strategyExplanation:
          'Điểm = 3 × 3 = 9 (Vùng Trung bình/Vàng). Áp dụng GIẢM THIỂU qua quy trình đóng gói 5 bước, dán nhãn đủ 5 thông tin chi tiết hoặc gom đủ hàng đi nguyên container; bổ sung CHUYỂN GIAO bằng bảo hiểm hàng vận chuyển nội địa.',
        actionOptions: [
          {
            id: 'rr4',
            label: 'Thực hiện đóng gói chắc chắn 5 bước và dán nhãn rõ đủ 5 thông tin chi tiết trên từng kiện hàng',
            isCorrect: true,
            feedback: 'Chính xác — biện pháp cốt lõi giảm hư hỏng và thất lạc hàng lẻ đường sắt (C5).',
          },
          {
            id: 'rr5',
            label: 'Gom đơn định kỳ nâng từ hàng lẻ đóng ghép lên gửi nguyên container để giảm tỷ lệ hư hỏng xuống mức thấp nhất',
            isCorrect: true,
            feedback: 'Chính xác — nguyên container có tỷ lệ hư hỏng thấp nhất trong 3 hình thức đường sắt.',
          },
          {
            id: 'rr6',
            label: 'Không ghi tên người nhận và số kiện lên thùng để giao nhanh hơn',
            isCorrect: false,
            feedback: 'Sai — thiếu thông tin nhãn là nguyên nhân trực tiếp gây thất lạc hàng lẻ tại ga.',
          },
        ],
        trigger: 'Phát hiện thiếu kiện hoặc rách vỡ bao bì khi đối chiếu biên bản giao nhận tại ga đến.',
        contingencyPlan:
          'Lập biên bản thương vụ ngay tại ga có xác nhận của nhân viên đường sắt, tra soát mã kiện tại các ga trung gian trong 24 giờ và kích hoạt bồi thường theo hợp đồng.',
      },
    ],
  },
  {
    id: 'case-air-customs-cold',
    code: 'BT · 06',
    chapterId: 'c5',
    priority: 'core',
    title: 'Xuất khẩu Hàng không — Chứng từ Kiểm dịch, Đá khô & Rớt tải',
    sourceRef: 'C5 · Tr. 39–51 + C4 (Vận tải Hàng không)',
    companyContext:
      'Doanh nghiệp xuất khẩu lô thực phẩm chế biến đặc sản 35 kg đi Nhật Bản và lô mẫu nội thất gỗ 150 kg đi Trung Quốc bằng đường hàng không vào mùa cao điểm cuối năm.',
    overallTakeaway:
      'Rủi ro hàng không tập trung mạnh ở khâu trước bay (booking, hàng đặc biệt/đá khô, mùa cao điểm) và khâu thông quan (chứng từ C/O, Health Cert, kiểm dịch, AWB) — hoàn toàn kiểm soát tốt bằng Giảm thiểu quy trình.',
    risks: [
      {
        id: 'air-r1',
        code: 'RR · 01',
        title: 'Hàng bị giữ lại không thông quan tại sân bay Nhật & Trung Quốc',
        description:
          'Lô thực phẩm 35 kg (> 10 kg) đi Nhật thiếu giấy kiểm dịch thực vật/động vật và lô đồ gỗ 150 kg (> 100 kg) đi Trung Quốc chưa xin giấy phép nhập khẩu (Xác suất 4/5), có nguy cơ bị tiêu hủy hoặc phạt lưu kho sân bay cực đắt (Ảnh hưởng 4/5).',
        expectedLikelihood: 4,
        expectedImpact: 4,
        expectedZone: 'critical',
        primaryStrategy: 'mitigate',
        acceptableSecondary: 'avoid',
        strategyExplanation:
          'Điểm = 4 × 4 = 16 (Vùng Đỏ). Phải dùng GIẢM THIỂU triệt để bằng checklist kiểm tra chứng từ bắt buộc (C/O, Health Cert, giấy kiểm dịch, giấy phép NK, đối chiếu AWB và Packing List) trước khi giao hàng ra sân bay; nếu chưa đủ giấy phép thì TRÁNH xuất bay ngay để không bị giữ hàng tại cảng đích.',
        actionOptions: [
          {
            id: 'air1',
            label: 'Áp dụng danh mục kiểm tra chứng từ 2 lớp trước khi xuất kho: kiểm dịch cho thực phẩm > 10kg đi Nhật và giấy phép NK cho gỗ > 100kg đi TQ',
            isCorrect: true,
            feedback: 'Chính xác — khớp sát các ngưỡng chứng từ thực tế trong bài giảng C5.',
          },
          {
            id: 'air2',
            label: 'Đối chiếu chính xác tên người nhận, số kiện, trọng lượng giữa AWB (airport-to-airport) với Manifest và Packing List',
            isCorrect: true,
            feedback: 'Chính xác — ngăn chặn rủi ro sai chứng từ tại khâu nhận hàng.',
          },
          {
            id: 'air3',
            label: 'Cứ cho hàng bay trước rồi bổ sung giấy kiểm dịch sau khi hàng hạ cánh',
            isCorrect: false,
            feedback: 'Sai — phí lưu kho hàng không cực cao và thực phẩm quá hạn sẽ bị buộc tiêu hủy.',
          },
        ],
        trigger: 'Phát hiện thiếu bất kỳ chứng từ chuyên ngành nào 24 giờ trước giờ cắt máng (cut-off time).',
        contingencyPlan:
          'Tạm hoãn chuyển sang chuyến bay kế tiếp (dời booking trước cut-off) để bổ sung đủ bộ chứng từ thay vì để hàng kẹt tại hải quan nước nhập khẩu.',
      },
      {
        id: 'air-r2',
        code: 'RR · 02',
        title: 'Rớt tải (offload) mùa cao điểm và tăng nhiệt do đóng đá khô sai chuẩn',
        description:
          'Mùa cao điểm cuối năm hãng bay thường căng tải khiến hàng dễ bị rớt chuyến (Xác suất 3/5), đồng thời nếu đóng gói đá khô/gel lạnh không chuẩn IATA sẽ bị từ chối vận chuyển hoặc hỏng hàng (Ảnh hưởng 3/5).',
        expectedLikelihood: 3,
        expectedImpact: 3,
        expectedZone: 'medium',
        primaryStrategy: 'mitigate',
        acceptableSecondary: 'transfer',
        strategyExplanation:
          'Điểm = 3 × 3 = 9 (Vùng Trung bình). Áp dụng GIẢM THIỂU (đặt chỗ booking sớm qua đại lý GSA uy tín, đóng gói bảo quản lạnh đúng chuẩn hàng nguy hiểm/đá khô) kết hợp CHUYỂN GIAO (thuê forwarder hàng không chuyên trách có cam kết chỗ).',
        actionOptions: [
          {
            id: 'air4',
            label: 'Đặt booking sớm trước 5–7 ngày trong mùa cao điểm và phân bổ qua 2 hãng hàng không dự phòng',
            isCorrect: true,
            feedback: 'Chính xác — giảm mạnh xác suất rớt hàng mùa căng tải.',
          },
          {
            id: 'air5',
            label: 'Đóng gói thùng giữ nhiệt đạt chuẩn IATA với lượng đá khô/gel lạnh dự phòng thêm 24 giờ trễ transit',
            isCorrect: true,
            feedback: 'Chính xác — vừa qua cửa an ninh hàng không vừa chịu được thời gian transit kéo dài.',
          },
          {
            id: 'air6',
            label: 'Khai báo sai tên hàng để không phải kiểm tra đá khô',
            isCorrect: false,
            feedback: 'Sai nghiêm trọng — vi phạm an toàn hàng không, có thể bị phạt pháp lý và cấm bay.',
          },
        ],
        trigger: 'Hãng bay thông báo delay > 6 giờ hoặc rớt chuyến đối với lô thực phẩm lạnh.',
        contingencyPlan:
          'Chuyển hàng ngay vào kho lạnh sân bay để bảo quản tạm và tái đặt chuyến bay gần nhất của hãng dự phòng.',
      },
    ],
  },
  {
    id: 'case-abc-xyz-inventory',
    code: 'BT · 07',
    chapterId: 'c6',
    priority: 'core',
    title: 'Quản trị Tồn kho Bằng Ma trận ABC–XYZ & Chống Đứt gãy',
    sourceRef: 'C6 · Tr. 29–34 + C4 (JIT, ABC–XYZ & 4 chiến lược)',
    companyContext:
      'Một công ty phân phối thiết bị điện và phụ tùng công nghiệp đang tồn kho ứ đọng lớn nhưng vẫn thường xuyên cháy hàng ở nhóm linh kiện chủ lực. Dữ liệu phân tích cho thấy danh mục gồm: linh kiện cốt lõi AX (giá trị cao, cầu ổn định <15%), máy móc đặc thù AZ (giá trị cao, cầu thất thường >50%) và ốc vít phụ kiện CX (giá trị thấp, cầu ổn định).',
    overallTakeaway:
      'Ứng dụng trực tiếp Ma trận 9 ô ABC–XYZ (Chương 6) kết hợp 4 chiến lược (Chương 4) giúp phân bổ vốn tồn kho thông minh thay vì áp một chính sách cào bằng.',
    risks: [
      {
        id: 'inv-r1',
        code: 'RR · 01',
        title: 'Trữ sẵn quá nhiều hàng nhóm AZ gây đọng vốn lớn và lỗi thời',
        description:
          'Mặt hàng nhóm AZ chiếm giá trị đơn vị rất cao nhưng nhu cầu biến thiên > 50% bất thường (Xác suất tồn đọng 4/5). Nếu đặt trữ kho như hàng phổ thông sẽ gây chôn vốn hàng tỷ đồng và nguy cơ lỗi thời công nghệ (Ảnh hưởng 4/5).',
        expectedLikelihood: 4,
        expectedImpact: 4,
        expectedZone: 'critical',
        primaryStrategy: 'avoid',
        acceptableSecondary: 'transfer',
        strategyExplanation:
          'Điểm = 4 × 4 = 16 (Vùng Đỏ). TRÁNH rủi ro đọng vốn bằng cách chuyển sang mô hình đặt hàng theo đơn thực tế (Make-to-Order / đặt khi có cọc) hoặc CHUYỂN GIAO rủi ro tồn kho qua thỏa thuận ký gửi (consignment) với nhà cung cấp.',
        actionOptions: [
          {
            id: 'inv1',
            label: 'Áp dụng chính sách đặt hàng theo đơn thực tế (có đặt cọc) thay vì nhập trữ kho đại trà cho nhóm AZ',
            isCorrect: true,
            feedback: 'Chính xác — triệt tiêu rủi ro chôn vốn và lỗi thời ở nhóm giá trị cao, cầu bất thường.',
          },
          {
            id: 'inv2',
            label: 'Đàm phán hợp đồng ký gửi (consignment) hoặc cam kết giao nhanh với nhà cung cấp để chia sẻ rủi ro tồn kho',
            isCorrect: true,
            feedback: 'Chính xác — kết hợp Chuyển giao/Chia sẻ rủi ro hiệu quả.',
          },
          {
            id: 'inv3',
            label: 'Nhập sẵn tồn kho nhóm AZ đủ bán cả năm để lúc nào cũng có sẵn',
            isCorrect: false,
            feedback: 'Sai — đi ngược hoàn toàn nguyên tắc quản trị nhóm AZ, gây đọng vốn và hư hỏng/lỗi thời cực lớn.',
          },
        ],
        trigger: 'Tuổi tồn kho nhóm AZ vượt quá 90 ngày không có phát sinh đơn hàng.',
        contingencyPlan:
          'Kích hoạt chính sách chiết khấu giải phóng hàng hoặc đàm phán trả đổi linh kiện với nhà sản xuất theo điều khoản hợp đồng.',
      },
      {
        id: 'inv-r2',
        code: 'RR · 02',
        title: 'Thiếu hụt đột xuất linh kiện nhóm AX gây dừng dây chuyền lắp ráp',
        description:
          'Nhóm AX chiếm phần lớn giá trị (80% GT) với nhu cầu rất ổn định (<15%), nhưng nếu nhà cung cấp giao trễ vài ngày (Xác suất 3/5) sẽ làm dừng toàn bộ dây chuyền (Ảnh hưởng 4/5).',
        expectedLikelihood: 3,
        expectedImpact: 4,
        expectedZone: 'high',
        primaryStrategy: 'mitigate',
        strategyExplanation:
          'Điểm = 3 × 4 = 12 (Vùng Cao). Với nhóm AX có độ tin cậy dự báo rất cao, dùng GIẢM THIỂU qua đặt hàng tự động kết hợp JIT chuẩn hóa, điểm đặt hàng lại (ROP) và tồn kho an toàn tinh gọn.',
        actionOptions: [
          {
            id: 'inv4',
            label: 'Áp dụng mô hình JIT kết hợp đặt hàng tự động theo điểm tái đặt hàng (ROP) và dự báo chính xác',
            isCorrect: true,
            feedback: 'Chính xác — nhóm AX là đối tượng lý tưởng nhất cho JIT và tự động hóa.',
          },
          {
            id: 'inv5',
            label: 'Duy trì nhà cung cấp phụ cho các mã AX tối quan trọng để bù kịp nếu NCC chính chậm',
            isCorrect: true,
            feedback: 'Chính xác — ngăn chặn đứt gãy dây chuyền sản xuất.',
          },
          {
            id: 'inv6',
            label: 'Bỏ mặc không cần kiểm kê nhóm AX để tập trung đếm ốc vít nhóm CX',
            isCorrect: false,
            feedback: 'Sai — phải dồn nguồn lực kiểm soát sát nhóm A (80% giá trị), nhóm CX chỉ cần quản lý đơn giản.',
          },
        ],
        trigger: 'Tồn kho thực tế mã AX giảm xuống chạm mức tồn kho an toàn trong khi đơn hàng đang về bị báo trễ.',
        contingencyPlan:
          'Kích hoạt đơn giao nhanh (express) từ nhà cung cấp dự phòng và ưu tiên phân bổ linh kiện cho các đơn hàng có điều khoản phạt trễ cao nhất.',
      },
    ],
  },
  {
    id: 'case-supply-disruption',
    code: 'BT · 08',
    chapterId: 'c2',
    priority: 'foundation',
    title: 'Đóng cảng Quốc tế & Đứt gãy Chuỗi cung ứng Thiết bị Y tế',
    sourceRef: 'C2-01 · Tr. 24 + C1 (COVID-19) + C4 (Chiến lược)',
    companyContext:
      'Một công ty thiết bị y tế nhập khẩu linh kiện chính từ cảng lớn tại Trung Quốc bằng đường biển. Nguy cơ đóng cảng đột ngột do dịch bệnh/thiên tai đe dọa đứt gãy toàn bộ hợp đồng cung cấp cho bệnh viện.',
    overallTakeaway:
      'Kết hợp nhận diện kịch bản (Scenario Analysis — Chương 2), năng lực phục hồi (Resilience — Chương 1) và bộ 4 chiến lược + BCP (Chương 4) giúp doanh nghiệp ứng phó chủ động với cú sốc bên ngoài.',
    risks: [
      {
        id: 'med-r1',
        code: 'RR · 01',
        title: 'Cảng xuất hàng đóng cửa đột ngột làm đứt gãy nguồn linh kiện y tế',
        description:
          'Dịch bệnh hoặc bão lớn đóng cảng xuất khẩu chủ lực (Xác suất 3/5), khiến lô linh kiện bị kẹt nhiều tuần và không kịp giao thiết bị cứu chữa cho bệnh viện (Ảnh hưởng 5/5).',
        expectedLikelihood: 3,
        expectedImpact: 5,
        expectedZone: 'high',
        primaryStrategy: 'mitigate',
        acceptableSecondary: 'transfer',
        strategyExplanation:
          'Điểm = 3 × 5 = 15 (Vùng Cao cận Đỏ). Không thể ngăn cảng đóng cửa (bên ngoài) → áp dụng GIẢM THIỂU bằng Phân tích kịch bản (chuẩn bị sẵn tuyến đường sắt liên vận Á–Âu / đường hàng không thay thế), đa dạng hóa NCC và tồn kho chiến lược.',
        actionOptions: [
          {
            id: 'med1',
            label: 'Xây dựng kịch bản What-if sẵn sàng chuyển tuyến sang đường sắt liên vận hoặc hàng không khi cảng biển phong tỏa',
            isCorrect: true,
            feedback: 'Chính xác — bám sát case công ty thiết bị y tế trong bài giảng C2-01.',
          },
          {
            id: 'med2',
            label: 'Mở rộng mạng lưới nhà cung cấp ở ít nhất 2 quốc gia khác nhau và duy trì kho đệm linh kiện lõi',
            isCorrect: true,
            feedback: 'Chính xác — nâng cao tính phục hồi (Resilience) cho toàn chuỗi.',
          },
          {
            id: 'med3',
            label: 'Chờ đến khi cảng mở cửa trở lại rồi mới thông báo cho bệnh viện',
            isCorrect: false,
            feedback: 'Sai — phản ứng thụ động gây mất uy tín và thiệt hại pháp lý/xã hội rất lớn.',
          },
        ],
        trigger: 'Cảng xuất khẩu công bố hạn chế tàu cập bến hoặc thời gian chờ thông quan kéo dài quá 7 ngày.',
        contingencyPlan:
          'Kích hoạt ngay hợp đồng vận tải đa phương thức dự phòng (đường sắt/hàng không) cho 30% sản lượng linh kiện khẩn cấp và điều phối từ kho đệm trong thời gian chuyển tuyến.',
      },
    ],
  },
];
