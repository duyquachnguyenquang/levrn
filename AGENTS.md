<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# LEVRN DESIGN LANGUAGE & AI OPERATIONAL RULES
> Chi tiết tài liệu: Xem thêm tại file `DESIGN_SYSTEM.md` ở thư mục gốc.

Tất cả các tác vụ thiết kế giao diện (UI/UX) và quy trình làm việc của AI trong dự án LEVRN **BẮT BUỘC** phải tuân thủ nghiêm ngặt các quy tắc sau:

---

## 1. QUY CHUẨN GIAO DIỆN (UI/UX DESIGN RULES)

### 1.1. Header tinh gọn - Không có dòng chữ dư thừa bên dưới
- Bên dưới các thẻ Header (`<h1>`, `<h2>`, `<h3>`, Header của Card, Modal, Sheet, Dialog, Section): **TUYỆT ĐỐI KHÔNG** chèn thêm các đoạn mô tả dài dòng, subtitle phụ, chú thích hay câu chào sáo rỗng (như *"Quản lý và theo dõi thông tin..."*, *"Điền vào biểu mẫu để..."*).
- Tiêu đề phải đứng độc lập, ngắn gọn, súc tích và đúng trọng tâm.

### 1.2. Thứ tự ưu tiên nút bấm & Hành động (Button Hierarchy)
Khi tạo hoặc chỉnh sửa các nút thao tác:
1. **Ưu tiên 1 (Cao nhất) - Chỉ dùng Icon (Icon-only):**
   - Áp dụng cho hầu hết các hành động thông thường, thao tác trên hàng bảng/danh sách, nút đóng/mở/sửa/xóa, toggle, filter.
   - **Bắt buộc:** Phải có `title` hoặc `aria-label` cho nút để hiển thị tooltip native và đảm bảo accessibility.
   - Kích thước: Icon chuẩn `w-4 h-4` (hoặc `w-[18px] h-[18px]`), bọc trong nút gọn `h-8 w-8` hoặc `h-9 w-9`.
2. **Ưu tiên 2 - Chỉ dùng Chữ (Text-only):**
   - Áp dụng khi cần hiển thị hành động xác nhận hoặc điều hướng rõ nghĩa (VD: `Lưu`, `Hủy`, `Đóng`, `Xác nhận`).
3. **Ưu tiên 3 (Hạn chế nhất) - Icon kết hợp Chữ (Icon + Text):**
   - Chỉ dùng cho Primary Call-to-Action đặc biệt quan trọng của toàn trang (VD: `+ Tạo mới`) hoặc các hành động phức tạp cần tránh nhầm lẫn.

### 1.3. Pop-up / Modal / Dialog / Sheet: Bắt buộc có Icon trước tên trường dữ liệu (Label Icons)
- Trong tất cả các pop-up box, modal, dialog, sheet: **Trước tên của mỗi trường dữ liệu (`<Label>`) BẮT BUỘC PHẢI CÓ 1 ICON đại diện trực quan**.
- Căn chỉnh: `flex items-center gap-1.5`, kích thước icon `w-3.5 h-3.5` hoặc `w-4 h-4` với màu sắc `text-muted-foreground`.
- Ví dụ:
  - `<BookOpen className="w-3.5 h-3.5 mr-1.5" /> Tên môn học`
  - `<User className="w-3.5 h-3.5 mr-1.5" /> Giảng viên`
  - `<Calendar className="w-3.5 h-3.5 mr-1.5" /> Ngày bắt đầu`
  - `<FileText className="w-3.5 h-3.5 mr-1.5" /> Ghi chú`

### 1.4. Trường dữ liệu đơn giản - Không thêm mục Lựa chọn gợi ý
- Các trường Input, Select, Textarea phải tối giản, sạch sẽ.
- **TUYỆT ĐỐI KHÔNG** tự ý thêm các tag gợi ý (quick-pick chips), danh sách lựa chọn gợi ý tự động (auto-suggestions preview), hoặc các nút phụ gợi ý làm rối mắt người dùng.
- Giữ form trực diện, người dùng nhập hoặc chọn đúng giá trị mong muốn.

