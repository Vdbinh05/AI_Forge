# AI FORGE V3 — BÁO CÁO THẨM ĐỊNH HỌC THUẬT SƠ BỘ GIAI ĐOẠN 1 (`V3-P1-PROFESSOR-PRELIM`)

- **Hội đồng Kiểm định Độc lập**: `AGENT 5 — INDEPENDENT PROFESSOR` (`professor`)
- **Ngày thẩm định**: `2026-12-05`
- **Phạm vi thẩm định Giai đoạn 1**: Kiến trúc chương trình 3 tầng, Đồ thị Tiên quyết có hướng không chu trình (**DAG — Directed Acyclic Graph**, đồ thị có hướng không chu trình), Kế hoạch ngân sách 420 phút/tuần (`WEEKLY_PLAN.json`), Ma trận nghề nghiệp (`CAREER_SKILL_MATRIX.json`), 14 Cổng kiểm tra (`content/assessments/*.json`), 9 Dự án (`PROJECTS_STUDIO.json`, `projects/**`), 15 Phòng thí nghiệm tương tác (`src/lib/labs/engines.ts`), Cơ chế chấm điểm & Mastery (`src/lib/assessments/mastery.ts`, `src/lib/curriculum/prerequisites.ts`, `src/components/ExerciseCard.tsx`, `src/components/CodePlaygroundPanel.tsx`, `src/components/ProjectStudioClient.tsx`, `src/lib/code-runner/localReceipt.ts`), và hệ thống bài học/bài tập đại diện trên toàn bộ các Phase (`00..11`, `Track A`, `Track B`).
- **Tuyên bố Độc lập & Liêm chính Học thuật**:
  1. Báo cáo này được lập dựa trên việc đọc trực tiếp dữ liệu thô (`content/**`, `projects/**`, `src/**`, `scripts/**`) **trước** khi đối chiếu báo cáo lịch sử của V2 (`docs/overnight/FINAL_ACADEMIC_VERDICT.md`).
  2. Hội đồng **BÁC BỎ** việc sử dụng điểm số tự chấm `90.5 / 100` (`APPROVED`) của V2 làm bằng chứng chất lượng cho V3: quá trình kiểm tra mã nguồn và dữ liệu thô dưới đây đã phát hiện **16 vấn đề học thuật & kiểm định cụ thể** (`3 CRITICAL`, `9 HIGH`, `4 MEDIUM` — xem chi tiết tại [`docs/v3/ACADEMIC_ISSUES.json`](../ACADEMIC_ISSUES.json)) từng bị bỏ sót hoặc đánh giá thấp mức độ nghiêm trọng ở V2.
  3. Toàn bộ 125 bài học Core hiện có trạng thái `0 HUMAN_REVIEWED` (`121 AI_TECHNICALLY_REVIEWED`, `4 VIETNAMESE_AUTHORED`) và được khởi tạo trung thực ở mức `"UNREVIEWED"` trong [`docs/v3/LESSON_AUDIT_MATRIX.json`](../LESSON_AUDIT_MATRIX.json) để bước vào kiểm toán từng bài 100% ở Giai đoạn 2.

---

## 1. Kết luận Sơ bộ & Phán quyết Giai đoạn 1 (Executive Baseline Verdict)

