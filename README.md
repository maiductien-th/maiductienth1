# 🎣 Câu Cá Vạn Cân · TikTok Live Interactive Game (9:16)

Ứng dụng web game tương tác TikTok Live khung hình dọc **9:16** chuẩn **OBS Studio / TikTok Live Studio**, viết hoàn toàn bằng **HTML5 Canvas, CSS3 và Vanilla JavaScript** (zero-dependency, chạy offline trực tiếp không cần cài đặt hay bundler).

Toàn bộ tài nguyên hình ảnh nhân vật, gương mặt biểu cảm, cá, đồ câu, lều, thuyền, siêu xe, nhân viên phục vụ, hiệu ứng nước và 12 vòng hào quang buff được trích xuất và tối ưu từ release [`releases/tag/duancauca`](https://github.com/maiductien-th/maiductienth1/releases/tag/duancauca) và khai báo tĩnh tại `js/asset-manifest.js`.

---

## 🚀 Cách Mở & Chạy Ngay (Offline)

1. Tải (clone/download) repository này về máy.
2. Mở trực tiếp file **`index.html`** bằng trình duyệt Chrome / Edge (hoặc thêm làm **Browser Source** trong OBS / TikTok Live Studio với kích thước **`1080 × 1920`** hoặc **`540 × 960`**).
3. Bấm vào màn hình 1 lần để trình duyệt mở khóa âm thanh hiệu ứng và **giọng đọc AI tiếng Việt**.
4. Nhấn phím **`H`** (hoặc bấm biểu tượng bánh răng `⚙️` góc trên bên phải) để ẩn/hiện **Bảng Điều Khiển Admin**.

---

## 🔗 Hướng Dẫn Kết Nối TikFinity (TikTok Live)

1. Mở phần mềm **TikFinity** trên máy tính và đăng nhập kết nối tới kênh TikTok Live của bạn.
2. Trong TikFinity, vào mục **Setup / WebSocket Server** và bật WebSocket Server (cổng mặc định **`ws://localhost:21213`**).
3. Quay lại game **Câu Cá Vạn Cân**, nhấn phím **`H`** → chọn tab **TikFinity & Quà**:
   - Kiểm tra hoặc sửa URL WebSocket (mặc định `ws://localhost:21213`).
   - Nhấn **Kết Nối** — biểu tượng trạng thái góc trên sẽ chuyển sang màu xanh **LIVE**.
   - Tắt mục **Bot Giả Lập Offline** ở tab **Test Nhanh** khi bắt đầu phiên Live thật.
4. Bạn có thể tùy chỉnh từ khóa tên quà TikTok tương ứng cho từng tính năng (Mua Mồi, Lều, Thuyền, Máy Cày, Ferrari, Lamborghini, Tàu Ngầm, Gọi Đồ Ăn/Nhân Viên, Buff Thường, Buff Đặc Biệt, Soi Camera 5s) ngay trong tab **TikFinity & Quà** rồi bấm **Lưu Cấu Hình Quà**.

---

## 🎮 Luật Chơi & Tương Tác Chính

- **Bản đồ sông uốn lượn 1.000 cần thủ**: Sông chữ S uốn lượn liền mạch dọc theo 2 bờ (28 slot/màn hình 9:16, tối đa 1.000 slot), hỗ trợ tự động lướt camera hoặc kéo thả / cuộn chuột / kéo thanh cuộn bờ sông bên phải.
- **Comment `"1"`**: Thêm người chơi vào **vị trí trống ngẫu nhiên** dọc 2 bên bờ sông (nhân vật + gương mặt hài hước + cần câu + phao + xô).
- **Follow / Thả tim (Like)**: Tặng ngay **+1 lượt mồi câu** (kèm XP, tim bay và tăng tốc cắn câu) để bắt đầu tự động thả câu ngay lập tức.
- **Tặng quà Mua Mồi** *(mặc định: Rose / Hoa Hồng)*: Cấp **+5 lượt thả câu**, đặt túi mồi cạnh nhân vật, zoom camera 5 giây (hiện Avatar TikTok) và tự động câu.
- **Tặng quà Đổi Nhân Vật** *(mặc định: Hat / Đổi nhân vật)*: Biến hình sang nhân vật và gương mặt biểu cảm mới ngẫu nhiên + zoom 5 giây.
- **Tặng quà Thuyền Gỗ / Tàu Ngầm**: Người chơi **ngồi trực tiếp lên thuyền (hoặc tàu ngầm) chèo ra giữa sông câu**, zoom 5 giây và tăng nhẹ tỉ lệ cá khủng.
- **Tặng quà Trang Bị & Phương Tiện** *(Lều, Máy Cày, Ferrari, Lamborghini)* & **Gọi Đồ Ăn (Nhân Viên Phục Vụ)**: Xuất hiện cạnh nhân vật, zoom 5 giây, đọc thông báo AI.
- **Tặng quà Buff Thường / Buff Đặc Biệt**: Kích hoạt vòng hào quang rồng/chiến thần lượt câu kế tiếp, tăng thêm tỉ lệ Huyền Thoại / Ác Mộng *(chỉ tăng cơ hội, không chắc chắn ra)*.
- **Tỉ Lệ Cá Cân Bằng**: Thường **74%** · Hiếm **24,8%** · Huyền Thoại **1%** · Ác Mộng **0,2%** *(cấp độ, trang bị và buff tăng thêm tỉ lệ hợp lý, không nổ spam)*. Bảng cá câu được (**Cá Lớn Nhất Vòng**, **Cá Hiếm**, **Huyền Thoại / Ác Mộng**, **BXH**) và **Zoom 5 giây** đều hiển thị **Avatar TikTok** của người chơi.
- **Thời tiết động**: Luân chuyển **Trời Mưa** (`TRỜI MƯA · CÁ LỚN DỄ CẮN`), **Trời Nắng**, **Giờ Vàng** (`x1.5 XP`).
- **Phím tắt**: `H` (ẩn/hiện Admin) · `M` (bật/tắt âm thanh) · `Esc` (đóng cửa sổ).

---

## 📁 Cấu Trúc Thư Mục

```text
├── index.html             # Khung game 9:16, HUD, BXH, Bảng Quà và Admin Drawer
├── css/style.css          # Giao diện dọc chuẩn OBS / TikTok Live Studio
├── js/
│   ├── asset-manifest.js  # Danh sách 194 ảnh & 50 file âm thanh MP3 (không dùng fetch)
│   ├── assets.js          # Preloader & render giữ đúng aspect ratio + ghép mặt + Avatar TikTok
│   ├── storage.js         # Lưu Level, XP, BXH và cấu hình quà bằng localStorage
│   ├── audio.js           # 50 âm thanh MP3 câu cá từ Am.thanh.chuyen.dung.cho.cau.ca.rar & giọng AI
│   ├── world.js           # Bản đồ sông uốn lượn 1000 slot ngẫu nhiên & danh mục quà tặng
│   ├── game.js            # Engine Canvas 60 FPS, ngồi thuyền giữa sông, thời tiết, zoom 5s
│   ├── tiktok.js          # WebSocket TikFinity & chế độ Bot giả lập offline
│   ├── ui.js              # Xử lý HUD, thông báo kèm Avatar, BXH, Bảng Quà & bảng Admin
│   └── main.js            # Khởi chạy ứng dụng
└── assets/                # Hình ảnh & 50 file âm thanh MP3 từ releases/tag/duancauca
```