### 1.5. Date Picker theo đúng bộ nhận diện thương hiệu LEVRN
- Date Picker / DateTime Picker / Calendar phải chuẩn hóa theo bảng màu và phong cách LEVRN:
  - **Ngày được chọn (Selected):** Nền Tím Violet (`#7D39EB`), chữ trắng.
  - **Ngày hiện tại (Today):** Viền hoặc điểm nhấn Vàng chanh Lime (`#C6FF33`), chữ nổi bật.
  - **Bo góc & Viền:** Bo góc cứng cáp (`rounded-md` hoặc `rounded-lg`), viền sắc nét `border-border`.
  - Không sử dụng các thiết kế bo tròn viên thuốc (pill/full).

### 1.6. Thẻ (Cards / Boxes / Containers) chỉ bo tròn 5-10% (Cảm giác cứng cáp)
- Mọi Thẻ (Card), Khung viền (Container), Bảng (Table), Hộp thoại (Modal/Dialog):
  - **Chỉ bo tròn từ 5% đến 10%** (tương đương `rounded-md` ~6px đến `rounded-lg` ~8-10px).
  - **CẤM:** Không dùng bo góc tròn trịa như `rounded-2xl`, `rounded-3xl` hay `rounded-full` cho thẻ/khung chứa.
  - Tạo phong cách công nghệ sắc nét, hiện đại, vuông vức và kiên cố (Sharp Tech Aesthetic).

### 1.7. Chữ hiển thị trên một dòng chuyển thành Marquee (Vòng lặp ngang thay vì dùng dấu ba chấm ...)
- Tất cả các dòng chữ đơn dòng (tên môn, tên giảng viên, địa điểm, tiêu đề nhiệm vụ...) khi bị tràn chiều ngang: **TUYỆT ĐỐI KHÔNG** dùng `truncate` hay `line-clamp-1` với dấu `...` làm cụt chữ.
- Bắt buộc dùng Marquee (`<MarqueeText />`): chữ tự động chạy vòng lặp tuần hoàn mượt mà, pause khi hover.

### 1.8. Thẻ (Cards): Bảo toàn hiển thị (Zero-Clipping), Bố cục ảnh nhỏ gọn, Header to nổi bật, Bỏ nút Chi tiết
- **Bảo toàn hiển thị (Card Containment):** Tuyệt đối **KHÔNG** để bất kỳ icon, thông tin, chữ hay nút bấm nào lọt ra ngoài hoặc bị cắt (clipped) khỏi khung viền thẻ.
- **Tiêu đề nổi bật:** Phần chữ Header của thẻ phải to hơn hẳn (`text-lg font-bold tracking-tight`), nổi bật vượt bậc so với các thông số khác.
- **Bố cục ảnh bìa nhỏ gọn:** Chiều cao ảnh bìa chuẩn cố định gọn gàng (`h-28` ~112px, `object-cover`), chiếm tỷ lệ vừa phải để dành không gian cho phần thông tin.
- **Bỏ hoàn toàn cơ chế nút 'Chi tiết' (cả Mobile & PC):** Tuyệt đối **KHÔNG** đặt nút bấm riêng tên là "Chi tiết" hay icon "Chi tiết" ở mặt ngoài thẻ/dòng danh sách. Chuyển thành thao tác **bấm trực tiếp vào hình minh hoạ (banner ảnh bìa) hoặc tên môn học** để mở Pop-up Chi tiết.
- **Nút điều hướng Course, Google Drive, Maps căn về góc dưới bên phải:** Các nút icon điều hướng nhanh (Course/LMS, Google Drive, Google Maps) bắt buộc căn về **góc dưới bên phải của thẻ** (`ml-auto flex items-center gap-1`), gọn gàng, sắc nét.
- **Mặt ngoài thẻ tinh giản:** Bỏ nút 3 chấm dọc và nút đổi ảnh ở ngoài thẻ, tất cả tính năng quản lý (đổi ảnh bìa, xoá, tuỳ chọn) được đẩy vào bên trong pop-up thông tin.
- **Đồng bộ hàng ngang:** Mọi thẻ trên cùng hàng luôn cao bằng nhau tăm tắp (`h-full flex flex-col justify-between`).

