# AI FORGE V3 — NHIỆM VỤ TIẾP THEO CHO CODEX (NEXT TASKS)

1. **Sửa 4 lỗi mới từ Scenarios B–F (`USR-P5-01..04`)**:
   - `USR-P5-01`: Escape dấu `|` trong công thức LaTeX trong bảng Markdown của `content/lessons/phase-07/lesson-p07-08.json` (và kiểm tra toàn bộ bảng trong `content/lessons/**/*.json`).
   - `USR-P5-02`: Sửa UX lọc bài tập Chế độ 2/3 trong `src/components/LessonDetailClient.tsx` (hiển thị rõ bài bắt buộc đang ẩn & kẹp `Độc lập: min/req`).
   - `USR-P5-03`: Cải thiện hiển thị sơ đồ Mermaid/kiến trúc (`diagramMermaidOrSvgNote`) ở Phases 9–11 và `/resources`.
   - `USR-P5-04`: Thêm khoảng tách badge `Còn thiếu:` trên `/career` và đồng bộ chuỗi `AI Forge V3`.
2. **Rà soát 71 bài `APPROVED_WITH_MINOR_FIXES` & xử lý điểm ảnh hưởng chất lượng học tập**:
   - Bổ sung `L5 COLD_START` cho `lesson-p05-05` & `lesson-p05-10`, tách nhánh trung gian `spatial_focus_l2norm_fp32` ($2\times 2$ factorial) trong `projects/research-extension/reference/run_ablation.py`, và xử lý mọi phát hiện học thuật thực chất khác.
3. **Hoàn thành Giai đoạn 6 — `PROFESSOR-FINAL` Độc lập**:
   - Chấm điểm Rubric Toàn Chương trình 100 điểm (Mục 6.2) và trả lời đầy đủ **30 câu hỏi phản biện Mục 6.3** có dẫn chứng tệp/dòng vào `docs/v3/reviews/PROFESSOR_FINAL_EXAM.md` & `docs/v3/FINAL_ACADEMIC_VERDICT.md`.
4. **Chạy `npm.cmd run verify:all` & Chốt Bàn giao**:
   - Xác minh `verify:all` `exit 0` + kiểm tra lại `USR-P5-01..04` trên trình duyệt, đồng bộ `COMPLETION_MATRIX.json`, `FINAL_REPORT.md`, `START_HERE.md`, `HANDOFF.md`, `STATUS.md`, `TASKS.json`.
