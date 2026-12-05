# Báo cáo Học thử Baseline Giai đoạn 1 — Góc nhìn Sinh viên (`V3-P1-USER-BASELINE`)

> [!IMPORTANT]
> **Tuyên bố Minh bạch Bắt buộc (Mandatory Simulation Disclaimer)**: Toàn bộ báo cáo, nhật ký tương tác và câu trả lời dưới đây là kết quả từ **một phiên học thử mô phỏng bằng AI (`AI-simulated learner session`)** do `AGENT 4 — USER (user-learner)` thực hiện trực tiếp qua trình duyệt Chromium (`1440x900`) tại `http://127.0.0.1:3000`. Báo cáo này **KHÔNG PHẢI** là bằng chứng thực nghiệm trên người học thật (`NOT empirical human-subject evidence`).

---

## 1. Hồ sơ Người học Mô phỏng & Cam kết Toàn vẹn Phiên học

- **Hồ sơ đóng vai**: Sinh viên CNTT năm 3 tại Việt Nam, GPA `3.36/4.0`, nền tảng C++ cơ bản (quen vòng lặp chỉ số, mảng tĩnh/`std::vector` sao chép giá trị, ép kiểu `(int)x`, toán tử `?:`, `&&`, `!`, `else if`, `cin >>`), **đã quên nhiều cú pháp và ngữ nghĩa đặc thù của Python**, nền tảng Toán AI/ML còn yếu, tiếng Anh chuyên ngành trung bình yếu, có xu hướng phụ thuộc AI sinh code, quỹ thời gian cứng **7 giờ/tuần (`420 phút/tuần`)**.
- **Tuân thủ nguyên tắc toàn vẹn**:
  - Tuyệt đối **không đọc** bất kỳ tệp nào trong `src/**`, `tests/**`, `scripts/**`, `content/exercises/**`, `content/assessments/**`, `projects/*/reference/**`, không xem `solutionCode`, `correctIndex` hay logic chấm bài ẩn.
  - Mọi thao tác đều diễn ra trên giao diện web trực tiếp tại `http://127.0.0.1:3000` với hồ sơ trình duyệt trắng mới tinh (`IndexedDB` khởi tạo từ con số 0).
  - Chủ động thử các lỗi tự nhiên từ thói quen C++ sang Python, mở thử thang gợi ý tuần tự (`L1`–`L4`), thử các cách giải hợp lệ khác với gợi ý, và kiểm tra lưu tiến độ sau khi tải lại trang (`reload`).

### Bằng chứng Ảnh chụp Màn hình Toàn cửa sổ (`1440x900`)
1. [p1_01_fresh_dashboard.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p1_01_fresh_dashboard.png) — Giao diện `/dashboard` ("Bàn học") khi mới mở ứng dụng lần đầu (chưa có dữ liệu học).
2. [p1_02_onboarding_diagnostic_result.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p1_02_onboarding_diagnostic_result.png) — Kết quả bài Chẩn đoán đầu vào (`/onboarding`) với điểm Logic C++ `100%` nhưng Cú pháp Python `0%`, kích hoạt lộ trình phục hồi Python.
3. [p1_03_lesson_p01_01_cpp_error_hints.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/p1_03_lesson_p01_01_cpp_error_hints.png) — Màn hình thực hành `lesson-p01-01` khi gõ nhầm cú pháp C++ (`else if !(a is b) && a == b:`), hiển thị Traceback, hộp gợi ý lỗi tiếng Việt, gợi ý `L1`–`L2`, lỗi ligature hiển thị `==` giống `=`, và trạng thái `PRACTICED (2/3)`.

---

## 2. Nhật ký Hành trình Học thử Thực tế

### Bước 0 — Đọc `START_HERE.md` & `LEARNER_GUIDE.md` trước khi mở trình duyệt
- **Điểm thuận lợi**: Hướng dẫn ngắn gọn, chỉ rõ địa chỉ `http://127.0.0.1:3000`, giải thích rõ triết lý không nhờ AI viết hộ và sự khác nhau giữa bài chạy trình duyệt (`PYODIDE_BROWSER`) với bài chạy cục bộ.
- **Điểm gây bỡ ngỡ nhỏ**:
  - Chưa đồng bộ tên phiên bản giữa tiêu đề `START_HERE.md` (*AI Forge V2.1*), `LEARNER_GUIDE.md` (*AI Forge V2*) và tiêu đề tab trình duyệt (*AI Forge V2*).
  - Thuật ngữ **"thẻ ôn tập SM-2"** trong `LEARNER_GUIDE.md` xuất hiện không kèm giải thích ngắn (sinh viên chưa dùng Anki sẽ không hiểu `SM-2` là thuật toán lặp lại ngắt quãng gì).

