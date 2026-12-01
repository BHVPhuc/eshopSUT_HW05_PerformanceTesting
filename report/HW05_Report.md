# Báo cáo HW05 – Performance Testing (EShop SUT)

- **Môn học:** CS423 / CSC13003 – Software Testing
- **Sinh viên thực hiện:** Bửu Huỳnh Vĩnh Phúc — **MSSV:** `23120328`
- **Nhóm:** Nhóm 09 (Quân – Quang – Phúc)
- **Workflow phụ trách:** **W3 – Detail, Buy & History**
- **Công cụ sử dụng:** Apache JMeter `5.6.3` + Plugin `jpgc-casutg 3.1.1`, Python `3.13.0`, Task Manager (`node.exe`)
- **Public GitHub Repo (test plans & CSV):** https://github.com/BHVPhuc/eshopSUT_HW05_PerformanceTesting
- **Video Demo chính (YouTube Unlisted, ≥ 6 phút):** https://youtu.be/0IOCuN1f8-8
- **Video Demo Agent Skill (YouTube Unlisted):** https://youtu.be/r2Rw_RwJdzU

---

## 1. Phạm vi Workflow W3 & Môi trường thực thi

### 1.1. Bảng phân công không trùng trong Nhóm 09

| Tiêu chí | Quân (**W1 – Search & Buy**) | Quang (**W2 – Browse & Coupon**) | Phúc (**W3 – Detail, Buy & History**) | Trùng? |
|---|---|---|---|---|
| **Auth-heavy** | Login hợp lệ (`FR-02`) | Login + Profile (`FR-02`, `FR-04`) | Login hợp lệ + nhánh **sai mật khẩu kiểm tra lockout** (`FR-02`) | Không |
| **Read-heavy** | Tìm kiếm theo từ khóa → chi tiết | Danh sách theo category + phân trang → chi tiết | **Xem chi tiết trực tiếp theo product ID** (`FR-06`) | Không |
| **Transactional** | Giỏ hàng → checkout thường | Giỏ hàng → áp coupon → checkout | Giỏ hàng → checkout → **xem lịch sử đơn hàng** (`FR-07`, `FR-08`, `FR-11`) | Không |
| **CSV chính** | `users.csv`, `keywords.csv` | `users.csv`, `categories.csv`, `coupons.csv` | `users.csv`, `bad_users.csv`, `product_ids.csv` | Không |

### 1.2. Giải trình phủ 3 nhóm Endpoint của W3
1. **Auth-heavy (`POST /api/login`):** Luồng chính sử dụng 200 tài khoản riêng (`data/users.csv`) để đăng nhập và lấy JWT token; đồng thời tách riêng Thread Group `W3_Lockout_Branch` dùng `data/bad_users.csv` để kiểm thử hành vi khóa tài khoản khi nhập sai mật khẩu mà không ảnh hưởng luồng tải chính.
2. **Read-heavy (`GET /api/products/:id`):** Người dùng ảo đọc chi tiết các sản phẩm theo `product_id` (`1..5` trong `data/product_ids.csv`), giúp kiểm tra tốc độ truy vấn chi tiết sản phẩm và phát hiện bẫy `200 {}` khi ID không hợp lệ.
3. **Transactional (`POST /api/cart` → `POST /api/checkout` → `GET /api/orders/my-orders`):** Mô phỏng trọn vẹn chuỗi ghi giỏ hàng trong RAM, tạo đơn hàng mới vào SQLite và truy vấn lại danh sách đơn hàng cá nhân khi bảng `orders` ngày càng tăng kích thước.

### 1.3. Cấu hình phần cứng thực thi (`LAPTOP-KAG`)

| Thành phần | Thông số thực tế |
|---|---|
| **Hostname** | `LAPTOP-KAG` *(khớp các HW trước)* |
| **Thiết bị** | ASUSTeK COMPUTER INC. — ASUS TUF Gaming F15 FX507ZC4 |
| **CPU** | 12th Gen Intel(R) Core(TM) i5-12500H (12 Cores / 16 Logical Processors, 2.50 GHz) |
| **RAM** | 16 GB (`16.782.303.232` bytes) |
| **Ổ đĩa** | Ổ `D:` 320,7 GB (trống ~256,2 GB) |
| **Hệ điều hành** | Microsoft Windows 11 Home Single Language (Build `10.0.26200`, 64-bit) |
| **Runtime & Tool** | Node.js `v26.13.0`, Java `25.0.2 LTS`, Apache JMeter `5.6.3` (`jpgc-casutg 3.1.1`) |

