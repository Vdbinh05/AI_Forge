# BẮT ĐẦU TẠI ĐÂY — AI Forge V2 (`START_HERE.md`)

Chào buổi sáng! Đây là bản bàn giao trung thực, đầy đủ bằng chứng kiểm chứng cho **AI Forge V2** — nền tảng **Learning IDE** học AI/ML/Computer Vision cá nhân hóa chạy hoàn toàn tại máy cá nhân (**Local-first**, lưu bằng IndexedDB của trình duyệt, không cần tài khoản hay server ngoài), thiết kế riêng cho sinh viên IT năm 3 tại Việt Nam (GPA `3.36/4.0`, có nền tảng C++, quên cú pháp Python, muốn cai lệ thuộc AI sinh code hộ, mục tiêu 3 lộ trình **FPT AI Engineer Intern**, **NVIDIA AI Research Intern — TAO Multi-Modal**, và **Qualcomm AI Research Residency** với quỹ thời gian cố định **7 giờ/tuần = 420 phút/tuần**).

> **Minh bạch quan trọng về kiểm duyệt nội dung (`0 HUMAN_REVIEWED`):**
> - Toàn bộ học liệu lõi (`125` bài học, `258` bài tập, `14` bài kiểm tra đánh giá, `153` thẻ thuật ngữ, `14` bài đọc tiếng Anh) do đội ngũ AI biên soạn/kiểm tra kỹ thuật (`VIETNAMESE_AUTHORED` / `AI_TECHNICALLY_REVIEWED`), **chưa có giảng viên hoặc kỹ sư con người duyệt (`0 HUMAN_REVIEWED`)**.
> - Kết quả thẩm định học thuật `APPROVED (90.5 / 100)` từ `professor-audit` là **đánh giá độc lập mô phỏng bằng AI**, **không** thay thế bằng cấp đại học hay bảo đảm tuyển dụng tại FPT, NVIDIA, Qualcomm.

---

## 1. Những gì đã được xây dựng thực tế

