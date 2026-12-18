# Portfolio Project 4: Case Phân tích E-Commerce Thực chiến (Data Analyst)

## 1. Bối cảnh & Bài toán Kinh doanh
Giám đốc Kinh doanh của một sàn thương mại điện tử nhận thấy báo cáo tổng doanh thu tháng từ file truy vấn SQL cũ cao bất thường so với số tiền thực thu về tài khoản ngân hàng, đồng thời đội Sản phẩm muốn biết có nên ra mắt giao diện Thanh toán mới (Variant B) sau đợt thử nghiệm A/B hay không.

Dự án này dẫn bạn đi trọn vẹn một vòng đời phân tích chuẩn **Data Analyst Intern**:
1. **Kiểm toán Grain & Làm sạch dữ liệu thô (`build_clean_ecommerce_db`)**: Khử trùng webhook `orders`, `order_items`, `refunds` và loại bỏ bản ghi thiếu khóa chính.
2. **Đối soát KPI bằng SQLite CTE & Đo sai số Fan-out (`query_reconciled_kpis`)**: Chứng minh định lượng mức phóng đại doanh thu nếu `JOIN` trực tiếp `1-to-N` không tiền tổng hợp, và khóa công thức `GMV`, `Net Revenue`, `AOV`, `Refund Rate`.
3. **Phân tích Giữ chân Đoàn hệ (`compute_monthly_cohort_retention`)**: Lập ma trận Cohort theo tháng mua đầu tiên vắt qua ranh giới năm.
4. **Thẩm định A/B Test có cổng SRM & Guardrail (`audit_checkout_ab_test`)**: Chặn lỗi lệch tỷ lệ mẫu (SRM), chặn dừng sớm (Peeking), tính khoảng tin cậy 95% và kiểm tra chỉ số canh gác hoàn hàng.
5. **Xuất Bản ghi nhớ Quyết định & Đặc tả Star Schema (`generate_decision_memo_markdown`)**.

## 2. Ranh giới Công cụ Desktop vs Tự động hóa Python
- Toàn bộ pipeline đối soát dữ liệu, SQLite CTE/Window và kiểm định thống kê chạy 100% cục bộ bằng Python 3.11+ chuẩn (`sqlite3`, `math`, `unittest`).
- Khi trình bày portfolio cho nhà tuyển dụng BI/DA, bạn có thể xuất các bảng sạch từ pipeline này thành CSV nạp vào **Power BI Desktop (Windows 11)** theo đúng lược đồ Star Schema nêu trong Memo. Hệ thống kiểm thử CLI chỉ xác nhận độ chính xác của mã nguồn và số liệu đối soát, không giả lập việc bạn đã mở giao diện Power BI Desktop.

## 3. Lệnh Xác minh Cục bộ
```powershell
npm.cmd run verify:project -- proj-4-da-ecommerce
```