### 1.9. Pop-up Box: Các trường dữ liệu đồng cấp & Phân cấp Typography rõ rệt
- Trong tất cả pop-up box, modal, dialog: **TUYỆT ĐỐI KHÔNG** thêm các ô/box lớn bao quanh ở ngoài ô nhập liệu (không gom nhóm bọc các trường bằng các card nền phụ `p-3 rounded-lg bg-muted/30 border border-border/70`).
- Tất cả trường dữ liệu là đồng cấp với nhau (flat fields), căn bố cục trực tiếp trên nền Dialog.
- **Phân cấp Typography rõ rệt:** Tiêu đề trường (`<Label>`) chữ nhỏ gọn Sentence case (`text-xs font-medium text-muted-foreground`) kèm icon trực quan; Giá trị hiển thị to rõ, đậm nét (`text-sm font-semibold text-foreground`), giúp phân biệt tức thì nhãn và dữ liệu.

### 1.10. Pop-up Box: Header cùng hàng đồng kích thước & Mặc định ở dạng Cố định (View Mode)
- **Header 3 thành phần cùng hàng:** Tiêu đề pop-up, Nút Chỉnh sửa (`<Pencil />`) và Nút Thoát (`<X />`) **BẮT BUỘC CÙNG HÀNG**. Nút Chỉnh sửa phải to bằng nút Thoát (kích thước chuẩn `h-8 w-8 rounded-md`).
- Tất cả nội dung đã có trong pop-up box khi mở xem chi tiết mặc định hiển thị ở **dạng cố định (Read-only / View mode)** trực quan, thông tin trình bày thông minh, khoa học.
- Muốn chỉnh sửa thông tin: Click vào nút bấm hình **icon Cây bút (`<Pencil />`)** ở góc phải trên cùng ngang hàng với tiêu đề để chuyển sang Chế độ Chỉnh sửa (Edit mode).

### 1.11. Bố cục lưới thẻ: Mặc định 2 thẻ/hàng trên Mobile & 5 thẻ/hàng trên PC
- Đối với tất cả trang hiển thị danh sách dạng thẻ (Môn học, Đồ án nhóm...):
  - **Trên Mobile:** Mặc định hiển thị **2 thẻ mỗi hàng** (`grid-cols-2`), bố cục gọn gàng, không tràn mép, khoảng cách `gap-2` đến `gap-3`.
  - **Trên PC / Desktop (XL):** Bắt buộc là **5 thẻ mỗi hàng** (`xl:grid-cols-5`).
  - Lớp Tailwind chuẩn: `grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4`.

### 1.12. Nút Tắt / Thoát trên Pop-up: Dạng chữ x lồng trong khung vuông bo góc 5-10%
- Toàn bộ nút Tắt / Thoát trên tất cả pop-up, modal, dialog **BẮT BUỘC** có dạng chữ x (`<X className="w-4 h-4" />`) được lồng trong **khung vuông bo góc 5-10%** (kích thước chuẩn `h-8 w-8 rounded-md`, có viền `border border-border/80`, nền `bg-background` hoặc `hover:bg-muted`), nằm ở góc trên bên phải, **ngang hàng và cân bằng chiều cao tuyệt đối với Header**.
- **Tránh lỗi đè dấu X kép (Double X):** Khi tùy biến nút đóng trong `DialogHeader`, luôn thêm `[&>button.absolute]:hidden` vào `DialogContent` để ẩn nút đóng mặc định của thư viện, tránh lỗi 2 dấu X đè lệch lên nhau.

### 1.13. Chuẩn hóa Giao diện Mobile (Mobile UX/UI Standards)
- **Nút tính năng ngang hàng và căn phải với Header trên cả Mobile & PC:**
  - Mọi nút tính năng/công cụ nằm ngang hàng với Header ở chế độ PC (như Chọn tháng, Đồng bộ, Thêm nhiệm vụ, Bộ lọc, Sắp xếp, Tìm kiếm) thì trên Mobile **BẮT BUỘC cũng phải nằm trên cùng một hàng và căn phải với Header** (`flex flex-row items-center justify-between`).
  - **Chuyển đổi tất cả thành nút bấm dạng icon (Icon-only), tuyệt đối không dùng chữ**, đi kèm `title` và `aria-label`. Tuyệt đối không để rớt xuống dòng thứ hai làm tốn diện tích cuộn dọc màn hình mobile.
