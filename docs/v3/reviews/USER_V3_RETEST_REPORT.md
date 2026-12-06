# BÁO CÁO KIỂM CHỨNG LẠI TRÊN TRÌNH DUYỆT THẬT (MILESTONE 6) — AI FORGE V3

> [!IMPORTANT]
> **Tuyên bố Minh bạch Bắt buộc (Mandatory Simulation Disclaimer)**: Toàn bộ nội dung kiểm chứng dưới đây là kết quả từ **phiên học thử mô phỏng bằng AI (`AI-simulated learner session`)** do vai diễn **USER LEARNER — Sinh viên CNTT năm 3 Việt Nam** thực hiện trực tiếp qua trình duyệt Chromium thật (Playwright, `1440x900` Desktop & `390x844` Mobile) tại `http://127.0.0.1:3000`. Báo cáo này **KHÔNG PHẢI** là bằng chứng thực nghiệm trên người học thật (`NOT empirical human-subject evidence`). Trong suốt quá trình, người học mô phỏng **tuyệt đối không đọc** bất kỳ tệp mã nguồn, bài kiểm thử hay dữ liệu gốc nào trong `src/**`, `tests/**`, `scripts/**`, `content/exercises/**`, `content/assessments/**`, hoặc `projects/*/reference/**`.

