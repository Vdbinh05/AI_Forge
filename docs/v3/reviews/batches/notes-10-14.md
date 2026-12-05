# Báo cáo Kiểm định Học thuật Độc lập — Batches 10–14 (AI Forge V3 · Phase 2)

- **Người kiểm định**: `prof-vlm-res-tracks` (trực thuộc `AGENT 5 — INDEPENDENT PROFESSOR (@professor)`)
- **Ngày hoàn thành**: `2026-12-05T21:05:00+07:00`
- **Phạm vi kiểm định (100% không lấy mẫu — đọc từng dòng & chạy kiểm chứng thực tế)**:
  - **42/42 bài học** (`orderIndex` `84..125`):
    - [batch-10.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-10.json): Phase 9 (`lesson-p09-01`..`lesson-p09-08` — Attention, Transformers, ViT, CLIP, VLMs, LoRA/QLoRA, 8GB Inference)
    - [batch-11.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-11.json): Phase 10 (`lesson-p10-01`..`lesson-p10-06` — Detection, Box/Mask IoU, Dice, U-Net/Mask2Former, SAM, NVIDIA TAO & TensorRT/ONNX)
    - [batch-12.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-12.json): Phase 11 (`lesson-p11-01`..`lesson-p11-06` — ML Research Methodology: 3-Pass, Research Question, Baselines/Controls, Ablation/Seeds, Paired Bootstrap CI, Shortcut Learning & Limitations)
    - [batch-13.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-13.json): Track A DSA (`lesson-dsa-01`..`lesson-dsa-10` — Big-O, Two Pointers/Sliding Window, Hash Map, Stack/Deque/Linked List, Recursion/Binary Search, Heap/Top-K, BST, Graph BFS/DFS, Kahn Topo/Dijkstra, Dynamic Programming)
    - [batch-14.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-14.json): Track B Technical English (`lesson-eng-01`..`lesson-eng-12` + toàn bộ 14 bài đọc trong `content/english/readings.json`)
  - **Toàn bộ bài tập liên kết** trong `content/exercises/phase-07-11-tracks.json` (95 bài tập của Phase 9–11 & Tracks A/B), **42 inline quiz**, và **5 cổng Mastery Gate** trong `content/assessments/phase-07-11-tracks.json` (`assess-p09-mastery`, `assess-p10-mastery`, `assess-p11-mastery`, `assess-dsa-mastery`, `assess-eng-mastery`).
  - **Môi trường chạy kiểm chứng thực tế (Read-only)**: `.\.venv\stabilization-projects\Scripts\python.exe` (Python 3.13, `torch 2.14.0+cpu`, `numpy 2.5.0`, `scikit-learn 1.9.1`). Toàn bộ **42/42** đoạn `runnableCodeExample` đều thực thi thành công và khớp 100% `expectedOutput`.

---

## 1. Tổng hợp Phán quyết Kiểm định (Verdict Summary)

| Batch | Miền kiến thức | Số bài | `APPROVED` | `APPROVED_WITH_MINOR_FIXES` | `MAJOR_REVISION_REQUIRED` | `REJECTED` | Giờ khai báo (`est`) | Giờ thực tế (`real`) | Số lỗi `(Sci / Ped / Ass)` |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Batch 10** | Phase 9: Transformers & VLMs | 8 | 0 | 2 (`p09-01, 08`) | 6 (`p09-02..07`) | 0 | 415m | 435m | `10 / 20 / 14` |
| **Batch 11** | Phase 10: Detection, Seg, SAM & TAO | 6 | 0 | 3 (`p10-01..03`) | 3 (`p10-04..06`) | 0 | 310m | 315m | `3 / 9 / 7` |
| **Batch 12** | Phase 11: ML Research Methodology | 6 | 0 | 2 (`p11-05, 06`) | 4 (`p11-01..04`) | 0 | 310m | 325m | `1 / 10 / 6` |
| **Batch 13** | Track A: DSA (C++ $\to$ Python) | 10 | 0 | 2 (`dsa-01, 03`) | 8 (`dsa-02, 04..10`) | 0 | 420m | 510m | `3 / 16 / 18` |
| **Batch 14** | Track B: Technical English + Readings | 12 | 0 | 6 (`eng-03..06, 09, 11`) | 6 (`eng-01, 02, 07, 08, 10, 12`) | 0 | 290m | 536m | `5 / 25 / 15` |
| **TỔNG** | **Batches 10–14 (`orderIndex` 84..125)** | **42** | **0** | **15 (35.7%)** | **27 (64.3%)** | **0** | **1,745m** | **2,121m** | **`22 / 80 / 60` (162 lỗi)** |

