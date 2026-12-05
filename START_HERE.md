# Bắt đầu với AI Forge V3

AI Forge V3 là môi trường học AI/ML cá nhân hóa bằng tiếng Việt (Local-First Learning IDE) thiết kế riêng cho sinh viên CNTT năm 3 có nền tảng C++ đang phục hồi Python và hướng tới vị trí AI Engineer / AI Research Intern trong quỹ thời gian cứng **420 phút/tuần (7 giờ/tuần)**.

---

## Tóm tắt Trạng thái AI Forge V3 (15 Câu hỏi Bàn giao)

1. **V3 đã nâng cấp những gì?**
   Đại tu toàn bộ **125/125 bài học Core** (`286–640` từ/bài + `125` sơ đồ trực quan), nâng kho bài tập từ `258` lên **`315` bài** (`217` bài code, `320` `negativeMutants` kiểm tra AST), khóa các lỗ hổng gian lận Mastery/DAG/SQLi/biên lai dự án, bổ sung **6 chế độ học tập**, tắt ligature nối `==`, nâng cấp chẩn đoán lỗi C++→Python, mở khóa tìm kiếm đủ **542 bài tham khảo** trên `/resources`, thêm công tắc $\sqrt{d_k}$ ở `lab-13`, nâng cấp thực nghiệm `INT8` đa seed trong `research-extension` và cân đối lại lịch 22 tuần giữ mọi tuần **`<= 420` phút/tuần** (tính cả bài đọc tiếng Anh).
2. **So với V2 / V2.1 có cải thiện gì?**
   Khắc phục **27/27 vấn đề học thuật hệ thống** (trong đó có lỗi tính Accuracy gắn nhãn F1 ở `lesson-p04-01`, lỗi dự đoán sai ở `lesson-p04-04`, bài File I/O `p01-11` thiếu `with open`, bài OOP `p01-14` thiếu `super().__init__()`, 10 bài học cụt ngoài cổng Mastery, 19 gợi ý lỗi `"biểu thức tương ứng"`, 14 mutants lỗi `NameError` giả và lỗi tràn ngăn xếp Pyodide WASM trên cây/danh sách $15.000$ nút).
3. **Những phần nào đã được kiểm định hoàn chỉnh (`VERIFIED`)?**
   - **Toàn bộ Hệ thống Kỹ thuật & Runtime (`Technical Acceptance`)**: `npm.cmd run verify:all` trả **`exit 0`** (`60/60` Vitest, `19/19` Chromium E2E, `177/177` bài Pyodide trình duyệt, `57/57` test dự án, `45/45` nguồn HTTP 200).
   - **Trọn vẹn Học phần Python Recovery (`Phase 0 + Phase 1`: 17 bài học, 55 bài tập)**: đạt kiểm định khép kín của `professor`, `tester` và học thử trình duyệt của `user-learner`.
   - **Tái kiểm định từng bài 125/125 bài học bởi `professor`**: đạt `0` lỗi phủ quyết (`96.26/100` điểm trung bình).
4. **Những phần nào chưa được kiểm định trọn vẹn (`PARTIAL / BLOCKED`)?**
   - **0 mục được chuyên gia/giảng viên con người duyệt (`0 HUMAN_REVIEWED`)**.
   - Lượt học thử trình duyệt đóng vai `user-learner` cho **Scenarios B–F** (Toán, ML, CV, FPT, NVIDIA/Qualcomm) và vòng sát hạch cuối bằng **instance mới `professor-final` (30 câu hỏi Mục 6.3)** đang tạm dừng do chạm trần quota nền tảng (`RESOURCE_EXHAUSTED 429` lúc `2026-12-06T00:48:54+07:00`). Do đó tổng thể V3 được phân loại trung thực là **`PARTIAL`** (không mạo nhận `Stable` hoàn toàn trước khi hoàn tất 2 bước cuối này).
5. **Bao nhiêu bài học đã được Professor kiểm tra?**
   **`125 / 125` bài học Core (`100%`, `0 UNREVIEWED`)** — cộng thêm kiểm toán metadata & rủi ro trên `542` bài tham khảo và `45` nguồn tài liệu ngoài.
