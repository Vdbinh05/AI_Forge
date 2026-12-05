# Báo Cáo Tái Kiểm Định Học Thuật Độc Lập — Đợt 3A (Wave 3A Professor Re-Audit)

- **Hội đồng Kiểm định**: `AGENT 5 — INDEPENDENT PROFESSOR` (`@professor`, độc lập hoàn toàn với `@builder`, giữ quyền phủ quyết học thuật VETO)
- **Thời điểm hoàn tất tái kiểm định**: `2026-12-05T22:30:00+07:00`
- **Phạm vi tái kiểm định Đợt 3A (Chỉ đọc 100% đối với mã nguồn & học liệu)**:
  1. Toàn bộ nền tảng kiểm soát tiến độ, đồ thị tiên quyết DAG, máy trạng thái Mastery, chống gian lận trắc nghiệm/tự luận/biên lai cục bộ và bộ kiểm tra tự động (`src/lib/**`, `src/components/**`, `scripts/**`, `content/curriculum/CURRICULUM_GRAPH.json`).
  2. Toàn bộ **17/17 bài học cốt lõi thuộc Batch 01 & Batch 02** (`lesson-p00-01` và `lesson-p01-01` đến `lesson-p01-16`), **52/52 bài tập thực hành Phase 0–1** (bao gồm 6 bài `L5 COLD_START` mới và 9 bài biến thể `variantOfExerciseId` mới tại `content/exercises/phase-01-vertical.json` & `content/exercises/phase-00-02.json`), cùng `content/assessments/ASSESSMENTS.json` (`assess-diag-00`, `assess-p01-mastery`, `p02-q6`).
- ** Tuyên bố trung thực nguồn gốc**: Toàn bộ nhận định dưới đây dựa trên đọc kiểm tra từng dòng mã nguồn/JSON và chạy thực thi đối chứng bằng Python 3.13 (`0 HUMAN_REVIEWED`).

---

## 1. Kết Luận Tổng Thể Đợt 3A (Executive Verdict)

1. **Đối với Học liệu Phase 0 & Phase 1 Python Recovery (`Batch 01–02`: 17 bài học, 52 bài tập)**: **ĐẠT CHUẨN KIỂM ĐỊNH HỌC THUẬT ĐỢT 3A**
   - **Chuyển dịch phán quyết 17 bài học**: Từ `0 APPROVED / 0 APPROVED_WITH_MINOR_FIXES / 17 MAJOR_REVISION_REQUIRED` ở Giai đoạn 2 lên **`12 APPROVED` (`70.6%`) và `5 APPROVED_WITH_MINOR_FIXES` (`29.4%`, chỉ còn góp ý tinh chỉnh mức `LOW`), `0 MAJOR_REVISION_REQUIRED`, `0 REJECTED`**.
   - 100% bài học (`17/17`) đã được viết sâu từ `341` đến `640` từ giải thích từng bước có cầu nối C++ $\rightarrow$ Python chuẩn xác, `17/17` `runnableCodeExample` chạy thực tế khớp 100% `expectedOutput`, `16/16` bài Phase 1 có ít nhất 1 bài `COLD_START` bắt buộc, và `52/52` bài tập Phase 0–1 đạt 100% kiểm thử thực thi + bác bỏ toàn bộ `negativeMutants` (không còn bất kỳ cụm `"biểu thức tương ứng"`, toán tử tách dấu `+ =` hay lộ code ở gợi ý L1–L4).
2. **Đối với Sổ cái Vấn đề Học thuật (`docs/v3/ACADEMIC_ISSUES.json`)**:
   - **Đã xác minh đóng thành công (`RESOLVED_VERIFIED`)**: **`8/27` vấn đề** (gồm **3 `CRITICAL`**: `V3-ACAD-002`, `V3-ACAD-017`, `V3-ACAD-019`; **4 `HIGH`**: `V3-ACAD-004`, `V3-ACAD-005`, `V3-ACAD-007`, `V3-ACAD-008`; **1 `MEDIUM`**: `V3-ACAD-013`).
   - **Còn mở (`OPEN`)**: **`19/27` vấn đề** (`3 CRITICAL`, `13 HIGH`, `3 MEDIUM`), bao gồm **2 lỗ hổng lách bộ chấm điểm hệ thống còn sót lại trong code Wave 3A (`V3-ACAD-006`, `V3-ACAD-009`)** bắt buộc `@builder` phải vá ngay ở đầu Wave 3B cùng với học liệu các Phase 2–11.

