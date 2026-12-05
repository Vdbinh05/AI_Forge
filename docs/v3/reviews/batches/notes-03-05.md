# AI FORGE V3 — BÁO CÁO KIỂM TOÁN HỌC THUẬT CHUYÊN SÂU BATCHES 03–05 (`V3-P2-FULL-AUDIT`)

- **Kiểm toán viên học thuật**: `prof-data-math-ml` (trực thuộc `AGENT 5 — INDEPENDENT PROFESSOR`)
- **Thời điểm hoàn thành**: `2026-12-05T20:54:00+07:00`
- **Phạm vi kiểm toán (30/30 bài học Core — đọc từng dòng 100%, không lấy mẫu)**:
  - **Batch 03 (`Phase 2 — Kỹ thuật & Nền tảng Dữ liệu`)**: `lesson-p02-01` .. `lesson-p02-10` (10 bài) + 21 bài tập liên kết trong `content/exercises/phase-00-02.json` + `mini-p02-data-cleaner` + Cổng `assess-p02-mastery` (`content/assessments/ASSESSMENTS.json`).
  - **Batch 04 (`Phase 3 — Toán học cho AI`)**: `lesson-p03-01` .. `lesson-p03-10` (10 bài) + 20 bài tập liên kết trong `content/exercises/phase-03-06.json` + `mini-p03-linalg-numpy-engine` + Cổng `assess-p03-mastery` (`content/assessments/phase-03-06.json`).
  - **Batch 05 (`Phase 4 — Học máy cổ điển`)**: `lesson-p04-01` .. `lesson-p04-10` (10 bài) + 21 bài tập liên kết trong `content/exercises/phase-03-06.json` + `mini-p04-sklearn-exp` + Cổng `assess-p04-mastery` (`content/assessments/phase-03-06.json`).
- **Tuyên bố Liêm chính Kiểm định**: Toàn bộ nhận định dưới đây là kết quả kiểm định học thuật độc lập bằng AI kèm thực thi đối chứng trực tiếp trên môi trường `Python 3.13.2` (`numpy 2.5.0`, `pandas 3.0.3`, `scikit-learn 1.9.1`), **không phải kiểm định của chuyên gia con người (`0 HUMAN_REVIEWED`)**, và không bịa đặt bất kỳ trích dẫn hay số liệu nào.

---

## 1. Bảng Tổng hợp Phán quyết 30/30 Bài học (Batches 03–05)

| Batch | Phase | Tổng số bài | `APPROVED` | `APPROVED_WITH_MINOR_FIXES` | `MAJOR_REVISION_REQUIRED` | `REJECTED` | `UNREVIEWED` |
|---|---|---:|---:|---:|---:|---:|---:|
| [`batch-03.json`](./batch-03.json) | `phase-02` (Data Foundations) | 10 | 0 | 0 | **10** | 0 | 0 |
| [`batch-04.json`](./batch-04.json) | `phase-03` (Mathematics for AI) | 10 | 0 | **1** (`p03-01`) | **9** | 0 | 0 |
| [`batch-05.json`](./batch-05.json) | `phase-04` (Classical ML) | 10 | 0 | **1** (`p04-06`) | **7** | **2** (`p04-01`, `p04-04`) | 0 |
| **Tổng cộng** | **`phase-02..04`** | **30** | **0** | **2** (`6.7%`) | **26** (`86.7%`) | **2** (`6.7%`) | **0** |

> **Lý do 2 bài bị `REJECTED` (`lesson-p04-01`, `lesson-p04-04`)**: Chứa lỗi sai khoa học trực tiếp trong mã nguồn / đầu ra mẫu của bài giảng chính thức (`pipe.score()` trả về **Accuracy = `0.8000`** nhưng in thành nhãn **`Test F1 ready:`** trong khi **Test F1 thật chỉ đạt `0.4286`**; và dự đoán mẫu kiểm thử ra **`[1]`** nhưng `expectedOutput` ghi ngược thành **`[0]`**), vi phạm điều kiện phủ quyết Domain A (`SCIENTIFIC ACCURACY OVER IMPRESSIVE CONTENT`) và làm trình kiểm tra `verify.py` báo `FAIL (exit 1)`.

---

## 2. Mười Hai Phát hiện Học thuật, Toán học & Kiểm định Trọng tâm (Kèm Phát hiện Mới ở Giai đoạn 2)