| Hạng mục Đánh giá Sơ bộ | Trạng thái Hiện tại (Baseline V2/V2.1 -> V3) | Mức độ Rủi ro V3 | Phán quyết Sơ bộ của Professor |
|---|---|---|---|
| **Kiến trúc tổng thể & DAG tiên quyết** | `125` bài học, `14` cổng đánh giá, `9` dự án không có chu trình (`0` cycles), thứ tự `proj-1` (Tuần 12–13) trước `assess-p06-mastery` (Tuần 13) đã hợp lý; **NHƯNG** có **10/125 bài học là nhánh cụt** không bắt buộc trước cổng Mastery của chính Phase đó và có **nghịch lý khóa tiên quyết ở Phase 0** (`assess-diag-00` bị chặn bởi `lesson-p00-01`). | **CAO (`HIGH`)** | **CẦN CHỈNH SỬA CẤU TRÚC (`REVISION_REQUIRED`)** |
| **Ngân sách 420 phút/tuần (5.040 phút / 12 tuần)** | Con số danh nghĩa trong `WEEKLY_PLAN.json` khớp `4.680 <= 5.040 phút` (`335–415 phút/tuần`); **NHƯNG** bỏ sót thời gian thực của `14` bài đọc tiếng Anh (`readings.json`), dồn tải nhận thức quá nặng ở Tuần 6 (7 bài Toán), Tuần 8, Tuần 11 (`415/420m`), và chưa gắn nhãn "tự chọn" cho tài liệu ngoài (`90–240 phút/nguồn`). | **CAO (`HIGH`)** | **CẦN CÂN ĐỐI TẢI THỰC TẾ (`REVISION_REQUIRED`)** |
| **Domain A — Độ chính xác Khoa học (Scientific Correctness)** | Nền tảng công thức ở Toán/CV/Attention/IoU/Research nhìn chung chuẩn xác; **NHƯNG** phát hiện lỗi sai bản chất thước đo ngay tại `lesson-p04-01` (`pipe.score()` trả về Accuracy nhưng in nhãn `'Test F1 ready:'`), sai kết quả dự đoán tất định ở `lesson-p04-04` (`[0]` thay vì `[1]`), `3` bài Phase 4 dùng khoảng mờ `<~0.75-0.85>`, và `2` bài ghi sai mã Lab ID. | **NGHIÊM TRỌNG (`CRITICAL`)** | **CHẶN NGHIỆM THU NẾU CHƯA SỬA (`VETO IF UNFIXED`)** |
| **Domain B — Chất lượng Sư phạm cho SV C++ quên Python** | Khung bài 27 mục có ý đồ tốt (liên hệ C++, ngộ nhận, debug); **NHƯNG** `72/125` bài (`57.6%`) bị nén phần giải thích xuống `< 140` từ (như `lesson-p01-14` OOP chỉ có `61` từ!), `19` bài tập bị hỏng câu tiếng Việt thành chuỗi vô nghĩa `"biểu thức tương ứng"`, `54` gợi ý dán văn mẫu rập khuôn, và `0` sơ đồ trực quan được hiển thị. | **NGHIÊM TRỌNG (`CRITICAL`)** | **BẮT BUỘC NÂNG CẤP SÂU Ở GĐ 3 (`MAJOR UPGRADE`)** |
| **Domain C — Độ giá trị Kiểm tra & Chống học vẹt / Lộ đáp án** | Có sandbox Pyodide và `negativeMutants`, **NHƯNG** tồn tại **5 lỗ hổng hệ thống**: (1) Bấm `"Đánh dấu đã đọc"` mở khóa toàn bộ DAG & cổng thi không cần code; (2) Mở đáp án `L6` rồi F5 tải lại trang vẫn được tính `MASTERED` độc lập; (3) Đoán mò 4 nút trắc nghiệm ở `ExerciseCard` vẫn tính tự giải độc lập; (4) `validateRubricSelfReview` chấm ĐÚNG khi chép lại đề bài kèm mệnh đề sai ngược; (5) Câu SQLite `p02-q6` chấm PASS cả code nối chuỗi f-string dính lỗi SQL Injection, và Project Studio qua cổng chỉ bằng 4 chữ `"Ran 1 test OK"`. | **NGHIÊM TRỌNG (`CRITICAL`)** | **CHẶN NGHIỆM THU NẾU CHƯA SỬA (`VETO IF UNFIXED`)** |
| **Domain D — Mức độ Sẵn sàng Nghề nghiệp & Nghiên cứu** | Nhãn trung thực nguồn JD (`CAREER_SKILL_MATRIX.json`) và 4 đề cương nghiên cứu RTX 4060 8GB được thiết kế nghiêm túc; **NHƯNG** `8` bài GPU/WSL2 chỉ có bài tập mô phỏng Python thuần trên trình duyệt, `project-1/2` gọi nhầm `python` hệ thống thay vì `.venv`, `track-a` DSA mỏng (`1` bài code/chủ đề), và `research-extension` mặc định chỉ chạy mô hình tuyến tính 4 chiều giả lập. | **TRUNG BÌNH - CAO (`MEDIUM-HIGH`)** | **CẦN CỦNG CỐ Ở GĐ 3–4 (`REVISION_REQUIRED`)** |

---

## 2. Kiểm toán Kiến trúc Chương trình, Đồ thị Tiên quyết (DAG) & Lịch 420 Phút/Tuần

### 2.1. Kiểm tra Đồ thị Tiên quyết (`content/curriculum/CURRICULUM_GRAPH.json`)
- **Các điểm đạt yêu cầu kỹ thuật**:
  - Tổng cộng `125` nút bài học (`lesson`), `14` nút đánh giá (`assessment`) và `9` nút dự án (`project`) tạo thành một đồ thị phi chu trình hợp lệ (`0` chu trình, `0` ID mồ côi).
  - Thứ tự các cột mốc từng gây tranh cãi ở V2 đã được xếp đúng chiều nhân quả:
    - Chống rò rỉ dữ liệu (**Data Leakage**, rò rỉ thông tin từ tập kiểm định sang tập huấn luyện) được đặt ngay đầu Phase 4 (`lesson-p04-01`) trước Hồi quy tuyến tính (`lesson-p04-02`), kèm cảnh báo ranh giới sớm ở `lesson-p02-08`.
    - Tự xây và kiểm thử kích thước CNN nhỏ (`lesson-p06-05`) đứng trước các kiến trúc hiện đại ResNet/MobileNet/ConvNeXt (`lesson-p06-06`).
    - Hộp giới hạn và độ chồng lấn **Box IoU (Intersection over Union)** nằm trong `lesson-p10-01` trước thuật toán lọc cực đại không cực trị (**NMS — Non-Maximum Suppression**), tách biệt rõ với **Mask IoU & Dice Coefficient** ở `lesson-p10-03`.
    - Dự án `proj-1-image-classifier` (`280 phút`, chia sang Tuần 12 `180p` + Tuần 13 `100p`) hoàn tất **trước** khi mở cổng `assess-p06-mastery` (Tuần 13, dòng `2905–2908` của `CURRICULUM_GRAPH.json`).

