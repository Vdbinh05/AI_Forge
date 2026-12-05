# Báo Cáo Nghiệm Thu Nâng Cấp Nội Dung Wave 3C (`Batches 08–14`)

- **Worker thực hiện**: `builder-tracks` (trực thuộc `AGENT 2 — BUILDER`)
- **Phạm vi bàn giao**: `Batches 08–14` — **58 bài học** (`Phase 7..11`, `Track A DSA`, `Track B Technical English`), **`content/exercises/phase-07-11-tracks.json`** (`136` bài tập), **`content/assessments/phase-07-11-tracks.json`** (`6` cổng Mastery), **`content/english/readings.json`** (`14` bài đọc tuần), và **`content/resources/SOURCE_CATALOG.json`** (`45` nguồn tham khảo chuẩn).
- **Trạng thái kiểm chứng**: **PASS 100%** trên môi trường cục bộ `.\.venv\stabilization-projects\Scripts\python.exe` (`58/58` ví dụ thực thi khớp `expectedOutput` từng ký tự, `136/136` bài tập & `89` bài code & `153` `negativeMutants` vượt qua kiểm định, `6/6` câu `CODE_DEBUG` trong đề thi Mastery đạt chuẩn).

---

## 1. Tổng Hợp Số Liệu Nghiệm Thu Wave 3C

| Hạng mục kiểm định | Trước Wave 3C | Sau Wave 3C | Bằng chứng thực thi |
|---|---|---|---|
| Số bài học nâng cấp (`phase-07..11`, `track-a`, `track-b`) | `58` bài (nhiều bài `< 140` từ, thiếu sơ đồ) | **`58/58` bài hoàn chỉnh** | Độ dài `stepByStepExplanationMarkdownVi`: min **`286` từ** (`lesson-p08-06`), trung vị **`410` từ**, max **`557` từ** (`lesson-p11-02`); `58/58` có `diagramMermaidOrSvgNote` |
| Ví dụ code chạy thực tế (`runnableCodeExample`) | Mô phỏng giả `faiss`/`FastAPI`, Dockerfile 1 tầng | **`58/58` PASS tất định** | Thực thi thật `faiss-cpu`, `FastAPI` + `TestClient`, `torch`, `numpy`; Multi-stage `Dockerfile` 2 tầng |
| Kho bài tập `content/exercises/phase-07-11-tracks.json` | `121` bài (nhiều L5 rò rỉ code, test mù $O(N^2)$) | **`136` bài (`+15` bài `L4`/`L5` mới)** | `89` bài code, `153` `negativeMutants` đều fail sạch (0 `NameError`, 0 `SyntaxError`), `0` rò rỉ thân hàm L5, `L6 === referenceSolution` 100% |
| Đề thi cổng `content/assessments/phase-07-11-tracks.json` | Lệch tên hàm `p09-q6`, mù biên `p10-q6`, mập mờ `p07-q2` | **Đã sửa `p07-q2`, `p09-q6`, `p10-q6`** | Giữ nguyên vẹn 100% `eng-q5` theo nâng cấp Wave 3A của `@builder` |
| Bài đọc tiếng Anh `content/english/readings.json` | Thiếu `estMinutes`, đáp án lặp mẫu `(0,2)`/`(3,1)` | **`14/14` bài đọc chuẩn hóa** | Có `estMinutes` (`15–18` phút), cập nhật Pandas 3.0 CoW & PyTorch 2.6 `weights_only=True`, phân phối MCQ `{0: 7, 1: 7, 2: 7, 3: 7}` (`25.0%` tuyệt đối) |
| Danh mục nguồn `content/resources/SOURCE_CATALOG.json` | `36` nguồn (thiếu 6 paper gốc & OWASP/Matplotlib) | **`45` nguồn (`+9` nguồn chuẩn)** | Bổ sung ResNet, U-Net, CLIP, RAG, LoRA, SAM, Matplotlib, FastAPI, OWASP LLM Top 10; kiểm chứng HTTP `200` |
| Trung thực dịch thuật & KaTeX | Có nguy cơ ký tự tiếng Việt trong `\text{...}` | **`0` `HUMAN_REVIEWED`, `0` lỗi `\text{...}`** | Chỉ dùng `AI_TECHNICALLY_REVIEWED` và `VIETNAMESE_AUTHORED`; `0` cụm `"biểu thức tương ứng"` |
| Cân bằng phương án trắc nghiệm | Lệch vị trí ở readings & một số bài | **Tất cả `<= 28.6%` (dưới trần `35%`)** | Exercises `{0:12, 1:11, 2:12, 3:12}`; QuizChecks `{0:15, 1:15, 2:14, 3:14}`; Assessments `{0:3, 1:4, 2:3, 3:4}`; Readings `{0:7, 1:7, 2:7, 3:7}` |

