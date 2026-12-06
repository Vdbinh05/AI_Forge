# BÁO CÁO TỔNG HỢP TRẢI NGHIỆM HỌC THỬ ĐỘC LẬP — AI FORGE V3 (`USER_LEARNING_REPORT`)

> [!IMPORTANT]
> **Tuyên bố Minh bạch Bắt buộc (Mandatory Simulation Disclaimer)**: Toàn bộ báo cáo tổng hợp này (bao gồm Phiên Baseline Giai đoạn 1, Phiên Kiểm chứng Phục hồi Python Wave 3A và 6 Kịch bản Hành trình Học thử `Scenarios A–F` ở Giai đoạn 5) là kết quả từ **các phiên học thử mô phỏng bằng AI (`AI-simulated learner sessions`)** do `AGENT 4 — USER (user-learner)` thực hiện trực tiếp qua trình duyệt Chromium (`1440x900` Desktop & `390x844` Mobile) tại `http://127.0.0.1:3000`. Báo cáo này **KHÔNG PHẢI** là bằng chứng thực nghiệm trên người học thật (`NOT empirical human-subject evidence`). Trong suốt quá trình, `user-learner` tuân thủ tuyệt đối quy tắc không đọc bất kỳ tệp nào trong `src/**`, `tests/**`, `scripts/**`, `content/exercises/**`, `content/assessments/**` hoặc `projects/*/reference/**`.

---

## 1. Hồ sơ Người học Đóng vai & Phạm vi Kiểm chứng

- **Hồ sơ người học**: Sinh viên CNTT năm 3 tại Việt Nam, GPA `3.36/4.0`, nắm vững tư duy logic/vòng lặp/mảng/bộ nhớ C++, đã quên nhiều cú pháp Python, chưa có nền tảng Toán AI/ML vững chắc, tiếng Anh kỹ thuật trung bình yếu, dễ có tâm lý phụ thuộc AI sinh code, quỹ thời gian cứng **7 giờ/tuần = 420 phút/tuần**, máy cá nhân Windows 11 / Core i9 / RTX 4060 8GB VRAM / 16GB RAM.
- **Tài liệu nhật ký thành phần**:
  - Giai đoạn 1 (Baseline V2.1 + Codex UX): [P1_USER_BASELINE_SESSION.md](reviews/P1_USER_BASELINE_SESSION.md)
  - Giai đoạn 3 (Kiểm chứng Phục hồi Python Wave 3A): [USER_BATCH_WAVE_3A.md](reviews/USER_BATCH_WAVE_3A.md)
  - Giai đoạn 5 (Chi tiết 6 Kịch bản `Scenarios A–F` + Mobile `390x844`): [USER_SCENARIOS_B_TO_F.md](reviews/USER_SCENARIOS_B_TO_F.md)
  - Milestone 6 & Vòng `/swarm` (Tái kiểm chứng trình duyệt thật đóng `USR-P5-01..04` & `6/6` điểm ma sát UX phụ): [USER_V3_RETEST_REPORT.md](reviews/USER_V3_RETEST_REPORT.md), [SWARM_LEARNER_VERIFICATION.md](reviews/SWARM_LEARNER_VERIFICATION.md)

---

## 2. Đối sánh Tiến bộ Trải nghiệm Học tập: V2.1 Baseline vs V3 (Giai đoạn 5)

