# KỲ VỌNG & ĐIỂM NGHẼN TỪ GÓC NHÌN NGƯỜI HỌC MÔ PHỎNG — AI FORGE V2

> **Tuyên bố trung thực về vai trò (Simulated Learner Disclosure):**
> Tài liệu này được viết dưới góc nhìn **người học mô phỏng (`USER / user-learner`)** dựa trên hồ sơ năng lực đầu vào trong `MASTER_GOAL.md` và kết quả kiểm tra trực tiếp (read-only HTTP GET, không đăng nhập, không tạo tài khoản) nền tảng cũ `https://ai-engineering-from-scratch-plum.vercel.app/` ngày `2026-11-28`. Tài liệu **không** đại diện cho khảo sát thực nghiệm từ sinh viên thật ngoài đời.

---

## 1. Hồ sơ người học mô phỏng (Learner Profile)

- **Bối cảnh:** Sinh viên năm 3 ngành CNTT tại Việt Nam, GPA `3.36/4.0`.
- **Mục tiêu:** Theo hướng **Computer Vision (Thị giác máy tính)** và **nghiên cứu Machine Learning (ML) ở bậc đại học**, hướng tới cơ hội thực tập / phát triển năng lực tương ứng các lộ trình kỹ sư AI, VLM/Segmentation và nghiên cứu.
- **Nền tảng hiện có:**
  - Đã học **C++ cơ bản** (biến, rẽ nhánh, vòng lặp, hàm, mảng, tư duy giải thuật sơ khởi) và biết **Git cơ bản**.
  - **Đã quên cú pháp Python** (cần phục hồi có hệ thống, đặc biệt từ tư duy C++ sang Python/NumPy).
  - **Phụ thuộc quá mức vào code do AI sinh** (thói quen copy-paste code từ AI mà chưa tự đọc hiểu, chưa tự sửa lỗi hay tự cài đặt từ đầu).
  - **Tiếng Anh mức trung bình–yếu:** đọc tài liệu thuần tiếng Anh chậm, dễ kiệt sức khi vừa tra từ vựng vừa vật lộn với công thức/code; cần tiếng Việt chuẩn xác, tự nhiên nhưng giữ nguyên thuật ngữ tiếng Anh chuyên ngành kèm giải thích lần đầu.
- **Ràng buộc thực tế:**
  - Thời gian học cố định: **tối đa 7 giờ/tuần (= 420 phút/tuần)**, tương đương tối đa **84 giờ trong 12 tuần đầu**.
  - Phần cứng cá nhân: Laptop **Windows 11**, CPU Intel Core i9, GPU **NVIDIA RTX 4060 Laptop (8GB VRAM)**, **16GB RAM**, đã cài Python 3.13.2 và VS Code.

---

## 2. Phạm vi kiểm tra nền tảng cũ (Read-Only Inspection)

Ngày `2026-11-28`, người học mô phỏng đã kiểm tra trực tiếp ở chế độ chỉ đọc (`GET`, không đăng nhập, không gửi form) các trang sau trên `https://ai-engineering-from-scratch-plum.vercel.app`:

- Trang chủ `/` và danh mục `/course` (footer ghi `release.aifs.v1.b127165ab025.d72200dacc38 · commit b127165ab025`).
- Các trang phase: `phase.00`, `phase.01`, `phase.02`, `phase.03`, `phase.04`, `phase.11`, `phase.12`, `phase.19`.
- Các bài học đại diện: `lesson.00.01`, `lesson.00.06`, `lesson.01.01`, `lesson.01.04`, `lesson.02.02`, `lesson.04.01`, `lesson.04.02`, `lesson.11.01`, `lesson.12.01`, `lesson.19.01`.
- Trang đánh giá `/course/lessons/lesson.00.01/assessment` và trang bài code `/course/lessons/lesson.07.01/code/code.lesson.07.01.parallel-prefix-sum`.
- Tìm kiếm `/search?q=...` với các từ khóa `python`, `pytorch`, `segmentation`, `faiss`, `rag`, `cpp`, `dsa`.
- Kiểm tra phản hồi `GET` của `/login`, `/register`, `/code/history`.

---

## 3. Các điểm nghẽn cụ thể trên nền tảng cũ (Concrete Pain Points)