### Bước 1 — Mở `http://127.0.0.1:3000` (`/dashboard` — Bố cục Workspace mới của Codex)
- **Điểm tốt nổi bật**:
  - Tự động điều hướng vào `/dashboard`; toàn bộ nội dung vừa khít trong một khung nhìn laptop `1440x900`, không phải cuộn dài.
  - Tông màu kem ấm – xanh rêu dịu mắt, tạo cảm giác "bàn học nghiêm túc", sạch sẽ, không lòe loẹt.
  - Thẻ hành động chính **Học tiếp: Định hướng IDE, Đánh giá đầu vào & Thiết lập Windows 11 (`45 phút · Tuần 1`)** rất rõ ràng.
  - Ô tìm kiếm trên thanh header hoạt động tức thì khi gõ thử từ khóa `"aliasing"`, trả về bài học, bài tập (`L2`, `L4`) và mục từ điển.
- **Ma sát giao diện & tải nhận thức ghi nhận được**:
  - **[UI-01] Thanh `Quỹ thời gian tuần 1: 350 / 420 phút` dễ gây hiểu nhầm là "đã học 350 phút"**: Ngay lần đầu mở ứng dụng (`0 đạt Mastered · 0 đã thực hành · 0 đang đọc`), góc phải thẻ Học tiếp đã hiển thị `350 / 420 phút` kèm thanh tiến độ màu xanh lá tô đầy ~83%. Phải cộng nhẩm các mục bên dưới mới hiểu `350 phút` là **thời lượng được xếp lịch trong tuần**, không phải số phút đã học.
  - **[UI-02] Chưa thống nhất tên gọi màn hình chính & hai nút kêu gọi hành động cạnh tranh nhau**: Thanh bên trái tô đậm mục `Bảng điều khiển` (khớp `START_HERE.md`), nhưng tiêu đề lớn H1 trên trang lại ghi `Bàn học`. Đồng thời trên cùng màn hình vừa có thẻ lớn `Học tiếp -> lesson-p00-01` vừa có nút `Làm bài chẩn đoán đầu vào -> /onboarding` ở cột phải, làm người mới thoáng phân vân nên bấm cái nào trước.
  - **[UI-03] Thanh điều hướng trái hiển thị toàn bộ 14 mục ngay từ Ngày 1**: Dù chia 3 nhóm (*Học tập*, *Thực hành AI*, *Tài nguyên*), việc bày đủ 14 lối tắt từ đầu tạo cảm giác hệ thống khá đồ sộ với sinh viên mới.

### Bước 2 — Học bài Định hướng `lesson-p00-01` (`/learn/lesson-p00-01`)
- **Trải nghiệm chạy code mẫu**: Bấm `Chạy code` lần đầu, Pyodide Web Worker khởi động rất nhanh (~`551 ms`) và in kết quả Python 3.13 chính xác tại chỗ. Bấm thử `Mở Monaco Editor` tải trình soạn thảo cục bộ mượt mà.
- **Thử mắc lỗi thói quen C++ ở Bài tập 1 (`remaining_budget`)**:
  1. Gõ toán tử ba ngôi kiểu C++ `return spent_minutes > 420 ? 0 : 420 - spent_minutes;` -> Hệ thống bắt `SyntaxError: invalid syntax` trong `8 ms`. Tuy nhiên hộp *Gợi ý đọc lỗi tiếng Việt* chỉ in câu mẫu chung cho mọi `SyntaxError` (*"Kiểm tra thiếu dấu hai chấm : cuối if/for/def, thiếu dấu ngoặc đóng ), hoặc dùng &&/||..."*), không nhận ra học viên đang dùng `? :` hay dấu `;` của C++.
  2. Gõ `if (spent_minutes > 420)` quên dấu `:` -> Python báo `SyntaxError: expected ':'` khớp trực tiếp với hộp gợi ý tiếng Việt, rất dễ tự sửa.
  3. Khi mở `Monaco Editor` và gõ câu lệnh nhiều dòng có `else:`, cơ chế tự động thụt lề của Monaco cộng dồn với khoảng trắng gõ tay tạo thành 8–20 dấu cách, gây lỗi `IndentationError: unexpected indent` (hộp gợi ý giải thích rõ Python không dùng `{ }` như C++ mà căn 4 dấu cách).
  4. **Thử cách giải hợp lệ khác**: Dù comment trong starter code và cả 3 gợi ý `L1`–`L3` đều hướng dẫn dùng `max(0, 420 - spent_minutes)`, khi tự viết bằng `if spent_minutes > 420: return 0` / `return 420 - spent_minutes` (và bỏ luôn type hints `: int -> int`), bộ chấm vẫn công nhận **ĐẠT `3/3 test case`**.
