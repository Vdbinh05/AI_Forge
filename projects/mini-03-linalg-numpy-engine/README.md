# Mini-Project 3: Thư viện Đại số & Gradient Descent thuần NumPy (`mini-p03-linalg-numpy-engine`)

- **Phase**: Phase 3 — Toán học cho AI (`phase-03`)
- **Thời lượng ước tính**: `75 phút`
- **Môi trường thực thi**: `PYODIDE_BROWSER` / `.venv` có `numpy`
- **Kỹ năng rèn luyện**: `skill-math-linalg`, `skill-math-calculus-opt`

---

## 1. Mục tiêu bài toán (Problem Statement)

Mọi mô hình học máy từ **Hồi quy Ridge** đến **CLIP / Attention** đều dựa trên các phép toán đại số tuyến tính và tối ưu bằng **Gradient Descent** (hạ gradient). Trong dự án này, bạn sẽ tự tay cài đặt hai tầng song song để thấy rõ cầu nối từ vòng lặp C++/Python sang vector hóa NumPy:
1. **`pure_engine.py`**: các phép toán nền bằng Python thuần (`dot_py`, `l2_norm_py`, `cosine_similarity_py`, `stable_softmax_py`, `ridge_gd_1d_py`) — chạy không cần thư viện ngoài.
2. **`numpy_engine.py`**: bộ máy vector hóa bằng NumPy (`l2_normalize_rows`, `cosine_similarity_matrix`, `orthogonal_projection`, `stable_softmax_batch`, `cross_entropy_from_logits`, `ridge_loss_and_grad`, `fit_ridge_gd`, `finite_difference_grad`).

Đặc biệt, bài test kiểm chứng:
- **Numerical Stability (Ổn định số học)**: Softmax với `logits = [1000.0, 1001.0, 999.0]` tuyệt đối không được sinh `NaN` hay `inf`.
- **Gradient Verification**: Đạo hàm giải tích (**Analytical Gradient**) phải khớp đạo hàm sai phân trung tâm (**Central Finite Difference**) sai số `< 1e-5`.

---

## 2. Cấu trúc thư mục

```text
mini-03-linalg-numpy-engine/
├── README.md
├── requirements.txt
├── starter/
│   ├── __init__.py
│   ├── pure_engine.py
│   └── numpy_engine.py
├── reference/
│   ├── __init__.py
│   ├── pure_engine.py
│   └── numpy_engine.py
└── tests/
    └── test_project.py
```

---

## 3. Hướng dẫn chạy kiểm thử trên Windows 11 PowerShell

```powershell
# Chạy với Python hệ thống (có NumPy) trên starter/ (FAIL tại các hàm khung chưa cài đặt)
node scripts/resolve-python.mjs -- -m unittest projects/mini-03-linalg-numpy-engine/tests/test_project.py -v

# Đối chiếu lời giải reference/ (tất cả bài test Pure Python + NumPy đều PASS)
$env:AIFORGE_TARGET="reference"; node scripts/resolve-python.mjs -- -m unittest projects/mini-03-linalg-numpy-engine/tests/test_project.py -v; Remove-Item Env:\AIFORGE_TARGET

# Chạy trên .venv tối giản không có numpy (chỉ chạy nhánh pure_engine, bỏ qua nhánh numpy rõ ràng)
$env:AIFORGE_TARGET="reference"; node scripts/resolve-python.mjs -- -m unittest projects/mini-03-linalg-numpy-engine/tests/test_project.py -v; Remove-Item Env:\AIFORGE_TARGET
```
