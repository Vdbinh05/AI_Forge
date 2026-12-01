# Phân tích nguyên nhân gốc

## Học tiếp và lưu tiến độ

`ExerciseCard` báo đã ghi nhận trước khi chờ ghi IndexedDB. Hai thao tác ghi lần làm bài và cập nhật bài học chạy trong giao dịch riêng, nên giao dịch thứ nhất có thể hoàn tất còn giao dịch thứ hai bị gián đoạn hoặc thất bại. Dashboard đọc tiến độ một lần và có thể hiển thị liên kết mặc định trước lần đọc đầu tiên. Chromium với lỗi ghi được tiêm có kiểm soát tái hiện cả thông báo sớm lẫn việc ghi dở dang.

Lần làm bài và cập nhật tiến độ nay dùng chung giao dịch. Phản hồi thành công xuất hiện sau khi hoàn tất giao dịch. Dashboard quan sát các thay đổi đã ghi bằng Dexie, lấy cùng một ảnh chụp dữ liệu và đợi lần đọc đầu tiên rồi mới điều hướng. Khi tới chẩn đoán, nút mở luồng cá nhân hóa `/onboarding`. Kết quả chẩn đoán và hồ sơ được ghi trong một giao dịch.

## Pyodide và trình soạn thảo

Gói npm Pyodide 0.29.5 chứa runtime và manifest. Script cũ chỉ chép tệp lõi, trong khi worker dùng `/pyodide/` làm `indexURL` nên tìm wheel NumPy và SQLite tại localhost, nơi hai tệp chưa từng được đồng bộ. Loader mặc định của Monaco đi qua CDN khi người học bật trình soạn thảo.

Script mới lấy wheel đúng tên từ manifest, duyệt dependency và xác minh SHA-256 trước khi chấp nhận tệp. `prestart` kiểm tra tài nguyên cục bộ mà không tải mạng. Monaco lấy bản đã khóa từ gói npm, bao gồm loader và tài nguyên của trình soạn thảo. Worker báo rõ lỗi tải gói, cho phép thử lại và tách thời gian khởi tạo runtime khỏi thời hạn chạy mã bài tập.

## Chấm code và dự án

Các test cố định bỏ lọt lời giải hardcode hoặc chỉ đúng với dữ liệu mẫu ở scheduler, huấn luyện sanity, z-score, gradient ReLU và pooling. Nhiều test dựa vào alias import của lời giải, khiến một số cách viết hợp lệ dùng import trong hàm bị từ chối. Ca chấm nay tự nạp import và dùng namespace riêng ở cấp test. Dữ liệu biến đổi, trường hợp biên và mutant mới phát hiện năm mẫu sai đã tái hiện.

Hai API dự án nạp lớp Pydantic bên trong factory để giữ FastAPI tùy chọn. Import annotations theo dạng hoãn biến tên lớp cục bộ thành chuỗi khi FastAPI kiểm tra chữ ký, khiến JSON hợp lệ bị coi như thiếu tham số query. Chú thích tham số nay trỏ tới lớp đã được tạo trong factory. Test xác nhận schema OpenAPI, request JSON hợp lệ và kiểu đầu vào không đúng.

Bản xem và sao chép trong Project Studio được lưu riêng. Kiểm toán phát hiện 10/50 đoạn khác mã nguồn hiện tại, trong đó có bốn đoạn API đã sửa. Đã đồng bộ các đoạn đó và thêm kiểm tra đối chiếu tất cả 50 tài nguyên với tệp nguồn.

## Điều kiện tiên quyết và thời lượng

Đồ thị cũ khai báo dự án là tiên quyết của cổng Computer Vision, nhưng bộ lập lịch chỉ dựa vào danh sách tuần. Phần cuối dự án nằm sau bài đánh giá, và luồng nộp chưa kiểm tra đồ thị trong giao dịch ghi. Cờ mastery hoặc điểm trong dữ liệu nhập cũng có thể mâu thuẫn với bằng chứng.

Đã chuyển 40 phút làm cổng CV sang sau phần cuối dự án ở tuần 13. Dữ liệu hoạt động là nguồn chuẩn cho phép tính thời lượng. Validator duyệt đồ thị, kiểm tra đủ mục, chu trình, thứ tự phần cuối của hoạt động chia nhiều buổi, giới hạn phút, và bảng thời lượng trong đặc tả. Màn hình, hàm ghi kết quả và quá trình khôi phục tiến độ dùng cùng quy tắc công nhận bằng chứng. Đề nâng cao được đối chiếu với chỉ mục chấm của đủ 13 cổng. Dữ liệu cũ được giữ để tái xác định trạng thái từ lịch sử.

## Chẩn đoán và hồ sơ nhiều tab

Trình chẩn đoán cũ giữ cờ đã chạy sau khi người học thay đoạn code. Bản sửa cấp điểm cho đúng nội dung mã đã chạy đạt, lưu dấu băm gắn với đáp án và giữ tín chỉ ôn nhanh hợp lệ trong lịch sử. Settings đọc lại hồ sơ ngay trong giao dịch cập nhật để giữ kết quả chẩn đoán mới từ tab khác. Bản xuất JSON đọc các bảng trong cùng một giao dịch chỉ đọc.
