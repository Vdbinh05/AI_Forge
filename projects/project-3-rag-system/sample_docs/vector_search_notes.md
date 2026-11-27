# Hướng dẫn FAISS và Milvus trên Windows 11

Trên Windows 11, thư viện FAISS chỉ cài đặt chính thức qua gói `faiss-cpu` bằng pip; không có bản `faiss-gpu` chính thức cho Windows pip.
Khi tính độ tương đồng Cosine, hãy chuẩn hóa L2 vector trước khi nạp vào `IndexFlatIP` để tích vô hướng tương đương xếp hạng với khoảng cách Euclid L2.
Khi muốn mở rộng sang Milvus Standalone có lọc metadata, hãy dùng WSL2 kết hợp Docker Desktop và giới hạn RAM WSL2 tối đa 8GB.
