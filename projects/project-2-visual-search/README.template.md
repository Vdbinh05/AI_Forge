# Visual Search Engine (CLIP + FAISS / Exact kNN + FastAPI)

> **Lưu ý trung thực**: Các ô số liệu dưới đây chỉ điền sau khi tự chạy thực đo trên tập dữ liệu ảnh và phần cứng thực tế.

## 1. Kiến trúc hệ thống
1. **Feature Extraction**: Chuẩn hóa ảnh/text thành vector $d$ chiều (`OpenCLIP` ViT-B/32 hoặc Tiny projection) -> **L2 Normalize**.
2. **Vector Indexing**:
   - Exact Baseline: `ExactNumpyIndex` (dot product trên vector đơn vị).
   - ANN Engine (Windows 11): `faiss-cpu` (`IndexFlatIP`, `IndexIVFFlat`, `IndexHNSWFlat`).
   - Vector DB Extension: Milvus Lite / Milvus Standalone (WSL2 + Docker).
3. **API Service**: `FastAPI` `/search/text` & `/search/image` có kiểm tra ràng buộc `top_k` và đo latency.

## 2. Kết quả Benchmark (Điền từ `benchmark_template.json`)
| Index / Tham số | Recall@1 | Recall@5 | mAP@10 | Latency p50 (ms) | Latency p95 (ms) | Index RAM (MB) |
|---|---|---|---|---|---|---|
| Exact NumPy | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` |
| FAISS `IVF-Flat (nprobe=4)` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` |
| FAISS `HNSW (efSearch=32)` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` |

## 3. Quy trình Gắn nhãn Liên quan (Relevance Labeling)
Xem chi tiết tại `RELEVANCE_LABELING_GUIDE.md` để biết cách gán nhãn cho 50–100 truy vấn mẫu mà không gây thiên lệch đánh giá.

## 4. Phương án CPU / Notebook
- Có thể xuất embedding trước thành `.npy` trên Google Colab T4 rồi tải về laptop Windows 11 (16GB RAM) để thử nghiệm FAISS `faiss-cpu` và FastAPI cục bộ.
