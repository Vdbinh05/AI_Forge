# Bắt đầu với AI Forge V3 (Cập nhật sau Đợt Nâng cấp Carbon BE)

AI Forge V3 là môi trường học AI/ML & Data Analytics cá nhân hóa chạy cục bộ bằng tiếng Việt (**Local-First Learning IDE**), thiết kế cho sinh viên CNTT năm 3 tại Việt Nam (nền tảng C++, đã học một phần toán đại học, đang chuyển sang Python) hướng tới **AI Engineer Intern** hoặc **Data Analyst Intern** trong quỹ thời gian linh hoạt **`60..420` phút/tuần** trên máy Windows 11 (`RTX 4060 8GB VRAM / 16GB RAM`).

---

## Tóm tắt Trạng thái Sau Đợt Nâng cấp Carbon BE (Base SHA `11f5f53b99b41765487be4698dbc76074c564bd4`)

1. **Số liệu Học liệu & Bộ chấm Thực tế (`npm.cmd run audit:inventory`)**:
   - **Bài học Active:** `125 → 135` bài trên `15` phase/track (`67` bài Core 12 tuần, `38` bài mở rộng sau tuần 12 gồm `p08-09` & `p08-10`, `30` bài song song gồm `10` DSA + `12` Tiếng Anh kỹ thuật + `8` Data Analyst `lesson-da-01..08`; `542` bài lưu trữ tại `content/imported/` được tách riêng 100%).
   - **Độ phủ Biến thể Khôi phục `MASTERED`:** `12/125 (9,6%) → 135/135 (100,0%)` — không còn bất kỳ bài học nào bị khóa vĩnh viễn ở `ASSESSMENT_PASSED` sau khi xem gợi ý `L6`.
   - **Bài tập Thực hành:** `317 → 460` bài (`352` bài code + `108` bài trắc nghiệm/dự đoán; `289` bài code chạy trực tiếp qua `PYODIDE_BROWSER`).
   - **Chất lượng Kiểm thử Bài Code:** Bài code dưới 3 test cases giảm từ `59/219` xuống **`0/352 (0,0%)`**; tổng `negativeMutants` tăng từ `348` lên **`660/660` (`100%` bị bắt)**.
   - **Đề Đánh giá, Dự án, Nguồn & Nghề nghiệp:** `14 → 15` bài đánh giá (`16` câu `CODE_DEBUG`, `14` câu `RUBRIC_SELF_REVIEW`), `9 → 10` dự án Python (`63` `unittest`, thêm `proj-4-da-ecommerce`), `153 → 165` thuật ngữ, `45 → 50` nguồn chính thức HTTP `200`, `3 → 4` mục tiêu thực tập (`career-da-intern`).
2. **Các Nâng cấp Lõi Ứng dụng (`src/lib/**`, giữ nguyên `100%` `src/app/**` & `src/components/**`)**:
   - Đồng bộ parity client/server cho đủ `15` cổng đánh giá, `10` dự án, `165` thuật ngữ khử trùng lặp và tra cứu bài tập/biến thể qua `EVIDENCE_INDEX.json` mà không làm phình JS bundle (`max chunk < 500 KB`).
   - Bổ sung kiểm tra vi mô Toán 3 chặng (`src/lib/diagnostic/mathReadiness.ts`), chuyển trạng thái `MASTERED -> REVIEW_NEEDED` trực tiếp khi SM-2 quá hạn, cố định mốc nửa đêm `UTC+07:00` (giờ Việt Nam) & chống cộng điểm kép khi bấm ôn trùng ngày, trần `180` ngày và phân lô tồn đọng `prioritizeSm2Backlog`.
   - Vá bảo toàn `notesVi` của `completedProjects`, rollback nguyên tử khi lỗi nhập backup, cờ `protectNewerLocalProgress` trên cả 4 bảng tiến độ, chuẩn hóa `CRLF/LF` cho biên lai `AIFORGE-RECEIPT-V1`, và chặn kết quả trễ từ Pyodide Worker đã hủy.
   - Nâng cấp `buildAdaptiveSchedule()` hỗ trợ cả `AI_ENGINEER` (`22` tuần) và `DATA_ANALYST` (`6` tuần chuyên sâu sau Phase 0–2), kiểm chứng tự động trên toàn bộ `361` mức ngân sách nguyên `60..420 phút/tuần` với đánh số `__part1..__partK` đơn điệu xuyên tuần.
3. **Trạng thái Kiểm định & Nghiệm thu**:
   - **Code & Unit/Contract/Project Tests:** `VERIFIED` (`typecheck`, `lint`, `validate:content`, `verify:examples` `352/352` code + `660/660` mutants, `verify:projects` `10/10` dự án `63/63` tests, `test:unit` `92/92` Vitest trên `15` tệp, `build` chunk `< 500 KB`).
   - **GPU RTX 4060 / WSL2 Docker:** `CPU_ONLY` / `AST_ONLY` trong môi trường kiểm thử không GPU; đã kèm sẵn `npm.cmd run verify:cuda`, `verify_windows_host.ps1` và `verify_wsl2_docker.sh` để chạy xác minh 1 lượt trên máy Windows 11 đích.
   - **Tương thích Frontend:** `git diff src/app src/components` = `0` dòng (tương thích 100% với SHA nền `11f5f53`).
   - **Nghiệm thu Con người:** `0 HUMAN_REVIEWED`, `Gate F = PENDING_HUMAN_ACCEPTANCE`.

---

## Cách Khởi động Nhanh trên Windows 11

```powershell
npm.cmd ci
npm.cmd run sync:assets
npm.cmd run audit:inventory
npm.cmd run build
npm.cmd run start
```

Mở **[http://127.0.0.1:3000/dashboard](http://127.0.0.1:3000/dashboard)** → đọc `lesson-p00-01` → làm bài chẩn đoán tại `/onboarding` → bắt đầu Tuần 1 từ `lesson-p01-01` (hoặc `lesson-p01-09` nếu đạt `QUICK_REVIEW`).