![Hardware dxdiag](../evidence/hardware/dxdiag.png)

![Hostname & SystemInfo](../evidence/hardware/hostname.png)

---

## 2. Task 1 — Thiết kế, Review và Chạy Test Plan

### 2.1. Cấu trúc 3 Test Plan & Dữ liệu CSV
- Quy ước tên file: `23120328_Load_20261130.jmx`, `23120328_Stress_20261130.jmx`, `23120328_Spike_20261130.jmx`.
- Dữ liệu CSV: `data/users.csv` (`200` user `phuc_u001..phuc_u200`), `data/bad_users.csv` (`30` user `phuc_lock_001..phuc_lock_030` cho nhánh lockout), `data/product_ids.csv` (`5` sản phẩm seed sẵn trong `database.js`).
- **3 loại Listener khác nhau (không lặp):**
  - Load → **Summary Report**
  - Stress → **Aggregate Report**
  - Spike → **View Results Tree** *(chế độ chỉ ghi lỗi, tắt khi chạy tải lớn qua CLI để không làm chậm JMeter)*

| Kịch bản | Thread Group | Tham số chạy | Think-time |
|---|---|---|---|
| **Load** | `ThreadGroup` + `W3_Lockout_Branch` (5 VU) | `30` VU, ramp-up `60s`, giữ `300s` (5 phút) | `1.000–3.000 ms` |
| **Stress** | `SteppingThreadGroup` + `W3_Lockout_Branch` (10 VU) | Đầu `20` VU, tăng `+20` VU mỗi `45s` (ramp `10s`) tới `160` VU, giữ đỉnh `60s` | `500–1.000 ms` |
| **Spike** | `UltimateThreadGroup` + `W3_Lockout_Branch` (10 VU) | Nền `10` VU (`250s`) + bùng nổ `+130` VU tại giây `60` (giữ đỉnh `140` VU trong `90s`, hồi phục `80s` cuối) | `500–1.000 ms` |

### 2.2. Human Review & Các lỗi AI đã được sửa
1. **Sai tên trường đăng nhập:** AI ban đầu dùng `username`, trong khi `backend/server.js` nhận `email`. Lý do AI sai: chưa xem source code thật, suy đoán theo mẫu phổ biến.
2. **Assertion yếu ở `GET /api/products/:id`:** AI chỉ kiểm tra HTTP `200`, dễ bỏ qua bug của SUT là trả `200 {}` khi ID không tồn tại → đã bổ sung `JSONPathAssertion` bắt buộc có `$.id` và `$.name`.
3. **Thiếu cách ly Lockout & thiếu `assume_success=true`:** Trong `server.js` dòng 54–58, mỗi lần sai mật khẩu cộng **`login_attempts + 2`** và khóa **`180.000 ms` (3 phút)** ngay sau **2 lần sai** (lần 3 trả `403`). Nếu gộp vào luồng chính sẽ khóa tài khoản tải; nếu không bật `assume_success=true` thì JMeter báo fail mã `401/403` mong muốn. Đã tách `W3_Lockout_Branch` dùng `bad_users.csv` (`recycle=false`) kèm `ConstantTimer` `250 ms` chờ SQLite ghi xong.
4. **Timer đặt sai chỗ & Listener nặng:** Tách `UniformRandomTimer` vào trong `TestAction` giữa các `TransactionController` (`includeTimers=false`) để không tính think-time vào thời gian giao dịch, và tắt `View Results Tree` khi chạy CLI Spike.

