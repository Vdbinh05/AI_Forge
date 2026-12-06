# Báo Cáo Kiểm Định Học Thuật Đối Kháng — Milestones 3, 4, 5 & 7 (`PROFESSOR_M4_M5_M7_REVIEW.md`)

- **Vai trò**: `Professor (Academic Examiner — Milestones 3, 4, 5 & 7 Audit)`
- **Workspace**: `e:\AI_Forge` (Branch `codex/ai-forge-workspace-ux`, base `185ee89` + uncommitted M2/M3 edits)
- **Thời điểm**: `2026-12-06T16:00:00+07:00`
- **Phương pháp**: Đọc đối chiếu trực tiếp mã nguồn (`src/**`), học liệu (`content/**`), dự án (`projects/**`), và thực thi kiểm chứng bằng `.venv\Scripts\python.exe` (`Python 3.13` + `torch 2.15.0+cpu`) & `node scripts/validate-content/validate.mjs`. Không sao chép kết luận hoặc điểm số của reviewer trước.

---

## Phần A — Milestone 3: Kết Quả Kiểm Chứng Các Bản Sửa & 71 Bài `APPROVED_WITH_MINOR_FIXES`

### 1. Kiểm Chứng Nội Dung Sửa Đổi Trọng Tâm
1. **`lesson-p05-05.json` & `ex-p05-05-coldstart-adamw-cosine` (`content/exercises/phase-03-06.json:6300-6374`)**:
   - **Đạt**: Đã thêm bài `L5 COLD_START` `ex-p05-05-coldstart-adamw-cosine` và liên kết vào `independentPracticeExerciseIds` + `masteryGateRuleVi`. Kiểm chứng thực thi bằng `.venv\Scripts\python.exe` cho thấy `referenceSolution` đạt `3/3` test cases (bao gồm `tc-3` dùng `unittest.mock.patch` kiểm tra thứ tự `AdamW.step()` trước `CosineAnnealingLR.step()` và không sinh `UserWarning`), và cả `2/2` `negativeMutants` đều bị đánh trượt (`KILLED`).
   - **ĐÃ SỬA & XÁC MINH (`workedExampleMarkdownVi`)**: Builder đã viết lại `content/lessons/phase-05/lesson-p05-05.json:30` giải thích chính xác loss khởi tạo `76.2168` (đã xác minh bằng PyTorch `seed=42`), vì sao `SGD(lr=0.002)` hạ xuống `0.5253` trong 4 bước còn `AdamW(lr=0.05)` chuẩn hóa bước ±0.05 bị overshoot nên còn `41.1307`, minh họa trực tiếp lý do AdamW cần `lr` nhỏ (`1e-4..1e-3`).
   - **Còn tồn đọng (`LOW` — giữ `APPROVED_WITH_MINOR_FIXES`)**: `ex-p05-05-debug-scheduler` mới có `2` test cases; `ex-p05-05-mcq-adamw` chạy `PYODIDE_BROWSER`.
     - `hints[4].contentVi` (L5) dùng single-backtick `` `python ... ` `` thay vì fenced code block ```` ```python ```` (lỗi hệ thống, phân tích ở M5).
2. **`lesson-p05-10.json` & `ex-p05-10-coldstart-grad-clip-sanity` (`content/exercises/phase-03-06.json:6376-6450`)**:
   - **Đạt**: Bài `L5 COLD_START` `ex-p05-10-coldstart-grad-clip-sanity` khóa đủ 3 nguồn ngẫu nhiên (`random`, `np`, `torch`), gọi `clip_grad_norm_` đúng vị trí giữa `backward()` và `opt.step()`, `referenceSolution` qua `3/3` test cases (bao gồm `tc-3` mock `clip_grad_norm_` vs `AdamW.step`), và `2/2` `negativeMutants` bị `KILLED`.
   - **Còn tồn đọng (`LOW`)**: `ex-p05-10-debug-targets` mới có `2` test cases; `hints[4].contentVi` dùng `` `python `` đơn. Giữ `APPROVED_WITH_MINOR_FIXES`.