- **Hồ sơ người học đóng vai**: Sinh viên CNTT năm 3 tại Việt Nam, GPA `3.36/4.0`, nắm chắc tư duy C++, quên nhiều cú pháp Python, dễ có thói quen phụ thuộc AI, quỹ thời gian cứng `7 giờ/tuần = 420 phút/tuần`, tiếng Anh kỹ thuật trung bình yếu, máy cá nhân Windows 11 / RTX 4060 8GB VRAM / 16GB RAM.
- **Thời điểm & Môi trường**: `2026-12-06`, Chromium Headless (`1440x900` Desktop & `390x844` Mobile), Console Errors: `0` trên mọi luồng Desktop & Mobile đã kiểm tra.
- **Thư mục lưu ảnh chụp minh chứng**: `%USERPROFILE%\.gemini\antigravity\brain\6f79e726-7e00-4ea6-93db-e1e56f23d610\scratch\tmp_user_m6\`

---

## 1. Kết quả Tái kiểm chứng 4 Vấn đề Tồn đọng (`USR-P5-01..04` / `M2-SYS-01..04`)

| Mã tồn đọng | Hạng mục kiểm tra | Kết luận sau tái kiểm chứng | Bằng chứng cụ thể (Desktop `1440x900` & Mobile `390x844`) | Điểm nhỏ còn có thể tinh chỉnh |
|---|---|---|---|---|
| **`USR-P5-01` / `M2-SYS-01`** | Bảng Markdown & Công thức KaTeX ở `/learn/lesson-p07-08`, `/learn/lesson-eng-05` | **ĐÃ SỬA ĐẠT (FIXED)** | - `lesson-p07-08` (Mục 1): Bảng 4 cột (`Chỉ số`, `Công thức cho 1 truy vấn q`, `Ý nghĩa thực tế`, `Bẫy triển khai phổ biến`), 3 dòng (`HitRate@K`, `Recall@K`, `AP@K / mAP@K`) hiển thị công thức KaTeX chuẩn xác ($\mathbb{I}(\lvert\text{TopK} \cap G_q\rvert > 0)$, $\frac{\lvert\text{TopK} \cap G_q\rvert}{\lvert G_q\rvert}$, ...), không lộ LaTeX sống, không vỡ cột, không cắt chữ (`truncated: false`), `overflowPx: 0` trên cả Desktop & Mobile (`parentOverflowX: "auto"`).<br>- `lesson-eng-05` (Mục 1): Bảng 3 cột × 5 dòng hiển thị đủ ký hiệu $P(A \mid B)$, $\nabla_w L$, $\text{proj}_U(x)$, `overflowPx: 0`. | - Trên Mobile `390x844` của `lesson-p07-08`, cột công thức chiếm `186px` / tổng `442px` nên cột 3 (*Ý nghĩa thực tế*) bị nén còn `62px`, chữ tiếng Việt xuống nhiều dòng ngắn.<br>- Trên `lesson-eng-05` cột 1, các dấu `**...**` nằm trong cặp backtick `` `...` `` nên hiện ký tự `**given**` nguyên văn trong thẻ code. |
| **`USR-P5-02` / `M2-SYS-02`** | Luồng Chế độ 2 & 3, nút hiện bài ẩn, khóa gợi ý đầu, lỗi C++ `0-based`, biến thể & bảng trạng thái trên `/learn/lesson-p01-04` | **ĐÃ SỬA ĐẠT (FIXED)** | - **Chế độ 2**: Hiện rõ hộp cảnh báo vàng *"Chế độ này đang ẩn 1 bài bắt buộc: Tự viết bộ dò dừng sớm (Early Stopping)...; còn 1 bài chưa đạt"* + nút `Hiện thêm 1 bài bắt buộc đang ẩn`.<br>- **Chế độ 3**: Hiện hộp cảnh báo ẩn bài `FILL_BLANK` (*Ghép tên mô hình và điểm bằng enumerate + zip*) + nút `Hiện thêm 1 bài bắt buộc đang ẩn`. Trên bài `COLD_START`, lá chắn gợi ý khóa chặt (`Khóa gợi ý cho tới sau lần thử đầu tiên`, chưa có nút `Mở gợi ý cấp L1`).<br>- Bấm `Hiện thêm 1 bài bắt buộc đang ẩn`: mở ngay đủ 3/3 bài bắt buộc ngay trong Chế độ 3.<br>- Cố ý viết lỗi C++ `enumerate(val_losses)` (đếm từ `0`): Pyodide chấm `1/3 test case đạt`, báo rõ `AssertionError: Nhận được 3 != kỳ vọng 4 [kiểm tra: find_convergence_epoch([0.85, -1.0, 0.45, 0.28, 0.20], 0.30) == 4]` và **ngay lập tức mở khóa nút `Mở gợi ý cấp L1`**.<br>- Sửa `start=1` và giải sạch `format_ranked` + `[6, 4, 2] 2` -> `PRACTICED · Bài bắt buộc đạt: 3/3 · Độc lập: 3/3`. Giải tiếp biến thể `ex-p01-04-variant-predict-zip` (`1:10|3:20`) -> hiển thị chính xác **`PRACTICED · Bài bắt buộc đạt: 3/3 · Độc lập: 3/3 · Biến thể tự luyện: +1`** (tuyệt đối không còn hiện `4/3`). Mobile `overflowPx: 0`. | Không còn lỗi chặn người học. |
| **`USR-P5-03` / `M2-SYS-03`** | Sơ đồ SVG Mermaid & thẻ `<details>` xem mã DSL trên `lesson-p09-01`, `p09-03`, `p10-03`, `p11-02`, `dsa-01`, `eng-01` và `/resources?tab=reference&q=transformer` (`Vision Transformers (ViT)`) | **ĐÃ SỬA ĐẠT (FIXED)** | - Toàn bộ 7/7 trang đã dựng sơ đồ luồng SVG trực quan (`Sơ đồ luồng kiến trúc (Trực quan hóa tự động)`) độ tương phản cao, chữ rõ ràng, không lộ mã `flowchart LR` / `style fill` ra ngoài.<br>- Thẻ `<details>` (`Xem mã nguồn Mermaid DSL`) mặc định thu gọn (`open: false`) và mở trơn tru khi bấm.<br>- `overflowPx: 0` trên cả Desktop & Mobile; không có chữ nào bị cắt trong khung node (`clippedTexts: []`). | - Các sơ đồ `LR` dài (`p09-01`: `1345px`, `p09-03`: `1761px`, `ViT`: `1593px`, `dsa-01`: `817px`) vượt bề rộng cột nội dung (`706px` Desktop / `260px` Mobile) nên mới nhìn chỉ thấy 2–3 khối đầu và phải tự kéo ngang trong khung chứa (nên thêm gợi ý nhỏ *"Kéo ngang để xem hết sơ đồ →"*).<br>- Nhãn mũi tên `swapaxes(-2, -1)` ở `p09-01` và `~10^8+ phep toan` ở `dsa-01` chạm sát viền hộp kế bên; nhãn bên trong SVG dùng tiếng Việt không dấu. |
| **`USR-P5-04` / `M2-SYS-04`** | Khoảng cách nhãn `Còn thiếu:` trên `/career`, `<title>` & tính nhất quán `AI Forge V3` trên `/`, `/career`, `lesson-p00-01`, `lesson-dsa-09` | **ĐÃ SỬA ĐẠT (FIXED)** | - `<title>` đồng nhất `AI Forge V3 — Nền tảng học AI & Thị giác máy tính cá nhân hóa` trên mọi trang; `0` lần xuất hiện chữ `AI Forge V2` cũ.<br>- Trên `/career`, các nhãn trong mục `Còn thiếu:` đã tách thành pill viền cam có khoảng cách ngang `6px` (`x: 936..1042`, nhãn kế `1048`) và xuống dòng gọn (`y: 653 -> 680 -> 706`), không còn dính chữ.<br>- `overflowPx: 0` trên cả Desktop & Mobile. | - Các nhãn trong `Còn thiếu:` và cột `Liên kết` vẫn hiển thị mã định danh kỹ thuật (`assess-diag-00`, `mini-p01-cli-tracker`, `lesson-p01-01`); nếu bổ sung tên tiếng Việt ngắn hoặc tooltip sẽ thân thiện hơn với người mới. |

---

## 2. Kiểm tra Các Khu vực Nhạy cảm & Flag từ Phản biện Chuyên môn

### 2.1. `/learn/lesson-p05-05` & `/learn/lesson-p05-10` (Ví dụ đối chứng, `L5 COLD_START`, Hint L5 & Taint khi không có biến thể)
- **Ví dụ minh họa (`workedExampleMarkdownVi`) trên `lesson-p05-05`**: Giải thích cực kỳ sáng tỏ lý do trên dữ liệu lệch tỷ lệ 20× (`x[:, 1]` biên độ 15–20 vs `x[:, 0]` biên độ 1–2, loss đầu `76.2168` ở `seed=42`), `SGD (lr=0.002)` kéo loss xuống **`0.5253`** sau 4 bước còn `AdamW (lr=0.05)` mới hạ xuống **`41.1307`** cùng lịch `CosineAnnealingLR [0.05, 0.0427, 0.025, 0.0073]` do chuẩn hóa $\hat{m}_t / \sqrt{\hat{v}_t}$ khiến bước nhảy `w_1 * 20` bị quá đà (~1.0/bước). Điều này giúp sinh viên hiểu bản chất chứ không học vẹt `"AdamW luôn tốt hơn SGD"`.
- **Đề bài `L5 COLD_START` mới & Định dạng Hint L5**:
  - Đề `ex-p05-05-coldstart-adamw-cosine` (`train_adamw_cosine`) và `ex-p05-10-coldstart-grad-clip-sanity` (`reproducible_clipped_step`) ghi rõ ràng hạt giống, hình dạng tensor, thứ tự gọi hàm và lệnh chạy cục bộ `npm run verify:exercise -- ...`.
  - Mở lần lượt từ `L1` đến `L5` trên cả hai bài: khối `Mức 5 — Khung code gợi ý` hiển thị trọn vẹn trong thẻ `<pre><code>` thụt lề chuẩn, **không còn lỗi vỡ HTML `<p>`/`<em>`** (`emInCodeCount: 0` trên cả hai bài).
  - *Điểm nhỏ phát hiện*: Tiêu đề khung code `Bài code L4: Sửa thứ tự \`optimizer.step()\`...` và `Bài code L5: Tự viết vòng lặp \`AdamW\`...` hiện còn sót dấu backtick nguyên văn quanh tên hàm/lớp.
