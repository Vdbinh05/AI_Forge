# Hướng dẫn Tối ưu PyTorch trên RTX 4060 8GB VRAM

Laptop dùng RTX 4060 Laptop GPU có dung lượng bộ nhớ 8GB VRAM và 16GB RAM hệ thống trên Windows 11.
Để tránh lỗi Out-of-Memory (OOM), hãy dùng `torch.amp.autocast('cuda')` với độ chính xác `fp16` kết hợp `GradScaler`.
Khi cấu hình DataLoader trên Windows 11, chỉ nên đặt `num_workers` từ `0` đến `2` để tránh tiến trình con `spawn` ngốn hết 16GB RAM.
Trước khi huấn luyện dài, luôn chạy kiểm tra Overfit 1 Batch nhỏ để xác minh hàm loss giảm về gần 0.
