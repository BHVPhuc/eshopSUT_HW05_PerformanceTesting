# Tài liệu Đặc tả SUT & Endpoint thực tế — EShop (Workflow W3 – Phúc)

Tài liệu này tổng hợp kết quả kiểm tra trực tiếp từ mã nguồn `eshop-sut/backend/database.js` và `eshop-sut/backend/server.js` phục vụ thiết kế test plan cho **Workflow W3 – Detail, Buy & History** (`MSSV: 23120328`).

---

## 1. Thông tin kỹ thuật hệ thống SUT

| Thành phần | Giá trị xác minh từ mã nguồn |
|---|---|
| **Runtime & Framework** | Node.js `v26.13.0`, Express `^5.2.1` |
| **Database** | SQLite (`sqlite3 ^6.0.1`), file `eshop-sut/backend/database.sqlite` (chế độ journal mặc định, chưa bật WAL) |
| **Authentication** | JWT (`jsonwebtoken ^9.0.3`, không đặt thời hạn hết hạn, header `Authorization: Bearer <token>`) |
| **Base URL & Port** | `http://localhost:3000` (`PORT = 3000` trong `server.js`) |
| **Lưu trữ giỏ hàng** | Biến `const userCarts = {};` trong **RAM của Node process** (`server.js` dòng 14), không lưu xuống SQLite |
| **Tồn kho sản phẩm** | Bảng `products` **không có cột `stock`**; `POST /api/checkout` không kiểm tra hoặc trừ tồn kho |
| **Seed data mặc định** | 2 users (`admin@eshop.com`, `test@eshop.com`), 3 categories, 5 products (`id = 1..5`), 4 coupons |

### Lưu ý cực kỳ quan trọng khi khởi động `node server.js`
- Trong `server.js` dòng 4 có `const db = require("./database");`, còn `database.js` dòng 117 luôn gọi `initDatabase();` một cách vô điều kiện.
- `initDatabase()` chạy `DROP TABLE IF EXISTS` cho toàn bộ 6 bảng (`coupon_usage`, `coupons`, `users`, `products`, `categories`, `orders`), tạo lại schema và nạp lại dữ liệu gốc mỗi khi khởi động server.
- **Hệ quả vận hành:**
  1. **Phải bật `node server.js` trước**, sau đó mới chạy `scripts/seed_data.py` để tạo tài khoản test (`phuc_u001..`, `phuc_lock_001..`). Nếu seed trước khi bật server thì toàn bộ user vừa seed sẽ bị xóa sạch lúc server boot.
  2. Tắt và bật lại `node server.js` sẽ reset 100% cả SQLite lẫn RAM `userCarts`.

---

## 2. Bảng Endpoint thực tế cho Workflow W3

| # | Bước W3 | Nhóm | Method & Path | Auth | Payload / Query mẫu | Response chuẩn & Lưu ý thực tế |
|---|---|---|---|---|---|---|
| 0 | Đăng ký test user *(seed)* | Setup | `POST /api/register` | Không | `{"name":"Phuc User 001","email":"phuc_u001@eshop.test","password":"Password123!"}` | `200`: `{"message":"User registered successfully","id":...}`. Bảng `users` không có ràng buộc `UNIQUE` trên `email`. |
| 1 | **Login** | **Auth-heavy (FR-02)** | `POST /api/login` | Không | `{"email":"phuc_u001@eshop.test","password":"Password123!"}` | `200`: `{"message":"Login successful","token":"<jwt>","user":{...}}`. Dùng field `email` (không phải `username`). Response trả kèm cả `password` plaintext. |
| 2 | **Xem chi tiết sản phẩm** | **Read-heavy (FR-06)** | `GET /api/products/:id` | Không | Path param `id` (`1`..`5` trong `data/product_ids.csv`) | `200`: object sản phẩm. **Quirk 1:** `id` không tồn tại vẫn trả **`200 {}`** thay vì `404` → phải assert JSON có trường `id` hoặc `name`. **Quirk 2:** `id` chẵn (`2, 4`) trả `price` dạng string, `id` lẻ (`1, 3, 5`) trả dạng number. |
| 3 | **Thêm vào giỏ hàng** | **Transactional (FR-07)** | `POST /api/cart` | `Bearer <token>` | `{"id":1,"name":"iPhone 15 Pro Max","price":30000000,"quantity":1}` | `200`: `{"message":"Added to cart"}`. Push thẳng vào `userCarts[userId]` trong RAM, không kiểm tra trùng item hay tồn tại sản phẩm. |
| 4 | **Thanh toán** | **Transactional (FR-08)** | `POST /api/checkout` | `Bearer <token>` | `{"total_amount":30000000,"shipping_address":"101 Nguyen Van Cu Q5 TP.HCM"}` | `200`: `{"message":"Checkout successful","orderId":...}`. Server lưu thẳng `total_amount` từ client vào `orders`, **không xóa `userCarts[userId]`**. |
| 5 | **Lịch sử đơn hàng** | **Transactional (FR-11)** | `GET /api/orders/my-orders` | `Bearer <token>` | Không có body | `200`: JSON array các đơn hàng của `req.user.id` (`SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC`). Bảng `orders` **chưa có index trên `user_id`**. |