---

## 2. Kiểm Định Hệ Thống Nền Tảng, Đồ Thị DAG & Cơ Chế Chống Gian Lận

### 2.1. Các Hạng Mục Đã Xác Minh Thành Công (`RESOLVED_VERIFIED`)

| Mã vấn đề | Mức độ gốc | Kết quả kiểm chứng độc lập trên mã nguồn & thực thi | Trạng thái mới |
|---|---|---|---|
| **`V3-ACAD-002`** | `CRITICAL` | Trong [prerequisites.ts](file:///d:/Code%20Web/StudyAI/src/lib/curriculum/prerequisites.ts#L232-L249) và [mastery.ts](file:///d:/Code%20Web/StudyAI/src/lib/assessments/mastery.ts#L269-L384), hành động bấm `"Đánh dấu đã đọc"` chỉ đặt trạng thái `LEARNING` và **không còn được đưa vào `availableEvidence` / `completedRefIds`**. Bài học chỉ mở khóa nút kế tiếp (`PRACTICED`) khi giải đậu **100% bài tập `core` bắt buộc**. Bảng `exerciseStates` trong Dexie v3 ([db.ts](file:///d:/Code%20Web/StudyAI/src/lib/storage/db.ts#L63-L77), đồng bộ sao lưu tại [backup.ts](file:///d:/Code%20Web/StudyAI/src/lib/storage/backup.ts#L31-L83)) lưu bền vững cờ `everUsedSolutionReveal` qua thao tác F5 tải lại trang; chỉ khi giải sạch (`<= L4`) bài biến thể `variantOfExerciseId` mới khôi phục tín chỉ độc lập. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-017`** | `CRITICAL` | Đã chạy thực thi kiểm chứng toàn bộ **18 `negativeMutants`** của 13 bài tập từng chết vì `NameError` (bao gồm cả các bài `ListNode`/`TreeNode` trong `phase-07-11-tracks.json`): **0 lỗi `NameError` hay `SyntaxError`**, tất cả đều định nghĩa đúng hàm/lớp mục tiêu và bị bộ test bác bỏ đúng bản chất logic. Đồng thời [validate.mjs](file:///d:/Code%20Web/StudyAI/scripts/validate-content/validate.mjs#L684-L698) và [verify.py](file:///d:/Code%20Web/StudyAI/scripts/check-examples/verify.py#L268-L318) đã khóa chặt bằng phân tích AST. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-019`** | `CRITICAL` | Toàn bộ các mục tiêu cam kết bị khuyết ở Phase 0–1 đã được biên soạn đầy đủ kèm bài tập kiểm chứng thực chất (chi tiết ở Mục 3 bên dưới). | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-004`** | `HIGH` | Kiểm tra tự động toàn bộ `125` bài học, `14` bài đánh giá và `9` dự án trong [CURRICULUM_GRAPH.json](file:///d:/Code%20Web/StudyAI/content/curriculum/CURRICULUM_GRAPH.json) xác nhận **`0` bài học nhánh cụt (`out_deg == 0`)**, đồ thị phi chu trình (DAG 100%) và đồng bộ 1-1 với trường `prerequisites` trong từng tệp bài học. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-005`** | `HIGH` | `assess-diag-00` đã được gỡ bỏ phụ thuộc ngược vào `lesson-p00-01` (`prerequisites: []`), còn `lesson-p01-01` yêu cầu `["lesson-p00-01", "assess-diag-00"]`, xóa bỏ hoàn toàn nghịch lý kẹt mở khóa ở `/onboarding`. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-007`** | `HIGH` | [ExerciseCard.tsx](file:///d:/Code%20Web/StudyAI/src/components/ExerciseCard.tsx#L91-L150) ghi nhận bền vững `wrongChoiceAttempts` vào `exerciseStates` ngay khi chọn sai lần đầu ở câu `MCQ` / `PREDICT_OUTPUT`, chấm dứt lỗ hổng bấm dò 4 đáp án vẫn nhận `solvedIndependently: true`. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-008`** | `HIGH` | Cả câu thi cổng `p02-q6` ([ASSESSMENTS.json](file:///d:/Code%20Web/StudyAI/content/assessments/ASSESSMENTS.json#L550-L555), `_ConnProxy`) lẫn bài tập `ex-p02-09-sqlite-query` ([phase-00-02.json](file:///d:/Code%20Web/StudyAI/content/exercises/phase-00-02.json#L3773-L3777), `_ParamGuardConn` + negative mutant f-string) đã ép buộc câu truy vấn SQL phải dùng dấu hỏi chấm `'?'` và truyền tuple tham số riêng biệt. | **`RESOLVED_VERIFIED`** |
| **`V3-ACAD-013`** | `MEDIUM` | Đã sửa chính xác liên kết `lab-01-vector-cosine` (`lesson-p07-01`), `lab-15-iou-dice` (`lesson-p10-03`), cập nhật đúng `vocabularyKeys` (`lesson-p10-06`), và bổ sung quét regex toàn cục `lab-\d{2}-...` tại [validate.mjs](file:///d:/Code%20Web/StudyAI/scripts/validate-content/validate.mjs#L924-L930). | **`RESOLVED_VERIFIED`** |

*Ghi nhận thêm về tiến độ nền tảng tốt*:
- [planner.ts](file:///d:/Code%20Web/StudyAI/src/lib/scheduling/planner.ts#L34-L117) đã gắn mỏ neo `afterRefId` cho toàn bộ bài ôn tập `EXTRA_PRACTICE` (chỉ xuất hiện sau bài học gốc, khắc phục triệt để `USR-B-03`), và Track B (`lesson-eng-01..12`) đã nối đủ cạnh tiên quyết chéo từ Phase 1–6.
- [pyodideHarness.ts](file:///d:/Code%20Web/StudyAI/src/lib/code-runner/pyodideHarness.ts) và [errorHints.ts](file:///d:/Code%20Web/StudyAI/src/lib/code-runner/errorHints.ts) đã đánh giá biểu thức AST một lần để in rõ `Nhận được <actual> != kỳ vọng <expected>` cho test `VISIBLE` (giấu biểu thức ở test `HIDDEN`), lọc gọn traceback về đúng dòng code người học, và chẩn đoán chính xác các lỗi cú pháp quen tay từ C++ (`else if`, `&&`, `||`, `!`, `++`, `x = ds.sort()`).
- [LessonDetailClient.tsx](file:///d:/Code%20Web/StudyAI/src/components/LessonDetailClient.tsx#L309-L324) đã hiển thị trực tiếp khối sơ đồ `diagramMermaidOrSvgNote` và gắn nhãn rõ `"Tài liệu tra cứu chính thức (Tự chọn — không tính vào trần 420 phút/tuần)"` ở dòng `529–555`.

---

### 2.2. HAI LỖ HỔNG NGHIÊM TRỌNG CÒN TỒN ĐỌNG TRONG MÃ NGUỒN WAVE 3A (BẮT BUỘC VÁ Ở WAVE 3B)

> [!CAUTION]
> Kiểm định độc lập bằng thực thi đối chứng trên mã nguồn mới của Wave 3A đã phát hiện **2 lỗi nghiêm trọng** tại bộ chấm tự luận (`V3-ACAD-006`) và bộ xác thực biên lai dự án cục bộ (`V3-ACAD-009`). Cả hai vấn đề này được giữ trạng thái **`OPEN` (`HIGH`)** và **bắt buộc `@builder` phải sửa dứt điểm trước khi nghiệm thu cuối**.

#### Lỗ hổng Tồn đọng 1 — `V3-ACAD-006`: Copy-paste nguyên văn câu hỏi vẫn ĐẬU `7/13` câu tự luận Cổng Mastery, và câu tiếng Anh `eng-q5` chấm ĐẢO NGƯỢC NGÔN NGỮ (viết chuẩn tiếng Anh bị đánh TRƯỢT, viết tiếng Việt lại ĐẬU!)

1. **Bằng chứng Lỗi 1A (Prompt-Echo Bypass trên `7/13` câu `RUBRIC_SELF_REVIEW`)**:
   - Trong [mastery.ts](file:///d:/Code%20Web/StudyAI/src/lib/assessments/mastery.ts#L86-L130), dù chú thích ở dòng `102` ghi *"never from promptMarkdownVi"*, hàm `extractConceptCluster(item)` thực tế lấy mọi ký hiệu trong `` `...` `` và từ khóa từ `rubricChecklistVi` **mà không hề loại trừ những từ/ký hiệu vốn đã xuất hiện sẵn trong `question.promptMarkdownVi`**, đồng thời không có bước kiểm tra độ trùng lặp văn bản với chính đề bài.
   - Kiểm chứng thực nghiệm trên toàn bộ `13` câu `RUBRIC_SELF_REVIEW` của các Cổng Mastery cho thấy chỉ cần **copy nguyên văn `question.promptMarkdownVi` dán vào ô trả lời**, hàm `validateRubricSelfReview` vẫn trả về **`true` (`PASSED`) ở `7/13` câu**:
     - `p01-q4` (`assess-p01-mastery`), `p05-q6`, `p07-q5`, `p09-q5`, `p10-q5`, `p11-q5`, và `dsa-q5`!
2. **Bằng chứng Lỗi 1B (Đảo ngược ngôn ngữ nghiêm trọng tại `eng-q5` — `assess-eng-mastery`)**:
   - Tại câu thi viết tiếng Anh `eng-q5` ([phase-07-11-tracks.json](file:///d:/Code%20Web/StudyAI/content/assessments/phase-07-11-tracks.json#L747-L756)), đề bài yêu cầu: *"Viết bằng tiếng Anh 2–3 câu ngắn tóm tắt một bài học kỹ thuật hoặc đánh đổi phần cứng..."*.
   - Tuy nhiên, ý thứ hai của `rubricChecklistVi` là chuỗi tiếng Việt thuần không có bất kỳ backtick tiếng Anh nào: `"Có hành động kỹ thuật chủ động và kết quả/đánh đổi định lượng bằng tiếng Anh chuẩn xác"`.
   - Do đó, `extractConceptCluster` tạo ra cụm từ khóa bắt buộc số 2 gồm toàn các từ tiếng Việt: `['hành', 'động', 'thuật', 'chủ', 'kết', 'quả/đánh', 'đổi', 'định', 'lượng', 'chuẩn', 'xác']`!
   - **Hệ quả thực nghiệm**:
     - Một câu trả lời **viết chuẩn 100% bằng tiếng Anh** (*"Because our RTX 4060 laptop GPU only has 8GB VRAM, training ViT-B/16 with batch size 64 triggered CUDA out-of-memory errors. Therefore, we enabled AMP fp16 and reduced batch size to 16, lowering peak memory to 5.2 GB while preserving 91.4% F1."*) không chứa từ tiếng Việt nào ở Cụm 2 nên nhận `matchedClusters = 1/2` $\rightarrow$ **LUÔN BỊ CHẤM TRƯỢT (`false`)!**
     - Ngược lại, một câu **viết 100% bằng tiếng Việt** (*"Vì dự án gặp ràng buộc 8GB VRAM trên GPU nên hành động kỹ thuật chủ động của tôi là giảm batch xuống 16, mang lại kết quả định lượng ổn định không tràn bộ nhớ."*) khớp cả `'8gb vram'`, `'vì'/'nên'` (do `REASONING_MARKERS` dùng chung cho cả Việt/Anh!) lẫn `'hành động'`, `'định lượng'` $\rightarrow$ **LẠI ĐƯỢC CHẤM ĐẬU (`true`)!**
3. **Yêu cầu sửa bắt buộc cho `@builder`**:
   - (a) Từ chối ngay mọi câu trả lời có độ chồng lấp token (Jaccard / containment similarity) cao bất thường (ví dụ `>= 0.70`) so với `normalizeText(question.promptMarkdownVi)`, **và** trong mỗi cụm `extractConceptCluster`, ưu tiên đối chiếu các thuật ngữ giải thích mới không nằm sẵn trong câu hỏi (hoặc trừ tập token của `promptMarkdownVi` khi cụm có đủ từ khóa giải thích riêng).
   - (b) Với câu có `expectsEnglishWriteup === true` (`eng-q5`): bắt buộc kiểm tra tỷ lệ từ tiếng Anh ASCII (từ chối văn bản chứa nhiều nguyên âm có dấu tiếng Việt), chỉ chấp nhận từ nối tiếng Anh (`because`, `therefore`, `thus`, `so that`, `by`, `reducing`, `resulting in`, `->`...), và bổ sung từ khóa hành động/kết quả bằng tiếng Anh (`reduced`, `enabled`, `improved`, `lowered`, `accuracy`, `f1`, `latency`, `ms`, `%`, `gb`...) cho Cụm 2 của `eng-q5`!

#### Lỗ hổng Tồn đọng 2 — `V3-ACAD-009`: Lách biên lai xác thực Project Studio bằng cờ `--target reference` mà không cần viết code

1. **Bằng chứng mã nguồn**:
   - Trong [scripts/verify-projects/verify.mjs](file:///d:/Code%20Web/StudyAI/scripts/verify-projects/verify.mjs#L86-L100) và dòng `227`, CLI cho phép chạy `npm run verify:project -- <projectId> --target reference` (chạy kiểm thử trên thư mục lời giải mẫu `reference/` có sẵn trên máy thay vì thư mục `starter/` của người học!).
   - Ở dòng `93–98`, `buildProjectReceipt` ký chuỗi `aiforge-project-receipt-v1|${projectId}|${filesSha256Prefix}|${counts.ran}|${counts.skipped}` **không hề ghi nhận biến `targetVariant` (`starter` vs `reference`)** và [localReceipt.ts](file:///d:/Code%20Web/StudyAI/src/lib/code-runner/localReceipt.ts#L250-L366) cũng không kiểm tra biên lai được sinh từ `starter/` đã được người học chỉnh sửa khác với bản gốc chưa.
   - Do đó, người học chỉ cần gõ `npm run verify:project -- proj-1-image-classifier --target reference` rồi dán mã `AIFORGE-PROJECT-RECEIPT-V1:...` vừa in ra vào [ProjectStudioClient.tsx](file:///d:/Code%20Web/StudyAI/src/components/ProjectStudioClient.tsx) là vượt qua cổng nghiệm thu của tất cả 9 Mini-Project & Portfolio Project với **0 dòng code tự viết**!
2. **Yêu cầu sửa bắt buộc cho `@builder`**:
   - Chỉ phát hành biên lai `AIFORGE-PROJECT-RECEIPT-V1` khi `targetVariant === 'starter'` (khi chạy `--target reference` để kiểm thử nội bộ CI, chỉ in kết quả test và **tuyệt đối không in biên lai hoàn thành cho người học**), đồng thời kiểm tra băm của thư mục `starter/` hiện tại phải **khác với băm `starter/` ban đầu** (chứng minh người học đã thực sự viết code vào `starter/`).

#### Lưu ý Tinh chỉnh Nhẹ (`LOW`) về Khôi phục Trạng thái `MASTERED`

- Trong [mastery.ts](file:///d:/Code%20Web/StudyAI/src/lib/assessments/mastery.ts#L293-L311), nếu một bài tập cụ thể bị đánh dấu `everTainted` (do lỡ bấm nhầm phương án ở lần thử đầu trên câu `PREDICT_OUTPUT` như `ex-p01-04-predict-range`, `ex-p01-06-predict-copy`, `ex-p01-09-predict-default-trap`, hoặc lỡ mở L6 ở một bài chưa có `variantOfExerciseId` 1-1), bài học vẫn lên `PRACTICED` và `ASSESSMENT_PASSED` bình thường (không gây kẹt lộ trình), nhưng hiện chưa có đường để người học chuộc lại trạng thái `MASTERED` cho bài tập đó.
- **Khuyến nghị gọn**: Trong `computeEffectiveLessonExerciseSets`, nếu một bài học có ít nhất 1 bài biến thể được giải sạch (`<= L4`), có thể cho phép nó khôi phục tín chỉ độc lập ở cấp bài học, hoặc bổ sung thêm biến thể ngắn cho 3 câu `PREDICT_OUTPUT` của `p01-04`, `p01-06`, `p01-09`.

---

## 3. Kết Quả Tái Kiểm Định Chi Tiết 17 Bài Học Thuộc Batch 01 & Batch 02

Toàn bộ `17/17` bài học và `52/52` bài tập đi kèm đã được đọc kiểm tra lại từng dòng và chạy kiểm chứng thực thi tự động (`0` lỗi thực thi ví dụ, `0` lỗi lời giải mẫu, `0` lỗi negative mutant):

| STT | Mã bài học | Số từ Giải thích (Mới vs Cũ) | Điểm nhấn Nâng cấp Khoa học, Sư phạm (C++ Bridge) & Bài tập Thực hành | Phán quyết Đợt 3A |
|---:|---|---|---|---|
| 1 | `lesson-p00-01` | `640` *(cũ: ~145)* | Giải nghĩa thân thiện các từ viết tắt phần cứng ngày đầu; bổ sung mục làm quen `def`/`return`, `/` vs `//` (nêu rõ `-5 // 2 == -3` khác `-2` của C++); sửa tham chiếu UI sang khung dọc bên dưới; gỡ deadlock `assess-diag-00`; thêm biến thể `ex-p00-01-variant-floor-neg`. | **`APPROVED`** |
| 2 | `lesson-p01-01` | `460` *(cũ: ~130)* | Đối chiếu tường minh hộp biến C++ với Name Binding trên heap, `==` vs `is` (cảnh báo interning `-5..256`), sơ đồ ASCII con trỏ; khử `if/else` sớm ở `ex-p01-01-clone-and-tag`; thêm biến thể `ex-p01-01-variant-safe-replace`. | **`APPROVED`** |
| 3 | `lesson-p01-02` | `390` *(cũ: ~115)* | Giải thích sai số nhị phân IEEE-754 `0.1 + 0.2`, lưu ý bắt buộc `abs_tol=1e-9` khi so với `0.0` trong `math.isclose`, chia sàn số âm `-7 // 2 == -4`; test ẩn `ex-p01-02-stdin-summary` chạy lại với stdin mới chặn cứng hardcode; thêm biến thể `ex-p01-02-variant-batch-steps`. | **`APPROVED`** |
| 4 | `lesson-p01-03` | `445` *(cũ: ~110)* | Phân biệt Falsy (`0.0`, `[]`) với `is None`, short-circuit trả về toán hạng thực, bỏ tham chiếu sớm tới `assess-p01-mastery`; thêm biến thể `ex-p01-03-variant-compare-refs`. *(Góp ý `LOW`: thêm 1 dòng nhắc chú thích kiểu `: float -> bool` khi lần đầu xuất hiện ở `starterCode`).* | **`APPROVED_WITH_MINOR_FIXES`** |
| 5 | `lesson-p01-04` | `415` *(cũ: ~95)* | Bổ sung trọn vẹn `while`, `break`, `continue`, `zip(..., strict=True)` Python 3.10+ và bài viết mới từ trang trắng `ex-p01-04-coldstart-early-stop` (`L5 COLD_START`). *(Góp ý `LOW`: thêm đường khôi phục `MASTERED` cho `ex-p01-04-predict-range`).* | **`APPROVED_WITH_MINOR_FIXES`** |
| 6 | `lesson-p01-05` | `403` *(cũ: ~90)* | Bảng đối chiếu chỉ số dương/âm trực quan, phân tích $\Theta(N^2)$ khi nối `+=` so với $\Theta(N)$ của `"".join(...)`; khử List Comprehension sớm ở `ex-p01-05-log-parser`; nối cạnh DAG `p01-05 -> p01-06`; thêm biến thể `ex-p01-05-variant-slug-join`. | **`APPROVED`** |
| 7 | `lesson-p01-06` | `376` *(cũ: ~95)* | Giải thích mảng động con trỏ PyObject, `.append` vs `.extend`, bẫy `[[0]*cols]*rows`, `copy.deepcopy`; sửa đúng tên hàm mutant `make_grid`; thêm bài mới `ex-p01-06-coldstart-deepcopy-batch` (`L5 COLD_START`). *(Góp ý `LOW`: đường khôi phục `MASTERED` cho `ex-p01-06-predict-copy`).* | **`APPROVED_WITH_MINOR_FIXES`** |
| 8 | `lesson-p01-07` | `386` *(cũ: ~85)* | Dạy rõ bẫy `(224)` vs `(224,)`, giải nén mở rộng `b, c, *spatial = shape`, điều kiện đệ quy của `hashable`; viết mới `ex-p01-07-dict-key-tuple` không còn dùng `set()`/comprehension nhảy cóc; nối cạnh DAG `p01-07 -> p01-08`. | **`APPROVED`** |
| 9 | `lesson-p01-08` | `403` *(cũ: ~95)* | Bảng băm $O(1)$ trung bình, thứ tự chèn của `dict` Python 3.7+ so với `std::map` C++, `{}` vs `set()`, `.remove` vs `.discard`; thêm biến thể `ex-p01-08-variant-unseen-labels`. | **`APPROVED`** |
| 10 | `lesson-p01-09` | `392` *(cũ: ~88)* | Bổ sung xuất sắc đối chiếu **Mutation (`v.append`) vs Rebinding (`v = [999]`)** trong Call-by-Sharing so với `T&` C++, thời điểm định giá `__defaults__`, Type Hints Python 3.10+ và bài mới `ex-p01-09-coldstart-typed-config` (`L5 COLD_START`). *(Góp ý `LOW`: câu bẫy khó `ex-p01-09-predict-default-trap` nên có biến thể khôi phục `MASTERED`).* | **`APPROVED_WITH_MINOR_FIXES`** |
| 11 | `lesson-p01-10` | `383` *(cũ: ~82)* | Quy tắc 4 tầng LEGB, nguyên nhân `UnboundLocalError`, bẫy late-binding closure `lambda`, ví dụ chạy `nonlocal`, tính ổn định $O(n \log n)$ của Timsort; đồng bộ mutant `top_passed_names`; thêm biến thể `ex-p01-10-variant-legb-closure`. | **`APPROVED`** |
| 12 | `lesson-p01-11` | `341` *(cũ: 64)* | **Lột xác hoàn toàn từ bài cụt 64 từ**: dạy đầy đủ `with open(..., encoding="utf-8")` (RAII), phân biệt `'r'`/`'w'`/`'a'`, `pathlib.Path`, `json.dump`/`load` vs `dumps`/`loads`; thêm ví dụ chạy thật trên `tempfile` và bài `L5 COLD_START` mới `ex-p01-11-file-utf8-checkpoint`. | **`APPROVED`** |
| 13 | `lesson-p01-12` | `393` *(cũ: ~78)* | Đủ 4 nhánh `try / except / else / finally` trong cả lý thuyết lẫn code chạy, EAFP vs LBYL, `raise ... from exc`; vá lỗ hổng nghiệm âm `(1.2, -0.1, -0.1)` và đồng bộ mutant tại `ex-p01-12-custom-validation`. | **`APPROVED`** |
| 14 | `lesson-p01-13` | `345` *(cũ: ~80)* | Giải thích bẫy trùng tên tệp chuẩn trong `sys.path`, cơ chế `spawn` của `multiprocessing` / `DataLoader` trên Windows 11 bắt buộc có `if __name__ == "__main__":`, bộ tứ `Counter`, `defaultdict`, `deque`, `heapq` và bài mới `ex-p01-13-coldstart-group-by-label`. *(Góp ý `LOW`: `estMinutes: 30` hơi sát so với ~38 phút thực tế).* | **`APPROVED_WITH_MINOR_FIXES`** |
| 15 | `lesson-p01-14` | `370` *(cũ: 61)* | **Mở rộng toàn diện từ bài nén 61 từ**: dạy rõ `self`, Class vs Instance Attribute, **kế thừa lớp & `super().__init__()`** nối thẳng sang `torch.nn.Module`, `__len__`/`__getitem__`/`__repr__`, `@dataclass` + `field(default_factory=list)` kèm bài biến thể mới `ex-p01-14-variant-exp-dataclass`. | **`APPROVED`** |
| 16 | `lesson-p01-15` | `496` *(cũ: ~85)* | Quy trình 4 bước đọc Traceback từ đáy, bảng chẩn đoán 6 ngoại lệ cốt lõi cho sinh viên C++, bẫy `.sort()` trả `None`, và bài tổng hợp mới `ex-p01-15-coldstart-triage-pipeline` (`L5 COLD_START`). | **`APPROVED`** |
| 17 | `lesson-p01-16` | `370` *(cũ: ~76)* | Kiến trúc tách hàm thuần túy khỏi I/O, 4 nhóm unit test bắt buộc; thiết kế lại hoàn toàn `ex-p01-16-assert-suite` yêu cầu **người học tự viết hàm kiểm thử `assert`** được chấm bằng Mutation Testing, làm rõ đặc tả `max(0, budget - total)` ở `ex-p01-16-cli-checkpoint-core`, thêm biến thể `ex-p01-16-variant-precision-impl`. | **`APPROVED`** |

---

## 4. Cập Nhật Bảng Tổng Hợp Ma Trận 125 Bài Học & Trọng Tâm Cho Đợt 3B (Wave 3B)

### 4.1. Thống Kê Ma Trận 125 Bài Học (`docs/v3/LESSON_AUDIT_MATRIX.json`)

| Trạng thái Phán quyết | Sau Giai đoạn 2 (Baseline) | Sau Tái kiểm định Đợt 3A | Thay đổi |
|---|---:|---:|---:|
| **`APPROVED`** | `0` | **`12`** | `+12` |
| **`APPROVED_WITH_MINOR_FIXES`** | `21` | **`26`** | `+5` |
| **`MAJOR_REVISION_REQUIRED`** | `102` | **`85`** | `-17` |
| **`REJECTED`** | `2` | **`2`** | `0` *(chờ Wave 3B sửa `p04-01`, `p04-04`)* |
| **`UNREVIEWED`** | `0` | **`0`** | `0` |
| **Tổng số bài Core** | **`125`** | **`125`** | — |

### 4.2. Yêu Cầu Bắt Buộc Khi Chuyển Sang Đợt 3B (Wave 3B: Batches 03–09 + Vá 2 Lỗ Hổng Hệ Thống)

1. **Ưu tiên số 0 (Vá ngay 2 lỗ hổng chống gian lận còn mở từ Wave 3A)**:
   - Sửa `validateRubricSelfReview` trong `src/lib/assessments/mastery.ts` + `eng-q5` trong `content/assessments/phase-07-11-tracks.json` để: (a) chặn hoàn toàn copy-paste `promptMarkdownVi` trên cả 13/13 câu tự luận, và (b) chấm ĐẬU câu trả lời tiếng Anh chuẩn xác đồng thời từ chối văn bản tiếng Việt trên `eng-q5` (`V3-ACAD-006`).
   - Sửa `scripts/verify-projects/verify.mjs` và `src/lib/code-runner/localReceipt.ts` chặn phát hành biên lai hoàn thành dự án từ `--target reference` và từ thư mục `starter/` chưa sửa đổi (`V3-ACAD-009`).
2. **Ưu tiên học thuật trọng tâm của Wave 3B (`Batches 03–09`: Phase 2 Data/SQL, Phase 3 Math, Phase 4 ML, Phase 5–6 PyTorch/CV, Phase 7–8 IR/RAG)**:
   - Giải quyết triệt để **2 bài `REJECTED`** ở Phase 4 (`lesson-p04-01` phải tính & in đối sánh `f1_score` thực sự thay vì chỉ đổi nhãn sang Accuracy trên tập lệch 80:20; `lesson-p04-04` phải thêm `"pandas"` vào `requiredPackages` và `SimpleImputer` cho nhánh `'cat'` — `V3-ACAD-001`).
   - Sửa toàn bộ lỗi khoa học đã chỉ định trong [PROFESSOR_REVISION_REQUESTS.md](file:///d:/Code%20Web/StudyAI/docs/v3/PROFESSOR_REVISION_REQUESTS.md): Pandas 3.0 Copy-on-Write `ChainedAssignmentError` & code Pandas/Matplotlib thật (`V3-ACAD-022`), Định lý Eckart–Young–Mirsky & công thức gộp `log_softmax` chuẩn giải tích số (`V3-ACAD-021`), `BatchNorm1d` vs `BatchNorm2d` khi `B=1` + ECE chia $M$ khoảng + `.to(device)` trên GPU (`V3-ACAD-023`), đặc tả Milvus `FLOAT_VECTOR` / WSL2 + công thức BM25 + Multi-stage Dockerfile 2 tầng + Token Bucket có thời gian + `KEY_RE` bắt khóa `sk-proj-...` (`V3-ACAD-024`), cùng các điểm mù bộ test toán học `cosine`/`F1` và gợi ý văn mẫu còn lại (`V3-ACAD-003`, `V3-ACAD-018`).