### 2.3. Quy trình Reset Lockout & Dữ liệu giữa các lần chạy
Do `database.js` dòng 117 tự chạy `initDatabase()` xóa toàn bộ bảng khi khởi động và `userCarts` lưu trong RAM của `node.exe`, quy trình reset giữa mỗi lần chạy được thực hiện như sau:
1. Dừng JMeter và kiểm tra không còn tiến trình `node.exe` cũ giữ port `3000`.
2. Khởi động lại `node server.js` trong `eshop-sut/backend` để reset sạch SQLite và giải phóng hoàn toàn `userCarts` trên RAM.
3. Chạy `python scripts/seed_data.py` để tạo lại `230` tài khoản test (`200` `users.csv` + `30` `bad_users.csv`) và kiểm tra đăng nhập `phuc_u001@eshop.test` trả về `200`.
4. Sau khi kết thúc mỗi run, chạy `python scripts/reset_state.py` để xác nhận mở khóa toàn bộ tài khoản `phuc_lock_*` (`login_attempts = 0, locked_until = NULL`), xóa đơn test trong `orders` và verify đăng nhập lại `phuc_lock_001@eshop.test` trả về `200`.

### 2.4. Kết quả thực thi Load, Stress, Spike (từ raw `.jtl` & `resource_usage.csv`)

| Kịch bản | Giờ chạy | HTTP Samples (Main W3) | Errors | Err% | Avg / p95 / p99 / Max (ms) | RPS | Lockout Branch | `node.exe` RAM (đầu → đỉnh → cuối) | `node.exe` CPU 1-core (avg / đỉnh) |
|---|---|---:|---:|---:|---|---:|---|---|---|
| **Load** | `08:10:53 → 08:15:59` | `3.528` | `1` *(1 `SocketTimeoutException` ở `POST /api/checkout`)* | `0,03%` | `14,43` / **`9`** / `14` / `36.985` | `11,77` | `15` mẫu (`0,00%` lỗi) | `68,07 → 73,25 → 72,78 MB` | `2,93%` / `6,53%` |
| **Stress** | `08:16:07 → 08:24:28` | `57.710` | `0` | `0,00%` | `5,79` / **`14`** / `25` / `220` | `117,90` | `30` mẫu (`0,00%` lỗi) | `68,36 → 130,77 → 128,95 MB` | `23,50%` / `48,96%` |
| **Spike** | `08:24:37 → 08:28:55` | `20.210` | `0` | `0,00%` | `5,61` / **`13`** / `20` / `59` | `81,46` | `30` mẫu (`0,00%` lỗi) | `67,83 → 129,79 → 75,84 MB` | `14,37%` / `41,00%` |

- **Nhận xét ngắn:** Ở `30 VU` (Load) và `140 VU` đỉnh (Spike), hệ thống đáp ứng nhanh (`p95 = 9–13 ms`), chỉ có 1 outlier timeout trên `POST /api/checkout` lúc Load. Khi đẩy lên **`160 VU`** trong Stress (`117,90 RPS`), CPU 1-core của `node.exe` mới đạt `48,96%`, `p95 = 14 ms` và `0,00%` error nên trên cấu hình i5-12500H hệ thống vẫn chịu được tải `160 VU` mà chưa chạm điểm gãy cứng.
- **Minh chứng kèm theo:**
  - **Load (JMeter + Task Manager & Summary Report GUI):**

    ![Load - JMeter & Task Manager](../evidence/load/jmeter_taskmgr.png)

    ![Load - Summary Report GUI](../evidence/load/summary_report_gui.png)

  - **Stress (JMeter + Task Manager & Aggregate Report GUI):**

    ![Stress - JMeter & Task Manager](../evidence/stress/jmeter_taskmgr.png)

    ![Stress - Aggregate Report GUI](../evidence/stress/aggregate_report_gui.png)

  - **Spike (JMeter + Task Manager & View Results Tree GUI):**

    ![Spike - JMeter & Task Manager](../evidence/spike/jmeter_taskmgr.png)

    ![Spike - View Results Tree GUI](../evidence/spike/view_results_tree_gui.png)

### 2.5. Endurance / Soak Test (12 phút ở 140 VU) & Ngưỡng phần cứng
Chạy liên tục **12 phút (`720s`)** ở mức **140 VU** ổn định (`23120328_Soak_20261130.jmx`, `08:35:48 → 08:48:08`), thu được `128.700` HTTP samples (`25.708` đơn hàng tạo mới):

