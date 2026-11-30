# Phase 3 — Nhật ký chạy Load / Stress / Spike chính thức (23120328)

- **Ngày chạy:** 2026-11-30
- **Máy thực thi:** LAPTOP-KAG
- **JMeter:** Apache JMeter 5.6.3 CLI

## Load
- **Bắt đầu:** 2026-11-30 08:10:53
- **Kết thúc:** 2026-11-30 08:15:59
- **JMeter Exit Code:** 0
- **File `.jtl`:** `results/23120328_Load_20261130.jtl`
- **HTML Report:** `reports/23120328_Load_20261130_html/`
- **Resource `node.exe`:** samples=53, ram_start=68.07 MB, ram_peak=73.25 MB, ram_end=72.78 MB, cpu_1core_avg=2.93%, cpu_1core_peak=6.53%, cpu_sys_peak=0.41%
- **Seed trước run:** `Seed summary -> total: 230, created: 230, skipped (already exists): 0, failed: 0`
- **Reset sau run:**
```text
[2026-11-30 08:15:59] Reset SQLite state complete:
  - Accounts unlocked/reset (had attempts/lock): 5 (total phuc_% reset: 230)
  - Test orders deleted: 698
  - Note: in-memory userCarts in server.js cannot be cleared via SQLite; for a full RAM/cart reset between official runs, restart 'node server.js' and re-run seed_data.py.
  - Login verification (phuc_lock_001@eshop.test): status=200, ok=True, detail=OK (token received)
```

## Stress
- **Bắt đầu:** 2026-11-30 08:16:07
- **Kết thúc:** 2026-11-30 08:24:28
- **JMeter Exit Code:** 0
- **File `.jtl`:** `results/23120328_Stress_20261130.jtl`
- **HTML Report:** `reports/23120328_Stress_20261130_html/`
- **Resource `node.exe`:** samples=99, ram_start=68.36 MB, ram_peak=130.77 MB, ram_end=128.95 MB, cpu_1core_avg=23.50%, cpu_1core_peak=48.96%, cpu_sys_peak=3.06%
- **Seed trước run:** `Seed summary -> total: 230, created: 230, skipped (already exists): 0, failed: 0`
- **Reset sau run:**
```text
[2026-11-30 08:24:29] Reset SQLite state complete:
  - Accounts unlocked/reset (had attempts/lock): 10 (total phuc_% reset: 230)
  - Test orders deleted: 11513
  - Note: in-memory userCarts in server.js cannot be cleared via SQLite; for a full RAM/cart reset between official runs, restart 'node server.js' and re-run seed_data.py.
  - Login verification (phuc_lock_001@eshop.test): status=200, ok=True, detail=OK (token received)
```

## Spike
- **Bắt đầu:** 2026-11-30 08:24:37
- **Kết thúc:** 2026-11-30 08:28:55
- **JMeter Exit Code:** 0
- **File `.jtl`:** `results/23120328_Spike_20261130.jtl`
- **HTML Report:** `reports/23120328_Spike_20261130_html/`
- **Resource `node.exe`:** samples=51, ram_start=67.83 MB, ram_peak=129.79 MB, ram_end=75.84 MB, cpu_1core_avg=14.37%, cpu_1core_peak=41.00%, cpu_sys_peak=2.56%
- **Seed trước run:** `Seed summary -> total: 230, created: 230, skipped (already exists): 0, failed: 0`
- **Reset sau run:**
```text
[2026-11-30 08:28:55] Reset SQLite state complete:
  - Accounts unlocked/reset (had attempts/lock): 10 (total phuc_% reset: 230)
  - Test orders deleted: 4013
  - Note: in-memory userCarts in server.js cannot be cleared via SQLite; for a full RAM/cart reset between official runs, restart 'node server.js' and re-run seed_data.py.
  - Login verification (phuc_lock_001@eshop.test): status=200, ok=True, detail=OK (token received)
```


---

## Bảng tổng hợp số liệu từ raw .jtl (scripts/analyze_jtl.py)

### JTL Analysis: 23120328_Load_20261130.jtl

