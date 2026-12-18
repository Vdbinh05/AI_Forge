# Hướng dẫn Người học — AI Forge V2 (`LEARNER_GUIDE`)

Chào mừng bạn đến với **AI Forge V2** — môi trường học tập AI/ML/Computer Vision cá nhân hóa chạy hoàn toàn trên máy cá nhân (**Local-first**, lưu bằng IndexedDB, không cần tài khoản hay server từ xa).

---

## 1. Triết lý cốt lõi: Không "nhảy cóc" & Chống lệ thuộc AI

- **Xuất phát từ C++ sang Python**: Dù bạn nắm chắc vòng lặp/hàm/mảng trong C++, Python có **Reference Semantics / Aliasing** (`tags.copy()`), chia lấy nguyên số âm (`-7 // 2 == -4` trong Python vs `-3` trong C++), và **Mutable Default Arguments** rất dễ gây lỗi ngầm. Do đó bài **Chẩn đoán đầu vào (`/onboarding`)** luôn kiểm tra song song logic C++ (`D1`) với cú pháp Python (`D2`) và tự gỡ lỗi traceback (`D3`).
- **Quy tắc chống lệ thuộc AI**: Hệ thống cố ý **tắt AI sinh code hộ**. Thay vào đó, mỗi bài tập đều có **Thang gợi ý 6 cấp độ**:
  - **L1–L3**: Làm rõ đề, nhắc khái niệm, chỉ hướng tiếp cận (giữ nguyên quyền `MASTERED`).
  - **L4**: Mã giả khái niệm bằng tiếng Việt (không chép sẵn code Python).
  - **L5**: Khung cấu trúc có chỗ trống `___`.
  - **L6 (hoặc bấm "Xem giải thích & đáp án" sau khi chọn sai trắc nghiệm)**: Mở lời giải đối chiếu — sẽ gắn cờ `usedSolutionReveal = true` cố định cho bài tập đó; để khôi phục điều kiện tự lực lên `MASTERED` cho bài học, bạn cần tự giải độc lập **bài tập biến thể (`*-variant-*`)** của bài học đó (với mức gợi ý `<= L4`, không mở `L6`).

---

## 2. Chu trình 6 trạng thái để đạt `MASTERED`

Mỗi bài học đi qua 6 trạng thái trong `/learn/[lessonId]`:
1. `NOT_STARTED` → Chưa mở bài.
2. `LEARNING` → Đã đọc lý thuyết (bấm *Đánh dấu đã đọc*). **Chỉ đọc lý thuyết KHÔNG bao giờ nhảy lên `MASTERED`.**
3. `PRACTICED` → Đã vượt qua toàn bộ bài tập bắt buộc của bài mà không mở lời giải `L6`.
4. `ASSESSMENT_PASSED` → Đã qua **Cổng kiểm tra Mastery (`/assessments`)** của Phase (`>= 80%` **VÀ** bắt buộc giải đúng toàn bộ câu lập trình `CODE_DEBUG`).
5. `MASTERED` → Hội tụ cả `PRACTICED` (tự giải độc lập) **lẫn** `ASSESSMENT_PASSED`.
6. `REVIEW_NEEDED` → Khi thẻ ôn tập SM-2 liên quan đến hạn trong `/notes`; chỉ cần vào `/notes` hoàn thành lượt ôn là phục hồi lại.

---

## 3. Thực hành trên Trình duyệt vs Chạy cục bộ `.venv` / RTX 4060

- **Bài Pyodide trình duyệt (`PYODIDE_BROWSER`)**: Bấm trực tiếp **Chạy code** ngay trên IDE. Sandbox trình duyệt chặn truy cập mạng/DOM (`js`, `urllib`, `http`, `socket`) và chạy an toàn Python 3.13 / `numpy` / `sqlite3`.
- **Bài PyTorch / GPU cục bộ (`LOCAL_RTX4060_GPU`, `LOCAL_PYTHON_CPU`)**: Nút chạy trình duyệt được khóa để trung thực phần cứng. Bạn viết lời giải vào tệp `.py` trên máy và chạy lệnh in sẵn ngay trong khung bài tập:
  ```powershell
  npm.cmd run verify:exercise -- <ma-bai-tap> solution.py
  ```
  Sau đó dán chuỗi biên lai `AIFORGE-RECEIPT-V1:...` vào ô **Xác nhận kết quả chạy cục bộ (Local Receipt)** để ghi nhận điểm thật.

---

## 4. Kỷ luật 420 phút/tuần & Project Studio

- **Quỹ thời gian cố định 7 giờ/tuần (`420 phút`)**: Trang `/roadmap` tự đóng gói lại từng tuần theo mức ngân sách bạn chọn (`60..420 phút` ở `/settings`), luôn giữ quỹ **ôn tập chủ động (Spaced Review)** mỗi tuần và giãn sang Tuần 13–14 nếu bật nhiều bài tăng cường.
- **Project Studio (`/projects`)**: Mỗi dự án trong 10 dự án (`mini-01..05`, `project-1..3`, `project-4-da-ecommerce`, `research-extension`) có sẵn thư mục `starter/` (chứa TODO cố ý fail test) và `reference/`. Để đánh dấu hoàn thành dự án trên IDE, bạn cần hoàn tất đủ tất cả mốc **VÀ** chạy `npm.cmd run verify:project -- <projectId>` để lấy biên lai `AIFORGE-PROJECT-RECEIPT-V1` (hoặc kết quả `unittest` hợp lệ).
- **Sao lưu định kỳ (`/settings`)**: Luôn bấm **Xuất sao lưu JSON** định kỳ trước khi dọn cache trình duyệt để giữ toàn bộ lịch sử học tập và tiến độ.