### P1. Khối lượng khổng lồ (1,054.5 giờ) & hoàn toàn thiếu kế hoạch 7 giờ/tuần
- Trang chủ hiển thị **20 phase / 503 bài học**. Tổng thời lượng ghi trên 20 thẻ tại `/course` là **1,054.5 giờ** (riêng `phase.19` Capstone Projects ghi **85 bài học / 620 giờ**; `phase.12` Multimodal AI ghi **65 giờ**; `phase.14` Agent Engineering ghi **42 giờ**).
- Với quỹ thời gian **7 giờ/tuần**, người mới học không biết nên bắt đầu từ đâu và sẽ mất khoảng **150 tuần (~3 năm)** nếu đi tuần tự toàn bộ danh mục.
- Nền tảng cũ **không có bài đánh giá đầu vào (Diagnostic)**, **không có lộ trình cốt lõi 12 tuần (84 giờ)** và **không có bộ lập lịch theo tuần `<= 420 phút/tuần`**.

### P2. Không có cầu nối C++ → Python & khởi đầu sai môi trường Windows 11
- Khi tìm `python` tại `/search?q=python`, chỉ ra **2 kết quả**: `lesson.00.06` (*Python Environments*) và `lesson.13.07` (*Building an MCP Server*). Tìm `dsa` trả về **0 kết quả**, `faiss` trả về **0 kết quả**, `cpp` chỉ trả về **1 kết quả**. Hoàn toàn **không có module phục hồi cú pháp Python** cho người đã học C++ nhưng quên Python.
- Ngay ở `lesson.00.01` (*Dev Environment*), bài học yêu cầu cài đặt cùng lúc **4 hệ sinh thái**: `Python 3.11+`, `Node.js 20+`, `Rust`, `Julia` (`uv, pnpm, cargo, juliaup`), hướng dẫn Windows bằng **WSL2** (`wsl --install -d Ubuntu-24.04`) và lệnh cài `uv` kiểu Unix (`curl -LsSf https://astral.sh/uv/install.sh | sh`, `source .venv/bin/activate`) thay vì PowerShell Windows bản địa. Với sinh viên đang dùng Windows 11 + Python 3.13.2 + VS Code, bước đầu tiên đã dễ gây rối và nản.
- `lesson.01.01` thậm chí còn ghi `Ngôn ngữ: Python, Julia` dù người học chỉ cần nắm vững Python/NumPy/PyTorch trước.

### P3. Mọi tính năng học chủ động đều bị khóa sau Đăng nhập & lỗi HTTP 503 Docker/PostgreSQL
- Mọi trang bài học đều gắn hai hộp khóa tiến độ:
  - *"Đăng nhập để lưu trạng thái bài học và tiếp tục trên thiết bị khác."*
  - *"Đăng nhập để xem mastery và lịch ôn của bạn."*
- Khi bấm mở `/course/lessons/lesson.00.01/assessment`, trang hiện thông báo lỗi màu đỏ: *"Không thể bắt đầu lúc này vì kho dữ liệu học viên đang tạm thời không khả dụng."* Người học chỉ xem được câu hỏi tĩnh, không làm bài, không chấm điểm và không ghi nhận mastery.
- Khi kiểm tra trang bài code hiếm hoi có liên kết từ `lesson.07.01` (`/course/lessons/lesson.07.01/code/code.lesson.07.01.parallel-prefix-sum`), hệ thống báo: *"Runner đang tắt. Hãy bật rõ ràng trong cấu hình cục bộ sau khi Docker Desktop đã sẵn sàng"* và nút *"Đăng nhập để chạy code"*, kèm ghi chú *"Bài code tách biệt với tiến độ, quiz và mastery"*.
- Khi thử `GET /login`, `/register`, `/code/history`, máy chủ đều trả về **HTTP 503**: *"Cơ sở dữ liệu local chưa sẵn sàng. Nội dung công khai vẫn có thể tiếp tục hoạt động. Hãy mở Docker Desktop, khởi động PostgreSQL local rồi thử lại."*
- **Hệ quả với người học:** Trên bản web công khai hiện tại, tiến độ học = 0, làm bài kiểm tra = không thể, chạy code = không thể, ôn tập ngắt quãng = không thể. Việc đòi Docker Desktop + PostgreSQL chỉ để lưu tiến độ cá nhân trên laptop 16GB RAM là rào cản vận hành rất nặng.