---

## 2. Chi Tiết Sửa Chữa Khoa Học, Toán Học & Kỹ Thuật Theo Khối Bài

### 2.1. Phase 7 — Embeddings, FAISS, Milvus & CLIP (`lesson-p07-01..08`)
- **`lesson-p07-01`**: Sửa liên kết AI Lab thành `/labs/lab-01-vector-cosine` (`V3-ACAD-013`), chứng minh đẳng thức mặt cầu đơn vị $\|\hat{\mathbf{q}}-\hat{\mathbf{x}}\|_2^2 = 2 - 2\cos(\theta)$ và quy ước biên vector $\mathbf{0}$ ($\|\mathbf{v}\|_2 < 10^{-12}$).
- **`lesson-p07-02` & `ex-p07-02-debug-extractor`**: Chuyển tensor đầu vào sang đúng thiết bị mô hình `device = next(model.parameters()).device; x = x.to(device)` kết hợp `model.eval()` + `torch.no_grad()` (`V3-ACAD-023`); bổ sung bài `L5` `ex-p07-02-coldstart-batched-bank`.
- **`lesson-p07-04`**: Sửa khẳng định sai về tính tuyến tính sang **đường cong lõm bão hòa (concave sublinear saturation)** của `Recall@K` theo `nprobe` (`V3-ACAD-024`), chuyển `executionRuntime` sang `PYODIDE_BROWSER` khớp thực tế chạy NumPy.
- **`lesson-p07-05`**: Thực thi thư viện `import faiss` thật (`faiss-cpu` trong `.venv`) với `IndexFlatIP`, `IndexIVFFlat` và `IndexIDMap` (`V3-ACAD-014`, `V3-ACAD-024`); bổ sung bài `L5` `ex-p07-05-coldstart-faiss-ivf`.
- **`lesson-p07-06`**: Xóa điều kiện sai `dim % 8 == 0` đối với `FLOAT_VECTOR` (chỉ áp dụng cho `BINARY_VECTOR`), nêu rõ trên Windows 11 cả Milvus Standalone lẫn `milvus-lite` đều cần chạy qua Linux / WSL2 Ubuntu, giải thích cơ chế lọc trước bằng bitset (bitset pre-filtering) và phân định rõ mô phỏng trình duyệt vs chạy WSL2 (`V3-ACAD-014`, `V3-ACAD-024`).
- **`lesson-p07-07`**: Tách bạch tham số học được `logit_scale` ($\exp(\text{logit\_scale}) = 1/\tau$, kẹp trần `100`) khỏi nhiệt độ $\tau$, đồng thời đóng khung rõ Phase 7 sử dụng CLIP ở mức hộp xám (API & không gian embedding) trước khi mổ xẻ kiến trúc ViT + InfoNCE nội bộ ở `lesson-p09-05` (`V3-ACAD-016`, `V3-ACAD-024`); bổ sung bài `L5` `ex-p07-07-coldstart-prompt-ensemble`.
- **`lesson-p07-08`**: Phân biệt rạch ròi `Recall@K` ($\frac{|\text{Retrieved}@K \cap G_q|}{|G_q|}$) với `HitRate@K` ($\mathbb{I}[|\text{Retrieved}@K \cap G_q| > 0]$), khử trùng danh sách dự đoán trước khi tính `AP@K`, và bổ sung code đo độ trễ đuôi `p50`/`p95` bằng `time.perf_counter()` (`V3-ACAD-024`).