- **Hạn chế tối đa kênh chữ, ưu tiên chuyển đổi sang icon:** Trên mobile, triệt để tối giản hóa chữ trên nút tương tác và thanh công cụ. Chuyển thành Icon-only (kèm `title` & `aria-label`) hoặc dùng kỹ thuật ẩn nhãn chữ trên mobile (`<span className="hidden sm:inline">...</span>`), chỉ giữ icon trực quan, giải phóng diện tích hiển thị.
- **Các nút bấm giao diện phải thân thiện với người dùng có ngón tay to:**
  - Vùng cảm ứng (Touch Target): Kích thước mọi nút bấm trên Mobile bắt buộc đạt tối thiểu **`min-h-[40px] min-w-[40px]`** (chuẩn `h-10 w-10` hoặc `h-10 px-3.5`).
  - **Tuyệt đối KHÔNG** dùng nút bé (`h-7`, `h-8` tức 28px - 32px) trên mobile gây bấm trượt, bấm hụt. Khoảng cách an toàn giữa các nút bấm tối thiểu từ `gap-1.5` đến `gap-2.5`.
- **Duy trì hàng ngang, không xuống dòng, căn đều ra toàn trang (No-Wrap & Full-Width Distribution):**
  - Các nút bấm nằm cùng hàng ở chế độ PC thì trên Mobile **BẮT BUỘC vẫn nằm trên cùng một hàng** (`flex-nowrap`, `shrink-0`), **tuyệt đối KHÔNG xuống dòng hay nhảy cột** (không dùng `flex-col` hay `flex-wrap` cho các cụm nút bấm).
  - **Căn đều ra toàn trang:** Bắt buộc áp dụng `w-full flex-row justify-between sm:justify-start gap-1.5 sm:gap-2`. Các nút hoặc cụm nút phân bố đều đặn trải dài toàn bộ chiều rộng của thẻ/trang, **tuyệt đối KHÔNG dồn cục về bên trái** rồi để trống khoảng trắng lớn bên phải gây mất cân đối giao diện.
  - Nếu số lượng nút vượt quá chiều rộng màn hình mobile: Áp dụng cuộn ngang mượt mà (`overflow-x-auto no-scrollbar`), các cụm điều khiển chính vẫn căn đều 2 biên.

### 1.14. Giao diện List trên Mobile: Vừa vặn chiều ngang, Tuyệt đối không kéo ngang
- Đối với tất cả giao diện danh sách (List view, bảng nhiệm vụ, môn học...):
  - **Trên Mobile:** Phải thể hiện gọn gàng trong toàn bộ chiều ngang thiết bị (`w-full`), **tuyệt đối không áp dụng thanh kéo ngang** (`no overflow-x-auto`).
  - Tự động co giãn hoặc ẩn các trường phụ không cần thiết trên mobile, giữ trọn vẹn thông tin cốt lõi trong một màn hình hiển thị.

### 1.15. Mô hình phân cấp thông tin 3 tầng (3-Tier Progressive Disclosure - Cả Mobile & PC)
- **Tầng 1 (Mặt ngoài thẻ / dòng danh sách):** Chỉ hiển thị nội dung cơ bản: **Tên**, **Thời gian**, **Địa điểm** và các nút điều hướng (Course, Google Drive, Maps) căn về góc dưới bên phải. **Bỏ hoàn toàn cơ chế nút 'Chi tiết'**, người dùng bấm trực tiếp vào hình minh hoạ hoặc tên môn học để mở Pop-up Chi tiết (Tầng 2). Không để các nút quản trị rườm rà ở mặt ngoài.
- **Tầng 2 (Pop-up Thông tin chi tiết - View mode):** Khi click vào ảnh hoặc tên thẻ, mở Pop-up chi tiết hiển thị đầy đủ thông tin dạng cố định (Read-only). Header có Tiêu đề + Nút Chỉnh sửa (`<Pencil />`) + Nút Thoát (`<X />`) cùng hàng đồng kích thước.
- **Tầng 3 (Pop-up Chỉnh sửa - Edit mode):** Chỉ khi người dùng bấm nút Cây bút (`<Pencil />`) trong Pop-up chi tiết mới chuyển sang biểu mẫu chỉnh sửa thông tin.

