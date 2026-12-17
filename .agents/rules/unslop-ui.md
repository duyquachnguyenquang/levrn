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

## 3. Surfaces, Glows & Color Discipline
- **CẤM colored glows (`shadow-[0_0_...]`), blurred color blobs (`blur-2xl`/`blur-3xl`), hue gradients (`bg-gradient-to-*`) và gradient text (`bg-clip-text`)** trên nền, card, nút bấm và thanh điều hướng.
- Chiều sâu Dark Mode đến từ chênh lệch bề mặt (`#090A0E` → `#14151B` → `#1B1D26`) và viền mảnh hairline (`border-border/70`–`80`), không dùng bóng phát sáng màu.
- **Kỷ luật màu nhấn**: Giữ chrome trung tính; **Lime `#C6FF33`** dành cho Primary CTA chính hoặc chỉ báo hoàn thành; **Violet `#7D39EB`** cho trạng thái đang chọn/tương tác.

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