---

## 2. Phát hiện Nghiêm trọng Xuyên suốt (Systemic Findings)

### 2.1. Lỗ hổng Chấm điểm Tự động — Gian lận / Sai Bản chất Khoa học vẫn Đậu 100% (`V3-ACAD-002`)
1. **`ex-p09-05-debug-clip-loss` (`phase-07-11-tracks.json:2555-2567`)**: Cả hai test case chỉ kiểm tra bất biến tương đối (`l_good < l_bad` và `abs(l1 - l2) < 1e-5` với `l_good < 0.05` nhưng `tc-1` chỉ có `assert l_good < l_bad` nếu không chặn biên dưới chặt, hoặc nghiệm hằng nhỏ `torch.tensor(0.0)` ở `tc-2`!), đặc biệt hàm trả hằng `return torch.tensor(0.0)` khiến `0.0 < l_bad`? Kiểm tra kỹ: ở `tc-1` nếu cả `l_good` và `l_bad` đều gọi cùng hàm người học viết `clip_contrastive_loss`, trả hằng `0.0` sẽ bị `0.0 < 0.0` (`False`), nhưng trả `-(img_emb * txt_emb).sum() * 1e-4` (không hề có `softmax`/`cross_entropy`/chiều `txt->img`!) dễ dàng vượt qua cả `tc-1` lẫn `tc-2` vì không có test đối chiếu giá trị số chính xác của Symmetric InfoNCE!
2. **`ex-p09-04-fill-patch-embed` (`line 2327`) & `ex-p09-06-coldstart-cross-attn` (`line 2691`)**: Chỉ `assert out.shape == ...`! Viết `return torch.zeros(B, 5, embed_dim)` hoặc quên hoàn toàn cộng `pos_embed` / quên gọi `MultiheadAttention` đều **ĐẬU 100%**.
3. **`ex-p09-07-debug-lora-freeze` (`line 2799`)**: Không có test chạy `.backward()` kiểm tra gradient khác `0` trên `lora_A` và không kiểm tra `lora_B != 0` khác với base linear! Khởi tạo **cả `A = 0` và `B = 0`** (chính cái bẫy làm chết hoàn toàn gradient LoRA mà bài giảng cảnh báo!) hoặc `return self.base(x)` vẫn **ĐẬU 100%**.
4. **Hàng loạt bài sắp xếp/nhị phân/ngưỡng bị lọt do dữ liệu test đặt sẵn thứ tự hoặc gom tất cả lỗi vào 1 test**:
   - `ex-p10-02-coldstart-panoptic-merge`: Cả `tc-1` và `tc-2` đều truyền `instances` đã sắp sẵn giảm dần theo `score` $\implies$ quên viết `sort` vẫn đậu 100%.
   - `ex-p11-04-coldstart-ablation`: `tc-1` đã xếp sẵn thứ tự giảm dần của `drop` $\implies$ quên `.sort()` vẫn đậu 100%.
   - `ex-p10-06-coldstart-spec-check` & `ex-p11-01-coldstart-paper-audit`: Chỉ có `tc-1` (0 lỗi) và `tc-2` (vi phạm đồng thời cả 3–4 lỗi) $\implies$ kiểm tra 1 điều kiện rồi trả cứng cả danh sách lỗi vẫn đậu 100%.
   - `ex-p11-02-coldstart-rq-validator`: `tc-2` bị **nhiễu biến (confounded)** khi vừa bật `naive_tool_only=True` vừa truyền chuỗi rỗng/ngắn `< 5` ký tự $\implies$ xóa hẳn nhánh kiểm tra `naive_tool_only` hoặc xóa hẳn nhánh kiểm tra độ dài chuỗi đều đậu 100%!
   - `ex-p11-05-coldstart-bootstrap`: Không kiểm tra giá trị số của `(ci_lo, ci_hi)`, nên trả cứng `(d - 0.1, d + 0.1)` không cần chạy bootstrap vẫn đậu 100%.
