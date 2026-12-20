# Image Classifier Portfolio Project (PyTorch + RTX 4060 8GB)

> **Lưu ý trung thực (Honesty Note)**: Mọi số liệu hiệu năng và tài nguyên trong README này chỉ được điền sau khi tự chạy thực tế trên tập dữ liệu cụ thể và phần cứng ghi rõ bên dưới. Không sao chép số liệu chưa đo.

## 1. Bài toán & Dữ liệu
- **Tên bài toán**: Phân loại ảnh đa lớp có kiểm soát chống rò rỉ dữ liệu.
- **Nguồn dữ liệu & Giấy phép**: `<Điền tên bộ dữ liệu, URL chính thức và giấy phép (ví dụ CIFAR-10 / Food-101 / Oxford-IIIT Pet)>`
- **Phương pháp chia tập (`train/val/test`)**: Chia phân tầng theo `group_id` để ngăn ảnh cùng nhóm rơi vào cả `train` và `test`.

## 2. Kiến trúc & Lựa chọn kỹ thuật
- **Baseline tự viết**: `ScratchSmallCNN` (3 block tích chập + Global Average Pooling).
- **Transfer Learning**: `ResNet-18` / `MobileNetV3-Small` với lớp đầu ra thay bằng `Linear(in_features, num_classes)`.
- **Tối ưu 8GB VRAM (Windows 11 RTX 4060)**:
  - Dùng `torch.amp.autocast('cuda')` (`fp16`) và `GradScaler`.
  - Dùng `DataLoader(num_workers=0..2)` phù hợp Windows 11 `spawn` và giới hạn 16GB RAM.
  - Có phương án dự phòng `--device cpu` và Google Colab T4 miễn phí nếu chạy mô hình lớn hơn.

## 3. Tự giải thích Vòng lặp Huấn luyện (Bắt buộc)
1. **Vì sao phải gọi `optimizer.zero_grad(set_to_none=True)` ở đầu mỗi bước?**
   `<Giải thích bằng lời của bạn>`
2. **Vì sao `scaler.unscale_(optimizer)` phải đứng trước `clip_grad_norm_` khi bật AMP?**
   `<Giải thích bằng lời của bạn>`
3. **Vì sao phải bật `model.eval()` và `with torch.no_grad():` khi đánh giá `val`/`test`?**
   `<Giải thích bằng lời của bạn>`
4. **Vì sao tính `mean`/`std` chuẩn hóa kênh và Data Augmentation chỉ được phép dựa trên tập `train`?**
   `<Giải thích bằng lời của bạn>`

## 4. Kết quả Thực đo (Điền từ `benchmark_template.json`)
| Mô hình | Device / Precision | Val Accuracy | Val Macro-F1 | Test Macro-F1 | ECE | Latency (ms/img) | Peak VRAM (MB) |
|---|---|---|---|---|---|---|---|
| `ScratchSmallCNN` | `<chưa đo>` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` |
| `ResNet-18` | `<chưa đo>` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` |

## 5. Phân tích 10 Ca Lỗi Điển hình (Error Analysis)
- Ghi rõ các cặp lớp hay nhầm từ Confusion Matrix và giả thuyết nguyên nhân (ánh sáng, cắt góc, nhiễu nền).

## 6. Cách tái lập trên Windows 11 PowerShell
```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
node scripts/resolve-python.mjs -- -m unittest discover -s tests -v
```