### 2.2. Phase 8 — Grounded RAG, FastAPI, Docker & Bảo Mật LLM (`lesson-p08-01..08`)
- **`lesson-p08-01`**: Bổ sung phép tính định lượng ngân sách **8GB VRAM** trên RTX 4060 cho Bi-Encoder + Reranker + LLM lượng tử hóa, cảnh báo cắt cụt âm thầm `max_seq_length`; bổ sung bài `L5` `ex-p08-01-coldstart-trunc-pool`.
- **`lesson-p08-03` & `ex-p08-03-coldstart-rrf`**: Đưa đầy đủ công thức toán học **Okapi BM25** (thành phần IDF, bão hòa tần suất $k_1$, chuẩn hóa độ dài $b$), chuẩn hóa thứ hạng liên tục sau khử trùng lặp trong RRF và siết test chặn mutant dùng `enumerate` nhảy cóc hạng (`V3-ACAD-024`).
- **`lesson-p08-05` & `ex-p08-05-coldstart-rageval`**: Tách hai trục đánh giá Retrieval (`Context Recall`, `MRR`) và Generation (`Faithfulness`, `Citation Precision`, `Refusal Accuracy`); sửa bộ test bất đối xứng sao cho `MRR != Faithfulness` (`V3-ACAD-018`).
- **`lesson-p08-06`**: Thực thi `FastAPI` + `Pydantic v2` + `TestClient` thật trên `.venv` (quản lý vòng đời `lifespan`, phân biệt `def` vs `async def` cho tác vụ chặn CPU/GPU) (`V3-ACAD-024`); bổ sung bài `L5` `ex-p08-06-coldstart-fastapi-app`.
- **`lesson-p08-07`**: Viết lại Multi-stage `Dockerfile` 2 tầng thực thụ (`FROM python:3.12-slim AS builder` biên dịch `.venv` $\to$ `FROM python:3.12-slim AS runtime` sao chép `--from=builder` chạy dưới non-root `appuser` kèm `HEALTHCHECK`) (`V3-ACAD-024`); bổ sung bài `L5` `ex-p08-07-coldstart-docker-audit`.
- **`lesson-p08-08` & `ex-p08-08-coldstart-redact`**: Cài đặt thuật toán **Token Bucket** có nạp lại theo thời gian thực (`time.monotonic()` $\times$ `refill_rate`) và cập nhật biểu thức chính quy `KEY_RE` bao phủ ký tự gạch nối/gạch dưới (`sk-proj-...`, `sk-ant-...`) liên kết chuẩn **OWASP Top 10 for LLM** (`V3-ACAD-024`, `V3-ACAD-027`).

### 2.3. Phase 9–11 — Transformers, ViT/VLMs, LoRA, Segmentation/SAM/TAO & Nghiên Cứu Khoa Học
- **Phase 9 (`lesson-p09-01..08`)**:
  - `p09-01`: Chứng minh phương sai $\text{Var}(q \cdot k) = d_k$, đối chiếu `.transpose(-2, -1)` vs `.T` cho tensor 4D, liên kết `/labs/lab-13-attention`.
  - `p09-02`: Bổ sung `Padding Mask` chiều `(B, 1, 1, T_k)` kết hợp `Causal Mask` `(1, 1, T_q, T_k)` và cảnh báo hằng số `-1e9` gây tràn kiểu `float16` (`min = -65504`) khi bật AMP trên RTX 4060 — hướng dẫn dùng `torch.finfo(scores.dtype).min` hoặc `float('-inf')` (`V3-ACAD-025`).
  - `p09-03`: Sửa thuật ngữ sang **đồng biến hoán vị (permutation equivariance)** $\text{Attn}(\pi X) = \pi\text{Attn}(X)$ thay vì bất biến, sửa đúng vị trí cộng Positional Encoding vào đầu vào $X_0 = E + P$, giải thích stride bộ nhớ C++ cho `.view(B, T, h, d_k).transpose(1, 2)`, thêm code Sinusoidal PE + MHA và bài `L5` `ex-p09-03-coldstart-sinusoidal-mha` (`V3-ACAD-025`).
  - `p09-04`: Thêm lớp chuẩn hóa cuối `self.norm_final = nn.LayerNorm(dim)` trước `head` đúng kiến trúc Pre-LN ViT (Dosovitskiy et al., ICLR 2021), siết test số học chống trả về `torch.zeros`, và thêm bài `L5` `ex-p09-04-coldstart-preln-block` (`V3-ACAD-018`, `V3-ACAD-025`).
  - `p09-05`: Giải thích tường minh vì sao Gradient Accumulation ngây thơ trên InfoNCE vẫn chỉ đối chiếu $m - 1$ mẫu âm nội micro-batch (cầu nối sang GradCache / SigLIP), thêm bài `L5` `ex-p09-05-coldstart-siglip-zeroshot` (`V3-ACAD-025`).
  - `p09-06..08`: Chuẩn hóa `ignore_index = -100` trên visual/prompt tokens (`p09-06`), chứng minh vì sao khởi tạo cả $A=0, B=0$ triệt tiêu đạo hàm LoRA kèm kiểm tra `.backward()` và bài `L5` `ex-p09-07-coldstart-lora-accum` (`p09-07`), tách ký hiệu $L$ (số tầng), $S$ (độ dài chuỗi), $\tau$ (nhiệt độ KD) và tính chuẩn dung lượng KV-Cache `224.0 MiB` vs `14.0 GiB` (`p09-08`).