5. **10/10 bài DSA ở Batch 13 thiếu test kích thước lớn ($N = 10^4$)**: Mọi bài yêu cầu $O(N)$, $O(N \log K)$, $O(\log S)$ chỉ chạy trên mảng `2..8` phần tử, khiến lời giải vét cạn $O(N^2)$ (`x in nums[:i]`, `sum(nums[i:i+k])`, vòng lặp đôi `two_sum`, quét tuyến tính không dùng Binary Search ở `min_batch_capacity`, `sorted()` không dùng `heapq` ở `top_k_frequent`, đánh dấu `visited` muộn ở `shortest_steps`) đều đậu 100%.
6. **Quy luật đáp án lộ liễu trong `content/english/readings.json`**: Cả 14/14 bài đọc (`28` câu đọc hiểu) đều tuân theo quy luật xen kẽ cứng nhắc: mọi tuần lẻ có `correctIndex = (0, 2)` và mọi tuần chẵn có `correctIndex = (3, 1)`.

### 2.2. Hỏng Gợi ý L4–L6: Lỗi Cú pháp Python (`SyntaxError`), Crash Runtime & Văn mẫu Rác (`V3-ACAD-003`)
- **4 gợi ý L5 chứa lỗi cú pháp Python (`SyntaxError` / `IndentationError`)**:
  1. `ex-p11-03-debug-split-audit` (L5, `line 4195`): `base['split_hash'] = ___` bên trong câu `if` và toán tử có dấu cách `> = ___` (`SyntaxError`).
  2. `ex-dsa-02-coldstart-max-subarray-k` (L5, `line 4891`): `win + = ___` (`SyntaxError`).
  3. `ex-dsa-06-coldstart-topk-freq` (L5, `line 5484`): `heap.sort(key = ___` thiếu dấu ngoặc đóng `)` (`SyntaxError`).
  4. `ex-dsa-09-debug-kahn-dir` (L5, `line 5819`) & `ex-dsa-09-coldstart-dijkstra` (`line 5885`): `in_deg[course] + = ___` (`SyntaxError`) kèm thân khối `for`/`if` rỗng (`IndentationError`).
- **1 gợi ý L6 (lời giải mẫu đối chiếu) bị crash ngay khi chạy**:
  - `ex-p11-04-fill-seed` (L6, `line 4331`): gọi `import torch` trong môi trường `PYODIDE_BROWSER` (`ModuleNotFoundError`) và thiếu tham số `torch_mod=None` khiến văng `TypeError` ngay ở `tc-1`!
- **5 bài tập bị dán nhầm văn mẫu dò dòng code C++ vô nghĩa ở L4/L5** (và gắn nhầm `modality: "PREDICT_OUTPUT"` dù không có code):
  - `ex-p09-01-predict-variance` (`lines 1953-1960`), `ex-p11-04-predict-ablation` (`lines 4380-4387`), `ex-dsa-10-predict-coin-greedy` (`lines 5939-5946`), `ex-eng-01-mcq-err-meaning` (`line 6064`), `ex-eng-02-predict-tb` (`lines 6245-6250`).
- **3 gợi ý L5 của bài `FILL_BLANK` đục nhiều lỗ hơn cả `starterCode`**:
  - `ex-p09-04-fill-patch-embed` (9 lỗ vs 3 lỗ gốc), `ex-dsa-05-fill-bsearch` (7 lỗ vs 3 lỗ gốc), `ex-eng-06-fill-loss` (5 lỗ vs 2 lỗ gốc).

