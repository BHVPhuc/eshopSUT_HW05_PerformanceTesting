# HW05 – Performance Testing (EShop SUT)

- **Sinh viên:** Bùi Huỳnh Vĩnh Phúc — **MSSV:** `23120328`
- **Nhóm:** Nhóm 09 (Quân – Quang – Phúc)
- **Workflow:** **W3 – Detail, Buy & History**
- **Hostname thực thi:** `LAPTOP-KAG`
- **Public GitHub Repo:** https://github.com/BHVPhuc/eshopSUT_HW05_PerformanceTesting
- **Demo Video chính (YouTube Unlisted, ≥ 6 phút):** `[DÁN LINK YOUTUBE DEMO CHÍNH]`
- **Demo Video Agent Skill (YouTube Unlisted):** `[DÁN LINK YOUTUBE DEMO AGENT SKILL]`

---

## 1. Bảng tự đánh giá (Self-Assessment)

> *(Cập nhật cột **Self-Assessed Grade** khớp với số điểm 3 chữ số ở tên file `.zip` sau khi hoàn tất quay video và gắn đủ ảnh/PDF.)*

| No. | Criteria | Grade | Self-Assessed Grade |
|---|---|---:|---:|
| 1 | Task 1 — Load testing | 30 | 30 |
| 2 | Task 1 — Stress testing | 20 | 20 |
| 3 | Task 1 — Spike testing | 20 | 20 |
| 4 | Task 2 — AI analysis + misinterpretation hunt (with correct values from raw logs) | 10 | 10 |
| 5 | Task 3 — Continuous Performance Testing proposal (G9.6) | 10 | 10 |
| 6 | Agent Skills | 10 | 10 |
| | **Total** | **100** | **100** |

---

## 2. Test Summary Report

### 2.1. Các kịch bản đã chạy (JMeter `5.6.3` CLI)
- **Load (`testplans/23120328_Load_20261130.jmx`):** `30` VU trong `300s` (Listener: *Summary Report*) → `3.528` HTTP samples (`1` lỗi `SocketTimeoutException` ở `POST /api/checkout`, `0,03%` err), `p95 = 9 ms`, `11,77 RPS`; Lockout branch `15` mẫu (`0,00%` lỗi).
- **Stress (`testplans/23120328_Stress_20261130.jmx`):** `SteppingThreadGroup` tăng bậc `20 → 160` VU (Listener: *Aggregate Report*) → `57.710` HTTP samples (`0,00%` err), `p95 = 14 ms`, `117,90 RPS`, `node.exe` CPU 1-core đỉnh `48,96%`; Lockout branch `30` mẫu (`0,00%` lỗi).
- **Spike (`testplans/23120328_Spike_20261130.jmx`):** `UltimateThreadGroup` nền `10` VU → bùng nổ `140` VU → hồi phục về `10` VU (Listener: *View Results Tree*) → `20.210` HTTP samples (`0,00%` err), `p95 = 13 ms`, `81,46 RPS`; Lockout branch `30` mẫu (`0,00%` lỗi).
- **Endurance / Soak (`testplans/23120328_Soak_20261130.jmx`):** `140` VU duy trì liên tục **12 phút (`720s`)** → `128.700` HTTP samples (`25.708` đơn hàng tạo mới, `0,00%` err).

### 2.2. Nhóm Endpoint đã phủ (Workflow W3 – Detail, Buy & History)
1. **Auth-heavy (`FR-02`):** `POST /api/login` (`users.csv`) + nhánh `W3_Lockout_Branch` tách riêng (`bad_users.csv`) xác minh khóa sau 2 lần sai (`401 → 401 → 403`).
2. **Read-heavy (`FR-06`):** `GET /api/products/:id` (`product_ids.csv`, `id = 1..5`) kèm JSON Assertion kiểm tra `$.id` và `$.name`.
3. **Transactional (`FR-07`, `FR-08`, `FR-11`):** `POST /api/cart` → `POST /api/checkout` → `GET /api/orders/my-orders`.

### 2.3. Ngưỡng Endurance trên phần cứng `LAPTOP-KAG`
- **Số VU ổn định duy trì:** **140 VU** (12 phút liên tục)
- **Max stable RPS:** **178,81 req/s** (`0,00%` error rate)
- **Độ trễ tại ngưỡng:** `p95 = 19 ms`, `p99 = 122 ms`, `Avg = 9,70 ms`
- **RAM `node.exe` (memory ceiling):** `65,98 MB` (đầu) → **`134,96 MB`** (đỉnh/cuối, tăng **`+5,74 MB/phút`** do `userCarts` trong RAM không giải phóng sau checkout)
- **CPU `node.exe`:** `34,84%` trung bình / `47,10%` đỉnh (1 core) · `2,18%` / `2,94%` toàn máy
- **Suy giảm truy vấn theo thời gian (`orders` không có index):** `GET /api/orders/my-orders` tăng từ `p95 = 12 ms` (2 phút đầu) lên `p95 = 62 ms` (2 phút cuối)

### 2.4. Bugs & Vấn đề hiệu năng ghi nhận (`https://github.com/kqanGit/eshop-sut/issues`)
- Các bug chức năng/hiệu năng ảnh hưởng trực tiếp tới W3 đã kiểm chứng trên repo nhóm: `#50`, `#51` (lockout tăng `+2` và khóa `180s`), `#160`, `#161`, `#162` (checkout không xóa giỏ hàng), `#174` (rò RAM `userCarts` khi soak), `#176` (lộ plaintext password), `#177` (`GET /api/products/:id` trả `200 {}`).
- Phát hiện thêm từ bài Soak W3: **`1`** `SocketTimeoutException` ở `POST /api/checkout` lúc Load và **`GET /api/orders/my-orders` chậm ~5x** (`p95` `12 ms → 62 ms`) khi bảng `orders` vượt `25.000` dòng do thiếu index `orders(user_id)`.

---

## 3. Cấu trúc thư mục chính

- `report/` — `HW05_Report.md`, `AI_Audit_Report.md`, `AI_Critique.md` *(và bản `.pdf` khi xuất nộp)*
- `testplans/` — `23120328_{Load,Stress,Spike,Soak}_20261130.jmx`
- `data/` — `users.csv`, `bad_users.csv`, `product_ids.csv`
- `results/` — 4 file `.jtl` đầy đủ
- `reports/` — 4 thư mục HTML report
- `evidence/` — `resource_usage.csv` và ảnh chụp phần cứng / Task Manager / GUI listener
- `scripts/` — `seed_data.py`, `reset_state.py`, `analyze_jtl.py`, `run_phase3.ps1`, `run_phase4_soak.ps1`
- `skill/` — Reusable Agent Skill (`SKILL.md` + `scripts/analyze_jtl.py`)
- `notes/` — Ghi chú endpoint thật, Phase 2 review, Phase 3 & Phase 4 execution logs
- `git_commit_log.txt` — Lịch sử commit từng bước của repo