#### 1. HTTP Samplers (Main W3 Flow)
| Label | Samples | Errors | Err% | Avg(ms) | Min | p50 | p90 | p95 | p99 | Max | AvgLat(ms) | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| GET /api/orders/my-orders | 694 | 0 | 0.00% | 2.72 | 1 | 2 | 4 | 5 | 8 | 22 | 2.70 | 2.38 |
| GET /api/products/1 | 142 | 0 | 0.00% | 2.38 | 1 | 2 | 4 | 5 | 8 | 10 | 2.34 | 0.49 |
| GET /api/products/2 | 143 | 0 | 0.00% | 2.76 | 1 | 2 | 4 | 5 | 10 | 32 | 2.72 | 0.48 |
| GET /api/products/3 | 143 | 0 | 0.00% | 2.41 | 1 | 2 | 3 | 5 | 10 | 17 | 2.37 | 0.49 |
| GET /api/products/4 | 142 | 0 | 0.00% | 2.47 | 1 | 2 | 4 | 5 | 11 | 13 | 2.46 | 0.49 |
| GET /api/products/5 | 142 | 0 | 0.00% | 2.25 | 0 | 2 | 4 | 4 | 6 | 10 | 2.23 | 0.50 |
| POST /api/cart | 706 | 0 | 0.00% | 2.07 | 0 | 2 | 3 | 4 | 6 | 31 | 2.04 | 2.38 |
| POST /api/checkout | 698 | 1 | 0.14% | 60.89 | 3 | 8 | 10 | 12 | 22 | 36985 | 7.89 | 2.38 |
| POST /api/login | 718 | 0 | 0.00% | 4.61 | 1 | 4 | 7 | 8 | 12 | 44 | 4.59 | 2.40 |
| **TOTAL** | **3528** | **1** | **0.03%** | **14.43** | **0** | **3** | **8** | **9** | **14** | **36985** | **3.92** | **11.77** |

#### 2. Transaction Controllers (Parent Samples)
| Label | Samples | Errors | Err% | Avg(ms) | Min | p50 | p90 | p95 | p99 | Max | AvgLat(ms) | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 01_Login | 718 | 0 | 0.00% | 4.61 | 1 | 4 | 7 | 8 | 12 | 44 | 0.00 | 2.40 |
| 02_ProductDetail | 712 | 0 | 0.00% | 2.45 | 0 | 2 | 4 | 5 | 10 | 32 | 0.00 | 2.40 |
| 03_AddToCart | 706 | 0 | 0.00% | 2.07 | 0 | 2 | 3 | 4 | 6 | 31 | 0.00 | 2.38 |
| 04_Checkout | 698 | 1 | 0.14% | 60.89 | 3 | 8 | 10 | 12 | 22 | 36985 | 0.00 | 2.38 |
| 05_OrderHistory | 694 | 0 | 0.00% | 2.72 | 1 | 2 | 4 | 5 | 8 | 22 | 0.00 | 2.38 |
| **TOTAL** | **3528** | **1** | **0.03%** | **14.43** | **0** | **3** | **8** | **9** | **14** | **36985** | **0.00** | **11.77** |

#### 3. Lockout Branch (Isolated bad_users.csv)
| Label | Samples | Errors | Err% | Avg(ms) | Min | p50 | p90 | p95 | p99 | Max | AvgLat(ms) | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Lockout_01_WrongPass1 | 5 | 0 | 0.00% | 15.20 | 5 | 7 | 32 | 38 | 43 | 44 | 15.00 | 0.21 |
| Lockout_02_WrongPass2 | 5 | 0 | 0.00% | 4.60 | 3 | 4 | 6 | 7 | 7 | 7 | 4.60 | 0.21 |
| Lockout_03_VerifyLocked | 5 | 0 | 0.00% | 4.20 | 3 | 3 | 6 | 7 | 7 | 7 | 4.20 | 0.21 |
| **TOTAL** | **15** | **0** | **0.00%** | **8.00** | **3** | **5** | **11** | **22** | **40** | **44** | **7.93** | **0.62** |

#### Response Code Summary
- `Lockout_01_WrongPass1` -> HTTP `401` (success=true): 5
- `Lockout_02_WrongPass2` -> HTTP `401` (success=true): 5
- `Lockout_03_VerifyLocked` -> HTTP `403` (success=true): 5
- `POST /api/checkout` -> HTTP `Non HTTP response code: java.net.SocketTimeoutException` (success=false): 1
- **Top Failure Reasons:**
  - (1x) POST /api/checkout [Non HTTP response code: java.net.SocketTimeoutException]: Test failed: code expected to equal /

****** received  : [[[Non HTTP response code: java.net.SocketTimeoutException]]]

****** comparison: [[[200                                                    ]]]

/

### JTL Analysis: 23120328_Stress_20261130.jtl

