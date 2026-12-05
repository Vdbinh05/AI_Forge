# Báo Cáo Tái Kiểm Định Học Thuật Độc Lập — Đợt 3B, 3C & Giai Đoạn 4 (Batches 03–14 & Phase 4 Re-Audit)

- **Hội đồng Kiểm định**: `AGENT 5 — INDEPENDENT PROFESSOR` (`@professor`, độc lập hoàn toàn với `@builder`, giữ quyền phủ quyết học thuật VETO)
- **Thời điểm hoàn tất tái kiểm định**: `2026-12-06T00:32:00+07:00`
- **Phạm vi tái kiểm định (Chỉ đọc 100% trên mã nguồn, học liệu và dự án)**:
  1. Toàn bộ **`108/108` bài học cốt lõi thuộc Batches 03–14** (`phase-02..11`, `track-a`, `track-b`) cùng cập nhật bổ sung biến thể của `Batch 01–02` — khép kín **100% (`125/125`) bài học Core**.
  2. Toàn bộ **`315` bài tập** (`+57` bài mới so với baseline), **`14` bài đánh giá Cổng Mastery & Chẩn đoán**, `14` bài đọc tiếng Anh kỹ thuật (`readings.json`), `45` nguồn tài liệu HTTP-200 (`SOURCE_CATALOG.json`), và lịch trình cân đối `22` tuần (`WEEKLY_PLAN.json`).
  3. Toàn bộ nâng cấp **Giai đoạn 4 (`V3-P4-EXPERIENCE-PROJECTS`)**: 6 chế độ học tập thực chất (`LessonDetailClient.tsx`, `ExerciseCard.tsx`, `CodePlaygroundPanel.tsx`), Thư viện tham khảo mở `542` bài không cắt cụt (`src/app/resources/page.tsx`), AI Lab 13 có công tắc $\frac{1}{\sqrt{d_k}}$ (`src/lib/labs/engines.ts`), khóa biên lai dự án chống gian lận (`scripts/verify-projects/verify.mjs`, `localReceipt.ts`), và dự án nghiên cứu `projects/research-extension/`.
- **Tuyên bố trung thực nguồn gốc**: Toàn bộ kết quả dưới đây là kiểm định học thuật độc lập bằng AI kết hợp chạy thực thi đối chứng và tấn công kiểm thử (cheat-probe execution) trên Python 3.13, **KHÔNG phải chứng nhận của chuyên gia con người (`0 HUMAN_REVIEWED`)**.

---

## 1. Kết Luận Nghiệm Thu Học Thuật & Điểm Rubric 100 Điểm Toàn Chương Trình