### P4. Không chạy được Python ngay trên trình duyệt & dễ khiến người học tiếp tục lệ thuộc AI
- Toàn bộ các trang đã kiểm tra (`/course`, `lesson.01.01`, `lesson.04.02`, và cả trang code `lesson.07.01`) đều có **0 thẻ `<script>`** — hoàn toàn là trang HTML tĩnh.
- Trong 6 bài mẫu được kiểm tra (`lesson.00.01`, `lesson.01.01`, `lesson.01.04`, `lesson.02.02`, `lesson.07.01`, `lesson.11.01`), chỉ có `lesson.07.01` gắn 1 bài code Python nhưng lại bị tắt runner; 5 bài còn lại đều ghi: *"Bài học này chưa có bài code Python được bật rõ ràng."*
- Code mẫu chỉ nằm trong thẻ `<details><summary>...</summary><pre><code>` để đọc thụ động hoặc bấm sang GitHub. Không có khung soạn thảo code, không có nút Run/Stop/Reset, không có test pass/fail tức thì, và không có bài tập gỡ lỗi (debug) từng bước.
- Đáng ngại hơn với người **đang muốn cai phụ thuộc AI**: cuối các bài như `lesson.01.01` hay `lesson.04.02` lại đính kèm mục `Artifact` chứa nguyên văn prompt/skill kiểu *"You are a linear algebra tutor..."* hoặc *"You are a CNN architect..."*. Thay vì ép người học tự viết từng hàm nhỏ từ gợi ý nhiều nấc, cách trình bày này vô tình khuyến khích copy prompt cho AI làm thay.

### P5. Trải nghiệm tiếng Việt nửa vời, tiếng Anh lẫn lộn & lỗi hiển thị thô
- Trang chủ `/` công khai tỷ lệ: **316/503 bài (62.8%)** là bản dịch máy (0 bản được người duyệt), **187/503 bài chưa dịch**. Với các bài chưa dịch như `lesson.19.01`, vùng `#lesson-content` trống hoàn toàn, chỉ hiện thông báo *"Bài học này chưa có bản dịch tiếng Việt hoàn chỉnh"* và tệp `main.py` tiếng Anh.
- Ngay trong trang `/course` và các trang phase (`phase.00`, `phase.01`, `phase.04`), toàn bộ tên phase và đoạn mô tả tóm tắt của phase/bài học vẫn để nguyên tiếng Anh (`Phase 4: Computer Vision — From pixels to understanding...`).
- Trong các bài đã dịch máy:
  - Toàn bộ câu hỏi đánh giá tại `lesson.00.01/assessment`, `lesson.01.04`, `lesson.04.02` vẫn **100% tiếng Anh** (*"Nội dung câu hỏi hiện bằng tiếng Anh vì chưa có bản dịch quiz tiếng Việt"*).
  - Mục **Bài tập tự báo cáo** trong `lesson.04.02` vừa **chưa dịch tiếng Việt** vừa **không render Markdown** — hiển thị nguyên ký tự thô như `**(Easy)** Given a 128x128 grayscale input and a stack of \`[Conv3x3(...)]\`...`, dù phần `Bài tập` ở phía trên của chính trang đó đã dịch tiếng Việt.
  - Phần **Ràng buộc công khai** ở trang code `lesson.07.01` vẫn là tiếng Anh (*"The input contains at most 1,024 integers..."*).
  - Không có chú giải thuật ngữ bật nhanh (glossary tooltip) khi người học vấp từ như `stride`, `receptive field`, `im2col`, `standardize`.

### P6. Thiếu trực quan toán/sơ đồ, tìm kiếm quá yếu & lộ thông báo kỹ thuật nội bộ
- **Sơ đồ Mermaid bị hiển thị thành code chữ:** Trong `lesson.00.01`, `lesson.00.06`, `lesson.01.01`, `lesson.04.01`, các sơ đồ `<code class="language-mermaid">` chỉ in ra nguyên mã nguồn Mermaid dạng `<pre><code>` thay vì vẽ sơ đồ trực quan.
- **Không có KaTeX & không có Lab mô phỏng tương tác:** `lesson.01.04` (*Giải tích cho học máy*) không tải KaTeX/MathJax; các công thức vẫn là ASCII thô như `H[i][j] = d^2f / (dx_i * dx_j)` hoặc ma trận kẻ bằng dấu `|`. Không có thanh trượt thử learning rate, kích thước kernel/padding/stride hay gradient descent trực quan.
- **Tìm kiếm chỉ khớp tiêu đề / stable ID:** Trang `/search` thông báo *"Tìm kiếm không tải thân bài học xuống trình duyệt"*. Do đó khi người học tìm `python` chỉ ra 2 bài, `pytorch` ra 1 bài, `faiss` ra 0 bài, `dsa` ra 0 bài — không thể tra lại chỗ nào giải thích `dot product`, `broadcasting`, `loss` hay `backprop` trong nội dung bài.
- **Điều kiện tiên quyết chỉ là text tĩnh:** Ví dụ `lesson.04.01` ghi *"Điều kiện tiên quyết: Giai đoạn 1, Bài 12 (Phép toán tensor); Giai đoạn 3, Bài 11 (Nhập môn PyTorch)"* nhưng không có liên kết bấm sang bài trước, không có sơ đồ DAG phụ thuộc rõ ràng.
- **Lộ cảnh báo nội bộ cho lập trình viên:** Mục *Kiểm định nội dung* ở cuối mỗi bài in thẳng các đường dẫn JSON/Markdown nội bộ và lỗi hợp đồng kỹ thuật (*"Bộ câu hỏi nguồn chưa theo hợp đồng 6 câu (1 pre / 3 check / 2 post)"*, `translations/vi/lesson.01.01.json`), khiến người mới học cảm thấy nền tảng còn dang dở và bị phân tâm.