---

## 3. Cơ chế Account Lockout & Quy trình Reset giữa các lần chạy

### 3.1. Hành vi thật trong `server.js` (dòng 40–65)
- Mặc dù đặc tả SRS (`FR-02`) ghi sai 1 lần tăng `+1` và khóa **30 giây** sau 3 lần sai, mã nguồn thực tế thực hiện:
  - Mỗi lần sai mật khẩu: `const newAttempts = user.login_attempts + 2;` (tăng **`+2`**, không phải `+1`).
  - Khi `newAttempts >= 3` — tức ngay ở **lần đăng nhập sai thứ 2** — hệ thống gán `locked_until = new Date(Date.now() + 180000).toISOString()` (**khóa 180 giây = 3 phút**).
  - Lần sai 1: trả `401 {"error":"Invalid email or password"}` (`login_attempts = 2`).
  - Lần sai 2: trả `401 {"error":"Invalid email or password"}` (`login_attempts = 4`, `locked_until = now + 180s`).
  - Lần gọi thứ 3 trở đi (kể cả nhập đúng mật khẩu): trả **`403 {"error":"Tài khoản đã bị khóa. Vui lòng thử lại sau."}`**.
- Để không khóa nhầm tài khoản luồng tải chính (`data/users.csv`), nhánh kiểm thử lockout dùng bộ tài khoản tách riêng hoàn toàn trong `data/bad_users.csv` (`phuc_lock_001@eshop.test`..`phuc_lock_030@eshop.test`).

### 3.2. Quy trình Reset giữa các lần chạy (Load / Stress / Spike / Soak)

**Phương án A — Reset toàn phần (khuyến nghị trước mỗi lần chạy chính thức để giải phóng sạch RAM `userCarts`):**
1. Dừng JMeter (nếu còn chạy).
2. Tắt process `node server.js` đang chạy và bật lại `node server.js` trong `eshop-sut/backend` (tự động reset toàn bộ SQLite + RAM `userCarts`).
3. Chạy `python scripts/seed_data.py` để đăng ký lại 200 user tải chính + 30 user lockout.
4. Gọi thử `POST /api/login` với `phuc_u001@eshop.test` để xác nhận HTTP `200` + nhận JWT token.
5. Ghi lại thời điểm và chụp ảnh terminal làm bằng chứng.

**Phương án B — Reset nhanh bằng SQLite (mở khóa & xóa đơn test không cần restart server):**
1. Dừng JMeter (nếu còn chạy).
2. Chạy `python scripts/reset_state.py` (tự chạy `UPDATE users SET login_attempts = 0, locked_until = NULL WHERE email LIKE 'phuc_%'` và `DELETE FROM orders WHERE user_id IN (...)`, sau đó test login `phuc_lock_001@eshop.test`).
3. Lưu ý: Phương án B **không** xóa mảng `userCarts` đang nằm trên RAM của `node.exe`.

---

## 4. Thông số phần cứng & Công cụ chạy test (`LAPTOP-KAG`)

| Hạng mục | Thông số thực tế trên máy |
|---|---|
| **Hostname** | `LAPTOP-KAG` *(khớp các HW trước)* |
| **Thiết bị** | ASUSTeK COMPUTER INC. — ASUS TUF Gaming F15 FX507ZC4 |
| **CPU** | 12th Gen Intel(R) Core(TM) i5-12500H (12 Cores / 16 Logical Processors, 2.50 GHz base) |
| **RAM** | 16 GB (`16,782,303,232` bytes) |
| **Ổ đĩa** | Ổ `D:` 320.7 GB (`344,335,577,088` bytes, còn trống ~256.2 GB) |
| **Hệ điều hành** | Microsoft Windows 11 Home Single Language (Build `10.0.26200`, 64-bit) |
| **Java Runtime** | Java(TM) SE Runtime Environment `25.0.2+10-LTS-69` |
| **Node.js** | `v26.13.0` |
| **Python** | `3.13.0` |
| **Load Testing Tool** | Apache JMeter `5.6.3` (`D:\Tools\apache-jmeter-5.6.3`) + Plugins Manager + `jpgc-casutg 3.1.1` (Custom Thread Groups) |