### 2.3. Lỗi Cổng Mastery Gate (`assess-*`) & Đồ thị Tiên quyết (`V3-ACAD-004`, `V3-ACAD-006`)
1. **`assess-p09-mastery` câu `p09-q6` (`content/assessments/phase-07-11-tracks.json:296-306`)**: Đề bài yêu cầu sửa hàm `causal_attention_scores(Q, K)`, nhưng `starterCode`, `referenceSolution` và `testCases` lại đặt tên hàm là **`causal_attention_weights(Q, K)`**!
2. **`assess-eng-mastery` câu `eng-q5` (`phase-07-11-tracks.json:747-760`) vs `src/lib/assessments/mastery.ts:42-45, 84-105`**: Đề yêu cầu viết đoạn tóm tắt dự án **bằng tiếng Anh (3–4 câu)**, nhưng `validateRubricSelfReview` chỉ có `REASONING_MARKERS` tiếng Việt và thiếu stopwords tiếng Anh 2 chữ cái (`to, in, on, of, my, is`), làm gãy cơ chế chấm tự luận tiếng Anh.
3. **`assess-p10-mastery` câu `p10-q6`**: Thiếu test bất đối xứng 1 mask rỗng – 1 mask khác rỗng `(0.0, 0.0)`, nên viết nhầm `or` thay vì `and` trong điều kiện cả hai rỗng vẫn đậu 100%.
4. **Nút mồ côi `lesson-dsa-09` (`out-degree = 0`)**: Không có cạnh đi từ `lesson-dsa-09` sang `lesson-dsa-10` hay `assess-dsa-mastery`, cho phép người học mở khóa `assess-dsa-mastery` mà bỏ qua hoàn toàn Kahn Topo Sort & Dijkstra (dù đề thi hỏi trực tiếp ở `dsa-q2` và `dsa-q5`!).
5. **Chuỗi Track B (`lesson-eng-01`..`12`) cô lập hoàn toàn khỏi Phase 1–6 trên `CURRICULUM_GRAPH.json`**, dẫn tới việc người học có thể mở bài đọc lỗi PyTorch CUDA/AMP trước khi học Python cơ bản, đồng thời `lesson-eng-08` (Tuần 8) tham chiếu ngược thời gian tới `lesson-p06-08` (Tuần 12), và `reading-w18` (gắn `week: 18`) trỏ tới `lesson-p09-04` (Tuần 19).

### 2.4. Ngân sách Thời gian 420 phút/tuần & Khối lượng Ẩn của `readings.json` (`V3-ACAD-012`)
- Toàn bộ 12 bài Track B chỉ khai báo `20–25` phút/bài, bỏ quên thời gian làm 2–3 bài tập (có bài code L5) + đọc đoạn tiếng Anh ~100 từ, học 4 từ vựng, làm 2 câu đọc hiểu và viết tóm tắt 2 câu trong `content/english/readings.json` (thực tế mất **42–50 phút/bài** với sinh viên yếu tiếng Anh).
- Khi cộng đúng khối lượng thực này vào `WEEKLY_PLAN.json`, **8/12 tuần đầu (Tuần 3, 5, 6, 7, 8, 9, 10, 11 — vốn đang xếp sát trần `400–415` phút)** và **Tuần 20 (`reading-w20` gắn vào `lesson-p11-01`, đang `400/420` phút)** đều chạm hoặc **vượt trần 420 phút/tuần** (`422–435` phút/tuần).

---

## 3. Phân tích Chi tiết theo Từng Batch & Đối chiếu Tài liệu Gốc

