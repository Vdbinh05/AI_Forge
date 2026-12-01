# Kết quả kiểm thử V2.1

## Trước khi sửa

`verify:all` trên `7e2ee71` trả `1` với 9/10 Chromium trong lần kiểm toán và trả `0` với 10/10 trong lần tái chạy baseline. Cả hai lần đều đạt 43/43 Vitest. Phép thử lỗi ghi có kiểm soát tái hiện thông báo thành công khi chưa ghi đủ. Xem [baseline](BASELINE.md) và [nhật ký hồi quy](REGRESSION_REPORT.md).

## Kiểm tra chấm bài và dự án

- Python native 3.13.2 chạy 164/164 lời giải tham chiếu, loại 164 bài trống, 164 starter và 180 biến thể sai. Cả 15 câu code trong đánh giá đều phân biệt starter và tham chiếu. Có 7 ví dụ bài học chỉ kiểm tra cú pháp. Dòng kết quả trước đây dùng nhãn dễ nhầm với Pyodide và đã được đổi tên thành thực thi native.
- Năm ca Vitest bổ sung kiểm tra lời giải hợp lệ dùng import cục bộ, thiếu import, bài trống, hardcode và kiểu bool sai ngay cả khi môi trường đặt `PYTHONOPTIMIZE=1`.
- Chạy CPU riêng với bốn ca trước đây bị bỏ qua. scikit-learn và FAISS chạy được ở baseline. Hai API FastAPI trả HTTP 422 cho JSON hợp lệ. Sau sửa, 9/9 bản tham chiếu đạt **57/57, 0 bỏ qua**. 9/9 starter thất bại đúng thiết kế.
- Lượt theo cấu hình Python mặc định sau sửa cũng đạt 9/9 bản tham chiếu và 9/9 starter thất bại đúng thiết kế, với 4 ca optional được báo bỏ qua. Lượt tổng hợp đầy đủ đặt `AIFORGE_PYTHON` tới `.venv/stabilization-projects/Scripts/python.exe` để chạy cả 57 ca.
- Môi trường tùy chọn nằm trong `.venv/stabilization-projects`. Phiên bản gồm NumPy 2.5.0, pandas 3.0.3, torch 2.14.0+cpu, torchvision 0.29.0, Pillow 12.2.0, SciPy 1.18.1, scikit-learn 1.9.1, faiss-cpu 1.16.0, FastAPI 0.165.0, Pydantic 2.13.5, httpx 0.28.1 và Starlette 1.10.0.
- Bài ML dùng 120 mẫu lệch lớp từ seed 7. Image Classifier dùng dữ liệu sanity và 24 ảnh PPM tạo tại chỗ. Visual Search dùng vector chuẩn và mock OpenCLIP. RAG dùng `sample_docs`. Research chạy bộ giả lập với seed 7, 21 và 42. CUDA báo không khả dụng trong bản PyTorch CPU.

## Cài mới và Chromium chuyên đề

- Trong thư mục tạm sạch, `npm ci` cài 579 package. Với `public/` trống, `sync:assets:check` trả `1` và nêu đúng tệp thiếu. `sync:assets` rồi `sync:assets:check` đều trả `0`. Đây là kiểm tra cài mới độc lập với `node_modules` của repository.
- Phiên đầu của bộ `test:e2e:localhost` có 2 ca đạt và 1 ca thất bại vì test tạo Worker thủ công khác chế độ bundle production. Sau khi đổi test sang dùng đúng Worker do giao diện production khởi tạo, bộ chuyên đề đạt 3/3. Worker thực chạy toàn bộ 42 ca bài tập dùng NumPy hoặc SQLite. Bài Python cơ bản, phép nhân ma trận, SQL tạo bảng/chèn/truy vấn, Monaco, KaTeX, font, SVG, theme, timeout, restart, và phục hồi sau wheel trả 404 đều có kiểm tra. Không thấy request ngoài localhost trong các luồng đó.
- Sau đó mở rộng ca Worker thành toàn bộ 138 bài code chạy trình duyệt. Bộ localhost-only vẫn đạt 3/3 trong lượt chuyên đề, gồm 138/138 bộ test lời giải tham chiếu.
- Hai ca `v21-next-progress.spec.ts` trên build tích hợp đầu tiên đều đạt. Ca lỗi lưu có kiểm soát được lặp 20 lần, đạt 20/20, không dùng retries.

## Chuỗi xác minh trên build phát hành

| Lượt | Lệnh | Kết quả | Thời gian Chromium |
| --- | --- | --- | --- |
| 1 | `npm.cmd run verify:all` | Exit 0, 16/16 Chromium | 110,0 giây theo bộ chạy tổng hợp |
| 2 | `npm.cmd run test:e2e -- --reporter=list` | Exit 0, 16/16 Chromium | 1,8 phút theo Playwright |
| 3 | `npm.cmd run test:e2e -- --reporter=list` | Exit 0, 16/16 Chromium | 1,8 phút theo Playwright |
| Lặp Học tiếp | `npm.cmd run test:e2e -- v21-next-progress.spec.ts -g "persists an attempt atomically" --repeat-each=20 --reporter=list` | Exit 0, 20/20 | 23,1 giây theo Playwright |

Lượt 1 cũng đạt typecheck, lint, kiểm tra nội dung, kiểm tra ví dụ và chấm code, 57/57 test dự án, 53/53 Vitest, build production và 11/11 trang tĩnh. Chunk JavaScript lớn nhất là 420,9 KB so với trần 500 KB.

Ba lượt đầy đủ chạy liên tiếp trên cùng build với `CI=1`, một worker và `retries: 0`. Bộ chuyên đề localhost nằm trong cả ba lượt. Báo cáo [hồi quy](REGRESSION_REPORT.md) giữ riêng các lỗi của lượt tích hợp đầu.