#### 1. HTTP Samplers (Main W3 Flow)
| Label | Samples | Errors | Err% | Avg(ms) | Min | p50 | p90 | p95 | p99 | Max | AvgLat(ms) | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| GET /api/orders/my-orders | 11474 | 0 | 0.00% | 5.69 | 1 | 4 | 11 | 14 | 24 | 190 | 5.68 | 23.60 |
| GET /api/products/1 | 2319 | 0 | 0.00% | 4.62 | 0 | 3 | 10 | 13 | 20 | 162 | 4.62 | 4.75 |
| GET /api/products/2 | 2310 | 0 | 0.00% | 4.70 | 0 | 3 | 10 | 13 | 23 | 124 | 4.70 | 4.76 |
| GET /api/products/3 | 2311 | 0 | 0.00% | 4.54 | 0 | 3 | 9 | 12 | 20 | 115 | 4.53 | 4.74 |
| GET /api/products/4 | 2316 | 0 | 0.00% | 4.62 | 0 | 3 | 10 | 12 | 22 | 133 | 4.61 | 4.75 |
| GET /api/products/5 | 2318 | 0 | 0.00% | 4.56 | 0 | 3 | 9 | 12 | 19 | 123 | 4.55 | 4.76 |
| POST /api/cart | 11546 | 0 | 0.00% | 2.06 | 0 | 2 | 3 | 4 | 8 | 89 | 2.06 | 23.67 |
| POST /api/checkout | 11513 | 0 | 0.00% | 9.34 | 2 | 8 | 14 | 18 | 29 | 172 | 9.34 | 23.64 |
| POST /api/login | 11603 | 0 | 0.00% | 7.25 | 2 | 5 | 12 | 15 | 28 | 220 | 7.24 | 23.72 |
| **TOTAL** | **57710** | **0** | **0.00%** | **5.79** | **0** | **4** | **11** | **14** | **25** | **220** | **5.78** | **117.90** |

#### 2. Transaction Controllers (Parent Samples)
| Label | Samples | Errors | Err% | Avg(ms) | Min | p50 | p90 | p95 | p99 | Max | AvgLat(ms) | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 01_Login | 11603 | 0 | 0.00% | 7.25 | 2 | 5 | 12 | 15 | 28 | 220 | 0.00 | 23.71 |
| 02_ProductDetail | 11574 | 0 | 0.00% | 4.61 | 0 | 3 | 10 | 12 | 21 | 162 | 0.00 | 23.68 |
| 03_AddToCart | 11546 | 0 | 0.00% | 2.06 | 0 | 2 | 3 | 4 | 8 | 89 | 0.00 | 23.67 |
| 04_Checkout | 11513 | 0 | 0.00% | 9.34 | 2 | 8 | 14 | 18 | 29 | 172 | 0.00 | 23.64 |
| 05_OrderHistory | 11474 | 0 | 0.00% | 5.69 | 1 | 4 | 11 | 14 | 24 | 190 | 0.00 | 23.60 |
| **TOTAL** | **57710** | **0** | **0.00%** | **5.79** | **0** | **4** | **11** | **14** | **25** | **220** | **0.00** | **117.87** |

#### 3. Lockout Branch (Isolated bad_users.csv)
| Label | Samples | Errors | Err% | Avg(ms) | Min | p50 | p90 | p95 | p99 | Max | AvgLat(ms) | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Lockout_01_WrongPass1 | 10 | 0 | 0.00% | 7.70 | 3 | 4 | 9 | 24 | 36 | 39 | 7.50 | 0.19 |
| Lockout_02_WrongPass2 | 10 | 0 | 0.00% | 3.70 | 2 | 3 | 5 | 6 | 7 | 7 | 3.70 | 0.19 |
| Lockout_03_VerifyLocked | 10 | 0 | 0.00% | 3.50 | 2 | 3 | 5 | 6 | 6 | 6 | 3.50 | 0.19 |
| **TOTAL** | **30** | **0** | **0.00%** | **4.97** | **2** | **4** | **6** | **7** | **30** | **39** | **4.90** | **0.55** |

#### Response Code Summary
- `Lockout_01_WrongPass1` -> HTTP `401` (success=true): 10
- `Lockout_02_WrongPass2` -> HTTP `401` (success=true): 10
- `Lockout_03_VerifyLocked` -> HTTP `403` (success=true): 10
- Zero failed assertions across HTTP Main & Lockout samples.