- **Ma sát học thuật & UX phát hiện tại `lesson-p00-01`**:
  - **[PED-01] Tung quá nhiều thuật ngữ chuyên sâu chưa giải thích ngay ở Bài 0**: Bảng phân loại môi trường thực thi liệt kê hàng loạt khái niệm nâng cao (`AMP fp16`, `MLP/CNN`, `Transfer Learning`, `CLIP`, `LoRA`, `FAISS/Milvus`, `Grounded RAG`, `Transformers/VLMs`, `WSL2 Ubuntu + GPU Toolkit`) không kèm chú thích ngắn, gây ngợp cho sinh viên chưa có nền AI/ML.
  - **[PED-02] Giải thích phép chia nguyên `//` chưa chặt & Bài tập 2 hỏi kiến thức chưa dạy**:
    - Dòng giải thích ví dụ viết: *"phép chia nguyên `//` (giống `/` giữa hai `int` trong C++)"* mà không mở ngoặc *(chỉ giống với số nguyên dương)* — dễ gieo ngộ nhận trước khi sang `lesson-p01-02` (nơi dạy `-5 // 2 == -3` khác `-5 / 2 == -2` của C++).
    - Toàn bộ lý thuyết và code mẫu của `lesson-p00-01` **chưa hề nhắc** phép chia `/` trong Python 3 luôn trả về `float`, nhưng Bài tập 2 (`PREDICT_OUTPUT`) lại hỏi kết quả của `minutes = 90; print(minutes / 60, minutes // 60)` (`1.5 1`). Sinh viên quen C++ `90 / 60 == 1` rất dễ đoán nhầm `1 1`.
    - Starter code Bài tập 1 dùng `def remaining_budget(spent_minutes: int) -> int:` khi chưa hề giới thiệu cú pháp chú thích kiểu (`: int`, `-> int`) của Python.
  - **[UI-04] Chỉ dẫn văn bản lệch với bố cục giao diện mới**: Bài viết ghi *"kiểm tra ngay phiên bản và phép tính đầu tiên trong **khung chạy code bên phải**"*, nhưng trên giao diện hiện tại khung chạy code nằm **xếp dọc ngay bên dưới** trong cột chính (cột bên phải là thẻ *Trạng thái & Mastery*).
  - **[UI-05] Thiếu nút "Bài tiếp theo / Học tiếp" ở cuối trang bài học**: Làm xong cả 2 bài tập và câu hỏi nhanh, cuộn xuống đáy trang chỉ thấy ô *Lưu ghi chú vào IndexedDB*, không có nút chuyển sang bước kế tiếp (`/onboarding` hoặc bài sau). Người học phải tự quay lại `Bảng điều khiển` ở thanh bên trái mới thấy nút `Học tiếp` đổi sang *Bài chẩn đoán đầu vào*.
  - **[MAS-01] Nhảy trạng thái `PRACTICED` khi mới đạt `1/2` bài tập**: Khi Bài tập 1 (viết code) vẫn đang trượt `0/3 test case` do `IndentationError`, chỉ cần trả lời đúng Bài tập 2 (trắc nghiệm dự đoán output) và bấm *Đánh dấu đã đọc* là thẻ trạng thái bên phải đã đổi thành **`Hiện tại: PRACTICED · Bài tập đạt: 1/2`**! Điều này mâu thuẫn với `LEARNER_GUIDE.md` (*"đã vượt qua toàn bộ bài tập bắt buộc"*), khiến người học tưởng đã hoàn thành phần thực hành dù bài code chính chưa chạy được.

### Bước 3 — Làm Bài Chẩn đoán Đầu vào (`/onboarding`)
- **Cách làm bài trung thực theo hồ sơ**:
  - Chọn mức phụ thuộc AI: *"Luôn bảo AI sinh code trước vì quên cú pháp Python"*.
  - Làm đúng `100%` Tư duy Logic C++ (`D1`: tìm tổng lớn nhất $O(N)$, truy vết vòng lặp `s = 14`, độ phức tạp $N(N-1)/2$) và `100%` Git/PowerShell (`D4`: vừa học từ `lesson-p00-01`).
  - Mắc lỗi tự nhiên ở Cú pháp Python (`D2: 0%` — tưởng `b = a` copy mảng như `std::vector`, tưởng `"python"[1:4]` lấy 4 ký tự như `substr(1, 4)` và `bool("False")` là `False`, quên bẫy `acc=[]`, chọn `d.find(k)` và `{}` theo thói quen `std::map`/`std::set` C++), sửa được lỗi `>= 0` thành `> 0` ở câu code `Q9` nhưng trượt câu `scores.sort()` do lúng túng cụm tiếng Anh `'not subscriptable'` (`D3: 67%`), quên nhân đạo hàm hàm hợp ở `Q15` (`4` thay vì `8`) và mắc bẫy tỷ lệ nền Bayes ở `Q16` (`D5: 50%`), chưa biết `StandardScaler` của `scikit-learn` (`D6: 67%`), chưa hiểu `BatchNorm`/`torch.no_grad()` (`D7: 50%`).
