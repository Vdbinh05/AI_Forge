# Bắt đầu với AI Forge V3

AI Forge V3 là môi trường học AI/ML cá nhân hóa chạy cục bộ bằng tiếng Việt (**Local-First Learning IDE**), thiết kế riêng cho sinh viên CNTT năm 3 tại Việt Nam có nền tảng C++ đang phục hồi Python và hướng tới vị trí AI Engineer / AI Research Intern trong quỹ thời gian **420 phút/tuần (7 giờ/tuần)** trên máy Windows 11 (`RTX 4060 8GB VRAM / 16GB RAM`).

---

## Tóm tắt Trạng thái AI Forge V3 (15 Câu hỏi Bàn giao — Cập nhật sau Chiến dịch Đa Cơ Chế Teamwork · Swarm · Boost · Run-Workflow · Final Audit)

1. **V3 đã nâng cấp những gì?**
   Đại tu toàn bộ **125/125 bài học Core**, mở rộng kho bài tập lên **`317` bài** (`219` bài code = **`160` bài `3+` test cases + `59` bài `2` test cases trên `40` bài học**, cùng **`348` `negativeMutants`** kiểm tra AST), khóa các lỗ hổng gian lận Mastery/DAG/SQLi/biên lai/`unittest.mock.ANY`/`_SmartChameleon`/chép nguyên văn `rubricChecklistVi`, bổ sung **6 chế độ học tập** (kèm banner báo bài bắt buộc đang ẩn & bộ đếm biến thể tách biệt), dựng **sơ đồ SVG ngoại tuyến có dấu tiếng Việt đầy đủ** cho `42` bài Core & `368` sơ đồ tham khảo, sửa lỗi bảng Markdown + LaTeX/inline-code pipe & độ rộng cột Mobile, Việt hóa 13 nhãn đề cương & bảng $2\times 2$ trên `/projects/proj-research-ext`, mở khóa tìm kiếm đủ **542 bài tham khảo** trên `/resources`, thêm công tắc $\sqrt{d_k}$ ở `lab-13`, nâng cấp `projects/research-extension/` thành **thiết kế giai thừa $2\times 2$** (kèm chế độ chịu tải nhiễu biên `boundary_noise_stress_2x2` theo Nagel et al., ICCV 2019), và cân đối lịch 22 tuần `<= 420` phút/tuần danh nghĩa.
2. **So với V2 / V2.1 có cải thiện gì?**
   Khắc phục **27/27 vấn đề học thuật hệ thống**, đóng toàn bộ **`USR-P5-01..04`**, **`M2-SYS-01..04`**, **6 điểm ma sát UX vòng Swarm** và **6 cụm lỗi sâu vòng Boost** (trong đó có lỗi chặn `sqlite3` tại `assess-p02-mastery#p02-q6` & `numpy` trên `/playground`, lỗ hổng `ANY`/`_SmartChameleon`, chép nguyên văn `rubricChecklistVi`, skip ngầm PyTorch), bổ sung `L5 COLD_START` cho `p05-05` & `p05-10`, sửa mâu thuẫn giải thích `SGD` vs `AdamW` ở `p05-05`, và nâng cấp tổng cộng **`29` bài tập lập trình** lên `3+` test cases.
3. **Những phần nào đã được kiểm định kỹ thuật hoàn chỉnh (`VERIFIED`)?**
   - **Gate B — Toàn bộ Hệ thống Kỹ thuật & Runtime trên Cây Đóng Băng**: `CI=1 npm.cmd run verify:all` trả **`exit 0`** (`292.6s`: **`85/85` Vitest trên `14` tệp**, **`38/38` Chromium E2E trên `13` tệp `.spec.ts`**, `177/177` bài Pyodide trình duyệt, `219/219` bài code + `348/348` mutants, `57/57` test dự án `0` skip, `45/45` nguồn HTTP `200`, chunk JS tĩnh tối đa `454.8 KB < 500 KB`).
   - **Thực thi đủ 4 cơ chế Antigravity (`EXECUTED`)**: Đã chạy tuần tự `/teamwork` → `/swarm` → `/boost` → `/run-workflow` → `Final Audit` không tranh chấp working tree.