| Khía cạnh trải nghiệm | Trạng thái Baseline (Giai đoạn 1) | Trạng thái AI Forge V3 (Giai đoạn 5) | Đánh giá của USER |
|---|---|---|---|
| **Định hướng & Nhãn ngân sách 420p/tuần** | Thanh `350 / 420 phút` tô xanh 83% gây nhầm là thời gian đã học; cuối bài thiếu nút *Bài tiếp theo*; nộp `/onboarding` ở câu 21 không tự cuộn lên kết quả | Ghi rõ `350 / 420 phút đã xếp lịch`; cuối mỗi bài có thẻ *Bước tiếp theo trong lộ trình*; nộp `/onboarding` tự cuộn mượt lên bảng kết quả; toàn bộ 22 tuần trên `/roadmap` giữ nghiêm `<= 420 phút/tuần` | **Cải thiện vượt bậc** (`7.5 -> 9.0/10`) |
| **Cầu nối C++ -> Python & Thứ tự tiên quyết** | Bài 0 chưa dạy `/` đã hỏi `90 / 60`; Bài 1 chưa dạy `elif`/`def` đã bắt viết hàm rẽ 3 nhánh; lịch Tuần 1 sau chẩn đoán chèn 3 bài bổ trợ *Slicing/Dict* lên trước cả Bài 1 | Bài 0 có mục *3 cú pháp Python tối thiểu* + chú thích thuật ngữ dễ hiểu; lịch bổ trợ xếp đúng **sau** bài nền tảng `p01-01..03`; liên hệ C++ xuyên suốt tới cả PyTorch MHA (`row-major stride` ở `p09-03`) và FAISS (`float32 C-contiguous` ở `p07-05`) | **Xuất sắc** (`6.0 -> 9.3/10`) |
| **Thông báo lỗi, Gợi ý L1–L6 & Bộ chấm** | `AssertionError:` trống trơn; gợi ý `SyntaxError` tĩnh chung chung; gợi ý `L4` bị hỏng chữ hàng loạt thành *"biểu thức tương ứng"*; lộ dòng `_aiforge_execute` | Ẩn `_aiforge_execute`; hiện rõ `Nhận được ... != kỳ vọng ...`; hộp *Phân tích lỗi thông minh (Rule-based — không tự sinh code bằng AI)* bắt trúng lỗi C++ (`? :`, `&&`, `else if`); toàn bộ gợi ý `L1–L5` viết lại mạch lạc | **Rất tốt** (`5.0 -> 9.0/10`) |
| **Chống học vẹt / Chống lệ thuộc AI & Chuộc Mastery** | Bấm *Đánh dấu đã đọc* hoặc làm `1/2`, `2/3` bài đã nhảy `PRACTICED`; mở `L6` rồi `F5` xóa được vết; Project Studio dán chữ `"Ran 10 tests OK"` giả mạo được | Phải đạt 100% bài bắt buộc mới lên `PRACTICED`; vết `L6` lưu bền vững trong IndexedDB qua `F5` và chỉ khôi phục quyền `MASTERED` khi tự giải sạch **Bài tập biến thể** (`<= L4`); chế độ *Tự luyện độc lập* khóa gợi ý trước lần chạy đầu; Project 1 chặn chuỗi giả mạo, bắt buộc biên lai ký số | **Thực chất, công bằng** (`6.5 -> 9.2/10`) |
| **Hiển thị Code, Công thức, Labs & Mobile** | Font ligature gộp `==` nhìn giống hệt `=`; ô `Stdin` luôn mở ở bài viết hàm; Lab 13 thiếu nút tắt/bật $\sqrt{d_k}$; `/resources` cắt cụt 8 mục | `==` tách rõ hai dấu `= =`; thu gọn `Stdin`; Lab 13 có nút `Chia cho √d_k` thấy ngay Softmax vọt từ `0.6821` lên `0.9503`; `/resources` tìm đủ `542` bài không cắt bớt; Mobile `390x844` đạt `0px` tràn ngang trên 5/5 trang | **Tốt, còn 2 lỗi hiển thị nhỏ cần sửa** (`7.5 -> 8.6/10`) |

---

## 3. Tóm tắt Kết quả 6 Kịch bản Học thử Độc lập (`Scenarios A–F`)