| Chỉ số Endurance | Giá trị đo thực tế |
|---|---|
| **Số VU ổn định duy trì** | **140 VU** (liên tục 12 phút) |
| **Max stable RPS** | **178,81 req/s** |
| **p95 / p99 toàn cục** | **`19 ms`** / **`122 ms`** (Avg: `9,70 ms`, Max: `833 ms`) |
| **Error rate** | **0,00%** |
| **RAM đầu → RAM cuối (`node.exe`)** | **`65,98 MB` → `134,96 MB`** (tăng tuyến tính **`+68,98 MB`**, tốc độ **`+5,74 MB/phút`**) |
| **Memory ceiling ghi nhận** | **`134,96 MB`** (trong 12 phút; nguyên nhân tăng liên tục là `userCarts` trong RAM không xóa sau checkout) |
| **CPU `node.exe` trung bình / đỉnh** | **`34,84%` / `47,10%`** (1 core) · **`2,18%` / `2,94%`** (toàn máy 16 luồng) |

- Ngoài vấn đề RAM tăng đều do `userCarts`, bảng `orders` phình lên hơn `25.700` dòng trong 12 phút làm tốc độ `GET /api/orders/my-orders` chậm rõ rệt: **2 phút đầu** có `Avg = 5,47 ms, p95 = 12 ms`, nhưng đến **2 phút cuối** đã tăng lên `Avg = 17,22 ms, p95 = 62 ms` (gấp ~5 lần ở `p95`).
![Soak - JMeter & Task Manager](../evidence/soak/jmeter_taskmgr.png)

### 2.6. Ghi nhận GitHub Issues (`kqanGit/eshop-sut`)
Các lỗi chức năng và hiệu năng liên quan đến luồng W3 đã kiểm chứng khớp với các issue đang mở trên repo nhóm (`#50`, `#51` về lockout `+2`/`180s`; `#160`, `#161`, `#162` về giỏ hàng/checkout; `#174` về rò RAM `userCarts`; `#176` lộ password; `#177` `200 {}` sản phẩm). Hiện tượng bổ sung phát hiện qua bài Soak là `GET /api/orders/my-orders` chậm ~5 lần khi bảng `orders` vượt `25.000` dòng do thiếu index `orders(user_id)` (được phân tích chi tiết ở Task 2).

---

## 3. Task 2 — AI phân tích `.jtl` & Săn lỗi hiểu sai

### 3.1. Misinterpretation Hunt (Các lỗi AI đọc sai so với raw `.jtl`)
Khi đưa tóm tắt số liệu và mẫu `.jtl` cho AI đọc, AI đã mắc các lỗi diễn giải sau so với kết quả tính trực tiếp từ file `.jtl` gốc bằng `scripts/analyze_jtl.py`:

| # | Nhận định sai của AI | Giá trị đúng trong raw `.jtl` | Giải thích nguyên nhân sai |
|---|---|---|---|
| 1 | AI báo tổng số request của bài Load là `7.056` và `Avg Latency = 1,96 ms`. | Tổng HTTP sampler thật là **`3.528`** (`Avg Latency = 3,92 ms`); `3.528` dòng còn lại là dòng cha `TransactionController` (`URL=null`, `Latency=0`). | AI không phân biệt cột `URL=null` của `TransactionController` với sampler HTTP thật, làm nhân đôi tổng sample và chia đôi độ trễ trung bình. |
| 2 | AI kết luận hiệu năng Load chậm bất thường vì `Average = 14,43 ms` cao hơn cả Stress (`5,79 ms`). | Ở Load, `p50 = 3 ms`, **`p95 = 9 ms`**, `p99 = 14 ms`; `Average` bị kéo vọt lên chỉ vì **1 outlier** `POST /api/checkout` bị `SocketTimeoutException` (`36.985 ms`). | AI chỉ nhìn giá trị trung bình (`Average`) mà bỏ qua percentile (`p95`/`p99`) nên hiểu nhầm toàn bộ hệ thống bị chậm. |
| 3 | AI gom toàn bộ response code `401` và `403` vào lỗi xác thực của hệ thống khi chạy Load/Spike. | Ở Load (`15` mẫu) và Spike (`30` mẫu) nhánh `Lockout_*`, toàn bộ mã `401/403` đều có `success=true` (lỗi thật của hệ thống là `0,00%`). | AI chỉ lọc theo mã HTTP `>= 400` mà không kiểm tra tên nhãn `Lockout_*` và cột `success` của assertion mong đợi. |
| 4 | Ở bài Soak, AI kết luận tốc độ truy vấn DB ổn định suốt 12 phút vì `GET /api/orders/my-orders` có `p95` chung là `20 ms`. | Tách theo thời gian: **2 phút đầu** `p95 = 12 ms` (`Avg = 5,47 ms`), nhưng **2 phút cuối** tăng vọt lên **`p95 = 62 ms`** (`Avg = 17,22 ms`). | AI tổng hợp gộp toàn bộ file `.jtl` 12 phút mà không phân tích xu hướng theo thời gian khi dữ liệu SQLite tăng lên `25.708` dòng. |

