# Mini-Project 5: Vòng lặp Huấn luyện PyTorch Tái lập & Checkpoint (`mini-p05-pytorch-loop`)

- **Phase**: Phase 5 — Học sâu với PyTorch (`phase-05`)
- **Thời lượng ước tính**: `85 phút`
- **Môi trường thực thi**: `LOCAL_RTX4060_GPU` (chạy CPU fallback mượt mà để smoke test và tự bật CUDA AMP `fp16` trên RTX 4060 8GB VRAM)
- **Kỹ năng rèn luyện**: `skill-dl-pytorch`

---

## 1. Mục tiêu bài toán (Problem Statement)

Rất nhiều lỗi học sâu xảy ra do quên `optimizer.zero_grad(set_to_none=True)`, quên chuyển `model.eval()` + `torch.no_grad()` khi chấm điểm validation, cắt gradient sai thứ tự trước `scaler.unscale_()`, hoặc không kiểm tra khả năng học thuộc 1 batch nhỏ (**Overfit 1 Batch Sanity Check**).

Bạn sẽ xây dựng bộ khung huấn luyện PyTorch tái lập hoàn chỉnh:
1. **`config_and_stopping.py`** (Python thuần):
   - `TrainConfig`: kiểm tra `lr > 0`, `batch_size >= 1`, `num_workers` hợp lệ cho Windows (`0..2`), chọn chế độ `use_amp` trung thực (tự tắt AMP khi chạy trên CPU).
   - `EarlyStoppingTracker`: theo dõi `val_loss` tốt nhất, qua `step(val_loss)` trả `(improved_and_save, should_stop)` sau `patience` epoch không cải thiện.
2. **`training_loop.py`** (PyTorch CPU / RTX 4060 CUDA):
   - `seed_everything(seed)`: cố định nguồn ngẫu nhiên Python, NumPy, PyTorch.
   - `TabularMLP`: mạng MLP 2 tầng ẩn với `ReLU` + `Dropout`.
   - `train_one_epoch`: thực hiện `zero_grad(set_to_none=True)`, `autocast` (khi CUDA AMP bật), `backward()`, `scaler.unscale_` + `clip_grad_norm_(max_norm=1.0)`, `step()`.
   - `evaluate_epoch`: bắt buộc bật `model.eval()` và `with torch.no_grad():`.
   - `sanity_overfit_one_batch`: kiểm tra nhanh 1 batch cố định phải giảm loss mạnh.
   - `save_checkpoint` & `load_checkpoint_for_inference`: lưu `model_state_dict`, `epoch`, `val_loss`, `seed` và nạp lại cho ra kết quả khớp từng chữ số thập phân.

---

## 2. Cấu trúc thư mục

```text
mini-05-pytorch-loop/
├── README.md
├── requirements.txt
├── starter/
│   ├── __init__.py
│   ├── config_and_stopping.py
│   └── training_loop.py
├── reference/
│   ├── __init__.py
│   ├── config_and_stopping.py
│   └── training_loop.py
└── tests/
    └── test_project.py
```

---

## 3. Hướng dẫn chạy trên Windows 11 PowerShell

```powershell
# Chạy starter/ bằng Python hệ thống (có torch CPU): FAIL tại các hàm khung chưa cài đặt
node scripts/resolve-python.mjs -- -m unittest projects/mini-05-pytorch-loop/tests/test_project.py -v

# Đối chiếu reference/ bằng Python hệ thống (PyTorch CPU smoke tests PASS)
$env:AIFORGE_TARGET="reference"; node scripts/resolve-python.mjs -- -m unittest projects/mini-05-pytorch-loop/tests/test_project.py -v; Remove-Item Env:\AIFORGE_TARGET
```
