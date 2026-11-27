# KIỂM TRA TRẢI NGHIỆM NGƯỜI HỌC MÔ PHỎNG — MILESTONE 2 VERTICAL SLICE

> **Tuyên bố trung thực về vai trò (Simulated Learner Disclosure):**
> Báo cáo này ghi nhận kết quả kiểm thử trình duyệt thật (Chromium headless qua Playwright trên `http://127.0.0.1:3000`, chạy bản build production `npm run start`) từ góc nhìn **người học mô phỏng (`USER / user-learner`)**: sinh viên năm 3 CNTT tại Việt Nam, GPA `3.36/4.0`, nền C++ cơ bản, quên cú pháp Python, phụ thuộc AI, tiếng Anh trung bình–yếu, tối đa 7 giờ/tuần (`420 phút/tuần`), laptop Windows 11 + RTX 4060 8GB/16GB RAM. Tài liệu này **không** đại diện cho khảo sát thực nghiệm trên người học thật.

---

## 1. Kết luận tổng quan (Overall M2 Verdict)

- **Kết luận trải nghiệm M2 Vertical Slice:** **PASS WITH UX POLISH ITEMS (`0` lỗi console, `0` lỗi pageerror, `0` lỗi HTTP >= 400; `0` Critical, `0` High, `2` Medium, `4` Low UX findings)**.
- So với nền tảng cũ (`ai-engineering-from-scratch-plum.vercel.app`), **AI Forge V2 ở Milestone 2 đã giải quyết dứt điểm toàn bộ 6 nhóm điểm nghẽn chí mạng** trong [`USER_EXPECTATIONS.md`](file:///d:/Code%20Web/StudyAI/docs/overnight/reviews/USER_EXPECTATIONS.md):
  - Vào thẳng `/dashboard` không cần đăng nhập, không gặp lỗi 503 Docker/PostgreSQL.
  - Làm được Chẩn đoán đầu vào (`CODE_DEBUG` chạy Pyodide thật), có lộ trình `<= 420 phút/tuần`, đọc bài 3 cửa sổ với KaTeX + Glossary đối chiếu C++→Python, chạy code + test + 6 cấp gợi ý + `input()` + nút **Dừng** vòng lặp vô hạn ngay trên trình duyệt, thi Exam Mode, lưu ghi chú qua F5, và Xuất/Đặt lại/Nhập JSON an toàn.
- Còn **2 vấn đề `MEDIUM`** (lộ ký tự Markdown/LaTeX thô ở một số lựa chọn/callout và một số đoạn tiếng Anh chưa Việt hóa ở `/roadmap`, `/career`, `/dashboard`) và **4 điểm tinh chỉnh `LOW`** nên được sửa gọn trong lúc triển khai Milestone 3 để người học yếu tiếng Anh và mới quay lại Python không bị vướng mắt.

---

## 2. Kiểm chứng Checklist người học cho M2 (`USER_EXPECTATIONS.md` Mục 5)

| Hạng mục kiểm tra trên trình duyệt thật (`http://127.0.0.1:3000`) | Kết quả quan sát thực tế | Trạng thái |
|---|---|---|
| 1. Mở app không cần đăng nhập / không lỗi 503 Docker/PostgreSQL | Truy cập `/` tự chuyển sang `/dashboard`, hiển thị ngay trạng thái thật (`350 / 420 phút`, `0 đạt Mastered`, `Chưa đánh giá`), `0` HTTP >= 400, `0` console error, `0` page error. | **PASS** |
| 2. Giao diện tiếng Việt, sáng/tối, mobile `390x844` không tràn ngang | Menu 14 mục tiếng Việt đầy đủ; `390x844` có `scrollWidth = 390 === clientWidth`, drawer `<dialog>` mở/đóng mượt; chế độ Dark (`data-theme="dark"`) có nền `#0b0f17`/`#111827` và chữ `#f8fafc` rõ sau khi chuyển xong (có 1 lỗi nhấp nháy 140ms và nút menu desktop `LOW`). | **PASS (kèm lưu ý nhỏ)** |
| 3. Đọc 3 cửa sổ (`/learn/lesson-p00-01`, `/learn/lesson-p01-01`), KaTeX, Glossary, Tìm kiếm, Bookmark | Desktop `1440x900` hiển thị đủ cột trái điều hướng, cột giữa bài 27 điểm (KaTeX `.katex` render sắc nét ở bài `lesson-p01-01`, hướng dẫn `.venv` Windows 11 PowerShell ở `lesson-p00-01`), cột phải sticky `Trợ lý tra cứu bài học` (`width: 256px`) với `<details>` giải nghĩa C++→Python mở/đóng tốt. Tìm `"PyTorch"` trên thanh tìm kiếm đầu trang trả về ngay bài/assessment/mini-project/English liên quan. Bấm `Đánh dấu đã đọc` chỉ chuyển sang `LEARNING` (không tự tính `MASTERED`). | **PASS (kèm `MEDIUM` format backtick)** |
| 4. Chẩn đoán đầu vào (`/onboarding`) & Lộ trình `<= 420 phút/tuần` (`/roadmap`) | Trả lời đủ 13 câu thuộc 7 lĩnh vực + thói quen AI `always_generate_first`: trên câu `CODE_DEBUG` (`diag-d3-2`), bấm chạy code lỗi ban đầu báo `AssertionError`, sửa thành `x > 0` bấm chạy đạt `Đạt 2/2 test cases.`. Khi nộp bài với `D1 = 100%` và `D2 = 67%`, hệ thống kích hoạt đúng cảnh báo **"Quy tắc chống nhảy cóc từ nền C++ được kích hoạt"**, gán `Rủi ro lệ thuộc AI: HIGH · Core Path: 14 tuần`, đẩy sang `Phase 1 Python Recovery`. `/roadmap` hiển thị Tuần 1 `410 / 420 phút` (`Ôn tập: 45 phút`) và chèn `EXTRA_PRACTICE` đúng giai đoạn. | **PASS (kèm `MEDIUM` LaTeX/tiếng Anh)** |
| 5. Chạy Python trong trình duyệt, test lỗi → 6 gợi ý → sửa đúng (`/practice`, `/playground`) | Trên `/practice/ex-p01-01-debug-alias`, chạy code lỗi ban đầu báo `1/3 test case đạt` kèm `Stdout` và chi tiết pass/fail (gồm test ẩn); mở tuần tự Gợi ý `L1`, `L2` (hiện `2/6 đã mở` giải thích `updated = tags` vs `.copy()`); sửa bằng `tags.copy()` đạt `3/3 test case đạt`. Trên `/playground`, nhập `Minh` vào stdin chạy `input()` in đúng `Ten ban? Chao Minh`; chạy `while True: pass` rồi bấm **Dừng** ngắt worker trong `444 ms` (`status: stopped`, `"Đã dừng thực thi theo yêu cầu của bạn và khởi tạo lại Worker sạch"`), sau đó bấm **Chạy** `print("Respawn OK:", 2 + 3)` chạy lại bình thường (`1435 ms`, `Respawn OK: 5`). | **PASS** |
| 6. Kiểm tra Mastery (Exam Mode), chống học vẹt & Spaced Repetition (`/assessments`, `/notes`) | Trên `/assessments/assess-p01-mastery`, Exam Mode khóa toàn bộ gợi ý; hỗ trợ đủ `SINGLE_CHOICE`, `MULTI_SELECT`, `NUMERIC`, `RUBRIC_SELF_REVIEW`, và `CODE_DEBUG`. Đạt `80% — ĐẠT CỔNG MASTERY`, tạo `Hàng đợi Spaced Repetition (1 mục)` trên `/notes`. Khi chỉ mới tự giải `1/3` bài tập của `lesson-p01-01` (chưa giải đủ 3 bài bắt buộc của bài học), `/dashboard` vẫn giữ `0 đạt Mastered` (chứng minh luật chống gian lận không cho nhảy thẳng lên `MASTERED` khi thiếu bài thực hành). | **PASS** |
| 7. Lưu trữ F5, Labs, Resources tải lười, Xuất/Đặt lại/Nhập JSON (`/notes`, `/labs`, `/resources`, `/settings`) | Ghi chú tự lưu trên `lesson-p01-01` vẫn còn nguyên trên `/notes` sau khi `F5` reload. `/labs/lab-01-vector-cosine` tính live `Dot Product = 24`, `Cosine Similarity = 0.9600` kèm nhãn trung thực `"Mô phỏng toán học trong trình duyệt — không phải huấn luyện GPU thật."` `/resources` chỉ nạp danh sách 542 bài `ORIGINAL_ENGLISH · MIT` khi bấm nút `"Thư viện tham khảo gốc"`. `/settings` xuất được tệp JSON `schemaVersion: 1`, từ chối JSON lỗi (`"Tệp JSON bị lỗi cú pháp, không thể phân tích dữ liệu sao lưu."` qua `role="alert"`), mở hộp thoại `<dialog>` xác nhận xóa toàn bộ dữ liệu (`0 đạt Mastered`), và nhập lại JSON sao lưu khôi phục thành công. | **PASS** |

---

## 3. Các vấn đề UX & nội dung phát hiện khi dùng thử thật (Findings)

### Mức `MEDIUM` (Nên sửa trước/trong M3 để sinh viên không bị vướng đọc hiểu)

1. **`UX-M2-01` (`MEDIUM`) — Lộ ký tự LaTeX `$...$` và backtick `` `...` `` thô ở nhiều chỗ không qua Markdown renderer:**
   - **Vị trí quan sát trực tiếp:**
     - `/onboarding` Câu 10/13 (`diag-d5-2`): phần đề bài render KaTeX đẹp, nhưng 3/4 lựa chọn `optionsVi` hiển thị nguyên chuỗi thô `$(32 \times 10)$ và đi ngược hướng $-\nabla L$`, `$(128 \times 128)$ và đi cùng hướng $+\nabla L$`, `$(10 \times 32)$ và đi ngược hướng $-\nabla L$`.
     - `/onboarding` Câu 11/13 và `/assessments/assess-p01-mastery` Câu 1/5, 2/5: các đáp án hiện nguyên dấu backtick `` `99` và `20` ``, `` `[]` (list rỗng) ``, `` `"False"` (chuỗi chứa chữ False) ``, ``Fit `StandardScaler` chỉ trên `X_train`...``.
     - `/learn/lesson-p00-01` và `/learn/lesson-p01-01` ([`src/app/learn/[lessonId]/page.tsx`](file:///d:/Code%20Web/StudyAI/src/app/learn/%5BlessonId%5D/page.tsx)): các trường `learningObjectivesVi`, `whyItMattersVi`, `careerRelevanceVi`, `quickRecallVi`, `everydayAnalogyVi`, tiêu đề phụ `/projects`, khung `"Gợi ý đọc lỗi tiếng Việt"` ở `/practice`, và danh sách glossary ở cột phải (`Identity (\`is\`) vs Equality (\`==\`)`, `C++: ...`) đang render chuỗi JSX thuần nên để lộ `` `int x = 10;` ``, `` `b = a` ``, `` `.venv` ``.
   - **Tác động với người học:** Sinh viên đọc công thức toán `$-\nabla L$` dạng mã nguồn thô trong câu trắc nghiệm khó nhìn, mất đồng nhất với phần đề bài đã render KaTeX.
   - **Đề xuất sửa:** Render `optionsVi` và các đoạn text chứa ký hiệu code/toán bằng helper inline Markdown/KaTeX gọn (hoặc `<MarkdownLesson>` bỏ margin thẻ `<p>`).

2. **`UX-M2-02` (`MEDIUM`) — Một số đoạn giải thích chính trên `/roadmap`, `/career`, `/dashboard` vẫn còn tiếng Anh:**
   - **Vị trí quan sát trực tiếp:**
     - `/roadmap`: đoạn tóm tắt ngay dưới tiêu đề chính `H1` hoàn toàn bằng tiếng Anh (`"Baseline FULL_STUDY initial 12 weeks (4760 min / 79.33 hours <= 84 hours) realistically cover Phases 0-6..."`); các thẻ bài hiển thị nhãn `[lesson]`, `[assessment]`, `Core Path`.
     - `/career`: đoạn mô tả đầu trang (`"Career readiness represents verified learning and portfolio evidence inside AI Forge V2..."`), hộp `"Minh bạch nguồn tin"` (`"Active Landmark72-specific internship JD could not be directly scraped..."`), và toàn bộ cột *"Yêu cầu năng lực"* (`"Python Programming, Debugging, Testing & Data Foundations"`, `"FPT AI roles require writing clean Python pipelines..."`) đang dùng tiếng Anh.
     - `/dashboard` (khung *"Mục tiêu đang chọn"*): dòng `"Near-term (Weeks 24-30+ provisional estimate after Core + Projects 1-3)"` bằng tiếng Anh; `/projects` hiển thị nguyên tên enum (`PYODIDE_BROWSER`, `LOCAL_PYTHON_CPU`, `LOCAL_RTX4060_GPU`) chưa kèm nhãn tiếng Việt ngắn dễ hiểu.
   - **Tác động với người học:** Người học mô phỏng có nền tiếng Anh trung bình–yếu bị khựng lại ngay ở hai trang định hướng quan trọng nhất là Lộ trình và Mục tiêu Nghề nghiệp.
   - **Đề xuất sửa:** Việt hóa toàn bộ đoạn giải thích đầu trang `/roadmap`, mô tả mục tiêu/minh bạch nguồn/yêu cầu năng lực trên `/career` (giữ tên kỹ năng tiếng Anh trong ngoặc nếu cần), và thêm nhãn tiếng Việt cho badge môi trường trên `/projects`.

---

### Mức `LOW` (Tinh chỉnh hoàn thiện trải nghiệm IDE)

3. **`UX-M2-03` (`LOW`) — Nút menu hamburger (`[=]`) vẫn hiển thị trên màn hình Desktop `1440px`:**
   - **Quan sát:** Trên mọi ảnh chụp `1440x900`, nút `<button aria-label="Mở trình đơn điều hướng" className="btn-secondary lg:hidden">` trong [`src/components/AppShell.tsx`](file:///d:/Code%20Web/StudyAI/src/components/AppShell.tsx#L157-L164) vẫn hiện rõ dù thanh sidebar điều hướng bên trái đang mở.
   - **Nguyên nhân đã kiểm tra:** Trong [`src/app/globals.css`](file:///d:/Code%20Web/StudyAI/src/app/globals.css#L214-L228), class `.btn-secondary` khai báo `display: inline-flex;` ngoài `@layer`, nên thắng độ ưu tiên của `@layer utilities { .lg:hidden { display: none; } }` trong Tailwind v4.
   - **Đề xuất sửa:** Bọc `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.surface-card` trong `@layer components { ... }` ở `globals.css` (hoặc dùng `max-lg:inline-flex lg:hidden`).

4. **`UX-M2-04` (`LOW`) — Nhấp nháy màu nút `.btn-secondary` trong ~140ms đầu khi bấm chuyển Dark Mode:**
   - **Quan sát:** Khi bấm chuyển sang `Tối`, `.surface-card` và `color` của chữ đổi sang `#111827` / `#f8fafc` ngay lập tức (`0ms`), trong khi `.btn-secondary` có `transition: background-color 140ms ease`, tạo ra khoảng ~140ms nút phụ bị chữ trắng trên nền trắng trước khi ổn định ở màu tối (`rgb(17, 24, 39)`).
   - **Đề xuất sửa:** Bỏ `background-color` transition khi đổi theme (hoặc áp dụng `transition: none` khi đổi `[data-theme]`, chỉ transition khi `:hover`).

5. **`UX-M2-05` (`LOW`) — Chưa tự cuộn lên hộp kết quả trên `/onboarding` sau khi nộp bài chẩn đoán:**
   - **Quan sát:** Sau khi trả lời 13 câu và bấm `"Nộp bài chẩn đoán & Lưu lộ trình"` ở cuối trang, viewport vẫn đứng ở vùng Câu 10–12 trong khi khối `"Kết quả chẩn đoán đã lưu"` xuất hiện ở đầu trang phía trên.
   - **Đề xuất sửa:** Gọi `scrollIntoView({ behavior: 'smooth', block: 'start' })` hoặc focus vào heading của khối kết quả ngay sau khi `setResult(...)`.

6. **`UX-M2-06` (`LOW`) — Gợi ý lỗi `AssertionError` ở `/practice/ex-p01-01-debug-alias` hơi chung chung & ghi nhận phạm vi nội dung M2:**
   - **Quan sát:** Khi test `"Không làm biến đổi list gốc"` trượt `AssertionError`, hộp `"Gợi ý đọc lỗi tiếng Việt"` nhắc chung chung về `int vs float, None vs 0` thay vì nhắc aliasing/mutating input (dù Gợi ý L1 ngay phía dưới giải thích rất rõ). Ngoài ra, `/onboarding` hiện có `13` câu đại diện 7 lĩnh vực (so với `21` câu trong `DIAGNOSTIC_SPEC.md`) và `/learn` mới có `4` bài 27 điểm hoàn chỉnh (`phase-00/01`) — phù hợp với phạm vi M2 và sẽ mở rộng đủ ở M3.

---

## 4. Nhận xét cuối từ góc nhìn người học

Là một sinh viên năm 3 biết C++ nhưng quên cú pháp Python và hay phụ thuộc AI, trải nghiệm trên AI Forge V2 **dễ thở hơn hẳn nền tảng cũ**: vào là học được ngay không phải cài Docker/PostgreSQL, nhìn bảng đối chiếu `std::vector` vs `list` là hiểu ngay bẫy tham chiếu, sửa code chạy thử ngay trong trình duyệt mà không sợ treo máy vì có nút **Dừng**, và thang gợi ý 6 cấp buộc mình tự nghĩ trước khi bấm xem lời giải. Chỉ cần chỉnh gọn phần render KaTeX/backtick ở các lựa chọn trắc nghiệm và Việt hóa nốt phần chữ tiếng Anh ở `/roadmap` và `/career` là người học yếu tiếng Anh sẽ sử dụng trơn tru hoàn toàn.