1. **Scenario A — Python Recovery & 6 Chế độ Học tập (`lesson-p00-01`, `p01-01..04`, `p01-09`, `11`, `14`, `16`)**:
   - Chế độ `3. Tự luyện độc lập` khóa gợi ý trước lần chạy thử đầu tiên đúng cam kết; khi cố ý viết vòng lặp đánh số từ `0` kiểu C++ ở `find_convergence_epoch`, hệ thống báo diff rõ ràng (`Nhận được 3 != kỳ vọng 4`) và mở khóa gợi ý `L1` ngay sau lần thử đầu.
   - Đã kiểm chứng thành công cơ chế mở `L6` -> tải lại `F5` (vết vẫn giữ `Độc lập: 1/2`) -> tự giải bài biến thể `compare_refs` để khôi phục `Độc lập: 2/2`, chạy `with open` UTF-8 thật trong Pyodide (`p01-11`), và viết bộ `assert` săn hàm lỗi (`p01-16`).
   - *Điểm vướng phát hiện*: Lọc ẩn bài `FILL_BLANK` trong chế độ `3. Tự luyện độc lập` làm học viên giải hết bài trên màn hình vẫn dừng ở `Bài bắt buộc đạt: 2/3` cho tới khi chuyển về `Đầy đủ` (`USR-P5-02`).
2. **Scenario B — Toán cho AI & Phòng thí nghiệm Vector (`lesson-p03-03`, `p03-10`, `lab-01-vector-cosine`)**:
   - Chứng minh $\|\hat{a} - \hat{b}\|_2^2 = 2 - 2\cos\theta$ kết hợp `Lab 1` giúp hiểu sâu quan hệ Cosine vs Euclid L2.
   - Giải thích **Fused Log-Sum-Exp** ở `lesson-p03-10` (so sánh `[-1000, 0]` bị kẹt `27.63` mất đạo hàm khi dùng `log(clip(softmax))` với `1000.0` chính xác khi gộp công thức) cực kỳ sáng tỏ. Đã thử mắc lỗi quên `keepdims=True` rồi tự sửa đạt `PRACTICED 2/2` trên cả hai bài mà không mở `L6`.
3. **Scenario C — Học máy Cổ điển, Data Leakage & Dữ liệu Lệch (`lesson-p04-01`, `p04-08`)**:
   - Đã phân biệt rành mạch `pipe.score()` (`Accuracy = 0.80`) với `f1_score` (`0.4286`) trên tập lệch 80:20, 3 họ Data Leakage (Preprocessing, Group, Temporal), và vì sao PR-AUC trung thực hơn ROC-AUC khi lớp âm áp đảo. Thử cố tình chuẩn hóa `X_val` bằng mean/std của `X_val` bị bộ test bắt lỗi ngay; sửa lại đạt `PRACTICED 3/3` và tự viết giải trình bằng lời riêng.
4. **Scenario D — Thị giác Máy tính, Project Studio & Mobile `390x844` (`lesson-p06-03`, `lab-09-conv2d`, `proj-1-image-classifier`)**:
   - Tự cài đặt `conv2d_2d` vượt qua cả ảnh chữ nhật $H \neq W$ (`PRACTICED 2/2`), thực nghiệm kernel phát hiện cạnh trên `Lab 9`, kiểm tra hướng dẫn phần cứng RTX 4060 8GB / fallback CPU trên `Project 1`, xác nhận hệ thống chặn chuỗi `"Ran 10 tests... OK"` giả mạo, và xác nhận `0px` tràn ngang trên khung hình di động `390x844`.
5. **Scenario E — Hướng FPT AI: FAISS, Retrieval Eval & Hybrid RAG (`lesson-p07-05`, `p07-08`, `p08-03`)**:
   - Nắm rõ lý do dùng `faiss-cpu` trên Windows 11, 4 hợp đồng mảng `float32 C-contiguous`, khác biệt giữa `HitRate@K` và `Recall@K`, loại bỏ `self-match`, đo độ trễ `p95`, công thức Okapi BM25 và hợp nhất thứ hạng RRF. Tự giải bài `eval_image_to_image` đạt `PRACTICED 2/2`.
   - *Lỗi hiển thị phát hiện*: Bảng Markdown ở mục 1 của `lesson-p07-08` bị vỡ cột và lộ mã LaTeX sống do chưa escape dấu `|` trong `|\text{TopK} \cap G_q|` (`USR-P5-01`).