- **Hai khiếm khuyết cấu trúc nghiêm trọng phát hiện mới (`V3-ACAD-004`, `V3-ACAD-005`)**:
  1. **10 bài học Core (`8%` toàn khóa) bị bỏ rơi ngoài đường dẫn tới Cổng Mastery của chính Phase đó (`V3-ACAD-004`)**:
     Phân tích bao đóng bắc cầu ngược (reverse transitive closure) trên `CURRICULUM_GRAPH.json` chứng minh người học có thể bỏ qua hoàn toàn 10 bài sau mà vẫn mở khóa hợp lệ toàn bộ Mini-Project, Portfolio Project và Cổng thi Mastery của Phase tương ứng — bất chấp việc đề thi cổng Mastery lại hỏi trực tiếp kiến thức trong các bài bị bỏ qua đó:
     - **Phase 1**: `lesson-p01-05` (*Chuỗi, Slicing & Định dạng*) và `lesson-p01-07` (*Tuple, Unpacking & Tính bất biến*) đều có bậc ra bằng `0` (`out-degree = 0`), không nối vào `lesson-p01-11` (File/JSON), `mini-p01-cli-tracker` hay `assess-p01-mastery`.
     - **Phase 2**: `lesson-p02-07` (*Matplotlib*) và đặc biệt **`lesson-p02-08` (*Làm sạch dữ liệu & Scaling*)** có bậc ra bằng `0` — ngay cả **`mini-p02-data-cleaner` (*Pipeline Làm sạch dữ liệu & SQL*)** cũng chỉ khai báo `prerequisites: ["lesson-p02-09", "lesson-p02-10"]` mà quên mất bài dạy làm sạch dữ liệu `lesson-p02-08`!
     - **Phase 3**: `lesson-p03-03` (*Dot Product, Chuẩn L1/L2 & Cosine*) và `lesson-p03-04` (*Rank, Phép chiếu & SVD*) bị tách khỏi nhánh dẫn tới `lesson-p03-10` (`["lesson-p03-08", "lesson-p03-09"]`), khiến `mini-p03-linalg-numpy-engine` và `assess-p03-mastery` không yêu cầu 2 bài này, dù `assess-p03-mastery` dùng tới **5/7 câu hỏi** (`p03-q1`, `p03-q2`, `p03-q3`, `p03-q6`, `p03-q7`) để kiểm tra Dot Product, Cosine vs L2, Zero-Vector, Rank và SVD!
     - **Phase 4, 7, 8 & Track A**: `lesson-p04-05` (*K-Means & PCA*), `lesson-p07-06` (*Milvus*), `lesson-p08-05` (*Đánh giá RAG: Recall vs Faithfulness*), và `lesson-dsa-09` (*Topological Sort & Đường đi ngắn nhất*) đều là nút cụt (`out-degree = 0`), dù đề thi hỏi trực tiếp PCA (`p04-q1`), Milvus (`p07-q2`), RAG Faithfulness (`p08-q2`), Kahn Topo Sort (`dsa-q2`) và Dijkstra (`dsa-q5`).
  2. **Nghịch lý khóa tiên quyết ngày đầu tiên ở Phase 0 (`V3-ACAD-005`)**:
     Tài liệu `docs/research/CURRICULUM_SPEC.md:46` ghi *"Bài chẩn đoán có thể làm ngay"*, và giao diện `/onboarding` (`src/app/onboarding/page.tsx:101-149`) cho phép sinh viên mới làm ngay `assess-diag-00`. Thế nhưng `CURRICULUM_GRAPH.json:2802-2804` lại đặt `"prerequisites": ["lesson-p00-01"]` cho `assess-diag-00`. Trong hàm `resolveCurriculumProgress` (`src/lib/curriculum/prerequisites.ts:188-197`), một nút chỉ được thêm vào `completedRefIds` khi mọi tiên quyết của nó đã nằm trong `completedRefIds`. Do đó, sinh viên làm xong bài chẩn đoán ở `/onboarding` rồi bấm sang bài được gợi ý (`lesson-p01-01` hoặc `lesson-p01-09`) sẽ bị `LessonDetailClient.tsx:198-203` cảnh báo thiếu... chính bài `assess-diag-00` vừa nộp!

