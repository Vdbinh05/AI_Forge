# BÁO CÁO KIỂM ĐỊNH HỌC THUẬT ĐỘC LẬP TOÀN DIỆN — AI FORGE V3 (GIAI ĐOẠN 2: `125/125` BÀI HỌC CỐT LÕI)

- **Hội đồng Kiểm định Học thuật Độc lập**: `professor` (`AGENT 5 — INDEPENDENT PROFESSOR`, Chủ tịch Hội đồng có quyền Phủ quyết / VETO tuyệt đối) phối hợp cùng 3 kiểm toán viên chuyên ngành chỉ đọc (`prof-data-math-ml`, `prof-dl-cv-ir`, `prof-vlm-res-tracks`)
- **Thời điểm hoàn thành**: `2026-12-05T21:15:00+07:00`
- **Mã nhiệm vụ**: `V3-P2-FULL-AUDIT`
- **Tuyên bố Độc lập & Liêm chính Học thuật (`Non-Negotiable Rules #1 & #2`)**:
  1. Hội đồng hoạt động hoàn toàn độc lập với nhóm phát triển (`@builder`), không sửa bất kỳ dòng mã nguồn hay dữ liệu bài học nào, và bác bỏ việc kế thừa điểm tự chấm `90.5/100` của V2 (`docs/overnight/FINAL_ACADEMIC_VERDICT.md`).
  2. Toàn bộ **`125/125` bài học cốt lõi**, **`258` bài tập thực hành**, **`13` bài kiểm tra Chẩn đoán & Cổng Mastery**, **`8` dự án Mini/Portfolio**, **`14` bài đọc tiếng Anh (`readings.json`)**, **`36` nguồn `SOURCE_CATALOG.json`** và **`542` bản ghi thư viện tham khảo (`content/imported/**`)** đã được kiểm toán trực tiếp từ tệp gốc và đối chứng thực thi trên Python `3.13.2` (`numpy 2.5.0`, `pandas 3.0.3`, `scikit-learn 1.9.1`, `torch 2.14.0+cpu`, `faiss-cpu 1.16.0`, `fastapi 0.165.0`).
  3. Mọi đánh giá trong báo cáo này là kiểm định kỹ thuật – học thuật độc lập bằng AI, **tuyệt đối KHÔNG phải thẩm định của chuyên gia con người (`0 HUMAN_REVIEWED`)**.

---

## 1. Phán Quyết Tổng Thể Của Hội Đồng Giáo Sư Tại Cuối Giai Đoạn 2 (`VETO ACTIVE`)

> **PHÁN QUYẾT HIỆN TẠI: CHƯA ĐỦ ĐIỀU KIỆN CHỨNG NHẬN HỌC THUẬT (`VETO GIỮ NGUYÊN — YÊU CẦU ĐẠI TU Ở GIAI ĐOẠN 3`)**

Mặc dù AI Forge sở hữu kiến trúc định hướng nghề nghiệp rất sát hồ sơ sinh viên mục tiêu (CNTT năm 3, GPA `3.36/4.0`, nền C++, quên cú pháp Python, phụ thuộc AI, quỹ thời gian `420 phút/tuần`, máy Windows 11 + `RTX 4060 8GB VRAM` / `16GB RAM`) và cam kết đạo đức nghiên cứu đúng đắn ở Phase 11 (bác bỏ ngụy biện *"gắn LoRA + đổi bộ dữ liệu = đóng góp khoa học"*), kết quả kiểm toán từng dòng **100% không lấy mẫu** trên toàn bộ `125` bài học Core cho thấy bản V2 còn tồn tại nhiều lỗ hổng nghiêm trọng không thể chấp nhận trong một nền tảng đào tạo kỹ sư/nghiên cứu sinh AI thực thụ:

### 1.1. Thống kê Phán quyết `125/125` Bài học Cốt lõi (`0 UNREVIEWED`)

