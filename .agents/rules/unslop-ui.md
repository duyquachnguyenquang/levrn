---
description: LEVRN Unslop UI Standards — Sharp, disciplined, academic interface rules enforced on all future UI edits.
---

# LEVRN UNSLOP UI RULES

Mọi màn hình, component, modal, bảng dữ liệu và trang mới trong dự án LEVRN **BẮT BUỘC** tuân thủ hướng thiết kế và 5 quy chuẩn sau:

## Direction
- **Product:** Không gian quản lý học tập đại học cho sinh viên theo dõi lịch học, môn học, điểm GPA 4.0, đồ án nhóm và tự ôn trắc nghiệm.
- **Character:** Sắc nét, kỷ luật, học thuật.
- **World:** Sổ tay thời gian biểu & bảng điều khiển học vụ — bề mặt than chì trung tính, viền mảnh hairline, cột dữ liệu thẳng hàng.
- **Moments:** (1) Lịch học tuần & tiến độ thực tế trên Dashboard, (2) Bảng điểm GPA 4.0 và chế độ làm bài trắc nghiệm tập trung.
- **Signature:** Thẻ mã môn học đơn sắc cố định chiều rộng (`w-14`, font mono) tạo trục gióng dọc xuyên suốt mọi bảng.

## 1. Motion (Không slop animation)
- **CẤM `transition-all`**: Chỉ dùng transition đích danh (`transition-colors`, `transition-opacity`, `transition-transform`, `transition-[background-color,border-color,color]`).
- **CẤM `hover:scale-*` và `hover:-translate-y-*`** trên card/button: Hover chỉ đổi bề mặt, màu hoặc viền; chỉ dùng `active:scale-95` khi nhấn.
- **CẤM `animate-pulse` / `animate-ping` / `animate-bounce`** trên phần tử tĩnh (chấm thông báo, trạng thái không phải tín hiệu live thực sự). Chỉ giữ `animate-spin` cho trạng thái đang tải thực tế.

## 2. Typography (Không weight 900, không uppercase giãn rộng)
- **Giới hạn weight từ 400 đến 700**: Không dùng `font-black` (900) hay `font-extrabold` (800). Dùng `font-medium` (500) cho nhãn/nút, `font-semibold` (600) cho tiêu đề phụ/header bảng, `font-bold` (700) cho tiêu đề chính và chỉ số lớn.
- **Sentence case thay vì `uppercase tracking-wider`**: Tiêu đề cột bảng, nhãn thẻ thống kê, nhãn input dùng chữ hoa chữ cái đầu (Sentence case) để tiếng Việt có dấu đọc tự nhiên, thoáng mắt.
- **CẤM `tracking-tight` trên chữ nhỏ (`text-xs`, `text-[11px]`, `text-[10px]`)**: Chỉ dùng tracking âm trên tiêu đề lớn (`text-xl` trở lên).
- **CẤM `italic`** để nhấn mạnh ghi chú/trạng thái trống; phân biệt bằng màu `text-muted-foreground`.
- Luôn dùng `tabular-nums` (font mono) cho số liệu, điểm số, thời gian và đếm ngược.

## 3. Surfaces, Glows & Adaptive Neon Color Discipline
- **CẤM colored glows (`shadow-[0_0_...]`), blurred color blobs (`blur-2xl`/`blur-3xl`), hue gradients (`bg-gradient-to-*`) và gradient text (`bg-clip-text`)** trên nền, card, nút bấm và thanh điều hướng.
- Chiều sâu Dark Mode đến từ chênh lệch bề mặt (`#090A0E` → `#14151B` → `#1B1D26`) và viền mảnh hairline (`border-border/70`–`80`), không dùng bóng phát sáng màu.
- **Hệ màu chính thích ứng theo chế độ (Adaptive Primary Token `--primary`):**
  - **Chế độ tối (Dark Mode):** Xanh lá neon **`#C6FF33`** là màu chính (`text-primary`, `border-primary`, `ring-primary`, viền focus, gạch chân tab, số KPI nổi bật, cột biểu đồ, liên kết nhấn).
  - **Chế độ sáng (Light Mode):** Tím neon **`#7D39EB`** là màu chính (`text-primary`, `border-primary`, `ring-primary`, viền focus, gạch chân tab, số KPI nổi bật, cột biểu đồ, liên kết nhấn).
- **Điểm nhấn kiểu Logo LEVRN (`levrn-cta` / `bg-[#C6FF33] text-[#7D39EB]`):**
  - Dành riêng cho các phần tử cần làm nổi bật cao nhất ở cả 2 chế độ: **Nút hành động chính** (`+ Thêm mới`, `Lưu`, CTA chính), **Ngày đang chọn trên Lịch học** và **Mục đang chọn trên Sidebar / Điều hướng**.
- **Đơn sắc trung tính cho toàn bộ chrome & tiện ích phụ (Chống loè loẹt):**
  - **Thẻ mã môn (`w-14`), badge phân loại nhiệm vụ (`Lịch học` / `Cá nhân` / `Nhóm` / `Ngoài`), nút liên kết (`Course` / `Drive` / `Maps`), điểm chữ `A–D` và trạng thái hoàn thành/đạt** đưa về **đơn sắc trung tính** (`bg-muted/60 text-foreground border border-border/80`, hoặc nhấn bằng `text-primary` khi cần).
  - Chỉ giữ **1 chấm màu nhỏ (`h-1.5 w-1.5`)** trên lưới lịch nếu cần phân biệt buổi học, không tô nền màu cầu vồng đặc lên thẻ hay nút.