### 2.2. Thẩm định Tính Thực tế của Ngân sách 420 Phút/Tuần (`WEEKLY_PLAN.json` — `V3-ACAD-012`)
- **Số liệu danh nghĩa**:
  - 12 tuần đầu (`core-12w`): tổng `4.680 phút` (`78,0 giờ <= 84,0 giờ = 5.040 phút`), trung bình `390 phút/tuần`, tuần cao nhất là Tuần 11 (`415 phút`), mỗi tuần dành `30–75 phút` cho hoạt động `review`.
  - Toàn lộ trình 22 tuần (`core-12w` + `extension-post-w12`): tổng `8.515 phút` (`141,9 giờ`).
- **Ba rủi ro vượt trần thời gian thực tế đối với hồ sơ sinh viên mục tiêu** (CNTT năm 3, quên cú pháp Python, tiếng Anh yếu, tự học không phụ thuộc AI):
  1. **Khối lượng ẩn chưa hạch toán từ 14 bài đọc tiếng Anh (`content/english/readings.json`)**:
     Trong `WEEKLY_PLAN.json`, các bài `lesson-eng-01..12` chỉ được phân bổ **`20–25 phút/tuần`**. Tuy nhiên, mỗi bài `lesson-eng-XX` đã là một bài học 27 mục hoàn chỉnh kèm ví dụ code, 1 bài trắc nghiệm `MCQ` và **1 bài tự viết code `L5 COLD_START`** (tổng thời gian bài tập ước tính đã mất `11–14 phút`). Chưa dừng lại ở đó, mục `recommendedReviewActivityVi` (ví dụ `lesson-eng-01.json:76`) yêu cầu sinh viên mở trang `/english` làm tiếp `reading-w01..w14` gồm đoạn văn học thuật tiếng Anh, 4 mục từ vựng, 2 câu đọc hiểu và viết đoạn tóm tắt theo rubric (`readings.json` hoàn toàn không khai báo `estMinutes` và không có dòng thời gian riêng trong `WEEKLY_PLAN.json`). Với sinh viên tiếng Anh trung bình yếu, riêng combo này thực tế tốn `45–55 phút/tuần` (vượt `20–30 phút/tuần` so với kế hoạch).
  2. **Ba tuần lễ quá tải nhận thức sát trần (`Tuần 6`, `Tuần 8`, `Tuần 11`)**:
     - **Tuần 6 (`410/420 phút`, 9 bài học)**: Yêu cầu sinh viên chưa vững Toán AI hấp thụ liền một mạch **7 chủ đề Toán cốt lõi** trong cùng 1 tuần (`Dot Product/Cosine`, `Độc lập tuyến tính/Rank/SVD`, `Xác suất có điều kiện & Bayes`, `Kỳ vọng/Phương sai/Hiệp phương sai`, `Đạo hàm riêng/Gradient/Chain Rule`, `Gradient Descent`, `Entropy/Cross-Entropy/KL Divergence`) cộng thêm `DSA 03 (Hash Maps)` và `English 06`! Dư địa cho toàn bộ việc tính tay, nhầm dấu đạo hàm và debug code chỉ còn `10 phút` dưới trần `420 phút`.
     - **Tuần 8 (`410/420 phút`)**: Gồm `8` bài học ML (Feature Engineering, K-Means/PCA, Bias-Variance, Regularization, Imbalanced Metrics, Tree Ensembles, Controlled Experiments, English 08) **cộng thêm `mini-p04-sklearn-exp` (`75 phút`)**, ép thời gian ôn tập cả tuần xuống chỉ còn `30 phút`.
     - **Tuần 11 (`415/420 phút`, 9 bài học)**: Gồm `7` bài Thị giác máy tính liên tiếp (Augmentation v2, Conv2D, Pooling/Receptive Field, CNN từ đầu, ResNet/MobileNet/ConvNeXt, Transfer Learning 8GB VRAM, Calibration/Metrics) + `DSA 06` + `English 11`, chỉ còn đúng **`5 phút`** dự phòng dưới trần `420 phút` trong khi có tới `5` bài yêu cầu chạy PyTorch cục bộ!
  3. **Hiển thị thời lượng tài liệu ngoài dễ gây hiểu lầm (`LessonDetailClient.tsx:476-478`)**:
     Cuối mỗi bài học hiển thị danh sách `SOURCE_CATALOG.json` kèm nhãn `(~90p)`, `(~150p)`, `(~240p)` mà không ghi rõ đây là **tài liệu tra cứu tham khảo tự chọn (Optional Reference)** chứ không phải bài đọc bắt buộc trong tuần.

---

## 3. Phân tích Chuyên sâu 4 Lĩnh vực Kiểm định Học thuật (Domains A–D)