1. **Quyết định Kiểm định Học thuật (VETO Check)**: **KHÔNG CÒN ĐIỂM PHỦ QUYẾT (0 VETO BLOCKERS)** — Cho phép chuyển sang nghiệm thu cuối Giai đoạn 5 & Giai đoạn 6.
2. **Tổng hợp Phán quyết `125/125` Bài học Core ([LESSON_AUDIT_MATRIX.json](file:///d:/Code%20Web/StudyAI/docs/v3/LESSON_AUDIT_MATRIX.json))**:
   - **`APPROVED`**: **`54 / 125` bài (`43.2%`)** *(Baseline P2: `0` bài; sau Wave 3A: `12` bài)*
   - **`APPROVED_WITH_MINOR_FIXES`**: **`71 / 125` bài (`56.8%`, chỉ còn lưu ý bảo trì mức `LOW`, không còn bất kỳ lỗi `CRITICAL`/`HIGH`/`MEDIUM` nào)** *(Baseline P2: `21` bài)*
   - **`MAJOR_REVISION_REQUIRED`**: **`0 / 125` bài** *(Baseline P2: `102` bài)*
   - **`REJECTED`**: **`0 / 125` bài** *(Baseline P2: `2` bài — cả `lesson-p04-01` và `lesson-p04-04` đã được sửa triệt để)*
   - **`UNREVIEWED`**: **`0 / 125` bài**
3. **Thống kê Rubric 100 Điểm theo 7 Tiêu chí Mục 6.1** *(Scientific 30 · Clarity 20 · Prereqs 15 · Examples/Practice 15 · Assessment 10 · Sources 5 · Workload 5 — chấm phân hóa dựa trên bằng chứng thực tế, không bài nào được cho 100/100 tự động)*:
   - **Điểm trung bình toàn khóa (`125` bài)**: **`96.26 / 100`**
   - **Điểm thấp nhất (`Min`)**: **`94.0 / 100`** (`lesson-p05-05` và `lesson-p05-10` — bị trừ điểm trung thực ở tiêu chí *Examples/Practice* & *Assessment* vì mới có `L1 MCQ + L4 DEBUG_REPAIR`, chưa có bài `L5 COLD_START` riêng và có 2 test cases)
   - **Điểm cao nhất (`Max`)**: **`99.0 / 100`** (`lesson-p01-04`, `lesson-p01-06`, `lesson-p01-09` — sau khi bổ sung thêm 3 bài biến thể `PREDICT_OUTPUT` ở Wave 3B, đủ 3 bài bắt buộc + `COLD_START` + biến thể + 3 test cases/bài)
4. **Sổ cái Vấn đề Học thuật ([ACADEMIC_ISSUES.json](file:///d:/Code%20Web/StudyAI/docs/v3/ACADEMIC_ISSUES.json))**:
   - **`27 / 27` vấn đề (`V3-ACAD-001` .. `V3-ACAD-027`) đạt trạng thái `RESOLVED_VERIFIED`** (`0` mở ở mọi mức `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`).

---

## 2. Bằng Chứng Xác Minh Đóng Toàn Bộ 19 Vấn Đề Còn Mở Sau Wave 3A

| Mã vấn đề | Mức độ gốc | Bằng chứng kiểm chứng trực tiếp trên tệp & thực thi đối chứng | Trạng thái |
|---|---|---|---|
| **`V3-ACAD-001`** | `CRITICAL` | [lesson-p04-01.json](file:///d:/Code%20Web/StudyAI/content/lessons/phase-04/lesson-p04-01.json#L35-L42) đã in đối sánh cả `Test Accuracy: 0.8 \| Test F1: 0.4286` và giải thích rõ bẫy `pipe.score()` trên dữ liệu lệch `80:20`; [lesson-p04-04.json](file:///d:/Code%20Web/StudyAI/content/lessons/phase-04/lesson-p04-04.json#L16-L44) đã thêm `"pandas"` vào `requiredPackages`, gắn `SimpleImputer` cho cả hai nhánh `'num'` và `'cat'`, đồng thời chứng minh tường minh $\text{logit} = \mathbf{w}^T\mathbf{0} + b = b \approx +0.1436 > 0 \implies [1]$. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-003`** | `CRITICAL` | Quét tự động toàn bộ **`315` bài tập** ghi nhận **`0`** gợi ý chứa cụm `"biểu thức tương ứng"`, **`0`** gợi ý văn mẫu `"Thuật toán suy luận cho bài..."` / `"Checklist tự kiểm..."`, **`0`** lỗi cú pháp L5, `L6 === referenceSolution` 100%, và `ex-p11-04-fill-seed` đã chạy thuần Python/NumPy trên `PYODIDE_BROWSER`. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-018`** | `CRITICAL` | Chạy tấn công kiểm thử (cheat probes) bằng các hàm gian lận đúng tên ký hiệu: `ex-p02-04` bác bỏ `{"seed": true}`; `ex-p02-05`, `ex-p03-03` & `p03-q7` dùng vector xiên `[3, 4]` vs `[4, 3]` (`0.96`) bác bỏ chuẩn $L_1$ và `np.sign(np.dot)`; `ex-p04-08` & `ex-p08-05` phá đối xứng `FP != FN`, `MRR != Faithfulness`; `ex-p06-10`, `ex-p09-04/06/07` kiểm tra giá trị số & đạo hàm; `p09-q6` đồng bộ tên hàm `causal_attention_weights`; `p10-q6` có test 1 mask rỗng $\to (0.0, 0.0)$; **`10/10` bài DSA** có test tiệm cận $N \ge 10^4$ (kể cả `dsa-07` $N=16{,}383$ và `dsa-10` bảng DP $350\times 350 = 122{,}500$ trạng thái); `readings.json` cân bằng đáp án tuyệt đối `{0:7, 1:7, 2:7, 3:7}`. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-006`** | `HIGH` | [mastery.ts](file:///d:/Code%20Web/StudyAI/src/lib/assessments/mastery.ts#L96-L248) đã chặn cứng sao chép câu hỏi (`compactAns === compactPrompt` hoặc `< 3` từ nội dung mới ngoài `promptMarkdownVi` trả về `false`) + lọc bỏ token đề bài khỏi `extractConceptCluster`; riêng câu `eng-q5` kiểm định riêng văn bản tiếng Anh (`>= 6` từ tiếng Anh ASCII `>= 4` ký tự + từ nối tiếng Anh + ràng buộc phần cứng + con số kèm đơn vị), chấm trượt bài viết tiếng Việt và chấm đậu bài tiếng Anh chuẩn. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-009`** | `HIGH` | [scripts/verify-projects/verify.mjs](file:///d:/Code%20Web/StudyAI/scripts/verify-projects/verify.mjs#L116-L185) đã chặn hoàn toàn cấp biên lai trên `--target reference` (`exit 3`, `[CI-ONLY]`), chặn `--workspace-dir` trỏ vào `reference/` (`exit 3`), chặn thư mục `starter/` chưa sửa đổi qua `projectStarterHashes.json` (`exit 4`), và ánh xạ hai chiều `canonicalProjectId <-> dirName` cho cả 9 dự án. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-010`** | `HIGH` | `125/125` bài học Core đạt độ sâu từ **`286` đến `640` từ** giải thích từng bước (trung vị **`406` từ**, **`0` bài dưới `200` từ**) kèm `125/125` sơ đồ `diagramMermaidOrSvgNote` hiển thị trên giao diện. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-011`** | `HIGH` | Kho bài tập tăng lên **`315` bài** (`122/125 = 97.6%` bài học có `COLD_START` bắt buộc; bổ sung thêm 3 biến thể `PREDICT_OUTPUT` cho `p01-04/06/09` nâng tổng lên `12` bài có biến thể trực tiếp + cơ chế khôi phục `MASTERED` cấp bài học trong `mastery.ts`). | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-012`** | `HIGH` | [WEEKLY_PLAN.json](file:///d:/Code%20Web/StudyAI/content/curriculum/WEEKLY_PLAN.json) cân đối thành `22` tuần trung thực: 12 tuần đầu `4,600` phút (cộng cả `readings.json` `15–18p/bài` là **`4,789 <= 5,040` phút**), **`0/22` tuần vượt `420` phút** (được khóa tự động trong `validate.mjs`), giữ `30–65` phút ôn tập mỗi tuần. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-020`** | `HIGH` | `lesson-p05-09` (BatchNorm/Dropout) đã xếp tiên quyết trước `lesson-p05-07` (Training Loop); `ex-p05-01` dùng `.grad.zero_()` trên biến lá không nhảy cóc sang `optim`; `lesson-p02-05` tập trung đúng Broadcasting/MinMax. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-021`** | `HIGH` | [lesson-p03-04.json](file:///d:/Code%20Web/StudyAI/content/lessons/phase-03/lesson-p03-04.json#L29-L42) phân biệt rạch ròi chuẩn phổ `ord=2` ($\sigma_{k+1} = 4.0$) và chuẩn Frobenius ($\sqrt{4^2+3^2} = 5.0$) trên `diag(5,4,3)`; [lesson-p03-10.json](file:///d:/Code%20Web/StudyAI/content/lessons/phase-03/lesson-p03-10.json#L30-L43) cài đặt chuẩn Fused Log-Sum-Exp (`1000.0` thay vì kẹt trần `27.63`) + định nghĩa Sigmoid; `p03-02/06/07/08` hoàn chỉnh. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-022`** | `HIGH` | `lesson-p02-06` & `eng-04` cập nhật đúng Pandas 3.0 Copy-on-Write (`ChainedAssignmentError`) + chạy `import pandas` thật; `p02-07` chạy `import matplotlib` (`Agg`); [lesson-p02-03.json](file:///d:/Code%20Web/StudyAI/content/lessons/phase-02/lesson-p02-03.json#L33-L40) dùng regex PEP 440 chuẩn; `p02-08` dạy IQR; `p02-10` & `assess-p02-mastery` (`8` câu) kiểm tra đầy đủ HTTP/timeout/JSON. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-023`** | `HIGH` | [lesson-p05-09.json](file:///d:/Code%20Web/StudyAI/content/lessons/phase-05/lesson-p05-09.json#L29-L42) sửa chính xác hành vi `BatchNorm1d` vs `BatchNorm2d` khi `B=1`; `p06-08` cài ECE đa thùng; `p06-10` & `p07-02` thêm `x = x.to(device)`; `p06-07` giải thích bẫy đóng băng `BatchNorm` cần `.eval()`; `p06-04` có công thức Receptive Field; xóa sạch `100%` ghi chú lộ đáp án `(sai...)` trong quiz. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-024`** | `HIGH` | `p07-05` chạy `import faiss` thật; `p07-06` bỏ điều kiện sai `dim%8` cho `FLOAT_VECTOR` & ghi rõ WSL2; `p07-04` sửa đường cong lõm `nprobe`; `p07-07` tách `logit_scale` và $\tau$; `p07-08` tách `Recall@K` vs `HitRate@K` + `p95`; `p08-03` đủ công thức Okapi BM25; `p08-06` chạy `FastAPI` thật; [lesson-p08-07.json](file:///d:/Code%20Web/StudyAI/content/lessons/phase-08/lesson-p08-07.json#L27) có Multi-stage `Dockerfile` 2 tầng chuẩn; `p08-08` dùng `time.monotonic()` và regex bắt khóa `sk-proj-...`. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-025`** | `HIGH` | [lesson-p09-03.json](file:///d:/Code%20Web/StudyAI/content/lessons/phase-09/lesson-p09-03.json#L29-L42) sửa đúng *đẳng biến hoán vị (permutation equivariance)* + cộng $X_0 = E + P$ + cài đặt Sinusoidal PE; `p09-04` thêm `LayerNorm` cuối cho Pre-LN ViT; `p09-02` thêm Padding Mask & cảnh báo tràn `-1e9` dưới FP16 (`-65504`); `p09-05` nêu rõ giới hạn mẫu âm InfoNCE; `lab-13-attention` có nút bật/tắt chia $\sqrt{d_k}$. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-026`** | `HIGH` | `dsa-05` đối chiếu bảng `[lo, hi]` vs `[lo, hi)`; `dsa-04, 07, 08, 10` bổ sung đủ `deque`/Floyd, duyệt cây, DFS, `@lru_cache` & bảng 2D LCS; `eng-02` hỗ trợ đường dẫn Windows `\Lib\`; `eng-10` cập nhật `weights_only=True` PyTorch 2.6+; [lesson-eng-12.json](file:///d:/Code%20Web/StudyAI/content/lessons/track-b/lesson-eng-12.json#L33-L40) tách từ theo ranh giới token chặn hoàn toàn lỗi khớp từ con (`sample`/`amp`). | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-027`** | `HIGH` | [src/app/resources/page.tsx](file:///d:/Code%20Web/StudyAI/src/app/resources/page.tsx#L17-L331) bỏ hoàn toàn `.slice(0, 8)`, thêm tìm kiếm toàn cục `542` bài, nhãn `Upstream 00..19` và huy hiệu `ORIGINAL_ENGLISH · UNREVIEWED_IMPORT · 0 HUMAN_REVIEWED`; `SOURCE_CATALOG.json` bổ sung đủ 6 bài báo gốc arXiv (`ResNet`, `U-Net`, `CLIP`, `RAG`, `LoRA`, `SAM`) + tài liệu Matplotlib/FastAPI/OWASP LLM (`45` nguồn HTTP 200). | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-014..016`** | `MEDIUM` | Công bố minh bạch ranh giới mô phỏng Pyodide vs thực thi GPU/WSL2 (`014`); chuẩn hóa `100%` lệnh `.\\.venv\\Scripts\\python.exe` trên cả 9 dự án và nâng cấp [run_ablation.py](file:///d:/Code%20Web/StudyAI/projects/research-extension/reference/run_ablation.py) lên thực nghiệm `3x8x8` RGB Shortcut Learning + Symmetric `INT8` (`4.0x` nén trọng số) đa seed kèm Bootstrap 95% CI (`015`); đóng khung hộp xám CLIP, cầu nối C++/CUDA TensorRT và mở rộng DSA (`016`). | **`RESOLVED_VERIFIED`** |

---

## 3. Tổng Hợp Phán Quyết & Điểm Rubric 100 Theo Từng Batch (`Batch 01–14`)

| Batch | Phạm vi học phần | Số bài | `APPROVED` | `APPROVED_WITH_MINOR_FIXES` | Điểm TB (`/100`) | Điểm Thấp nhất (`/100`) |
|---|---|---:|---:|---:|---:|---:|
| `batch-01` | Phase 0 + Phase 1 (`p01-01..08`) | 9 | 8 | 1 | `97.94` | `96.5` |
| `batch-02` | Phase 1 (`p01-09..16`) | 8 | 7 | 1 | `97.69` | `96.5` |
| `batch-03` | Phase 2 Data/Git/SQL/HTTP (`p02-01..10`) | 10 | 1 | 9 | `95.55` | `95.0` |
| `batch-04` | Phase 3 Math Foundations (`p03-01..10`) | 10 | 1 | 9 | `95.75` | `95.0` |
| `batch-05` | Phase 4 Classical ML (`p04-01..10`) | 10 | 0 | 10 | `95.55` | `95.0` |
| `batch-06` | Phase 5 Deep Learning & PyTorch (`p05-01..10`) | 10 | 0 | 10 | `95.30` | `94.0` |
| `batch-07` | Phase 6 CNN & Computer Vision (`p06-01..10`) | 10 | 1 | 9 | `95.55` | `94.5` |
| `batch-08` | Phase 7 Embeddings & Visual Search (`p07-01..08`) | 8 | 5 | 3 | `96.44` | `94.5` |
| `batch-09` | Phase 8 Grounded RAG & Prod (`p08-01..08`) | 8 | 6 | 2 | `96.44` | `94.5` |
| `batch-10` | Phase 9 Attention, ViT, CLIP, VLM (`p09-01..08`) | 8 | 7 | 1 | `96.81` | `95.5` |
| `batch-11` | Phase 10 Detection, Seg, SAM, TAO (`p10-01..06`) | 6 | 2 | 4 | `95.50` | `94.5` |
| `batch-12` | Phase 11 Research Methodology (`p11-01..06`) | 6 | 3 | 3 | `96.17` | `94.5` |
| `batch-13` | Track A Coding Interview DSA (`dsa-01..10`) | 10 | 9 | 1 | `97.00` | `96.0` |
| `batch-14` | Track B Technical English (`eng-01..12`) | 12 | 4 | 8 | `96.12` | `95.5` |
| **Toàn khóa** | **`125` bài học Core (Phases 0–11 + Tracks A/B)** | **`125`** | **`54`** | **`71`** | **`96.26`** | **`94.0`** |

---

## 4. Ghi Nhận Giới Hạn Học Thuật Trung Thực (Non-Blocking `LOW` Notes cho Giai Đoạn 6)

Để đảm bảo tính trung thực tuyệt đối trước kỳ kiểm định độc lập cuối cùng (`professor-final` ở Giai đoạn 6), Hội đồng Giáo sư ghi nhận 4 điểm giới hạn nhỏ hoàn toàn minh bạch (không vi phạm điều kiện nghiệm thu nhưng không được thổi phồng):
1. **Chưa có chuyên gia con người ký duyệt (`0 HUMAN_REVIEWED`)**: Toàn bộ 125 bài học, 315 bài tập, 14 bài đánh giá và 153 thuật ngữ đều do AI biên soạn và AI kiểm định kỹ thuật độc lập; nhãn hiển thị trên UI đã trung thực 100%.
2. **Mô phỏng trình duyệt cho bài tập chấm tự động ở 8 bài GPU/WSL2 (`V3-ACAD-014`)**: Các bài `p07-06`, `p08-07`, `p10-01/02/05/06`, `p11-03/04` chạy bài tập tự động trên Pyodide (Python thuần) song song với hướng dẫn lệnh thực thi cục bộ/WSL2 và 9 dự án `.venv` thực tế (đã trừ `2.0` điểm trung thực trên Rubric của 8 bài này).
3. **Độ sâu bộ test phụ ở một số bài code nền tảng Phases 2–6**: `56` bài học vẫn còn bài tập lập trình dùng `2` test cases (`1 VISIBLE + 1 HIDDEN` kèm `negativeMutants` kiểm tra AST) và `2` bài Phase 5 (`p05-05`, `p05-10`) mới dừng ở `L4 DEBUG_REPAIR` chưa có `L5 COLD_START` riêng (đã phản ánh trung thực vào nhóm `APPROVED_WITH_MINOR_FIXES`, điểm `94.0–95.5`).
4. **Thiết kế biến can thiệp gộp trong `projects/research-extension/reference/run_ablation.py`**: Kịch bản `spatial_focus_l2norm_int8_quant` bật đồng thời cả lọc vùng tâm 4x4 + chuẩn hóa L2 lẫn lượng tử hóa đối xứng INT8 so với baseline FP32; đối với sinh viên mở rộng thành báo cáo nghiên cứu thực thụ cho Qualcomm/NVIDIA, nên tách thêm nhánh trung gian `spatial_focus_l2norm_fp32` (bảng giai thừa $2\times 2$) để cô lập hoàn toàn đóng góp của từng nhân tố theo đúng tinh thần `lesson-p11-04`.
