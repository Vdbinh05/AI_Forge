# Portfolio Project 1: Bộ phân loại ảnh PyTorch & Transfer Learning (`proj-1-image-classifier`)

- **Phase**: Phase 6 — Thị giác máy tính cốt lõi (`phase-06`)
- **Thời lượng ước tính**: `280 phút` (180 phút ở tuần 12 và 100 phút ở tuần 13)
- **Môi trường thực thi**: `LOCAL_RTX4060_GPU` (hỗ trợ chạy smoke test trên CPU offline, tự bật AMP `fp16` trên RTX 4060 8GB VRAM, có hướng dẫn Google Colab dự phòng)
- **Kỹ năng rèn luyện**: `skill-cv-cnn-transfer`, `skill-dl-pytorch`

---

## 1. Mục tiêu & Tính kỷ luật kỹ thuật

Dự án này là sản phẩm Portfolio đầu tiên cho CV thực tập kỹ sư Thị giác máy tính (FPT AI, NVIDIA). Điểm khác biệt so với các notebook "chạy theo mẫu" là bạn phải tự cài đặt và chứng minh được **4 trụ cột**:

1. **Chống rò rỉ dữ liệu tuyệt đối (Zero Data Leakage)**:
   - Chia `train/val/test` theo **`group_id`** (ví dụ cùng vật thể/chụp liên tiếp phải nằm chung 1 tập), không chia ngẫu nhiên thô dễ làm ảnh gần giống nhau rơi sang cả `train` và `test`.
   - Tính `mean`/`std` chuẩn hóa kênh RGB **chỉ trên tập `train`**.
   - **Data Augmentation** (lật ngang, biến đổi nhẹ) **chỉ áp dụng cho `train`**, tuyệt đối tắt trên `val`/`test`.
2. **So sánh kiến trúc có kiểm soát (Scratch CNN vs Transfer Learning)**:
   - `ScratchSmallCNN`: mạng CNN nhỏ tự thiết kế (`Conv -> BatchNorm -> ReLU -> MaxPool -> AdaptiveAvgPool2d -> Linear`).
   - `TransferClassifier`: dùng backbone `ResNet-18` hoặc `MobileNetV3-Small` (hỗ trợ `--pretrained` khi fine-tune thực tế và mặc định `pretrained=False` để chạy smoke test `[SYNTHETIC_SANITY_BASELINE]` offline không tải mạng; đồng thời hỗ trợ `--data-dir <path>` đọc thư mục ảnh phân lớp cục bộ `.ppm/.png/.jpg`).
   - **Data Augmentation**: hỗ trợ đầy đủ cả lật ngang lẫn `color_jitter` (`apply_deterministic_color_jitter`) chỉ bật trên tập `train`, tắt hoàn toàn trên `val`/`test`.
3. **Đánh giá toàn diện (Comprehensive Evaluation)**:
   - Không chỉ báo cáo `Accuracy`; tính đầy đủ **Macro Precision, Macro Recall, Macro F1**, **Confusion Matrix** (`rows=true, cols=pred`), **ECE (Expected Calibration Error)**, và **Inference Latency (ms/ảnh)**.
4. **Tự giải thích vòng lặp huấn luyện (Anti-AI-Dependency Defense)**:
   - Chạy `train.py --explanation-out training_explanation.json` và tự hoàn thiện 4 bất biến cốt lõi trong `training_explanation.json` / `README.template.md` trước khi coi dự án là hoàn thành.

---

## 2. Cấu trúc thư mục

```text
project-1-image-classifier/
├── README.md
├── README.template.md        # Mẫu README cho GitHub Portfolio của bạn
├── benchmark_template.json   # Mẫu ghi kết quả thực đo (giá trị null — không tự bịa số!)
├── hardware_profile.json     # Ước tính tham khảo cho RTX 4060 8GB / 16GB RAM / CPU / Colab
├── requirements.txt
├── starter/                  # Bộ khung TODO + tests (chạy test sẽ FAIL ban đầu)
│   ├── src/
│   │   ├── dataset.py
│   │   ├── model.py
│   │   ├── metrics.py
│   │   └── train.py
│   └── tests/
│       ├── test_splits.py
│       └── test_pipeline.py
└── reference/                # Bản cài đặt tham chiếu hoàn chỉnh (chỉ xem sau khi tự làm)
    ├── src/
    │   ├── dataset.py
    │   ├── model.py
    │   ├── metrics.py
    │   └── train.py
    └── tests/
        ├── test_splits.py
        └── test_pipeline.py
```

---

## 3. Lệnh chạy kiểm thử trên Windows 11 PowerShell

```powershell
# 1. Chạy toàn bộ test trên starter/ (bắt buộc FAIL tại các TODO chưa làm)
node scripts/resolve-python.mjs -- -m unittest discover -s projects/project-1-image-classifier/starter/tests -t projects/project-1-image-classifier/starter -v

# 2. Kiểm tra lời giải tham chiếu reference/ (PyTorch CPU smoke test offline)
node scripts/resolve-python.mjs -- -m unittest discover -s projects/project-1-image-classifier/reference/tests -t projects/project-1-image-classifier/reference -v

# 3. Chạy smoke test huấn luyện trên RTX 4060 (hoặc fallback CPU)
$env:PYTHONPATH="projects/project-1-image-classifier/reference"
python -m src.train --device auto --backbone scratch_cnn --epochs 3 --batch-size 8 --num-workers 0
Remove-Item Env:\PYTHONPATH
```