- **Điểm tốt**: Hệ thống chẩn đoán rất hợp lý, hiển thị thông báo rõ: *"Điểm logic C++ của bạn tốt (100%), nhưng điểm cú pháp/debug Python (0% / 67%) chưa đạt ngưỡng miễn học. Hệ thống vẫn xếp bạn bắt đầu từ Phase 1 Python Recovery để tránh hổng nền."*
- **Ma sát phát hiện tại `/onboarding` & Lịch học sau chẩn đoán**:
  - **[O-01] Bấm nộp bài ở cuối trang không tự động cuộn lên bảng kết quả**: Trang trải dài 21 câu hỏi; khi bấm `Nộp bài chẩn đoán & Lưu lộ trình` ở đáy Câu 21, bảng `Kết quả chẩn đoán đã lưu` xuất hiện ở tít đầu trang trong khi khung nhìn vẫn đứng yên ở Câu 21, tạo cảm giác bấm nút không có phản hồi nếu không tự cuộn ngược lên đầu.
  - **[O-02] Lộ thuật ngữ nội bộ trên tiêu đề & nút bấm**: Tiêu đề trang ghi *(7 Lĩnh vực · Không Exam Bypass từ C++)* và nút hành động ghi `Bắt đầu bài lesson-p01-01 ->` (dùng thẳng mã bài kỹ thuật thay vì tên bài tiếng Việt).
  - **[O-03] Đảo ngược thứ tự sư phạm trong `Kế hoạch tuần 1` sau chẩn đoán**: Quay lại `/dashboard`, danh sách `Kế hoạch tuần 1` (`400 / 420 phút`) chèn 3 mục bổ trợ nằm **phía trên** cả `lesson-p01-01` và `lesson-p01-02`:
    1. *Luyện tập bổ sung: Tham chiếu Python, Aliasing & Trace tay (45 phút)*
    2. *Luyện tập bổ sung: Slicing, Dict/Set & Debug không AI (45 phút)*
    3. *Luyện tập bổ sung: Giải mã 8 Traceback phổ biến bằng tay (40 phút)*
    4. *Việc tiếp theo: Biến, kiểu động & tham chiếu đối tượng (`lesson-p01-01`)*
    -> Hệ quả: Sinh viên chưa học biến, chuỗi hay từ điển (thậm chí bài *Chuỗi & Slicing `lesson-p01-05`* đã bị đẩy sang tuần sau do nhường chỗ 130 phút bổ trợ!) nhưng đầu danh sách Tuần 1 lại xếp bài luyện *Slicing, Dict/Set*, còn con trỏ `Việc tiếp theo` thì nhảy cóc qua 3 dòng đó xuống dòng thứ 6.
  - **[O-04] Một số phương án nhiễu (distractors) quá dễ loại trừ bằng mẹo**: Ở các câu 11, 14, 18, 19, 20, đáp án sai viết quá cực đoan (*"Xóa toàn bộ thư mục .git"*, *"bỏ qua bước validation"*), riêng câu 14 chỉ có đúng một đáp án mang kích thước nhân ma trận hợp lệ `(32x10)` nên người học chọn đúng luôn chiều `-∇L` mà không cần nhớ Gradient Descent.

### Bước 4 — Học & Thực hành `lesson-p01-01` và `lesson-p01-02` + Kiểm tra Lưu Tiến độ
- **Điểm sáng về sư phạm**:
  - `lesson-p01-01` (*Biến, kiểu động & tham chiếu đối tượng*) và `lesson-p01-02` (*Kiểu dữ liệu, ép kiểu & I/O*) giải thích cực kỳ trúng tâm lý dân C++: phép ẩn dụ "chiếc hộp cố định trên stack (C++) vs tờ giấy nhớ dán lên giỏ hàng trên heap (Python)", bảng so sánh `5 / 2` vs `5 // 2`, `-5 // 2 == -3` (làm tròn xuống âm vô cực), `int("3.5")` ném `ValueError`, và cái bẫy kinh điển `bool("False") == True`. Ngay sau khi làm sai ở bài chẩn đoán, đọc hai bài này thấy "à hóa ra hồi nãy mình sai vì thế!".
  - Bộ chấm bài tiếp tục chấp nhận mượt mà các **cách giải hợp lệ khác**:
    - `p01-01` Bài 2 (`add_tag_safely`): Tự viết vòng lặp `for item in tags: res.append(item)` tạo danh sách mới thay vì gọi `.copy()` -> **ĐẠT `3/3`**.
    - `p01-01` Bài 3 (`compare_refs`): Viết `if ... else: if ... else:` lồng nhau (không dùng `elif` và `is not`) -> **ĐẠT `3/3`**.
    - `p01-02` Bài 2 (`stdin` tính tổng giờ): Dùng cả `round(hours, 1)` lẫn định dạng `{hours:.1f}` -> đều **ĐẠT `2/2`**.
  - **Kiểm chứng lưu tiến độ (`IndexedDB`) & `Học tiếp`**: Tải lại trang (`F5` / `reload`) trên cả `/learn/lesson-p01-01` lẫn `/dashboard`, toàn bộ trạng thái `PRACTICED (3/3)`, số đếm `3 đã thực hành · 0 đạt Mastered`, cảnh báo `Rủi ro lệ thuộc AI: Cao` và mục `Học tiếp: Toán tử, is vs == & Điều kiện rẽ nhánh` (`lesson-p01-03`) được giữ nguyên vẹn 100%.
