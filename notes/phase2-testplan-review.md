# Phase 2 — Thiết kế & Human Review cho 3 Test Plan (Workflow W3 – Phúc)

- **Sinh viên:** Phúc (`MSSV: 23120328`)
- **Workflow:** **W3 – Detail, Buy & History**
- **Công cụ:** Apache JMeter `5.6.3` + Plugin `jpgc-casutg 3.1.1` (`SteppingThreadGroup`, `UltimateThreadGroup`)

---

## 1. Giải trình phạm vi phủ 3 nhóm Endpoint (Justification)

1. **Auth-heavy (`FR-02`):** Bước `01_Login` (`POST /api/login`) sử dụng 200 tài khoản riêng biệt trong `data/users.csv` để xác thực và trích xuất JWT token qua `JSONPostProcessor` (`$.token`). Song song đó, Thread Group độc lập `W3_Lockout_Branch` dùng bộ `data/bad_users.csv` riêng biệt để kiểm thử đúng cơ chế khóa tài khoản của SUT (sai mật khẩu 2 lần trả `401`, lần thứ 3 trả `403` với thông báo khóa) mà không làm gián đoạn luồng tải chính.
2. **Read-heavy (`FR-06`):** Bước `02_ProductDetail` (`GET /api/products/${product_id}`) đọc trực tiếp chi tiết từng sản phẩm theo ID lấy từ `data/product_ids.csv`, kết hợp `JSONPathAssertion` trên `$.id` và `$.name` để bắt lỗi SUT trả `200 {}` khi ID không hợp lệ.
3. **Transactional (`FR-07`, `FR-08`, `FR-11`):** Chuỗi 3 bước ghi/đọc trạng thái có xác thực JWT nối tiếp nhau: `03_AddToCart` (`POST /api/cart` lưu vào `userCarts` RAM) → `04_Checkout` (`POST /api/checkout` ghi bản ghi mới vào bảng `orders` SQLite) → `05_OrderHistory` (`GET /api/orders/my-orders` truy vấn toàn bộ đơn hàng của `user_id` từ SQLite khi bảng `orders` ngày càng phình to).

---

## 2. Tham số cấu hình & 3 Listener khác nhau (trên `LAPTOP-KAG`)

Máy thực thi là `LAPTOP-KAG` (Intel Core i5-12500H 12C/16T, 16 GB RAM, Windows 11, chạy đồng thời Node.js backend + SQLite + JMeter trên cùng máy):

| Kịch bản & File | Thread Group | Tham số mặc định (có thể override bằng `-J`) | Think-time (`TestAction` + `UniformRandomTimer`) | Listener riêng biệt |
|---|---|---|---|---|
| **Load**<br>`testplans/23120328_Load_20261130.jmx` | `ThreadGroup` (Scheduled)<br>+ `W3_Lockout_Branch` (5 VU, 1 loop) | **30 VU**, ramp-up **60s**, duration **300s** (5 phút) | **1.000–3.000 ms** | **Summary Report** (`SummaryReport`) |
| **Stress**<br>`testplans/23120328_Stress_20261130.jmx` | `SteppingThreadGroup`<br>+ `W3_Lockout_Branch` (10 VU, 1 loop) | Khởi đầu **20 VU**, tăng **+20 VU** mỗi **45s** (ramp 10s/bậc) lên tối đa **160 VU**, giữ đỉnh **60s**, giảm 20 VU/5s | **500–1.000 ms** | **Aggregate Report** (`StatVisualizer`) |
| **Spike**<br>`testplans/23120328_Spike_20261130.jmx` | `UltimateThreadGroup`<br>+ `W3_Lockout_Branch` (10 VU, 1 loop) | Nền **10 VU** (0→250s) + bùng nổ thêm **+130 VU** tại giây **60** (startup 10s, giữ đỉnh **140 VU** trong 90s, hạ trong 10s để quan sát hồi phục 80s cuối) | **500–1.000 ms** | **View Results Tree** (`ViewResultsFullVisualizer`, chỉ ghi lỗi `error_logging=true`, `enabled="false"` khi chạy CLI) |