---

## 4. Kỳ vọng cụ thể cho AI Forge V2 (Concrete Expectations for V2)

Để phù hợp thực sự với sinh viên năm 3 CNTT tại Việt Nam (nền C++, quên Python, yếu tiếng Anh, muốn cai phụ thuộc AI, chỉ có 7 giờ/tuần, dùng Windows 11 + RTX 4060 8GB/16GB RAM), **AI Forge V2** cần đáp ứng rõ ràng 8 kỳ vọng kiểm chứng được sau:

1. **Local-first 100% — Học ngay không cần đăng nhập, Docker hay PostgreSQL:**
   - Mở `http://127.0.0.1:3000` là bắt đầu đánh giá đầu vào, học bài, chạy code, làm quiz và lưu tiến độ ngay vào trình duyệt (IndexedDB).
   - Có nút **Xuất / Nhập JSON** để sao lưu và khôi phục dữ liệu học tập an toàn, kèm hộp thoại xác nhận rõ ràng trước khi reset.
2. **Lộ trình đầu vào thông minh & cam kết ngân sách `<= 420 phút/tuần`:**
   - Có **Diagnostic đầu vào** kiểm tra thực chất kiến thức C++ → Python, Toán nền tảng, tư duy ML/CV và thói quen đọc-gỡ lỗi code.
   - Sinh ra **kế hoạch học 12 tuần đầu (`<= 420 phút/tuần`, tổng `<= 84 giờ`)** đi từ Phục hồi Python → Dữ liệu/Kỹ thuật → Toán → ML cổ điển → Deep Learning (PyTorch) → Computer Vision cốt lõi, đồng thời có bản đồ DAG cho phép bấm trực tiếp vào bài tiên quyết.
3. **Cầu nối C++ → Python chuyên biệt cho người quên cú pháp:**
   - Giải thích cú pháp Python bằng đối chiếu trực diện với C++ (vòng lặp `for` vs range/enumerate, `std::vector` vs `list`, `std::unordered_map` vs `dict`, con trỏ/tham chiếu vs tham chiếu đối tượng Python, kiểu tĩnh vs kiểu động, và tư duy vector hóa NumPy thay thế vòng lặp lồng nhau).
   - Lộ trình bài tập Python tăng dần từ bài 5–15 phút để lấy lại cảm giác gõ tay trước khi đụng vào PyTorch/CV.
4. **Trình chạy Python trong trình duyệt (Pyodide Web Worker) an toàn & trung thực phần cứng:**
   - Mọi bài học Python cơ bản, Toán, NumPy/DSA phải có khung code tương tác ngay trong IDE: **Run**, **Stop** (dừng được vòng lặp vô hạn bằng cách chấm dứt và khởi tạo lại Worker), **Reset**, hỗ trợ `input()`, giới hạn timeout (`5s`), chạy bộ test mẫu + test ẩn ngay trong trình duyệt.
   - Ghi nhãn trung thực ranh giới: bài nào chạy được trực tiếp bằng Pyodide trong trình duyệt vs bài nào (như PyTorch CUDA / huấn luyện CNN / Fine-tuning / RAG thực tế trên RTX 4060 8GB) chạy bằng script Python 3.13 cục bộ trên Windows PowerShell với `.venv`, tránh hướng dẫn kiểu WSL2/macOS gây lỗi vặt.
