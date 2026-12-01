# Nhật ký kiểm thử hồi quy V2.1

Hiện trạng trước khi sửa được lưu trong [Baseline](BASELINE.md). Kết quả hậu kiểm và các lần chạy lặp được ghi riêng theo lệnh và lần chạy.

## Tái hiện lỗi Học tiếp trên bản build baseline

Chromium chặn riêng thao tác ghi `lessonProgress` trạng thái `PRACTICED` bằng `IDBTransaction.abort()`. Giao diện vẫn báo đã ghi nhận, IndexedDB có một `codingAttempts` nhưng không có `lessonProgress`, trình duyệt nhận `AbortError`, và Dashboard tiếp tục gợi ý `/learn/lesson-p00-01`. Đây là phép thử lỗi ghi có kiểm soát, bổ sung cho lần E2E đầy đủ từng thất bại ngắt quãng.

## Lần tích hợp đầu

`verify:all` trả `1`, Chromium đạt 12/16. Typecheck, lint, nội dung, Python, 57/57 test dự án, 53/53 Vitest và production build đều đạt.

| Ca thất bại | Nguyên nhân và xử lý |
| --- | --- |
| M3 mô tả lộ trình | Ca cũ khớp câu chữ đã được cập nhật. Ca mới kiểm tra tổng thời lượng và thứ tự dự án trước cổng CV ở tuần 13. |
| M3 mở đề nâng cao | Hồ sơ trắng chỉ được xem trước. Ca kiểm tra cả khóa trước và hiện đúng đề sau khi cung cấp bằng chứng của các tiên quyết. |
| M5 Project Studio tới Career | Fixture nay có một dự án tiên quyết đã hoàn thành. Ca kiểm tra tổng số tăng từ một lên hai sau nghiệm thu, cùng các bước chặn dữ liệu thiếu trước đó. |
| M6 ôn nhanh sau chẩn đoán | Lịch xem trước chờ hoàn thành bài định hướng mới áp dụng nhánh ôn nhanh. Đã cho phép lịch hiển thị nhánh vừa được xác minh ngay sau chẩn đoán. Việc công nhận các tín chỉ chính thức vẫn đi qua đồ thị tiên quyết. |

## Kết quả sau khi xử lý

Build cuối đạt 16/16 Chromium tại mỗi lượt trong ba lượt liên tiếp với retries tắt. `verify:all` trả `0`. Ca ghi tiến độ được lặp thêm 20 lần trên cùng build và đạt 20/20. Reviewer độc lập kiểm lại cả luồng xem trước nhánh ôn nhanh và bước định hướng. Số liệu chi tiết nằm ở [kết quả kiểm thử](FINAL_TEST_RESULTS.md).
