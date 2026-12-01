# AI Audit Report — HW05 Performance Testing

**Declaration:** I use AI tools for the following tasks.

---

## 1. Student Information

| Field | Value |
|---|---|
| **Student name** | Bửu Huỳnh Vĩnh Phúc |
| **Student ID** | 23120328 |
| **Class / Cohort** | CS423 / CSC13003 – Software Testing (Nhóm 09) |
| **Assignment ID** | HW05-AI (Performance Testing) |
| **Assignment date** | 2026-11-30 |
| **AI tool(s) used** | Yes — Gemini (hỗ trợ thiết kế test plan, viết script và nháp phân tích) |

---

## 2. Audit Table (Các lần tương tác chính)

| # | (1) Prompt + Tool + Time | (2) AI Output (tóm tắt) | (3) Verdict | (4) Reasoning (ISTQB / Kỹ thuật / SUT) | (5) Student Fix |
|---|---|---|---|---|---|
| 1 | **Tool:** Gemini<br>**Time:** 02:05 30/11/2026<br>**Prompt:** "Mình làm luồng W3 trên EShop: đăng nhập, xem chi tiết 1 sản phẩm, thêm giỏ hàng, checkout rồi xem lịch sử đơn. Cho mình danh sách endpoint, payload mẫu và thông số VU gợi ý cho Load/Stress/Spike trên laptop i5-12500H 16GB RAM." | Gợi ý các endpoint `/api/login` dùng `username`/`password`, `/api/products/:id`, `/api/cart`, `/api/checkout`, `/api/orders/my-orders`; đề xuất Load 30 VU, Stress tăng lên 160 VU, Spike 10→140 VU. | **INCOMPLETE** | AI suy đoán theo chuẩn REST chung nên dùng sai tên trường `username` (SUT thật trong `server.js` dùng `email`) và chưa biết đặc thù `userCarts` lưu trong RAM hay `initDatabase()` xóa DB mỗi lần khởi động server. | Đọc lại `backend/server.js` và `backend/database.js`, sửa payload đăng nhập sang `email`, ghi chép lại vào `notes/sut-endpoints.md` và viết `seed_data.py` chạy sau khi bật server. |
| 2 | **Tool:** Gemini<br>**Time:** 02:11 30/11/2026<br>**Prompt:** "Giúp mình tạo file JMeter `.jmx` cho kịch bản Load 30 VU chạy 5 phút từ các CSV `users.csv` và `product_ids.csv`, gắn Response Assertion 200 cho từng bước." | Sinh cấu trúc `ThreadGroup`, `HTTP Request Defaults`, `CSV Data Set Config` và `Response Assertion` kiểm tra HTTP `200` cho cả 5 bước, dùng `Summary Report`. | **INCOMPLETE** | Theo ISTQB FL kiểm thử API, chỉ kiểm tra HTTP `200` là assertion yếu; trong `server.js` dòng 161, `GET /api/products/:id` sai ID vẫn trả `200 {}`. Ngoài ra AI để `UniformRandomTimer` chung dễ ảnh hưởng đo thời gian transaction. | Bổ sung `JSONPathAssertion` (`$.token`, `$.id`, `$.name`, `$.message`, `$.orderId`, `$[0].id`) và bọc timer trong `TestAction` với `TransactionController.includeTimers=false`. |
| 3 | **Tool:** Gemini<br>**Time:** 02:13 30/11/2026<br>**Prompt:** "Chỉnh thêm Stress dùng SteppingThreadGroup, Spike dùng UltimateThreadGroup và thêm phần test tài khoản bị khóa sau khi nhập sai mật khẩu." | Tạo 2 file `.jmx` dùng `SteppingThreadGroup` và `UltimateThreadGroup` với `Aggregate Report` và `View Results Tree`, nhưng ban đầu gộp bước nhập sai mật khẩu chung `users.csv` và không bật `assume_success` cho `401/403`. | **INVALID** | Theo đặc tả SUT (`FR-02` và code `server.js` dòng 54–58), sai 2 lần sẽ khóa tài khoản 180 giây (lần 3 trả `403`). Dùng chung `users.csv` sẽ làm hỏng luồng tải chính, còn thiếu `assume_success=true` khiến JMeter đánh dấu fail mọi HTTP `401/403`. | Tách riêng `ThreadGroup` `W3_Lockout_Branch` dùng `bad_users.csv` (`recycle=false`), bật `assume_success=true` cho `401/403`, thêm `ConstantTimer` `250 ms` chờ SQLite ghi xong và tắt `View Results Tree` khi chạy CLI. |
| 4 | **Tool:** Gemini<br>**Time:** 08:29 30/11/2026<br>**Prompt:** "Đọc tóm tắt số dòng và thời gian phản hồi từ file `23120328_Load_20261130.jtl` và `23120328_Soak_20261130.jtl` rồi nhận xét hiệu năng giúp mình." | AI báo tổng số request Load là `7.056` (gấp đôi thực tế), nhận xét `Average = 14,43 ms` ở Load là bình thường và bỏ qua mức tăng độ trễ cuối bài Soak. | **INCOMPLETE** | JMeter ghi cả dòng cha `TransactionController` (`URL=null`, `Latency=0`) lẫn dòng con HTTP vào cùng CSV `.jtl`. Cộng cả hai làm sai tổng sample & latency; dùng `Average` cũng che mất `1` request timeout `36.985 ms` ở Load và sự chậm dần của `GET /api/orders/my-orders` cuối Soak. | Tự chạy `scripts/analyze_jtl.py` lọc riêng `URL != 'null'` và tách nhánh `Lockout_*`, tính lại chính xác `3.528` HTTP samples (Load) và `p95` của `my-orders` tăng từ `12 ms` lên `62 ms` (Soak). |
| 5 | **Tool:** Gemini<br>**Time:** 08:50 30/11/2026<br>**Prompt:** "Từ kết quả Stress và Soak của EShop, đề xuất 5 cách tối ưu backend cho hệ thống này." | Đề xuất: (1) thêm index `orders(user_id)`, (2) bật SQLite WAL, (3) dọn `userCarts` sau checkout, (4) dùng `pg.Pool` cho PostgreSQL, (5) đánh index cột `products.stock` và chỉnh Redis TTL. | **INCOMPLETE** | Các đề xuất (4) và (5) bịa công nghệ (hallucinated) vì kiểm tra `database.js` và `package.json` cho thấy SUT chỉ dùng `sqlite3`, không dùng PostgreSQL hay Redis và bảng `products` không có cột `stock`. | Giữ lại 3 đề xuất khả thi khớp mã nguồn (index `orders(user_id)`, SQLite WAL, giải phóng `userCarts`) và đánh dấu rõ 3 đề xuất còn lại là hallucinated trong Task 2. |
| 6 | **Tool:** Gemini<br>**Time:** 08:52 30/11/2026<br>**Prompt:** "Gợi ý mô hình Continuous Performance Testing tự động theo dõi commit của `eshop-sut` và cảnh báo khi `p95` tăng quá ngưỡng." | Trả về sơ đồ pipeline lọc thay đổi theo đường dẫn file (`backend/` vs docs), chạy smoke test rồi load test ngắn trên runner cố định, so `p95` với baseline và phân tích trade-off về chi phí, false alarm. | **VALID** | Phù hợp yêu cầu Task 3 (G9.6), bao quát được cách tránh chạy thừa bằng path filter và cách giảm báo động giả nhờ ngưỡng tương đối + runner ổn định. | Dùng làm khung sườn và chỉnh lại ví dụ câu lệnh theo script `analyze_jtl.py` cùng ngưỡng `p95` thực tế đo được trên máy. |

