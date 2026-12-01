# Phạm vi và giới hạn xác minh V2.1

| Hạng mục | Trạng thái | Giới hạn |
| --- | --- | --- |
| GPU và CUDA | PARTIAL | Máy có RTX 4060 Laptop 8 GB. PyTorch được dùng để kiểm tra là `2.14.0+cpu`, báo CUDA không khả dụng. |
| Dữ liệu và mô hình thật | PARTIAL | Dự án được kiểm tra bằng dữ liệu giả lập, bộ tài liệu mẫu, hoặc ảnh PPM tạo trong thư mục tạm. OpenCLIP được kiểm tra qua mô phỏng giao diện. Chưa đo hiệu năng hay chất lượng trên trọng số và tập dữ liệu thật. |
| Ứng dụng cục bộ | PARTIAL | Lần cài đặt cần tải gói npm, wheel Pyodide phiên bản đã khóa và font trong build. Mở liên kết tham khảo, cài gói Python tùy chọn và tải mô hình có thể cần Internet. Phạm vi xác minh trình duyệt là Chromium. |
| Tiến độ và kiểm chứng | PARTIAL | IndexedDB gắn với địa chỉ và hồ sơ trình duyệt. Sao lưu trước khi đổi địa chỉ hoặc xóa dữ liệu. Mô hình đơn người dùng công nhận bằng chứng trong ứng dụng cục bộ. |
| Thẩm định học liệu | PARTIAL | Học liệu vẫn có 0 mục được người thật duyệt. Chưa đo thời lượng với một người học thật kéo dài nhiều tuần. |
| Gợi ý và biên lai cục bộ | PARTIAL | V2 ghi nhận một số gợi ý L4 còn sát biểu thức Python và khóa xác minh biên lai nằm ở client. V2.1 dùng biên lai và dấu băm để giữ nhất quán dữ liệu trên máy; bằng chứng phù hợp với tự học. |

Giai đoạn tiếp theo ưu tiên một lượt thực hành có người học thật, duyệt học liệu nâng cao, và một smoke test nhẹ trên bản PyTorch CUDA trước khi đo mô hình bằng dữ liệu thật.