### 3.2. Đánh giá đề xuất tối ưu của AI (`Feasible` vs `Hallucinated`)

| Đề xuất của AI | Phân loại | Lý do dựa trên mã nguồn `eshop-sut/backend` |
|---|---|---|
| Thêm index cho `orders(user_id)` | **Feasible** | `database.js` dòng 74–81 tạo bảng `orders` không có index ngoài khóa chính, trong khi `GET /api/orders/my-orders` (`server.js` dòng 313) lọc theo `user_id` và bị chậm ~5x ở cuối Soak test. |
| Bật chế độ SQLite WAL (`PRAGMA journal_mode = WAL;`) | **Feasible** | Backend thực sự dùng `sqlite3` (`database.js` dòng 1); bật WAL giúp giảm khóa đọc/ghi đồng thời khi nhiều VU vừa `checkout` vừa gọi `my-orders`. |
| Xóa `userCarts[userId]` sau khi checkout thành công | **Feasible** | `server.js` dòng 14 & 297 dùng object `userCarts` trong RAM và không dọn sau checkout, khớp trực tiếp với nguyên nhân RAM tăng `+5,74 MB/phút` trong bài Soak. |
| Cấu hình `pg.Pool` tăng max connections cho PostgreSQL | **Hallucinated** | Kiểm tra `package.json` và `database.js` cho thấy SUT dùng file `sqlite3` cục bộ, không hề sử dụng PostgreSQL. |
| Đánh index cột `products.stock` để tăng tốc kiểm tồn kho | **Hallucinated** | Bảng `products` trong `database.js` dòng 64–71 chỉ có 6 cột (`id, name, price, description, imageUrl, category_id`), không có cột `stock`. |
| Giảm TTL của Redis cache cho giỏ hàng | **Hallucinated** | SUT không dùng Redis; giỏ hàng đang nằm ở biến cục bộ `const userCarts = {}` ngay trong bộ nhớ tiến trình Node. |

---

## 4. Task 3 — Đề xuất Continuous Performance Testing (G9.6)

### 4.1. Sơ đồ quy trình đề xuất (Flowchart)

```mermaid
flowchart TD
    A["Commit / PR mới trên eshop-sut"] --> B{"Phân loại file thay đổi"}
    B -- "Chỉ docs / README / CSS" --> C["Bỏ qua Perf Test (Pass nhanh)"]
    B -- "Đụng backend/ hoặc package.json" --> D["Chạy Smoke Perf Test (1-2 phút, tải nhỏ)"]
    D --> E{"Lỗi chức năng hoặc Error > 1%?"}
    E -- "Có" --> F["FAIL Build & Báo lỗi ngay trên PR"]
    E -- "Không" --> G{"Sửa API/DB nhạy cảm hiệu năng?"}
    G -- "Không" --> H["PASS Smoke Test, kết thúc"]
    G -- "Có" --> I["Chạy Load rút gọn (3-5 phút) trên runner cố định"]
    I --> J["Trích p95 từ raw .jtl bằng analyze_jtl.py"]
    J --> K{"p95 tăng > +20% so với baseline (lặp 2 lần)?"}
    K -- "Có" --> L["Gắn cờ Regression, comment bảng so sánh lên PR & chặn merge"]
    K -- "Không" --> M["PASS & Cập nhật đường baseline (rolling median)"]
```

### 4.2. Thảo luận Trade-offs