### JTL Analysis: 23120328_Spike_20261130.jtl

#### 1. HTTP Samplers (Main W3 Flow)
| Label | Samples | Errors | Err% | Avg(ms) | Min | p50 | p90 | p95 | p99 | Max | AvgLat(ms) | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| GET /api/orders/my-orders | 3986 | 0 | 0.00% | 5.11 | 1 | 4 | 10 | 12 | 18 | 43 | 5.10 | 16.36 |
| GET /api/products/1 | 815 | 0 | 0.00% | 4.70 | 1 | 3 | 10 | 12 | 17 | 24 | 4.69 | 3.35 |
| GET /api/products/2 | 811 | 0 | 0.00% | 4.80 | 1 | 3 | 10 | 12 | 18 | 43 | 4.79 | 3.33 |
| GET /api/products/3 | 816 | 0 | 0.00% | 4.79 | 1 | 3 | 9 | 11 | 20 | 37 | 4.79 | 3.34 |
| GET /api/products/4 | 817 | 0 | 0.00% | 4.68 | 0 | 3 | 10 | 12 | 17 | 25 | 4.67 | 3.35 |
| GET /api/products/5 | 806 | 0 | 0.00% | 4.61 | 1 | 3 | 9 | 12 | 17 | 25 | 4.61 | 3.37 |
| POST /api/cart | 4039 | 0 | 0.00% | 2.18 | 0 | 2 | 3 | 4 | 7 | 32 | 2.17 | 16.45 |
| POST /api/checkout | 4013 | 0 | 0.00% | 9.10 | 4 | 8 | 14 | 17 | 21 | 38 | 9.09 | 16.32 |
| POST /api/login | 4107 | 0 | 0.00% | 6.96 | 2 | 6 | 12 | 14 | 21 | 59 | 6.94 | 16.62 |
| **TOTAL** | **20210** | **0** | **0.00%** | **5.61** | **0** | **4** | **11** | **13** | **20** | **59** | **5.60** | **81.46** |

#### 2. Transaction Controllers (Parent Samples)
| Label | Samples | Errors | Err% | Avg(ms) | Min | p50 | p90 | p95 | p99 | Max | AvgLat(ms) | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 01_Login | 4107 | 0 | 0.00% | 6.96 | 2 | 6 | 12 | 14 | 21 | 59 | 0.00 | 16.62 |
| 02_ProductDetail | 4065 | 0 | 0.00% | 4.72 | 0 | 3 | 10 | 12 | 18 | 43 | 0.00 | 16.45 |
| 03_AddToCart | 4039 | 0 | 0.00% | 2.18 | 0 | 2 | 3 | 4 | 7 | 32 | 0.00 | 16.45 |
| 04_Checkout | 4013 | 0 | 0.00% | 9.10 | 4 | 8 | 14 | 17 | 21 | 38 | 0.00 | 16.32 |
| 05_OrderHistory | 3986 | 0 | 0.00% | 5.11 | 1 | 4 | 10 | 12 | 18 | 43 | 0.00 | 16.36 |
| **TOTAL** | **20210** | **0** | **0.00%** | **5.61** | **0** | **4** | **11** | **13** | **20** | **59** | **0.00** | **81.46** |

#### 3. Lockout Branch (Isolated bad_users.csv)
| Label | Samples | Errors | Err% | Avg(ms) | Min | p50 | p90 | p95 | p99 | Max | AvgLat(ms) | RPS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Lockout_01_WrongPass1 | 10 | 0 | 0.00% | 10.30 | 3 | 5 | 32 | 33 | 34 | 34 | 10.30 | 0.19 |
| Lockout_02_WrongPass2 | 10 | 0 | 0.00% | 3.20 | 2 | 3 | 4 | 5 | 5 | 5 | 3.20 | 0.19 |
| Lockout_03_VerifyLocked | 10 | 0 | 0.00% | 3.10 | 2 | 3 | 4 | 4 | 4 | 4 | 3.10 | 0.19 |
| **TOTAL** | **30** | **0** | **0.00%** | **5.53** | **2** | **4** | **5** | **20** | **33** | **34** | **5.53** | **0.55** |

#### Response Code Summary
- `Lockout_01_WrongPass1` -> HTTP `401` (success=true): 10
- `Lockout_02_WrongPass2` -> HTTP `401` (success=true): 10
- `Lockout_03_VerifyLocked` -> HTTP `403` (success=true): 10
- Zero failed assertions across HTTP Main & Lockout samples.
