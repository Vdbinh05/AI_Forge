# Mini-Project 4: Thực nghiệm Phân loại Không Rò rỉ Dữ liệu (`mini-p04-sklearn-exp`)

- **Phase**: Phase 4 — Học máy cổ điển (`phase-04`)
- **Thời lượng ước tính**: `75 phút`
- **Môi trường thực thi**: `LOCAL_PYTHON_CPU` (chạy hoàn chỉnh với `numpy` + thư viện chuẩn, kèm adapter `scikit-learn Pipeline` chuẩn khi cài `scikit-learn`)
- **Kỹ năng rèn luyện**: `skill-ml-classical`, `skill-ml-eval-leakage`

---

## 1. Mục tiêu bài toán (Problem Statement)

Trong Học máy cổ điển, lỗi nghiêm trọng nhất không phải chọn nhầm thuật toán mà là **Data Leakage** (rò rỉ dữ liệu): tính trung bình/độ lệch chuẩn (`StandardScaler`) trên toàn bộ dữ liệu trước khi chia `train/val/test`, hoặc dùng tập `test` để chỉnh siêu tham số!

Trong mini-project này bạn sẽ xây dựng một thí nghiệm phân loại nhị phân có kiểm soát (**Controlled Experiment**):
1. **`splits_and_metrics.py`** (Python thuần — chạy cả trong `.venv` tối giản):
   - Chia phân tầng (`stratified_split_indices`) đảm bảo không trùng lặp `sample_id` giữa `train/val/test`.
   - Kiểm chứng bất biến chống rò rỉ (`assert_disjoint_splits`).
   - Tính Accuracy, Precision, Recall, F1, Confusion Matrix và **Slice Error Analysis** (phân tích lỗi theo từng phân nhóm, ví dụ `day` vs `night`).
2. **`ml_pipeline.py`** (NumPy thuần + adapter `scikit-learn`):
   - `LeakFreeStandardScaler`: chỉ `.fit()` trên `X_train`, cấm gọi `.fit()` trên `val`/`test` và kiểm soát chia cho 0 (`std == 0`).
   - `LogisticRegressionL2`: mô hình hồi quy logistic chuẩn hóa L2 tự cài bằng NumPy.
   - `run_leakfree_kfold_cv`: chạy K-Fold CV **fit scaler bên trong từng fold** (kèm phép kiểm tra so sánh chứng minh fit ngoài fold gây sai lệch thống kê).
   - `build_sklearn_pipeline`: hàm mẫu đóng gói `sklearn.pipeline.Pipeline` + `StratifiedKFold` khi `scikit-learn` đã được cài đặt.

---

## 2. Cấu trúc thư mục

```text
mini-04-sklearn-exp/
├── README.md
├── requirements.txt
├── starter/
│   ├── __init__.py
│   ├── splits_and_metrics.py
│   └── ml_pipeline.py
├── reference/
│   ├── __init__.py
│   ├── splits_and_metrics.py
│   └── ml_pipeline.py
└── tests/
    └── test_project.py
```

---

## 3. Hướng dẫn chạy trên Windows 11 PowerShell

```powershell
# Chạy starter/ với Python hệ thống (có NumPy): FAIL tại các hàm khung chưa cài đặt
node scripts/resolve-python.mjs -- -m unittest projects/mini-04-sklearn-exp/tests/test_project.py -v

# Chạy reference/ với Python hệ thống (chạy toàn bộ phần pure Python + NumPy ML; nhánh sklearn tự bỏ qua an toàn nếu chưa cài scikit-learn)
$env:AIFORGE_TARGET="reference"; node scripts/resolve-python.mjs -- -m unittest projects/mini-04-sklearn-exp/tests/test_project.py -v; Remove-Item Env:\AIFORGE_TARGET

# Nếu đã cài scikit-learn trong .venv riêng:
# .\.venv\Scripts\pip install numpy scikit-learn
```