- **Duy nhất 1 màu cảnh báo ngữ nghĩa (Single Alert Color):**
  - Chỉ dùng **đỏ trầm (`text-rose-500` / `bg-rose-500/10` / `border-rose-500/30` / `destructive`)** cho lỗi, quá hạn, vắng không phép, cấm thi và điểm `F`.
  - **KHÔNG** dùng bảng màu loè loẹt nhiều sắc (amber, blue, cyan, emerald, pink, orange) tràn lan ở các badge/nút phụ.

## 4. Copy & Icons
- **CẤM emoji** trong giao diện (`👋`, `💡`, `🎯`, `🎉`, `✨`, `🔥`, `🚀`...): Dùng icon Lucide đơn sắc đồng bộ hoặc chữ thuần.
- **CẤM greeting headline** (`Chào buổi sáng...`, `Chào mừng...`) và dấu chấm than `!` trong tiêu đề/nhãn/nút bấm UI. Dùng tên trang hoặc ngữ cảnh học kỳ cụ thể.
- **Placeholder ngắn gọn**: Viết trực diện (`Tìm môn học`, `Tìm nhiệm vụ`, `Tìm nhóm`), không viết câu dài dòng.
- Icon trên chrome thống nhất 1 kích thước (`h-4 w-4`) và màu trung tính theo vai trò chữ (`text-muted-foreground` / `text-foreground`).

## 5. Stat Cards tinh gọn
- Thẻ thống kê chỉ hiển thị **nhãn gọn (Sentence case) + chỉ số lớn + thông tin ngữ cảnh phụ**.
- **KHÔNG** thêm ô icon màu trang trí (filler icon box) ở góc phải của từng stat card.

## 6. Thanh Tìm kiếm, Sắp xếp & Bộ lọc đồng nhất (Unified List Toolbar)
Áp dụng **BẮT BUỘC** cho tất cả trang/phân khu danh sách hiện có và mọi tính năng mới phát triển sau này:
- **Vị trí cố định:** Luôn đặt **ngay bên dưới bộ các box thông tin (`<KpiStrip />`)** và phía trên bảng/danh sách dữ liệu.
- **Không box bao quanh:** **TUYỆT ĐỐI KHÔNG** bọc cả thanh công cụ trong khung viền / nền xám nhạt (`bg-card p-2 border shadow-xs`).
- **Bộ 3 công cụ trải dài hết chiều ngang (`w-full flex flex-row items-center gap-2`):**
  1. **Thanh tìm kiếm (`flex-1 min-w-0`):** Ô `<Input>` giãn đầy hết chiều ngang còn lại, `bg-card border-border/80 rounded-md min-h-[40px] h-10 sm:h-9`, có icon `<Search />` trái và nút `<X />` xóa nhanh bên phải khi có từ khóa.
  2. **Nút Sắp xếp (Icon-only `<ArrowUpDown />`):** `min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-9 sm:w-9 rounded-md border border-border/80 bg-card shrink-0`, mở `Popover` chọn tiêu chí sắp xếp; nhấn màu `#7D39EB` khi đang sắp xếp khác mặc định.
  3. **Nút Bộ lọc (Icon-only `<Filter />`):** `min-h-[40px] min-w-[40px] h-10 w-10 sm:min-h-0 sm:min-w-0 sm:h-9 sm:w-9 rounded-md border border-border/80 bg-card shrink-0`, mở `Popover` chọn điều kiện lọc; hiện badge số lượng nhỏ ở góc khi đang bật bộ lọc.
- **Ưu tiên tái sử dụng component chuẩn `<ListToolbar />`** tại `src/components/ui/list-toolbar.tsx`.

## 7. Skeleton Loading khi chuyển trang & chuyển tab
- **Chuyển trang / tab điều hướng chính (Route Transition):** Khi đổi trang trong `(dashboard)`, luôn hiển thị **Skeleton Loading có cấu trúc khớp bố cục trang đích** (Header + KpiStrip + ListToolbar + Bảng hoặc 3 cột Dashboard) trong khoảng ngắn **~220–260ms** trước khi mount nội dung thật, giúp các animation vào trang (`AnimatedNumber`, biểu đồ cột, thanh tiến độ) chạy rõ ràng, mượt mà.
- **Chuyển tab nội bộ (VD: `Môn học` ↔ `Hoạt động ngoài` ở `/plans`):** Áp dụng cùng nhịp skeleton ngắn (~180–220ms) cho vùng nội dung tab.
- **Phong cách Skeleton chuẩn Swiss Tech:**
  - Khung bo góc cứng cáp (`rounded-lg` cho container, `rounded-md`/`rounded-xs` cho thanh giữ chỗ), viền mảnh `border-border/70`, nền `bg-card` và thanh giữ chỗ `.levrn-skeleton`.
  - Dùng hiệu ứng quét sáng ngang mượt (shimmer CSS `levrn-shimmer`), **KHÔNG** dùng `animate-pulse` nhấp nháy thô và **KHÔNG** dùng màu loè loẹt.
  - Tự động bỏ qua độ trễ skeleton khi người dùng bật **Giảm chuyển động (`reduceMotion`)** trong Cài đặt.
