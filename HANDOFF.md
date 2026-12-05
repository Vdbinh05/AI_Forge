# MULTI-AI HANDOFF — AI FORGE V3 (`D:\Code Web\StudyAI`)

- **Cập nhật lần cuối**: `2026-12-06T01:54:00+07:00`
- **Mục đích bàn giao**: Dừng phát triển chủ động theo lệnh người dùng để bàn giao sạch cho **Codex** hoàn tất nốt phần cuối Giai đoạn 5–6 (tránh rủi ro hết quota giữa chừng).
- **Nhánh Git & Remote**:
  - Branch: `codex/ai-forge-workspace-ux`
  - Checkpoint commit: `chore(ai-forge-v3): checkpoint for Codex handoff` (tạo ngay sau khi lưu tài liệu này)
  - Remote: kiểm tra trong báo cáo kết thúc; **không merge `main`, không force push, không deploy**.

---

## 1. Tiến độ Thực tế Mới nhất theo Vai trò

### A. Đã Hoàn thành & Xác minh (`VERIFIED`)
1. **Giai đoạn 1–4 (`VERIFIED`)**:
   - Kiểm toán từng dòng & nâng cấp toàn bộ **`125/125` bài học Core** (`286–640` từ/bài, trung vị `406` từ, `125/125` sơ đồ trực quan), `0` bài `MAJOR_REVISION_REQUIRED`/`REJECTED`/`UNREVIEWED`.
   - Mở rộng kho bài tập lên **`315` bài** (`217` bài code, `320/320` `negativeMutants` kiểm tra AST chống `NameError` giả); đóng **`27/27` vấn đề học thuật hệ thống (`0 OPEN`)** tại [ACADEMIC_ISSUES.json](docs/v3/ACADEMIC_ISSUES.json).
   - `professor` đã tái kiểm định toàn bộ `125/125` bài tại [WAVE_3BC_PROFESSOR_REVIEW.md](docs/v3/reviews/WAVE_3BC_PROFESSOR_REVIEW.md) & [LESSON_AUDIT_MATRIX.json](docs/v3/LESSON_AUDIT_MATRIX.json): **`54 APPROVED`**, **`71 APPROVED_WITH_MINOR_FIXES`** (`LOW`), điểm Rubric AI trung bình **`96.26/100`** (thấp nhất `94.0/100`).
   - Hoàn thiện **6 chế độ học**, mở khóa tìm kiếm đủ **542 bài tham khảo** trên `/resources`, thêm công tắc $\sqrt{d_k}$ ở `lab-13-attention`, khóa biên lai giả ở Project Studio (`--target reference` `exit 3`, starter chưa sửa `exit 4`), nâng cấp `projects/research-extension/` (Shortcut-Learning RGB + `INT8` `4.0x` đa seed + Bootstrap 95% CI), cân đối lịch 22 tuần giữ mọi tuần kể cả `readings.json` **`<= 420` phút/tuần** (12 tuần đầu `4.600p + 189p = 4.789p <= 5.040p`).
   - Bảo toàn 100% cải tiến Workspace UX của Codex và tương thích ngược IndexedDB Dexie `v1 → v2 → v3`.
2. **Giai đoạn 5 — `TESTER` (`VERIFIED`)**:
   - `npm.cmd run verify:all` (`CI=1`, `workers=1`, `retries=0`) trả **`exit 0`** (`227.2s`): `typecheck` PASS, `lint` PASS, `validate:content` PASS, `verify:examples` PASS (`122` bài học + `217` bài code + `320` mutants + `15/15` `CODE_DEBUG`), `verify:projects` PASS (`57/57`, `0` skip), `test:unit` **`60/60` Vitest PASS**, `build` PASS (`422.1 KB < 500 KB`), `test:e2e` **`19/19` Chromium E2E PASS** (gồm **`177/177` bài Pyodide** + `56/56` wheel NumPy/SQLite, `0` request ngoài), lặp ổn định **`5/5` PASS**, `verify:sources` **`45/45` HTTP 200**.
   - Đã bắt và sửa lỗi tràn ngăn xếp Pyodide WASM trên cây/danh sách $15.000$ nút (`P5-QA-01`).
   - Bằng chứng: [TECHNICAL_TEST_REPORT.md](docs/v3/TECHNICAL_TEST_REPORT.md), [09-phase5-final-verify-all.log](docs/v3/evidence/logs/09-phase5-final-verify-all.log).