4. **Những phần nào còn giới hạn hoặc chờ Nghiệm thu Con người (`PARTIAL` / `PENDING_HUMAN_ACCEPTANCE`)?**
   - **`0 HUMAN_REVIEWED`** trên toàn bộ học liệu (`Gate F = PENDING_HUMAN_ACCEPTANCE`).
   - **Thiếu nguyên văn đặc tả V3 Mục 6.2 / 6.3 / 6.5 trong repository** (`BLOCKED` — làm Gate A giữ trạng thái `PARTIAL`; đã công bố trung thực tại `PROFESSOR_FINAL_EXAM.md` & `KNOWN_LIMITATIONS.md`).
   - Môi trường `.venv` hiện cài **`torch 2.15.0+cpu`** (`CUDA=False`), chưa benchmark trực tiếp trên GPU RTX 4060 thật.
   - Các giới hạn thiết kế khác (`113/125` bài chưa có biến thể khôi phục `MASTERED`, `59` bài tập code 2-TC trên `40` bài học, giới hạn chấm ngoại tuyến không có máy chủ từ xa, các tuần cao điểm vượt nhẹ `420p` khi cộng `realisticMinutesEstimate` + `readings`) được công bố minh bạch tại [docs/v3/KNOWN_LIMITATIONS.md](docs/v3/KNOWN_LIMITATIONS.md).
5. **Bao nhiêu bài học đã được Professor kiểm tra?**
   **`125 / 125` bài học Core (`100%`, `0 UNREVIEWED`)** — kèm sổ theo dõi riêng 9 trường cho toàn bộ `71` bài từng mang nhãn `APPROVED_WITH_MINOR_FIXES` tại [MINOR_FIXES_71_TRACKING.md](docs/v3/reviews/MINOR_FIXES_71_TRACKING.md).
6. **Bao nhiêu bài bị yêu cầu sửa ở Giai đoạn 2?**
   **`125 / 125` bài** ở đầu kỳ V3 (`2 REJECTED`, `102 MAJOR_REVISION_REQUIRED`, `21 APPROVED_WITH_MINOR_FIXES`).
7. **Bao nhiêu bài đã được kiểm tra lại sau khi Builder nâng cấp?**
   **`125 / 125` bài học Core** qua Wave 3A/3B/3C, tái kiểm toán M3 (`audit-71-minor-fixes.mjs`), kỳ sát hạch độc lập `Professor Final`, và vòng hậu kiểm `Swarm` / `Boost` / `Run-Workflow`.
8. **Có bao nhiêu bài được Professor nghiệm thu ở trạng thái cuối?**
   - Theo Rubric từng bài (Mục 6.1): **`64 APPROVED` (`51.2%`)**, **`61 APPROVED_WITH_MINOR_FIXES` (`48.8%`, mức `LOW`)**, `0 MAJOR_REVISION_REQUIRED`, `0 REJECTED` (điểm TB **`96.36 / 100`**, min **`94.0`**, max **`99.0`**).
   - Theo Rubric tổng thể V2 (Mục 6.2 — chấm lại độc lập bởi `Professor Final`): **`87.5 / 100`** (`8/8` nhóm `>= 80%`).
9. **USER gặp những vấn đề gì khi học thử?**
   Sau 8 nhóm ma sát đầu kỳ (`USR-B-01..08`), Scenarios B–F phát hiện 4 lỗi mới (`USR-P5-01..04`: vỡ bảng LaTeX `p07-08`, ẩn bài ở Chế độ 2/3 & đếm `4/3`, Mermaid DSL thô, badge `/career` dính nhau & chữ `V2`), cùng 4 lỗi hệ thống tương tự (`M2-SYS-01..04`) và 6 điểm ma sát trình bày phụ (cột 3 bảng `p07-08` `62px` trên Mobile, `**given**` trong `<code>` ở `eng-05`, nhãn SVG không dấu/chạm viền, backtick thô ở tiêu đề L4/L5, khóa JSON thô ở `proj-research-ext`, thông báo mở giải thích trên bài chưa có biến thể).