3. **`lesson-p01-03.json` & `ex-p01-03-coldstart-grade` (`content/exercises/phase-01-vertical.json:771`)**:
   - **Đã sửa hoàn chỉnh & nâng lên `APPROVED`**: `lesson-p01-03.json:27` đã bổ sung cảnh báo `abs_tol=0.0` mặc định khiến `math.isclose(1e-12, 0.0)` luôn trả `False`, đồng thời giải thích Type Hints; `ex-p01-03-coldstart-grade` đã thêm ghi chú chuyển tiếp `: float` / `-> bool`. Chênh lệch thời lượng `+6` phút (`35m` vs `41m`) nằm trong chuẩn `+5..+7m` của các bài `APPROVED` hiện có (`p01-01`, `dsa-01`, `eng-07`).
4. **18 bài tập được tăng cường lên 3 test cases**:
   - Kiểm chứng thực thi Python trực tiếp toàn bộ `18/18` bài tập: `referenceSolution` đạt `3/3` và toàn bộ `negativeMutants` đều bị `KILLED`.
   - **Đã sửa & xác minh (`ex-p02-06-tabular-groupby`)**: Builder đã thay thế `negativeMutants[1]` trùng lặp bằng mutant lỗi riêng (`counts[r['label']]`, bỏ qua `split`); quét toàn bộ 317 bài tập ghi nhận `0` mutant trùng lặp và cả `2/2` mutant của `ex-p02-06-tabular-groupby` đều bị `KILLED`.
   - Kết quả cập nhật `docs/v3/LESSON_AUDIT_MATRIX.json` (chỉ nâng cấp bài thực sự sạch hoàn toàn, không nâng hàng loạt): **6 bài** nâng từ `APPROVED_WITH_MINOR_FIXES` lên **`APPROVED`** (`lesson-p01-02`, `lesson-p01-03`, `lesson-p02-04`, `lesson-p05-02`, `lesson-p07-07`, `lesson-eng-11`); **65 bài** giữ **`APPROVED_WITH_MINOR_FIXES`** (`summary`: `60 APPROVED / 65 APPROVED_WITH_MINOR_FIXES`, điểm TB `96.33/100`). Sổ theo dõi đầy đủ 71/71 bài với đủ 9 trường tại `docs/v3/reviews/MINOR_FIXES_71_TRACKING.md`.
5. **Sửa lỗi bảng Markdown + pipe LaTeX/code (`lesson-p07-08.json` & `lesson-eng-05.json`)**:
   - `lesson-p07-08.json:30`: Đã thay toàn bộ `|...|` trong công thức toán bảng bằng `\lvert ... \rvert` — bảo toàn chính xác ý nghĩa toán học tập hợp $|G_q|$, $|\text{TopK} \cap G_q|$ và không làm vỡ cột `remark-gfm`.
   - `lesson-eng-05.json:28`: Đã escape `` (`\|`) `` trong bảng Markdown — giữ nguyên nghĩa ký hiệu xác suất có điều kiện $P(A \mid B)$ và không cắt cột.
