---
name: api-performance-testing
description: Quy trình chuẩn hóa kiểm thử hiệu năng REST API với Apache JMeter (Load, Stress, Spike, Soak), kiểm tra bẫy assertion/lockout và phân tích raw `.jtl` ra p50/p90/p95/p99/RPS/error%. Dùng khi cần thiết kế test plan từ danh sách endpoint, chạy CLI và đọc kết quả log JMeter.
---

# Agent Skill: API Performance Testing & `.jtl` Analysis

## Khi nào sử dụng
Kích hoạt skill này khi người dùng muốn:
1. Thiết kế bộ test plan JMeter (`Load`, `Stress`, `Spike`, `Soak`) cho một workflow REST API hoàn chỉnh.
2. Sinh dữ liệu CSV tách biệt cho luồng chính và luồng kiểm thử lỗi/lockout.
3. Chạy kiểm thử không giao diện (`jmeter -n`) kèm xuất HTML report và phân tích raw `.jtl`.

---

## Quy trình 5 bước

### Bước 1: Xác minh đặc tả & mã nguồn SUT
Trước khi tạo test plan, kiểm tra trực tiếp mã nguồn hoặc tài liệu API của SUT để chốt:
- `HOST`, `PORT`, `PROTOCOL`, cơ chế xác thực (JWT Bearer / Cookie) và tên trường payload chính xác (vd: `email` thay vì `username`).
- Quy tắc khóa tài khoản (lockout) và cách reset trạng thái giữa các lần chạy.
- Các trường hợp endpoint trả HTTP `200` nhưng nội dung rỗng (vd: `200 {}`).

### Bước 2: Chuẩn bị dữ liệu CSV data-driven
- Tách riêng file tài khoản hợp lệ (`users.csv`) và tài khoản dùng để kiểm thử lockout (`bad_users.csv`) để không làm hỏng luồng tải chính.
- Đảm bảo số dòng `users.csv` đủ lớn cho mức VU cao nhất, hoặc cấu hình rõ ràng `recycle`/`shareMode`.
- Kiểm tra điều kiện tồn kho / dữ liệu nền trước khi chạy để tránh lỗi nghiệp vụ bị hiểu nhầm thành lỗi hiệu năng.

### Bước 3: Sinh Test Plan & Rà soát theo Checklist Con người
Áp dụng nguyên tắc cấu trúc JMeter chuẩn:
- `HTTP Request Defaults` + `HTTP Header Manager` + `CSV Data Set Config` (`ignoreFirstLine=true`, `UTF-8`).
- Bọc từng bước trong `TransactionController` (`parent=true`, `includeTimers=false`) và đặt `UniformRandomTimer` trong `TestAction` ở giữa các bước.
- **Checklist bắt buộc trước khi chạy chính thức:**
  - [ ] Đã có JSON Assertion kiểm tra nội dung response (`$.token`, `$.id`, `$.orderId`...), không chỉ kiểm HTTP `200`?
  - [ ] Nhánh lockout đã tách `ThreadGroup` riêng với `bad_users.csv` và bật `Assertion.assume_success = true` cho mã `401`/`403`?
  - [ ] Mỗi kịch bản (`Load`, `Stress`, `Spike`) dùng 1 loại Listener khác nhau và tắt `View Results Tree` khi chạy tải cao?
  - [ ] Tên file đúng quy ước `{MSSV}_{ScenarioType}_{YYYYMMDD}.jmx`?

### Bước 4: Chạy CLI & Giám sát tài nguyên
Reset sạch DB/trạng thái trước mỗi lần chạy, sau đó chạy lệnh chuẩn:
```bash
jmeter -n -t testplans/<testplan>.jmx -l results/<out>.jtl -e -o reports/<out>_html
```
Ghi nhận song song CPU% và RAM (MB) của tiến trình backend để phát hiện rò rỉ bộ nhớ hoặc nghẽn CPU.

### Bước 5: Phân tích Raw `.jtl` bằng Script
Chạy script đi kèm trong skill để tách riêng HTTP Samplers, Transaction Controllers và nhánh Lockout:
```bash
python skill/scripts/analyze_jtl.py --markdown results/<out>.jtl
```
**Lưu ý khi đọc kết quả:**
- Không lấy `Average` thay cho `p95`/`p99`.
- Tách `Latency` (TTFB) khỏi `elapsed` (tổng thời gian nhận đủ response).
- Không gộp nhầm dòng cha `TransactionController` với dòng con HTTP sampler làm nhân đôi số sample, và không tính lỗi cố ý của nhánh kiểm thử `401/403` thành lỗi hệ thống.