- **Các lỗi & ma sát nghiêm trọng phát hiện khi thực hành**:
  - **[PED-03] Bài tập `L5 · COLD_START` ở `lesson-p01-01` đòi cú pháp rẽ nhánh & toán tử logic của `lesson-p01-03` (nhảy bước tiên quyết)**: `lesson-p01-01` chưa dạy cú pháp hàm `def`, cũng chưa dạy `if / elif / else`, `and`, `is not` (nội dung này nằm ở `lesson-p01-03`!), nhưng Bài tập 3 (`compare_refs`) đã yêu cầu tự viết từ đầu hàm 3 nhánh. Khi sinh viên viết theo thói quen C++ `else if !(a is b) && a == b:`, trình chạy dừng ngay tại `else if` với lỗi `SyntaxError: expected ':'` và cả 3 tầng gợi ý `L1`–`L3` chỉ nhắc thứ tự so sánh `is` trước `==` chứ không hề nhắc rằng Python dùng từ khóa `elif`, `not`, `and` thay cho `else if`, `!`, `&&`.
  - **[UI-06] Lỗi hiển thị Font Ligature làm toán tử `==` trông hệt như một dấu `=` đơn**: Trong ảnh chụp `p1_03_lesson_p01_01_cpp_error_hints.png`, phông chữ monospace nối hai dấu bằng `==` thành một nét ngang liền (`a = b`, `dựa trên is và =`). Trong bài học đang rèn phân biệt phép gán `=`, so sánh giá trị `==` và đồng nhất `is`, việc `==` hiển thị y hệt một dấu `=` gây nhầm lẫn thị giác rất lớn.
  - **[PED-04 / BUG] Gợi ý `L4 · Mã giả` ở `lesson-p01-02` bị hỏng thành câu tiếng Việt vô nghĩa (`"biểu thức tương ứng"`), trong khi `L2` đã lộ thẳng code**:
    - Ở bài `format_accuracy` (`lesson-p01-02`), mới mở `L2 · Nhắc lại kiến thức` đã thấy ghi thẳng biểu thức cần điền: `Dùng int(s.strip()) và f-string {pct:.2f}%.`
    - Ngược lại, khi bấm tiếp `L4 · Mã giả`, màn hình hiện nguyên văn câu bị lỗi xử lý chuỗi tự động:
      > *"Mã giả khái niệm (Dùng **biểu thức tương ứng** giúp loại bỏ khoảng trắng và ép sang **biểu thức tương ứng**; dấu **biểu thức tương ứng** cho phép chia thực chính xác rồi **biểu thức tương ứng** làm tròn 2 chữ số thập phân): Bước 1: Kiểm tra điều kiện biên đầu vào... [4 bước văn mẫu chung chung]"*
    - Câu văn lặp 4 lần cụm *"biểu thức tương ứng"* hoàn toàn không đọc hiểu được và không giúp ích gì cho người học. Đồng thời dù đã mở tới `L4`, bài học vẫn lên trạng thái `PRACTICED` như bình thường.
  - **[FDB-01] Phản hồi khi sai logic (`AssertionError`) quá nghèo nàn và lộ khung thực thi nội bộ**:
    - Khi chạy code lỗi aliasing ở `lesson-p01-01` Bài 2, danh sách test chỉ báo `Không làm biến đổi list gốc — AssertionError: [trống] — TRƯỢT`, không cho biết đầu vào test là gì, mảng gốc bị biến đổi thành gì so với kỳ vọng.
    - Mọi Traceback đều in dòng nội bộ `File "<exec>", line 70, in _aiforge_execute` phía trên `<learner_code.py>`.
  - **[UI-07] Khung `Dữ liệu đầu vào Stdin` luôn hiển thị cả ở bài viết hàm không dùng `input()`**: Ở các bài viết hàm như `remaining_budget`, `add_tag_safely`, `compare_refs`, `format_accuracy`, bên dưới khung code luôn có ô lớn `Dữ liệu đầu vào Stdin (mỗi dòng cho một lần gọi input())` khiến sinh viên quen `cin` trong C++ bối rối không biết có cần tự đọc `input()` hay không.
  - **[MAS-02] Trạng thái `PRACTICED` bật sớm ngay khi còn bài tập chưa giải trên trang**: Ở `lesson-p01-01`, khi Bài tập 3 (`L5 · COLD_START`) đang lỗi `0/3 test case đạt`, thanh bên phải đã báo `Hiện tại: PRACTICED · Bài tập đạt: 2/3` mà trên giao diện không có nhãn nào phân biệt bài nào là *Bắt buộc* và bài nào là *Tự chọn/Mở rộng*.
  - **[PED-05] Bài `L5 · COLD_START` ở `lesson-p01-02` viết sẵn nửa lời giải & tài liệu tham khảo `~150p` gây hiểu lầm thời lượng**: Bài 2 của `lesson-p01-02` gắn nhãn `COLD_START` nhưng starter code đã viết sẵn 2 dòng khó nhất (`int(input().strip())`, `float(input().strip())`). Ngoài ra ở cuối `lesson-p01-01` ghi link *The Python Tutorial (Python Software Foundation · ~150p)* mà không ghi rõ là tài liệu tra cứu tùy chọn, dễ làm sinh viên lo vượt ngân sách 40 phút của bài.