### 1.16. Pop-up & Drop-down: Bảo toàn không gian, không lấn sang, không tràn mép ngoài ô
- Trong tất cả pop-up box, drop-down menu, popover, modal, dialog, sheet:
  - **TUYỆT ĐỐI KHÔNG** để bất kỳ tính năng, nút bấm, biểu tượng, nhãn hay danh sách lựa chọn bên trong bị lấn sang, tràn mép (overflow), đè lên nhau, hay vượt ra ngoài khung viền bao quanh của ô gây lỗi hiển thị.
  - Phải bố trí khoảng đệm an toàn (`p-2.5` đến `p-3.5`), độ rộng ô tương thích và tỷ lệ cân xứng, đảm bảo trải nghiệm nhìn và bấm chính xác, sạch sẽ.

### 1.17. Chuẩn hóa Chiều ngang Cố định cho Thẻ Mã / Badge trong Danh sách (Fixed-Width Alignment)
- Trong mọi giao diện hiển thị danh sách (List view, bảng hàng ngang, card Dashboard như Điểm danh, Nhiệm vụ, Lịch học, Quản lý môn học, v.v.):
  - **CỐ ĐỊNH CHIỀU NGANG THẺ MÃ / BADGE:** Tuyệt đối không để thẻ mã môn (`sub.code`) hay thẻ phân loại (`task.type`, `category`) có chiều rộng co giãn tự nhiên (`w-auto`), gây hiện tượng thụt vào thò ra zíc zắc làm lệch cột hiển thị của Tên môn / Tiêu đề.
  - **Quy chuẩn kích thước & căn chỉnh:**
    - **Thẻ mã môn học (Subject Code Badge):** Cố định chiều rộng chuẩn **`w-14` (56px)** hoặc **`w-[54px]`** (chiều cao chuẩn `h-5` ~20px), căn giữa tuyệt đối (`inline-flex items-center justify-center text-center shrink-0`), font mono đậm (`font-mono font-black text-[10px] sm:text-[11px]`), bo góc nhẹ 5-10% (`rounded-xs` hoặc `rounded-md`), `truncate` chống tràn.
    - **Thẻ phân loại nhiệm vụ (Task Type Badge như Lịch học / Cá nhân / Nhóm):** Cố định chiều rộng chuẩn **`w-14` (56px)**, căn giữa `inline-flex items-center justify-center text-center shrink-0 font-mono font-bold text-[9.5px] rounded-xs`.
    - **Thẻ mã môn phụ trong nhiệm vụ (`[CODE]`):** Cố định chiều rộng chuẩn **`w-12` (48px)** hoặc **`w-14` (56px)**, căn giữa `inline-flex items-center justify-center text-center font-mono font-bold text-[10px] shrink-0 truncate`.
  - **Hiệu quả:** Tạo thành một trục gióng dọc thẳng tắp (Vertical Alignment Column), toàn bộ tên môn học / tiêu đề nội dung bắt đầu chính xác tại cùng một tọa độ X, giao diện ngăn nắp, đồng bộ, chuẩn chỉ và sắc nét theo phong cách Sharp Tech.

### 1.18. Hình thức List View: Bỏ nút Xem chi tiết (icon Con mắt) - Click trực tiếp vào Tên / Dòng để xem
- **Áp dụng trên cả Mobile và PC cho tất cả các dạng danh sách (List view):** Điểm danh, Nhiệm vụ, Lịch học, Danh sách môn học...
  - **TUYỆT ĐỐI KHÔNG** đặt nút riêng "Xem chi tiết" hay icon Con mắt (`<Eye />`) ở các hàng danh sách.
  - Chuyển toàn bộ cơ chế mở xem chi tiết / lịch sử sang thao tác **click trực tiếp vào tên môn học, tiêu đề nhiệm vụ hoặc dòng danh sách** (`cursor-pointer`).
  - **Hiệu quả:** Giải phóng diện tích chiều ngang tối đa, giúp tên môn học và tiêu đề có không gian rộng rãi, thoáng đãng, không bị co ngắn hay tràn mép ngoài.