- **Thử cố tình chọn sai MCQ trên bài chưa có biến thể (`lesson-p05-05`, `hasVariantExercise === false`)**:
  - Chọn đáp án sai (`lr = 0.5`) -> hiện hộp đỏ *"Chưa đúng — hãy trace lại từng dòng code trước khi thử lại hoặc mở giải thích."* kèm nút `Xem giải thích & đáp án (sẽ khóa điểm tự giải độc lập)`.
  - Nếu chọn lại đáp án đúng ngay sau đó (chưa bấm xem giải thích): hiện thông báo trung thực rất rõ ràng: *"Đúng rồi (đã chọn sai ở lần thử trước — bài tập vẫn đạt để mở khóa bài tiếp theo, nhưng bài học này chưa có bài biến thể khôi phục nên trạng thái MASTERED sẽ bị khóa tới khi có biến thể hoặc đặt lại tiến độ)."* và thanh bên giữ đúng `Bài bắt buộc đạt: 1/3 · Độc lập: 0/3`.
  - *Chi tiết nhỏ phát hiện thêm*: Nếu bấm `Xem giải thích & đáp án` trước rồi mới chọn đáp án đúng, dòng chữ hiển thị là *"Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập)."* — vẫn khóa `Độc lập: 0/3` chính xác, nhưng chưa nhắc lại vế *"bài học này chưa có bài biến thể khôi phục..."* như nhánh trên.