---

## 3. Bảng Tổng hợp Phân loại Vấn đề từ Góc nhìn Người học

| Mã | Hạng mục | Mức độ | Mô tả ngắn gọn | Vị trí phát hiện |
|---|---|---|---|---|
| `USR-B-01` | Gợi ý (Hints) | **Cao** | Gợi ý `L4 · Mã giả` bị lỗi thay thế chuỗi tự động lặp cụm *"biểu thức tương ứng"* vô nghĩa + văn mẫu 4 bước rỗng; trong khi `L2` lộ thẳng biểu thức code cần điền | `/learn/lesson-p01-02` (Bài tập 1) |
| `USR-B-02` | Sư phạm / Thứ tự bài | **Cao** | Bài tập hỏi trước kiến thức chưa dạy: `p00-01` hỏi `/` ra `float` khi chỉ mới nói `//`; `p01-01` Bài 3 (`COLD_START`) đòi `def`, `elif`, `and`, `is not` của `lesson-p01-03`; dùng type hints `: int -> int` khi chưa giải thích | `/learn/lesson-p00-01`, `/learn/lesson-p01-01` |
| `USR-B-03` | Lộ trình cá nhân hóa | **Cao** | Sau chẩn đoán, `Kế hoạch tuần 1` chèn 3 bài *Luyện tập bổ sung (Aliasing, Slicing, Dict/Set)* nằm **trên** cả `lesson-p01-01` và đẩy bài *Chuỗi & Slicing* sang tuần sau | `/dashboard` (sau `/onboarding`) |
| `USR-B-04` | Giao diện / Hiển thị | **Trung bình - Cao** | Font ligature gộp toán tử `==` thành một gạch ngang liền nhìn giống dấu gán `=` ngay trong bài phân biệt `=`, `==` và `is` | `/learn/lesson-p01-01` (Code, Hints, Glossary) |
| `USR-B-05` | Phản hồi lỗi & Test | **Trung bình - Cao** | `AssertionError:` trống trơn (thiếu input / actual / expected); hộp giải thích lỗi tiếng Việt tĩnh nên không nhận diện lỗi C++ cụ thể (`?:`, `(int)x`, `else if`); lộ dòng `_aiforge_execute` | Khung thực hành các bài học |
| `USR-B-06` | Luồng học & Mastery UI | **Trung bình** | Không có nút *Bài tiếp theo / Học tiếp* ở cuối trang bài học; trạng thái `PRACTICED` bật sớm ở `1/2` (`p00-01`) và `2/3` (`p01-01`) không gắn nhãn bài bắt buộc vs tự chọn | `/learn/lesson-p00-01`, `/learn/lesson-p01-01` |
| `USR-B-07` | UX Chẩn đoán & Bàn học | **Trung bình** | Nộp bài ở Câu 21 `/onboarding` không tự cuộn lên bảng kết quả ở đầu trang; thanh `350 / 420 phút` tô đầy 83% trông giống thời gian đã học; lộ mã ID (`assess-diag-00`, `lesson-p01-01`) và chỉ dẫn cũ *"khung chạy code bên phải"* | `/dashboard`, `/onboarding`, `/learn/lesson-p00-01` |
| `USR-B-08` | Soạn thảo Code | **Thấp - Trung bình** | Ô `Stdin` luôn hiện ở cả bài viết hàm không dùng `input()`; Monaco auto-indent dễ làm lệch thụt lề khi gõ `else:`; Bài 0 tung quá nhiều thuật ngữ AI nâng cao chưa giải thích | `/learn/lesson-p00-01..p01-02` |