### 2.1. Domain A — Độ chính xác Khoa học, Toán học & Giải tích số (Scientific & Mathematical Correctness)

1. **[CRITICAL — `V3-ACAD-001`] Lỗi đánh tráo `Accuracy` thành `F1` trong `lesson-p04-01` và 4 bài Phase 4 gãy `verify.py`**:
   - **Bằng chứng thực thi (`scikit-learn 1.9.1`)**:
     - Tại `content/lessons/phase-04/lesson-p04-01.json:35-41`, tập dữ liệu mất cân bằng `weights=[0.8, 0.2]`. Dòng cuối gọi `pipe.score(X_test, y_test)` trên `Pipeline` kết thúc bằng `LogisticRegression`. Theo tài liệu chính thức của `scikit-learn` (`sklearn.pipeline.Pipeline.score` ủy quyền cho `ClassifierMixin.score`), hàm `.score()` trả về **Mean Accuracy (`0.8000` — đúng bằng tỷ lệ lớp đa số 80%!)**, trong khi giá trị **`f1_score(y_test, pipe.predict(X_test))` thực tế chỉ là `0.4286`**! Tác giả V2 vừa gắn nhãn sai bản chất là `'Test F1 ready:'`, vừa điền chuỗi phỏng đoán `'<~0.85-0.95>'` lệch gần gấp đôi so với F1 thật.
     - Tại `content/lessons/phase-04/lesson-p04-04.json:36-41`, mẫu `df_test = {'age': [np.nan], 'city': ['CanTho']}` sau khi qua `SimpleImputer(median=30) -> StandardScaler(mean=30)` và `OneHotEncoder(handle_unknown='ignore')` biến thành vector `[0.0, 0.0, 0.0, 0.0]`. Vì cả hai mẫu nhãn `0` ở tập train đều thuộc `'HN'` (`coef = -0.5983`), hệ số tự do `intercept_ = +0.1436 > 0` ($P(y=1|\mathbf{x}) = 0.5358$), nên `model.predict(df_test).tolist()` trả về tất định **`[1]`**, trái ngược với `expectedOutput` ghi cứng **`[0]`**. Ngoài ra `requiredPackages` (dòng 16) quên khai báo `"pandas"`, nhánh `'cat'` thiếu `SimpleImputer` so với định nghĩa dòng 30, và dòng 30 gọi nhầm tên `LabelEncoder` (vốn chỉ dành cho nhãn `y` trong `scikit-learn`) thay vì `OrdinalEncoder` cho ma trận đặc trưng `X`.
     - Tại `lesson-p04-09.json:41` (thực tế: `0.8349 / 0.8907 / 0.8757`) và `lesson-p04-10.json:41` (thực tế: `Val F1=0.9091` khi `None` giảm xuống `0.8800` khi `'balanced'`, lệch hẳn khoảng đoán mò `<~0.65-0.80>`!), `expectedOutput` đều để chuỗi khoảng mờ làm `verify.py` thất bại.

2. **[HIGH — PHÁT HIỆN MỚI] Phát biểu sai trường hợp tổng quát của Định lý Eckart–Young–Mirsky trong `lesson-p03-04` (SVD)**:
   - Tại `content/lessons/phase-03/lesson-p03-04.json` (dòng `29`, `39`, `79`), bài viết đánh đồng hai chuẩn ma trận khác nhau là **chuẩn phổ bậc 2 (Spectral/Operator 2-norm: $\|E\|_2 = \sigma_{\max}(E)$)** và **chuẩn Frobenius ($\|E\|_F = \sqrt{\sum_{i,j} E_{ij}^2} = \sqrt{\sum_i \sigma_i(E)^2}$)** khi viết *"sai số L2 (Frobenius)"*, rồi kết luận *"sai số Frobenius đúng bằng giá trị kỳ dị bị bỏ $\sigma_2$"*.
   - Theo Định lý Eckart–Young–Mirsky (*Mathematics for Machine Learning*, Deisenroth et al., Sec. 4.6, Eq. 4.91–4.92), với ma trận hạng $r > k$:
     $$\|A - A_k\|_2 = \sigma_{k+1}, \qquad \|A - A_k\|_F = \sqrt{\sum_{i=k+1}^r \sigma_i^2}$$
     Hàm `np.linalg.norm(A - A_rank1)` mặc định tính **chuẩn Frobenius** (`ord='fro'`), sở dĩ ra đúng $\sigma_2 = 2.0$ trong code mẫu chỉ vì ma trận ví dụ có kích thước $2 \times 2$ ($r = 2 \implies \sqrt{\sigma_2^2} = \sigma_2$). Với mọi ma trận hạng $r \ge 3$ (ví dụ $\text{diag}(5, 4, 3)$), chuẩn Frobenius hạng-1 bằng $\sqrt{4^2 + 3^2} = 5.0 \ne \sigma_2 = 4.0$!

