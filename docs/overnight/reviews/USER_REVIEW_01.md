# BÁO CÁO TRẢI NGHIỆM HỌC TẬP ĐẦY ĐỦ (M5) — AI FORGE V2

> **Tuyên bố trung thực về vai trò (Simulated Learner Disclosure):**
> Tài liệu này được viết dưới góc nhìn **người học mô phỏng (`USER / user-learner`)** — sinh viên năm 3 ngành CNTT tại Việt Nam, GPA `3.36/4.0`, định hướng Thị giác máy tính (Computer Vision) & nghiên cứu ML, có nền tảng C++ cơ bản (biến, vòng lặp, hàm, mảng), đã quên cú pháp Python, có thói quen phụ thuộc AI, tiếng Anh mức trung bình–yếu, quỹ thời gian cố định `7 giờ/tuần (= 420 phút/tuần)`, sử dụng Windows 11 + RTX 4060 8GB VRAM / 16GB RAM. Toàn bộ quan sát được thực hiện trực tiếp trên bản build production `npm run start` tại `http://127.0.0.1:3000` qua trình duyệt Chromium headless sau khi Milestone 5 hoàn tất kiểm thử kỹ thuật (#82). Báo cáo này **không** thay thế cho khảo sát người học thật.

---

## 1. Tóm tắt kết quả phiên học thử (Session Verdict)

- **Kết luận chung:** **PASS (`0` console errors, `0` pageerrors, `0` HTTP >= 400 errors; `0 CRITICAL`, `0 HIGH`, `2 MEDIUM`, `2 LOW` friction items).**
- **Tiến bộ rõ rệt so với Milestone 2 (`USER_M2_CHECK.md`):**
  - Toàn bộ các điểm vướng `UX-M2-01..03` trước đây đã được khắc phục sạch trên bản M5:
    - Nút menu `[=]` không còn hiện thừa trên màn hình Desktop `1440px` (`desktopMenuVisible: false`).
    - Các lựa chọn trắc nghiệm ở `/onboarding` và `/assessments` đã render KaTeX và inline code sạch sẽ (`diagRawDollar: false`, `diagRawBacktick: false`, `lessonRawBacktick: false`).
    - Trang `/roadmap`, `/career`, và khung mục tiêu trên `/dashboard` đã được Việt hóa đầy đủ và tự nhiên (`roadmapEnglishLead: false`, `careerHasEnglishParagraphs: false`).
  - Lộ trình 15 bước học thử thực tế từ lúc làm Diagnostic, học Python & Computer Vision (`lesson-p06-05`), làm sai -> đọc gợi ý -> sửa đúng, thi trượt Mastery Gate -> đọc giải thích -> thi lại đỗ 100%, ôn tập SM-2, chạy AI Lab, mở Project Studio, kiểm tra Career Center, đến F5/Xuất/Đặt lại/Nhập JSON đều chạy thông suốt không cần đăng nhập hay Docker/PostgreSQL.

---

## 2. Nhật ký từng chặng trong phiên học mô phỏng (15 Steps Trace)

| Bước (Section 5.11) | Tuyến / Thao tác đã chạy trên `http://127.0.0.1:3000` | Kết quả quan sát thực tế | Đánh giá |
|---|---|---|---|
| 1. Trạng thái khởi đầu | `/settings` (reset sạch) → `/dashboard` | Mở thẳng IDE không cần tài khoản; hiển thị trung thực `350 / 420 phút`, `0 đạt Mastered`, `Chưa đánh giá`, mục tiêu FPT AI bằng tiếng Việt rõ ràng. | **PASS** |
| 2. Onboarding & Diagnostic | `/onboarding` (chọn `always_generate_first`, làm đủ `21` câu thuộc 7 lĩnh vực, sửa lỗi Python `diag-d3-2` trực tiếp bằng Pyodide) | Logic C++ đạt `80%` nhưng Python `50%` / Debug `67%` → kích hoạt đúng **"Quy tắc chống nhảy cóc từ nền C++ được kích hoạt"**, xếp `Rủi ro lệ thuộc AI: HIGH · Core Path: 13 tuần`, đẩy học từ Phase 1 Python Recovery. | **PASS (có `LOW` UX-M5-03)** |
| 3. Lộ trình 420p/tuần | `/roadmap` | Hiển thị đủ 11 Phase + 2 Track bằng tiếng Việt, Tuần 1 `410 / 420 phút` (`Ôn tập: 45 phút`), `EXTRA_PRACTICE` chèn đúng giai đoạn, mobile `390x844` không tràn ngang (`390/390`). | **PASS** |
| 4. Bài học Python & CV | `/learn/lesson-p01-01` & `/learn/lesson-p06-05` (*Xây dựng CNN nhỏ từ đầu & Kiểm chứng shape từng tầng*) | `lesson-p01-01` (`3` công thức KaTeX) và `lesson-p06-05` (`11` công thức KaTeX) hiển thị cấu trúc 27 điểm đầy đủ, có nhãn trung thực `AI_TECHNICALLY_REVIEWED — 0 HUMAN_REVIEWED`, tách rõ Pyodide trình duyệt vs RTX 4060 8GB VRAM (`AMP fp16`). Bấm `Đánh dấu đã đọc` giữ ở `LEARNING` (không nhảy `MASTERED`), lưu ghi chú vào IndexedDB thành công. | **PASS (có `LOW` UX-M5-04)** |
| 5–7. Sai code → Gợi ý → Sửa & Đạt | `/practice/ex-p01-01-predict-alias`, `ex-p01-01-debug-alias`, `ex-p01-01-clone-and-tag`, `/playground` (`import js`) | L2 `predict-alias` báo phản hồi đối chiếu `std::vector` khi chọn sai. L4 `debug-alias` chạy code lỗi ra `1/3` với *"Gợi ý đọc lỗi tiếng Việt"* nhắc đúng lỗi aliasing `.copy()`; mở gợi ý `L1`–`L2`, sửa bằng `tags.copy()` đạt `3/3`. Trên `/playground`, thử `import js` bị chặn sạch (`ImportError: Module 'js' bị chặn trong sandbox trình duyệt của AI Forge V2.`) kèm hướng dẫn dùng thư viện an toàn bằng tiếng Việt. | **PASS** |
| 8–10. Trượt Cổng Mastery → Giải thích → Thi lại | `/assessments/assess-p01-mastery` | Lần 1 cố ý làm sai như người quen C++ (`-7 // 2 = -3`, nhầm aliasing) → `0% — CHƯA ĐẠT (CẦN ÔN LẠI)` với giải thích tiếng Việt chi tiết cho cả 5 câu (chỉ rõ `-4` khác `-3` trong C++). Thi lại lần 2 sửa chuẩn (`safe_mean` đạt 3/3 test Pyodide) → `100% — ĐẠT CỔNG MASTERY`. | **PASS (có `LOW` UX-M5-03)** |
| 11. Hàng đợi Ôn tập SM-2 | `/english` & `/notes` | `/english` có 14 bài đọc Track B + `153` thuật ngữ đối chiếu C++→AI; lật thẻ `Object Reference` và chọn `Nhớ tốt`. Sang `/notes`, thấy `Hàng đợi Spaced Repetition (2 mục)` + ghi chú đã lưu; bấm `Quên (1 ngày)` làm Ease hạ từ `2.5` xuống `1.96`. | **PASS (có `MEDIUM` UX-M5-01)** |
| 12. Phòng thí nghiệm AI | `/labs` (`15` labs) → `/labs/lab-09-conv2d` | Có đủ 15 labs; trên Lab 9, đổi Kernel/Padding/Stride cập nhật live `Output Feature Map (3x3)` và `5` khối `<svg>` trực quan kèm nhãn trung thực *"Mô phỏng toán học trong trình duyệt — không phải huấn luyện GPU thật."* | **PASS** |
| 13. Project Studio | `/projects/proj-1-image-classifier` & `/projects/proj-research-ext` | Có đủ hướng dẫn RTX 4060 8GB `.venv`, mục tiêu chống rò rỉ dữ liệu (`group_id`), kiểm thử baseline vs transfer learning và khung nghiên cứu NCKH/Ablation; đánh dấu hoàn thành dự án mượt. | **PASS (có `MEDIUM` UX-M5-02)** |
| 14. Career Center | `/career` | Cập nhật live ngay thành `Bài tập tự giải độc lập: 1 · Kỹ năng MASTERED: 1 · Cổng đánh giá đã qua: 2 · Dự án đã hoàn thành: 1`; phân tách trung thực `HISTORICAL` / `INFERRED_PREPARATION` hoàn toàn bằng tiếng Việt. | **PASS** |
| 15. F5 Reload & Xuất/Nhập JSON | `/dashboard` & `/settings` | Reload F5 giữ nguyên trạng thái (`410 / 420 phút`, `HIGH`, `1 đang đọc`); xuất JSON thành công → Xóa toàn bộ dữ liệu qua `<dialog>` (`350 / 420 phút`, `Chưa đánh giá`) → Nhập lại JSON + reload F5 khôi phục nguyên vẹn trạng thái phiên học. | **PASS** |

---

## 3. Các điểm vướng trải nghiệm phát hiện (Friction Points by Severity)

> **Tổng hợp:** `0 CRITICAL` · `0 HIGH` · `2 MEDIUM` · `2 LOW`

### `MEDIUM`

1. **`UX-M5-01` (`MEDIUM`) — Trang `/english` bị tràn ngang trên màn hình Mobile `390x844` (`scrollWidth = 537px > 390px`) & lặp tiền tố `"Tuần 1: Tuần 1:"`:**
   - **Vị trí:** [`src/components/EnglishHubClient.tsx`](file:///d:/Code%20Web/StudyAI/src/components/EnglishHubClient.tsx#L112-L131).
   - **Quan sát trực tiếp:** Kiểm tra kích thước `390x844` trên 14 tuyến đường cho thấy 13/14 trang đều vừa khít `390px`, riêng `/english` có `scrollWidth = 537` (`+147px`). Thủ phạm là thẻ `<select aria-label="Chọn bài đọc tiếng Anh Track B">` (width `500px`, mép phải vọt ra `537px`) do thiếu `w-full max-w-full min-w-0` và nội dung `<option>` ghép `Tuần {r.week}: {r.topicVi}` trong khi `topicVi` đã có sẵn `"Tuần 1: ..."` → hiển thị `"Tuần 1: Tuần 1: Đọc tài liệu Python chính thức..."`.
   - **Đề xuất sửa:** Thêm `w-full max-w-full sm:w-auto sm:max-w-md` cho `<select>` và bỏ lặp tiền tố `Tuần {r.week}:` nếu `r.topicVi` đã bắt đầu bằng `Tuần`.

2. **`UX-M5-02` (`MEDIUM`) — Thẻ Phần cứng & Dữ liệu trên `/projects/[projectId]` hiển thị nguyên tên biến JSON nội bộ cho người học:**
   - **Vị trí:** [`src/components/ProjectStudioClient.tsx`](file:///d:/Code%20Web/StudyAI/src/components/ProjectStudioClient.tsx#L252-L270) (hàm `toDisplayLines`).
   - **Quan sát trực tiếp:** Trên `/projects/proj-1-image-classifier`, phần *"Hồ sơ Phần cứng Windows 11 / RTX 4060 8GB & Dữ liệu"* in thẳng các khóa camelCase lập trình như `projectId: proj-1-image-classifier`, `isEstimate: true`, `disclaimerVi: ...`, `targetHardware: os: Windows 11 64-bit...`, `recommendedSettings: ...`, `titleVi: ...`, `syntheticFallbackVi: ...`, `notesVi: ...`.
   - **Tác động:** Sinh viên năm 3 đọc thấy `isEstimate: true` hay `syntheticFallbackVi:` cảm giác như đang đọc debug JSON dump thay vì bảng thông số phần cứng thân thiện bằng tiếng Việt.
   - **Đề xuất sửa:** Ánh xạ các khóa `targetHardware`, `recommendedSettings`, `disclaimerVi`, `titleVi`, `license`, `syntheticFallbackVi`, `notesVi` sang nhãn tiếng Việt rõ ràng và ẩn các field nội bộ như `projectId` / `isEstimate`.

### `LOW`

3. **`UX-M5-03` (`LOW`) — Chưa tự cuộn lên đầu trang khi nộp `/onboarding` hoặc trượt `/assessments/[assessmentId]` & thiếu link quay lại bài học ở hộp Trượt cổng:**
   - **Quan sát:** Khi nộp bài Diagnostic ở cuối 21 câu trên `/onboarding`, trang đứng nguyên ở `scrollY = 2123` (vùng Câu 5–7) thay vì cuộn lên `"Kết quả chẩn đoán đã lưu"`. Tương tự, khi trượt `/assessments/assess-p01-mastery` (`0% — CHƯA ĐẠT`), trang giữ vị trí cuối form và hộp kết quả chưa kèm nút/link trực tiếp về bài học liên quan (`lesson-p01-01..03`) hay `/practice` để ôn lại ngay.

4. **`UX-M5-04` (`LOW`) — Backtick thô `` `.venv` `` trong banner môi trường & cho phép nghiệm thu dự án khi mốc `0/3`:**
   - **Quan sát:** Thanh `Môi trường thực thi:` trên `lesson-p06-05` và `proj-1-image-classifier` vẫn hiển thị ký tự thô `` `.venv` `` (`Cần chạy cục bộ trên \`.venv\` + PyTorch CUDA`). Ngoài ra, trên `/projects/proj-1-image-classifier`, nút `"Đánh dấu hoàn thành dự án"` vẫn cho phép nghiệm thu thành công khi người học chưa tick mốc nào trong 3 mốc kiểm chứng (`Tiến độ mốc: 0/3`).

---

## 4. Kết luận sẵn sàng cho Milestone 6

Với `0` lỗi hệ thống (`consoleErrors = 0`, `pageErrors = 0`, `httpErrors = 0`), `0 CRITICAL` và `0 HIGH` đối với luồng học tập thực tế của người mới, **AI Forge V2 đáp ứng đầy đủ kỳ vọng cốt lõi của người học mô phỏng ở Milestone 5**. Nếu đội ngũ có thể xử lý nhanh thêm 2 điểm `MEDIUM` (`UX-M5-01` mobile `<select>` tràn ngang trên `/english` và `UX-M5-02` nhãn JSON thô ở Project Studio) trước khi chốt Milestone 6, trải nghiệm cho sinh viên mới học trên cả máy tính và điện thoại sẽ hoàn chỉnh hơn nữa.
