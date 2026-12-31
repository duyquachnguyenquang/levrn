import type { AbcXyzCell, ComparisonPair, FireClassItem } from './rmaTypes';

export const COMPARISON_PAIRS: ComparisonPair[] = [
  {
    id: 'cmp-traditional-modern',
    code: 'SS · 01',
    title: 'Quan điểm Truyền thống vs Hiện đại về Rủi ro',
    chapterIds: ['c1'],
    isExamHot: true,
    leftTitle: 'Quan điểm Truyền thống',
    rightTitle: 'Quan điểm Hiện đại',
    rows: [
      {
        criterion: 'Bản chất',
        left: 'Chỉ gắn với tổn thất, thiệt hại, tai nạn mang nghĩa tiêu cực.',
        right: 'Là sự không chắc chắn — chứa đựng cả nguy cơ tổn thất lẫn cơ hội tăng trưởng.',
      },
      {
        criterion: 'Cách tiếp cận',
        left: 'Phòng thủ, né tránh, xử lý thụ động sau khi sự cố phát sinh.',
        right: 'Chủ động nhận diện, đo lường, tối ưu hóa chi phí–lợi ích và biến rủi ro thành lợi thế cạnh tranh.',
      },
      {
        criterion: 'Mục tiêu QTRR',
        left: 'Giảm thiểu thiệt hại tài chính trực tiếp.',
        right: 'Ổn định vận hành, nâng cao năng lực phục hồi (Resilience) và phát triển bền vững.',
      },
    ],
    takeaway: 'Luôn nhắc cả 2 quan điểm ngay ý đầu câu tự luận "Thế nào là rủi ro?" để ăn trọn 0,25 điểm.',
  },
  {
    id: 'cmp-peril-hazard',
    code: 'SS · 02',
    title: 'Hiểm họa (Peril) vs Nguy cơ (Hazard)',
    chapterIds: ['c2', 'c5'],
    isExamHot: true,
    leftTitle: 'Hiểm họa (Peril)',
    rightTitle: 'Nguy cơ (Hazard)',
    rows: [
      {
        criterion: 'Vai trò gây tổn thất',
        left: 'Nguyên nhân TRỰC TIẾP, nguyên nhân chính gây ra tổn thất.',
        right: 'Điều kiện/nhân tố làm TĂNG hoặc GIẢM khả năng xảy ra hoặc mức độ thiệt hại của hiểm họa.',
      },
      {
        criterion: 'Ví dụ kho bãi',
        left: 'Hỏa hoạn, lũ lụt, trộm cắp đột nhập.',
        right: 'Kho đặt cạnh xưởng hóa chất, dây điện cũ hở, thiếu camera/tường rào.',
      },
      {
        criterion: 'Ví dụ vận tải',
        left: 'Bão cấp 9 trên biển, đâm va tàu, tai nạn giao thông.',
        right: 'Chở quá tải, tài xế thiếu ngủ, tuyến đường đèo sương mù.',
      },
    ],
    takeaway: 'Mẹo nhớ nhanh: Peril là "cú đánh trực tiếp" (cháy, bão); Hazard là "mồi lửa/yếu tố khuếch đại" (cạnh xưởng hóa chất).',
  },
  {
    id: 'cmp-stranding-grounding',
    code: 'SS · 03',
    title: 'Mắc cạn (Stranding) vs Nằm cạn (Grounding)',
    chapterIds: ['c5'],
    isExamHot: true,
    leftTitle: 'Mắc cạn (Stranding)',
    rightTitle: 'Nằm cạn (Grounding)',
    rows: [
      {
        criterion: 'Nguyên nhân',
        left: 'Tàu đâm vào đá ngầm, bãi cạn bất ngờ ngoài dự kiến.',
        right: 'Tàu chạm đáy tại vùng nước nông do thủy triều rút theo quy luật tự nhiên.',
      },
      {
        criterion: 'Khả năng thoát cạn',
        left: 'Không tự thoát được, PHẢI có ngoại lực (tàu kéo, dỡ bớt hàng) hỗ trợ.',
        right: 'Tự nổi lại bình thường khi thủy triều lên mà không cần ngoại lực.',
      },
      {
        criterion: 'Bảo hiểm hàng hải',
        left: 'Thuộc nhóm rủi ro chính được bảo hiểm.',
        right: 'Không được coi là tai nạn mắc cạn bất ngờ để bồi thường theo điều khoản mắc cạn.',
      },
    ],
    takeaway: 'Từ khóa quyết định trong đề trắc nghiệm C5: "phải có ngoại lực kéo" = Mắc cạn (Stranding).',
  },
  {
    id: 'cmp-jettison-washing',
    code: 'SS · 04',
    title: 'Vứt hàng xuống biển (Jettison) vs Sóng cuốn (Washing Overboard)',
    chapterIds: ['c5'],
    isExamHot: true,
    leftTitle: 'Vứt hàng xuống biển (Jettison)',
    rightTitle: 'Sóng cuốn (Washing Overboard)',
    rows: [
      {
        criterion: 'Tính chất hành động',
        left: 'Hành động TỰ NGUYỆN, có chủ đích theo lệnh thuyền trưởng.',
        right: 'Tai nạn BẤT NGỜ do sóng lớn đánh trôi hàng xếp trên boong.',
      },
      {
        criterion: 'Mục đích',
        left: 'Làm nhẹ tàu để cứu tàu, thủy thủ đoàn và phần hàng hóa còn lại (tổn thất chung).',
        right: 'Không có chủ đích, xảy ra ngoài ý muốn do thời tiết khắc nghiệt.',
      },
      {
        criterion: 'Ngoại lệ bảo hiểm',
        left: 'KHÔNG bảo hiểm nếu vứt hàng do bản chất nội tại của hàng (VD: thịt bị thối rữa).',
        right: 'Thường cần điều kiện xếp hàng trên boong hợp lệ hoặc mua bảo hiểm bổ sung.',
      },
    ],
    takeaway: 'Jettison chỉ được bảo hiểm khi nhằm mục đích cứu nguy chung, không áp dụng cho hàng tự hư hỏng.',
  },
  {
    id: 'cmp-dfmea-pfmea',
    code: 'SS · 05',
    title: 'DFMEA (Thiết kế) vs PFMEA (Quy trình)',
    chapterIds: ['c2'],
    isExamHot: false,
    leftTitle: 'DFMEA (Design FMEA)',
    rightTitle: 'PFMEA (Process FMEA)',
    rows: [
      {
        criterion: 'Đối tượng phân tích',
        left: 'Thiết kế sản phẩm/bao bì: vật liệu, hình học, dung sai, tương thích linh kiện.',
        right: 'Quy trình sản xuất, lắp ráp, đóng gói, bốc xếp, vận hành kho bãi.',
      },
      {
        criterion: 'Thời điểm thực hiện',
        left: 'Trước khi chốt bản vẽ thiết kế và sản xuất thử.',
        right: 'Trước khi vận hành dây chuyền hoặc thay đổi quy trình logistics.',
      },
      {
        criterion: 'Công thức chung',
        left: 'RPN = O × S × D (phòng ngừa Failure mode trước khi thành Defect).',
        right: 'RPN = O × S × D (ưu tiên khắc phục khâu có chỉ số RPN cao nhất).',
      },
    ],
    takeaway: 'Lợi thế lớn nhất của FMEA là tính KỊP THỜI — ngăn chặn Failure mode trước khi biến thành Defect.',
  },
  {
    id: 'cmp-contingency-bcp',
    code: 'SS · 06',
    title: 'Kế hoạch dự phòng (Contingency Plan) vs Kinh doanh liên tục (BCP)',
    chapterIds: ['c4'],
    isExamHot: true,
    leftTitle: 'Contingency Plan',
    rightTitle: 'Business Continuity Plan (BCP)',
    rows: [
      {
        criterion: 'Phạm vi',
        left: 'Tập trung vào MỘT sự cố/rủi ro cụ thể (mất điện kho lạnh, vỡ lô hàng lớn).',
        right: 'Tổng thể toàn doanh nghiệp, đảm bảo các chức năng thiết yếu không sụp đổ.',
      },
      {
        criterion: 'Logic triển khai',
        left: 'Kịch bản phản ứng tức thời: "Nếu X xảy ra → làm ngay bước Y".',
        right: 'Duy trì hoạt động song song trong và sau thảm họa (chuyển sang kho dự phòng, kích hoạt hệ thống backup).',
      },
      {
        criterion: 'Ví dụ cháy kho trung tâm',
        left: 'Sơ tán nhân sự, gọi 114, dùng bình chữa cháy/Sprinkler cô lập đám cháy.',
        right: 'Chuyển điều phối đơn hàng sang kho vệ tinh, thông báo KH, phục hồi dữ liệu WMS theo RTO/RPO.',
      },
    ],
    takeaway: 'Contingency Plan xử lý "ngọn lửa sự cố"; BCP giữ "nhịp thở kinh doanh" trong và sau thảm họa.',
  },
  {
    id: 'cmp-rto-rpo',
    code: 'SS · 07',
    title: 'RTO (Mục tiêu thời gian khôi phục) vs RPO (Mục tiêu điểm khôi phục)',
    chapterIds: ['c4'],
    isExamHot: true,
    leftTitle: 'RTO (Recovery Time Objective)',
    rightTitle: 'RPO (Recovery Point Objective)',
    rows: [
      {
        criterion: 'Đo lường điều gì',
        left: 'Thời gian gián đoạn (downtime) TỐI ĐA cho phép từ lúc gặp sự cố đến khi hệ thống chạy lại.',
        right: 'Lượng dữ liệu TỐI ĐA chấp nhận bị mất (tính ngược về lần sao lưu gần nhất).',
      },
      {
        criterion: 'Hướng thời gian',
        left: 'Hướng về TƯƠNG LAI (sau thời điểm sự cố).',
        right: 'Hướng về QUÁ KHỨ (trước thời điểm sự cố).',
      },
      {
        criterion: 'Ví dụ hệ thống WMS',
        left: 'RTO = 1 giờ: trong vòng 60 phút phải khôi phục WMS để không ách tắc xuất nhập kho.',
        right: 'RPO = 15 phút: phải sao lưu tự động mỗi 15 phút để tối đa chỉ mất 15 phút dữ liệu đơn hàng.',
      },
    ],
    takeaway: 'Nhớ nhanh: T = Time (thời gian phục hồi sau sự cố); P = Point (điểm sao lưu dữ liệu trước sự cố).',
  },
  {
    id: 'cmp-accept-active-passive',
    code: 'SS · 08',
    title: 'Chấp nhận Chủ động (Active) vs Chấp nhận Bị động (Passive)',
    chapterIds: ['c4'],
    isExamHot: true,
    leftTitle: 'Chấp nhận Chủ động (Active)',
    rightTitle: 'Chấp nhận Bị động (Passive)',
    rows: [
      {
        criterion: 'Chuẩn bị trước sự cố',
        left: 'Lập sẵn Kế hoạch dự phòng (Contingency Plan) và trích lập Quỹ dự phòng tài chính/thời gian.',
        right: 'Không chuẩn bị kế hoạch riêng hay quỹ dự phòng; đối mặt và xử lý khi sự cố xảy ra.',
      },
      {
        criterion: 'Khi nào áp dụng',
        left: 'Rủi ro tác động nhỏ–trung bình nhưng có thể ảnh hưởng tiến độ nếu bất ngờ.',
        right: 'Rủi ro vùng Xanh rất thấp, thiệt hại không đáng kể, chi phí lập kế hoạch vượt xa tổn thất.',
      },
      {
        criterion: 'Ví dụ logistics',
        left: 'Dự trù thêm 1 ngày buffer + quỹ phụ phí khi giá nhiên liệu biến động nhẹ 3–5%.',
        right: 'Tắc đường cục bộ nội đô làm trễ 1–2 giờ không bị phạt hợp đồng.',
      },
    ],
    takeaway: 'Trong bài tập 40%, luôn ghi rõ Chấp nhận Chủ động (kèm quỹ/kế hoạch dự phòng) hay Bị động để ăn điểm tối đa.',
  },
];