3. **[HIGH — PHÁT HIỆN MỚI] Gọi tên `"Trick Log-Sum-Exp"` nhưng cài đặt tách rời gây tràn dưới (`Underflow`) mất đạo hàm tại `lesson-p03-10`**:
   - Tại `content/lessons/phase-03/lesson-p03-10.json` (dòng `30`, `35–38`), mục 2 mang tiêu đề *"Trick Log-Sum-Exp cho Softmax"*, nhưng code mẫu tính qua 2 bước rời: `probs = stable_softmax(logits)` rồi `-np.mean(np.log(np.clip(probs[...], 1e-12, 1.0)))`.
   - Khi logit của lớp đúng thấp hơn logit cực đại quá $745$ đơn vị (ví dụ `logits = [0.0, 1000.0]`, `target = 0`), `np.exp(-1000.0)` tràn dưới (underflow) về đúng `0.0` trong IEEE-754 `float64`, bị `np.clip` kẹp cứng ở `1e-12`, trả về giá trị sai `27.631` kèm gradient bằng `0` thay vì giá trị đúng `1000.0` của công thức gộp **Log-Sum-Exp (`log_softmax`)**:
     $$\mathcal{L}_{\text{CE}}(\mathbf{z}, y) = -(z_y - m) + \ln \sum_{j} e^{z_j - m}, \quad m = \max_j z_j$$
     Chính công thức gộp này mới giải thích tại sao `torch.nn.CrossEntropyLoss` ở Phase 5 bắt buộc nhận `raw logits` chứ không nhận `probs`!

4. **[HIGH — PHÁT HIỆN MỚI] Hành vi Copy-on-Write (`ChainedAssignmentError`) trên `pandas 3.0.3` và các lỗi code/cú pháp rải rác**:
   - **`lesson-p02-06` (`Pandas`)**: Lý thuyết (dòng 15, 38) và bài tập `ex-p02-06-filter-rows` vẫn mô tả hành vi cũ của Pandas 1.x/2.x (*"`df['a'][0] = 5` khiến Pandas cảnh báo `SettingWithCopyWarning` và có thể không lưu thay đổi"*). Thực nghiệm trực tiếp trên môi trường dự án (`pandas 3.0.3`) xác nhận cơ chế **Copy-on-Write (CoW)** đã bật mặc định: `SettingWithCopyWarning` bị thay bằng **`ChainedAssignmentError`** và phép gán xâu chuỗi **không bao giờ** sửa bảng gốc.
   - **`lesson-p02-03` (`runnableCodeExample` dòng 33)**: Vòng lặp `for op in ["==", ">=", "<="]: if op in line: pkg, ver = line.split(op, 1)` phân tích sai ràng buộc ghép PEP 440 khi đảo thứ tự (ví dụ `"pytest<=9.0,>=8.0"` khớp `">="` trước `"<="` sinh ra `pkg = "pytest<=9.0,"`) và bỏ sót `~=`, `!=`, `<`, `>`.
   - **`ex-p02-04-config-loader` (`phase-00-02.json:2093, 2144`)**: Đề bài yêu cầu kiểm tra `'seed'` là `int`, nhưng `referenceSolution` chỉ viết `if "seed" not in cfg`, cho lọt cả `{"seed": "abc"}`, `{"seed": 3.5}` và `{"seed": true}`!
   - **Lỗi cú pháp Python ngay trong khung gợi ý Hint L5 của 4 bài tập**:
     - `ex-p02-09-sqlite-query` (`phase-00-02.json:2842`): viết `"SELECT name FROM runs WHERE acc > = ___` (tách dấu `> =` gây `sqlite3.OperationalError` kèm chuỗi chưa đóng dấu nháy kép).
     - `ex-p03-07-finite-diff` (`phase-03-06.json:890`): viết `wp[i] + = ___` và `wm[i] - = ___` (gây `SyntaxError`).
     - `ex-p04-02-fill-gd` (`phase-03-06.json:1470`): viết `w - = ___` và `b - = ___` (gây `SyntaxError`).
     - `ex-p04-07-early-stopping` (`phase-03-06.json:2175`): viết `wait + = ___` (gây `SyntaxError`).