---

## 4. Trả lời Trung thực 8 Câu hỏi Độc lập của Người học (Baseline)

### Câu 1: Khi mới mở ứng dụng, tôi có biết ngay mình đang ở đâu, cần bấm vào đâu và học bài nào đầu tiên mà không bị lạc không?
- **Trả lời**: **Khá rõ lúc đầu (7.5/10), nhưng bị đứt mạch khi học xong từng bài.** Thẻ lớn **Học tiếp** trên `/dashboard` chỉ dẫn điểm xuất phát (`lesson-p00-01`) rất trực quan. Tuy nhiên có 3 chỗ làm khựng lại: (1) tên gọi chưa đồng nhất (`Bảng điều khiển` ở menu trái vs `Bàn học` ở tiêu đề lớn), (2) thanh `350 / 420 phút` tô xanh gần đầy làm tưởng đồng hồ bị lỗi đếm sẵn 350 phút, và (3) **cuối mỗi trang bài học không có nút "Bài tiếp theo"** nên học xong phải tự mò quay lại menu trái để bấm `Học tiếp`, còn lúc bấm nộp bài `/onboarding` ở câu 21 trang không tự cuộn lên bảng kết quả.

### Câu 2: Bài giảng tiếng Việt và giải thích thuật ngữ tiếng Anh có dễ hiểu với sinh viên biết C++ nhưng quên Python và yếu tiếng Anh không? Có chỗ nào nhảy bước hoặc dùng thuật ngữ chưa dạy không?
- **Trả lời**: **Phần cốt lõi của `p01-01` và `p01-02` viết rất dễ hiểu (8/10), nhưng Bài 0 và phần bài tập có hiện tượng nhảy bước (6/10).** Ẩn dụ hộp giá trị C++ vs nhãn dán Python, bảng đối chiếu `-5 // 2 == -3` và `bool("False") == True` cực kỳ sáng sủa cho sinh viên C++. Ngược lại, ngay Bài 0 đã ném ra hàng loạt thuật ngữ chưa giải thích (`AMP fp16`, `CLIP`, `LoRA`, `FAISS`, `Milvus`, `VLMs`, `SM-2`), code mẫu dùng type hints (`: int -> int`, `list[str]`) khi chưa dạy, Bài 0 chưa dạy `/` ra `float` đã hỏi trắc nghiệm `90 / 60`, và Bài 1 chưa dạy `def`, `elif`, `and`, `is not` (thuộc Bài 3) đã bắt viết hàm 3 nhánh từ đầu.

### Câu 3: Sau khi đọc lý thuyết và chạy ví dụ mẫu, tôi có tự viết được lời giải bài tập mà không muốn mở AI ngoài hay xem đáp án L6 không?
- **Trả lời**: **Tự làm được khoảng 75–80% ở các bài điền khuyết/sửa lỗi sát lý thuyết, nhưng dễ nảy sinh ý định hỏi AI ở bài `COLD_START` nhảy bước.** Với bài đã có lý thuyết khớp trực tiếp (`add_tag_safely`, `format_accuracy`, đọc `input()`), sinh viên C++ hoàn toàn tự làm được mà không cần AI. Nhưng ở bài `compare_refs` (`lesson-p01-01`), vì chưa được nhắc `else if` trong Python viết là `elif` và `&&` viết là `and`, khi gõ kiểu C++ bị báo lỗi ngay chữ `else if` mà mở gợi ý cũng không nhắc cú pháp, phản xạ tự nhiên của sinh viên phụ thuộc AI sẽ là muốn tab ra hỏi ChatGPT *"else if trong Python viết sao?"* (dù thực ra có thể lách bằng `else:` rồi `if:` lồng nhau).

### Câu 4: Khi tôi mắc lỗi kiểu C++ (quên `:`, sai thụt lề, `?:`, `(int)x`, `else if`), thông báo lỗi và thang gợi ý L1–L5 có thực sự giúp tự sửa mà không lộ đáp án không?
- **Trả lời**: **Chưa đạt kỳ vọng đồng đều (5/10) — đây là điểm cần nâng cấp mạnh nhất ở V3.**
  - Với lỗi thiếu dấu `:` và lỗi thụt lề `IndentationError`, lời nhắc tiếng Việt hỗ trợ tốt.
  - Nhưng với các lỗi thói quen C++ đặc trưng khác (`? :`, ép kiểu `(int)x`, `else if`), hộp *Gợi ý đọc lỗi tiếng Việt* chỉ lặp lại một câu tĩnh chung cho mọi `SyntaxError`.
  - Khi sai logic (`AssertionError`), hệ thống không hiện giá trị thực tế vs kỳ vọng của test case bị trượt.
  - Đặc biệt ở thang gợi ý: có bài `L2` đã lộ thẳng cú pháp cần điền (`int(s.strip())`, `{pct:.2f}%`), trong khi `L4 · Mã giả` lại bị hỏng chữ hàng loạt thành câu vô nghĩa *"Dùng biểu thức tương ứng giúp loại bỏ khoảng trắng và ép sang biểu thức tương ứng..."*.