export const FIRE_CLASSES: FireClassItem[] = [
  {
    code: 'Loại A',
    fuel: 'Chất rắn hữu cơ thông thường',
    examples: 'Gỗ, giấy, bìa carton, vải, pallet gỗ (tạo than hồng khi cháy).',
    recommendedControl: 'Làm lạnh bằng nước, bình bọt hoặc bột ABC.',
  },
  {
    code: 'Loại B',
    fuel: 'Chất lỏng hoặc chất rắn hóa lỏng',
    examples: 'Xăng, dầu diesel, dung môi, sơn, nhựa nóng chảy.',
    recommendedControl: 'Làm ngạt bằng bọt Foam, khí CO₂ hoặc bột BC/ABC (không xịt nước mạnh làm cháy lan).',
  },
  {
    code: 'Loại C',
    fuel: 'Chất khí dễ cháy',
    examples: 'Khí gas LPG, metan, hydro, axetylen rò rỉ.',
    recommendedControl: 'Khóa nguồn cấp khí (Cách ly) + bột khô chữa cháy.',
  },
  {
    code: 'Loại D',
    fuel: 'Kim loại cháy',
    examples: 'Magie, natri, kali, bột nhôm công nghiệp.',
    recommendedControl: 'Bột chữa cháy chuyên dụng cho kim loại (tuyệt đối không dùng nước hay CO₂).',
  },
  {
    code: 'Loại F',
    fuel: 'Dầu mỡ động thực vật',
    examples: 'Dầu ăn công nghiệp, mỡ động vật nhiệt độ cao.',
    recommendedControl: 'Bình chữa cháy hóa chất ướt (Wet Chemical) tạo lớp xà phòng hóa làm ngạt & làm lạnh.',
  },
];