6. **Bao nhiêu bài bị yêu cầu sửa ở Giai đoạn 2?**
   **`125 / 125` bài** có yêu cầu cải thiện ở các mức độ khác nhau (`2 REJECTED`, `102 MAJOR_REVISION_REQUIRED`, `21 APPROVED_WITH_MINOR_FIXES`, `0 APPROVED` ở đầu kỳ).
7. **Bao nhiêu bài đã được kiểm tra lại sau khi Builder nâng cấp?**
   **`125 / 125` bài học Core** (17 bài ở Wave 3A và 108 bài ở Wave 3B+3C).
8. **Có bao nhiêu bài được Professor nghiệm thu sau khi sửa?**
   **`125 / 125` bài đạt chuẩn không còn lỗi phủ quyết**: **`54 APPROVED` (`43.2%`)** và **`71 APPROVED_WITH_MINOR_FIXES` (`56.8%`, chỉ còn ghi chú bảo trì mức `LOW`)**, `0 MAJOR_REVISION_REQUIRED`, `0 REJECTED` (điểm Rubric AI trung bình **`96.26 / 100`**, thấp nhất **`94.0 / 100`**).
9. **USER gặp những vấn đề gì khi học thử?**
   Phát hiện 8 nhóm ma sát thực tế ở Baseline (`USR-B-01..08`): gợi ý `L4` hỏng chữ `"biểu thức tương ứng"` trong khi `L2` lộ code; bài tập Bài 0–1 nhảy trước lý thuyết (`elif`, `def`, `/` ra `float`); 3 bài bổ trợ xếp ngược lên đầu Tuần 1 trước `lesson-p01-01`; font ligature gộp `==` thành `=`; `AssertionError` trống và lộ dòng `_aiforge_execute`; thiếu nút bài tiếp theo cuối trang; nhãn `350 / 420 phút` dễ nhầm là thời gian đã học; ô `Stdin` luôn mở ở bài viết hàm.
10. **Các vấn đề đó đã được xử lý chưa?**
    **Đã xử lý và xác minh `8/8` trực tiếp trên trình duyệt thật** trong phiên nghiệm thu Wave 3A ([USER_BATCH_WAVE_3A.md](docs/v3/reviews/USER_BATCH_WAVE_3A.md)), đồng thời thay tiếp các mã ID kỹ thuật còn sót ở Giai đoạn 4. (Riêng Scenarios B–F đang chờ làm mới quota để học thử tiếp).
11. **Những bộ kiểm thử nào đã chạy?**
    `npm.cmd run verify:all` (`exit 0` trong `227.2s`): `sync:assets:check`, `typecheck`, `lint`, `validate:content`, `verify:examples` (`122` bài học + `217` bài code + `320` mutants trên `.venv\stabilization-projects`), `verify:projects` (`57/57` test, `0` skip), `test:unit` (`60/60` Vitest), `build` (`422.1 KB` max chunk), `test:e2e` (`19/19` Chromium specs `retries=0`, chạy đủ `177/177` bài Pyodide + `56/56` bài NumPy/SQLite không cần Internet), lặp ổn định `--repeat-each=5` (`5/5` PASS), và `verify:sources` (`45/45` HTTP `200`).
12. **Còn test nào đang fail không?**
    **`0` test fail** trên toàn bộ bộ kiểm thử tự động hiện có (`0` failed, `0` skipped).
13. **Có giới hạn GPU nào chưa kiểm chứng?**
    Máy có GPU vật lý **`NVIDIA GeForce RTX 4060 Laptop GPU` (`8188 MiB` VRAM, Driver `576.40`)**, nhưng môi trường Python hiện cài bản **`torch 2.14.0+cpu`** (`cuda_available=False`). Các bài học/bài tập GPU đã được kiểm chứng trên nhánh CPU (và đã sửa lỗi thiếu `.to(device)` ở `p06-10`, `p07-02`), nhưng chưa chạy đo VRAM/AMP `fp16` trên CUDA thật — xem [WINDOWS_SETUP.md](WINDOWS_SETUP.md) để cài wheel CUDA khi bước vào Phase 5–10.