6. **Scenario F — Hướng NVIDIA / Qualcomm: Attention, Lab 13, Segmentation, Nghiên cứu, Kho 542 Bài & Career (`lesson-p09-01`, `p09-03`, `lab-13`, `p10-03`, `p11-02`, `/resources`, `/career`)**:
   - Tự cài đặt `sdpa_numpy` đạt `PRACTICED 2/2`; bật/tắt nút `Chia cho √d_k` trên `Lab 13` quan sát trực tiếp Softmax bão hòa (`0.6821 -> 0.9503`); hiểu rõ Đẳng biến hoán vị (`Equivariance`) vs Bất biến (`Invariance`), Sinusoidal PE cộng vào $X_0 = E + P$, đồng nhất thức $\text{Dice} = 2\,\text{IoU}/(1+\text{IoU})$, và cách đặt Giả thuyết nghiên cứu bác bỏ được (tránh ngụy biện *"chạy LoRA mặc định = đóng góp mới"*). Tìm kiếm mượt toàn bộ `542` bài gốc tiếng Anh trên `/resources` kèm nhãn minh bạch `0 HUMAN_REVIEWED`.

---

## 4. Danh mục Khó khăn & Lỗi Giao diện Còn Tồn đọng Phát hiện ở Giai đoạn 5 (Dành cho Câu hỏi #29 & Vòng Hoàn thiện Cuối)

| Mã | Mức độ | Vị trí cụ thể | Mô tả chi tiết dưới góc nhìn người học | Đề xuất xử lý gọn |
|---|---|---|---|---|
| **`USR-P5-01`** | **Trung bình (Nên sửa trước bàn giao)** | `/learn/lesson-p07-08` (Mục 1 — Bảng so sánh `HitRate@K`, `Recall@K`, `AP@K`) | Cú pháp giá trị tuyệt đối `|\text{TopK} \cap G_q|` và `|G_q|` nằm trong bảng Markdown không được escape dấu `|`, khiến bảng vỡ cột, hiện mã LaTeX sống (`$\mathbb{I}(`, `$\frac{`, `> 0)$`) và làm mất 2 cột giải thích tiếng Việt. | Thay `|...|` bên trong các ô bảng Markdown thành `\lvert ... \rvert` (và rà quét toàn bộ 125 bài xem còn bảng nào chứa `|` trong `$...$` không). |
| **`USR-P5-02`** | **Trung bình** | `LessonDetailClient` — Chế độ `2. Thực hành có hướng dẫn` & `3. Tự luyện độc lập` (ví dụ `/learn/lesson-p01-04`) | Chế độ `3. Tự luyện độc lập` ẩn bài `FILL_BLANK` (và chế độ 2 ẩn bài `COLD_START`), nên khi người học giải xong 100% bài hiện trên màn hình ở Chế độ 3 thì tiến độ vẫn dừng ở `LEARNING · Bài bắt buộc đạt: 2/3` (phải tự quay về `Đầy đủ` mới thấy bài còn thiếu); đồng thời khi làm thêm biến thể thì hiện `Độc lập: 4/3`. | Giữ hiển thị đủ các bài bắt buộc trong Chế độ 3 (áp khóa gợi ý đầu cho tất cả), hoặc hiện nút nhắc *"Còn 1 bài bắt buộc đang ẩn ở chế độ này — Bấm hiện tất cả để đạt PRACTICED"*, và kẹp hiển thị `Độc lập: 3/3`. |
| **`USR-P5-03`** | **Thấp - Trung bình** | `MarkdownLesson` / hộp `Sơ đồ tư duy` ở Phase 9–11 (`p09-01`, `p09-03`, `p10-03`, `p11-02`) và `/resources` | Hộp `Sơ đồ luồng kiến trúc (Mermaid Flow Specification)` đang in nguyên mã nguồn Mermaid thô (`flowchart LR Q[...] --> MM1[...]`, `style PATCH fill:...`) thay vì sơ đồ trực quan dễ nhìn như sơ đồ mũi tên tiếng Việt ở Phase 0–8. | Chuyển sang render sơ đồ khối/SVG trực quan từ cú pháp `flowchart` đơn giản, hoặc hiển thị dạng các bước luồng mũi tên sạch không lộ lệnh `style fill:#...` / mã biến `MM1`. |
| **`USR-P5-04`** | **Thấp** | `/career`, `/onboarding`, banner `Quy tắc Mastery:` & nút phụ trên `/labs/*` | Ở `/career`, danh sách badge `Còn thiếu:` đặt sát nhau không có dấu ngăn cách khi đọc liền (`assess-diag-00assess-p01-mastery...`) và dòng mô tả đầu trang `/career` (cùng `<title>` trang chủ) vẫn ghi `AI Forge V2`; một vài nút/banner còn kèm slug kỹ thuật (`lesson-p09-01`, `ex-p01-04-*`). | Đồng bộ chuỗi giao diện sang `AI Forge V3`, thêm khoảng cách/dấu phẩy giữa các nhãn ở `/career` và ưu tiên hiển thị tiêu đề tiếng Việt. |