### 3.1. Domain A — Độ chính xác Khoa học (Scientific Correctness)
1. **[CRITICAL — `V3-ACAD-001`] Lỗi đánh tráo thước đo `Accuracy` thành `F1` trong `lesson-p04-01` và sai lệch `expectedOutput` ở 4 bài Phase 4**:
   - Tại [`content/lessons/phase-04/lesson-p04-01.json`](../../../content/lessons/phase-04/lesson-p04-01.json) (dòng `35–41`), dữ liệu được tạo mất cân bằng lớp `weights=[0.8, 0.2]`. Quá trình Cross-Validation viết đúng `cross_val_score(pipe, X_train, y_train, cv=cv, scoring='f1')`, nhưng khi đánh giá trên tập `X_test` ở dòng cuối lại viết:
     ```python
     print('Test F1 ready:', round(float(pipe.score(X_test, y_test)), 4))
     ```
     Theo tài liệu chính thức của `scikit-learn` (`sklearn.pipeline.Pipeline.score` ủy quyền cho `LogisticRegression.score` kế thừa từ `ClassifierMixin.score`), phương thức `.score(X, y)` tính **Mean Accuracy (`accuracy_score`)**, hoàn toàn **KHÔNG phải `f1_score`**! Trên tập dữ liệu lệch 80:20, `Accuracy` cao hơn hẳn `F1` của lớp thiểu số (chính là bẫy *Accuracy Paradox* mà giáo trình cảnh báo ở `lesson-p04-08`), dẫn tới việc tác giả bài học ở V2 thấy kết quả lệch nhau và điền bừa chuỗi ước chừng không tất định vào `expectedOutput`: `"CV F1 mean: <~0.75-0.85 tùy phiên bản sklearn>\nTest F1 ready: <~0.85-0.95>"`.
   - Tại [`content/lessons/phase-04/lesson-p04-04.json`](../../../content/lessons/phase-04/lesson-p04-04.json) (dòng `36–41`), tập huấn luyện có `age = [20, 30, NaN, 40]`, `city = ['HN', 'HCM', 'HN', 'DN']`, `y_train = [0, 1, 0, 1]`. Cả hai mẫu `y = 0` đều mang `city = 'HN'`, còn cả hai mẫu `y = 1` mang `city != 'HN'` và `age >= 30`. Khi tối ưu hàm mất mát Logistic có điều chuẩn L2, trọng số `w_HN < 0` gánh phần âm của lớp `0`, đẩy hệ số tự do `b > 0`. Do đó với mẫu kiểm thử `df_test = {'age': [np.nan], 'city': ['CanTho']}` (điền trung vị `30` $\to z_{\text{age}} = 0$, mã hóa thành phố lạ `'CanTho'` $\to [0, 0, 0]$), logit đầu ra bằng `b > 0`, nên `model.predict(df_test).tolist()` thực tế trả về **`[1]`**, trái ngược với `expectedOutput` đang ghi cứng là **`[0]`**! Đồng thời code mẫu ở dòng `36` bỏ sót `SimpleImputer(strategy='most_frequent')` ở nhánh `'cat'` đã nêu trong `technicalDefinitionVi` (dòng `30`).
   - Hai bài [`lesson-p04-09.json:41`](../../../content/lessons/phase-04/lesson-p04-09.json) và [`lesson-p04-10.json:41`](../../../content/lessons/phase-04/lesson-p04-10.json) cũng để chuỗi `<~0.75-0.85>` không tất định thay vì kết quả thực thi chuẩn.
2. **[MEDIUM — `V3-ACAD-013`] Trích dẫn sai mã AI Lab và từ khóa từ vựng**:
   - [`lesson-p07-01.json`](../../../content/lessons/phase-07/lesson-p07-01.json) ghi `lab-01-vectors-cosine` (ID thật trong [`src/lib/labs/engines.ts:28`](../../../src/lib/labs/engines.ts) là `lab-01-vector-cosine`).
   - [`lesson-p10-03.json:79`](../../../content/lessons/phase-10/lesson-p10-03.json) ghi `lab-15-segmentation-iou-dice` (ID thật ở `engines.ts:406` là `lab-15-iou-dice`). Bộ kiểm tra `scripts/validate-content/validate.mjs:182` bỏ lọt cả hai lỗi này vì chỉ quét khi có dấu gạch chéo `'/labs/'`.
   - [`lesson-p10-06.json:72`](../../../content/lessons/phase-10/lesson-p10-06.json) (NVIDIA TAO & TensorRT) gắn nhầm từ vựng `term-p09-kv-cache` của mô hình ngôn ngữ tự hồi quy.