### Batch 10 — Phase 9: Attention, Transformers & VLMs (`lesson-p09-01`..`p09-08`)
- **Điểm mạnh**: Ma trận kích thước `(B, T, D) -> (B, H, T, d_k) -> (B, T, D)` nhất quán với Vaswani et al. (2017); phân biệt rõ Pre-LN vs Post-LN (Xiong et al., 2020); trung thực về điều kiện dữ liệu lớn của ViT (Dosovitskiy et al., 2021) và giới hạn bộ nhớ RTX 4060 8GB cho QLoRA 4-bit NF4 (Dettmers et al., 2023).
- **Các lỗi khoa học/toán học cần sửa bắt buộc ở Phase 3**:
  1. **`lesson-p09-03` (`Multi-Head Attention & Positional Encoding`)**:
     - Đánh đồng **Bất biến hoán vị (Permutation Invariance)** với **Đồng biến hoán vị (Permutation Equivariance)**: Self-Attention không có PE thỏa $\text{Attn}(\pi X) = \pi \text{Attn}(X)$ (*equivariant*), chỉ trở thành *invariant* sau phép gộp toàn cục (như mean pooling).
     - Viết sai vị trí cộng Positional Encoding (Vaswani et al., 2017, Mục 3.5): Sinusoidal và Learned PE chuẩn được cộng vào **biểu diễn đầu vào $X_0 = E + P$** trước tầng đầu tiên, KHÔNG phải cộng riêng vào $Q, K$ (chỉ RoPE/ALiBi mới tác động trực tiếp lên $Q, K$ hoặc ma trận điểm chú ý).
     - Tiêu đề `runnableCodeExample` hứa hẹn cài đặt Sinusoidal PE nhưng trong code hoàn toàn không có.
  2. **`lesson-p09-04` (`Vision Transformer`)**: Lớp `MiniViT` thiếu `nn.LayerNorm(dim)` cuối cùng sau chuỗi Pre-LN Encoder trước khi trích token `[CLS]` vào `head` — lệch với Phương trình (4) $y = \text{LN}(z_L^0)$ của Dosovitskiy et al. (ICLR 2021) và cài đặt chuẩn `timm`/`torchvision`.
  3. **`lesson-p09-02` (`Self-Attention & Causal Masking`)**: Chưa dạy cách tạo và phát sóng **Padding Mask `(B, 1, 1, T_k)`** dù mục tiêu và phần lỗi phổ biến nhắc tới kết hợp Causal + Padding Mask gây `NaN`; cần cảnh báo hằng số `-1e9` gây tràn số (`RuntimeError: value cannot be converted to type at::Half without overflow`, biên `fp16` là `-65504`) khi bật AMP trên RTX 4060 — chuẩn PyTorch phải dùng `float('-inf')` hoặc `torch.finfo(scores.dtype).min`.
  4. **`lesson-p09-05` (`CLIP & Contrastive InfoNCE`)**: `learningObjectivesVi[2]` liệt kê `gradient accumulation` như giải pháp khắc phục trực tiếp giới hạn batch nhỏ của InfoNCE mà không cảnh báo rằng cộng dồn gradient ngây thơ vẫn chỉ đối chiếu $m - 1$ mẫu âm trong micro-batch (muốn mở rộng tập mẫu âm trên 8GB VRAM phải dùng **GradCache**, hàng đợi **MoCo**, hoặc hàm mất mát nhị phân từng cặp **SigLIP**).
  5. **`lesson-p09-01` vs `src/lib/labs/engines.ts`**: Hoạt động ôn tập yêu cầu tắt/bật chia $\sqrt{d_k}$ và đổi $d_k$ trong `lab-13-attention`, nhưng engine của Lab 13 không có hai thanh trượt/nút bật này.
  6. **`lesson-p09-08`**: Ký hiệu $T$ bị dùng chồng chéo cho 3 đại lượng khác nhau (chiều dài chuỗi $T$, chỉ số mô hình thầy $z_T$, và nhiệt độ chưng cất $T$) trong cùng 4 dòng công thức; đơn vị bộ nhớ trộn lẫn `MiB` chia `1024^2` với phép đổi `/ 1000` sang `GB`.
  7. **Thiếu bài tập `L5 COLD_START`** ở 4/8 bài trọng tâm (`p09-03, p09-04, p09-05, p09-07`).

### Batch 11 — Phase 10: Detection, Segmentation, SAM & NVIDIA TAO (`lesson-p10-01`..`p10-06`)
- **Điểm mạnh**: Công thức Box IoU vector hóa, Greedy NMS per-class, phân biệt Semantic/Instance/Panoptic Segmentation (Kirillov et al., CVPR 2019), quan hệ đơn điệu $\text{Dice} = \frac{2\,\text{IoU}}{1 + \text{IoU}}$ kèm giải tích gradient vùng vật thể nhỏ, kiến trúc 3 khối của SAM (Kirillov et al., ICCV 2023 — mã hóa ảnh 1 lần 64x64x256 + giải mã 3 mask đa tỷ lệ cho điểm mơ hồ) và quy trình TAO $\to$ ONNX $\to$ TensorRT trên 8GB VRAM đều chính xác về mặt khoa học.
- **Các lỗi cần sửa ở Phase 3**:
  1. **Liên kết hỏng (`V3-ACAD-013`) & Lệch Runtime (`V3-ACAD-014`)**: `lesson-p10-03` gọi sai ID `lab-15-segmentation-iou-dice` (ID thật trong `engines.ts` là `lab-15-iou-dice`); `lesson-p10-06` gắn nhầm `term-p09-kv-cache`; `lesson-p10-01` và `p10-05` khai báo `LOCAL_RTX4060_GPU` dù chỉ chạy Python thuần/NumPy nhẹ trên CPU.
  2. **Thiếu nội dung hứa trong Mục tiêu & Chiều sâu C++/TensorRT (`V3-ACAD-016`)**: `lesson-p10-01` thiếu bảng công thức chuyển đổi tường minh giữa 3 hệ tọa độ `xyxy` $\leftrightarrow$ COCO `xywh` $\leftrightarrow$ YOLO normalized `cxcywh`; `lesson-p10-04` bị nén (`132` từ `< 140` từ) và bài tập L5 đòi dùng `torch.einsum` chưa từng được dạy; `lesson-p10-05` đặt sai tiêu đề code là `"2-way Cross-Attn"` cho đoạn code chỉ có 1 chiều chú ý và hoàn toàn thiếu bài tập `L5 COLD_START`; `lesson-p10-06` còn mỏng về cơ chế **gộp tầng `Conv + BatchNorm + ReLU`**, **cắt tỉa kênh $L_1$ (Structured Pruning)** và hiệu chuẩn **INT8 KL-divergence calibration** mà ứng viên có gốc C++ ứng tuyển **NVIDIA TAO** rất cần nắm vững.