10. **Các vấn đề đó đã được xử lý chưa?**
    **Đã đóng `100%` (`USR-B-01..08`, `USR-P5-01..04`, `M2-SYS-01..04` và cả `6/6` điểm ma sát trình bày vòng Swarm)**, được kiểm chứng lại trên trình duyệt thật ở cả Desktop (`1440x900`) & Mobile (`390x844`) ([USER_V3_RETEST_REPORT.md](docs/v3/reviews/USER_V3_RETEST_REPORT.md) & [SWARM_LEARNER_VERIFICATION.md](docs/v3/reviews/SWARM_LEARNER_VERIFICATION.md)).
11. **Những bộ kiểm thử nào đã chạy ở cổng cuối (Final Gate 1)?**
    `sync:assets:check`, `CI=1 npm.cmd run verify:all` (`typecheck`, `lint`, `validate:content`, `verify:examples`, `verify:projects`, `test:unit`, `build`, `test:e2e`), `verify:sources`, và `audit-71-minor-fixes.mjs`.
12. **Còn test nào đang fail không?**
    **`0` test fail, `0` test skip** trên toàn bộ bộ kiểm thử tự động (**`85/85` Vitest trong `14` tệp**, **`38/38` Chromium E2E trong `13` tệp `.spec.ts`**, **`219/219` bài code + `348/348` mutants**, **`57/57` projects**, **`45/45` HTTP `200`**).
13. **Có giới hạn GPU nào chưa kiểm chứng?**
    Máy có `NVIDIA RTX 4060 8GB`, nhưng `.venv\Scripts\python.exe` hiện cài `torch 2.15.0+cpu` (`CUDA=False`). Nhánh CPU đã xác minh 100% (`0` skip), nhưng cần cài wheel CUDA `cu124` theo [WINDOWS_SETUP.md](WINDOWS_SETUP.md) nếu muốn đo VRAM/AMP `fp16` thật trên GPU.
14. **Cách khởi động ứng dụng trên Windows?**
    Mở PowerShell tại `e:\AI_Forge` (đã có sẵn bản build & `.venv` thì chỉ cần chạy `npm.cmd run start`, hoặc xem [README.md](README.md) nếu cài mới):
    ```powershell
    npm.cmd ci
    npm.cmd run build
    npm.cmd run start
    ```
    Sau đó mở **[http://127.0.0.1:3000](http://127.0.0.1:3000)** trên cùng hồ sơ trình duyệt để giữ tiến độ IndexedDB.
15. **Người học nên bắt đầu ở đâu?**
    Mở **[http://127.0.0.1:3000/dashboard](http://127.0.0.1:3000/dashboard)** (**Bàn học**) → bấm **Học tiếp** đọc `lesson-p00-01` → làm **Bài chẩn đoán đầu vào** tại `/onboarding` → học tuần tự từ **Phase 1: Python Recovery** và xuất JSON sao lưu định kỳ tại `/settings`.

---

## Hồ sơ Tài liệu V3 Chi tiết
- [Báo cáo Tổng kết Bàn giao V3](docs/v3/FINAL_REPORT.md), [Bàn giao Đa AI](HANDOFF.md) & [Ma trận Hoàn thành](docs/v3/COMPLETION_MATRIX.json)
- [Phán quyết Học thuật Cuối](docs/v3/FINAL_ACADEMIC_VERDICT.md), [Kỳ Sát hạch Professor Final](docs/v3/reviews/PROFESSOR_FINAL_EXAM.md), [Phản biện Chéo Swarm](docs/v3/reviews/SWARM_CROSS_REVIEW.md), [Điều tra Sâu Boost](docs/v3/reviews/BOOST_DEEP_INVESTIGATION.md) & [Báo cáo Pipeline Run-Workflow](docs/v3/reviews/WORKFLOW_EXECUTION_REPORT.json)
- [Sổ Theo dõi 71 Bài Minor Fixes](docs/v3/reviews/MINOR_FIXES_71_TRACKING.md) & [Nhật ký Nâng cấp](docs/v3/CURRICULUM_CHANGES.md)
- [Báo cáo Kiểm thử Kỹ thuật](docs/v3/TECHNICAL_TEST_REPORT.md), [Báo cáo Học thử USER](docs/v3/USER_LEARNING_REPORT.md), [Tái kiểm chứng Swarm Learner](docs/v3/reviews/SWARM_LEARNER_VERIFICATION.md) & [Giới hạn Đã biết](docs/v3/KNOWN_LIMITATIONS.md)