---

## 3. Summary of AI Accuracy

| Metric | Count | Percentage |
|---|---:|---:|
| **Total AI-generated artifacts audited** | 6 | 100,0% |
| **VALID** (đúng, dùng trực tiếp / chỉ chỉnh nhẹ) | 1 | 16,7% |
| **INCOMPLETE** (cần sửa hoặc bổ sung đáng kể) | 4 | 66,7% |
| **INVALID** (sai logic kỹ thuật, phải làm lại phần cốt lõi) | 1 | 16,7% |

---

## 4. Conclusion — Khi nào nên (và không nên) dùng AI

- **Nên dùng AI** để tạo khung XML/script ban đầu (ví dụ khung JMeter, script Python parse `.jtl`, nháp sơ đồ pipeline) nhằm tiết kiệm thời gian gõ lặp lại.
- **Không nên tin nguyên văn AI** ở các phần phụ thuộc vào code thực tế của SUT (tên field JSON, quy tắc lockout, cấu trúc DB) hoặc khi tổng hợp số liệu từ log thô — luôn phải chạy thử trực tiếp và kiểm tra lại từ dữ liệu thật trên máy.

---

## 5. Mandatory Disclosure & Signature

> "JMeter test plan skeletons (`Load`, `Stress`, `Spike`), the Python `.jtl` analysis script (`analyze_jtl.py`), and initial drafts of Task 2/Task 3 analysis were initially generated by Google Gemini; I reviewed and modified all payload fields (`username` → `email`), added `JSONPathAssertion` checks (`$.id`, `$.name`), isolated `W3_Lockout_Branch` with `bad_users.csv` and `assume_success=true`, tuned VU/think-time/listener configurations, and verified every metric directly from raw `.jtl` logs; all JMeter test executions, 12-minute endurance runs, hardware/Task Manager evidence, demo videos, and the AI Critique were produced and written by me. The detailed AI Audit Report is attached as Appendix A (`report/AI_Audit_Report.md` / `.pdf`). I confirm I did not use AI to generate any artifact listed in the prohibited category."

| Field | Value |
|---|---|
| **Student name (printed)** | Bửu Huỳnh Vĩnh Phúc |
| **Student ID** | 23120328 |
| **Class / Cohort** | CS423 / CSC13003 (Nhóm 09) |
| **Course** | CS423 / CSC13003 – Software Testing |
| **Instructor** | Dr. Lam Quang Vu / MSc. Tran Thi Bich Hanh |
| **Date** | 2026-12-02 |
| **Signature** | Bửu Huỳnh Vĩnh Phúc |