3. **Giai đoạn 5 — `USER-LEARNER` Scenarios A–F (`COMPLETE`, phát hiện 4 lỗi mới cho vòng sửa cuối)**:
   - **Đã hoàn thành 100% học thử trình duyệt thật cho cả 6 Scenarios A–F** (Desktop `1440x900` & Mobile `390x844` với `overflowPx = 0` trên 5 route di động; mô phỏng AI, `0 HUMAN_REVIEWED`).
   - Hồ sơ bằng chứng: [USER_LEARNING_REPORT.md](docs/v3/USER_LEARNING_REPORT.md), [USER_SCENARIOS_B_TO_F.md](docs/v3/reviews/USER_SCENARIOS_B_TO_F.md), [P1_USER_BASELINE_SESSION.md](docs/v3/reviews/P1_USER_BASELINE_SESSION.md), [USER_BATCH_WAVE_3A.md](docs/v3/reviews/USER_BATCH_WAVE_3A.md).
   - **4 lỗi / ma sát mới do `user-learner` phát hiện ở Scenarios B–F** (đã lập sổ tại [BUG_REGISTER.md](docs/v3/BUG_REGISTER.md)):
     1. **`USR-P5-01` (Medium)**: Tại `content/lessons/phase-07/lesson-p07-08.json` Mục 1, dấu `|` chưa escape trong công thức LaTeX (`|\text{TopK} \cap G_q|`, `|G_q|`) bên trong bảng Markdown làm vỡ cột và rụng 2 cột giải thích tiếng Việt.
     2. **`USR-P5-02` (Medium)**: Chế độ `3. Tự luyện độc lập` ẩn bài `FILL_BLANK` (và Chế độ 2 ẩn `COLD_START`), khiến học viên làm hết 100% bài đang hiển thị ở `lesson-p01-04` vẫn thấy `LEARNING · Bài bắt buộc đạt: 2/3` cho tới khi chuyển lại `Đầy đủ` (và giải biến thể hiện `Độc lập: 4/3`).
     3. **`USR-P5-03` (Low-Med)**: Khối `Sơ đồ luồng kiến trúc (Mermaid Flow Specification)` ở Phases 9–11 (`p09-01`, `p09-03`, `p10-03`, `p11-02`) và `/resources` đang hiển thị văn bản DSL thô `flowchart LR ... --> ...` thay vì sơ đồ trực quan dễ đọc.
     4. **`USR-P5-04` (Low)**: Trang `/career` hiển thị các badge `Còn thiếu:` dính sát nhau thiếu khoảng tách (`assess-diag-00assess-p01-mastery...`) và tiêu đề phụ/`<title>` còn chuỗi `AI Forge V2`.

### B. Đang Làm Dở / Chưa Hoàn Thành (`BLOCKED -> HANDED OFF TO CODEX`)
1. **Vòng sửa 4 lỗi `USR-P5-01..04`** từ báo cáo Scenarios B–F của `user-learner`: **CHƯA SỬA**.
2. **Giai đoạn 6 — `PROFESSOR-FINAL` (Instance Độc lập Mới)**:
   - Worker `professor-final` mới được khởi tạo nhưng chạm lỗi `429 RESOURCE_EXHAUSTED` lúc `01:12:08+07:00` **trước khi ghi** `docs/v3/reviews/PROFESSOR_FINAL_EXAM.md` hay cập nhật `docs/v3/FINAL_ACADEMIC_VERDICT.md`.
   - **Chưa thực hiện**: Rà soát độc lập **71 bài `APPROVED_WITH_MINOR_FIXES`** để xử lý các điểm ảnh hưởng chất lượng học tập (nổi bật đã ghi chú sẵn: `lesson-p05-05` & `lesson-p05-10` thiếu `L5 COLD_START`, và `projects/research-extension/reference/run_ablation.py` nên tách thêm nhánh trung gian `spatial_focus_l2norm_fp32` thành thiết kế giai thừa $2\times 2$ sạch), chấm điểm Rubric Toàn Chương trình 100 điểm (Mục 6.2), và trả lời đầy đủ **30 câu hỏi phản biện Mục 6.3**.

---

## 2. Đường dẫn Tệp Chính, Bằng chứng & Kiểm thử