| Khía cạnh | Vấn đề thực tế | Hướng cân bằng trong mô hình |
|---|---|---|
| **Chi phí runner & thời gian** | Chạy Load/Stress/Soak đầy đủ ở mỗi commit mất 15–30 phút, làm chậm vòng phản hồi của nhóm. | Dùng bộ lọc đường dẫn file ở PR, chỉ chạy bài Load ngắn 3–5 phút khi đụng `backend/`; đẩy Stress và Soak lên lịch chạy ban đêm (nightly). |
| **Báo động giả (False alarms)** | Runner chia sẻ trên CI hay bị dao động CPU (noisy neighbor), dễ làm `p95` nhảy vọt tạm thời ở một lần chạy đơn lẻ. | Cố định cấu hình runner, yêu cầu chạy xác minh lại 2 lần liên tiếp và dùng ngưỡng phần trăm tương đối (`+20%`) kết hợp chặn dưới tuyệt đối (vd chỉ cảnh báo nếu `p95 > 50 ms`). |
| **Báo động sót (Missed regressions)** | Đặt ngưỡng quá rộng hoặc chỉ chạy tải nhẹ dễ bỏ lọt lỗi suy giảm khi dữ liệu DB lớn (như lỗi thiếu index `orders(user_id)` chỉ lộ ở phút thứ 10 của Soak). | Giữ tập dữ liệu seed đủ lớn sẵn trong DB trước khi đo hoặc chạy Soak định kỳ hằng tuần để bắt lỗi phình dữ liệu/RAM. |
| **Trôi baseline (Baseline drift)** | Nếu mỗi lần pass đều cập nhật baseline ngay, hiệu năng chậm dần 3–5% qua nhiều commit có thể tích tụ mà không bị phát hiện. | So sánh song song với trung vị 5 lần chạy gần nhất và mốc chuẩn của release trước. |

---

## 5. AI Critique (273 từ)

Trong bài tập HW05 này, mình dùng AI để hỗ trợ lên khung JMeter test plan cho luồng W3, viết script Python đọc file `.jtl` và nháp phần phân tích kết quả. Tuy nhiên, kết quả ban đầu của AI vẫn có nhiều chỗ sai hoặc thiếu thực tế nếu không đọc lại code của EShop. Ví dụ khi mới hỏi về luồng đăng nhập và xem sản phẩm, AI mặc định dùng trường `username` thay vì `email` và chỉ kiểm tra HTTP status `200`, nên bỏ sót lỗi của SUT là `GET /api/products/:id` trả về `200` kèm JSON rỗng `{}` khi sai ID. Ngoài ra, AI cũng dễ gộp tài khoản kiểm thử lockout vào chung luồng tải chính hoặc đặt `assume_success` mặc định khiến JMeter báo fail ngay cả khi nhận đúng mã `401/403` như thiết kế. Khi đọc file `.jtl`, AI từng tính nhầm tổng số request vì cộng cả dòng cha `TransactionController` lẫn dòng con HTTP sampler, đồng thời đề xuất thêm connection pool cho PostgreSQL hoặc đánh index cột tồn kho dù backend thực tế chỉ dùng SQLite và không có cột `stock`. Nguyên nhân chính là AI không tự nhìn thấy toàn bộ `database.js` hay `server.js` nếu mình không đưa ngữ cảnh cụ thể, và nó hay suy đoán theo mẫu web thông thường. Qua bài này, mình rút ra nguyên tắc là chỉ xem AI như công cụ dựng khung nhanh; mọi tham số, assertion và nhận định về số liệu đều phải tự kiểm tra lại bằng cách chạy thử trên máy và đối chiếu trực tiếp với mã nguồn cũng như file log gốc.

---

## 6. Mandatory AI Use Disclosure

> "JMeter test plan skeletons (`Load`, `Stress`, `Spike`), the Python `.jtl` analysis script (`analyze_jtl.py`), and initial drafts of Task 2/Task 3 analysis were initially generated by Google Gemini; I reviewed and modified all payload fields (`username` → `email`), added `JSONPathAssertion` checks (`$.id`, `$.name`), isolated `W3_Lockout_Branch` with `bad_users.csv` and `assume_success=true`, tuned VU/think-time/listener configurations, and verified every metric directly from raw `.jtl` logs; all JMeter test executions, 12-minute endurance runs, hardware/Task Manager evidence, demo videos, and the AI Critique were produced and written by me. The detailed AI Audit Report is attached as `report/AI_Audit_Report.md` (and `.pdf`) together with `[AI-03]` and `[AI-05]`. I confirm I did not use AI to generate any artifact listed in the prohibited category."
