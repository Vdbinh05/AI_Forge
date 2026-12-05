# Báo cáo Nhật ký Học thử Chi tiết Giai đoạn 5 — Kịch bản A đến F (`USER_SCENARIOS_B_TO_F`)

> [!IMPORTANT]
> **Tuyên bố Minh bạch Bắt buộc (Mandatory Simulation Disclaimer)**: Toàn bộ hành trình học thử 6 kịch bản (`Scenarios A–F`), các lần thử sai, tự sửa lỗi và kiểm tra giao diện Desktop (`1440x900`) + Mobile (`390x844`) dưới đây là **phiên mô phỏng người học bằng AI (`AI-simulated learner session`)** do `AGENT 4 — USER (user-learner)` thực hiện trực tiếp trên trình duyệt Chromium tại `http://127.0.0.1:3000`. Báo cáo này **KHÔNG PHẢI** là bằng chứng thực nghiệm trên người học thật (`NOT empirical human-subject evidence`). Tuyệt đối không đọc bất kỳ tệp nào trong `src/**`, `tests/**`, `scripts/**`, `content/exercises/**`, `content/assessments/**` hoặc `projects/*/reference/**`.

---

## 1. Kịch bản A — Phục hồi Python, 6 Chế độ Học tập & Bài tập Biến thể (`lesson-p01-04`)

- **Nội dung đã trải nghiệm**: Học bài `lesson-p01-04` (*Vòng lặp `for`/`while`, `range`, `enumerate` & `zip`*), chuyển đổi qua lại giữa 6 nút chế độ học (`Đầy đủ`, `1. Học lý thuyết & Trace`, `2. Thực hành có hướng dẫn`, `3. Tự luyện độc lập`, cùng lối tắt sang `4. Ôn tập SM-2`, `5. Thi kiểm tra`, `6. Dự án thực chiến`).
- **Tương tác & Thử sai tự nhiên của sinh viên C++**:
  1. Bật chế độ **`3. Tự luyện độc lập (Khóa gợi ý đầu)`**: Xác nhận phần lý thuyết tự ẩn đi và nút gợi ý trên bài `COLD_START` `find_convergence_epoch` bị khóa kèm thông báo: *"Gợi ý L1–L4 tạm khóa cho tới khi bạn tự suy nghĩ, viết code và bấm Chạy code tối thiểu 1 lần"* ([p5_01_independent_mode_hint_shield.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_01_independent_mode_hint_shield.png)).
  2. Thử viết theo thói quen đánh chỉ số từ `0` của C++ (`for idx, loss in enumerate(val_losses):` quên `start=1`): Hệ thống chấm `1/3 test case đạt`, hiện rõ diff: `AssertionError: Nhận được 3 != kỳ vọng 4 [kiểm tra: find_convergence_epoch([0.85, -1.0, 0.45, 0.28, 0.20], 0.30) == 4]`, đồng thời **mở khóa ngay nút `Mở gợi ý cấp L1`** (`hintUnlockedAfter1stRun = true`).
  3. Tự thêm `start=1`, giải đúng câu dự đoán `range(6, 1, -2)` (`[6, 4, 2] 2`) và giải thêm bài biến thể `enumerate(start=1) + continue` (`1:10|3:20`).
- **Ma sát mới phát hiện (`USR-P5-02` — Mức Trung bình)**:
  - Khi đang ở chế độ `3. Tự luyện độc lập`, giao diện lọc ẩn bài `FILL_BLANK` (`ex-p01-04-zip-enumerate`), chỉ hiện `2 bài cốt lõi + 1 biến thể`. Do đó dù giải sạch 100% bài hiện trên màn hình, thanh trạng thái bên phải vẫn kẹt ở **`Hiện tại: LEARNING · Bài bắt buộc đạt: 2/3 · Độc lập: 3/3`** — sinh viên buộc phải bấm quay lại chế độ `Đầy đủ (Mặc định)` mới thấy bài `format_ranked` bị ẩn để hoàn tất `3/3 PRACTICED` (và khi giải cả biến thể, bộ đếm hiện `Độc lập: 4/3` có tử số lớn hơn mẫu số hơi lạ mắt).