### 1.19. Bố cục Box & Cụm nút tính năng trên Mobile: Dàn trải gần viền & Khoảng cách đều đặn
- **Dàn trải gần viền của Box:** Giảm padding dư thừa của card/box trên mobile (`p-3` hoặc `p-3.5 sm:p-5`), các phần tử nội dung phân bổ dàn trải gần viền ngoài của box hơn (`w-full justify-between`), giải phóng diện tích, không để mép ngoài quá dày tạo cảm giác chật chội.
- **Khoảng cách nút tính năng đều đặn:** Các cụm nút tính năng/công cụ (Filter, Sort, Search, Add...) phải duy trì khoảng cách đều đặn (`gap-2` đến `gap-2.5`), phân bổ hài hòa, tuyệt đối không để xảy ra tình trạng "chỗ thì rộng quá, chỗ thì bó chật chội vào nhau".

### 1.20. Trang Bảng / Danh sách (List-Only): Ghim Cố Định Từ Header Bảng Ngược Lên Toàn Bộ Phần Trên
- Toàn bộ trang xem danh sách nội dung (Môn học, Kế hoạch học tập, Đồ án nhóm, Bảng điểm...) chỉ giữ chế độ **Danh sách / Bảng (List)**, bỏ chế độ Thẻ và nút chuyển Thẻ/List.
- **BẮT BUỘC ghim cố định từ Header bảng ngược lên tất cả các thành phần phía trên** (Header trang, hàng nút phụ bên phải, thẻ thống kê tóm tắt, thanh tìm kiếm/sắp xếp/bộ lọc), chỉ cho phép cuộn nội bộ phần thân dữ liệu bên dưới Header bảng:
  - Khung trang: `flex flex-col gap-4 h-[calc(100vh-4rem-2rem)] sm:h-[calc(100vh-4rem-3rem)] lg:h-[calc(100vh-4rem-4rem)] min-h-[480px] overflow-hidden`
  - Toàn bộ khối trên: `shrink-0`.
  - Vùng bảng/danh sách: `flex-1 min-h-0 flex flex-col overflow-hidden`, phần danh sách dòng `flex-1 min-h-0 overflow-y-auto`, Header bảng `sticky top-0 z-20` (hoặc `shrink-0` ngay trên vùng cuộn).
  - Bảng Desktop dùng `w-full table-fixed` với độ rộng cột rõ ràng, tuyệt đối không lấn tràn viền khung.

### 1.21. Chuẩn hóa Unslop × Swiss Tech Đồng Nhất Toàn Website
Mọi trang trong LEVRN (Landing `/`, Đăng nhập `/login`, Khung vỏ `Sidebar`/`Topbar`/`MobileNav` và tất cả trang Dashboard con) **BẮT BUỘC** tuân thủ ngôn ngữ thiết kế **Swiss Tech / Instrument Precision**:
- **Bề mặt tĩnh, viền mảnh (Quiet Chrome & Hairlines):** Nền trung tính sạch (`#F4F5F9` light / `#090A0E` dark), thẻ nền phẳng `bg-card border border-border/80 rounded-lg`. **CẤM** dùng gradient màu trên nền/chữ, bóng đổ màu (`shadow-[#...]`), hiệu ứng glow, `hover:shadow-md`, `hover:scale` trên thẻ, hoặc `animate-pulse`/`animate-ping` trang trí.
- **Kỷ luật màu sắc (1 Accent + 1 Signal):** Tím `#7D39EB` chỉ dành cho hành động chính, trạng thái đang chọn, hoặc 1 cột dữ liệu trọng tâm; xanh chanh `#C6FF33` chỉ làm dấu hiệu "Hôm nay / Trạng thái sống". Không tô hộp nền màu (`bg-[#7D39EB]/15`) sau icon tiêu đề thẻ.
- **Thanh chỉ số liền mạch (Hairline KPI Strip):** Các cụm chỉ số tóm tắt đầu trang ưu tiên đặt trong 1 khung viền phẳng chia ô bằng `divide-x`/`divide-y` — chỉ gồm nhãn ngắn 1–2 từ, số lớn `font-mono tabular-nums`, và tối đa 1 thông tin phụ gọn; không thêm icon nền màu hay sparkline trang trí.
- **Chữ tối giản & Phân cấp sạch:** Giảm chữ đến mức tối thiểu, dùng Sentence case (không `UPPERCASE` giãn chữ rộng), không dấu chấm câu ở nhãn/tiêu đề/trạng thái ngắn, không dấu chấm than, trọng lượng chữ chủ yếu `font-normal` / `font-medium` / `font-semibold` (hạn chế `font-bold`/`font-black` tràn lan). Mọi con số dùng `tabular-nums`.
- **Khung vỏ phẳng gọn:** `Topbar` tinh gọn không chứa ô tìm kiếm giả và không lặp lại tiêu đề dài dòng; `Sidebar` dùng surface step + vạch nhấn sắc nét, không bóng đổ màu.