14. **Cách khởi động ứng dụng trên Windows?**
    Chạy trong PowerShell tại thư mục `D:\Code Web\StudyAI`:
    ```powershell
    npm.cmd ci
    npm.cmd run build
    npm.cmd run start
    ```
    (Nếu đã có bản build sẵn, chỉ cần chạy `npm.cmd run start` hoặc mở `start-ai-forge.bat`, sau đó truy cập đúng địa chỉ **[http://127.0.0.1:3000](http://127.0.0.1:3000)** trên cùng hồ sơ trình duyệt để giữ tiến độ IndexedDB).
15. **Người học nên bắt đầu ở đâu?**
    Mở **[http://127.0.0.1:3000/dashboard](http://127.0.0.1:3000/dashboard)** (**Bàn học**) → bấm **Học tiếp** để đọc bài định hướng `lesson-p00-01` → làm **Bài chẩn đoán đầu vào** tại `/onboarding` để hệ thống xếp lộ trình cá nhân hóa `<= 420 phút/tuần` → học tuần tự từ **Phase 1: Python Recovery** (sử dụng chế độ *Thực hành có hướng dẫn* hoặc *Tự luyện độc lập* và xuất JSON sao lưu định kỳ tại **Cài đặt & Sao lưu**).

---

## Bảng So Sánh Thực Tế: V2 / V2.1 vs V3

| Chỉ số | V2 / V2.1 (Baseline GĐ 1) | AI Forge V3 (Hiện tại) |
|---|---:|---:|
| Bài học Core được kiểm toán từng bài | `0 / 125` (chỉ lấy mẫu) | **`125 / 125` (`54 APPROVED`, `71 MINOR`, `0 MAJOR/REJECTED`)** |
| Vấn đề học thuật hệ thống (`ACADEMIC_ISSUES.json`) | `27` lỗi mở (`6 CRITICAL`, `17 HIGH`) | **`27 / 27` đã sửa & xác minh (`0 OPEN`)** |
| Ví dụ bài học chạy trên `scikit-learn 1.9.1` | FAIL (`exit 1`, 4 bài Phase 4 lỗi) | **PASS (`exit 0`, `122/122` bài khả thi)** |
| Tổng số bài tập / Bài code / Mutants bị chặn | `258` / `164` / `180` | **`315` / `217` / `320` (`0` mutant lỗi tên hàm giả)** |
| Bài code chạy trên Pyodide trình duyệt (`localhost-only`) | `138/138` (`42` NumPy/SQLite) | **`177/177` PASS (`56` NumPy/SQLite, `0` request ngoài)** |
| Vitest / Playwright E2E (`retries=0`) / Project Tests | `53/53` / `17/17` / `57/57` | **`60/60` PASS / `19/19` PASS (`5/5` lặp) / `57/57` PASS (`0` skip)** |
| Nguồn tham khảo HTTP `200` / Bài tham khảo `/resources` | `36/36` / Cắt cụt `.slice(0, 8)` ở `532/542` bài | **`45/45` HTTP `200` / Mở đủ `542/542` bài có tìm kiếm** |
| Thẩm định bởi con người / Luồng nâng cao còn chờ Quota | `0 HUMAN_REVIEWED` | **`0 HUMAN_REVIEWED`; chờ reset Quota `429` cho `USER` Scenarios B–F & `professor-final` 30 câu hỏi** |

---

## Hồ sơ Tài liệu V3 Chi tiết
- [Báo cáo Tổng kết Bàn giao V3](docs/v3/FINAL_REPORT.md) & [Ma trận Hoàn thành](docs/v3/COMPLETION_MATRIX.json)
- [Báo cáo Baseline Giai đoạn 1](docs/v3/BASELINE_REPORT.md) & [Kiểm toán Học thuật Giai đoạn 2](docs/v3/ACADEMIC_AUDIT.md)
- [Nhật ký Nâng cấp Giáo trình & Nền tảng](docs/v3/CURRICULUM_CHANGES.md) & [Phán quyết Học thuật](docs/v3/FINAL_ACADEMIC_VERDICT.md)
- [Báo cáo Kiểm thử Kỹ thuật](docs/v3/TECHNICAL_TEST_REPORT.md), [Báo cáo Học thử USER](docs/v3/USER_LEARNING_REPORT.md) & [Giới hạn Đã biết](docs/v3/KNOWN_LIMITATIONS.md)