---

## 2. Kịch bản B — Toán học cho AI (`lesson-p03-03`, `lesson-p03-10` & `lab-01-vector-cosine`)

- **Nội dung đã trải nghiệm**:
  - Học `lesson-p03-03` (*Dot Product, Chuẩn L1/L2 & Độ tương đồng Cosine*) + mở `/labs/lab-01-vector-cosine` kiểm chứng trực quan cặp vector `[3, 4]` và `[4, 3]` (`Dot = 24`, `||A|| = ||B|| = 5`, `cos = 0.9600`).
  - Học `lesson-p03-10` (*Hàm mất mát MSE, BCE, CE & Fused Log-Sum-Exp*).
- **Đánh giá độ dễ hiểu với sinh viên yếu Toán AI**:
  - Chứng minh 1 dòng $\|\hat{a} - \hat{b}\|_2^2 = 2 - 2\cos\theta$ trên mặt cầu đơn vị giải thích cực kỳ thuyết phục vì sao chuẩn hóa L2 giúp `IndexFlatL2` và `IndexFlatIP` xếp hạng giống hệt nhau.
  - Ở `lesson-p03-10`, ví dụ đối chiếu cụ thể `logits = [-1000, 0]` (nhãn đúng `y = 0`) cho thấy vì sao tính tách rời `log(clip(softmax(z)))` bị kẹt trần `27.63` mất sạch đạo hàm, còn công thức gộp **Fused Log-Sum-Exp** ra đúng `1000.0` — lần đầu tiên tôi hiểu thật sự vì sao `torch.nn.CrossEntropyLoss` bắt truyền logits thô chứ không truyền xác suất!
- **Thử sai & Tự giải không mở `L6`**:
  - Ở bài `l2_normalize_rows(X)` (`lesson-p03-03`), thử viết lỗi kinh điển của người mới học NumPy: `norms = np.linalg.norm(X, axis=1); return X / norms` (**quên `keepdims=True`**). Test báo trượt `0/2` ngay lập tức. Nhớ lại cảnh báo `axis=1, keepdims=True` trong bài, tự sửa kèm `np.where(norms == 0.0, ...)` cho hàng zero -> đạt **`PRACTICED · Bài bắt buộc đạt: 2/2 · Độc lập: 2/2`** (0 gợi ý).
  - Ở `lesson-p03-10`, tự giải cả `softmax_1d` (`z - np.max(z)`) lẫn `binary_cross_entropy` (`np.clip(..., eps, 1 - eps)`) không mở gợi ý nào -> đạt **`PRACTICED · 2/2 · Độc lập: 2/2`**.

---

## 3. Kịch bản C — Học máy Cổ điển, Data Leakage & Dữ liệu Lệch (`lesson-p04-01`, `lesson-p04-08`)

- **Nội dung đã trải nghiệm**: Học `lesson-p04-01` (*Train/Val/Test Split, Cross-Validation & Chống Data Leakage*) và `lesson-p04-08` (*Precision, Recall, F1, ROC-AUC vs PR-AUC*).
- **Thử sai & Kiểm chứng bộ chấm**:
  - Ở bài `fit_transform_split(X_train, X_val)` (`lesson-p04-01`), cố tình mắc lỗi **Data Leakage** thường gặp: chuẩn hóa `X_val` bằng chính `X_val.mean(axis=0)` và `X_val.std(axis=0)` thay vì thống kê của `X_train`. Bộ test bắt trượt ngay `0/2` với biểu thức kiểm tra rõ: `AssertionError: Điều kiện không thỏa: abs(va_s[0, 0] - (30.0 / np.std([10.0, 20.0, 30.0]))) < 1e-6` và test ẩn nhắc *"Không rò rỉ từ outlier X_val và an toàn cột hằng số"*.
  - Sau khi sửa lại dùng chung `mean`, `safe_std` của `X_train` và viết hàm `find_leaked_groups` bằng phép giao tập hợp `sorted(set(train_groups) & set(eval_groups))` (kèm `raise ValueError` khi rỗng), bài đạt **`PRACTICED · 3/3 · Độc lập: 3/3`**.
