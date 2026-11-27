# Hướng dẫn Gắn nhãn Dữ liệu Đánh giá Truy xuất (Relevance Labeling Guide)

Khi tự đánh giá hệ thống Visual Search trên tập ảnh riêng (ví dụ 500–5.000 ảnh sản phẩm hoặc ảnh cảnh vật), bạn cần tạo bộ **Ground-Truth Relevance** sạch theo 4 bước:

1. **Chọn tập truy vấn đa dạng (50–100 queries)**:
   - Chia thành 3 nhóm: truy vấn ngắn 1–2 từ (`"red sneaker"`), truy vấn mô tả thuộc tính (`"black leather backpack on wooden table"`), và truy vấn khó / dễ nhầm (`"cat sleeping next to laptop"`).
2. **Quy ước ngưỡng liên quan rõ ràng (Binary hoặc Graded 0/1/2)**:
   - `1` (Relevant): Ảnh thể hiện trực tiếp đúng đối tượng và thuộc tính cốt lõi của truy vấn.
   - `0` (Irrelevant): Ảnh sai lớp hoặc thiếu thuộc tính quan trọng nhất.
   - Ghi lại quy ước thành văn bản trước khi gắn nhãn để giữ nhất quán giữa các câu truy vấn.
3. **Pooling ứng viên để tránh thiếu nhãn (Candidate Pooling)**:
   - Không chỉ chấm mỗi Top-5 của một mô hình duy nhất! Gộp Top-10 từ ít nhất 2 phương pháp (ví dụ: ghép thẻ metadata/BM25 + Exact CLIP) rồi xáo trộn thứ tự khi tự chấm để không thiên vị mô hình đang thử.
4. **Cấm rò rỉ tập đánh giá (Zero Eval Leakage)**:
   - Tuyệt đối không dùng các cặp truy vấn–ảnh thuộc tập `test` này để fine-tune projection hay chọn tham số `nprobe`/`efSearch` (việc chọn `nprobe`/`efSearch` phải làm trên tập `val` tách riêng).