| Phán quyết (`verdict`) | Số lượng bài | Tỷ lệ (%) | Bài học tiêu biểu |
|---|---:|---:|---|
| `APPROVED` | **0** | `0.0%` | Chưa có bài nào đạt chuẩn hoàn hảo 100% cả nội dung, gợi ý lẫn bộ chấm |
| `APPROVED_WITH_MINOR_FIXES` | **21** | `16.8%` | `p03-01`, `p04-06`, `p05-02`, `p07-01`, `p07-03`, `p08-04`, `p09-01`, `p09-08`, `p10-01..03`, `p11-05..06`, `dsa-01`, `dsa-03`, `eng-03..06`, `eng-09`, `eng-11` |
| `MAJOR_REVISION_REQUIRED` | **102** | `81.6%` | Các bài nén văn bản `<140` từ, nhảy cóc tiên quyết, hỏng gợi ý L4–L5, điểm mù test case hoặc sai chi tiết kỹ thuật |
| `REJECTED` | **2** | `1.6%` | `lesson-p04-01` (gọi `pipe.score()` trả Accuracy `0.80` nhưng in `'Test F1 ready:'` khi F1 thật chỉ `0.4286`), `lesson-p04-04` (dự đoán ra `[1]` nhưng ghi cứng `[0]` + thiếu `"pandas"` và `SimpleImputer` nhánh `'cat'`) |
| `UNREVIEWED` | **0** | `0.0%` | Hoàn thành kiểm toán `125/125` bài |