---

## 5. Trả lời Độc lập 8 Câu hỏi của Người học (Bản Tổng kết V3 — Sau Scenarios A–F)

1. **Định hướng ban đầu & Điều hướng xuyên suốt**: **9.0/10** — Mở ứng dụng biết ngay việc cần làm tiếp theo qua thẻ **Học tiếp**, nhãn ngân sách tuần ghi rõ số phút *đã xếp lịch*, cuối mỗi bài học đều có thẻ **Bước tiếp theo trong lộ trình**, và cả Desktop `1440x900` lẫn Mobile `390x844` đều gọn gàng không tràn ngang.
2. **Độ dễ hiểu của Lý thuyết & Cầu nối C++ -> Python -> AI/ML**: **9.2/10** — Các bài học không còn bị cụt chữ như bản cũ; mọi công thức từ Cosine, Log-Sum-Exp, Precision/Recall/AP, Conv2D, Okapi BM25, RRF đến Scaled Dot-Product Attention và Mask/Boundary IoU đều có giải nghĩa ký hiệu, ví dụ nhẩm tay số nhỏ và liên hệ ngược về C++ (như bộ nhớ `row-major stride` ở MHA hay con trỏ `float32 C-contiguous` ở FAISS). Chỉ cần sửa lỗi vỡ bảng LaTeX ở `lesson-p07-08` (`USR-P5-01`) và hiển thị đẹp hơn khối sơ đồ Mermaid ở Phase 9–11 (`USR-P5-03`).
3. **Khả năng Tự viết Code không cần AI ngoài**: **9.0/10** — Không còn bài tập nào hỏi kiến thức của bài chưa học. Sau khi đọc kỹ lý thuyết và chạy ví dụ mẫu, tôi tự viết được từ trang trắng (`COLD_START`) các hàm chuẩn hóa hàng L2, BCE, Fit-on-Train Scaler, kiểm định Group Leakage, Conv2D ảnh chữ nhật, chấm điểm Image-to-Image Retrieval và Scaled Dot-Product Attention mà không cần mở `L6` hay muốn hỏi AI bên ngoài.
4. **Chất lượng Thông báo lỗi & Thang Gợi ý (L1–L5)**: **9.0/10** — Lỗi `"biểu thức tương ứng"` ở `L4` đã biến mất hoàn toàn; Traceback sạch sẽ không lộ hàm bọc nội bộ; hộp phân tích lỗi Rule-based trung thực (ghi rõ không dùng AI sinh code) chỉ đúng lỗi C++ và bảng test hiện rõ giá trị nhận được vs kỳ vọng.
5. **Tính Công bằng của Bộ chấm đối với Cách giải Hợp lệ Khác & Chống Gian lận**: **9.4/10** — Chấm theo hành vi thực thi nên chấp nhận mọi cách viết đúng bản chất, đồng thời bắt rất chặt các lỗi ngầm thực tế (quên `keepdims=True`, chuẩn hóa nhầm trên `X_val`, quên lọc `self-match`, quên chia $\sqrt{d_k}$, viết thiếu `assert` số âm, hoặc dán chữ `"Ran 10 tests OK"` giả mạo).
6. **Tải nhận thức, 6 Chế độ Học tập & Phòng thí nghiệm AI**: **8.7/10** — Toán tử `==` hiển thị rõ nét, ô `Stdin` tự thu gọn ở bài viết hàm, các AI Labs (`Lab 1`, `Lab 9`, `Lab 13` với nút `Chia cho √d_k`) cực kỳ trực quan. Riêng Chế độ `3. Tự luyện độc lập` rất hữu ích nhờ khóa gợi ý trước lần chạy đầu, nhưng cần chỉnh lại việc ẩn bài `FILL_BLANK` để người học không bị kẹt ở `2/3` khi muốn lên `PRACTICED` (`USR-P5-02`).
7. **Tính Thực tế của Thời lượng 420 phút/tuần**: **8.8/10** — Lịch 22 tuần trên `/roadmap` phân bổ hợp lý (`340–420 phút/tuần`, 12 tuần đầu `4.600 phút` kèm `30–65 phút` ôn tập mỗi tuần; tài liệu ngoài và kho `542` bài tiếng Anh ghi rõ là tự chọn không tính vào trần 420 phút). Với một sinh viên năm 3 vừa đọc công thức mới vừa tự debug các bài `COLD_START` ở Phase 3–9, các tuần có `400–420 phút` (như Tuần 6, 10, 11, 13–15) sẽ khá căng nhưng khả thi nếu tận dụng quỹ 40–55 phút ôn tập có sẵn trong tuần.
8. **Cảm nhận Tiến bộ, Độ bền Lưu dữ liệu & Định hướng Nghề nghiệp**: **9.2/10** — Tiến độ lưu IndexedDB bền vững qua cả nâng cấp phiên bản DB lẫn tải lại trang, cơ chế làm bài biến thể để chuộc lại quyền `MASTERED` sau khi lỡ xem `L6` rất công bằng, và trang `/career` trình bày rõ ràng, trung thực khoảng cách kỹ năng thực tế cho cả 3 mục tiêu FPT AI, NVIDIA TAO và Qualcomm Research.

