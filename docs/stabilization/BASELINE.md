# Baseline AI Forge V2.1

- Nhánh sửa lỗi `codex/ai-forge-v2.1-stabilization`, tạo từ `7e2ee71`. `git status --short` trống trước khi tạo nhánh.
- Lần kiểm toán trước trên commit này: build, lint, typecheck, nội dung, Python, 43 Vitest và 9/10 Chromium đạt. `verify:all` trả `1`. Ca M6 trỏ lại `lesson-p00-01` sau khi giao diện thông báo đã ghi nhận bài đúng. Chạy riêng ca M6 đạt.
- Chromium chỉ kết nối localhost: Python chuẩn chạy; NumPy và SQLite báo thiếu thư viện, hai wheel trả HTTP `404`. 42/138 bài code trên trình duyệt khai báo hai gói. Bật Monaco phát sinh yêu cầu tới `cdn.jsdelivr.net`.
- Lịch cũ có 4.720 phút trong 12 tuần đầu, 8.515 phút trong 22 tuần. Cổng Computer Vision được xếp ở tuần 12, trong khi phần cuối dự án tiên quyết nằm ở tuần 13. Trình duyệt mới có thể mở trang và bấm nộp bài đánh giá.
- Lần chạy baseline mới với `CI=1` đạt 10/10 Chromium và 43/43 Vitest, `verify:all` trả `0`. Typecheck, lint, kiểm tra nội dung, ví dụ, dự án và build đều đạt. Chunk lớn nhất 420,9 KB. Trình chạy dự án báo 57 ca reference, gồm 4 ca bỏ qua và 9/9 starter thất bại đúng thiết kế. Kết quả khác lần kiểm toán trước cho thấy ca Học tiếp có tính gián đoạn.