---

### 2.2. Domain B — Chất lượng Sư phạm, Đồ thị Tiên quyết & Tải Nhận thức 420 Phút/Tuần

5. **[HIGH — `V3-ACAD-010`] Nén bài giảng xuống mức "tờ tóm tắt công thức" ở `26/30` bài (`86.7%` Batches 03–05 có giải thích `<= 140` từ!)**:
   - Đo đếm chính xác số từ của `stepByStepExplanationMarkdownVi`:
     - **Batch 03**: `8/10` bài `< 140` từ (thấp nhất là `lesson-p02-06` Pandas **69 từ** và `lesson-p02-04` Logging/Config **71 từ**; trung bình Batch 03 chỉ **110.8 từ/bài**).
     - **Batch 04**: `8/10` bài `< 140` từ, 2 bài còn lại là `140` và `141` từ (thấp nhất là `lesson-p03-07` Đạo hàm riêng/Gradient/Chain Rule **80 từ** và `lesson-p03-05` Bayes **85 từ**; trung bình Batch 04 chỉ **110.3 từ/bài**).
     - **Batch 05**: **`10/10` bài (`100%`) `< 140` từ** (thấp nhất là `lesson-p04-03` Logistic Regression **75 từ** và `lesson-p04-10` Thiết kế thí nghiệm **76 từ**; trung bình Batch 05 chỉ **99.0 từ/bài**).
   - Hệ quả trực tiếp: Hàng loạt mục tiêu học tập khai báo ở `learningObjectivesVi` hoặc tiêu đề bài bị **bỏ trắng hoàn toàn** trong thân bài giảng:
     - `lesson-p02-06` (Pandas): `0` dòng ví dụ cho `.iloc` hay `.agg()`, và `runnableCodeExample` **không hề `import pandas`** (dùng `csv.DictReader` + `defaultdict`).
     - `lesson-p02-07` (Matplotlib): `runnableCodeExample` **không hề `import matplotlib`**, không dạy vẽ Histogram/Scatter/Boxplot cho dữ liệu Phase 2.
     - `lesson-p02-08` (Làm sạch dữ liệu & Scaling): Không dạy một chữ nào về điền giá trị thiếu (`median`) hay kẹp ngoại lai **`Q1, Q3, IQR = Q3 - Q1`**, dù `mini-p02-data-cleaner` ngay sau đó bắt buộc cài đặt công thức IQR!
     - `lesson-p02-10` (HTTP, JSON Schema & REST API): Không dạy phân biệt `GET / POST / PUT / DELETE` và không có cú pháp đặt `timeout` như Mục tiêu 1 & 3 cam kết.
     - `lesson-p03-06` (*Phân phối*, Kỳ vọng, Phương sai & Hiệp phương sai): Không giới thiệu bất kỳ phân phối xác suất nào (`Bernoulli`, `Gaussian`), không giải thích hiệu chỉnh Bessel chia $N$ vs $N-1$.
     - `lesson-p03-07` (Đạo hàm riêng & Chain Rule): Chỉ giải hàm 1 biến $L(w) = (2w-6)^2$, thiếu hoàn toàn ví dụ đạo hàm riêng nhiều biến và gradient ma trận $\frac{2}{N}X^T(X\mathbf{w}-\mathbf{y})$.
     - `lesson-p03-10` (Loss Functions): Bảng lý thuyết dùng hàm `Sigmoid` nhưng cả Phase 3 chưa từng định nghĩa công thức $\sigma(z) = \frac{1}{1+e^{-z}}$.
     - `lesson-p04-05` (PCA): Lý thuyết viết $X_c V_{[:, :k]}$ nhưng code trả về `Vt` từ `np.linalg.svd` mà không viết dòng chiếu `Xc @ Vt[:k].T`, rất dễ bẫy sinh viên nhân nhầm `Vt[:, :k]`.
     - `lesson-p04-07` (L1/L2 Regularization): Không giải thích vì sao L1 tạo nghiệm thưa và không cảnh báo tham số nghịch đảo `C = 1 / lambda` của `sklearn` `LogisticRegression`.

