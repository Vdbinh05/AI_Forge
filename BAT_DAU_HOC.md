# BẮT ĐẦU HỌC NGAY — AI FORGE

## 1. Cách mở và dừng ứng dụng trên Windows
- **Mở nhanh**: Nháy đúp **`START_AI_FORGE.cmd`** ở thư mục gốc dự án (hoặc mở trình duyệt vào **`http://127.0.0.1:3000`** nếu server đã chạy).
- **Lưu ý quan trọng về nơi lưu dữ liệu**: Toàn bộ tiến độ được lưu cục bộ trong IndexedDB (`AIForgeV2DB`) gắn với đúng địa chỉ **`http://127.0.0.1:3000`** và **hồ sơ trình duyệt (browser profile)** bạn đang dùng. Mở bằng `http://localhost:3000`, đổi cổng (port) hoặc dùng trình duyệt/profile khác sẽ trỏ sang kho dữ liệu trống khác.
- **Dừng server khi nghỉ học**: Mở cửa sổ dòng lệnh của `START_AI_FORGE.cmd`, nhấn **`Ctrl + C`** (gõ `Y` nếu được hỏi) rồi đóng cửa sổ.

## 2. Đường dẫn học ngay Ngày 1 & Chọn lộ trình AI / Data Analyst
- **Bàn học chính (học tiếp & ôn thẻ đến hạn)**: [http://127.0.0.1:3000/dashboard](http://127.0.0.1:3000/dashboard)
- **Bài đầu tiên (chạy Python ngay trên trình duyệt)**: [http://127.0.0.1:3000/learn/lesson-p00-01](http://127.0.0.1:3000/learn/lesson-p00-01)
- **Bài chẩn đoán 7 miền (+ kiểm tra Toán 3 chặng tự chọn)**: [http://127.0.0.1:3000/onboarding](http://127.0.0.1:3000/onboarding)
- **Chọn hướng học & ngân sách tuần (`60–420 phút/tuần`)**: Vào [http://127.0.0.1:3000/roadmap](http://127.0.0.1:3000/roadmap) hoặc [http://127.0.0.1:3000/settings](http://127.0.0.1:3000/settings) (đồng bộ với `/career`) để chọn **Kỹ sư AI (`AI_ENGINEER`)** hoặc **Chuyên viên Phân tích Dữ liệu (`DATA_ANALYST`)**. Cả hai nhánh dùng chung nền tảng Python/Pandas/SQL (Phase 0–2); chuyển qua lại không làm mất tiến độ đã học.

## 3. Lưu tiến độ tự động & Sao lưu JSON an toàn
- Mỗi lần đọc bài, chạy test code Pyodide, nộp bài thi hay ghi chú (`/notes`), ứng dụng **lưu tức thì trên máy** — giữ nguyên khi tải lại trang (`F5`) hoặc khởi động lại máy/server trên cùng `http://127.0.0.1:3000`.
- **Sao lưu định kỳ**: Cuối mỗi tuần (hoặc trước khi dọn dữ liệu trình duyệt / đổi máy), vào [http://127.0.0.1:3000/settings](http://127.0.0.1:3000/settings) → bấm **Xuất JSON sao lưu** để cất tệp `.json` vào ổ đĩa. Khi khôi phục bằng **Nhập JSON sao lưu**, hệ thống tự chặn ghi đè nhầm nếu dữ liệu trên máy mới hơn tệp nhập và hoàn tác an toàn nếu tệp hỏng.

## 4. Kế hoạch Buổi 1 theo số phút thực tế (AI Engineer & Data Analyst)
Hai hướng **AI Engineer** và **Data Analyst** có **cùng nội dung khởi động Ngày 1** (`lesson-p00-01` = **45 phút**; `assess-diag-00` = **30 phút**):

- **Phương án Buổi 1 trọn vẹn (`75 phút`)**:
  1. **Bài định hướng `/learn/lesson-p00-01` (`45 phút`)**: Đọc 4 mục lý thuyết, bấm **Chạy code** ví dụ Pyodide đầu tiên, tự giải bài `ex-p00-01-hello-budget` + bài dự đoán `ex-p00-01-predict-budget` và câu tự kiểm cuối bài. *(Nếu lỡ mở lời giải `L6`, hãy tự giải bài biến thể `ex-p00-01-variant-floor-neg` ở mức gợi ý `<= L4` để khôi phục quyền tự lực).*
  2. **Chẩn đoán `/onboarding` (`30 phút`, 21 câu, không dùng AI ngoài)**: Xác định điểm xuất phát thật (mạnh C++ nhưng quên Python vẫn học chắc từ `lesson-p01-01` **40 phút**; chỉ rút gọn sang `lesson-p01-09` **45 phút** khi đạt `>= 85%` cả cú pháp `D2` lẫn sửa lỗi `D3`). Có thể làm luôn hoặc bỏ qua/làm lại sau 6 câu kiểm tra nhanh Toán 3 chặng.
- **Nếu hôm nay bạn chỉ có `25 phút` (Điểm dừng giữa buổi — không ép gấp bài 45 phút)**:
  1. Đọc **Mục 1 → Mục 3** của `/learn/lesson-p00-01` và bấm **Chạy code** ở khung ví dụ Pyodide (`~15 phút`).
  2. Hoàn thành bài thực hành đầu tiên **`ex-p00-01-hello-budget`** (`~10 phút`), rồi **dừng nghỉ ngay tại đây** (tiến độ bài tập đã tự lưu).
  3. Buổi sau học nốt **`20 phút` còn lại** của `lesson-p00-01` (Mục 4 + `ex-p00-01-predict-budget` + câu quiz cuối bài), rồi mới sang `/onboarding` (`30 phút`).
- **Ngân sách cả Tuần 1 theo Planner**:
  - Mức mặc định **`420 phút/tuần`**: Nhánh **AI Engineer** xếp **350/420 phút** (`290p` học + `60p` ôn tập; toàn lộ trình chuẩn `22 tuần = 8.520p`); nhánh **Data Analyst** xếp **410/420 phút** (`365p` học + `45p` ôn tập; toàn lộ trình chuẩn từ đầu `6 tuần = 2.370p`, không bắt học Deep Learning/GPU).
  - Mức bận thi **`60 phút/tuần`** (kéo thanh ngân sách ở `/settings`): Cả hai nhánh đều chỉ xếp **`lesson-p00-01` (`45p`) + ôn tập `review-w01` (`15p`) = `60/60 phút`** ở Tuần 1, và dời **`assess-diag-00` (`30p`) + `review-w02` (`30p`) = `60/60 phút`** sang Tuần 2 mà không báo trễ hạn.