6. **`projects/research-extension/reference/run_ablation.py` (Thiết kế giai thừa $2 \times 2$)**:
   - **Đúng về mặt cấu trúc & quy ước dấu**: Có đủ 4 nhánh `global_pool_fp32_shortcut_prone`, `global_pool_int8_quant`, `spatial_focus_l2norm_fp32`, `spatial_focus_l2norm_int8_quant`, giữ nguyên các khóa top-level cũ, bổ sung `factorial_2x2.arms` & `factorial_2x2.effects`, tuân thủ quy ước `paired_seed_delta(baseline, variant) = variant - baseline`.
   - **Hạn chế phương pháp luận phát hiện khi chạy thực nghiệm thật**:
     - Khi chạy `run_multi_seed_ablation()` trên 5 seeds `(7, 21, 42, 77, 99)`, tín hiệu tổng hợp $3 \times 8 \times 8$ quá tách biệt tuyến tính dẫn tới **độ lệch chuẩn liên seed bằng đúng `0.0`** trên cả 4 nhánh (`baseline=0.5 ± 0.0`, `spatial_focus_fp32=1.0 ± 0.0`, `spatial_focus_int8=1.0 ± 0.0`, Bootstrap 95% CI suy biến thành `[1.0, 1.0]`), và **hiệu ứng lượng tử hóa INT8 bằng `0.0000` ở cả hai nhánh** — sinh viên không quan sát được sự đánh đổi thực tế (variance giữa seed hoặc sai số lượng tử hóa).
     - Tỷ lệ nén `quantization_memory_compression_x = 4.0` chỉ tính `fp32_bytes / int8_bytes` cho 6 trọng số (`24B / 6B`), bỏ qua chi phí lưu `scale` FP32 (`4B`) và `bias` (`4B`) (thực tế trên vector 6 chiều sẽ là `28B -> 14B = 2.0x`).
     - **Đã cập nhật kiểm thử (`test_research_tools.py:83-135`)**: Tester đã bổ sung đầy đủ assertion cho cả 4 nhánh `factorial_2x2.arms` và các hiệu ứng `factorial_2x2.effects` (kiểm chứng quy ước dấu `variant - baseline`). Đã chạy xác minh: `reference` PASS `4/4` (`0.268s`), `starter` ERROR `3/4` (`NotImplementedError`).

---

## Phần B — Milestone 4: Phản Biện Học Thuật Chéo 7 Lĩnh Vực (§10) & Tính Trung Thực Nguồn

| Lĩnh vực (§10) | Tệp kiểm chứng tiêu biểu | Đánh giá thực chất & Phản chứng |
|---|---|---|
| **1. Python & Programming** | `lesson-p01-02.json`, `lesson-p01-03.json`, `lesson-p02-04.json`, `lesson-dsa-10.json` | Cầu nối C++ -> Python chính xác (`-5 // 2 == -3`, `isinstance(True, int) == True`, `[[0]*n]*m` aliasing, `math.isclose` `abs_tol=0.0`). |
| **2. Mathematics for ML** | `lesson-p03-04.json`, `lesson-p03-10.json`, `src/lib/labs/engines.ts:535-832` | Chuẩn phổ `ord=2` ($\sigma_{k+1}=4.0$) vs Frobenius ($\sqrt{4^2+3^2}=5.0$) trên `diag(5,4,3)` chuẩn xác; Fused Log-Sum-Exp chịu được `[-1000, 0] -> 1000.0` chính xác. `engines.ts` Lab 6 dùng Gaussian elimination có partial pivoting + Tikhonov `1e-10` bảo vệ không phụ thuộc bias `XtX[0][0]`, toán học sạch. |
| **3. Machine Learning** | `lesson-p04-01.json`, `projects/mini-02-data-cleaner/reference/cleaner.py`, `engines.ts:760-778` | Tách biệt rõ 3 họ Data Leakage (`Preprocessing`, `GroupKFold`, `TimeSeriesSplit`); chứng minh đối sánh `Test Accuracy: 0.8 | Test F1: 0.4286` trên tập 80:20; Mini-02 tái sử dụng `CleanStats` từ train-only. |
| **4. Deep Learning & CV** | `lesson-p05-02.json`, `lesson-p05-05.json`, `lesson-p05-10.json`, `lesson-p06-08.json`, `engines.ts:853-886` | `lesson-p05-02` chứng minh Linear Collapse + XOR chuẩn; `lesson-p06-08` cài Multi-Bin ECE (`5-bin ECE: 0.3715`) và `Macro-F1` chuẩn; Lab 15 `IoU`/`Dice` đúng công thức (quy ước `0/0 -> 1` khi cả `pred` và `gt` cùng rỗng — cần lưu ý rõ khác biệt với các thư viện trả `0` khi empty). Đã sửa xong mâu thuẫn `lesson-p05-05.json:30 vs 40` (`workedExampleMarkdownVi` giải thích đúng `76.2168 -> SGD 0.5253 vs AdamW 41.1307`). |
| **5. Retrieval & AI Eng** | `lesson-p07-07.json`, `lesson-p07-08.json`, `lesson-p08-03.json`, `lesson-eng-05.json` | Phân tách rành mạch `HitRate@K` vs `Recall@K` vs `mAP@K` (kèm khử trùng `dict.fromkeys` & bỏ self-match), Okapi BM25 (`IDF + k1 + b`) + RRF dedup, và CLIP `logit_scale = ln(1/tau)` vs $\sqrt{d_k}$. |
| **6. Transformer & Multimodal** | `lesson-p09-02.json`, `lesson-p09-03.json`, `engines.ts:796-832` | Causal + Padding Mask dùng `-np.inf` tránh tràn `float16` (`-65504`) và bảo vệ hàng bị che toàn bộ; `lesson-p09-03` giải thích đúng `.view(B,T,h,d_k).transpose(1,2)` theo stride bộ nhớ và phân biệt chính xác *Permutation Equivariance* với *Invariance*. Lab 13 bật/tắt `sqrt(d_k)` hoạt động đúng toán học. |
| **7. Research Methodology** | `lesson-p11-04.json`, `projects/research-extension/reference/run_ablation.py` | Thiết kế $2 \times 2$ đã cô lập 2 yếu tố trên cấu trúc, nhưng dữ liệu tổng hợp không có variance liên-seed (`std=0.0`) và `quantization_effect=0.0` làm giảm giá trị sư phạm của CI/ablation. |