6. **[HIGH — `V3-ACAD-004` & Nhảy bước Tiên quyết] Nút cụt đồ thị DAG và hỏi trước kiến thức chưa dạy**:
   - **5 nút cụt / đứt nhánh ngay trong Batches 03–05**: `lesson-p02-07` (Matplotlib), `lesson-p02-08` (Data Cleaning — bị bỏ sót khỏi chính `mini-p02-data-cleaner`!), `lesson-p03-03` (Cosine/Norms), `lesson-p03-04` (Rank/Projection/SVD — thiếu cạnh nối sang cả `mini-p03`, `assess-p03-mastery` lẫn `lesson-p04-05` PCA!), và `lesson-p04-05` (K-Means/PCA — bị bỏ sót khỏi `assess-p04-mastery` dù câu `p04-q1` hỏi trực tiếp PCA!).
   - **Các điểm nhảy bước tiên quyết nghiêm trọng**:
     - `ex-p02-01-powershell-sep` hỏi lệnh `python -m venv .venv` ở Bài 1 trước khi Bài 3 (`lesson-p02-03`) dạy `venv`.
     - `ex-p02-05-numpy-broadcast` bắt điền `keepdims=True` chưa từng dạy trong `lesson-p02-05`; `ex-p02-05-numpy-cosine` bắt tính Tích vô hướng, Chuẩn L2 và Cosine Similarity ở Tuần 4 — nhảy cóc 2 tuần trước `lesson-p03-03` (Tuần 6)!
     - `lesson-p02-07` và `ex-p02-07-early-stop-check` tung ra `High Bias`, `High Variance`, `Exploding Gradient` ở Tuần 4 trước khi học ở Phase 4–5.
     - `lesson-p03-02` chỉ dạy `X @ W + b` với $W \in \mathbb{R}^{d_{\text{in}} \times d_{\text{out}}}$, nhưng cả 3 câu kiểm tra đồng loạt hỏi quy ước `nn.Linear` `X @ W.T + b` với $W \in \mathbb{R}^{d_{\text{out}} \times d_{\text{in}}}$ mà chưa từng giải thích trong bài.
     - `ex-p04-08-pr-auc` bắt tự viết công thức Average Precision từ trang trắng khi thân bài `lesson-p04-08` chưa từng viết công thức AP.

7. **[HIGH — `V3-ACAD-012`] Quá tải nhận thức tại Tuần 6 (Toán) và Tuần 8 (ML) so với ngân sách 420 phút/tuần**:
   - Tổng thời lượng danh nghĩa của 30 bài là `1.225 phút` (`385` + `430` + `410`), nhưng ước tính thực tế cho sinh viên CNTT năm 3 quên Python tự đọc sâu + tính nhẩm + code từ đầu + gỡ lỗi là **`1.375 phút`** (`+150 phút`, trung bình `45.8 phút/bài`).
   - Đặc biệt **Tuần 6** nhồi 7 bài Toán cốt lõi liên tiếp (`lesson-p03-03..09`) + `DSA 03` + `Eng 06` (`410/420 phút` danh nghĩa, thực tế `~480–510 phút` tính cả bài đọc tiếng Anh) và **Tuần 8** nhồi 7 bài ML (`lesson-p04-04..10`) + `Eng 08` + `Mini-Project 4` (`410/420 phút`, chỉ còn `30 phút` ôn tập).

---

### 2.3. Domain C — Độ giá trị Kiểm tra, Lỗ hổng Chấm bài & Chất lượng Gợi ý (Assessment Validity)