- **Ứng dụng Web Learning IDE hoàn chỉnh (`14` nhóm route Next.js `16.4.6` / React `19.3.1` / TypeScript / Tailwind v4):**
  - `/onboarding`: Bài **Chẩn đoán đầu vào** `21` câu hỏi trên `7` miền năng lực (`assess-diag-00`) **không cho nhảy cóc Python** chỉ vì biết C++. Nếu bạn đạt `>= 85%` cả phần cú pháp Python (`D2`) lẫn tự gỡ lỗi (`D3`), lộ trình `QUICK_REVIEW` bỏ qua `lesson-p01-01..08` và bắt đầu thẳng tại `lesson-p01-09` (vẫn giữ phần bẫy aliasing/mutable default & Mini-Project 1).
  - `/dashboard`: Tổng quan trạng thái học tập thực tế đọc từ IndexedDB (`Dexie v2`), điều hướng CTA chính trực tiếp từ `schedule.nextRecommendedRefId` và hiển thị thẻ ôn tập đến hạn.
  - `/roadmap`: Bộ lập lịch thích nghi **60–420 phút/tuần** trên `22` tuần (`W01–W12 = 4,720 phút = 78.67 giờ <= 84 giờ`; tổng `22` tuần = `8,515 phút`), luôn giữ quỹ ôn tập (`reviewMinutes >= 25` khi ngân sách `>= 120m`) và tự lùi nội dung phụ/tăng cường mà không vượt trần tuần.
  - `/learn` & `/learn/[lessonId]`: `125` bài học lõi theo cấu trúc sư phạm 27 trường, công thức toán KaTeX, đối chiếu C++ sang Python, gắn nhãn nguồn & trạng thái kiểm duyệt rõ ràng trên từng trang bài học.
  - `/practice`, `/practice/[exerciseId]`, `/playground`: `258` bài tập phân tầng `L1–L5`, **Thang gợi ý 6 cấp (`L1–L6`)** (L4 là mã giả khái niệm tiếng Việt, L5 là khung có chỗ trống `___`, L6 mới mở lời giải đối chiếu và gắn cờ `usedSolutionReveal = true` để chặn đạt `MASTERED` nếu chưa tự làm lại sạch).
  - **2 cơ chế chạy & kiểm chứng code Python trung thực:**
    - `PYODIDE_BROWSER`: Chạy Python `3.13` / `numpy` / `sqlite3` ngay trong **Web Worker** cục bộ (`/pyodide/`, `Pyodide 0.29.5`), có watchdog ngắt vòng lặp vô hạn sau `5 giây` + nút **Dừng**, chặn module nguy hiểm/mạng (`js`, `pyodide`, `pyodide_js`, `urllib`, `http`, `socket`, `ssl`, `fetch`, `XHR`, `WebSocket`).
    - `LOCAL_RTX4060_GPU` / `LOCAL_PYTHON_CPU`: Cố ý khóa nút chạy trình duyệt để trung thực phần cứng; người học viết file `.py` chạy qua CLI `npm.cmd run verify:exercise -- <id> <file.py>` để nhận biên lai xác thực `AIFORGE-RECEIPT-V1` và dán vào IDE mở khóa `PRACTICED` -> `MASTERED`.
  - `/assessments` & `/assessments/[assessmentId]`: `14` bài đánh giá (`1` chẩn đoán + `13` Cổng thông thạo `MASTERY_GATE`) có Chế độ Thi khóa gợi ý. Mọi `MASTERY_GATE` **bắt buộc vượt qua toàn bộ câu lập trình `CODE_DEBUG`** cùng điểm tổng `>= 80%` và phần tự phản biện `RUBRIC_SELF_REVIEW` đạt độ dài/từ khóa thực chất.
  - `/labs` & `/labs/[labId]`: `15` **AI Labs tương tác thuần TypeScript** (`<LabVisualizerSvg role="img" />`) có công thức toán học thật (bao gồm Ridge Polynomial `Lab 6`, Conv2D padding/stride `Lab 9`, Box IoU/Dice `Lab 15`), gắn nhãn minh bạch là **mô phỏng toán học trình duyệt**, liên kết chính xác `15/15` tới bài học tương ứng.
  - `/projects` & `/projects/[projectId]`: **Project Studio** gồm `5` Mini-Projects (`mini-01..05`), `3` **Portfolio Projects** (`project-1-image-classifier`, `project-2-visual-search`, `project-3-rag-system`), và `1` **Research Extension** (`research-extension` kèm `run_ablation.py` & `research_eval.py`). Mỗi dự án tách biệt `starter/` (chứa TODO cố ý fail) và `reference/` (pass unit test), yêu cầu hoàn tất đủ mốc **VÀ** dán kết quả `unittest` hợp lệ (`Ran <n> tests ... OK`) mới cho đánh dấu hoàn thành.
  - `/career`, `/english`, `/notes`, `/resources`, `/settings`: Trung tâm nghề nghiệp FPT/NVIDIA/Qualcomm với nhãn kiểm chứng (`VERIFIED_MANDATORY`, `HISTORICAL`, `INFERRED_PREPARATION`, `UNKNOWN_UNVERIFIED`), `14` bài đọc tiếng Anh + `153` thẻ thuật ngữ, hàng đợi ôn tập giãn cách SM-2, thư viện `36` nguồn gốc bên ngoài + kho `542` bài tham khảo tiếng Anh tải lười (`content/imported/`), và sao lưu/khôi phục JSON (`<= 10 MB`).

---

## 2. Cách khởi chạy ứng dụng ngay sáng nay (Windows 11 / PowerShell)

> **Lưu ý PowerShell:** Dùng dấu `;` thay cho `&&` khi nối nhiều lệnh trong PowerShell.

