# Hướng dẫn Mở rộng từ `faiss-cpu` sang Milvus (Milvus Lite & WSL2 Docker)

## Khi nào cần chuyển từ FAISS thuần sang Milvus?
- `faiss-cpu` rất mạnh cho tìm kiếm vector thuần trong RAM, nhưng không tự lưu **metadata** (tên ảnh, danh mục, năm chụp, quyền truy cập), không tự hỗ trợ **Filtered Search** phức tạp (`year >= 2024 AND category == 'shoes'`), và không có API CRUD phân tán.
- **Milvus** bổ sung lớp Vector Database hoàn chỉnh bên trên chỉ mục ANN.

## Giai đoạn 1: Milvus Lite (Prototyping cục bộ, không cần Docker)
- Lưu file `.db` cục bộ (thích hợp < 100k vector thử nghiệm).
-Lưu ý Windows 11: Nếu `milvus-lite` phát sinh xung đột bánh răng C++ trên Python 3.13 Windows, hãy chạy trong **WSL2 Ubuntu** hoặc chuyển thẳng sang Giai đoạn 2 (Docker).

## Giai đoạn 2: Milvus Standalone trên Windows 11 WSL2 + Docker Desktop
1. Bật **WSL2** và **Docker Desktop** (giới hạn RAM WSL2 trong `%UserProfile%\.wslconfig` tối đa `8GB` để máy 16GB RAM không bị treo).
2. Chạy container Milvus Standalone (`milvusdb/milvus`) ở cổng `19530`.
3. Định nghĩa Schema Collection tối thiểu gồm:
   - `image_id` (`VARCHAR` / `INT64`, primary key)
   - `embedding` (`FLOAT_VECTOR`, `dim=512`, `metric_type="COSINE"` hoặc `"IP"` trên vector đã chuẩn hóa L2)
   - `category` (`VARCHAR`), `year` (`INT64`) phục vụ Hybrid/Filtered Search.
4. Tạo Index (`HNSW` hoặc `IVF_FLAT`), gọi `collection.load()` trước khi truy vấn, và luôn chạy song song đối chiếu Recall@K với `ExactNumpyIndex`.