- **Phân bố mức độ nghiêm trọng cao nhất theo bài (`maxSeverity`)**: `15 CRITICAL` (`12.0%`), `89 HIGH` (`71.2%`), `21 MEDIUM` (`16.8%`), `0 LOW`, `0 NONE`.
- **Tổng số mục lỗi cấp bài học đã trích dẫn dòng/trường cụ thể**: **`538` mục lỗi** (`96` lỗi khoa học/toán/runtime, `224` lỗi sư phạm/DAG/thời lượng, `218` lỗi bài tập/chấm điểm/gợi ý).
- **Tổng số vấn đề hệ thống & liên bài trong [`ACADEMIC_ISSUES.json`](file:///d:/Code%20Web/StudyAI/docs/v3/ACADEMIC_ISSUES.json)**: **`27` vấn đề (`V3-ACAD-001`..`V3-ACAD-027`)** gồm **`6 CRITICAL`**, **`17 HIGH`**, **`4 MEDIUM`**.

### 1.2. Tổng hợp Kết quả Kiểm toán theo 14 Lô Tiên quyết (`Batch 01` -> `Batch 14`)

| Batch | Phạm vi Phase / Track | Số bài | `APPROVED` | `MINOR_FIXES` | `MAJOR_REV` | `REJECTED` | Giờ nhãn -> Thực tế | Tệp chi tiết |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **Batch 01** | Phase 0 & Phase 1.1 (`p00-01`, `p01-01..08`) | 9 | 0 | 0 | 9 | 0 | `355p -> 395p` | [batch-01.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-01.json) |
| **Batch 02** | Phase 1.2 (`p01-09..16`) | 8 | 0 | 0 | 8 | 0 | `325p -> 365p` | [batch-02.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-02.json) |
| **Batch 03** | Phase 2: Data & Tooling (`p02-01..10`) | 10 | 0 | 0 | 10 | 0 | `385p -> 435p` | [batch-03.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-03.json) |
| **Batch 04** | Phase 3: Toán cho AI (`p03-01..10`) | 10 | 0 | 1 | 9 | 0 | `430p -> 490p` | [batch-04.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-04.json) |
| **Batch 05** | Phase 4: Classical ML (`p04-01..10`) | 10 | 0 | 1 | 7 | **2** | `410p -> 450p` | [batch-05.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-05.json) |
| **Batch 06** | Phase 5: PyTorch Core (`p05-01..10`) | 10 | 0 | 1 | 9 | 0 | `425p -> 520p` | [batch-06.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-06.json) |
| **Batch 07** | Phase 6: Computer Vision (`p06-01..10`) | 10 | 0 | 0 | 10 | 0 | `415p -> 525p` | [batch-07.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-07.json) |
| **Batch 08** | Phase 7: Embeddings, FAISS, CLIP (`p07-01..08`) | 8 | 0 | 2 | 6 | 0 | `375p -> 435p` | [batch-08.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-08.json) |
| **Batch 09** | Phase 8: RAG, FastAPI, Docker (`p08-01..08`) | 8 | 0 | 1 | 7 | 0 | `380p -> 430p` | [batch-09.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-09.json) |
| **Batch 10** | Phase 9: Transformers, ViT, VLMs (`p09-01..08`) | 8 | 0 | 2 | 6 | 0 | `415p -> 435p` | [batch-10.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-10.json) |
| **Batch 11** | Phase 10: Detection, Seg, SAM, TAO (`p10-01..06`) | 6 | 0 | 3 | 3 | 0 | `310p -> 315p` | [batch-11.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-11.json) |
| **Batch 12** | Phase 11: Research Methodology (`p11-01..06`) | 6 | 0 | 2 | 4 | 0 | `310p -> 325p` | [batch-12.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-12.json) |
| **Batch 13** | Track A: DSA Python (`dsa-01..10`) | 10 | 0 | 2 | 8 | 0 | `420p -> 510p` | [batch-13.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-13.json) |
| **Batch 14** | Track B: Technical English (`eng-01..12`) | 12 | 0 | 6 | 6 | 0 | `280p -> 536p` | [batch-14.json](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/batch-14.json) |
| **TỔNG CỘNG** | **Toàn bộ Chương trình (`125` bài)** | **125** | **0** | **21** | **102** | **2** | **`5,235p -> 6,166p` (`+931p`)** | [LESSON_AUDIT_MATRIX.json](file:///d:/Code%20Web/StudyAI/docs/v3/LESSON_AUDIT_MATRIX.json) |

*(Ghi chú: Báo cáo chuyên đề của từng cụm được lưu tại [notes-03-05.md](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/notes-03-05.md), [notes-06-09.md](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/notes-06-09.md), [notes-10-14.md](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/notes-10-14.md) và [reference-library-audit.md](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/reference-library-audit.md)).*

---

## 2. Phân Tích Chuyên Sâu Theo 4 Miền Tiêu Chuẩn Kiểm Định

### 2.1. Miền A — Độ Chính Xác Khoa Học, Toán Học & Thực Thi (`A_SCIENTIFIC_CORRECTNESS`)

1. **Lỗi sai bản chất thước đo và kết quả thực thi ở Phase 4 (`V3-ACAD-001` — lý do `REJECTED` 2 bài)**:
   - `lesson-p04-01.json:35-41`: Trên tập dữ liệu lệch lớp `80:20`, `pipe.score(X_test, y_test)` trả về **Mean Accuracy = `0.8000`** nhưng bài học in nhãn `'Test F1 ready: <~0.85-0.95>'` trong khi **`f1_score` thật chỉ đạt `0.4286`** — vi phạm chính nguyên lý chống *Accuracy Paradox* mà Phase 4 giảng dạy.
   - `lesson-p04-04.json:36-41`: Mẫu kiểm thử `{'age': [np.nan], 'city': ['CanTho']}` cho ra dự đoán tất định **`[1]`** (`intercept_ = +0.1436 > 0`), ngược hoàn toàn với `expectedOutput` ghi cứng **`[0]`**, đồng thời thiếu `"pandas"` trong `requiredPackages` và thiếu `SimpleImputer` ở nhánh `'cat'`. Cùng với `lesson-p04-09` và `p04-10` dùng chuỗi ước chừng `<~...>`, kịch bản `scripts/check-examples/verify.py` thất bại (`exit 1`).
2. **Sai sót giải tích số & đại số tuyến tính ở Phase 3 (`V3-ACAD-021`)**:
   - `lesson-p03-04.json:29,39,79`: Đánh đồng chuẩn phổ ma trận $\|A - A_k\|_2 = \sigma_{k+1}$ với chuẩn Frobenius $\|A - A_k\|_F = \sqrt{\sum_{i>k}\sigma_i^2}$ trong Định lý Eckart–Young–Mirsky (chỉ tình cờ bằng nhau trên ma trận $2\times 2$ của ví dụ).
   - `lesson-p03-10.json:30,35`: Đặt tiêu đề *"Trick Log-Sum-Exp"* nhưng tính rời `probs = stable_softmax(logits)` rồi `-np.log(np.clip(probs, 1e-12, 1.0))` — gây tràn dưới (underflow) về `0`, kẹp sai loss ở `27.631` và **mất hoàn toàn đạo hàm (`grad = 0`)** khi $|z_y - \max z| > 745$, thay vì dùng công thức gộp `-(z_y - m) + log(sum(exp(z - m)))`.
3. **Lỗi hành vi thư viện & thiết bị CUDA ở Phases 2, 5, 6, 7, 8 (`V3-ACAD-022`, `023`, `024`)**:
   - **Pandas 3.0 Copy-on-Write**: `lesson-p02-06` và `lesson-eng-04` vẫn dạy `SettingWithCopyWarning` cũ, trong khi `pandas 3.0.3` trong `.venv` đã bật mặc định CoW và ném `ChainedAssignmentError`.
   - **PyTorch `BatchNorm2d` vs `BatchNorm1d`**: `lesson-p05-09.json:28,58` khẳng định sai rằng `BatchNorm2d` ném `ValueError` khi `batch_size == 1`; thực tế trên ảnh có $H \times W > 1$, `BatchNorm2d` gộp trên $(N, H, W)$ nên không ném lỗi (chỉ `BatchNorm1d` `(1, C)` hoặc `H=W=1` mới ném lỗi).
   - **Crash lệch thiết bị CPU/CUDA trên RTX 4060**: `predict_single` (`lesson-p06-10.json:35`), lời giải `ex-p06-10-predict-fn` và `ex-p07-02-debug-extractor` quên `x = x.to(device)`, sập ngay khi `model` nằm trên `cuda:0`.
   - **Sai công thức ECE**: `lesson-p06-08.json:34` tính `|acc.mean() - confs.mean()|` (1 thùng duy nhất làm triệt tiêu sai số âm/dương) thay vì ECE chia $M$ khoảng (Guo et al., ICML 2017).
   - **Sai đặc tả Milvus, Docker & Security**: `lesson-p07-06` ép sai `dim % 8 == 0` cho `FLOAT_VECTOR` và ngụ ý `milvus-lite` chạy native trên Windows 11 (thực tế cần WSL2); `lesson-p08-07` định nghĩa Multi-stage Dockerfile nhưng viết Single-stage; `lesson-p08-08` gọi bộ đếm vĩnh viễn không thời gian là `Token Bucket` và regex `KEY_RE` bỏ lọt khóa `sk-proj-...` / `sk-ant-...`.
4. **Lỗi chính xác toán học ở Transformers, ViT & DSA/English (`V3-ACAD-025`, `026`)**:
   - `lesson-p09-03`: Gọi nhầm tính đồng biến hoán vị $\text{Attn}(\pi X) = \pi\text{Attn}(X)$ (*equivariance*) thành *bất biến* (*invariance*) và viết sai rằng Sinusoidal/Learned PE cộng riêng vào $Q, K$ thay vì cộng vào $X_0 = E + P$.
   - `lesson-p09-04`: `MiniViT` Pre-LN thiếu `nn.LayerNorm(dim)` cuối cùng trước `head` (ViT Eq. 4).
   - `lesson-dsa-05`: Trộn lẫn quy ước đoạn đóng `[lo, hi]` trong định nghĩa với đoạn nửa mở `[lo, hi)` trong code; `lesson-eng-02` lọc thiếu đường dẫn Windows `\Python313\Lib\`; `lesson-eng-12` so khớp chuỗi con không ranh giới từ (`'amp'` khớp `'sample'`).

---

### 2.2. Miền B — Chất Lượng Sư Phạm, Cầu Nối C++ -> Python, Đồ Thị DAG & Ngân Sách 420 Phút/Tuần (`B_PEDAGOGICAL_QUALITY`)

1. **Hiện tượng nén bài giảng thành "tờ ghi chú vắn tắt" & bỏ sót nội dung cốt lõi (`V3-ACAD-010`, `V3-ACAD-019`)**:
   - `72/125` bài học (`57.6%`, đặc biệt `20/20` bài Phase 5–6 và `26/30` bài Phase 2–4) có `stepByStepExplanationMarkdownVi` dưới `140` từ.
   - Trầm trọng nhất: **`lesson-p01-11` (`Đọc/ghi tệp với with open...`, `78` từ) hoàn toàn KHÔNG có bất kỳ câu lệnh `with open(...)` nào** trong cả bài giảng, ví dụ lẫn bài tập; **`lesson-p01-14` (`OOP`, `81` từ) hoàn toàn không dạy kế thừa và `super().__init__()`** dù Phase 5 (`nn.Module`) bắt buộc dùng; `lesson-p01-09` không phân biệt *rebinding* (`v = []`) với *mutation* (`v.append()`) trong *Call-by-Sharing* cho sinh viên C++ và bỏ quên phần dạy `type hints`; `lesson-p02-06` (Pandas) và `p02-07` (Matplotlib) không hề `import pandas` / `matplotlib`; `lesson-p06-04` bỏ quên công thức truy hồi Receptive Field; `lesson-p08-03` bỏ quên công thức Okapi BM25.
2. **Nhảy cóc kiến thức tiên quyết & Lỗi lập lịch bài ôn tập (`V3-ACAD-004`, `V3-ACAD-005`, `V3-ACAD-020`)**:
   - **Đồ thị `CURRICULUM_GRAPH.json` có `10` nút cụt (`out-degree = 0`)** bị bỏ qua khỏi Cổng Mastery/Mini-Project (`p01-05`, `p01-07`, `p02-07`, `p02-08`, `p03-03`, `p03-04`, `p04-05`, `p07-06`, `p08-05`, `dsa-09`), cộng thêm nghịch lý `assess-diag-00` bị chặn bởi `lesson-p00-01` trên `/onboarding`.
   - **Nhảy cóc ngay tuần đầu**: Bộ lập lịch `planner.ts:311-315` đẩy 3 bài ôn tập khắc phục (`Aliasing`, `Slicing`, `8 Tracebacks`) lên **trước** `lesson-p01-01` (`USR-B-03`); các bài tập `p00-01`..`p01-08` yêu cầu viết `def`, `if/elif`, `list[str]`, List/Set Comprehension và `set` nhiều bài trước khi bài giảng dạy chúng (`USR-B-02`).
3. **Tính trung thực của Ngân sách `420 phút/tuần` (`V3-ACAD-012`)**:
   - Tổng thời lượng nhãn của `125` bài là `5,235` phút, nhưng định lượng thực tế cho sinh viên quên Python tự đọc + tính toán + code + gỡ lỗi + đọc `readings.json` là **`6,166` phút (`+931` phút, tức `+17.8%`)**.
   - Riêng 12 bài Track B chỉ ghi `20–25` phút/bài mà bỏ ngoài sổ thời lượng làm `content/english/readings.json` (`~20–25` phút/bài đọc + tóm tắt), đẩy **8/12 tuần cốt lõi (Tuần 3, 5, 6, 7, 8, 9, 10, 11 — đặc biệt Tuần 6 Toán `~500p` và Tuần 11 CV `~510p`)** vượt trần cứng `420 phút/tuần`.

---

### 2.3. Miền C — Độ Giá Trị Đánh Giá, Điểm Mù Bộ Test & Thang Gợi Ý L1–L6 (`C_ASSESSMENT_VALIDITY`)

1. **5 Lỗ hổng Cơ chế Mở khóa & Chấm điểm Cấp Nền tảng (`V3-ACAD-002`, `006`, `007`, `009`, `020`)**:
   - Bấm *"Đánh dấu đã đọc"* mở khóa toàn bộ `completedRefIds` của DAG mà không cần làm bài tập (`prerequisites.ts:151-153`).
   - Mở đáp án L6, copy lời giải, F5 tải lại trang rồi bấm Run vẫn được cấp `usedSolutionReveal = false` -> `MASTERED` (`CodePlaygroundPanel.tsx:59-61`).
   - Đoán mò bấm thử liên tiếp cả 4 đáp án ở `MCQ` / `PREDICT_OUTPUT` vẫn được công nhận *"Tự giải độc lập"* (`ExerciseCard.tsx:68-90`).
   - Câu tự luận `RUBRIC_SELF_REVIEW` trên các Cổng Mastery bị lách dễ dàng chỉ bằng cách nhại lại từ khóa trong chính câu hỏi kèm mệnh đề sai ngược bản chất, đồng thời hỏng chấm tiếng Anh ở câu `eng-q5` (`mastery.ts:78-105`).
   - `ProjectStudioClient.tsx:159-167` chấp nhận chuỗi gõ tay `'Ran 1 test OK'` để qua mọi dự án Portfolio; `CodePlaygroundPanel` không đối chiếu `codeSha256Prefix` của biên lai cục bộ với code trong trình soạn thảo.
2. **14 "Negative Mutants Giả" & Hàng loạt Điểm mù Toán học trong Bộ Kiểm thử (`V3-ACAD-008`, `017`, `018`)**:
   - **14 `negativeMutants` đặt sai tên hàm/lớp** (như `create_zero_matrix` thay vì `make_grid`, `validate_splits` thay vì `validate_split_ratios`, `safe_standardize` thay vì `scale_features`) nên chết vì `NameError` lúc chạy `verify.mjs`, tạo cảm giác an toàn giả tạo trong khi bộ test thật bị thủng!
   - **Điểm mù toán học cho phép lời giải sai bản chất đạt 100%**: `np.sign(np.dot(a, b))` không chia chuẩn $L_2$ đậu 100% cả bài tập `ex-p03-03` lẫn câu thi Cổng Mastery `p03-q7`; tráo ngược `Precision` và `Recall` đậu 100% ở `ex-p04-08`; tráo ngược `MRR` và `Faithfulness` đậu 100% ở `ex-p08-05`; nối chuỗi f-string SQL Injection đậu 100% ở `ex-p02-09` và `p02-q6`; khởi tạo chết gradient `A=0, B=0` đậu 100% ở `ex-p09-07-debug-lora-freeze`; `torch.zeros` đậu 100% ở `ex-p09-04` và `p09-06`; vét cạn $O(N^2)$ đậu 100% toàn bộ `10/10` bài DSA (`N <= 8`); câu thi `p09-q6` lệch tên hàm giữa đề (`causal_attention_scores`) và code (`causal_attention_weights`).
3. **Sụp đổ Chất lượng Thang Gợi ý L1–L6 do Script Tự động Cũ (`V3-ACAD-003`)**:
   - `19` bài tập dính chuỗi vô nghĩa `"biểu thức tương ứng"` ở Hint L4; `11` bài bị tách dấu toán tử gán thành `+ = ___`, `- = ___`, `> = ___` và `8` bài thiếu ngoặc đóng `)` ở Hint L5 gây `SyntaxError`; `1` lời giải L6 (`ex-p11-04-fill-seed`) crash `ModuleNotFoundError: torch` trên Pyodide; `54` gợi ý dán văn mẫu trace C++ vô nghĩa; hàng loạt gợi ý L1–L4 lộ nguyên câu lệnh đáp án (`AUD-11`).

---

### 2.4. Miền D — Sẵn Sàng Nghề Nghiệp (FPT AI, NVIDIA TAO, Qualcomm) & Kho Nguồn Tham Khảo (`D_CAREER_RESEARCH_READINESS`)

1. **Đánh giá theo 3 Mục tiêu Nghề nghiệp**:
   - **Target A (FPT AI Engineer Intern — Landmark72)**: Khung chủ đề phủ rất đúng (`Python/Git/Pytest`, `CV`, `FAISS/Milvus/CLIP`, `Grounded RAG + FastAPI + Docker`, `DSA`), nhưng cần thay thế các bài mô phỏng giả lập bằng `faiss-cpu` thật (`lesson-p07-05`) và `FastAPI`/`Pydantic v2`/`TestClient` thật (`lesson-p08-06`), đồng thời nâng test DSA lên $N \ge 10^4$ để rèn đúng chuẩn phỏng vấn thuật toán trực tiếp.
   - **Target B (NVIDIA AI Research Intern — TAO Multi-Modal / Segmentation / VLM)**: Đã có mạch kiến thức `ViT -> CLIP -> BLIP-2/LLaVA -> QLoRA -> Panoptic/U-Net/Mask2Former -> SAM -> NVIDIA TAO`, nhưng cần sửa gấp lỗi thiếu `LayerNorm` cuối ở `MiniViT`, lỗi `.to(device)` trên GPU, lỗi `BatchNorm` khi freeze backbone trên 8GB VRAM, và đào sâu bản chất C++/TensorRT (`Conv+BN+ReLU fusion`, `L1 structured pruning`, `INT8 calibration`) ở `lesson-p10-06`.
   - **Target C (Qualcomm AI Research Residency)**: Phase 11 (`Research Literacy`) giữ đạo đức khoa học rất nghiêm túc (3-pass Keshav, giả thuyết có thể bác bỏ, công bằng baseline, paired bootstrap CI, shortcut learning & limitations), song cần củng cố độ chặt toán học ở Phase 3 (`Eckart–Young–Mirsky`, `Log-Sum-Exp`, đạo hàm ma trận) và sửa bộ chấm tiếng Anh kỹ thuật (`eng-q5`, `eng-12`).
2. **Kết quả Kiểm toán Thư viện Tham khảo `542` bài & `SOURCE_CATALOG.json` (`V3-ACAD-027`, chi tiết tại [reference-library-audit.md](file:///d:/Code%20Web/StudyAI/docs/v3/reviews/batches/reference-library-audit.md))**:
   - **An toàn bản quyền & trung thực nhãn**: `542/542` bản ghi imported đều mang đúng nhãn `ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT` (`MIT`), cách ly hoàn toàn khỏi `manuals/` độc quyền và bật `skipHtml` chống XSS.
   - **Lỗi hiển thị nghiêm trọng trên `/resources`**: `src/app/resources/page.tsx:269` cắt ngầm `.slice(0, 8)` làm **`532/542` (`98.2%`) bài tham khảo bị mất hơn nửa nội dung cuối** mà không có cảnh báo; `80` bài gãy ảnh tương đối `../assets/...`; thiếu thanh tìm kiếm trên 542 bài và dễ nhầm số thứ tự Phase gốc với lộ trình chính. `SOURCE_CATALOG.json` (`36` nguồn xác thực tốt) cần bổ sung 6 bài báo `arXiv` gốc trụ cột (`ResNet`, `U-Net`, `CLIP`, `RAG`, `LoRA`, `SAM`) cùng tài liệu `Matplotlib` và `OWASP LLM Top 10`.

---

## 3. Lộ Trình Khắc Phục & Điều Kiện Gỡ Phủ Quyết Ở Giai Đoạn 4

Toàn bộ danh sách yêu cầu chỉnh sửa chi tiết theo thứ tự ưu tiên `P0 -> P1 -> P2` và từng bài học từ `001` đến `125` đã được ban hành tại **[PROFESSOR_REVISION_REQUESTS.md](file:///d:/Code%20Web/StudyAI/docs/v3/PROFESSOR_REVISION_REQUESTS.md)**. Hội đồng Giáo sư chỉ gỡ quyền phủ quyết (`VETO`) ở Giai đoạn 4 khi `@builder`, `@tester` và `@user-learner` chứng minh bằng bằng chứng thực thi rằng:
1. `0` bài `REJECTED`, `0` bài `UNREVIEWED`, mọi lỗi khoa học/toán học/CUDA và `verify.py` trên `.venv` đầy đủ gói đạt **PASS 100% (`exit 0`)**.
2. Đóng kín toàn bộ lỗ hổng lách Cổng Mastery, xóa sạch `14` Fake Negative Mutants, bổ sung test phá vỡ tính đối xứng / test $N \ge 10^4$ cho DSA, và quét sạch `100%` gợi ý L4–L6 bị hỏng regex/cú pháp/lộ đáp án.
3. Nối kín đồ thị `CURRICULUM_GRAPH.json`, mở rộng thực chất các bài giảng bị nén (đặc biệt Python Recovery, Data, Math, PyTorch/CV), sửa giao diện `/resources`, và cân đối `WEEKLY_PLAN.json` đảm bảo sinh viên học thực chất trong trần **`<= 420 phút/tuần`**.