### 2.2. `/projects/proj-research-ext` (Project Studio — Thiết kế giai thừa $2\times 2$)
- Giao diện hoạt động mượt trên cả Desktop (`1440x900`) và Mobile (`390x844`) với `overflowPx: 0`, chia 4 tab rõ ràng (`Kiến trúc, Dữ liệu & Phần cứng`, `Mốc & Rubric (0/3)`, `Starter vs Reference (2 file)`, `Benchmark, README, Git & Phỏng vấn`), có phần cứng RTX 4060 8GB / fallback Colab T4 và khóa biên lai xác minh chống dán giả mạo.
- Trong tab `Starter vs Reference (2 file)`, tệp `run_ablation.py` giải thích rõ bài toán giai thừa $2\times 2$ trên ảnh patch `3x8x8` (vùng tâm `4x4` mang hình dạng thật vs viền nền `8x8` mang đường tắt giả ở `aligned_bg` và đảo ngược ở `counter_bg`) qua 4 nhánh `(global_pool vs spatial_focus_l2norm) x (fp32 vs int8_quant)` trên `>= 3 seeds`, kết hợp `research_eval.py` (Mean±Std, Paired Delta, Bootstrap 95% CI, Worst-Group Accuracy, Bias Gap, nén INT8 4.0x).
- *Điểm vướng nhỏ trên `proj-research-ext`*:
  1. Ở Tab 1 mục `4 Đề án Mở rộng Nghiên cứu Đại học`, giao diện đang in tên khóa JSON tiếng Anh thô (`titleEn:`, `researchQuestionVi:`, `literatureBackgroundVi:`, `hypothesisVi:`, `datasetVi:`, `baselinesVi:`, `experimentalDesignVi:`, `metricsVi:`, ...) thay vì nhãn tiếng Việt thân thiện với sinh viên.
  2. Thiết kế giai thừa $2\times 2$ (`factorial_2x2`) hiện nằm chủ yếu trong docstring của `run_ablation.py` ở Tab 3 (và có một lỗi gõ thừa dấu gạch chéo `\factorial_2x2` ở dòng tóm tắt `TODO(4b)`), chưa được trình bày thành bảng tóm tắt $2\times 2$ trực quan ở Tab 1 hoặc Tab 2 (`Mốc & Rubric`) để người học nắm khung thí nghiệm ngay trước khi mở code.

---

## 3. Đánh giá Trung thực Theo 13 Tiêu chí Giao thức §4.4

| # | Tiêu chí (§4.4) | Điểm (/10) | Nhận xét trung thực từ góc nhìn sinh viên năm 3 CNTT (GPA 3.36, nền C++, 7h/tuần) |
|---|---|---|---|
| 1 | **Learnability (Tính dễ học)** | **9.2** | Cầu nối C++ -> Python xuyên suốt (từ vòng lặp `enumerate` tới `row-major stride`, tới thí nghiệm đối chứng SGD vs AdamW). |
| 2 | **Clarity (Độ rõ ràng)** | **8.9** | Bảng KaTeX ở `p07-08` và `eng-05` đã sạch đẹp; sơ đồ SVG trực quan. Trừ vài nhãn khóa JSON thô ở `proj-research-ext` và dấu `` `...` `` ở tiêu đề bài tập PyTorch. |
| 3 | **Navigation (Điều hướng)** | **9.2** | Nút 1-click `Hiện thêm ... bài bắt buộc đang ẩn` trong Chế độ 2 & 3 giải quyết triệt để điểm tắc khi học viên muốn hoàn thành `PRACTICED` mà không phải rời chế độ. |
| 4 | **Motivation (Động lực học tập)** | **9.0** | Có bài biến thể cộng `+1` minh bạch, thông báo trung thực không thưởng ảo, và liên hệ thẳng phỏng vấn FPT AI / NVIDIA / Qualcomm. |
| 5 | **Cognitive load (Tải nhận thức)** | **8.7** | Chế độ lọc theo mục tiêu giảm nhiễu tốt; riêng các sơ đồ SVG `LR` quá rộng (`1345–1761px`) trên Mobile và Tab 1 của `proj-research-ext` hơi dài chữ khi đọc liên tục. |
| 6 | **Independence (Tính tự lập)** | **9.4** | Lá chắn Chế độ 3 khóa gợi ý trước lần chạy đầu, giữ nguyên khóa qua thao tác ẩn/hiện, và chỉ mở `L1` sau khi tự thử và chạy thất bại lần đầu. |
| 7 | **Feedback usefulness (Phản hồi lỗi)** | **9.2** | Pyodide bắt trúng lỗi off-by-one C++ (`Nhận được 3 != kỳ vọng 4`), bảng test ẩn/hiện rõ ràng, và cảnh báo mất `MASTERED` khi sai MCQ ở bài không có biến thể rất minh bạch. |
| 8 | **Visual readability (Khả năng đọc)** | **8.7** | Hint L5 code block sạch sẽ (`0` lỗi `<p>`/`<em>`), `/career` pill badges có khoảng cách gọn. Còn chút chật ở cột 3 bảng `p07-08` trên Mobile (`62px`) và nhãn mũi tên chạm nhẹ viền hộp trong SVG `p09-01`. |
| 9 | **Accessibility (Tiếp cận & Thiết bị)** | **9.0** | `overflowPx === 0` trên toàn bộ các trang kiểm tra ở cả Desktop `1440x900` và Mobile `390x844`; SVG đều có `aria-label` mô tả đầy đủ các khối và kết nối. |
| 10 | **Error recovery (Phục hồi sau lỗi)** | **9.1** | Lỗi đầu mở khóa dần L1–L5 có trách nhiệm; bài có biến thể cho phép chuộc `MASTERED`; bài không có biến thể nói thẳng để tránh hiểu nhầm. |
| 11 | **Learning continuity (Tính liền mạch)** | **9.1** | Thẻ `Bước tiếp theo trong lộ trình` cuối bài + điều kiện tiên quyết rõ ràng giữ mạch học từ Phase 0 đến Project Research Extension. |
| 12 | **Time feasibility (Khả thi 7h/tuần)** | **8.8** | Thời lượng từng bài (`40–50 phút`) và quỹ `320 phút` cho `proj-research-ext` vừa khớp kế hoạch tuần nếu chia thành nhiều phiên, song phần đọc đề tài nghiên cứu cần tập trung cao. |
| 13 | **Career relevance (Sát thực tế nghề nghiệp)** | **9.3** | Bài học AdamW/Cosine, sanity check 1 batch tránh `NaN`, chỉ số Retrieval (`HitRate@K` vs `Recall@K` vs `mAP`) và thí nghiệm giai thừa $2\times 2$ chống shortcut learning sát với phỏng vấn thực tập sinh AI/CV. |