### Câu 5: Khi tôi giải đúng bản chất bằng một cách viết hợp lệ khác, hệ thống có chấm Đạt công bằng không?
- **Trả lời**: **Rất công bằng (9/10) trên các bài đã thử.** Tôi đã chủ động thử 4 cách viết khác với gợi ý/khuôn mẫu: dùng `if/else` thay cho `max(0, ...)` (và bỏ type hints) ở `lesson-p00-01`, dùng vòng lặp `for` tự chép từng phần tử thay cho `.copy()` ở `lesson-p01-01` Bài 2, dùng `if/else` lồng nhau thay cho `elif` ở `lesson-p01-01` Bài 3, và dùng `round(hours, 1)` thay cho `:.1f` ở `lesson-p01-02` Bài 2. Tất cả đều chạy qua Pyodide theo hành vi đầu ra thật (không chấm khớp chuỗi mã nguồn cứng nhắc) và đạt tối đa test cases.

### Câu 6: Bố cục màn hình học tập hiện tại (Codex Workspace UX) có gọn gàng, dễ tập trung không, hay gây quá tải nhận thức?
- **Trả lời**: **Tổng thể thoáng và dịu mắt (7.5/10), nhưng còn vài chi tiết gây nhiễu trực tiếp lúc học code.** Điểm cộng lớn là màu sắc dễ chịu, tốc độ phản hồi cực nhanh, có thanh nhảy mục (*Mục tiêu / Lý thuyết & ví dụ / Thực hành / Ghi chú*) và hộp giải nghĩa thuật ngữ bên phải. Điểm trừ cần sửa: (1) font ligature biến `==` thành một nét ngang giống hệt `=`, (2) luôn hiện ô `Stdin` ở cả bài viết hàm không dùng `input()`, (3) lộ nhiều nhãn kỹ thuật nội bộ (`VIETNAMESE_AUTHORED`, `0 HUMAN_REVIEWED`, `assess-diag-00`, `lesson-p01-01`), và (4) câu chữ trong bài vẫn chỉ *"khung chạy code bên phải"* dù giao diện đã đổi sang xếp dọc.

### Câu 7: Thời gian ước tính trên bài học (35–45 phút/bài, ngân sách 420 phút/tuần) có sát thực tế với một sinh viên năm 3 không?
- **Trả lời**: **Khá sát cho từng bài đơn lẻ ở đầu Phase 1 (~25–35 phút thực tế cho bài đọc ngắn + 2–3 bài tập nhỏ), NHƯNG lịch Tuần 1 sau chẩn đoán (`400 / 420 phút`) có dấu hiệu chật và sắp xếp bất hợp lý.** Phần lý thuyết hiện tại khá cô đọng nên đọc nhanh, song khi cộng cả thời gian tự gõ code, vướng lỗi cú pháp C++, đọc hiểu lỗi và thêm 3 khối *Luyện tập bổ sung (130 phút)* chèn ngay lên đầu Tuần 1 trước cả bài học gốc, sinh viên rất dễ bị ngợp nếu làm tuần tự từ trên xuống dưới theo danh sách Tuần 1.

### Câu 8: Nút "Học tiếp", trạng thái hoàn thành và việc lưu giữ tiến độ sau khi reload trình duyệt có mượt mà, đáng tin cậy không?
- **Trả lời**: **Độ bền dữ liệu lưu cục bộ rất tốt (9/10), nhưng quy tắc hiển thị trạng thái `PRACTICED` và thứ tự danh sách cần làm rõ hơn (6.5/10).** Sau khi `reload` trình duyệt nhiều lần, toàn bộ điểm chẩn đoán, bài đã thực hành (`3 đã thực hành`) và con trỏ `Học tiếp` trên `/dashboard` đều giữ chính xác, không mất dữ liệu. Tuy nhiên cần khắc phục 2 điểm gây hiểu nhầm: (1) mới giải xong `1/2` bài (`p00-01`) hoặc `2/3` bài (`p01-01`) đã hiện `Hiện tại: PRACTICED` mà không ghi rõ bài nào bắt buộc/tự chọn, và (2) danh sách `Kế hoạch tuần 1` xếp 3 mục bổ trợ lên trước `lesson-p01-01` trong khi nút `Học tiếp` lại bỏ qua chúng để trỏ vào `lesson-p01-01`.