3. **Kiểm tra Toán học của 15 Phòng thí nghiệm (`src/lib/labs/engines.ts`)**:
   - Đã rà soát trực tiếp toàn bộ 15 hàm tính toán trong `engines.ts` (`computeVectorMetrics`, `multiplyMatrices`, `evaluateLinearRegression`, `simulateGradientDescent`, `evaluateDecisionBoundary`, `evaluatePolynomialFit` giải hệ phương trình chuẩn Ridge $(X^T X + \lambda I_{\text{no-bias}})w = X^T y$ không phạt hệ số tự do `XtX[0][0]`, `computeTwoLayerForward`, `normalizeRgbPixel`, `convolve2DValid`, `pool2D`, `computeClassificationMetrics`, `rankVectorSearch`, `computeScaledDotProductAttention` có trừ `maxLogit`, `simulateRagChunking`, `computeSegmentationOverlap`): công thức toán học và xử lý biên chia cho 0 (`norm == 0`, `union == 0`) đều chính xác, kèm nhãn công khai trung thực `"Mô phỏng toán học trong trình duyệt — không phải huấn luyện GPU thật"`.

### 3.2. Domain B — Chất lượng Sư phạm cho Sinh viên C++ Quên Python (`V3-ACAD-003`, `V3-ACAD-010`, `V3-ACAD-011`)
1. **[CRITICAL — `V3-ACAD-003`] Hỏng văn bản gợi ý L4/L5 do xử lý tự động cơ học ở V2**:
   - Quét toàn bộ `258` bài tập phát hiện **19 bài tập** trong `phase-00-02.json` và `phase-01-vertical.json` có gợi ý cấp 4 (`hints[3]`) bị biến dạng thành câu tiếng Việt vô nghĩa do script regex cũ xóa code trong dấu backtick thành cụm từ `"biểu thức tương ứng"`. Điển hình:
     - `ex-p01-01-debug-alias` (`phase-01-vertical.json:242`): *"Mã giả khái niệm (Dùng biểu thức tương ứng (hoặc biểu thức tương ứng) tạo đối tượng biểu thức tương ứng mới tách biệt hoàn toàn với biểu thức tương ứng gốc)..."*
     - `ex-p01-13-math-isclose` (`phase-00-02.json`): *"Cộng các xác suất làm tròn như biểu thức tương ứng cho biểu thức tương ứng; biểu thức tương ứng giải quyết triệt để sai số..."*
     - `ex-p01-15-fix-nested-dict` (`phase-00-02.json`): *"Dùng biểu thức tương ứng kèm kiểm tra rỗng loại bỏ cả biểu thức tương ứng và biểu thức tương ứng"*
   - Ngoài ra, **54 gợi ý L4/L5** dùng chung một đoạn văn mẫu tổng quát giống hệt nhau cho mọi bài, và **19 bài `FILL_BLANK`** có gợi ý `L5` đục nhiều chỗ trống `___` hơn cả `starterCode` ban đầu (người học bấm xin thêm gợi ý ở cấp 5 lại nhận được khung code trống rỗng hơn lúc mới mở bài!).
2. **[HIGH — `V3-ACAD-010`] Nén kiến thức quá mức (`< 140` từ giải thích ở `72/125` bài học)**:
   - Dù có đủ 27 trường JSON để vượt qua `validate.mjs`, phần hồn của bài học là `stepByStepExplanationMarkdownVi` ở **57,6% số bài** chỉ dài 60–135 từ (tương đương 4–8 dòng gạch đầu dòng kiểu cheat-sheet ôn thi nhanh, không phải bài giảng tự học cho người mới!).
   - Ví dụ điển hình: [`lesson-p01-14.json`](../../../content/lessons/phase-01/lesson-p01-14.json) dạy toàn bộ **Class, `self` tường minh so với `this` ẩn của C++, `__init__`, thuộc tính lớp vs thuộc tính đối tượng, dunder `__len__`/`__getitem__`, và `@dataclass(default_factory)`** với thời lượng ghi `50 phút`, nhưng phần `stepByStepExplanationMarkdownVi` chỉ vỏn vẹn **61 từ** và `workedExampleMarkdownVi` chỉ **29 từ**! Sinh viên đã quên cú pháp Python không thể tự viết được class từ 90 từ giải thích sơ lược như vậy.
   - Tương tự, [`lesson-p06-07.json:31`](../../../content/lessons/phase-06/lesson-p06-07.json) (Transfer Learning trên 8GB VRAM) nhắc lướt qua `BatchNorm` trong 1 câu mà không giải thích vì sao `requires_grad = False` **không** khóa việc cập nhật `running_mean`/`running_var` của `nn.BatchNorm2d` khi để `model.train()`, dẫn tới trôi thống kê nghiêm trọng khi dùng `batch_size = 8..16` trên RTX 4060.
   - Trường `diagramMermaidOrSvgNote` hiện diện trong các file JSON nhưng bị bỏ qua hoàn toàn trong `src/components/LessonDetailClient.tsx`.