- **Tự giải thích lại bằng lời của sinh viên (không nhìn tài liệu)**:
  > *"Trên tập dữ liệu lệch (ví dụ 99% ảnh bình thường, 1% ảnh lỗi mạch), hàm `.score()` mặc định của `scikit-learn` chỉ tính Accuracy nên một mô hình lười đoán toàn bộ là 'bình thường' vẫn đạt 99% trong khi bỏ sót sạch 100% ca lỗi (`Recall = 0`, `F1 = 0`). Thậm chí ROC-AUC vẫn có thể cao ảo vì mẫu số `FPR = FP / (FP + TN)` được gánh bởi lượng `TN` khổng lồ (9.890 mẫu âm làm 100 báo giả trông chỉ như 1%). Vì vậy phải dùng **Precision / Recall / F1** (hoặc **Macro-F1** cho đa lớp) và **PR-AUC (Average Precision)** để phạt thẳng vào tỷ lệ báo giả trên lớp hiếm; đồng thời mọi bước `StandardScaler` / `SimpleImputer` bắt buộc bọc trong `Pipeline` để `.fit()` chỉ học từ phần train của từng fold."*

---

## 4. Kịch bản D — Thị giác Máy tính, Project Studio & Kiểm tra Mobile `390x844` (`lesson-p06-03`, `lab-09-conv2d`, `proj-1`)

- **Nội dung đã trải nghiệm**:
  - Học `lesson-p06-03` (*Phép tích chập 2D, Kernel, Padding & Stride*): Cảnh báo `np.pad(x, 1)` trên mảng 3D `(C, H, W)` vô tình đệm thêm cả trục kênh `C` (`3 -> 5` kênh) và lời khuyên test trên ảnh chữ nhật $H \neq W$ rất thực chiến. Tự giải đạt **`PRACTICED · 2/2 · Độc lập: 2/2`** (`conv2d_2d` với cửa sổ trượt `i * stride`).
  - Mở `/labs/lab-09-conv2d`: Tương tác trực quan với ảnh 5x5 có biên dọc `10 -> 90`, đổi `edge` / `blur` / `sharpen`, `Padding` và `Stride` rất dễ hiểu.
  - Mở `/projects/proj-1-image-classifier`: Cấu trúc 4 tab (*Kiến trúc, Dữ liệu & Phần cứng*, *Mốc & Rubric (0/3)*, *Starter vs Reference (4 file)*, *Benchmark, README, Git & Phỏng vấn*) cực kỳ rõ ràng cho phần cứng laptop **RTX 4060 8GB VRAM / 16GB RAM** (`num_workers=0..2` trên Windows 11 tránh tràn RAM, `AMP fp16`, kèm fallback `--device cpu` 3 giây không cần mạng).
  - **Thử dán kết quả giả mạo**: Dán chuỗi `"Ran 10 tests in 0.01s\n\nOK"` vào ô biên lai dự án -> Hệ thống chặn hoàn toàn, yêu cầu hoàn thành đủ `0/3` mốc kiểm chứng và chạy lệnh `npm run verify:project -- proj-1-image-classifier` để sinh biên lai ký số `AIFORGE-PROJECT-RECEIPT-V1:...`.
- **Kiểm tra Giao diện Di động (`390x844` — [p5_05_mobile_390x844_lesson_p06_03.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_05_mobile_390x844_lesson_p06_03.png))**:
  - Kiểm tra thực tế 5 trang (`/dashboard`, `/learn/lesson-p06-03`, `/labs/lab-09-conv2d`, `/projects`, `/roadmap`) ở kích thước `390x844`: **`overflowPx = 0` trên cả 5/5 trang** (`docScrollWidth = 390`). Menu trái tự thu gọn vào nút hamburger (`Mở trình đơn điều hướng`), thanh tìm kiếm thu vào nút kính lúp, các nút chế độ học xuống dòng gọn gàng không bị tràn ngang.

