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

- **Bản đồ 1.000 cần thủ**: Sông dài dọc theo 2 bờ (hiển thị 28 slot mỗi màn hình 9:16), hỗ trợ tự động lướt camera hoặc kéo thả / cuộn chuột / kéo thanh cuộn bờ sông bên phải.
- **Comment `"1"`**: Thêm người chơi vào vị trí trống trên bờ sông (nhân vật + gương mặt hài hước ngẫu nhiên + cần câu + phao + xô). Chưa có mồi và chưa tự động thả câu.
- **Tặng quà Mua Mồi** *(mặc định: Rose / Hoa Hồng)*: Cấp **5 lượt thả câu**, đặt túi mồi cạnh nhân vật, zoom camera 5 giây và bắt đầu tự động câu cá.
- **Tặng quà Trang Bị & Phương Tiện** *(Lều, Thuyền Gỗ, Máy Cày, Ferrari, Lamborghini, Tàu Ngầm)*: Xuất hiện trực tiếp cạnh/sau nhân vật, zoom 5 giây, đọc thông báo AI và tăng vĩnh viễn tỉ lệ câu cá **Huyền Thoại / Ác Mộng**.
- **Tặng quà Gọi Đồ Ăn** *(mặc định: Coffee / Cà Phê)*: Nhân viên phục vụ xuất hiện bên cạnh bưng khay món ăn, tăng tốc cắn câu và zoom 5 giây.
- **Tặng quà Buff Thường / Buff Đặc Biệt**: Kích hoạt vòng hào quang rồng/chiến thần quanh nhân vật cho lượt câu tiếp theo (Buff Thường tăng mạnh tỉ lệ **Huyền Thoại**, Buff Đặc Biệt tăng cực mạnh tỉ lệ **Ác Mộng**).
- **Hệ thống Cá & Tỉ Lệ Gốc**: Thường **60%** · Hiếm **35%** · Huyền Thoại **4%** · Ác Mộng **1%** *(chỉ tăng Huyền Thoại & Ác Mộng khi lên cấp hoặc có trang bị/buff từ quà tặng)*. Câu được **Cá Hiếm** sẽ hiển thị thẻ ảnh cá; câu được **Huyền Thoại / Ác Mộng** sẽ zoom camera 5 giây + bung khung vinh danh toàn màn hình + đọc giọng AI.
- **Thời tiết động**: Tự động luân chuyển **Trời Mưa** (`TRỜI MƯA · CÁ LỚN DỄ CẮN`), **Trời Nắng**, **Giờ Vàng** (`x1.5 XP`).
- **Phím tắt**: `H` (ẩn/hiện Admin) · `M` (bật/tắt âm thanh) · `Esc` (đóng cửa sổ).

---

## 📁 Cấu Trúc Thư Mục

```text
├── index.html             # Khung game 9:16, HUD, BXH, Bảng Quà và Admin Drawer
├── css/style.css          # Giao diện dọc chuẩn OBS / TikTok Live Studio
├── js/
│   ├── asset-manifest.js  # Danh sách 195 tài nguyên cục bộ (không dùng fetch)
│   ├── assets.js          # Preloader & render giữ đúng aspect ratio + ghép mặt
│   ├── storage.js         # Lưu Level, XP, BXH và cấu hình quà bằng localStorage
│   ├── audio.js           # Web Audio SFX, tiếng mưa & bộ đọc AI tiếng Việt
│   ├── world.js           # Bản đồ sông liền mạch 1000 slot & danh mục quà tặng
│   ├── game.js            # Engine Canvas 60 FPS, câu cá tự động, thời tiết, zoom 5s
│   ├── tiktok.js          # WebSocket TikFinity & chế độ Bot giả lập offline
│   ├── ui.js              # Xử lý HUD, thông báo, BXH, Bảng Quà & bảng Admin
│   └── main.js            # Khởi chạy ứng dụng
└── assets/                # Hình ảnh đã tách nền & tối ưu từ releases/tag/duancauca
```
