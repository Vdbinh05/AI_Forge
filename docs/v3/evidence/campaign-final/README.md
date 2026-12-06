# Hồ Sơ Bằng Chứng Chiến Dịch Hoàn Thiện AI Forge V3 (`campaign-final`)

Thư mục này lưu trữ trực tiếp trong repository các nhật ký kiểm thử, hồ sơ quản trị Teamwork, kết quả checkpoint của Dynamic Workflow và ảnh chụp trình duyệt đối chứng đã được trích xuất từ vùng `scratch` của Antigravity sau khi hoàn tất chuỗi **`TEAMWORK → SWARM → BOOST → RUN-WORKFLOW → FINAL AUDIT`** (Gate F giữ nguyên trạng thái `PENDING_HUMAN_ACCEPTANCE`).

## Cấu trúc thư mục

1. **`logs/` — Nhật ký Kiểm thử Kỹ thuật Nguyên văn**
   - [final_audit_verify_all.log](logs/final_audit_verify_all.log): Nhật ký chạy trọn bộ Gate 1 trên cây mã nguồn đóng băng cuối (`sync:assets:check` + `CI=1 npm.cmd run verify:all` `292.6s` + `verify:sources` `45/45` HTTP `200`, `85/85` Vitest, `38/38` Chromium E2E, `219/219` bài code, `348/348` negative mutants, `57/57` project tests, `EXIT_CODE=0`).
   - [gate1_final_verify_all.log](logs/gate1_final_verify_all.log): Nhật ký Gate 1 kết thúc pha `/teamwork` (trước vòng tăng cường `/swarm` và `/boost`).
   - [m2_m3_verify.log](logs/m2_m3_verify.log): Nhật ký xác minh khép kín sau khi sửa Milestone 2 & Milestone 3.

2. **`teamwork/` — Hồ sơ Quản trị, Đặc tả & Phản biện Độc lập (`/teamwork`)**
   - [RECOVERY_MANIFEST.md](teamwork/RECOVERY_MANIFEST.md): Kiểm kê phục hồi checkpoint Milestone 1, ma trận phân quyền file và đồ thị phụ thuộc.
   - [SPEC.md](teamwork/SPEC.md): Đặc tả kỹ thuật đã qua kiểm định cho Milestone 2 & Milestone 3.
   - [M2_REPRODUCTION_REPORT.md](teamwork/M2_REPRODUCTION_REPORT.md): Biên bản tái hiện đối kháng `USR-P5-01..04` và phát hiện 4 nguyên nhân hệ thống `M2-SYS-01..04`.
   - [PROFESSOR_M4_M5_M7_REVIEW.md](teamwork/PROFESSOR_M4_M5_M7_REVIEW.md): Phản biện chuyên sâu của Professor cho các miền học thuật, khoa học học tập và tính khả thi nghề nghiệp/154 giờ/RTX 4060.
   - [BOOST_INVESTIGATION.md](teamwork/BOOST_INVESTIGATION.md): Hồ sơ thăm dò đối kháng vòng đầu của `Boost Challenger` trong pha Teamwork.
   - [GATE_RESULT.md](teamwork/GATE_RESULT.md) & [GATE2_CHALLENGER.md](teamwork/GATE2_CHALLENGER.md): Biên bản cổng kỹ thuật và phản biện độc lập Gate 2.

3. **`workflow/` — Đầu ra & Checkpoint của Pipeline Kiểm định (`/run-workflow`)**
   - [audit_71_final_output.json](workflow/audit_71_final_output.json): Kết quả quét thực tế `audit-71-minor-fixes.mjs` trên đĩa sau đồng bộ (`auditedCount=61`, `discrepancyCount=0`, `allWithin420=true`).
   - [run_workflow_pipeline_checkpoint.json](workflow/run_workflow_pipeline_checkpoint.json): Trạng thái checkpoint các stage và phân mảnh của `scripts/workflows/v3_quality_pipeline.py`.

4. **`screenshots/` — Ảnh chụp Toàn cửa sổ Đối chứng Trình duyệt Thật (`1440×900` & `390×844`)**
   - `swarm_*.png` (`12` tệp): Bộ ảnh đối chứng từ phiên học thử mô phỏng AI vòng `/swarm` (được tham chiếu trực tiếp trong [SWARM_LEARNER_VERIFICATION.md](../../reviews/SWARM_LEARNER_VERIFICATION.md)).
   - `m6_*.png` (`8` tệp): Bộ ảnh đại diện từ phiên kiểm chứng trình duyệt Milestone 6 ([USER_V3_RETEST_REPORT.md](../../reviews/USER_V3_RETEST_REPORT.md)).