---

## 5. Kịch bản E — Hướng nghiệp FPT AI: FAISS, Visual Retrieval & Grounded RAG (`lesson-p07-05`, `p07-08`, `p08-03`)

- **Điểm mạnh thực chiến**:
  - `lesson-p07-05` giải quyết đúng chỗ sinh viên Windows 11 hay vấp nhất: giải thích rõ `faiss-gpu` không có wheel `pip` gốc trên Windows (dùng `faiss-cpu` trong `.venv`), kèm 4 hợp đồng dữ liệu C++ của FAISS (`np.float32`, `C_CONTIGUOUS`, `normalize_L2` in-place trả `None`, và `.train()` trước `.add()` cho `IndexIVFFlat`). Bài tập cục bộ hướng dẫn rõ lệnh `npm run verify:exercise -- ex-p07-05-coldstart-faiss-ivf solution.py` kèm đối chiếu SHA-256.
  - `lesson-p07-08` tách bạch rất sáng sủa `HitRate@K` vs `Recall@K` (qua ví dụ tìm 4 chùm chìa khóa), khử trùng `dict.fromkeys`, loại bỏ `self-match` (`p != qid`) và đo độ trễ đuôi `p95` bằng `time.perf_counter()`. Tự giải bài `eval_image_to_image` đạt **`PRACTICED · 2/2 · Độc lập: 2/2`**.
  - `lesson-p08-03` nêu đầy đủ công thức **Okapi BM25** ($k_1, b$, IDF), **Reciprocal Rank Fusion (RRF)** và lý do dùng kiến trúc 2 tầng (BM25 + Bi-Encoder -> Cross-Encoder Reranker).
- **Lỗi hiển thị phát hiện trực tiếp trên màn hình (`USR-P5-01` — Mức Trung bình)**:
  - Trên trang `/learn/lesson-p07-08`, tại mục `1. Phân biệt nghiêm ngặt HitRate@K vs Recall@K & Quy tắc khử trùng lặp` ([p5_04_p07_08_table_pipe_bug.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_04_p07_08_table_pipe_bug.png)), bảng Markdown 4 cột chứa ký hiệu trị tuyệt đối/lực lượng tập hợp `|\text{TopK} \cap G_q|` và `|G_q|` **chưa escape dấu gạch đứng `|`**! Trình phân tích bảng Markdown cắt đôi công thức toán tại mỗi dấu `|`, làm hiện mã LaTeX sống (`$\mathbb{I}(`, `$\frac{`, `> 0)$`) và đẩy mất hoàn toàn nội dung tiếng Việt của hai cột *Ý nghĩa thực tế* và *Bẫy triển khai phổ biến*.

---

## 6. Kịch bản F — Hướng NVIDIA / Qualcomm: Attention, Lab 13, Segmentation, Nghiên cứu, Kho 542 Bài & Lộ trình 22 Tuần