- **Phase 10 (`lesson-p10-01..06`)**:
  - Đối chiếu 3 hệ tọa độ hộp giới hạn (`xyxy`, COCO `xywh`, YOLO `cxcywh`) kèm `torchvision.ops.batched_nms` (`p10-01`); công thức Panoptic Quality $\text{PQ} = \text{SQ} \times \text{RQ}$ xử lý $|\text{TP}|=0$ và đầu vào chưa sắp xếp (`p10-02` & `ex-p10-02`); sửa quy ước 1 mặt nạ rỗng $\to 0.0$ và liên kết `/labs/lab-15-iou-dice` (`p10-03`, `ex-p10-03`, `p10-q6`); tương đương đại số tích vô hướng query-pixel Mask2Former (`p10-04`); cơ chế Two-Way Cross-Attention + `iou_token` và phép co giãn cạnh dài `ResizeLongestSide(1024)` của SAM kèm bài `L5` `ex-p10-05-coldstart-sam-transform` (`p10-05`); phân tích sâu dưới góc nhìn C++/CUDA cho gộp tầng `Conv+BN+ReLU`, tỉa kênh có cấu trúc $L_1$ và hiệu chuẩn INT8 KL-divergence trong TensorRT / NVIDIA TAO (`p10-06`, thay `term-p09-kv-cache` bằng `term-p10-sam`).
- **Phase 11 (`lesson-p11-01..06`)**:
  - Phương pháp đọc bài báo 3 lượt của Keshav (2007) hạch toán kèm `reading-w20` (`p11-01`); ma trận khoảng trống và kiểm tra biến nhiễu trong đánh giá giả thuyết (`p11-02` & `ex-p11-02`); nhận diện 4 bẫy Strawman Baseline, chuyển `p11-03` sang `LOCAL_PYTHON_CPU` và thêm bài `L5` `ex-p11-03-coldstart-single-factor`; chuẩn hóa lệnh biến môi trường PowerShell `$env:PYTHONHASHSEED="42"` & `$env:CUBLAS_WORKSPACE_CONFIG=":4096:8"`, giữ `ex-p11-04-fill-seed` thuần Python/NumPy cho `PYODIDE_BROWSER` (không gọi `import torch`) và kiểm tra mảng bất kỳ thứ tự ở `ex-p11-04-coldstart-ablation`; Paired Bootstrap phi tuyến & kiểm tra kiểu float khoảng tin cậy (`p11-05` & `ex-p11-05`); phân tích tương quan giả (Geirhos et al., 2020) và bảng phân loại lỗi định lượng (`p11-06`).