### Batch 12 — Phase 11: ML Research Methodology (`lesson-p11-01`..`p11-06`)
- **Kiểm chứng Quy tắc Đạo đức Học thuật Tối quan trọng**: Đã đọc kiểm tra từng chữ toàn bộ 6 bài giảng, 13 bài tập và đề thi `assess-p11-mastery` — **XÁC NHẬN 100% chương trình KHÔNG BAO GIỜ tuyên bố "gắn LoRA + đổi bộ dữ liệu mới = tự động thành đóng góp khoa học"**. Ngược lại, `lesson-p11-02`, `ex-p11-02-mcq-contribution`, `ex-p11-02-coldstart-rq-validator` và câu `p11-q1` đều bác bỏ thẳng thắn ngụy biện này!
- **Các lỗi cần sửa ở Phase 3**:
  1. **Sửa gấp 2 lỗi hỏng bài tập nghiêm trọng**: L5 hint dính `SyntaxError` ở `ex-p11-03-debug-split-audit` (`base['split_hash'] = ___`, `> = ___`) kèm thiếu bài tập `L5 COLD_START` cho `lesson-p11-03`; L6 solution của `ex-p11-04-fill-seed` bị crash `ModuleNotFoundError: No module named 'torch'` và `TypeError` trên Pyodide; L4/L5 boilerplate ở `ex-p11-04-predict-ablation`.
  2. **Siết chặt bộ test thực nghiệm**: Tách biến nhiễu trong `ex-p11-02-coldstart-rq-validator`, thêm kiểm tra thứ tự chưa sắp sẵn cho `ex-p11-04-coldstart-ablation`, kiểm tra giá trị số của khoảng tin cậy Bootstrap phân vị ở `ex-p11-05-coldstart-bootstrap` (theo Koehn, EMNLP 2004), bổ sung trích dẫn đầy đủ `Keshav (ACM SIGCOMM CCR, 2007)` ở `lesson-p11-01` và `Geirhos et al. (Nature Machine Intelligence, 2020)` ở `lesson-p11-06`.

### Batch 13 — Track A: Cấu trúc Dữ liệu & Giải thuật cho AI (`lesson-dsa-01`..`dsa-10`)
- **Điểm mạnh & Đính chính Chính xác Báo cáo Sơ bộ Phase 1**:
  - Cầu nối C++ STL $\to$ Python (`std::vector` vs `PyObject**` `list`, `std::string` khả biến vs `str` bất biến, `std::unordered_map` vs `dict`/`Counter`, `std::priority_queue` Max-Heap vs `heapq` Min-Heap, giới hạn ngăn xếp đệ quy `1000` của CPython và lỗi tham chiếu `path.copy()`) được viết rất trúng điểm yếu của sinh viên CNTT năm 3 có nền C++.
  - *Đính chính khách quan nhận định lấy mẫu ở Phase 1*: Qua kiểm tra toàn bộ 10 bài (không lấy mẫu), có **7/10 bài (`dsa-02, 03, 04, 05, 07, 08, 09`) thực tế đã có từ 2–3 bài tập lập trình** (`L4 DEBUG_REPAIR` + `L5 COLD_START`, riêng `dsa-05` có thêm `L3 FILL_BLANK`), chỉ có **3 bài (`dsa-01, 06, 10`) mới có 1 bài code duy nhất**.