*(Lưu ý: Khi chạy Stress/Spike thực tế ở Phase 3, nếu 160 VU chưa chạm điểm gãy hoặc chạm sớm hơn, có thể truyền tham số `-Jstress.threads=...` hoặc điều chỉnh mốc trần sau khi quan sát phản ứng của `node.exe`.)*

---

## 3. Các điểm Human Review & Sửa lỗi phòng ngừa cho W3

1. **Đúng tên trường JSON đăng nhập:** `POST /api/login` yêu cầu `"email"`, không phải `"username"`.
2. **Assertion mạnh cho `GET /api/products/:id`:** Do SUT có bug trả `200 {}` khi không tìm thấy sản phẩm, không chỉ kiểm tra HTTP `200` mà gắn thêm 2 `JSONPathAssertion` bắt buộc tồn tại `$.id` và `$.name`.
3. **Tách biệt hoàn toàn dữ liệu bình thường và dữ liệu Lockout:**
   - Luồng chính dùng `../data/users.csv` (`200` tài khoản `phuc_u001..phuc_u200`, `shareMode.group`) để hạn chế dùng chung tài khoản gây nhiễu `userCarts`.
   - Nhánh lockout dùng `../data/bad_users.csv` (`30` tài khoản `phuc_lock_001..phuc_lock_030`, `recycle=false`, `stopThread=true`, tên biến `bad_email` tránh đụng `email`).
4. **Cấu hình Assertion cho mã lỗi `401`/`403` của nhánh Lockout:** Phải bật `Assertion.assume_success = true` ở cả 3 bước `Lockout_01`, `Lockout_02` (`401`) và `Lockout_03` (`403` + substring `"Tài khoản đã bị khóa"`), nếu không JMeter mặc định đánh dấu mọi response `4xx` là `fail`.
5. **Tránh race condition SQLite ở nhánh Lockout:** `server.js` gọi `db.run("UPDATE users ...")` bất đồng bộ trước khi trả response, nên chèn `ConstantTimer` (`250 ms`) trước bước 2 và bước 3 để đảm bảo DB kịp cập nhật `login_attempts` và `locked_until`.
6. **Tách Think-time ra khỏi thời gian Transaction:** Đặt `UniformRandomTimer` bên trong `TestAction` (Pause `0 ms`) nằm giữa các `TransactionController` (với `includeTimers=false`) để chỉ tạm nghỉ 1 lần giữa mỗi bước, không cộng thời gian nghĩ vào thời gian đáp ứng của transaction.
7. **Tắt `View Results Tree` khi chạy tải lớn:** Chỉ bật `error_logging=true` và đặt `enabled="false"` trong `23120328_Spike_20261130.jmx` để không làm nghẽn RAM/CPU của JMeter khi spike; chỉ bật lại khi chạy tải nhỏ trên GUI để chụp ảnh minh chứng listener.
8. **Lưu ý khi đọc `.jtl` cho Task 2:** Qua smoke test thực tế thấy `.jtl` ghi cả dòng cha `TransactionController` (`URL=null`, `Latency=0`) lẫn dòng con HTTP sampler (`URL=http://localhost:3000/api/...`, `Latency>0`). Script phân tích `.jtl` ở Phase 6 cần lọc tách biệt 2 loại dòng này và tách riêng nhãn `Lockout_*` để không tính sai RPS, Latency và Error%.

---

## 4. Kết quả Smoke Test CLI trước khi commit

Đã chạy kiểm thử ngắn bằng `D:\Tools\apache-jmeter-5.6.3\bin\jmeter.bat -n` trên backend `eshop-sut` thật (kèm `reset_state.py` giữa mỗi lần chạy):

- **Load smoke test:** Đủ 8 nhãn (`01_Login`..`05_OrderHistory` và `Lockout_01..03`), `total_fails = 0`, `log_errors = 0`.
- **Stress smoke test:** Đủ 8 nhãn, `total_fails = 0`, `log_errors = 0`.
- **Spike smoke test:** Đủ 8 nhãn, `total_fails = 0`, `log_errors = 0`.