### Tính Trung Thực Tài Liệu Tham Khảo
- **`content/resources/SOURCE_CATALOG.json`**: Gồm **`45` nguồn chọn lọc** được ghi nhận `httpStatus: 200` tại thời điểm `2026-11-28T02:27:15Z`. Theo đúng Protocol §10, **`HTTP 200` chỉ chứng minh đường dẫn phản hồi tại ngày kiểm tra, KHÔNG chứng minh toàn bộ khẳng định chi tiết trong từng bài học khớp từng câu với nguồn gốc**.
- **`content/imported/phases/*.json` & `src/app/resources/page.tsx`**: Chứa **`542` bài nhập từ upstream** (`rohitg00/ai-engineering-from-scratch`), gắn nhãn minh bạch **`ORIGINAL_ENGLISH · UNREVIEWED_IMPORT · 0 HUMAN_REVIEWED`**. Không bao giờ được gộp `542` bài này vào tuyên bố "đã kiểm định 542 nguồn".

---

## Phần C — Milestone 5: Khoa Học Học Tập & Năng Lực Tự Code Độc Lập

### Điểm Mạnh Đã Triển Khai Thực Chất (Không Chỉ Gắn Nhãn UI)
1. **Chống đọc thụ động & chống nhảy cóc**: `src/lib/curriculum/prerequisites.ts:232-250` đảm bảo nút `"Đánh dấu đã đọc"` chỉ dừng ở `LEARNING`, bài học chỉ hoàn thành khi qua toàn bộ bài tập bắt buộc.
2. **Mode 3 (`independent`) & Lá chắn gợi ý**: `CodePlaygroundPanel.tsx:259-260` giữ `hintsShieldedUntilFirstTry = independentMode && !examMode && !hasPriorAttempt && result === null`; `LessonDetailClient.tsx:158-166` (M2) đã sửa bộ đếm không vượt `coreExercises.length` và hiển thị rõ bài bắt buộc đang ẩn trong Mode 2/3.
3. **Chống đoán mò MCQ & lạm dụng L6**: `ExerciseCard.tsx:118,134` & `mastery.ts:355-375` đánh dấu `tainted` vĩnh viễn qua `db.exerciseStates` nếu người học mở L6 hoặc chọn sai MCQ dù chỉ 1 lần.
4. **SM-2 Spaced Repetition**: `mastery.ts:697-736` cài đặt thuật toán SM-2 chuẩn (`easeFactor in [1.3, 3.0]`, `lapses`, `intervalDays`).