- **Attention, Equivariance & Lab 13 (`lesson-p09-01`, `p09-03`, `/labs/lab-13-attention`)**:
  - `lesson-p09-01` chứng minh từ gốc $\text{Var}(q \cdot k) = d_k$ và ma trận Jacobian của Softmax; tự cài đặt `sdpa_numpy` (dùng `np.swapaxes(K, -2, -1)` như bài dạy để an toàn cho cả tensor nhiều chiều) đạt **`PRACTICED · 2/2 · Độc lập: 2/2`**.
  - `lesson-p09-03` giải thích xuất sắc lỗi kinh điển `.view(B, h, T, d_k)` dưới góc nhìn **bộ nhớ tuyến tính row-major của C++** (`stride = (T*D, D, 1)`), phân biệt chuẩn **Đẳng biến hoán vị (`Equivariance`)** vs **Bất biến (`Invariance`)**, và đặt Sinusoidal PE đúng vào đầu vào $X_0 = E + P$.
  - Trên `/labs/lab-13-attention` ([p5_02_lab13_attention_sqrt_dk.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_02_lab13_attention_sqrt_dk.png)): Khi để `d_k = 8`, `Query = 1.5` và **bỏ tích ô `Chia cho √d_k`**, trọng số Softmax cực đại vọt ngay từ `0.6821` lên **`0.9503`** kèm cảnh báo trực tiếp *"Đang TẮT chia √d_k: tích vô hướng tăng theo d_k=8 gây bão hòa Softmax!"* — cực kỳ trực quan!
- **Segmentation & Phương pháp Nghiên cứu (`lesson-p10-03`, `lesson-p11-02`)**:
  - `lesson-p10-03` chứng minh $\text{Dice} = \frac{2\,\text{IoU}}{1 + \text{IoU}}$, quy ước rõ ca biên hai mặt nạ cùng rỗng trả `1.0` (một bên rỗng trả `0.0`), và giải thích trực quan Boundary IoU.
  - `lesson-p11-02` bác bỏ thẳng thắn ngụy biện *"chạy LoRA mặc định trên tập dữ liệu mới = đóng góp nghiên cứu khoa học"*, rèn 4 trụ cột của Giả thuyết có thể bác bỏ (Popper) vừa sức laptop RTX 4060 8GB.
- **Kho 542 bài đọc gốc (`/resources`), Career Center (`/career`) & Ngân sách 22 tuần (`/roadmap`)**:
  - `/resources?tab=reference&q=transformer` ([p5_03_resources_542_reference_search.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_03_resources_542_reference_search.png)): Tìm xuyên suốt toàn bộ **542 bài** (trả về `38 bài khớp`), hiển thị trọn vẹn **23 mục nội dung không bị cắt bớt** kèm nhãn trung thực `ORIGINAL_ENGLISH · UNREVIEWED_IMPORT · 0 HUMAN_REVIEWED` và ghi rõ không tính vào trần 420 phút/tuần.
  - `/career`: Phân tách trung thực `VERIFIED_MANDATORY`, `VERIFIED_PREFERRED`, `HISTORICAL`, `INFERRED_PREPARATION` và `UNKNOWN_UNVERIFIED` cho cả FPT Landmark72, NVIDIA TAO và Qualcomm Residency (không hứa hẹn ảo).
  - `/roadmap`: Toàn bộ **22 tuần** đều giữ nghiêm kỷ luật **`<= 420 phút/tuần`** (`340` đến `420 phút/tuần`, luôn dành sẵn `30–65 phút` ôn tập mỗi tuần; 12 tuần đầu `4.600 phút <= 5.040 phút`).
- **Hai điểm ma sát nhỏ ghi nhận thêm ở Kịch bản F**:
  - **`USR-P5-03` (Thấp - Trung bình — Sơ đồ Mermaid hiện dạng code thô ở Phase 9–11 & Reference)**: Ở `lesson-p09-01`, `p09-03`, `p10-03`, `p11-02` và bài đọc `/resources`, hộp `Sơ đồ luồng kiến trúc (Mermaid Flow Specification)` hiển thị mã nguồn Mermaid thô (`flowchart LR ... --> ...`) thay vì hình vẽ SVG trực quan hoặc sơ đồ mũi tên tiếng Việt dễ đọc như ở Phase 0–8.
  - **`USR-P5-04` (Thấp — Dính liền nhãn mã kỹ thuật ở `/career` & sót chữ `AI Forge V2`)**: Ở bảng `/career`, dòng `Còn thiếu:` đặt các badge mã kỹ thuật sát nhau (`assess-diag-00assess-p01-mastery...`) và dòng mô tả đầu trang `/career` vẫn ghi `AI Forge V2`.
