# Portfolio Project 2: Hệ thống Tìm kiếm Hình ảnh — Visual Search Engine (`proj-2-visual-search`)

- **Phase**: Phase 7 — Embeddings & Truy xuất hình ảnh (`phase-07`)
- **Thời lượng ước tính**: `300 phút` (5 giờ — chia 2 phiên 150m + 150m trong Tuần 14–15)
- **Môi trường thực thi**: `LOCAL_RTX4060_GPU` (xuất embedding CLIP/OpenCLIP bằng RTX 4060 8GB hoặc CPU fallback; dùng **`faiss-cpu`** trên Windows 11 vì `faiss-gpu` không có wheel chính thức cho Windows pip)
- **Kỹ năng rèn luyện**: `skill-cv-retrieval-faiss`, `skill-cv-clip-milvus`

---

## 1. Mục tiêu & Kiến trúc hệ thống

Xây dựng pipeline tìm kiếm đa phương thức (**Text-to-Image** và **Image-to-Image**) chuẩn kỹ thuật công nghiệp (hướng FPT AI / Smart Cloud):

1. **Bộ mã hóa Đặc trưng & Chuẩn hóa L2 (`encoders.py`)**:
   - Tách rõ **`DeterministicDualEncoder`** (baseline nhẹ chạy offline hoàn toàn trong CI/smoke test không cần tải weight 350MB+) và **`OpenCLIPEncoder`** (tùy chọn tải `open-clip-torch` ViT-B-32 khi chạy với ảnh thật trên RTX 4060 / CPU).
   - Chuẩn hóa vector đơn vị L2 an toàn (`eps=1e-12`).
2. **Tương đương Toán học Cosine vs L2 & Exact kNN (`indexing.py`)**:
   - Kiểm chứng đẳng thức $\|\hat{\mathbf{u}} - \hat{\mathbf{v}}\|_2^2 = 2 - 2\langle \hat{\mathbf{u}}, \hat{\mathbf{v}}\rangle$: thứ hạng Top-K theo Cosine Similarity **trùng khớp tuyệt đối** với thứ hạng tăng dần theo Euclidean L2 khi và chỉ khi vector đã chuẩn hóa L2.
   - Cài đặt `ExactNumpyIndex` làm chuẩn vàng (**Ground-Truth Exact Baseline**) để đo Recall của các thuật toán xấp xỉ ANN.
3. **FAISS (`faiss-cpu` trên Windows) & Lộ trình Milvus (`indexing.py`, `MILVUS_EXTENSION_GUIDE.md`)**:
   - `FaissIndexAdapter`: ép kiểu `np.float32` + `np.ascontiguousarray` (bắt buộc với FAISS C++ bindings), hỗ trợ `IndexFlatIP`, `IndexIVFFlat`, `IndexHNSWFlat`.
   - `MILVUS_EXTENSION_GUIDE.md`: hướng dẫn nâng cấp từng bước sang **Milvus Lite** (prototyping local) và **Milvus Standalone** (Docker Desktop / WSL2).
4. **Đánh giá Truy xuất & Dịch vụ FastAPI (`eval.py`, `api.py`)**:
   - Tính **Recall@K**, **mAP (Mean Average Precision)**, **Query Latency (p50/p95 ms)**, **Index RAM (MB)**.
   - Tách tầng nghiệp vụ `VisualSearchService` (kiểm tra ranh giới payload HTTP 422/400) khỏi framework `FastAPI` (`create_fastapi_app`) để test độc lập 100%.

---

## 2. Cấu trúc thư mục

```text
project-2-visual-search/
├── README.md
├── README.template.md
├── RELEVANCE_LABELING_GUIDE.md   # Hướng dẫn tự gắn nhãn đánh giá Recall@K / mAP sạch
├── MILVUS_EXTENSION_GUIDE.md     # Lộ trình mở rộng sang Milvus Lite / WSL2 Docker
├── benchmark_template.json       # Bản mẫu null — không bịa số liệu
├── hardware_profile.json         # Ước tính RTX 4060 8GB / 16GB RAM / CPU / Colab
├── requirements.txt
├── starter/
│   ├── src/
│   │   ├── encoders.py
│   │   ├── indexing.py
│   │   ├── eval.py
│   │   └── api.py
│   └── tests/
│       ├── test_retrieval.py
│       └── test_service_and_eval.py
└── reference/
    ├── src/
    │   ├── encoders.py
    │   ├── indexing.py
    │   ├── eval.py
    │   └── api.py
    └── tests/
        ├── test_retrieval.py
        └── test_service_and_eval.py
```

---

## 3. Lệnh chạy kiểm thử trên Windows 11 PowerShell

```powershell
# 1. Chạy trên starter/ (FAIL tại các TODO)
node scripts/resolve-python.mjs -- -m unittest discover -s projects/project-2-visual-search/starter/tests -t projects/project-2-visual-search/starter -v

# 2. Chạy trên reference/ bằng Python hệ thống (Pure Python + NumPy + PyTorch CPU)
node scripts/resolve-python.mjs -- -m unittest discover -s projects/project-2-visual-search/reference/tests -t projects/project-2-visual-search/reference -v
```