**Cách 1 (Đang chạy sẵn hoặc 1 cú nhấp đúp):**
- Mở trình duyệt vào trực tiếp: **`http://127.0.0.1:3000`** *(máy chủ production `npm.cmd run start` đã được khởi động và kiểm chứng sống cuối phiên)*.
- Khi muốn tự bật lại sau này: nhấp đúp tệp [`start-ai-forge.bat`](file:///d:/Code%20Web/StudyAI/start-ai-forge.bat) ở thư mục gốc.

**Cách 2 (Chạy thủ công từ PowerShell tại `d:\Code Web\StudyAI`):**
```powershell
npm.cmd run sync:assets
npm.cmd run start
# Hoặc nếu bạn mới chỉnh sửa mã nguồn và cần build lại:
npm.cmd run build; if ($LASTEXITCODE -eq 0) { npm.cmd run start }
```

**Chế độ phát triển (Dev mode) nếu bạn muốn sửa code giao diện:**
```powershell
npm.cmd run dev
```

---

## 3. Bạn nên bắt đầu học từ đâu?

1. Mở [`http://127.0.0.1:3000/onboarding`](http://127.0.0.1:3000/onboarding) và làm trọn vẹn **Bài chẩn đoán đầu vào 21 câu (`assess-diag-00`)**, tự viết code Python cho câu `diag-d3-2` trong khung Pyodide.
2. Vào [`/roadmap`](http://127.0.0.1:3000/roadmap) xem kế hoạch **Tuần 1 (`<= 420 phút`)** đã cá nhân hóa theo kết quả chẩn đoán (và kiểm tra nút gợi ý kế tiếp ngay trên [`/dashboard`](http://127.0.0.1:3000/dashboard)).
3. Bắt đầu ngay **Phase 1 — Phục hồi Python cho người học từ C++**:
   - Nếu mới bắt đầu lại: mở [`/learn/lesson-p01-01`](http://127.0.0.1:3000/learn/lesson-p01-01) (*Tài liệu học tập phục hồi cú pháp, biến & phép chia âm Python vs C++*).
   - Nếu kết quả chẩn đoán vào nhánh `QUICK_REVIEW`: hệ thống dẫn thẳng tới `lesson-p01-09` (*Mutable default traps & Python idioms*).
4. Làm đủ bài tập liên kết không mở lời giải `L6` để chuyển bài từ `LEARNING` -> `PRACTICED`, rồi vượt qua `assess-p01-mastery` để mở khóa trạng thái **`MASTERED`**.
5. Đọc thêm [`LEARNER_GUIDE.md`](file:///d:/Code%20Web/StudyAI/LEARNER_GUIDE.md) và [`WINDOWS_SETUP.md`](file:///d:/Code%20Web/StudyAI/WINDOWS_SETUP.md) bất kỳ lúc nào.

---

## 4. Trạng thái các Milestone & Quyết định thiết kế quan trọng

| Milestone | Trạng thái | Ghi chú & Checkpoint Git |
|---|---|---|
| Milestone 0 (Khởi tạo repo, rule, 5 UI skills) | **HOÀN THÀNH (`VERIFIED`)** | `eceb48f` |
| Milestone 1 (Audit web cũ, upstream MIT import, 36 nguồn, Career Matrix, DAG 125 bài) | **HOÀN THÀNH (`VERIFIED` + `PROFESSOR APPROVED`)** | `4eeedb8` |
| Milestone 2 (IDE 14 routes, Dexie, Pyodide Worker, Planner, 19-step vertical slice) | **HOÀN THÀNH (`VERIFIED` + `USER CHECKED`)** | `3931774` |
| Milestone 3 (125 bài học, 258 bài tập, 14 bài đánh giá, 153 thuật ngữ, 14 bài đọc) | **HOÀN THÀNH (`VERIFIED` + `PROFESSOR APPROVED`)** | `51333fd` |
| Milestone 4 (Project Studio 9 dự án, 15 AI Labs, Career Center) | **HOÀN THÀNH (`VERIFIED`)** | `07b0dda` |
| Milestone 5 (Đóng băng tính năng, hardening, kiểm thử 28 luồng, UX review) | **HOÀN THÀNH (`VERIFIED`)** | `ca57dee` |
| Milestone 6 (Thẩm định fresh-context 2 vòng, tài liệu release 6.5/6.6, kiểm chứng live) | **HOÀN THÀNH (`VERIFIED` + `PROFESSOR APPROVED`)** | Commit release cuối `main` |

**Không có Milestone nào bị bỏ dở.** Các quyết định kiến trúc cốt lõi:
- **Local-first hoàn toàn (Dexie IndexedDB + JSON Export/Import):** Loại bỏ lỗi HTTP `503` của nền tảng cũ, bảo vệ dữ liệu trên máy cá nhân, nhưng người học cần tự sao lưu JSON tại `/settings` định kỳ.
- **Tách sạch Core (`content/lessons/`) khỏi Kho gốc (`content/imported/`):** Chỉ 125 bài tiếng Việt nằm trong lộ trình `84 giờ` ban đầu; `542` bài `ORIGINAL_ENGLISH` từ upstream `rohitg00/ai-engineering-from-scratch` (`MIT`, commit `f5c9b4ac005ef93cc2200b565387f658660859e9`, đã loại bỏ thư mục `manuals/` chứa điều khoản Docker độc quyền) chỉ tải lười ở `/resources`.
- **Chống học vẹt & gian lận:** Tắt AI mentor sinh code tự do (`AI_FORGE_AI_MENTOR_ENABLED=false`), khóa L6 và giải thích trắc nghiệm sai sau cờ `usedSolutionReveal`, ép `CODE_DEBUG` làm điều kiện bắt buộc tại mọi `MASTERY_GATE`, và yêu cầu `Ran ... tests ... OK` + `doneCount === milestones.length` tại Project Studio.

---

## 5. Thống kê nội dung, bài tập, kiểm thử & Kết quả thẩm định

### Thống kê học liệu thực tế (xác minh bởi `npm run validate:content`)
- **Bài học cốt lõi:** `125` bài across `14` phases & `25` modules (`4` `VIETNAMESE_AUTHORED`, `121` `AI_TECHNICALLY_REVIEWED`, **`0 HUMAN_REVIEWED`**).
- **Kho tham khảo gốc (tải lười):** `542` bài (`ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT`).
- **Bài tập:** `258` bài (`56` `VIETNAMESE_AUTHORED`, `202` `AI_TECHNICALLY_REVIEWED`, **`0 HUMAN_REVIEWED`**): `164` bài code (`138` chạy Pyodide trình duyệt, `26` `LOCAL_RTX4060_GPU` xác nhận qua CLI `verify:exercise`; **`164/164` bài có `negativeMutants`**, tổng `173` mutant đã chạy thực tế) + `94` bài khái niệm/MCQ/`PREDICT_OUTPUT`.
- **Đánh giá:** `14` bài (`1` Chẩn đoán 21 câu + `13` Cổng thông thạo `MASTERY_GATE`, tổng `102` câu hỏi, `15/15` `CODE_DEBUG` kiểm chứng starter fail / reference pass).
- **Thành phần bổ trợ:** `153` thẻ thuật ngữ, `14` bài đọc tiếng Anh Track B (`28` câu hỏi), `15` AI Labs, `9` dự án (`mini-01..05`, `project-1..3`, `research-extension`), `36` nguồn gốc (`36/36` HTTP `200`).
- **Lịch học:** `22` tuần (`4,720 phút = 78.67 giờ <= 84 giờ` cho 12 tuần đầu; `8,515 phút` toàn chương trình; mọi tuần `<= 420 phút`).

### Kết quả kiểm thử sau lần sửa cuối ([`FINAL_TEST_REPORT.md`](file:///d:/Code%20Web/StudyAI/docs/overnight/FINAL_TEST_REPORT.md))
- `npm.cmd run verify:all` → **Exit `0`**:
  - `typecheck`: `0` lỗi (`1.8s`)
  - `lint`: `0` lỗi (`6.3s`)
  - `validate:content`: `0` lỗi (`0.4s`)
  - `verify:examples` (System Python `3.13.2`): `0` lỗi (`6.7s`, kiểm tra 164 starter + 173 mutants + 15 assessment `CODE_DEBUG`)
  - `verify:projects`: **`9/9` `reference` PASS** (`57` unit tests, `4` skip do thiếu thư viện tùy chọn ngoài máy, **không che giấu**) & **`9/9` `starter` FAIL** đúng thiết kế (`15.1s`)
  - `test:unit` (Vitest): **`8` tệp, `43/43` test PASS, `0` fail, `0` skip** (`10.7s`)
  - `build` (Next.js `16.4.6`): **`11/11` route groups build sạch** (`11.4s`), static chunk lớn nhất = **`420.9 KB`** (`< 500 KB`)
  - `test:e2e` (Playwright Chromium): **`10/10` specs PASS** (`92.0s`, `0` console/page errors)
- `npm.cmd run verify:sources`: **`36/36` URL HTTP `200`** (`0` lỗi).
- `.venv\Scripts\python.exe scripts\check-examples\verify.py`: **Exit `0`** (tính tương thích stdlib trong `.venv`).

### Phán quyết thẩm định học thuật độc lập ([`FINAL_ACADEMIC_VERDICT.md`](file:///d:/Code%20Web/StudyAI/docs/overnight/FINAL_ACADEMIC_VERDICT.md))
- **Vòng 1 (Initial):** `76.5 / 100` (`REVISION_REQUIRED` — phát hiện `AUD-01..AUD-10`).
- **Vòng 2 (Sau sửa toàn bộ `AUD-01..10` & tài liệu 6.5):** **`90.5 / 100` — `APPROVED`** (`>= 90/100`, tất cả `8/8` nhóm tiêu chí đạt `>= 85.0% >= 80%`, `0` lỗi nghiêm trọng chưa xử lý):
  - Tính đúng đắn khoa học: `19.5 / 20` (`97.5%`)
  - Trình tự & điều kiện tiên quyết: `13.5 / 15` (`90.0%`)
  - Độ rõ ràng sư phạm: `14.0 / 15` (`93.3%`)
  - Chất lượng thực hành: `13.0 / 15` (`86.7%`)
  - Độ tin cậy đánh giá: `9.0 / 10` (`90.0%`)
  - Mức độ khớp mục tiêu nghề nghiệp: `8.5 / 10` (`85.0%`)
  - Chất lượng dự án & nghiên cứu: `8.5 / 10` (`85.0%`)
  - Nguồn & bản quyền: `4.5 / 5` (`90.0%`)

---

## 6. Hạn chế đã biết (Lỗi còn lại, Bảo mật, Phần cứng, Dịch vụ ngoài, Cần người duyệt)

- **Lỗi còn lại (`BUGS.md`):** **`0` lỗi Critical / High**. Có `1` mục backlog nhẹ không chặn phát hành (`AUD-11`, mức `LOW`): còn `14` gợi ý `L4` ở Phase 0–2 chứa biểu thức Python ngắn/mẫu câu lặp, và khóa HMAC kiểm tra biên lai cục bộ nằm phía client.
- **Giới hạn bảo mật:** Đây là IDE cục bộ đơn người dùng không có backend xác thực từ xa. Pyodide worker và trình sanitize Markdown chặn mạng/XSS tốt trên trình duyệt, nhưng vì `LOCAL_RECEIPT_HMAC_KEY` nằm trong bundle JS để xác minh ngoại tuyến (`src/lib/code-runner/localReceipt.ts:7`) và Project Studio kiểm tra log `Ran <n> tests ... OK`, tính trung thực của bài tập GPU/Project vẫn dựa vào kỷ luật tự học của bạn.
- **Giới hạn phần cứng & gói Python (`RTX 4060 8GB` / `16GB RAM`):**
  - Môi trường `.venv` mới chỉ cài công cụ nền (`pip 24.3.1`); System Python hiện có `numpy 2.5.0`, `torch 2.14.0+cpu`, `torchvision 0.29.0+cpu`. Vì thiếu `scikit-learn`, `faiss-cpu`, `fastapi`, `open-clip-torch`, `verify:projects` bỏ qua trung thực **`4` optional test** (`mini-04`: 1, `project-2`: 2, `project-3`: 1).
  - Windows không có wheel `faiss-gpu` chính thức (dùng `faiss-cpu` trong `.venv`), và chạy **Docker + NVIDIA TAO trên WSL2** với máy `16GB RAM` đòi hỏi cấu hình `.wslconfig` (`memory=8GB`), đóng trình duyệt nặng khi chạy container. Mọi thông số VRAM/RAM trong Project Studio đều gắn `isEstimate: true` (chưa đo thực nghiệm trên RTX 4060 của máy bạn).
- **Dịch vụ bên ngoài cần thiết:** **Không bắt buộc trả phí hay đăng ký dịch vụ nào (`$0`)**. Internet chỉ cần khi bạn bấm ra `36` tài liệu gốc bên ngoài, tự cài wheel CUDA PyTorch / `open-clip-torch` vào `.venv`, hoặc chủ động bật `AI_FORGE_LOCAL_LLM_URL` nối tới Ollama cục bộ cho Project 3.
- **Những gì vẫn cần Con người kiểm duyệt (`Needs Human Review`):**
  1. Toàn bộ nội dung tiếng Việt (`125` bài học, `258` bài tập, `153` thuật ngữ, `14` bài đọc — hiện là `0 HUMAN_REVIEWED`) nên được giảng viên/mentor kiểm tra sắc thái thuật ngữ nâng cao ở Phase 7–11.
  2. Code và báo cáo Portfolio Projects (`project-1..3`, `research-extension`) sau khi bạn tự thay bộ dữ liệu thật trên RTX 4060.
  3. Luyện phỏng vấn nói tiếng Anh trực tiếp & giải DSA bấm giờ (Track A hiện dày `7 giờ`, cần bổ sung luyện LeetCode định kỳ trước khi nộp FPT/NVIDIA/Qualcomm).

---

## 7. Việc nên làm tiếp theo

1. **Sáng nay:** Mở [`http://127.0.0.1:3000/onboarding`](http://127.0.0.1:3000/onboarding) → hoàn thành chẩn đoán → học bài đầu tiên của bạn trên [`/learn/lesson-p01-01`](http://127.0.0.1:3000/learn/lesson-p01-01) (hoặc `lesson-p01-09` nếu đạt `QUICK_REVIEW`).
2. **Cuối mỗi tuần:** Vào [`/settings`](http://127.0.0.1:3000/settings) bấm **Xuất sao lưu JSON** để bảo vệ tiến độ học tập.
3. **Khi học tới Phase 3–8:** Cài đặt các gói khoa học/CUDA tùy chọn vào `.venv` theo hướng dẫn ở [`WINDOWS_SETUP.md`](file:///d:/Code%20Web/StudyAI/WINDOWS_SETUP.md) và thay dần dataset thật cho `project-1..3` + `research-extension`.