3. **[HIGH — `V3-ACAD-011`] Thiếu bài tự code từ trang trắng (`COLD_START`) ở 5 bài cốt lõi của Python Recovery & thiếu bài biến thể**:
   - `117/125` bài học (`93,6%`) chỉ có đúng `2` bài tập (`1` có hướng dẫn + `1` tự làm). Nếu sinh viên bí phải mở gợi ý sâu hoặc đáp án ở bài tự làm duy nhất đó, hệ thống không có bài tập biến thể (variant) nào để kiểm chứng lại năng lực tự viết.
   - Trong `phase-01` (Python Recovery), `5/16` bài học không có nổi một bài `L5 COLD_START` tự viết hàm từ đầu: `lesson-p01-04` (Vòng lặp/`enumerate`/`zip`), `lesson-p01-06` (`list` & shallow/deep copy), `lesson-p01-09` (Hàm & bẫy mutable default), `lesson-p01-13` (Modules & stdlib), và `lesson-p01-15` (Đọc traceback & debug).

### 3.3. Domain C — Độ giá trị Kiểm tra & Đánh giá (`Assessment Validity` — `V3-ACAD-002`, `006`, `007`, `008`, `009`)
Đây là nhóm rủi ro lớn nhất đe dọa nguyên tắc **`MASTERY OVER COMPLETION`** của V3:
1. **Lỗ hổng mở khóa toàn đồ thị không cần làm bài tập (`src/lib/curriculum/prerequisites.ts:151-153` — `V3-ACAD-002a`)**:
   Chỉ cần bấm nút `"Đánh dấu đã đọc"` (`completedReading = true`), bài học lập tức được nạp vào `completedRefIds`, mở khóa hợp lệ toàn bộ các bài sau và cả Cổng thi Mastery của Phase mà không cần chạy một dòng code nào.
2. **Lỗ hổng tẩy trắng lịch sử mở lời giải `L6` bằng cách tải lại trang (`CodePlaygroundPanel.tsx:59-61` & `mastery.ts:223-227` — `V3-ACAD-002b`)**:
   Biến `hintState.usedSolutionReveal` không được lưu xuống IndexedDB theo bài tập. Người học mở `L6`, chép đáp án, tải lại trang (`F5`), dán đáp án vào chạy là sinh ra một `CodingAttempt` mới có `usedSolutionReveal: false`, qua mặt hoàn toàn điều kiện `MASTERED` trong `computeLessonMasteryState`!
3. **Lỗ hổng đoán mò trắc nghiệm tính thành tự giải độc lập (`ExerciseCard.tsx:68-90` — `V3-ACAD-007`)**:
   Ở toàn bộ `94` bài `MCQ` và `PREDICT_OUTPUT`, người học bấm thử lần lượt từng lựa chọn cho tới khi hiện màu xanh (không bấm mở giải thích) vẫn được hệ thống ghi nhận `passed: true, usedSolutionReveal: false` (*"Đã ghi nhận thực hành độc lập"*).
4. **Lỗ hổng chấm tự luận `validateRubricSelfReview` (`mastery.ts:78-105` — `V3-ACAD-006`)**:
   Do gộp luôn nội dung câu hỏi `promptMarkdownVi` vào tập từ khóa đối chiếu `referenceTexts`, người học chỉ cần viết lại 1 câu `>= 40` ký tự nhại lại đúng tên biến/thuật ngữ trong đề bài kèm chữ `"vì"` là được chấm **ĐÚNG 100%**, kể cả khi nội dung giải thích sai ngược hoàn toàn kiến thức khoa học! Đồng thời câu tự luận tiếng Anh `eng-q5` lại bị chấm bằng danh sách từ nối tiếng Việt (`REASONING_MARKERS`).
5. **Lỗ hổng chấm thiếu điều kiện bảo mật ở `p02-q6` (`ASSESSMENTS.json:532-554`) & biên lai giả ở Project Studio (`V3-ACAD-008`, `V3-ACAD-009`)**:
   - Câu `p02-q6` kiểm tra chống SQL Injection bằng dấu `?` nhưng bộ test cho đậu 100% cả hàm dùng f-string nối chuỗi trực tiếp `f"SELECT id FROM items WHERE score >= {min_score} ORDER BY id ASC"`.
   - `CodePlaygroundPanel.tsx:151` xác nhận biên lai `AIFORGE-RECEIPT-V1` mà không kiểm tra `codeSha256Prefix` có khớp với code đang nằm trong ô soạn thảo hay không; `scripts/verify-exercise/verify.mjs:106` gọi `python` toàn cục thay vì `.venv\Scripts\python.exe`.
   - `ProjectStudioClient.tsx:159-167` cho phép nghiệm thu hoàn thành mọi dự án lớn chỉ bằng cách tích hết ô vuông và gõ đúng 4 từ `"Ran 1 test OK"`.
   - `19` gợi ý cấp `L1–L4` vẫn lộ trực tiếp biểu thức code Python của đáp án (`AUD-11`), và `154/164` bài code chỉ có `2` test cases kèm gợi ý lỗi `AssertionError` chung chung.

