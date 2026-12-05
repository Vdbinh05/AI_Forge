# Báo cáo Kiểm toán Học thuật Chuyên sâu — Batches 06–09 (Phases 5–8)

- **Người kiểm toán**: `prof-dl-cv-ir` (trực thuộc `AGENT 5 — INDEPENDENT PROFESSOR (@professor)`)
- **Pha thực hiện**: `V3-P2-FULL-AUDIT` (Chế độ **CHỈ ĐỌC 100%** trên toàn bộ mã nguồn và dữ liệu chương trình học)
- **Thời điểm hoàn thành**: `2026-12-05T21:05:00+07:00`
- **Phạm vi kiểm toán toàn diện (Không lấy mẫu — 100% đọc từng dòng & kiểm chứng thực thi)**:
  - **36/36 bài học cốt lõi** (`orderIndex` `48`–`83`):
    - [`batch-06.json`](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-06.json): `lesson-p05-01`..`lesson-p05-10` — *PyTorch & Deep Learning Cốt lõi* (10 bài)
    - [`batch-07.json`](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-07.json): `lesson-p06-01`..`lesson-p06-10` — *Thị giác Máy tính (Computer Vision)* (10 bài)
    - [`batch-08.json`](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-08.json): `lesson-p07-01`..`lesson-p07-08` — *Embeddings, FAISS, Milvus, CLIP & Đánh giá Truy xuất* (8 bài)
    - [`batch-09.json`](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-09.json): `lesson-p08-01`..`lesson-p08-08` — *Hệ thống RAG, FastAPI, Docker & Bảo mật AI* (8 bài)
  - **36/36 câu hỏi trắc nghiệm nội tuyến** (`quizChecks`), **72/72 bài tập thực hành liên kết** trong [`phase-03-06.json`](file:///d:/Code%20Web/StudyAI/content/exercises/phase-03-06.json) và [`phase-07-11-tracks.json`](file:///d:/Code%20Web/StudyAI/content/exercises/phase-07-11-tracks.json), **4/4 bài thi Cổng Mastery** (`assess-p05-mastery`..`assess-p08-mastery`, tổng 24 câu hỏi), cùng đồ thị tiên quyết [`CURRICULUM_GRAPH.json`](file:///d:/Code%20Web/StudyAI/content/curriculum/CURRICULUM_GRAPH.json) và kế hoạch tuần [`WEEKLY_PLAN.json`](file:///d:/Code%20Web/StudyAI/content/curriculum/WEEKLY_PLAN.json).
  - **Kiểm chứng thực nghiệm**: Toàn bộ 36 đoạn mã `runnableCodeExample`, toàn bộ `referenceSolution`, `testCases` và `negativeMutants` của các bài tập lập trình đã được chạy kiểm chứng trực tiếp trên Python `3.13.2` (`numpy 2.5.0`, `torch 2.14.0+cpu`, `torchvision`, `faiss-cpu 1.16.0`, `fastapi 0.165.0`, `pydantic 2.13.5`) trong môi trường cục bộ `.venv\stabilization-projects`. Toàn bộ 36/36 `runnableCodeExample` khớp chính xác `expectedOutput`, không phát hiện từ vựng mồ côi (`missVocab = []`). Tuy nhiên, kiểm toán học thuật từng dòng đã phát hiện nhiều lỗi khoa học/kỹ thuật tinh vi, hiện tượng nén văn bản quá mức ở Phase 5–6, đảo ngược tiên quyết, nút cụt DAG và lỗi hỏng cú pháp hàng loạt trong gợi ý L5.

---

## 1. Tổng hợp Phán quyết Kiểm toán (Verdict Summary)

| Batch | Phase | Số bài | `APPROVED` | `APPROVED_WITH_MINOR_FIXES` | `MAJOR_REVISION_REQUIRED` | `REJECTED` | `UNREVIEWED` |
|---|---|---:|---:|---:|---:|---:|---:|
| **Batch 06** | Phase 5 — PyTorch & Deep Learning | 10 | 0 | 1 (`p05-02`) | 9 | 0 | 0 |
| **Batch 07** | Phase 6 — Computer Vision | 10 | 0 | 0 | 10 | 0 | 0 |
| **Batch 08** | Phase 7 — Embeddings & Visual Retrieval | 8 | 0 | 2 (`p07-01`, `p07-03`) | 6 | 0 | 0 |
| **Batch 09** | Phase 8 — RAG, FastAPI, Docker & Security | 8 | 0 | 1 (`p08-04`) | 7 | 0 | 0 |
| **Tổng cộng** | **Phases 5–8 (`orderIndex` 48–83)** | **36** | **0** | **4 (11.1%)** | **32 (88.9%)** | **0** | **0** |

### Bảng tra cứu chi tiết 36 bài học

| `#` | Mã bài | Runtime | Nhãn -> Thực tế (phút) | Mức độ | Phán quyết | Vấn đề cốt lõi cần sửa ở Phase 3 |
|---:|---|---|---|---|---|---|
| 48 | `lesson-p05-01` | `LOCAL_RTX4060_GPU` | 45 -> 60 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Giải thích nén (118 từ); `qc-p05-01-1` hỏi `optimizer.zero_grad()` trước `p05-05`; bài tập test `with torch.no_grad(): w -= lr*w.grad` chưa dạy, thiếu `L5 COLD_START`, L5 hint lỗi `w - = ___`. |
| 49 | `lesson-p05-02` | `PYODIDE_BROWSER` | 40 -> 45 | `MEDIUM` | `APPROVED_WITH_MINOR_FIXES` | Nén giải thích (91 từ), thiếu cầu nối mảng phẳng + stride C++ và cảnh báo shared memory NumPy <-> Tensor. |
| 50 | `lesson-p05-03` | `LOCAL_RTX4060_GPU` | 40 -> 45 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Nén giải thích (98 từ); thiếu cơ chế đăng ký tham số `super().__init__()` / cạm bẫy Python `list` vs `nn.ModuleList`; L5 hint dính `# ... ___`. |
| 51 | `lesson-p05-04` | `PYODIDE_BROWSER` | 50 -> 60 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Ví dụ kiểm tra đạo hàm ReLU có $Z = [[3.5], [0.5]] > 0$ nên bỏ mask `(Z > 0)` vẫn đúng; `qc-p05-04-1` lộ giải thích lỗi ngay trong phương án nhiễu; nén 127 từ. |
| 52 | `lesson-p05-05` | `LOCAL_RTX4060_GPU` | 40 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Nén 115 từ; thiếu công thức cập nhật decoupled weight decay của AdamW (Loshchilov & Hutter 2019); thiếu `L5 COLD_START`; L5 hint lỗi ngoặc `opt.zero_grad(set_to_none = ___`. |
| 53 | `lesson-p05-06` | `LOCAL_RTX4060_GPU` | 40 -> 45 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Nén 95 từ; không minh họa `DataLoader`, `pin_memory`, `num_workers` Windows `spawn`; L5 hint lỗi `# ... ___`. |
| 54 | `lesson-p05-07` | `LOCAL_RTX4060_GPU` | 45 -> 60 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Đảo ngược tiên quyết**: dùng dày đặc `Dropout`/`BatchNorm2d` trước `p05-09`; **0 bài code kiểm tra Training Loop hay AMP**; thiếu `L5 COLD_START`; L5 hint dính `# ... ___`. |
| 55 | `lesson-p05-08` | `LOCAL_RTX4060_GPU` | 45 -> 55 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Nén 98 từ; chưa giải thích bộ nhớ `AdamW` ($16\text{ bytes}/\theta$) + activation trên 8GB VRAM và `weights_only=True`; L5 hint dính `# ... ___`. |
| 56 | `lesson-p05-09` | `LOCAL_RTX4060_GPU` | 40 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Lỗi khoa học PyTorch**: `qc-p05-09-1` và định nghĩa nói sai `BatchNorm2d` ném `ValueError` khi `batch_size=1` (chỉ đúng với `BatchNorm1d` `(1, C)` hoặc `H=W=1`); thiếu công thức Kaiming/Xavier; hint dính boilerplate C++. |
| 57 | `lesson-p05-10` | `LOCAL_RTX4060_GPU` | 40 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Nén 86 từ; thiếu kỹ thuật thực tế log-curve / tìm LR; thiếu `L5 COLD_START`; L5 hint lỗi ngoặc `torch.tensor(..., dtype = ___`. |
| 58 | `lesson-p06-01` | `PYODIDE_BROWSER` | 35 -> 45 | `HIGH` | `MAJOR_REVISION_REQUIRED` | `qc-p06-01-1` lộ chú thích lỗi trong phương án nhiễu; nén 89 từ (thiếu broadcasting `(3,1,1)` và bẫy negative stride `[:, :, ::-1]`); lệch tên hàm ở `masteryGateRuleVi`. |
| 59 | `lesson-p06-02` | `LOCAL_RTX4060_GPU` | 40 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Nén 88 từ; thiếu quy tắc hình học `RandomResizedCrop` vs `Resize + CenterCrop`; L5 hint lỗi ngoặc `antialias = ___` và `# ... ___`. |
| 60 | `lesson-p06-03` | `PYODIDE_BROWSER` | 45 -> 55 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Nén 111 từ; công thức thiếu `dilation` $d$, chưa phân biệt Cross-Correlation vs Convolution toán học và cầu nối `im2col`; L5 hint dính `# ... ___`. |
| 61 | `lesson-p06-04` | `PYODIDE_BROWSER` | 40 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Thiếu hoàn toàn công thức truy hồi Receptive Field** $RF_l = RF_{l-1} + (K_l - 1)\prod_{i<l} S_i$ dù tiêu đề bài là Receptive Field Geometry; thiếu `L5 COLD_START`; L5 hint tệ hơn `starterCode`. |
| 62 | `lesson-p06-05` | `LOCAL_RTX4060_GPU` | 45 -> 55 | `HIGH` | `MAJOR_REVISION_REQUIRED` | `qc-p06-05-1` lộ chú thích lỗi trong phương án nhiễu; nén 91 từ; gợi ý bài L2 dán nhầm câu C++, gợi ý L5 bài xây CNN lỗi ngoặc và `# ... ___`. |
| 63 | `lesson-p06-06` | `LOCAL_RTX4060_GPU` | 45 -> 55 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Mâu thuẫn số tham số** `MobileNetV3-Small` ngay trong cùng bài (`~2.5M` 1000 lớp vs `1.52M` 5 lớp không giải thích); thiếu sơ đồ Depthwise Separable Conv & ConvNeXt; thiếu `L5 COLD_START`; L5 hint hỏng ngoặc. |
| 64 | `lesson-p06-07` | `LOCAL_RTX4060_GPU` | 45 -> 60 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Chỉ 74 từ (ngắn nhất 4 Phase!)** và **bỏ sót bẫy `BatchNorm` running stats** khi fine-tune batch nhỏ trên 8GB VRAM (`requires_grad=False` không khóa `running_mean`/`running_var`); L5 hint dính `# ... ___`. |
| 65 | `lesson-p06-08` | `PYODIDE_BROWSER` | 40 -> 55 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Sai công thức ECE**: code tính `|acc.mean() - confs.mean()|` (1 thùng duy nhất làm triệt tiêu sai số) thay vì ECE chia $M$ thùng; bỏ quên Macro-F1 đã hứa; bài tập không chấm ECE; L5 hint lỗi `cm[t, p] + = ___`. |
| 66 | `lesson-p06-09` | `LOCAL_RTX4060_GPU` | 40 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Nén 86 từ; đề cập Grad-CAM ở mục tiêu học tập nhưng không dạy công thức Grad-CAM; L5 hint lỗi cú pháp `requires_grad = ___` thiếu ngoặc đóng. |
| 67 | `lesson-p06-10` | `LOCAL_RTX4060_GPU` | 40 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Bug crash GPU thực tế**: cả `predict_single` trong bài lẫn lời giải `ex-p06-10-predict-fn` quên chuyển tensor đầu vào sang `device` của `model`; ghi sai thời lượng Project 1 (`240` thay vì `280` phút); L5 hint dính `# ... ___`. |
| 68 | `lesson-p07-01` | `PYODIDE_BROWSER` | 45 -> 45 | `MEDIUM` | `APPROVED_WITH_MINOR_FIXES` | Bài viết tốt (217 từ); sai mã lab `lab-01-vectors-cosine` -> `lab-01-vector-cosine` (`V3-ACAD-013`); đồng bộ nhẹ nhánh `norm < 1e-12` và gợi ý L5 bài điền khuyết. |
| 69 | `lesson-p07-02` | `LOCAL_RTX4060_GPU` | 45 -> 55 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Bug thiếu `x.to(device)`** trong lời giải `ex-p07-02-debug-extractor` trên runtime GPU; thiếu `L5 COLD_START`; code chưa minh họa cắt `fc` head & `autocast`; L5 hint dính `# ... ___`. |
| 70 | `lesson-p07-03` | `PYODIDE_BROWSER` | 45 -> 45 | `MEDIUM` | `APPROVED_WITH_MINOR_FIXES` | Tốt; hàm `exact_knn_cosine` trong bài thiếu guard `k <= 0`, chưa minh họa nhân lô $Q\hat{X}^T$ và cầu nối C++ `std::nth_element`. |
| 71 | `lesson-p07-04` | `LOCAL_PYTHON_CPU` | 45 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Lỗi khoa học trong bảng lý thuyết**: viết tăng `nprobe` làm *"Recall tăng tuyến tính"* (thực tế chi phí quét mới tuyến tính, còn Recall tăng lõm bão hòa); L5 hint dính `# ... ___`. |
| 72 | `lesson-p07-05` | `LOCAL_PYTHON_CPU` | 50 -> 60 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Mô phỏng thay thư viện thật (`V3-ACAD-014`)**: dạy `faiss-cpu` trên CPU cục bộ nhưng không `import faiss` (dùng `MiniFaissFlatIP` tự chế, bỏ sót `IndexIVFFlat` đã ghi trên tiêu đề); thiếu `L5 COLD_START`. |
| 73 | `lesson-p07-06` | `LOCAL_WSL2_DOCKER` | 45 -> 65 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **3 lỗi kỹ thuật + DAG dead-end**: bắt buộc sai `dim % 8 == 0` cho `FLOAT_VECTOR`; ngụ ý `milvus-lite` chạy trên Windows native (thực tế cần WSL2); gọi nhầm lọc Milvus là `post-filtering`; `out-degree = 0` (`V3-ACAD-004`); L5 hint lỗi ngoặc và `# ... ___`. |
| 74 | `lesson-p07-07` | `LOCAL_RTX4060_GPU` | 50 -> 60 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Mâu thuẫn ký hiệu toán học**: dùng chung $\tau$ cho cả log-scale $\exp(\tau)$ lẫn nhiệt độ chia $1/\tau$, và đánh đồng $\tau$ của InfoNCE với $\sqrt{d_k}$ của Attention; thiếu `L5 COLD_START`; thiếu prerequisite `p07-05`. |
| 75 | `lesson-p07-08` | `LOCAL_PYTHON_CPU` | 50 -> 55 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Tự mâu thuẫn `Recall@K` vs `HitRate@K`** ở ẩn dụ, `masteryGateRuleVi` và bài tập L5; tiêu đề hứa tính `p95 Latency` nhưng code không có; thiếu khử trùng ID dự đoán; thiếu prerequisite `p07-06`. |
| 76 | `lesson-p08-01` | `LOCAL_PYTHON_CPU` | 45 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | Bỏ sót hoàn toàn phần tính bộ nhớ CPU/GPU 8GB cam kết ở `learningObjectivesVi[2]`; thiếu bài tập `L5 COLD_START`. |
| 77 | `lesson-p08-02` | `LOCAL_PYTHON_CPU` | 45 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Lỗi cú pháp gợi ý L5** của `ex-p08-02-debug-chunk-loop` (`i + = ___`, `# ... ___`, xóa khung `starterCode`); code ví dụ chỉ `text.split()` phẳng thay vì Recursive Structure-Aware Chunking. |
| 78 | `lesson-p08-03` | `LOCAL_PYTHON_CPU` | 50 -> 55 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Thiếu hoàn toàn công thức/cơ chế Okapi BM25** dù nằm ngay trên tiêu đề bài; hàm `reciprocal_rank_fusion` trong bài quên lọc trùng `seen` (mâu thuẫn với `commonErrorsVi`); L5 hint dính `# ... ___`. |
| 79 | `lesson-p08-04` | `LOCAL_PYTHON_CPU` | 45 -> 45 | `MEDIUM` | `APPROVED_WITH_MINOR_FIXES` | Thiết kế tốt, gợi ý sạch; cần làm rõ kiểm tra trích dẫn mức câu vs toàn văn, ranh giới regex vs NLI Faithfulness, và đồng bộ khóa `'id'` -> `'chunk_id'` ở worked example. |
| 80 | `lesson-p08-05` | `LOCAL_PYTHON_CPU` | 50 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Nút cụt DAG `out-degree = 0` (`V3-ACAD-004`)** (`p08-06` bỏ qua `p08-05`); lệch hợp đồng `Refusal Accuracy` với bài L5; thiếu guard `len(recalls)==0`; L5 hint dính `# ... ___`. |
| 81 | `lesson-p08-06` | `LOCAL_PYTHON_CPU` | 50 -> 65 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Mô phỏng thay thư viện thật (`V3-ACAD-014`)**: chỉ 135 từ, không có nổi 1 dòng code `FastAPI`/`BaseModel`/`lifespan`/`TestClient` thật (dùng `@dataclass`); thiếu `L5 COLD_START`; bỏ qua `p08-05`. |
| 82 | `lesson-p08-07` | `LOCAL_WSL2_DOCKER` | 50 -> 65 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Mâu thuẫn trực tiếp**: định nghĩa quy định **Multi-stage Dockerfile** (`builder` + `runtime`) nhưng mẫu `Dockerfile` duy nhất lại là **Single-stage**; thiếu `L5 COLD_START`; gợi ý L5 của `ex-p08-07-fill-logger` hỏng nặng (5 dòng `# ... ___`). |
| 83 | `lesson-p08-08` | `LOCAL_PYTHON_CPU` | 45 -> 50 | `HIGH` | `MAJOR_REVISION_REQUIRED` | **Sai thuật toán Rate Limiter & lỗ hổng Regex**: gọi bộ đếm khóa vĩnh viễn không thời gian là **Token Bucket / 20 req/phút**; regex `sk-[A-Za-z0-9]{8,}` bỏ lọt khóa thực tế `sk-proj-...` và `sk-ant-...`. |

---

## 2. Phân tích Chuyên sâu theo 4 Miền Tiêu chuẩn Học thuật

### Miền A — Tính Chính xác Khoa học, Toán học & Hợp đồng Runtime

1. **Lỗi hành vi `nn.BatchNorm2d` với `batch_size = 1` (`lesson-p05-09`)**:
   - Tại [`lesson-p05-09.json`](file:///d:/Code%20Web/StudyAI/content/lessons/phase-05/lesson-p05-09.json#L26-L66), phần định nghĩa kỹ thuật và câu hỏi `qc-p05-09-1` khẳng định `BatchNorm2d` sẽ ném `ValueError` khi batch cuối có `batch_size = 1` vì không tính được phương sai.
   - **Đối chiếu tài liệu PyTorch & thực nghiệm trên PyTorch `2.14.0`**: `BatchNorm2d` tính trung bình và phương sai gộp trên toàn bộ $(N, H, W)$ cho mỗi kênh $C$ (tức $1 \times H \times W$ phần tử). Với ảnh đặc trưng thông thường có $H \times W > 1$ (ví dụ `(1, 16, 32, 32)` có $1{,}024$ giá trị/kênh), PyTorch chạy bình thường không hề ném lỗi (vấn đề thực sự là thống kê mẫu của 1 ảnh quá nhiễu làm hỏng chất lượng huấn luyện). Chỉ khi dùng `nn.BatchNorm1d` với đầu vào 2 chiều `(1, C)` hoặc `BatchNorm2d` đã suy biến không gian về `(1, C, 1, 1)` (chỉ còn đúng 1 phần tử/kênh) thì PyTorch mới ném `ValueError: Expected more than 1 value per channel when training`.

2. **Lỗi crash thiết bị CUDA trong code suy luận mẫu và lời giải bài tập GPU (`lesson-p06-10`, `lesson-p07-02`)**:
   - Trong [`lesson-p06-10.json`](file:///d:/Code%20Web/StudyAI/content/lessons/phase-06/lesson-p06-10.json#L35) và lời giải chuẩn của `ex-p06-10-predict-fn` ([`phase-03-06.json`](file:///d:/Code%20Web/StudyAI/content/exercises/phase-03-06.json#L5192)), hàm `predict_single` tạo `x = eval_tf(img).unsqueeze(0)` trên CPU rồi truyền thẳng vào `model(x)` mà không chuyển `x = x.to(next(model.parameters()).device)`. Lỗi y hệt lặp lại ở lời giải `ex-p07-02-debug-extractor` ([`phase-07-11-tracks.json`](file:///d:/Code%20Web/StudyAI/content/exercises/phase-07-11-tracks.json#L163-L169)). Trên máy mục tiêu RTX 4060 khi `model` đã nạp lên `cuda:0`, cả hai hàm đều sập ngay lập tức với `RuntimeError` lệch thiết bị CPU/CUDA.

3. **Bỏ sót bẫy thống kê động `BatchNorm` trong Transfer Learning trên 8GB VRAM (`lesson-p06-07`)**:
   - [`lesson-p06-07.json`](file:///d:/Code%20Web/StudyAI/content/lessons/phase-06/lesson-p06-07.json#L28) chỉ hướng dẫn đóng băng backbone bằng `for p in model.parameters(): p.requires_grad = False`. Trong PyTorch, thao tác này chỉ tắt gradient của trọng số affine $\gamma, \beta$, nhưng khi gọi `model.train()` để huấn luyện tầng `head`, các lớp `BatchNorm2d` bên trong backbone vẫn tiếp tục cập nhật `running_mean` và `running_var` bằng trung bình trượt của các batch cực nhỏ (`batch_size = 8..16` trên 8GB VRAM), làm trôi đặc trưng tiền huấn luyện ImageNet (xem tài liệu hướng dẫn Transfer Learning của Stanford CS231n & Keras/PyTorch). Khi đóng băng backbone trên tập nhỏ, cần giữ các mô-đun `BatchNorm` của phần đóng băng ở trạng thái `.eval()`.

4. **Công thức Expected Calibration Error (ECE) đơn thùng bị triệt tiêu sai số (`lesson-p06-08`)**:
   - Trong [`lesson-p06-08.json`](file:///d:/Code%20Web/StudyAI/content/lessons/phase-06/lesson-p06-08.json#L34), đoạn mã tính `ece_single_bin = abs(acc.mean() - confs.mean())`. Theo định nghĩa chuẩn của Guo et al. (*On Calibration of Modern Neural Networks*, ICML 2017), ECE phải phân hoạch đoạn $[0, 1]$ thành $M$ khoảng tin cậy rời nhau $B_1, \dots, B_M$:
     $$\text{ECE} = \sum_{m=1}^{M} \frac{|B_m|}{N} \left|\text{acc}(B_m) - \text{conf}(B_m)\right|$$
     Gộp toàn bộ mẫu vào 1 thùng duy nhất đo *độ chệch trung bình có dấu*, cho phép nhóm dự đoán tự tin thái quá ($\text{conf} > \text{acc}$) và nhóm thiếu tự tin ($\text{conf} < \text{acc}$) cộng bù trừ nhau về $0$.

5. **Các sai lệch kỹ thuật về ANN, Milvus và CLIP ở Batch 08 (`lesson-p07-04`, `p07-06`, `p07-07`, `p07-08`)**:
   - **Tính phi tuyến của Recall theo `nprobe` (`lesson-p07-04.json:29`)**: Bảng so sánh viết tăng `nprobe` làm *"Recall tăng tuyến tính"*. Thực tế số cụm quét / thời gian truy vấn tăng xấp xỉ tuyến tính, còn `Recall@K` tăng theo đường cong lõm giảm dần biên độ và bão hòa về $100\%$.
   - **Quy tắc số chiều và hệ điều hành của Milvus (`lesson-p07-06.json:27, 32, 46`)**:
     1. Hàm `MilvusCollectionSpec.validate()` áp đặt sai `self.dim % 8 != 0` cho `FLOAT_VECTOR`. Theo tài liệu Milvus Schema chính thức, chỉ `BINARY_VECTOR` mới bắt buộc số chiều chia hết cho 8 (8 bits/byte), còn `FLOAT_VECTOR` nhận mọi số nguyên dương $2 \dots 32{,}768$ (ngay dòng dưới của chính đoạn code đó lại dùng vector 2 chiều `[0.8, 0.6]`!).
     2. Bảng hướng dẫn Windows 11 ngụ ý `MilvusClient("./visual_search.db")` (`milvus-lite`) chạy trực tiếp trên Python Windows gốc; thực tế tài liệu chính thức của Milvus xác nhận `milvus-lite` **chỉ hỗ trợ Linux và macOS**, nên trên máy Windows 11 học viên vẫn bắt buộc chạy `milvus-lite` bên trong Python của WSL2 Ubuntu.
     3. Gọi cơ chế lọc HNSW của Milvus là `post-filtering starvation` chưa phản ánh đúng nhân Knowhere hiện đại (dùng bitset pre-filtering / iterative filtering trong lúc duyệt đồ thị).
   - **Mâu thuẫn ký hiệu $\tau$ trong CLIP (`lesson-p07-07.json:28-29`)**: Định nghĩa viết $s = \exp(\tau)(\mathbf{u}\cdot\mathbf{v})$ (với $\tau$ là tham số log-scale `logit_scale`), nhưng đoạn cầu nối ngay bên dưới lại viết $\langle \hat{q}, \hat{k}_j \rangle / \tau$ (với $\tau$ là nhiệt độ chia) và đánh đồng phép chia nhiệt độ $\tau$ của InfoNCE với phép chia $\sqrt{d_k}$ ổn định phương sai của Scaled Dot-Product Attention.
   - **Đánh đồng `Recall@K` với `HitRate@K` và thiếu khử trùng ID (`lesson-p07-08`)**: Phần ẩn dụ mở đầu (`dòng 26`), `masteryGateRuleVi` (`dòng 68`) và tiêu đề bài tập `ex-p07-08-coldstart-eval` đều gọi tên là `Recall@K`, trong khi công thức cài đặt chỉ trả về `hit_at_k` nhị phân. Tiêu đề code ví dụ hứa tính `p95 Latency` nhưng trong code không hề có. Ngoài ra cả hai hàm đánh giá chưa khử trùng lặp ID trong `preds[:k]`.

6. **Các sai lệch kỹ thuật về Docker, FastAPI và Bảo mật AI ở Batch 09 (`lesson-p08-06`, `p08-07`, `p08-08`)**:
   - **Multi-stage vs Single-stage Dockerfile (`lesson-p08-07.json:18, 26 vs 27`)**: Cả mục tiêu học tập lẫn định nghĩa kỹ thuật đều mô tả kiến trúc 2 giai đoạn (`builder` + `runtime`), nhưng mẫu `Dockerfile` duy nhất trong bài chỉ có đúng 1 lệnh `FROM python:3.13-slim AS runtime` cài thẳng `pip install`.
   - **Bộ đếm khóa vĩnh viễn đội lốt Token Bucket & Lỗ hổng Regex che khóa API (`lesson-p08-08.json:26, 32`)**:
     1. Định nghĩa gọi là **Token Bucket** và bài viết nêu **20 request/phút**, nhưng `SimpleRateLimiter` chỉ cộng dồn `self.counts[client_ip] = c + 1` hoàn toàn không có tham số thời gian hay nạp lại token — sau `limit` lượt gọi đầu tiên, địa chỉ IP hợp lệ bị chặn vĩnh viễn.
     2. Biểu thức `KEY_RE = re.compile(r'\bsk-[A-Za-z0-9]{8,}\b')` đã được kiểm chứng thực nghiệm trên Python `3.13`: khi truyền chuỗi `'token sk-proj-AbCdEf1234567890'`, khóa thật bị **bỏ lọt nguyên văn 100%** vì cụm `proj` chỉ dài 4 ký tự trước dấu gạch ngang `-` (cần sửa thành `r'\bsk-[A-Za-z0-9_-]{8,}\b'`).
   - **Thay thế thư viện công nghiệp bằng code giả lập đồ chơi (`V3-ACAD-014`)**: `lesson-p07-05` (`faiss-cpu`) và `lesson-p08-06` (`FastAPI` + `Pydantic v2` + `TestClient`) đặt runtime `LOCAL_PYTHON_CPU` — và thực tế các gói này đều đã cài sẵn chạy tốt trong `.venv\stabilization-projects` — nhưng bài học lại chỉ dùng class NumPy/`@dataclass` tự chế, khiến học viên bước vào Project 2 & Project 3 mà chưa từng viết một dòng `import faiss` hay `@app.post(...)` thật nào.

---

## 3. Miền B — Chất lượng Sư phạm, Đồ thị Tiên quyết (DAG) & Cầu nối C++

1. **Sự đứt gãy độ sâu văn bản giữa Phase 5–6 và Phase 7–8 (`V3-ACAD-010`)**:
   - Toàn bộ **20/20 bài học của Batch 06 và Batch 07** có `stepByStepExplanationMarkdownVi` bị nén cực ngắn, chỉ từ **74 đến 127 từ** (thấp nhất là `lesson-p06-07` Transfer Learning chỉ vỏn vẹn **74 từ**). Hệ quả là nhiều công thức nền tảng nằm ngay trong tiêu đề hoặc mục tiêu bài học bị bỏ rơi hoàn toàn:
     - `lesson-p06-04` (*Pooling & Receptive Field Geometry*): không có công thức truy hồi vùng cảm thụ $RF_l = RF_{l-1} + (K_l - 1)\prod_{i=1}^{l-1} S_i$.
     - `lesson-p05-05`: không có phương trình cập nhật tách biệt weight decay của AdamW.
     - `lesson-p05-09`: không có công thức phương sai khởi tạo Kaiming ($\text{Var}(W) = 2 / n_{\text{in}}$) và Xavier.
   - Sang Batch 08–09, độ dài giải thích tăng lên mức `135–291` từ và cấu trúc bảng biểu tốt hơn hẳn, song vẫn còn 3 khoảng trống lớn: `lesson-p08-03` thiếu hoàn toàn công thức Okapi BM25 ($k_1, b, \text{IDF}$), `lesson-p08-01` bỏ quên phép tính bộ nhớ 8GB VRAM ở mục tiêu 3, và `lesson-p08-06` (135 từ) thiếu mẫu code FastAPI/Lifespan/TestClient.

2. **Đảo ngược tiên quyết & Nút cụt trong `CURRICULUM_GRAPH.json` (`V3-ACAD-004`)**:
   - **Đảo thứ tự trong Phase 5**: `lesson-p05-07` yêu cầu phân biệt hành vi của `nn.Dropout` và `nn.BatchNorm2d` giữa `.train()` và `.eval()` trong cả lý thuyết, code lẫn bài tập, dù đến `lesson-p05-09` hai lớp này mới được giới thiệu lần đầu! Tương tự, `lesson-p05-01` (`qc-p05-01-1`) hỏi `optimizer.zero_grad()` trước khi `lesson-p05-05` dạy `torch.optim`.
   - **Hai nút cụt (`out-degree = 0`) ở Phase 7 và Phase 8**:
     - `lesson-p07-06` (*Milvus*) không được `lesson-p07-08` liệt kê trong `prerequisites` (`["lesson-p07-05", "lesson-p07-07"]`), dù câu `p07-q2` của `assess-p07-mastery` kiểm tra trực tiếp kiến trúc Milvus.
     - `lesson-p08-05` (*Đánh giá RAG*) bị `lesson-p08-06` nhảy cóc qua (`prerequisites: ["lesson-p08-04"]`), dù câu `p08-q2` của `assess-p08-mastery` và `proj-3-rag-system` đều bắt buộc kiến thức đánh giá 2 trục này.
   - **Sai liên kết nội bộ (`V3-ACAD-013`)**: `lesson-p07-01.json:78` ghi sai mã `lab-01-vectors-cosine` (đúng là `lab-01-vector-cosine`); `lesson-p06-10.json:78` ghi sai thời lượng `proj-1-image-classifier` là `240 phút` (trong `CURRICULUM_GRAPH.json` là `280 phút`).

3. **Thiếu hụt Cầu nối Tư duy C++ -> Python/PyTorch/Systems**:
   - Hồ sơ người học có nền tảng C++ vững (GPA 3.36/4.0), nhưng suốt 36 bài học Phases 5–8 hầu như không khai thác cầu nối C++ tự nhiên giúp học nhanh gấp đôi:
     - **Phase 5**: Biểu diễn Tensor bằng mảng 1D phẳng `Storage` kèm mảng `stride` (`offset + sum(i_k * stride_k)`), cơ chế RAII destructor của `torch.no_grad()` giống `std::lock_guard`, khác biệt chia sẻ vùng nhớ con trỏ giữa `torch.from_numpy` và `torch.tensor` (deep copy).
     - **Phase 6**: Bẫy negative stride của `img[:, :, ::-1]` khi truyền con trỏ sang C++ Tensor, phép biến đổi `im2col + GEMM` biến tích chập 2D thành nhân ma trận BLAS.
     - **Phase 7–8**: Tương đương `np.argpartition` với `std::nth_element` ($O(N)$), yêu cầu con trỏ `const float*` liên tiếp (`C_CONTIGUOUS`) của wrapper SWIG C++ trong FAISS, và sự khác biệt định dạng nhị phân PE (Windows) vs ELF (Linux) khi đóng gói Docker.

---

## 4. Miền C — Độ Giá trị Đánh giá, Kiểm thử & Thang Gợi ý L1–L6

1. **Phương án nhiễu tự lộ đáp án trong Inline Quiz**:
   - Ba câu hỏi `qc-p05-04-1` (`lesson-p05-04.json:63-66`), `qc-p06-01-1` (`lesson-p06-01.json:61-62`) và `qc-p06-05-1` (`lesson-p06-05.json:60-63`) in kèm lời giải thích lỗi ngay trong ngoặc đơn ở các lựa chọn sai (ví dụ: `(sai chiều nhân)`, `(duỗi thẳng)`, `(duỗi gộp cả trục batch)`), khiến học viên không cần tính toán cũng chọn trúng đáp án duy nhất không bị ghi chú lỗi.

2. **Hỏng hàng loạt gợi ý bậc L5 do lỗi xử lý chuỗi tự động (23/72 bài tập)**:
   - Kiểm tra tự động kết hợp đọc tay từng bài trên toàn bộ 72 bài tập xác nhận **23 bài tập** bị lỗi định dạng/cú pháp trong gợi ý bậc 4–5 (cộng thêm 2 bài `ex-p06-04-pool-gap` và `ex-p07-01-fill-l2norm` có gợi ý L5 xóa bớt code đã cho sẵn trong `starterCode`):
     - **Lỗi cú pháp toán tử gán Python (`SyntaxError`)**: `w - = ___` (`ex-p05-01-debug-zero-grad`), `cm[t, p] + = ___` (`ex-p06-08-cm-ece`), `i + = ___` (`ex-p08-02-debug-chunk-loop`).
     - **Lỗi thiếu dấu ngoặc đóng `)`**: `ex-p05-05-debug-scheduler`, `ex-p05-10-debug-targets`, `ex-p06-02-build-transforms`, `ex-p06-05-build-small-cnn`, `ex-p06-06-resblock-proj`, `ex-p06-09-saliency-fn`, `ex-p07-06-coldstart-filter-search`.
     - **Lỗi cắt cụt thân hàm bằng `# ... ___` (làm mất khung code đã cho ở `starterCode`)**: đặc biệt nghiêm trọng ở `ex-p08-07-fill-logger` (thay toàn bộ 4 khóa JSON đã cho sẵn bằng 5 dòng `# ... ___`), `ex-p08-02-debug-chunk-loop`, `ex-p08-03-coldstart-rrf`, `ex-p08-05-coldstart-mrr-faith`, `ex-p07-02-debug-extractor`, `ex-p07-04-coldstart-ivf-probe`, và 10 bài ở Phase 5–6.
     - **Lỗi dán nhầm mẫu câu C++ sang bài Python/PyTorch**: `ex-p05-09-predict-dropout` và `ex-p06-05-predict-cnn`.

3. **Điểm mù bộ kiểm thử (Test-Suite Blindspots) & Thiếu bài tập `L5 COLD_START` ở 13/36 bài học kỹ thuật trọng tâm**:
   - **Điểm mù chấm điểm nghiêm trọng**:
     - `ex-p08-05-coldstart-mrr-faith` ([`phase-07-11-tracks.json`](file:///d:/Code%20Web/StudyAI/content/exercises/phase-07-11-tracks.json#L1609-L1621)): Cả `tc-1` `(0.75, 0.75)` lẫn `tc-2` `(0.0, 0.0)` đều có `mrr == faithfulness`, khiến lời giải sai trả về `(mrr, mrr)` (bỏ qua hoàn toàn `supported_claims`), `(faithfulness, faithfulness)` hoặc đảo ngược `(faithfulness, mrr)` vẫn vượt qua 100% test cases ngay trên bài học dạy tách bạch hai chỉ số này!
     - `ex-p06-10-predict-fn` ([`phase-03-06.json`](file:///d:/Code%20Web/StudyAI/content/exercises/phase-03-06.json#L5160-L5174)): Cả 2 test cases chỉ kiểm tra `lbl in ('a','b','c')`, `0 <= conf <= 1`, `not m.training` và tính tất định giữa 2 lần gọi — hàm giả `model.eval(); return class_names[0], 0.5` (không gọi `eval_tf`, `model` hay `softmax`) vẫn đậu 100% test cases!
   - **Thiếu bài `L5 COLD_START`**: Các bài chưa có bài tập tự viết từ đầu (`COLD_START`) gồm `lesson-p05-01, 05, 07, 09, 10`; `lesson-p06-04, 06`; `lesson-p07-02, 05, 07`; `lesson-p08-01, 06, 07`. Đáng chú ý nhất là `lesson-p05-07` (*Training Loop & AMP*) không có bất kỳ bài code nào kiểm tra viết vòng lặp huấn luyện hay dùng `GradScaler`/`autocast`.

4. **Đánh giá 4 bài thi Cổng Mastery (`assess-p05-mastery`..`assess-p08-mastery`)**:
   - Cả 24 câu hỏi trong 4 cổng Mastery đều có đáp án đúng về mặt toán học (`p07-q3` `AP@4 = 0.75`, `p08-q1` `RRF = 0.0320`), các bài `CODE_DEBUG` (`p05-q6`, `p06-q6`, `p07-q6`, `p08-q6`) có test cases hiển thị & ẩn hợp lệ. Chỉ cần hiệu chỉnh câu chữ ở lựa chọn số 3 của `p07-q2` để nêu rõ trên Windows 11 cả `milvus-lite` cũng cần chạy trong môi trường Linux của WSL2 thay vì PowerShell Windows gốc.

---

## 5. Miền D — Sự Phù hợp Nghề nghiệp & Tính Trung thực Ngân sách 420 phút/tuần

1. **Mức độ bám sát thị trường tuyển dụng mục tiêu (FPT AI Landmark72, NVIDIA TAO, Qualcomm)**:
   - Danh mục chủ đề của Phases 5–8 được thiết kế **rất trúng nhu cầu tuyển dụng thực tế**: kiểm soát bộ nhớ 8GB VRAM bằng AMP, kiến trúc MobileNetV3/ResNet/ConvNeXt và Transfer Learning cho bài toán phân loại ảnh, pipeline Visual Search với OpenCLIP + FAISS/Milvus đo lường Recall@K/mAP/p95 Latency, và hệ thống Grounded RAG có Hybrid BM25+Dense RRF, Cross-Encoder Reranking, Citation Guard, FastAPI, Docker và phòng vệ Indirect Prompt Injection.
   - Tuy nhiên, để hồ sơ thực tập sinh vượt qua vòng phỏng vấn kỹ thuật thực chiến tại FPT AI / NVIDIA, Phase 3 bắt buộc phải thay thế các bài mô phỏng giả lập ở `lesson-p07-05` (`faiss-cpu`) và `lesson-p08-06` (`FastAPI`/`Pydantic v2`/`TestClient`) bằng code thực thi thư viện thật, đồng thời sửa dứt điểm lỗi thiếu `.to(device)` trong các hàm suy luận mẫu.

2. **Phân tích định lượng Ngân sách Thời gian (420 phút/tuần)**:
   - Tổng thời lượng ước tính hiện tại của 36 bài học là **`1,595 phút`**, nhưng với hồ sơ sinh viên năm 3 đang khôi phục kỹ năng Python, cần đọc hiểu công thức và gỡ lỗi GPU/WSL2 trên Windows 11, thời lượng thực tế tối thiểu là **`1,910 phút`** (**chênh lệch `+315 phút`, tức `+19.7%`**):
     - Batch 06 (Phase 5): `425 phút` nhãn -> **`520 phút`** thực tế (`+95 phút`, `+22.4%`).
     - Batch 07 (Phase 6): `415 phút` nhãn -> **`525 phút`** thực tế (`+110 phút`, `+26.5%`).
     - Batch 08 (Phase 7): `375 phút` nhãn -> **`435 phút`** thực tế (`+60 phút`, `+16.0%`).
     - Batch 09 (Phase 8): `380 phút` nhãn -> **`430 phút`** thực tế (`+50 phút`, `+13.2%`).
   - **Điểm quá tải nghiêm trọng nhất trong `WEEKLY_PLAN.json` — Tuần 11**:
     - Tuần 11 hiện nhồi **9 hạng mục** trong một tuần duy nhất (`lesson-p06-02` đến `lesson-p06-08` gồm 7 bài Computer Vision liên tiếp + `lesson-dsa-06` + `lesson-eng-11`) với tổng nhãn `415 phút` sát trần `420 phút`. Theo ước lượng thực tế, riêng 7 bài `p06-02..08` đã cần **`380 phút`**, cộng thêm `lesson-dsa-06` và `lesson-eng-11` đẩy tổng tải thực tế của Tuần 11 lên **`~500–530 phút`** (vượt ~25% ngân sách 7 giờ/tuần, nguy cơ cao gây kiệt sức hoặc học lướt). Kiến nghị giãn 2 bài cuối của Tuần 11 sang Tuần 12–13 khi tái cân bằng lịch trình ở Phase 3.

---

## 6. Danh mục Tài liệu Tham khảo Chính thống đã Đối chiếu (Verified Sources)

Toàn bộ nhận định kiểm toán ở trên được đối chiếu trực tiếp với mã nguồn thực thi và các tài liệu học thuật / tài liệu kỹ thuật chính thức sau (tuyệt đối không hư cấu trích dẫn):

1. **PyTorch 2.x Official Documentation** — `torch.Tensor` views & strides, `torch.autograd`, `torch.amp` (`autocast`, `GradScaler`), `torch.nn.CrossEntropyLoss`, `torch.nn.BatchNorm1d` vs `torch.nn.BatchNorm2d`, `torch.optim.AdamW`, Reproducibility notes (`docs.pytorch.org`).
2. **TorchVision Official Documentation** — `torchvision.transforms.v2`, Pretrained Models (`ResNet`, `MobileNetV3`, `ConvNeXt`) & Feature Extraction (`docs.pytorch.org/vision`).
3. **Stanford CS231n Course Notes** — *Convolutional Neural Networks for Visual Recognition*: Data Preprocessing, Convolutional Networks, Receptive Field Arithmetic, Batch Normalization & Transfer Learning (`cs231n.github.io`).
4. **Zhang, Lipton, Li & Smola** — *Dive into Deep Learning (D2L.ai)*, Cambridge University Press: Multilayer Perceptrons, Modern CNNs, Optimization Algorithms (`d2l.ai`).
5. **Các bài báo nền tảng Học sâu & Thị giác máy tính**:
   - He, Zhang, Ren & Sun (ICCV 2015) — *Delving Deep into Rectifiers: Surpassing Human-Level Performance on ImageNet Classification* (Kaiming Initialization).
   - He, Zhang, Ren & Sun (CVPR 2016) — *Deep Residual Learning for Image Recognition* (ResNet).
   - Howard et al. (ICCV 2019) — *Searching for MobileNetV3*.
   - Liu et al. (CVPR 2022) — *A ConvNet for the 2020s* (ConvNeXt).
   - Loshchilov & Hutter (ICLR 2019) — *Decoupled Weight Decay Regularization* (AdamW).
   - Guo, Pleiss, Sun & Weinberger (ICML 2017) — *On Calibration of Modern Neural Networks* (Expected Calibration Error — ECE).
6. **Meta FAISS Official Documentation & Wiki** — `IndexFlatIP`, `IndexFlatL2`, `IndexIVFFlat`, `IndexPQ`, `IndexHNSWFlat`, `IndexIDMap`, MetricType & Guidelines to choose an index (`faiss.ai` / GitHub `facebookresearch/faiss` wiki); Jégou et al. (IEEE TPAMI 2011, Product Quantization); Malkov & Yashunin (IEEE TPAMI 2018, HNSW).
7. **Milvus Official Documentation (LF AI & Data / Zilliz)** — *Run Milvus Lite* (OS support: Ubuntu/Linux & macOS; Windows via WSL2), *Schema & Data Types* (`FLOAT_VECTOR` vs `BINARY_VECTOR` dimension constraints), *Filtered Search & Iterative Filtering* (`milvus.io/docs`).
8. **Đa phương thức & Truy xuất Thông tin (CLIP, IR & RAG)**:
   - Radford et al. (ICML 2021) — *Learning Transferable Visual Models From Natural Language Supervision* (CLIP) & **OpenCLIP Documentation** (`github.com/mlfoundations/open_clip`).
   - Liang et al. (NeurIPS 2022) — *Mind the Gap: Understanding the Modality Gap in Multi-modal Contrastive Representation Learning*.
   - Manning, Raghavan & Schütze (Cambridge UP, 2008) — *Introduction to Information Retrieval*, Ch. 8 Evaluation (`Precision@K`, `Recall`, `MAP`, `MRR`).
   - Reimers & Gurevych (EMNLP 2019) — *Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks* & **Sentence-Transformers Docs** (`sbert.net` — Masked Mean Pooling, Retrieve & Re-Rank).
   - Robertson & Zaragoza (2009) — *The Probabilistic Relevance Framework: BM25 and Beyond*, Foundations and Trends in IR.
   - Cormack, Clarke & Büttcher (SIGIR 2009) — *Reciprocal Rank Fusion outperforms Condorcet and individual Rank Learning Methods*.
   - Ji et al. (ACM Computing Surveys, 2023) — *Survey of Hallucination in Natural Language Generation* (Intrinsic vs Extrinsic Hallucination).
   - Es et al. (EACL 2024) — *RAGAS: Automated Evaluation of Retrieval Augmented Generation*.
9. **Kỹ thuật Hệ thống Triển khai & Bảo mật AI**:
   - **FastAPI Official Documentation** (`fastapi.tiangolo.com` — Concurrency `def` vs `async def`, Lifespan Events, `TestClient`) & **Pydantic v2 Docs** (`docs.pydantic.dev`).
   - **Docker Official Documentation** (`docs.docker.com/build/building/multi-stage/` — Multi-stage builds, `.dockerignore`) & **Microsoft Learn WSL Docs** (`.wslconfig`).
   - **OWASP Top 10 for Large Language Model Applications** (`LLM01: Prompt Injection`, `LLM02: Sensitive Information Disclosure`) & Greshake et al. (AISec @ CCS 2023) — *Not What You've Signed Up For: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection*.