---

## 2. QUY TẮC TÁC VỤ & PHẢN HỒI CỦA AI (AI OPERATIONAL RULES)

### 2.1. Đọc đúng file, làm nhanh, báo liền - Người dùng tự test
- **Chỉ đọc đúng file cần làm:** Khi nhận yêu cầu, AI chỉ đọc các file thực sự liên quan trực tiếp đến tác vụ, không quét lan man.
- **Làm nhanh và báo liền:** Triển khai code chuẩn xác, dứt khoát và báo cáo hoàn thành ngay lập tức.
- **Không test screenshot:** Tuyệt đối không tự ý dùng browser agent để test chụp ảnh màn hình (screenshot). Người dùng là người tự test trực tiếp trên trình duyệt.

### 2.2. Quy trình thay đổi Database Supabase
Bất cứ khi nào có thay đổi trong Supabase (tạo/sửa bảng, thêm cột, foreign key, index, trigger, RLS policies):
1. **Walkthrough:** Hướng dẫn chi tiết từng bước thực hiện trên giao diện Supabase Dashboard.
2. **Lệnh SQL:** Cung cấp câu lệnh SQL hoàn chỉnh, chuẩn xác, sẵn sàng copy & paste vào SQL Editor của Supabase.
3. **Đồng bộ mã nguồn:** Cập nhật ngay vào file `supabase_schema.sql` trong dự án.

### 2.3. Tự động Build và Chạy Server sau khi hoàn thành tác vụ (`npm run build` & `npm start`)
- Sau khi hoàn tất chỉnh sửa mã nguồn cho bất kỳ tác vụ nào (trừ các tác vụ chỉ đọc/hỏi đáp không sửa code), AI **BẮT BUỘC tự động chạy `npm run build`** và đảm bảo build thành công (exit code 0, không lỗi) trước khi báo cáo hoàn thành.
- Nếu `npm run build` báo lỗi, AI phải tự sửa dứt điểm và chạy lại `npm run build` cho đến khi pass hoàn toàn.
- **Tự động chạy `npm start` 1 lần trên `http://localhost:3000`:** Ngay sau khi `npm run build` pass cho một tác vụ sửa code, AI tự động khởi chạy `npm start` đúng 1 lần ở chế độ nền (daemon) trên `http://localhost:3000` (dừng tiến trình cũ trên cổng `3000` nếu có). **Không tự động khởi động lại `npm start`** khi chỉ nhận thông báo hệ thống restart nền hoặc khi người dùng mở lại chat mà không có yêu cầu sửa code mới.

### 2.4. Xoá triệt để toàn dự án khi người dùng yêu cầu bỏ tính năng/thông tin
- Bất cứ khi nào người dùng yêu cầu xoá bỏ một tính năng, chế độ hiển thị, hay trường thông tin nào (VD: ảnh bìa, chế độ Thẻ, nút chức năng...), AI **BẮT BUỘC quét toàn bộ dự án** để tìm tất cả các nơi còn lưu dữ liệu, type, hook, state, form, modal xem/sửa, hoặc component liên quan và **cắt bỏ triệt để hết**, tuyệt đối không để sót lại ở trang khác hay pop-up chi tiết/chỉnh sửa.