### Minh chứng Ảnh chụp Màn hình Giai đoạn 5
- [p5_01_independent_mode_hint_shield.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_01_independent_mode_hint_shield.png) — Chế độ `3. Tự luyện độc lập` khóa gợi ý trước lần thử đầu tiên trên `lesson-p01-04`.
- [p5_02_lab13_attention_sqrt_dk.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_02_lab13_attention_sqrt_dk.png) — `Lab 13` khi tắt `Chia cho √d_k`: trọng số Softmax bão hòa vọt lên `0.9503`.
- [p5_03_resources_542_reference_search.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_03_resources_542_reference_search.png) — Tìm kiếm xuyên suốt `542` bài đọc gốc tiếng Anh trên `/resources` kèm nhãn `ORIGINAL_ENGLISH · 0 HUMAN_REVIEWED`.
- [p5_04_p07_08_table_pipe_bug.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_04_p07_08_table_pipe_bug.png) — Bằng chứng lỗi `USR-P5-01`: bảng Markdown ở `lesson-p07-08` bị vỡ cột do dấu `|` trong công thức LaTeX.
- [p5_05_mobile_390x844_lesson_p06_03.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p5_05_mobile_390x844_lesson_p06_03.png) — Giao diện di động `390x844` trên `lesson-p06-03` gọn gàng, `0px` tràn ngang.

---

## 6. Kết quả Tái kiểm chứng Giai đoạn Hoàn thiện (Milestone 6 — Real-Browser Retest)