### 2.4. Track A DSA (`lesson-dsa-01..10`) & Track B Technical English (`lesson-eng-01..12`)
- **Track A DSA (`V3-ACAD-016`, `V3-ACAD-018`, `V3-ACAD-026`)**:
  - Mở rộng toàn bộ 10 bài giảng lên `331–446` từ kèm độ phức tạp thời gian/bộ nhớ và đối chiếu C++ STL vs Python.
  - Bổ sung đầy đủ các chủ đề từng bị khuyết: `collections.deque` & chứng minh thuật toán rùa-thỏ Floyd (`dsa-04`), bảng đối chiếu song song hai bất biến Binary Search đoạn đóng `[lo, hi]` vs nửa mở `[lo, hi)` (`dsa-05`), 4 phép duyệt cây & Inorder lặp bằng Stack (`dsa-07`), Stack DFS đánh dấu `visited` sớm (`dsa-08`), phản ví dụ đồ thị 3 đỉnh cạnh âm làm sai Dijkstra và thêm tiên quyết `lesson-dsa-06` (`dsa-09`), `@lru_cache` + quy hoạch động 2D LCS + bẫy nhân danh sách `[[0]*(n+1)]*(m+1)` (`dsa-10`).
  - Bổ sung **3 bài tập `L4 DEBUG_REPAIR` mới** (`ex-dsa-01-debug-log-dedup`, `ex-dsa-06-debug-heap-tiebreak`, `ex-dsa-10-debug-grid-alias`) cho 3 bài trước đây chỉ có 1 bài code, và **thêm test tiệm cận $N \ge 10^4$** (`N = 10.000..25.000`, lưới `120x120`, chuỗi LCS `350x350`) trên **toàn bộ 10/10 chủ đề DSA** để loại bỏ các lời giải vét cạn $O(N^2)$.