5. **Cơ chế chống phụ thuộc AI (Anti-AI-Dependency Learning Loop):**
   - Không đưa prompt làm hộ bài hay quẳng nguyên file lời giải trước mặt người học.
   - Hỗ trợ đa dạng bài luyện (trắc nghiệm hiểu bản chất, dự đoán output bằng tay, điền phần thiếu, tìm & sửa bug, viết hàm từ đầu, kiểm thử biên) kèm **thang gợi ý 6 cấp độ** (gợi ý tư duy → công thức/hình học → khung sườn → ca biên → giải thích lỗi hay gặp → lời giải đối chiếu) để người học tự gỡ từng bước trước khi xem đáp án.
6. **Hiển thị tiếng Việt hoàn chỉnh, KaTeX sắc nét & sơ đồ/Lab tương tác thật:**
   - Toàn bộ giao diện, bài giảng, bài tập, câu hỏi đánh giá, thông báo lỗi đều dùng **tiếng Việt rõ ràng**, giữ thuật ngữ tiếng Anh kèm chú giải ngay lần đầu và **Glossary tooltip** tra cứu nhanh trong khi đọc.
   - Công thức Toán render bằng KaTeX sạch đẹp; các sơ đồ kiến trúc/luồng dữ liệu hiển thị trực quan (không xuất lộ raw Mermaid text hay raw `**markdown**`); có **AI Labs tương tác** (như trượt learning rate, phép biến đổi ma trận, kernel tích chập 2D, cosine similarity) giúp hiểu bản chất trực tiếp.
   - Tuyệt đối không lộ cảnh báo pipeline nội bộ của dev ra màn hình học tập chính.
7. **Mastery nghiêm túc, Ôn tập ngắt quãng & Tìm kiếm toàn văn:**
   - Đọc lướt hết trang không được tự động tính là "đã thành thạo"; trạng thái Mastery phải dựa trên kết quả làm bài/kiểm tra thực chất (có Chế độ Thi / Exam Mode không gợi ý) và tự lên lịch **Spaced Repetition** cho phần hay quên.
   - Thanh tìm kiếm toàn văn (Full-text search) tìm được từ khóa nằm bên trong nội dung bài học, thuật ngữ và bài tập (ví dụ gõ `python`, `dot product`, `im2col`, `faiss`, `segmentation` đều trả về đúng bài liên quan).
8. **Gắn trực tiếp học tập với Computer Vision, Nghiên cứu ĐH & Mục tiêu nghề nghiệp thực tế:**
   - Trong không gian Project Studio và Career Center, thấy rõ bài học / mini-project / portfolio project hiện tại (Image Classifier, Visual Search Engine, Grounded RAG System) đóng góp kỹ năng nào vào mục tiêu FPT AI Engineer Intern, NVIDIA TAO Multi-Modal/Segmentation, hay nghiên cứu ML/CV đại học (cùng extension nghiên cứu & phân tích lỗi trung thực trên RTX 4060 8GB).

---

## 5. Checklist kiểm chứng của người học cho Milestone 2 (M2 Browser Vertical Slice Preview)

Khi M2 browser vertical slice sẵn sàng, `user-learner` sẽ tự đóng vai sinh viên trên trình duyệt thật để kiểm tra ít nhất các điểm sống còn sau:
- [ ] Vào thẳng ứng dụng ở `http://127.0.0.1:3000` mà **không gặp màn hình đăng nhập hay lỗi 503 Docker/PostgreSQL**.
- [ ] Giao diện đọc mượt bằng tiếng Việt, chuyển sáng/tối không chói mắt, đọc được **3 cửa sổ** (Mục lục / Nội dung + KaTeX + Glossary / Code + Ghi chú + Gợi ý) không rối mắt.
- [ ] Làm được **Diagnostic đầu vào** và thấy lịch học tuần `<= 420 phút/tuần` phản ánh đúng người mất gốc Python nhưng biết C++.
- [ ] Gõ và **Chạy Python** trực tiếp trong trình duyệt (bao gồm thử `input()`, thử dừng vòng lặp vô hạn bằng nút **Stop**, thử **Reset**), và kiểm tra **6 cấp độ gợi ý**.
- [ ] Làm **bài đánh giá (Assessment)**, nhận kết quả chấm điểm ngay, kiểm tra **Mastery** và **Spaced Repetition** cập nhật đúng.
- [ ] Bấm **F5 tải lại trang** + thử **Xuất / Nhập JSON** để chắc chắn công sức học tập không bị mất.