> **Lưu ý mô phỏng (`AI-simulated learner retest`)**: Phiên tái kiểm chứng Milestone 6 được thực hiện bằng Chromium thật (Playwright `1440x900` Desktop & `390x844` Mobile) trên máy chủ chạy tại `http://127.0.0.1:3000`, giữ nguyên kỷ luật không đọc mã nguồn nội bộ (`src/**`, `tests/**`, `scripts/**`, `content/exercises/**`, `content/assessments/**`, `projects/*/reference/**`). Báo cáo chi tiết xem tại [USER_V3_RETEST_REPORT.md](reviews/USER_V3_RETEST_REPORT.md).

### 6.1. Trạng thái Đóng 4 Vấn đề Giai đoạn 5 (`USR-P5-01..04`)

| Mã vấn đề | Trạng thái sau Milestone 6 | Tóm tắt bằng chứng tái kiểm chứng |
|---|---|---|
| **`USR-P5-01`** (`M2-SYS-01`) | **ĐÃ ĐÓNG (VERIFIED FIXED)** | Bảng Mục 1 của `/learn/lesson-p07-08` và `/learn/lesson-eng-05` hiển thị đầy đủ cột và công thức KaTeX chuẩn, không còn vỡ cột hay lộ LaTeX sống; `0px` tràn ngang toàn trang trên Desktop & Mobile (`390x844`). |
| **`USR-P5-02`** (`M2-SYS-02`) | **ĐÃ ĐÓNG (VERIFIED FIXED)** | Trên `/learn/lesson-p01-04`, Chế độ 2 & Chế độ 3 hiện banner báo bài bắt buộc đang ẩn cùng nút 1-click `Hiện thêm 1 bài bắt buộc đang ẩn`. Lá chắn gợi ý Chế độ 3 khóa chặt trước lần chạy đầu, mở `L1` sau lỗi `0-based` C++ (`Nhận được 3 != kỳ vọng 4`), đạt `PRACTICED · Bài bắt buộc đạt: 3/3 · Độc lập: 3/3` và cộng biến thể thành `Biến thể tự luyện: +1` (không bao giờ hiện `4/3`). |
| **`USR-P5-03`** (`M2-SYS-03`) | **ĐÃ ĐÓNG (VERIFIED FIXED)** | Tất cả 7 điểm kiểm tra (`p09-01`, `p09-03`, `p10-03`, `p11-02`, `dsa-01`, `eng-01`, `/resources` `Vision Transformers (ViT)`) đã dựng sơ đồ luồng SVG trực quan độ tương phản tốt kèm `<details>` `Xem mã nguồn Mermaid DSL` mặc định đóng, `0px` tràn ngang trang. |
| **`USR-P5-04`** (`M2-SYS-04`) | **ĐÃ ĐÓNG (VERIFIED FIXED)** | `<title>` thống nhất `AI Forge V3`, `0` lần xuất hiện `AI Forge V2` trên `/`, `/career`, `/learn/lesson-p00-01`, `/learn/lesson-dsa-09`. Các pill `Còn thiếu:` trên `/career` có khoảng cách `6px` và xuống dòng gọn gàng. |

### 6.2. Kiểm tra Các Khu vực Nhạy cảm Mới Bổ sung
- **`/learn/lesson-p05-05` & `/learn/lesson-p05-10`**: Ví dụ đối chứng `SGD (0.5253)` vs `AdamW (41.1307)` giải thích rõ nguyên nhân overshoot; đề `L5 COLD_START` mới và khung gợi ý `Mức 5` hiển thị sạch trong `<pre><code>` (`0` lỗi `<p>`/`<em>`); chọn sai MCQ trên bài chưa có biến thể (`lesson-p05-05`) hiện thông báo trung thực khóa `MASTERED` khi quay lại chọn đúng trực tiếp (`Độc lập: 0/3`).
- **`/projects/proj-research-ext`**: `0px` tràn ngang trên cả Desktop & Mobile; thiết kế giai thừa $2\times 2$ (`global_pool` vs `spatial_focus_l2norm` $\times$ `fp32` vs `int8_quant`) được mô tả rõ trong `run_ablation.py`.
- **Các điểm nhỏ ghi nhận tại thời điểm Milestone 6 (đã đóng 100% ở Mục 7 bên dưới)**: Cột 3 bảng `lesson-p07-08` trên Mobile hơi hẹp (`62px`), dấu `**...**` trong thẻ code ở bảng `lesson-eng-05`, sơ đồ SVG `LR` rộng cần gợi ý kéo ngang và nhãn mũi tên chạm nhẹ viền hộp ở `p09-01`, dấu backtick nguyên văn ở tiêu đề bài code `lesson-p05-05`/`p05-10`, và tên khóa JSON thô (`titleEn:`, `researchQuestionVi:`, `\factorial_2x2`) trên `/projects/proj-research-ext`.