export const FIREFIGHTING_METHODS = [
  {
    name: 'Làm lạnh',
    mechanism: 'Hạ nhiệt độ vùng cháy xuống dưới nhiệt độ bắt cháy (VD: phun nước, hệ thống Sprinkler).',
  },
  {
    name: 'Làm ngạt',
    mechanism: 'Giảm nồng độ oxy xuống dưới ngưỡng duy trì sự cháy (VD: khí CO₂, phủ bọt Foam, chăn chống cháy).',
  },
  {
    name: 'Cách ly',
    mechanism: 'Tách chất cháy ra khỏi vùng lửa, khóa van gas hoặc chia tường ngăn cháy trong kho.',
  },
  {
    name: 'Ngừng phản ứng cháy',
    mechanism: 'Dùng bột chữa cháy/hóa chất ức chế cắt đứt chuỗi phản ứng hóa học của ngọn lửa.',
  },
];

export const ABC_XYZ_MATRIX: AbcXyzCell[] = [
  {
    code: 'AX',
    valueLevel: 'A',
    demandStability: 'X',
    description: 'Giá trị cao (80% GT), nhu cầu ổn định (<15%), độ tin cậy dự báo rất cao.',
    inventoryPolicy: 'Phù hợp nhất cho JIT và đặt hàng tự động theo định mức chặt chẽ.',
  },
  {
    code: 'AY',
    valueLevel: 'A',
    demandStability: 'Y',
    description: 'Giá trị cao, nhu cầu theo mùa/thị hiếu (15–50%), dự báo tin cậy trung bình.',
    inventoryPolicy: 'Dự báo theo mùa vụ kết hợp tồn kho an toàn linh hoạt, kiểm tra thường xuyên.',
  },
  {
    code: 'AZ',
    valueLevel: 'A',
    demandStability: 'Z',
    description: 'Giá trị cao nhưng nhu cầu bất thường (>50%), rất khó dự báo.',
    inventoryPolicy: 'Đặt hàng theo đơn thực tế (Make-to-Order) hoặc kiểm soát sát sao từng lô để tránh đọng vốn lớn.',
  },
  {
    code: 'BX',
    valueLevel: 'B',
    demandStability: 'X',
    description: 'Giá trị trung bình (~20% GT), nhu cầu ổn định (<15%), dự báo đáng tin cậy.',
    inventoryPolicy: 'Đặt hàng tự động định kỳ với mức tồn kho an toàn vừa phải.',
  },
  {
    code: 'BY',
    valueLevel: 'B',
    demandStability: 'Y',
    description: 'Giá trị trung bình, nhu cầu biến động theo mùa (15–50%).',
    inventoryPolicy: 'Đặt hàng theo chu kỳ có điều chỉnh theo mùa cao điểm/thấp điểm.',
  },
  {
    code: 'BZ',
    valueLevel: 'B',
    demandStability: 'Z',
    description: 'Giá trị trung bình, nhu cầu bất thường (>50%), dự báo thấp.',
    inventoryPolicy: 'Đặt hàng khi phát sinh nhu cầu hoặc duy trì tồn kho an toàn chọn lọc.',
  },
  {
    code: 'CX',
    valueLevel: 'C',
    demandStability: 'X',
    description: 'Giá trị thấp (5% GT, 55% SL), nhu cầu ổn định, dễ dự báo.',
    inventoryPolicy: 'Đặt mua lô lớn ít lần để giảm chi phí đặt hàng, quản lý đơn giản.',
  },
  {
    code: 'CY',
    valueLevel: 'C',
    demandStability: 'Y',
    description: 'Giá trị thấp, nhu cầu theo mùa vụ mức trung bình.',
    inventoryPolicy: 'Duy trì tồn kho đệm rẻ tiền, rà soát định kỳ theo quý.',
  },
  {
    code: 'CZ',
    valueLevel: 'C',
    demandStability: 'Z',
    description: 'Giá trị thấp, nhu cầu thất thường khó đoán (>50%).',
    inventoryPolicy: 'Chỉ mua khi có yêu cầu hoặc xem xét loại khỏi danh mục lưu kho thường xuyên.',
  },
];