### Bốn Lỗ Hổng / Rủi Ro Sư Phạm Quan Trọng Cần Công Bố & Khắc Phục
1. **Bẫy khóa cứng trạng thái `MASTERED` trên `113/125` (`90.4%`) bài học**:
   - Kiểm tra trực tiếp 4 tệp bài tập cho thấy chỉ **`12 / 125` bài học** có bài tập biến thể (`variantOfExerciseId`, tổng `12` bài biến thể trên `317` bài tập).
   - Hệ quả từ `mastery.ts:355-429` và `ExerciseCard.tsx:118`: trên **113 bài không có biến thể**, nếu sinh viên lỡ chọn sai **1 lần** câu MCQ/PREDICT_OUTPUT hoặc bấm xem L6 một lần để học cách viết chuẩn, bài tập đó bị gắn cờ `tainted` vĩnh viễn trong `db.exerciseStates` và **không có bài biến thể nào để chuộc lại quyền đạt `MASTERED`** (mãi mãi dừng ở `ASSESSMENT_PASSED`). *(Lưu ý: `availableEvidence` ở `prerequisites.ts:246` dùng `passedIds` nên không chặn mở khóa bài tiếp theo, nhưng chặn vĩnh viễn huy hiệu `MASTERED` của chính bài đó.)*