---

## 7. Tái kiểm chứng Trình duyệt Thật ở Vòng `/swarm` & `/boost` (`SWARM_LEARNER_VERIFICATION.md`)

> **Lưu ý mô phỏng (`AI-simulated learner session — 0 HUMAN_REVIEWED`)**: Phiên học thử độc lập vòng `/swarm` (`@user-learner: 994f480c-1382-4256-9026-2ce17a6a702e`, báo cáo chi tiết tại [SWARM_LEARNER_VERIFICATION.md](reviews/SWARM_LEARNER_VERIFICATION.md)) và kiểm thử trình duyệt vòng `/boost` (`tests/e2e/boost-regressions.spec.ts`) xác nhận trên Chromium thật (`1440x900`, `390x844`, `320x780`) toàn bộ **6/6 điểm ma sát trình bày ghi nhận ở cuối Mục 6.2 cùng lỗi `p02-q6`/`/playground` đã được đóng hoàn toàn**:

1. **`/learn/lesson-p07-08` (Mobile `390x844`)**: Cột 3 (*Ý nghĩa thực tế*) mở rộng từ `62px` lên **`152px`**, đọc rõ theo cụm từ, cuộn ngang nội bộ trong `.table-scroll-container` (`0px` tràn ngang toàn trang).
2. **`/learn/lesson-eng-05`**: Toàn bộ 5 dòng cột 1 tách sạch thẻ `**...**` ra ngoài `<code>` (`0` dấu `**` thô), giữ nguyên cột 3 `nằm bên phải (|)` và sơ đồ SVG tiếng Việt có dấu.
3. **42 Sơ đồ SVG Bài học Core (`p09-01`, `p10-03`, `dsa-01`, `dsa-05`, `eng-05`, ...)**: Hiển thị đầy đủ dấu tiếng Việt tự nhiên, `0` va chạm nhãn cạnh – viền hộp, kèm dòng gợi ý `↔ Kéo ngang để xem trọn sơ đồ →` (vẫn bảo toàn 100% định danh Python & sơ đồ tiếng Anh trên `/resources`).
4. **Tiêu đề Bài tập & Gợi ý `Mức 1..6` (`lesson-p05-05`, `p05-10`, `p01-04`)**: Render inline `<code>` sạch sẽ (`0` dấu backtick `` ` `` thô trên `h2`/`h3`/banner Chế độ 2–3), không làm thay đổi băm `EVIDENCE_INDEX.json`.
5. **`/projects/proj-research-ext` (Tab 1 & Tab 3)**: Việt hóa trọn vẹn 13 trường đề cương nghiên cứu, bổ sung bảng **Khung Thực nghiệm Giai thừa 2×2 Mẫu** (cùng chế độ chịu tải nhiễu biên `boundary_noise_stress_2x2` ở vòng `/boost`) và sửa sạch `\x0cactorial_2x2` thành `` `factorial_2x2` ``.
6. **Cảnh báo Khóa `MASTERED` Minh bạch & Thực thi Pyodide `sqlite3` / `numpy`**: `ExerciseCard` cảnh báo rõ trước & sau khi mở giải thích trên `113/125` bài chưa có biến thể; câu bắt buộc `assess-p02-mastery#p02-q6` chạy `sqlite3` đạt `3/3` và `/playground` nạp mượt preset `NumPy Vector & Cosine` (`0` lỗi console, `0` request mạng ngoài).