### 3.4. Domain D — Sẵn sàng Nghề nghiệp & Nghiên cứu (FPT, NVIDIA TAO, Qualcomm — `V3-ACAD-014..016`)
1. **Tính trung thực của Ma trận Nghề nghiệp (`content/career/CAREER_SKILL_MATRIX.json`)**:
   - Phân tách rõ ràng, trung thực giữa `VERIFIED_MANDATORY` (5 mục từ JD sống của NVIDIA `893396530651` và tiêu chí GPA `>= 3.2/4.0` của Qualcomm AI Residency), `VERIFIED_PREFERRED` (1 mục Segmentation/TAO), `HISTORICAL` (4 mục từ tin tuyển dụng FPT đã hết hạn kèm thông báo FPT AI Residency), `INFERRED_PREPARATION` (2 mục suy luận hợp lý cho DSA & FAISS/Milvus tại Landmark72 khi cổng FPT chặn HTTP 403), và `UNKNOWN_UNVERIFIED` (lịch mở đợt tuyển tương lai của Qualcomm). Đây là điểm mạnh cần giữ vững tuyệt đối ở V3.
2. **Các khoảng trống thực chất cần lấp đầy để tự tin bảo vệ trước nhà tuyển dụng**:
   - **Target A (FPT AI Engineer Intern)**: Pipeline Visual Search (`proj-2`) và Grounded RAG (`proj-3`) có kiến trúc tốt (tách Exact vs FAISS, BM25 + Dense RRF, Citation Gate, Prompt Injection Guard), nhưng cần sửa lỗi lệnh `python` hệ thống trong README (`V3-ACAD-015`), làm dày bài tập biến thể cho Track A DSA (`V3-ACAD-016`), và đảm bảo bài FAISS/Milvus có hướng dẫn thực thi kiểm chứng rõ ràng trên `.venv`.
   - **Target B (NVIDIA AI Research Intern — TAO) & Target C (Qualcomm Research Residency)**:
     - `8` bài nâng cao ở Phase 7, 8, 10, 11 đang mang nhãn `LOCAL_RTX4060_GPU` / `LOCAL_WSL2_DOCKER` nhưng toàn bộ bài tập thực hành chỉ là mô phỏng list/dict Python thuần trên trình duyệt (`V3-ACAD-014`).
     - `projects/research-extension/reference/run_ablation.py` hiện mới dừng ở một mô hình tuyến tính 4 chiều giả lập (`V3-ACAD-015`) — cần nâng cấp hướng dẫn thực nghiệm để sinh viên thực sự chạy được ít nhất một kịch bản Ablation + Multi-seed + Bootstrap CI trên bài toán CV/Embedding thực chất vừa khít `RTX 4060 8GB VRAM` (cũng như tận dụng tư duy bộ nhớ/kiểu tĩnh từ nền C++ của người học khi giải thích Tensor layout, Quantization FP16/INT8 và ONNX/TensorRT).

---

## 4. Khởi tạo Ma trận Kiểm toán 125 Bài học & Sẵn sàng cho Giai đoạn 2 (`V3-P2-FULL-AUDIT`)

1. **[`docs/v3/LESSON_AUDIT_MATRIX.json`](../LESSON_AUDIT_MATRIX.json)**:
   - Đã nạp đầy đủ **125/125 bài học Core Curriculum** theo đúng thứ tự topo và phân chia chính xác vào **14 Batches (`batch-01` .. `batch-14`)** khớp với `docs/v3/NEXT_TASKS.md`.
   - Mỗi bản ghi có đầy đủ `lessonId`, `titleVi`, `titleEn`, `phaseId`, `moduleId`, `batchId`, `filePath`, `executionRuntime`, `existingPrerequisites`, `estimatedMinutes`, các trường đánh giá chi tiết cho Giai đoạn 2 và trạng thái trung thực `"verdict": "UNREVIEWED"` (`unreviewed: 125`).
2. **[`docs/v3/ACADEMIC_ISSUES.json`](../ACADEMIC_ISSUES.json)**:
   - Đã ghi nhận đầy đủ **16 vấn đề học thuật & kiểm định hệ thống** (`V3-ACAD-001` .. `V3-ACAD-016`: `3 CRITICAL`, `9 HIGH`, `4 MEDIUM`) kèm bằng chứng đường dẫn file, dòng lệnh và yêu cầu sửa chữa cụ thể.
3. **Kế hoạch hành động ngay khi mở Giai đoạn 2**:
   - Tiến hành đọc và thẩm định độc lập từng bài một cho toàn bộ **125/125 bài học Core** (không lấy mẫu đại diện) theo đúng thứ tự tiên quyết từ `Batch 01` (`lesson-p00-01`, `lesson-p01-01..08`) đến `Batch 14` (`lesson-eng-01..12`), ghi biên bản chi tiết vào `docs/v3/reviews/batches/` và xuất danh sách yêu cầu chỉnh sửa có thứ tự ưu tiên tại `docs/v3/PROFESSOR_REVISION_REQUESTS.md`.
