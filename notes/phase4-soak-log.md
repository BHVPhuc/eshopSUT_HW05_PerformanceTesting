# Phase 4 — Kết quả Endurance / Soak Test 12 phút (23120328)

- **Ngày chạy:** 2026-11-30 (`08:35:48` → `08:48:08`)
- **Test Plan:** `testplans/23120328_Soak_20261130.jmx` (`140` VU duy trì, ramp-up `30s`, thời lượng `720s`, think-time `500–1000 ms`)
- **Raw `.jtl`:** `results/23120328_Soak_20261130.jtl`
- **HTML Report:** `reports/23120328_Soak_20261130_html/`
- **Log tài nguyên:** `evidence/soak/resource_usage.csv`

---

## 1. Bảng ngưỡng Endurance thực tế trên máy `LAPTOP-KAG`

| Chỉ số | Giá trị đo được |
|---|---|
| **Số VU ổn định duy trì** | **140 VU** (liên tục 12 phút) |
| **Tổng mẫu HTTP (`Main W3`)** | **128.700 requests** (`25.708` đơn hàng tạo mới) |
| **Max stable RPS** | **178,81 req/s** (`0,00%` error trong 12 phút) |
| **`p95` / `p99` toàn cục** | **`19 ms`** / **`122 ms`** (Max: `833 ms`, Avg: `9,70 ms`) |
| **Error rate** | **0,00%** |
| **RAM đầu → RAM cuối (`node.exe`)** | **`65,98 MB` → `134,96 MB`** (tăng liên tục **`+68,98 MB`**, tốc độ **`+5,74 MB/phút`**) |
| **Memory ceiling ghi nhận** | **`134,96 MB`** (trong cửa sổ 12 phút; có dấu hiệu tăng tuyến tính do `userCarts` không được giải phóng sau checkout) |
| **CPU `node.exe` trung bình / đỉnh** | **`34,84%` / `47,10%`** (trên 1 core) · **`2,18%` / `2,94%`** (tổng hệ thống 16 luồng) |

---

## 2. Xu hướng suy giảm truy vấn theo thời gian (`orders` không có index)

So sánh hiệu năng của `GET /api/orders/my-orders` (`SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC`):
- **2 phút đầu (`0–2 phút`, `3.928` mẫu):** `Avg = 5,47 ms`, `p95 = 12 ms`
- **2 phút cuối (`10–12 phút`, `4.231` mẫu, khi bảng `orders` vượt `25.000` dòng):** `Avg = 17,22 ms` (tăng ~3,1x), `p95 = 62 ms` (tăng ~5,2x)

---

## 3. Kết quả theo từng Endpoint (`analyze_jtl.py`)

| Label | Samples | Errors | Err% | Avg(ms) | p50 | p90 | p95 | p99 | Max | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `POST /api/login` | 25.798 | 0 | 0,00% | 12,01 | 7 | 15 | 22 | 164 | 833 | 35,84 |
| `GET /api/products/1..5` *(mỗi ID ~5.153–5.154)* | 25.768 | 0 | 0,00% | ~8,76 | 4 | 12 | 17–18 | 118–144 | 680 | ~35,86 |
| `POST /api/cart` | 25.740 | 0 | 0,00% | 3,59 | 2 | 3 | 5 | 53 | 477 | 35,83 |
| `POST /api/checkout` | 25.708 | 0 | 0,00% | 13,65 | 8 | 17 | 24 | 152 | 741 | 35,84 |
| `GET /api/orders/my-orders` | 25.686 | 0 | 0,00% | 10,47 | 6 | 14 | 20 | 122 | 686 | 35,84 |
| **TOTAL (HTTP Main W3)** | **128.700** | **0** | **0,00%** | **9,70** | **5** | **14** | **19** | **122** | **833** | **178,81** |
