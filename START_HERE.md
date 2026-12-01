# Bắt đầu với AI Forge V2.1

AI Forge là môi trường học AI/ML bằng tiếng Việt cho người biết C++ đang quay lại Python. Ứng dụng chạy tại `http://127.0.0.1:3000`, lưu tiến độ trong IndexedDB của trình duyệt và hỗ trợ sao lưu JSON. Bạn có thể đọc trước học liệu. Cổng đánh giá chính thức yêu cầu các điều kiện tiên quyết của lộ trình.

## Mở ứng dụng trên Windows

Lần cài đặt đầu tiên hoặc khi vừa cập nhật mã nguồn, chạy trong PowerShell tại thư mục repository:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run start
```

Lần đầu cần Internet để lấy dependency npm, các wheel Pyodide đúng phiên bản và font lúc build. Lệnh build chuẩn bị tài nguyên trình duyệt. Lần mở tiếp theo có thể chạy `npm.cmd run start` hoặc mở `start-ai-forge.bat` sau khi có bản build. Lệnh khởi động kiểm tra các tệp Pyodide và Monaco cục bộ. Nếu báo thiếu tài nguyên, chạy `npm.cmd run sync:assets` khi có Internet rồi khởi động lại.

Dùng đúng địa chỉ [127.0.0.1:3000](http://127.0.0.1:3000) và cùng hồ sơ trình duyệt để tiếp tục tiến độ đã lưu. Bạn có thể xuất hoặc nhập lại JSON ở **Cài đặt & Sao lưu**. Các tài liệu tham khảo bên ngoài, cài thư viện Python tùy chọn và tải mô hình vẫn có thể cần Internet.

## Học theo thứ tự nào

1. Mở **Bảng điều khiển** và bấm **Học tiếp** để vào bài định hướng.
2. Làm **Chẩn đoán đầu vào**. Nếu đạt ngưỡng cả cú pháp Python lẫn tự gỡ lỗi, lộ trình bỏ qua tám bài cú pháp cơ bản và giữ phần bẫy Python từ `lesson-p01-09`.
3. Đọc kế hoạch trong **Lộ trình**. Lịch chuẩn dành **4.680 phút trong 12 tuần đầu**. Phần cuối Image Classifier và cổng đánh giá Computer Vision nằm ở **tuần 13**, với dự án trước đánh giá. Mỗi tuần tối đa **420 phút**. Lịch cá nhân hóa có thể giãn thêm để dành thời gian luyện và ôn tập.
4. Dùng **Học tiếp** sau khi làm bài. Bài Python trong trình duyệt dùng Pyodide. Bài yêu cầu Python cục bộ hoặc PyTorch có nhãn và hướng dẫn riêng.
5. Xuất JSON định kỳ và trước khi đổi trình duyệt, địa chỉ cục bộ hoặc dọn dữ liệu trình duyệt.

## Trạng thái bàn giao

**Release Candidate đã được xác minh trên Chromium.** Bộ `verify:all` trả `0`, ba lượt trình duyệt đầy đủ đều đạt 16/16 và ca lưu tiến độ đạt 20/20 khi chạy lặp. Dùng mục hướng dẫn Windows ở trên để mở bản cục bộ.

- [Kết luận phát hành V2.1](docs/stabilization/RELEASE_VERDICT.md)
- [Kết quả kiểm thử V2.1](docs/stabilization/FINAL_TEST_RESULTS.md)
- [Phạm vi và giới hạn xác minh](docs/stabilization/KNOWN_LIMITATIONS.md)
- [Lộ trình và nguồn dữ liệu lịch học](docs/research/CURRICULUM_SPEC.md)
- [Hướng dẫn người học](LEARNER_GUIDE.md) và [cài đặt Python trên Windows](WINDOWS_SETUP.md)

Báo cáo M6 trong `docs/overnight/` lưu bằng chứng lịch sử của bản V2. Điểm học thuật 90,5/100 là đánh giá mô phỏng bằng AI. Học liệu vẫn có 0 mục được người thật duyệt.