- **Track B Technical English (`V3-ACAD-004`, `V3-ACAD-022`, `V3-ACAD-026`)**:
  - Giữ nguyên toàn bộ `prerequisites` và `estMinutes` đã được `@builder` cân đối ở Wave 3A (đặc biệt bảo toàn `lesson-eng-01` `["assess-diag-00", "lesson-p01-02"]` cho E2E test), đồng thời khử sạch mọi tham chiếu nhảy cóc tuần trong `quickRecallVi` và `vocabularyKeys` (`eng-02`, `eng-05`, `eng-08`, `eng-12`).
  - Hỗ trợ đường dẫn Traceback đa nền tảng Windows (`\Lib\`, `\site-packages\`) lẫn Linux (`lib/python`) ở `lesson-eng-02` & `ex-eng-02-coldstart-tb-filter`; cập nhật **Pandas 3.0+ Copy-on-Write (`ChainedAssignmentError`)** ở `lesson-eng-04` & `reading-w04`; chỉ xét dòng tiêu đề Markdown bắt đầu bằng `#` ở `ex-eng-08-coldstart-card-check`; bổ sung giải mã lỗi stride không liên tục sau `.permute()`/`.transpose()` ở `lesson-eng-09`; giải thích quy trình 4 bước `GradScaler` (`scale -> unscale_ -> step -> update`), sửa tên hàm `find_loop_bugs(events)`, siết kiểm tra `map_location='cpu'` / `weights_only` và cập nhật mặc định **PyTorch 2.6+ `weights_only=True`** ở `lesson-eng-10` & `reading-w10`; đổi bài `ex-eng-11-coldstart-abstract-tagger` sang trích xuất mệnh đề điều kiện biên khoa học; và dùng tách từ theo ranh giới từ `re.findall(r'[a-z0-9%]+', low)` kèm kiểm tra chữ số định lượng ở `lesson-eng-12` & `ex-eng-12-coldstart-pitch-linter` (chặn bẫy `'sample'` khớp `'amp'`, `'various'` khớp `'iou'`, `'problems'` khớp `'ms'`).

---

## 3. Danh Mục Đồng Bộ Phần 2 Dành Cho `@builder` (`Part 2 Sync Handoff`)

Để đảm bảo cô lập tệp tuyệt đối, `builder-tracks` **không chạm vào** `CURRICULUM_GRAPH.json`, `WEEKLY_PLAN.json`, `EVIDENCE_INDEX.json`, hay `tests/unit/m3-veto-integrity.test.ts`. Khi `@builder` tích hợp Phần 2, vui lòng đồng bộ các thay đổi sau:

### 3.1. 33 bài học có cập nhật Metadata so với `CURRICULUM_GRAPH.json` hiện tại
- `lesson-dsa-09`: `prerequisites`: `['lesson-dsa-08']` $\to$ `['lesson-dsa-06', 'lesson-dsa-08']`
- `lesson-p07-01`: `prerequisites`: `['assess-p06-mastery']` $\to$ `['lesson-p03-03', 'assess-p06-mastery']`
- `lesson-p07-02`: `prerequisites`: `['lesson-p07-01']` $\to$ `['lesson-p05-07', 'lesson-p06-06', 'lesson-p07-01']` | `estMinutes`: `45` $\to$ `55`
- `lesson-p07-03`: `prerequisites`: `['lesson-p07-02']` $\to$ `['lesson-p02-05', 'lesson-p03-02', 'lesson-p07-02']`
- `lesson-p07-04`: `prerequisites`: `['lesson-p07-03']` $\to$ `['lesson-p04-06', 'lesson-p07-03']` | `estMinutes`: `45` $\to$ `50` | `executionRuntime`: `LOCAL_PYTHON_CPU` $\to$ `PYODIDE_BROWSER`
- `lesson-p07-05`: `prerequisites`: `['lesson-p07-04']` $\to$ `['lesson-p07-01', 'lesson-p07-04']` | `estMinutes`: `50` $\to$ `60`
- `lesson-p07-06`: `estMinutes`: `45` $\to$ `65`
- `lesson-p07-07`: `prerequisites`: `['lesson-p07-02']` $\to$ `['lesson-p07-02', 'lesson-p07-05']` | `estMinutes`: `50` $\to$ `60`
- `lesson-p07-08`: `prerequisites`: `['lesson-p07-05', 'lesson-p07-06', 'lesson-p07-07']` $\to$ `['lesson-p04-08', 'lesson-p07-05', 'lesson-p07-06', 'lesson-p07-07']` | `estMinutes`: `50` $\to$ `55`
- `lesson-p08-01`: `prerequisites`: `['assess-p07-mastery']` $\to$ `['lesson-p07-01', 'lesson-p07-07', 'assess-p07-mastery']` | `estMinutes`: `45` $\to$ `50`
- `lesson-p08-02`: `estMinutes`: `45` $\to$ `50` | `executionRuntime`: `LOCAL_PYTHON_CPU` $\to$ `PYODIDE_BROWSER`
- `lesson-p08-03`: `prerequisites`: `['lesson-p08-02']` $\to$ `['lesson-p07-05', 'lesson-p08-01', 'lesson-p08-02']` | `estMinutes`: `50` $\to$ `55`
- `lesson-p08-05`: `prerequisites`: `['lesson-p08-04']` $\to$ `['lesson-p07-08', 'lesson-p08-04']`
- `lesson-p08-06`: `prerequisites`: `['lesson-p08-04']` $\to$ `['lesson-p02-10', 'lesson-p08-05']` | `estMinutes`: `50` $\to$ `65`
- `lesson-p08-07`: `estMinutes`: `50` $\to$ `65`
- `lesson-p08-08`: `prerequisites`: `['lesson-p08-07']` $\to$ `['lesson-p08-04', 'lesson-p08-07']` | `estMinutes`: `45` $\to$ `50`
- `lesson-p09-01`: `prerequisites`: `['assess-p08-mastery']` $\to$ `['assess-p08-mastery', 'lesson-p03-03', 'lesson-p03-06']`
- `lesson-p09-02`: `prerequisites`: `['lesson-p09-01']` $\to$ `['lesson-p09-01', 'lesson-p08-01']` | `estMinutes`: `50` $\to$ `55`
- `lesson-p09-03`: `prerequisites`: `['lesson-p09-02']` $\to$ `['lesson-p09-02', 'lesson-p05-03']` | `estMinutes`: `55` $\to$ `60`
- `lesson-p09-04`: `prerequisites`: `['lesson-p09-03']` $\to$ `['lesson-p09-03', 'lesson-p06-03', 'lesson-p05-09']` | `estMinutes`: `50` $\to$ `55`
- `lesson-p09-05`: `prerequisites`: `['lesson-p09-04']` $\to$ `['lesson-p09-04', 'lesson-p07-07', 'lesson-p03-09']`
- `lesson-p09-07`: `prerequisites`: `['lesson-p09-06']` $\to$ `['lesson-p09-06', 'lesson-p05-05', 'lesson-p05-08']` | `estMinutes`: `55` $\to$ `60`
- `lesson-p09-08`: `prerequisites`: `['lesson-p09-07']` $\to$ `['lesson-p09-07', 'lesson-p03-09']`
- `lesson-p10-01`: `prerequisites`: `['assess-p09-mastery']` $\to$ `['assess-p09-mastery', 'lesson-p06-08', 'lesson-p07-08']`
- `lesson-p10-03`: `prerequisites`: `['lesson-p10-02']` $\to$ `['lesson-p10-02', 'lesson-p02-05']`
- `lesson-p10-04`: `prerequisites`: `['lesson-p10-03']` $\to$ `['lesson-p10-03', 'lesson-p06-05', 'lesson-p09-03']` | `estMinutes`: `55` $\to$ `60`
- `lesson-p10-05`: `prerequisites`: `['lesson-p10-04']` $\to$ `['lesson-p10-04', 'lesson-p09-04']`
- `lesson-p10-06`: `prerequisites`: `['lesson-p10-05']` $\to$ `['lesson-p10-05', 'lesson-p08-07', 'lesson-p09-08']`
- `lesson-p11-01`: `estMinutes`: `50` $\to$ `65`
- `lesson-p11-03`: `prerequisites`: `['lesson-p11-02']` $\to$ `['lesson-p11-02', 'lesson-p04-01', 'lesson-p04-10']` | `executionRuntime`: `LOCAL_RTX4060_GPU` $\to$ `LOCAL_PYTHON_CPU`
- `lesson-p11-04`: `prerequisites`: `['lesson-p11-03']` $\to$ `['lesson-p11-03', 'lesson-p05-10']`
- `lesson-p11-05`: `prerequisites`: `['lesson-p11-04']` $\to$ `['lesson-p11-04', 'lesson-p03-06', 'lesson-p06-09']`
- `lesson-p11-06`: `prerequisites`: `['lesson-p11-05']` $\to$ `['lesson-p11-05', 'lesson-eng-08']`

### 3.2. 15 ID Bài Tập Mới Trong `content/exercises/phase-07-11-tracks.json` (`121 -> 136`)
1. `ex-p07-02-coldstart-batched-bank` (`lesson-p07-02`, `L5`)
2. `ex-p07-05-coldstart-faiss-ivf` (`lesson-p07-05`, `L5`)
3. `ex-p07-07-coldstart-prompt-ensemble` (`lesson-p07-07`, `L5`)
4. `ex-p08-01-coldstart-trunc-pool` (`lesson-p08-01`, `L5`)
5. `ex-p08-06-coldstart-fastapi-app` (`lesson-p08-06`, `L5`)
6. `ex-p08-07-coldstart-docker-audit` (`lesson-p08-07`, `L5`)
7. `ex-p09-03-coldstart-sinusoidal-mha` (`lesson-p09-03`, `L5`)
8. `ex-p09-04-coldstart-preln-block` (`lesson-p09-04`, `L5`)
9. `ex-p09-05-coldstart-siglip-zeroshot` (`lesson-p09-05`, `L5`)
10. `ex-p09-07-coldstart-lora-accum` (`lesson-p09-07`, `L5`)
11. `ex-p10-05-coldstart-sam-transform` (`lesson-p10-05`, `L5`)
12. `ex-p11-03-coldstart-single-factor` (`lesson-p11-03`, `L5`)
13. `ex-dsa-01-debug-log-dedup` (`lesson-dsa-01`, `L4`)
14. `ex-dsa-06-debug-heap-tiebreak` (`lesson-dsa-06`, `L4`)
15. `ex-dsa-10-debug-grid-alias` (`lesson-dsa-10`, `L4`)

### 3.3. Nguồn Mới Trong `SOURCE_CATALOG.json` Có Thể Gắn Cho Phase 2 & Phase 6
- `src-viz-matplotlib-docs` (Official Matplotlib Documentation — sẵn sàng cho `lesson-p02-07`)
- `src-cv-resnet-paper` (He et al., CVPR 2016 `arXiv:1512.03385` — sẵn sàng cho `lesson-p06-05` / `lesson-p06-06`)
- Các nguồn mới khác đã được nối đầy đủ cho Phase 7–11: `src-api-fastapi-docs`, `src-sec-owasp-llm`, `src-cv-unet-paper` (`1505.04597`), `src-vs-clip-paper` (`2103.00020`), `src-rag-lewis-paper` (`2005.11401`), `src-tfm-lora-paper` (`2106.09685`), `src-seg-sam-paper` (`2304.02643`).

### 3.4. Thời Lượng `readings.json` Để Cân Đối `WEEKLY_PLAN.json` (`<= 420` phút/tuần)
- `reading-w01..w10`: `15` phút/bài; `reading-w11..w12`: `18` phút/bài; `reading-w18` (`week: 19`): `18` phút; `reading-w20` (`week: 22`): `18` phút.