2. **Lỗi hệ thống Single-Backtick ở Hint Mức 5 (`219 / 219` bài tập code!)**:
   - Toàn bộ **`219/219`** bài tập code (`FILL_BLANK`, `DEBUG_REPAIR`, `COLD_START`) dùng single-backtick `` `python ... ` `` thay vì fenced block ```` ```python ... ``` ```` trong `hints[4].contentVi` (Mức 5 — Khung code gợi ý).
   - Hệ quả kép: (a) Trên giao diện `MarkdownLesson`, khung code gợi ý bị render thành đoạn văn `<code>` nối dòng mất định dạng thụt lề Python, gây khó đọc nặng cho người mới; (b) Trong `scripts/validate-content/validate.mjs:96,794`, hàm `hasBalancedDelimitersInCodeBlock` chỉ tìm ```` ```python ```` nên âm thầm trả về `true` (`blocks.length === 0`) với toàn bộ `219` bài!
3. **Ranh giới mô phỏng Pyodide ở `35` bài `LOCAL_*` (chỉ mới công bố rõ ở 8–10 bài)**:
   - Theo `AUDIT_71_WORKFLOW_OUTPUT.json`, có tới **`35` bài học** gắn nhãn `LOCAL_PYTHON_CPU` / `LOCAL_RTX4060_GPU` / `LOCAL_WSL2_DOCKER` nhưng có bài tập cốt lõi chạy `PYODIDE_BROWSER` (ví dụ `p02-02/03/06/08/10`, `p04-01/04/09/10`, `p05-01..10`, `p06-02..10`, `p08-01`). Nhiều bài trong nhóm này chưa nhắc rõ trong thân bài rằng bài tập trình duyệt chỉ mô phỏng logic bằng Python thuần/NumPy chứ không chạy CUDA/Scikit-learn/Pandas thật.
4. **Giới hạn đánh giá câu tự luận (`validateRubricSelfReview`) & môi trường cục bộ**:
   - `mastery.ts:124-248` chặn tốt việc copy đề bài, đòi hỏi từ nối lập luận và phủ >= 2 cụm từ khóa ngoài đề + chặn vài mẫu sai lầm kinh điển (`NEGATED_MISCONCEPTION_PATTERNS`), nhưng bản chất vẫn là **đối sánh từ khóa tất định**, không thể thay thế chấm ngữ nghĩa của giảng viên thật; đồng thời kiến trúc local-first không ngăn được người dùng tự sửa code/DB qua DevTools (`KNOWN_LIMITATIONS.md`).

---

## Phần D — Milestone 7: Nghề Nghiệp, Quỹ Thời Gian 154 Giờ & Phần Cứng RTX 4060 / 16GB RAM

### 1. Đối Chiếu Mục Tiêu Nghề Nghiệp (`CAREER_SKILL_MATRIX.json`)
Phân loại trung thực mức độ năng lực mà AI Forge V3 giúp người học đạt tới (không cam kết đậu tuyển dụng):
- **FPT AI Engineer Intern**:
  - *Application / Independent Proficiency (có thể tự làm với luyện tập nghiêm túc)*: Python nền tảng & debugging (`p01`), NumPy/Pandas/SQL/FastAPI (`p02`, `p08-06`), Classical ML chống leakage (`p04`), Retrieval/FAISS/RAG (`p07`, `p08`, `proj-2`, `proj-3`), và Track A DSA (`10` bài — đủ nền tảng, vẫn cần luyện thêm ngoài giờ theo định hướng 25p/bài ở `dsa-10`).
- **NVIDIA TAO AI Research Intern**:
  - *Application*: PyTorch training loops, Image Classifier, Segmentation IoU/Dice (`p05`, `p06`, `p10-01..05`, `proj-1`).
  - *Understanding / Exposure*: Transformers/ViT/CLIP/VLM/LoRA (`p09`) chỉ thực hành trên tensor nhỏ/mô phỏng; **NVIDIA TAO Toolkit + TensorRT (`p10-06`) chỉ dừng ở mức Exposure (đọc lý thuyết & kiểm tra cấu hình JSON/DSL)** vì không thể chạy container TAO trực tiếp trong Pyodide hay `.venv` Windows thuần không có WSL2 + NVIDIA Container Toolkit.
- **Qualcomm AI Research Residency**:
  - *Exposure / Understanding*: Toán tuyến tính/giải tích/tối ưu (`p03`), phương pháp nghiên cứu & ablation (`p11` + `proj-research-ext`), tiếng Anh đọc paper (`track-b`). Để đạt *Research Readiness* thực thụ cho Qualcomm/NVIDIA, sinh viên bắt buộc phải thực hiện thêm 1 đề tài trên tập ảnh/mô hình thật vượt ra ngoài `3x8x8` tổng hợp của `run_ablation.py`.

### 2. Kiểm Định Quỹ Thời Gian 154 Giờ (22 Tuần x 7 Giờ = 420 Phút/Tuần)
- **Số liệu danh nghĩa (`WEEKLY_PLAN.json`)**: Tổng `8,520` phút (`142.0` giờ), `0/22` tuần vượt `420` phút (`340–420` phút/tuần).
- **Thực tế khi tính thêm `realisticMinutesEstimate` (`LESSON_AUDIT_MATRIX.json`) VÀ 12 bài đọc tiếng Anh (`reading-w01..12` ~15–18 phút/bài chưa được cộng tách dòng trong `WEEKLY_PLAN.json`)**:
  - **Các tuần quá tải thực tế (> 420 phút)**:
    - **Tuần 6**: `405` danh nghĩa -> **`435`** thực tế bài+hoạt động -> **`451` phút** (+`reading-w06`, dạy dồn 7 bài Toán ML nặng: Cosine/Rank/SVD/Bayes/Covariance/Calculus/GD/Entropy + DSA 03 + English 06).
    - **Tuần 3**: `405` danh nghĩa -> **`428`** thực tế -> **`444` phút** (+`reading-w03`, 6 bài Python + `mini-p01-cli-tracker` + `assess-p01-mastery`).
    - **Tuần 12**: `400` danh nghĩa -> **`417`** thực tế -> **`433` phút** (+`reading-w12`).
    - **Tuần 10, 11, 7**: **`426`**, **`421`**, **`421` phút** (+reading).
  - **Các tuần sát trần không còn biên dự phòng (Weeks 13, 14, 15 = `420/420` phút danh nghĩa)**:
    - Phân bổ **`280` phút (`4.67h`)** cho `proj-1-image-classifier`, **`300` phút (`5.0h`)** cho `proj-2-visual-search`, **`300` phút (`5.0h`)** cho `proj-3-rag-system`, và **`320` phút (`5.33h`)** cho `proj-research-ext`. Với sinh viên IT năm 3 vốn phụ thuộc AI và mới phục hồi Python, thời lượng ~5 giờ để tự viết, debug, train và benchmark hoàn chỉnh 1 Portfolio Project là **khá lạc quan (underestimated)**; thực tế dễ kéo dài 8–12 giờ/project nếu chạy trên dữ liệu thật ngoài bộ smoke test.
  - **Khuyến nghị điều chỉnh phạm vi (không tăng trần 7h/tuần)**: Giữ 12 tuần đầu (`phase-00..06`) ở mức bắt buộc lõi; đưa `reading-w01..12` vào thẳng quỹ `review` của tuần đó thay vì cộng ẩn ngoài `totalMinutes`; và xem `Weeks 13–22` (đặc biệt Portfolio 2–3, Phase 9–11 và Research Extension) là lộ trình mở rộng linh hoạt theo nhịp `1.5–2x` thời gian cho các phần thực nghiệm thật ngoài CI.

### 3. Kiểm Định Phần Cứng Thực Tế (Intel i9 · RTX 4060 8GB VRAM · 16GB RAM · Windows 11)
1. **Khoảng trống CPU vs CUDA trong môi trường hiện tại**:
   - Kiểm chứng trực tiếp `e:\AI_Forge\.venv\Scripts\python.exe` đang cài **`torch 2.15.0+cpu`** (`torch.cuda.is_available() == False`). Do đó toàn bộ `28` bài học và `36` bài tập gắn nhãn `LOCAL_RTX4060_GPU` mới chỉ được kiểm chứng logic trên **CPU**, **chưa có benchmark thực đo VRAM/AMP `fp16` trên GPU RTX 4060 thật**.
2. **Đánh giá rủi ro từng project trên 8GB VRAM / 16GB RAM**:
   - `mini-01..05` & `proj-3-rag-system`: An toàn tuyệt đối trên CPU (`< 500MB RAM`), dùng BM25 + pure Python / mini embedding.
   - `proj-1-image-classifier`: Khả thi tốt trên RTX 4060 8GB với `ResNet-18`/`MobileNetV3` (`batch=16..32`, `224x224`, `AMP fp16` ước tính `1.2–3.8 GB VRAM`, `num_workers=0..2` tránh phình RAM 16GB trên Windows). *Cảnh báo*: Khung `16GB RAM` dùng chung giữa Windows 11 + trình duyệt + PyTorch đòi hỏi đóng ứng dụng nặng khi chạy.
   - `proj-2-visual-search`: Dùng `faiss-cpu` đúng thực tế Windows (không có wheel `faiss-gpu` chính thức cho Windows); extraction OpenCLIP `ViT-B-32` vừa 8GB VRAM (`~1.5–2.5 GB`), có phương án fallback Google Colab T4 trích xuất `.npy` 1 lần. Tuy nhiên nhánh **Milvus Standalone (`p07-06`) qua WSL2 + Docker Desktop** rất dễ ăn 4–8GB RAM trên máy 16GB nếu người dùng không giới hạn `.wslconfig`.
   - `proj-research-ext`: Khả thi cho feature-caching + LoRA nhẹ trên mô hình nhỏ, nhưng **không khả thi để fine-tune full VLM 7B+** trên 8GB VRAM / 16GB RAM (đã công bố trung thực `isEstimate: true` và chỉ dẫn sang Google Colab T4 / Kaggle).
3. **`0 HUMAN_REVIEWED`**: Khẳng định 100% nội dung (125 bài học, 317 bài tập, 14 đề thi, 153 thuật ngữ, 14 bài đọc, 542 tài liệu tham khảo) đều chưa có giảng viên đại học hay kỹ sư AI con người duyệt trực tiếp (`0 HUMAN_REVIEWED`). Gate F bắt buộc giữ trạng thái `PENDING_HUMAN_ACCEPTANCE`.