8. **[HIGH — PHÁT HIỆN MỚI RẤT NGHIÊM TRỌNG] Ba lỗ hổng toán học trong bộ test cho phép lời giải SAI BẢN CHẤT vẫn ĐẠT 100%**:
   - **Lỗ hổng 1 — `ex-p02-05-numpy-cosine` (`phase-00-02.json:2308-2314`)**: Tất cả các vector khác 0 trong `tc-1` đều nằm dọc trục tọa độ (`[3, 0]`, `[5, 0]`, `[1, 0]`, `[0, 2]`), nơi $\|\mathbf{v}\|_1 = \|\mathbf{v}\|_2 = \|\mathbf{v}\|_\infty = \sum v_i$. Do đó hàm tính sai chuẩn (dùng chuẩn $L_1$ hoặc `np.sum`) vẫn **PASS 100%**!
   - **Lỗ hổng 2 — CẢ bài tập `ex-p03-03-debug-cosine-zero` (`phase-03-06.json:275-292`) LẪN câu thi Cổng Mastery `p03-q7` (`content/assessments/phase-03-06.json:109-126`)**: Tất cả các test cases chỉ kiểm tra hai vector cùng hướng (`cos = +1.0`), trực giao/vector 0 (`cos = 0.0`) và ngược hướng (`cos = -1.0`). Hệ quả: hàm viết sai hoàn toàn **`return float(np.sign(np.dot(a, b)))`** (bỏ qua hoàn toàn phép chia chuẩn $L_2$!) vẫn **PASS 100%** ở cả bài học lẫn kỳ thi mở khóa Phase 3!
   - **Lỗ hổng 3 — `ex-p04-08-pr-metrics` (`phase-03-06.json:2262-2275`)**: Ở `tc-1` (`[1, 1, 0, 0]` vs `[1, 0, 1, 0]`), `FP = FN = 1` nên `Precision == Recall == 0.5`; ở `tc-2`, `TP = 0` nên `Precision == Recall == 0.0`. Học viên **viết lộn ngược công thức Precision thành Recall và ngược lại** vẫn **PASS 100%**!

9. **[HIGH — MỞ RỘNG `V3-ACAD-008`] Lỗ hổng chấm đậu SQL Injection ở CẢ bài tập `ex-p02-09-sqlite-query` LẪN Cổng Mastery `p02-q6`**:
   - Không chỉ câu thi `p02-q6` (`ASSESSMENTS.json:532-554`) mà cả bài tập `ex-p02-09-sqlite-query` (`phase-00-02.json:2790-2856`) đều chỉ truyền số thực `0.8`, `0.95` vào `sqlite3.Connection` thật mà không dùng `conn.set_trace_callback` hay kiểm tra AST/placeholder `?`, khiến lời giải nối chuỗi f-string trực tiếp vẫn đạt điểm tuyệt đối.

10. **[HIGH — PHÁT HIỆN MỚI] "Mutant giả" (`Fake Negative Mutants`) chết vì `NameError` thay vì kiểm chứng độ chặt của bộ test**:
    - Phát hiện **4 mẫu `negativeMutants`** trong `phase-00-02.json` đặt **sai tên hàm** so với chữ ký bài tập:
      - `ex-p02-05-numpy-cosine` (`dòng 2352`): đề gọi `cosine_sim`, mutant viết `def cosine_similarity(...)`.
      - `ex-p02-07-loss-trend` (`dòng 2602`): đề gọi `best_checkpoint_epoch`, mutant viết `def best_epoch(...)`.
      - `ex-p02-08-scale-no-leak` (`dòng 2727–2728`): đề gọi `scale_features`, cả 2 mutants viết `def safe_standardize(...)`.
    - Khi `verify.py` chạy các mutant này, chúng lập tức văng `NameError` ở dòng gọi hàm trong test, tạo ảo giác bộ test đã bắt được lỗi chia 0 hoặc lỗi rò rỉ dữ liệu!