- **Quản trị & Trạng thái**: [AGENTS.md](AGENTS.md), [START_HERE.md](START_HERE.md), [docs/v3/MASTER_GOAL.md](docs/v3/MASTER_GOAL.md), [docs/v3/STATUS.md](docs/v3/STATUS.md), [docs/v3/TASKS.json](docs/v3/TASKS.json), [docs/v3/NEXT_TASKS.md](docs/v3/NEXT_TASKS.md), [docs/v3/BUG_REGISTER.md](docs/v3/BUG_REGISTER.md), [docs/v3/COMPLETION_MATRIX.json](docs/v3/COMPLETION_MATRIX.json), [docs/v3/KNOWN_LIMITATIONS.md](docs/v3/KNOWN_LIMITATIONS.md).
- **Học thuật & Giáo trình**: [docs/v3/ACADEMIC_AUDIT.md](docs/v3/ACADEMIC_AUDIT.md), [docs/v3/LESSON_AUDIT_MATRIX.json](docs/v3/LESSON_AUDIT_MATRIX.json), [docs/v3/ACADEMIC_ISSUES.json](docs/v3/ACADEMIC_ISSUES.json), [docs/v3/CURRICULUM_CHANGES.md](docs/v3/CURRICULUM_CHANGES.md), [docs/v3/reviews/WAVE_3A_PROFESSOR_REVIEW.md](docs/v3/reviews/WAVE_3A_PROFESSOR_REVIEW.md), [docs/v3/reviews/WAVE_3BC_PROFESSOR_REVIEW.md](docs/v3/reviews/WAVE_3BC_PROFESSOR_REVIEW.md), [docs/v3/FINAL_ACADEMIC_VERDICT.md](docs/v3/FINAL_ACADEMIC_VERDICT.md).
- **Kiểm thử & Học thử**: [docs/v3/TECHNICAL_TEST_REPORT.md](docs/v3/TECHNICAL_TEST_REPORT.md), [docs/v3/evidence/logs/09-phase5-final-verify-all.log](docs/v3/evidence/logs/09-phase5-final-verify-all.log), [docs/v3/USER_LEARNING_REPORT.md](docs/v3/USER_LEARNING_REPORT.md), [docs/v3/reviews/USER_SCENARIOS_B_TO_F.md](docs/v3/reviews/USER_SCENARIOS_B_TO_F.md), [docs/v3/FINAL_REPORT.md](docs/v3/FINAL_REPORT.md).

---

## 3. Nhiệm vụ Chính xác Tiếp theo để Codex Tiếp tục (Không Làm Lại GĐ 1–5)

1. **Sửa 4 lỗi thực tế từ Scenarios B–F (`USR-P5-01..04`)**:
   - Escape pipe trong bảng Markdown của `content/lessons/phase-07/lesson-p07-08.json` (`\lvert...\rvert` hoặc `\|`) và quét toàn bộ `content/lessons/**/*.json` xem còn bảng nào có dấu `|` chưa escape trong `$...$`.
   - Làm rõ thông báo bài bắt buộc đang ẩn trong Chế độ 2/3 của `LessonDetailClient.tsx` và kẹp hiển thị `Độc lập: min(indep, req)/req` (hoặc tách số biến thể).
   - Cải thiện hiển thị khối sơ đồ `diagramMermaidOrSvgNote` / Mermaid để không in cú pháp DSL thô gây rối mắt người mới.
   - Sửa khoảng tách badge `Còn thiếu:` và nhãn `AI Forge V3` trên `/career` & `<title>`.
2. **Rà soát 71 bài `APPROVED_WITH_MINOR_FIXES` & xử lý điểm ảnh hưởng chất lượng học tập**:
   - Đọc trực tiếp từ `docs/v3/LESSON_AUDIT_MATRIX.json` + tệp gốc: bổ sung bài `L5 COLD_START` cho `lesson-p05-05` và `lesson-p05-10`, tách nhánh trung gian `spatial_focus_l2norm_fp32` ($2\times 2$ factorial) trong `projects/research-extension/reference/run_ablation.py` (và `starter`/`tests`), và xử lý mọi lỗi thực chất khác phát hiện khi rà soát.
3. **Thực hiện Giai đoạn 6 — `PROFESSOR-FINAL` độc lập**:
   - Trả lời đầy đủ, nghiêm khắc, có dẫn chứng tệp/dòng cho toàn bộ **30 câu hỏi phản biện (Mục 6.3)** và chấm điểm **Rubric Toàn Chương trình 100 điểm (Mục 6.2)** vào `docs/v3/reviews/PROFESSOR_FINAL_EXAM.md` và `docs/v3/FINAL_ACADEMIC_VERDICT.md`.
4. **Chạy lại kiểm thử cuối & cập nhật bàn giao**:
   - Chạy `npm.cmd run verify:all` (`exit 0`) và xác minh lại `USR-P5-01..04` trên trình duyệt.
   - Cập nhật đồng bộ `COMPLETION_MATRIX.json`, `FINAL_REPORT.md`, `START_HERE.md`, `STATUS.md`, `TASKS.json`, `NEXT_TASKS.md`, `HANDOFF.md` rồi báo cáo đề xuất release cho người dùng (không merge/push/deploy khi chưa có lệnh).