- **Các lỗ hổng thực sự cần khắc phục ở Phase 3**:
  1. **7/10 bài giảng bị nén dưới 140 từ (`104–134` từ, `V3-ACAD-010`)** và **bỏ trống kiến thức đã cam kết trong `learningObjectivesVi`**:
     - `lesson-dsa-04`: Tiêu đề code mẫu hứa hẹn `deque` BFS và `Phát hiện chu trình Linked List` nhưng code không có.
     - `lesson-dsa-05`: Pha trộn mô tả đoạn đóng `[lo, hi]` (`hi = mid - 1`) ở định nghĩa với code nửa mở `[lo, hi)` (`while lo < hi: hi = mid`) mà không cảnh báo nguy cơ lặp vô hạn khi ghép nhầm hai mẫu; ngược bậc bài tập `L4 -> L3`.
     - `lesson-dsa-07`: Hứa dạy 4 phép duyệt nhưng bỏ trống hoàn toàn code/quy tắc của Preorder, Inorder (đặc biệt Inorder lặp bằng `stack` vốn bị hỏi ở bài L5) và Postorder.
     - `lesson-dsa-08`: Hứa dạy cài đặt DFS nhưng toàn bộ code mẫu và bài tập chỉ có BFS; gắn nhầm `term-dsa-monotonic-stack`.
     - `lesson-dsa-10`: Hứa dạy `@lru_cache` Top-Down và **LCS 2D** nhưng bài giảng chỉ dạy DP 1D rồi bắt tự viết LCS 2D ở bài L5.
  2. **Sửa 3 gợi ý L5 dính `SyntaxError`/`IndentationError`** (`dsa-02`, `dsa-06`, `dsa-09`), xóa văn mẫu C++ ở `ex-dsa-10-predict-coin-greedy`, nối nút mồ côi **`lesson-dsa-09`** vào `lesson-dsa-10` & `assess-dsa-mastery`, và **thêm test kích thước lớn ($N \approx 10^4$) cho cả 10 bài** để thực sự cưỡng chế độ phức tạp $O(N)$ / $O(N \log K)$ / $O(\log S)$ đúng chuẩn thi tuyển **FPT Software AI Engineer**.

### Batch 14 — Track B: Tiếng Anh Kỹ thuật & Đọc Bài báo AI (`lesson-eng-01`..`eng-12` + `readings.json`)
- **Điểm mạnh**: Lộ trình tăng dần rất hợp lý từ đọc thông báo lỗi Python $\to$ Traceback $\to$ GitHub README/SemVer $\to$ NumPy/Pandas API $\to$ Toán AI $\to$ Đồ thị Loss $\to$ Scikit-learn Data Leakage $\to$ Model Cards $\to$ Lỗi PyTorch/CUDA/AMP $\to$ Phân tích 4 nhịp Abstract bài báo ViT $\to$ Trình bày dự án phỏng vấn 45 giây theo khung P-A-T-R.
- **Các lỗi cần sửa ở Phase 3**:
  1. **Tương thích Windows 11 & Sắc thái Thuật ngữ**:
     - `lesson-eng-02` & `ex-eng-02-coldstart-tb-filter`: Chỉ lọc `'lib/python'` kiểu Linux, bỏ lọt hoàn toàn đường dẫn thư viện chuẩn `...\Python313\Lib\...` trên **Windows 11**.
     - `lesson-eng-04`: Nhắc `SettingWithCopyWarning` cũ mà chưa cập nhật hành vi Copy-on-Write / `ChainedAssignmentError` trên Pandas 3.0+.
     - `lesson-eng-05`: Đóng khung quá cứng từ `normalize` chỉ có nghĩa đưa về độ dài 1 (cần mở rộng nghĩa trong `BatchNorm`/`LayerNorm`/`transforms.Normalize`).
     - `lesson-eng-10`: Cần cập nhật PyTorch 2.6+ đã bật mặc định `weights_only=True` trong `torch.load`, bổ sung giải thích đầy đủ 4 bước `scale -> unscale_ -> step -> update` của `GradScaler` (`121` từ `< 140` từ), và sửa lỗ hổng `audit_torch_load` chấp nhận nhầm `map_location='cuda:0'` trên máy CPU.
     - `lesson-eng-07` (`128` từ) & `lesson-eng-08`: Bổ sung các thuật ngữ bị bỏ sót so với mục tiêu (`estimator/transformer/imputation/target encoding` ở `eng-07`; `p50/p95 latency` & `calibration` ở `eng-08`); xóa tham chiếu vượt thời gian tới `lesson-p06-08` ở Tuần 8.
     - `lesson-eng-12` & `ex-eng-12-coldstart-pitch-linter`: Sửa lỗi đối chiếu chuỗi con không có ranh giới từ khiến `'sample'` khớp `'amp'`, `'problems'` khớp `'ms'`, `'various'` khớp `'iou'`.
  2. **Sửa gấp bộ chấm tự luận tiếng Anh `validateRubricSelfReview` (`src/lib/assessments/mastery.ts`)** cho câu `eng-q5` của `assess-eng-mastery` (`V3-ACAD-006`), sửa văn mẫu L4/L5 hỏng ở `eng-01`/`eng-02` (`V3-ACAD-003`), xáo trộn đáp án trong `content/english/readings.json`, gắn các cạnh tiên quyết chéo từ Phase 1–6 sang Track B, và **hạch toán minh bạch `42–50` phút/bài (bao gồm `readings.json`)** để điều chỉnh lại 8 tuần đang vượt trần `420` phút/tuần.