11. **[CRITICAL — `V3-ACAD-003` & Lộ đáp án trên cùng trang]** Hỏng thang gợi ý L1–L5 và trùng lặp bài tập với code mẫu hiển thị ngay phía trên:
    - **4 bài ở Batch 03** bị hỏng Hint L4 thành chuỗi vô nghĩa `"biểu thức tương ứng"` (`ex-p02-01-venv-path-check`, `ex-p02-04-config-loader`, `ex-p02-05-numpy-broadcast`, `ex-p02-05-numpy-cosine`).
    - **6 bài** bị dán nhầm văn mẫu trace dòng lệnh C++ vô nghĩa ở Hint L4/L5 dù là câu hỏi lý thuyết `.venv`, đọc Loss Curve hoặc tìm hạng ma trận (`ex-p02-03-venv-predict`, `ex-p02-05-predict-shape`, `ex-p02-07-early-stop-check`, `ex-p03-04-predict-rank`, `ex-p03-06-predict-std`, `ex-p03-08-predict-divergence`, `ex-p04-03-predict-threshold`).
    - **9 bài `FILL_BLANK` / `DEBUG_REPAIR`** có Hint L5 xóa bớt code có sẵn trong `starterCode` thành 4–12 dấu `___` (kém hữu ích hơn lúc chưa mở gợi ý!).
    - **3 bài ở Batch 04** đặt đề bài tập trùng khít số liệu hoặc mã nguồn của khung `Worked Example` / `Runnable Code Example` nằm ngay phía trên trên cùng trang (`lesson-p03-05` trùng cả câu MCQ 15.4% lẫn hàm `bayes_posterior`; `lesson-p03-07` trùng hàm `numerical_grad`; `lesson-p03-09` trùng hàm `cross_entropy`).
    - **Thiếu bài `L5 COLD_START` ở `14/30` bài (`46.7%`)**: `6/10` bài ở Batch 03 (`p02-01, 02, 03, 08, 10` + `p02-06/07` không dùng thư viện của bài), `5/10` bài ở Batch 04 (`p03-02, 05, 06, 08, 09`), và `3/10` bài ở Batch 05 (`p04-03, 05, 07`).
    - **Cổng Mastery Phase 2 bỏ sót mục tiêu**: `ASSESSMENTS.json:441` mô tả `assess-p02-mastery` kiểm tra *"HTTP JSON Validation"*, nhưng cả 6 câu `p02-q1..q6` không có câu nào kiểm tra `lesson-p02-10` (hay `lesson-p02-07`).

---

### 2.4. Domain D — Đối chiếu Nguồn Chuẩn & Sẵn sàng Nghề nghiệp (FPT / NVIDIA / Qualcomm)

12. **Kiểm tra Nguồn Tài liệu Chuẩn (`SOURCE_CATALOG.json`) & Kỷ luật Thực thi Dự án (`.venv`)**:
    - Các nguồn chính được đối chiếu: *Python 3.13 Official Docs*, *Pro Git 2nd Ed*, *MIT Missing Semester*, *NumPy User Guide*, *pandas 3.0 User Guide*, *Mathematics for Machine Learning* (Deisenroth, Faisal, Ong — Cambridge Univ. Press), *MIT 18.06 Linear Algebra* (Strang), *3Blue1Brown*, *scikit-learn 1.9 User Guide*, *Stanford CS229 Notes*, *Google ML Crash Course*, và *Dive into Deep Learning (D2L)*.
    - **3 điểm lệch trích dẫn trong `sourceIds` cần chỉnh trung thực**:
      1. `lesson-p02-07` (Matplotlib) gắn `src-data-numpy-learn` và `src-data-kaggle-learn` — cả hai mục này trong `SOURCE_CATALOG.json` không có chương nào dạy Matplotlib (cần bổ sung *Matplotlib Official Quick Start Guide*).
      2. `lesson-p02-09` (SQLite) quên gắn `src-data-kaggle-learn` (dù `SOURCE_CATALOG.json:177` đã liên kết chiều ngược lại) và gắn nhầm `src-tool-mit-missing`.
      3. `lesson-p03-09` (Entropy/KL) gắn `src-math-mml-book` (chỉ liệt kê Ch. 2, 3, 5, 6.1–6.4 không có Entropy) — nên dẫn sang chương tương ứng của `src-dl-d2l` hoặc ghi chú rõ tài liệu Lý thuyết thông tin cho ML.
    - **Kỷ luật `.venv` trong Mini-Projects 2–4 (`PROJECTS_STUDIO.json`)**: Phát hiện thêm `mini-p02-data-cleaner` (M3, dòng 236), `mini-p03-linalg-numpy-engine` (M2/M3/README, dòng 391, 397, 462) và `mini-p04-sklearn-exp` (M2/M3, dòng 557, 563) vẫn gọi `python -m unittest` toàn cục thay vì `.\.venv\Scripts\python.exe` (mở rộng phạm vi của `V3-ACAD-015`).

---

## 3. Thứ tự Ưu tiên Chỉnh sửa cho `@builder` ở Giai đoạn 3 (Actionable Roadmap)