---

## 4. Danh mục Ảnh chụp Minh chứng (Milestone 6)
- `m6_area1_lesson-p07-08_desktop.png` & `m6_area1_lesson-p07-08_mobile.png` — Bảng Retrieval `lesson-p07-08` đã sửa lỗi pipe LaTeX, KaTeX sắc nét (`0px` tràn trang).
- `m6_area1_lesson-eng-05_desktop.png` — Bảng thuật ngữ Toán AI `lesson-eng-05` hiển thị đúng ký hiệu Toán (ghi nhận chi tiết nhỏ `**...**` trong code pill).
- `m6_area2_mode3_banner_shield.png` — Chế độ 3 trên `lesson-p01-04` hiện banner bài bắt buộc đang ẩn kèm nút `Hiện thêm 1 bài bắt buộc đang ẩn`.
- `m6_area2_cpp_0based_error_verified.png` — Sai lầm chỉ số từ `0` kiểu C++ bị Pyodide bắt lỗi `Nhận được 3 != kỳ vọng 4` và mở khóa `Mở gợi ý cấp L1`.
- `m6_area2_practiced_status.png` — Hoàn thành 3/3 bài bắt buộc + 1 biến thể: `PRACTICED · Bài bắt buộc đạt: 3/3 · Độc lập: 3/3 · Biến thể tự luyện: +1`.
- `m6_area3_lesson-p09-01_desktop.png`, `m6_area3_lesson-p09-01_svg_mobile.png`, `m6_area3_lesson-p09-03_desktop.png`, `m6_area3_lesson-dsa-01_desktop.png`, `m6_area3_resources_vit_svg.png` — Sơ đồ SVG Mermaid trực quan thay thế khối code thô + `<details>` thu gọn.
- `m6_area4_career_desktop.png` & `m6_area4_career_mobile.png` — `/career` đồng bộ `AI Forge V3`, các nhãn `Còn thiếu:` có khoảng cách gọn.
- `m6_area5_p05_05_hint_l5_codeblock.png` & `m6_area5_p05_10_hint_l5_codeblock.png` — Hint L5 hiển thị chuẩn trong `<pre><code>`, không vỡ thẻ.
- `m6_area5_p05_05_honest_taint_caseA.png` — Thông báo trung thực khi chọn sai MCQ trên bài chưa có biến thể khôi phục (`lesson-p05-05`).
- `m6_area5_proj_research_desktop.png`, `m6_area5_proj_research_starter.png`, `m6_area5_proj_research_mobile.png` — `proj-research-ext` trên Desktop & Mobile (`0px` tràn ngang) cùng mã nguồn $2\times 2$ factorial trong `run_ablation.py`.