---

## 4. Danh mục Tài liệu Tham khảo Học thuật & Kỹ thuật Đã Đối chiếu

1. Vaswani, A. et al. (2017). *Attention Is All You Need*. Advances in Neural Information Processing Systems (NeurIPS 2017). `arXiv:1706.03762`.
2. Xiong, R. et al. (2020). *On Layer Normalization in the Transformer Architecture*. International Conference on Machine Learning (ICML 2020). `arXiv:2002.04745`.
3. Dosovitskiy, A. et al. (2021). *An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale*. International Conference on Learning Representations (ICLR 2021). `arXiv:2010.11929`.
4. Radford, A. et al. (2021). *Learning Transferable Visual Models From Natural Language Supervision (CLIP)*. ICML 2021. `arXiv:2103.00020`.
5. Hu, E. J. et al. (2022). *LoRA: Low-Rank Adaptation of Large Language Models*. ICLR 2022. `arXiv:2106.09685`.
6. Dettmers, T. et al. (2023). *QLoRA: Efficient Finetuning of Quantized LLMs*. NeurIPS 2023. `arXiv:2305.14314`.
7. Li, J. et al. (2023). *BLIP-2: Bootstrapping Language-Image Pre-training with Frozen Image Encoders and Large Language Models*. ICML 2023. `arXiv:2301.12597`.
8. Liu, H. et al. (2023). *Visual Instruction Tuning (LLaVA)*. NeurIPS 2023. `arXiv:2304.08485`.
9. Kirillov, A. et al. (2019). *Panoptic Segmentation*. IEEE/CVF CVPR 2019. `arXiv:1801.00868`.
10. Cheng, B. et al. (2021). *Boundary IoU: Improving Object-Centric Image Segmentation Evaluation*. IEEE/CVF CVPR 2021. `arXiv:2103.16562`.
11. Cheng, B. et al. (2022). *Masked-attention Mask Transformer for Universal Image Segmentation (Mask2Former)*. IEEE/CVF CVPR 2022. `arXiv:2112.01527`.
12. Kirillov, A. et al. (2023). *Segment Anything (SAM)*. IEEE/CVF ICCV 2023. `arXiv:2304.02643`.
13. Keshav, S. (2007). *How to Read a Paper*. ACM SIGCOMM Computer Communication Review, 37(3), 83–84.
14. Koehn, P. (2004). *Statistical Significance Tests for Machine Translation Evaluation*. EMNLP 2004, pp. 388–395.
15. Geirhos, R. et al. (2020). *Shortcut Learning in Deep Neural Networks*. Nature Machine Intelligence, 2, 665–673. `arXiv:2004.07780`.
16. Mitchell, M. et al. (2019). *Model Cards for Model Reporting*. ACM Conference on Fairness, Accountability, and Transparency (FAT* 2019). `arXiv:1810.03993`.
17. Morin, P. *Open Data Structures (in Python / Pseudocode)*, CC-BY (`opendatastructures.org`), cùng Tài liệu Kỹ thuật Chính thức của **Python 3.13 Standard Library** (`collections`, `heapq`, `bisect`, `functools`, PEP 3134/3102/570), **PyTorch 2.x Documentation** (`torch.nn.MultiheadAttention`, `torch.amp`, Serialization `weights_only`), **Hugging Face `transformers` & `peft` Docs**, **Scikit-learn User Guide (Sections 3.1 & 10.2)**, và **NVIDIA TAO Toolkit & TensorRT Developer Guide**.