1. **Ưu tiên P0 (Chặn nghiệm thu — Sửa ngay đầu Giai đoạn 3)**:
   - Sửa lỗi khoa học & cập nhật `expectedOutput` tất định cho cả 4 bài Phase 4 (`lesson-p04-01` dùng `f1_score` thật song song `accuracy_score`; `lesson-p04-04` sửa `[1]` + thêm `"pandas"` vào `requiredPackages` + thêm `SimpleImputer` nhánh `'cat'`; `lesson-p04-09`; `lesson-p04-10` thêm code Slice Error Analysis) để `verify.py` trên `.venv` có `scikit-learn` đạt **PASS 100% (`exit 0`)**.
   - Sửa phát biểu toán học Định lý Eckart–Young–Mirsky ở `lesson-p03-04` (phân biệt chuẩn phổ $\sigma_{k+1}$ và chuẩn Frobenius $\sqrt{\sum_{i>k}\sigma_i^2}$) và công thức gộp `log_softmax` (Log-Sum-Exp thực thụ chống cả underflow) ở `lesson-p03-10` + bổ sung định nghĩa Sigmoid.
   - Bịt ngay **4 lỗ hổng chấm điểm nghiêm trọng**: (a) chống f-string SQL Injection bằng `conn.set_trace_callback` ở `ex-p02-09-sqlite-query` và `p02-q6`; (b) thêm vector lệch trục `[3, 4]` vs `[4, 3]` (`cos = 0.96`) ở `ex-p02-05-numpy-cosine`, `ex-p03-03-debug-cosine-zero` và `p03-q7` để chặn hàm `sign(dot)` và chuẩn $L_1$; (c) thêm test `FP != FN` ở `ex-p04-08-pr-metrics` để chặn tráo Precision/Recall; (d) sửa `ex-p02-04-config-loader` kiểm tra chặt `isinstance(seed, int) and not isinstance(seed, bool)` và sửa tên hàm cho 4 `negativeMutants` bị `NameError`.
2. **Ưu tiên P1 (Cấu trúc DAG, Thang gợi ý L1–L5 & Độ sâu Sư phạm)**:
   - Khép kín toàn bộ các cạnh tiên quyết bị đứt trong `CURRICULUM_GRAPH.json` (`lesson-p02-07`, `lesson-p02-08 -> mini-p02-data-cleaner`, `lesson-p03-03 -> lesson-p03-04 -> lesson-p03-10 / mini-p03 / lesson-p04-05`, `lesson-p04-05 -> assess-p04-mastery`) và bổ sung câu hỏi HTTP JSON Validation vào `assess-p02-mastery`.
   - Quét sạch 100% cụm `"biểu thức tương ứng"`, văn mẫu trace C++ sai chỗ, lỗi cú pháp `+ =` / `- =` / `> =` và các Hint L5 nhiều dấu `___` hơn `starterCode`.
   - Mở rộng phần giải thích từng bước của 28 bài bị nén lên ~`250–420` từ, lấp đầy các mục tiêu bị bỏ trống (Pandas code thật + CoW Pandas 3.0, công thức IQR ở `p02-08`, HTTP methods & timeout ở `p02-10`, quy ước `W.T` ở `p03-02`, phân phối Gaussian/Bernoulli & $N$ vs $N-1$ ở `p03-06`, đạo hàm riêng nhiều biến ở `p03-07`, dòng chiếu `Xc @ Vt[:k].T` ở `p04-05`, giải thích nghiệm thưa L1 & `C = 1/lambda` ở `p04-07`, công thức AP ở `p04-08`).
3. **Ưu tiên P2 (Bài tập `COLD_START` & Cân đối Ngân sách 420 phút/tuần)**:
   - Bổ sung bài `L5 COLD_START` thực chất (không trùng code mẫu trên trang, có dùng Pandas/NumPy thật) cho các bài đang thiếu và thay thế bài nhảy bước `ex-p02-05-numpy-cosine` ở Phase 2.
   - Giãn tải Tuần 6 và Tuần 8 trong `WEEKLY_PLAN.json` để bảo đảm sinh viên CNTT năm 3 học thực chất không vượt trần `420 phút/tuần`, và chuẩn hóa lệnh `.\.venv\Scripts\python.exe` trong `mini-p02`, `mini-p03`, `mini-p04`.
