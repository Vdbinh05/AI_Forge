# BÁO CÁO KIỂM THỬ KỸ THUẬT ĐẦU KỲ (PHASE 1 TECHNICAL BASELINE) — AI FORGE V3

- **Mã nhiệm vụ**: `V3-P1-BASELINE-TEST`
- **Đơn vị thực hiện**: `AGENT 3 — TESTER` (Kỹ sư QA, Software Verification & Technical Reviewer độc lập)
- **Thời điểm xác minh**: `2026-12-05T19:54:00+07:00` → `2026-12-05T20:03:00+07:00`
- **Nhánh & Commit hiện tại**: `codex/ai-forge-workspace-ux` tại commit `7191d02` (bảo toàn nguyên vẹn 100% cả 8 tệp uncommitted/untracked của Codex; `0` tệp trong `src/`, `content/`, `projects/`, `tests/` bị chỉnh sửa)
- **Tệp nhật ký thực thi gốc (Raw Logs)**:
  - `docs/v3/evidence/logs/01-static-and-content.log`
  - `docs/v3/evidence/logs/02-unit-and-python.log`
  - `docs/v3/evidence/logs/03-projects-and-build.log`
  - `docs/v3/evidence/logs/04-playwright-e2e.log`

---

## 1. Tóm tắt Điều hành (Executive Summary)

1. **Hệ thống Web IDE, Build & E2E trên nhánh `codex/ai-forge-workspace-ux` hoạt động ổn định 100%**:
   - Toàn bộ các bước kiểm tra tĩnh và trình duyệt đều trả `exit 0`: `sync:assets:check` (`2.04s`), `typecheck` (`3.77s`), `lint` (`17.13s`), `validate:content` (`0.85s`), `test:unit` (`53/53 PASS`, `20.21s`), `build` (`12.15s`, chunk tĩnh lớn nhất `420.9 KB < 500 KB`), và `test:e2e` (**`17/17 PASS`** trên 9 tệp `.spec.ts` trong `130.27s`, `retries: 0`, `CI=1`, bao gồm cả `localhost-only.spec.ts` sửa đổi và `workspace-navigation.spec.ts` mới của Codex).
   - Các lỗi lịch sử nghiêm trọng của V2 (NumPy/SQLite 404 khi chạy localhost-only, Monaco gọi CDN ngoài, nút "Học tiếp" kẹt tiến độ do race condition IndexedDB, cổng CV xếp trước dự án tiên quyết, lệch số phút giữa `WEEKLY_PLAN.json` và `CURRICULUM_SPEC.md`) đều **đã được khắc phục và xác minh bằng thực thi thật**.

2. **Phát hiện kỹ thuật quan trọng mới qua thực thi độc lập (Chưa từng lộ diện ở V2.1)**:
   - **Lỗ hổng môi trường Python cục bộ (`.venv` rỗng vs `PATH python` thiếu gói vs `.venv\stabilization-projects` đầy đủ)**:
     - `.venv\Scripts\python.exe` (Python `3.13.2`) hiện **chỉ cài duy nhất `pip 24.3.1`** (`has_torch = False`), khiến lệnh `.venv\Scripts\python.exe scripts/check-examples/verify.py` trả `exit 0` giả tạo về độ phủ thực thi vì **bỏ qua `68/125` bài học và `66/164` bài tập code sang chế độ chỉ kiểm tra cú pháp AST (`syntax_only`)** và khiến `verify:projects` bỏ qua `20/57` test!
     - `npm.cmd run verify:examples` trong `package.json` gọi `python` toàn cục (`C:\Program Files\Python313\python.exe`) vốn thiếu `scikit-learn`, `faiss`, `fastapi` (`syntax_only=7`).
     - Khi chạy độc lập bằng `.venv\stabilization-projects\Scripts\python.exe scripts/check-examples/verify.py` (môi trường có đầy đủ `scikit-learn 1.9.1`, `faiss-cpu 1.16.0`, `fastapi 0.165.0`, `torch 2.14.0+cpu`), **trình xác minh trả `exit 1` (`FAILED`) trên 4 ví dụ bài học Phase 4** (`lesson-p04-01.json`, `lesson-p04-04.json`, `lesson-p04-09.json`, `lesson-p04-10.json`), trong đó phát hiện **1 lỗi học thuật/code thực sự** ở `lesson-p04-01.json` (gọi `pipe.score()` trả về **Accuracy** `0.8` nhưng in nhãn `'Test F1 ready:'`) và **1 lỗi đáp án đầu ra sai** ở `lesson-p04-04.json` (code ra `[1]` nhưng `expectedOutput` ghi `[0]`).
   - **Chưa xác minh CUDA thật trên GPU vật lý RTX 4060**:
     - Phần cứng máy có **`NVIDIA GeForce RTX 4060 Laptop GPU` (`8188 MiB` VRAM, Driver `576.40`, trống `7055 MiB`)**, nhưng cả Python hệ thống lẫn `.venv\stabilization-projects` đều chỉ cài bản **`torch 2.14.0+cpu`** (`torch.cuda.is_available() == False`, `torch.version.cuda == None`), còn `.venv` gốc chưa cài `torch`.

3. **Trạng thái bàn giao Server cho `@user-learner`**:
   - Production server sạch (`npm.cmd run start` -> `next start -H 127.0.0.1 -p 3000`) đang chạy nền ổn định và đã xác minh phản hồi **HTTP 200** trên `/dashboard`, `/onboarding`, `/learn/lesson-p00-01` và `/learn/lesson-p01-01`.

---

## 2. Môi trường Phần cứng, Git & Python Thực tế

### 2.1. Trạng thái Git & Các tệp Codex chưa commit (Bảo toàn 100%)
- **Branch**: `codex/ai-forge-workspace-ux`
- **HEAD commit**: `7191d02`
- **Danh sách 8 tệp thay đổi/mới của Codex giữ nguyên vẹn trước và sau toàn bộ quá trình kiểm thử**:
  - Modified (`M`): `src/app/dashboard/page.tsx`, `src/app/globals.css`, `src/components/AppShell.tsx`, `src/components/LearnCatalogClient.tsx`, `src/components/LessonDetailClient.tsx`, `tests/e2e/localhost-only.spec.ts`
  - Untracked (`??`): `src/app/workspace.css`, `tests/e2e/workspace-navigation.spec.ts`

### 2.2. Phần cứng GPU NVIDIA (Xác minh qua `nvidia-smi`)
```text
name, driver_version, memory.total [MiB], memory.free [MiB]
NVIDIA GeForce RTX 4060 Laptop GPU, 576.40, 8188 MiB, 7055 MiB
```

### 2.3. Đối chiếu 3 Môi trường Python trên máy

| Môi trường Python | Phiên bản | Gói ML/AI chính đã cài | `torch.__version__` | `torch.cuda.is_available()` | Hệ quả khi chạy kiểm thử |
|---|---|---|---|---|---|
| `.\.venv\Scripts\python.exe` | `Python 3.13.2` | **Chỉ có `pip 24.3.1`** (thiếu toàn bộ `numpy`, `pandas`, `sklearn`, `torch`, `faiss`...) | `ModuleNotFoundError` (`has_torch=False`) | Không có `torch` | `verify.py` skip `68/125` bài học & `66/164` bài tập sang `syntax_only`; `verify:projects` skip `20/57` test |
| `C:\Program Files\Python313\python.exe` (`PATH python`) | `Python 3.13.2` | Có `numpy`, `pandas`, `scipy`, `torch`, `torchvision`, `PIL`, `pydantic`, `httpx`; **thiếu `sklearn`, `faiss`, `fastapi`** | `2.14.0+cpu` (`cuda_ver=None`) | `False` | `verify.py` skip `7` bài học (`4` bài `sklearn` + `3` bài `WSL2`); `verify:projects` skip `4/57` test |
| `.\.venv\stabilization-projects\Scripts\python.exe` | `Python 3.13.2` | Đầy đủ CPU stack: `numpy 2.5.0`, `pandas 3.0.3`, `scikit-learn 1.9.1`, `scipy 1.18.1`, `faiss-cpu 1.16.0`, `fastapi 0.165.0`, `pydantic 2.13.5`, `httpx 0.28.1`, `transformers 5.17.0`, `Pillow 12.2.0` | `2.14.0+cpu` (`cuda_ver=None`, `device_count=0`) | `False` | `verify:projects` chạy đủ **`57/57` test (`0` skip)**; `verify.py` chạy thật các bài `sklearn` và **phát hiện 4 bài Phase 4 lỗi `expectedOutput` (`exit 1`)** |

---

## 3. Kết quả Thực thi Chi tiết Toàn bộ Các Lệnh Kiểm thử

| STT | Lệnh thực thi chính xác | Exit Code | Thời gian | Số lượng / Kết quả chi tiết | Đánh giá |
|---:|---|---:|---:|---|---|
| 1 | `npm.cmd run sync:assets:check` | `0` | `2.04s` | Xác minh SHA-256 Pyodide `0.29.5` (`numpy`, `sqlite3`), Monaco `0.58.0`, thư viện tham khảo `content/imported` -> `public/data/reference` | **PASS** |
| 2 | `npm.cmd run typecheck` | `0` | `3.77s` | `tsc --noEmit` — `0` lỗi kiểu TypeScript trên toàn bộ dự án + thay đổi UX của Codex | **PASS** |
| 3 | `npm.cmd run lint` | `0` | `17.13s` | `eslint src` — `0` lỗi, `0` cảnh báo | **PASS** |
| 4 | `npm.cmd run validate:content` | `0` | `0.85s` | `125/125` lessons, `258` exercises, `14/14` assessments, `153` glossary terms, `14` English readings, `9/9` studio projects, `36` verified sources, `22` weeks | **PASS** |
| 5 | `npm.cmd run test:unit` | `0` | `20.21s` | Vitest `v5.1.2`: `10/10` test files PASS, **`53/53` tests PASS** (cảnh báo phụ: `vitest.config.ts` dùng cú pháp ESM trong package CJS) | **PASS** |
| 6a | `.\.venv\Scripts\python.exe scripts/check-examples/verify.py` | `0` | `2.74s` | Lessons: `regular=56, gpu=1, syntax_only=68`; Exercises: `regular=98, gpu=0, syntax_only=66`; Mutants: `empty=98, starter=98, mutants=104`; Assess debug: `15/15` | **PASS (Độ phủ thấp do `.venv` thiếu gói)** |
| 6b | `npm.cmd run verify:examples` (`PATH python`) | `0` | `7.12s` | Lessons: `regular=89, gpu=29, syntax_only=7`; Exercises: `regular=138, gpu=26, syntax_only=0` (`164/164`); Mutants: `empty=164, starter=164, mutants=180`; Assess debug: `15/15` | **PASS (Ẩn 4 bài `sklearn` trong `syntax_only=7`)** |
| 6c | `.\.venv\stabilization-projects\Scripts\python.exe scripts/check-examples/verify.py` | **`1`** | `20.40s` | `164/164` bài tập code & `15/15` câu `CODE_DEBUG` đều đạt, nhưng **4 ví dụ bài học Phase 4 (`lesson-p04-01`, `04`, `09`, `10`) FAIL đối chiếu `stdout != expectedOutput`** | **FAIL (Phát hiện lỗi thật)** |
| 7a | `npm.cmd run verify:projects` (mặc định `PATH python`) | `0` | `18.55s` | `9/9` reference PASS (`57` tests, `4` optional skips do thiếu `sklearn`/`faiss`/`fastapi`), `9/9` starter FAIL đúng thiết kế | **PASS (4 skips)** |
| 7b | `npm.cmd run verify:projects` (`AIFORGE_PYTHON=.venv`) | `0` | `3.39s` | `9/9` reference PASS (`57` tests, `20` optional skips do `.venv` trống), `9/9` starter FAIL đúng thiết kế | **PASS (20 skips)** |
| 7c | `npm.cmd run verify:projects` (`AIFORGE_PYTHON=.venv\stabilization-projects`) | `0` | `23.21s` | `9/9` reference PASS (**`57/57` tests chạy thật, `0` optional skips**), `9/9` starter FAIL đúng thiết kế | **PASS (Đầy đủ 100%)** |
| 8 | `npm.cmd run build` | `0` | `12.15s` | Next.js `16.4.6` (Turbopack): biên dịch `1972ms`, tạo `11/11` trang tĩnh + route động; chunk JS tĩnh lớn nhất `1eqdgvdclsx_9.js` = **`420.9 KB`** (`431,017` bytes `< 500 KB`) | **PASS** |
| 9 | `npm.cmd run test:e2e` (`CI=1`, `--reporter=list`) | `0` | `130.27s` | Playwright Chromium (`workers=1`, `retries=0`): **`17/17` tests PASS** trên toàn bộ **9 tệp `.spec.ts`** (gồm `localhost-only.spec.ts` 3/3 và `workspace-navigation.spec.ts` 1/1) | **PASS** |

### Chi tiết 17 ca kiểm thử Playwright E2E đã chạy (`retries: 0`, `workers: 1`)
1. `localhost-only.spec.ts:58` — `core routes, editor and browser Python stay on localhost, including restart and timeout` (`16.7s`) — **PASS**
2. `localhost-only.spec.ts:124` — `all browser coding exercises including 42 NumPy and SQLite exercises pass in the production Chromium worker` (`4.0s`) — **PASS**
3. `localhost-only.spec.ts:215` — `missing package is a local setup error and the worker can retry` (`4.3s`) — **PASS**
4. `m2-vertical-slice.spec.ts:23` — `14 routes render HTTP 200 without errors, lazy assets stay unrequested on /dashboard, and mobile/theme work` (`5.1s`) — **PASS**
5. `m2-vertical-slice.spec.ts:86` — `Onboarding Diagnostic renders CODE_DEBUG editor and Pyodide runner for diag-d3-2` (`3.0s`) — **PASS**
6. `m2-vertical-slice.spec.ts:112` — `Full 19-Step End-to-End Vertical Slice + Infinite Loop Stop + JSON Backup Guards + XSS` (`19.0s`) — **PASS**
7. `m3-integration.spec.ts:22` — `UX-M2-01..06 fixes verified on desktop & mobile Chromium` (`4.5s`) — **PASS**
8. `m3-integration.spec.ts:85` — `M3 125 lessons, 14 assessments, /practice, and 14 Track B English readings work cleanly` (`11.2s`) — **PASS**
9. `m4-studio-labs-career.spec.ts:4` — `Project Studio displays all 9 projects, 23 fields, milestone persistence across F5, and gated reference reveal` (`5.0s`) — **PASS**
10. `m4-studio-labs-career.spec.ts:92` — `All 15 Interactive AI Labs render SVGs, explanations, guides, and live math updates` (`5.5s`) — **PASS**
11. `m4-studio-labs-career.spec.ts:164` — `Career Center shows live evidence gaps, target persistence, CV/GitHub templates, and 8 interview rubrics` (`2.0s`) — **PASS**
12. `m5-28-flows.spec.ts:5` — `Flows 20-23, 25-28: Failed gate -> retake, SM-2 queue, keyboard nav, search, settings clamp, flashcard SM-2, project->career evidence & safe links` (`16.8s`) — **PASS**
13. `m6-aud-remediation.spec.ts:31` — `AUD-04, AUD-01, AUD-02 & AUD-08 end-to-end negative & positive flows` (`18.3s`) — **PASS**
14. `v21-next-progress.spec.ts:15` — `Học tiếp persists an attempt atomically after IndexedDB abort and retry` (`737ms`) — **PASS**
15. `v21-next-progress.spec.ts:59` — `Học tiếp survives diagnostic, sequential lessons, reload, reopen and JSON restore` (`7.1s`) — **PASS**
16. `v21-prerequisites.spec.ts:4` — `CV mastery supports preview and unlocks only after the Image Classifier milestones` (`935ms`) — **PASS**
17. `workspace-navigation.spec.ts:3` — `mobile workspace prioritizes the next lesson and supports keyboard search and lesson navigation` (`1.2s`) — **PASS**

---

## 4. Kiểm chứng Độc lập Toàn bộ 12 Hạng mục Lịch sử V2 / V2.1

| # | Hạng mục lịch sử V2 / V2.1 | Trạng thái hiện tại | Bằng chứng định lượng & tệp đối chiếu |
|---:|---|---|---|
| **1** | **Số lượng thực tế bài học / bài tập code / đánh giá / dự án qua bộ kiểm tra** | **VERIFIED** | - **Core Lessons**: `125/125` bài (`14` phases, `25` modules, `25` skills; phân bổ runtime: `68` `PYODIDE_BROWSER`, `25` `LOCAL_PYTHON_CPU`, `29` `LOCAL_RTX4060_GPU`, `3` `LOCAL_WSL2_DOCKER`).<br>- **Imported Reference**: `542` bài tiếng Anh gốc trong `content/imported/` (`ORIGINAL_ENGLISH`).<br>- **Exercises**: `258` bài tổng cộng = **`164` bài code** (`88` `COLD_START` + `43` `DEBUG_REPAIR` + `33` `FILL_BLANK`, gồm `138` bài `PYODIDE_BROWSER` + `26` bài `LOCAL_RTX4060_GPU`, kèm `180` `negativeMutants`) + **`94` bài lựa chọn/dự đoán** (`63` `MCQ` + `31` `PREDICT_OUTPUT`).<br>- **Assessments**: `14/14` đề (`1` bài chẩn đoán 21 câu + `13` cổng Mastery, tổng `15` câu `CODE_DEBUG`).<br>- **Projects**: `9/9` dự án (`5` mini-projects + `3` portfolio projects + `1` research extension; `57` ca `unittest`).<br>- **Glossary / Readings / Sources / Labs**: `153` thuật ngữ, `14` bài đọc tiếng Anh, `36` nguồn chuẩn, `15` Interactive AI Labs. |
| **2** | **Số lượng & kết quả Vitest (`test:unit`)** | **VERIFIED** | `10/10` tệp kiểm thử, **`53/53` ca PASS** (`exit 0`, `20.21s`), tăng từ `43` ca ở đầu kỳ V2.1 nhờ bổ sung kiểm thử chấm bài (`exercise-grader.test.ts`), điều kiện tiên quyết (`curriculum-prerequisites.test.ts`) và bất biến kiểm toán (`m3-veto-integrity.test.ts`, `m6-aud-remediation.test.ts`). |
| **3** | **Số lượng & kết quả Playwright E2E (`test:e2e`, `retries: 0`)** | **VERIFIED** | **`17/17` ca PASS** trên `9` tệp `.spec.ts` (`exit 0`, `130.27s`), chạy tuần tự `workers: 1`, **`retries: 0`**, `CI=1` (tăng từ `16/16` ở bản phát hành V2.1 lên `17/17` nhờ thêm `workspace-navigation.spec.ts` của Codex). |
| **4** | **Pyodide `localhost-only` & tải gói `numpy` / `sqlite3` trên trình duyệt** | **VERIFIED (Đã sửa triệt để lỗi 404 V2)** | - `sync-public-assets.mjs` đồng bộ và kiểm tra SHA-256 của Pyodide `0.29.5` cùng wheels `numpy` và `sqlite3` trong `public/pyodide/`.<br>- `src/workers/pyodide.worker.ts` khóa `fetch` chỉ cho phép cùng origin dưới `/pyodide/` trong lúc nạp gói và vô hiệu hóa `XMLHttpRequest`, `WebSocket`, `EventSource`, `indexedDB` bên trong Worker.<br>- `localhost-only.spec.ts` chặn mọi request ngoài `http://127.0.0.1:3000` (`external = []`) và chạy đạt **toàn bộ `138/138` bài tập code trình duyệt** (trong đó có **`42/42` bài yêu cầu gói cục bộ**: `40` bài `numpy` + `2` bài `sqlite3`), kèm kiểm thử lỗi 404 giả lập và phục hồi. |
| **5** | **Monaco Editor bundle cục bộ vs phụ thuộc CDN** | **VERIFIED (Đã bỏ hẳn CDN `jsdelivr`)** | - `src/components/CodePlaygroundPanel.tsx` (dòng 24–25) cấu hình `loader.config({ paths: { vs: '/monaco/vs' } })`, tải từ `public/monaco/vs/` (Monaco `0.58.0`).<br>- Font chữ (`IBM Plex Sans`, `JetBrains Mono`) và KaTeX CSS/woff2 đều tự đóng gói cục bộ qua `next/font` và bundle tĩnh.<br>- `localhost-only.spec.ts` xác nhận tải thành công `/monaco/vs/...` và `.woff2` từ `127.0.0.1:3000` với `0` kết nối ra mạng ngoài. |
| **6** | **Hành vi nút "Học tiếp" sau khi hoàn thành bài học & lưu tiến độ** | **VERIFIED (Đã sửa lỗi race condition V2)** | - `LessonDetailClient.tsx` và `ExerciseCard.tsx` ghi tiến độ qua transaction Dexie `rw` nguyên tử; `src/app/dashboard/page.tsx` đọc qua `liveQuery(readDashboardProgress)` và `buildAdaptiveSchedule()`.<br>- Bản UI mới của Codex đặt khối `study-resume` ("Học tiếp: ...") lên đầu trang kể cả trên màn hình hẹp `320px` (`workspace-navigation.spec.ts`).<br>- `v21-next-progress.spec.ts` xác nhận: (1) nếu IndexedDB bị abort giữa chừng thì báo lỗi rõ, không báo thành công giả, và thử lại lưu đúng `1` bản ghi; (2) tiến trình chuyển chính xác `lesson-p00-01` -> `/onboarding` -> `lesson-eng-01` -> `lesson-p01-09` -> `lesson-p01-10`, bền vững qua F5, đóng/mở tab và xuất/nhập JSON. |
| **7** | **Thứ tự Cổng Mastery Computer Vision (`assess-p06-mastery`) so với dự án tiên quyết (`proj-1-image-classifier`)** | **VERIFIED (Đã sửa lỗi ngược thứ tự V2)** | - Trong `CURRICULUM_GRAPH.json`, `assess-p06-mastery` khai báo tiên quyết `["lesson-p06-10", "proj-1-image-classifier"]`.<br>- Trong `WEEKLY_PLAN.json`, `proj-1-image-classifier` Phần 1 (`180` phút) nằm ở Tuần 12, Phần 2 (`100` phút) nằm đầu Tuần 13, và `assess-p06-mastery` (`40` phút) nằm ngay sau đó trong Tuần 13 (được cưỡng chế tự động bởi Rule 12 trong `scripts/validate-content/validate.mjs`).<br>- `v21-prerequisites.spec.ts` xác nhận khi chưa hoàn tất đủ milestone của `proj-1-image-classifier`, trang `/assessments/assess-p06-mastery` chỉ hiện chế độ xem trước và ẩn nút nộp bài. |
| **8** | **Tính nhất quán thời lượng `WEEKLY_PLAN.json` vs `CURRICULUM_SPEC.md` & ngân sách `<= 420 phút/tuần` (`<= 5.040 phút` / 12 tuần đầu)** | **VERIFIED (về số học schema; chờ Professor thẩm định tải nhận thức thực tế)** | - `WEEKLY_PLAN.json` và bảng trong `docs/research/CURRICULUM_SPEC.md` khớp chính xác 100% (Rule 12 `validate.mjs`):<br>  • Tổng 12 tuần đầu (`core-12w`): **`4.680` phút** (`<= 5.040` phút trần cứng).<br>  • Tổng 22 tuần toàn lịch: **`8.515` phút**.<br>  • Tuần nặng nhất: **`415` phút** (Tuần 11, `<= 420` phút).<br>  • Thời lượng ôn tập (`review`) mỗi tuần: tối thiểu **`30` phút/tuần** (đạt chuẩn `>= 25` phút).<br>- *Lưu ý cho Professor ở Phase 2*: Cần thẩm định xem ước lượng `35–55` phút/bài đã đủ thực tế cho cả đọc lý thuyết + giải toán + code từ trang trắng + debug của sinh viên quên Python hay chưa. |
| **9** | **Trạng thái kiểm định học thuật bởi con người (`Human academic validation status`)** | **VERIFIED (`0 HUMAN_REVIEWED` — Gắn nhãn trung thực)** | - **Core Lessons (`125`)**: `121` `AI_TECHNICALLY_REVIEWED`, `4` `VIETNAMESE_AUTHORED`, **`0` `HUMAN_REVIEWED`**.<br>- **Exercises (`258`)**: `202` `AI_TECHNICALLY_REVIEWED`, `56` `VIETNAMESE_AUTHORED`, **`0` `HUMAN_REVIEWED`**.<br>- **Glossary (`153`) & Readings (`14`)**: **`0` `HUMAN_REVIEWED`**.<br>- **Imported Archive (`542`)**: `ORIGINAL_ENGLISH` (`UNREVIEWED_IMPORT`).<br>- Giao diện bài học (`LessonDetailClient.tsx` dòng 163–170), `README.md`, `validate.mjs` và `m3-veto-integrity.test.ts` đều công bố rõ `0 HUMAN_REVIEWED` và chặn mọi nhãn giả mạo. |
| **10** | **Trạng thái xác minh GPU RTX 4060 8GB & PyTorch CUDA** | **PARTIAL / GAP (Chưa có PyTorch CUDA)** | - Phần cứng máy có thật **`NVIDIA GeForce RTX 4060 Laptop GPU` (`8188 MiB` VRAM, Driver `576.40`)**.<br>- Tuy nhiên `.venv` gốc chưa cài `torch`, còn `.venv\stabilization-projects` và Python hệ thống chỉ cài **`torch 2.14.0+cpu`** (`torch.cuda.is_available() == False`).<br>- Toàn bộ `29` bài học và `26` bài tập code gắn nhãn `LOCAL_RTX4060_GPU` mới chỉ được kiểm tra trên nhánh fallback CPU (`torch.device('cuda' if torch.cuda.is_available() else 'cpu')`), chưa chạy smoke test CUDA/AMP `fp16` thật trên GPU RTX 4060. |
| **11** | **Độ trung thực dữ liệu/mô hình dự án & kiểm chứng chạy thật ví dụ Python (`verify.py`)** | **PARTIAL + FAIL 4 BÀI PHASE 4 KHI CÓ `sklearn`** | - **9 dự án (`verify:projects`)**: Đạt `57/57` test trên `.venv\stabilization-projects`, nhưng dùng dữ liệu tổng hợp nhỏ (120 mẫu `sklearn`, 24 ảnh PPM tạo tạm, mock OpenCLIP, tài liệu mẫu nhỏ), chưa kiểm thử với trọng số mô hình pretrained thật.<br>- **Ví dụ bài học (`verify.py`)**: Khi chạy trên `.venv\stabilization-projects` có `scikit-learn 1.9.1`, **4 bài học Phase 4 bị FAIL `stdout != expectedOutput`** (chi tiết ở Mục 5 bên dưới). |
| **12** | **Chống gian lận đánh giá, gợi ý cấp L4 (`AUD-11`) & biên lai cục bộ (`Local Receipt`)** | **PARTIAL (Còn nợ kỹ thuật cho V3)** | - Đã sửa ở V2.1: Cổng Mastery bắt buộc chạy đạt `CODE_DEBUG` qua Pyodide, kiểm tra lại đáp án + SHA-256 code khi import JSON, giữ tín chỉ `QUICK_REVIEW`, và đồng bộ `50/50` tệp preview trong `PROJECTS_STUDIO.json`.<br>- Còn tồn tại cho V3: (1) `src/lib/code-runner/localReceipt.ts` đặt khóa tĩnh `LOCAL_RECEIPT_HMAC_KEY = 'AIFORGE_V2_LOCAL_VERIFY_SECRET_V1'` ngay trong bundle client; (2) dù regex chặn lộ code nguyên văn ở hint L4 đã hoạt động, cần rà soát sâu chất lượng sư phạm của các gợi ý L4 (`AUD-11`) và cơ chế phản hồi lỗi cho sinh viên ở Giai đoạn 2–4. |

---

## 5. Phân tích Chi tiết Các Lỗi & Lỗ hổng Kỹ thuật Phát hiện tại Baseline

### `TECH-BASE-01` [Mức độ: HIGH / P1] — 4 bài học Phase 4 FAIL `verify.py` khi chạy với `scikit-learn 1.9.1` (kèm 1 lỗi học thuật `pipe.score` và 1 lỗi đáp án sai)
- **Lệnh tái hiện**:
  ```powershell
  .\.venv\stabilization-projects\Scripts\python.exe scripts/check-examples/verify.py
  ```
- **Kết quả**: `exit 1` (`duration=20.40s`).
- **Chi tiết từng tệp lỗi**:
  1. `content/lessons/phase-04/lesson-p04-01.json` (dòng 35–41):
     - `actual`: `'CV F1 mean: 0.7626\nTest F1 ready: 0.8'`
     - `expected`: `'CV F1 mean: <~0.75-0.85 tùy phiên bản sklearn>\nTest F1 ready: <~0.85-0.95>'`
     - **Nguyên nhân kép (Code + Học thuật)**: Ngoài việc ghi chuỗi khoảng giá trị `<~...>` vào `expectedOutput` mà không bật `nonDeterministicOutput`, dòng cuối của ví dụ viết `pipe.score(X_test, y_test)` trên `LogisticRegression` — hàm `.score()` mặc định trả về **Accuracy (`0.8`)** trên dữ liệu lệch lớp 80/20 chứ **KHÔNG phải F1-score**, nhưng lệnh `print` lại gắn nhãn `'Test F1 ready:'`! Đây là lỗi kỹ thuật ML trực tiếp trong bài dạy chống sai lệch đánh giá.
  2. `content/lessons/phase-04/lesson-p04-04.json` (dòng 36–41):
     - `actual`: `'Test prediction (unseen city + NaN age): [1]'`
     - `expected`: `'Test prediction (unseen city + NaN age): [0]'`
     - **Nguyên nhân**: Tác giả bài học nhẩm sai đầu ra của `LogisticRegression` mà chưa từng chạy code thực tế với `scikit-learn`. Với `df_train` có hai mẫu `'HN'` mang nhãn `0` và hai mẫu `'HCM'`, `'DN'` mang nhãn `1`, khi mẫu test có `age=NaN` (imputed median `30` -> scaled `0.0`) và `city='CanTho'` (one-hot `[0, 0, 0]`), trọng số âm của `'HN'` không kích hoạt nên hệ số chặn dương quyết định nhãn dự đoán tất định là `[1]`, không phải `[0]`.
  3. `content/lessons/phase-04/lesson-p04-09.json` (dòng 36–41):
     - `actual`: `'Tree(depth=4)  -> CV F1: 0.8349\nRandomForest   -> CV F1: 0.8907\nHistGB         -> CV F1: 0.8757'`
     - `expected`: `'Tree(depth=4)  -> CV F1: <~0.75-0.85>\nRandomForest   -> CV F1: <~0.80-0.90>\nHistGB         -> CV F1: <~0.82-0.92>'`
     - **Nguyên nhân**: `expectedOutput` chứa placeholder mô tả khoảng giá trị thay vì giá trị thực hoặc cờ `nonDeterministicOutput`.
  4. `content/lessons/phase-04/lesson-p04-10.json` (dòng 36–41):
     - `actual`: `'class_weight=None     -> Val F1=0.9091\nclass_weight=balanced -> Val F1=0.8800'`
     - `expected`: `'class_weight=None     -> Val F1=<~0.65-0.80>\nclass_weight=balanced -> Val F1=<~0.60-0.80>'`
     - **Nguyên nhân**: `expectedOutput` chứa placeholder khoảng giá trị (thậm chí khoảng ước lượng `0.65-0.80` lệch hẳn so với kết quả thực tế `0.9091` và `0.8800` của chính `random_state=42`).

### `TECH-BASE-02` [Mức độ: MEDIUM / P1] — Phân mảnh môi trường `.venv` và `package.json` gọi `python` toàn cục
- `package.json` dòng 19 đặt `"verify:examples": "python scripts/check-examples/verify.py"`, gọi thẳng `C:\Program Files\Python313\python.exe` thay vì `.venv` của dự án.
- Thư mục `.venv\Scripts\python.exe` ở gốc dự án hoàn toàn trống (chỉ có `pip 24.3.1`), trong khi các gói kiểm thử lại nằm trong `.venv\stabilization-projects\Scripts\python.exe`. Điều này làm cho người học hoặc CI chạy theo hướng dẫn `.venv\Scripts\python.exe` sẽ bị skip ngầm `68` bài học, `66` bài tập và `20` project tests mà vẫn tưởng đã kiểm chứng đầy đủ.

### `TECH-BASE-03` [Mức độ: MEDIUM / P1] — Chưa cài bản PyTorch CUDA cho RTX 4060 8GB VRAM
- Dù GPU `NVIDIA GeForce RTX 4060 Laptop GPU` (`8188 MiB`, Driver `576.40`, hỗ trợ CUDA 12.x) sẵn sàng trên máy, bản `torch` trong `.venv\stabilization-projects` là `2.14.0+cpu`. Cần chuẩn hóa môi trường `.venv` (hoặc smoke test CUDA rõ ràng) ở các giai đoạn tiếp theo để xác minh thực tế `torch.cuda.is_available() == True` và `torch.amp.autocast('cuda')` trên 8GB VRAM.

### `TECH-BASE-04` [Mức độ: LOW / P2] — Cảnh báo cấu hình `vitest.config.ts` trên Vite 5
- Khi chạy `npm.cmd run test:unit`, Vite in cảnh báo trên stderr: `ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a .mjs extension or set "type": "module"`. Chưa làm gãy test hiện tại nhưng nên dọn sạch (ví dụ đổi sang `vitest.config.mts`) ở Giai đoạn 4/5.

---

## 6. Xác nhận Bàn giao Production Server cho `@user-learner`

Sau khi hoàn tất toàn bộ `build` và `test:e2e`, `tester` đã khởi chạy mới một tiến trình production server độc lập, sạch sẽ ở chế độ daemon:
- **Lệnh chạy nền**: `npm.cmd run start` (`next start -H 127.0.0.1 -p 3000`)
- **Kiểm tra HTTP thực tế trước khi bàn giao**:
  - `http://127.0.0.1:3000/dashboard` → **HTTP `200`** (`38,225` bytes)
  - `http://127.0.0.1:3000/onboarding` → **HTTP `200`** (`89,665` bytes)
  - `http://127.0.0.1:3000/learn/lesson-p00-01` → **HTTP `200`** (`75,772` bytes)
  - `http://127.0.0.1:3000/learn/lesson-p01-01` → **HTTP `200`** (`94,170` bytes)
- **Cam kết điều phối RAM 16GB & cổng 3000**: `tester` dừng hoàn toàn mọi tác vụ build/Playwright để nhường trọn vẹn cổng `127.0.0.1:3000` và tài nguyên máy cho `@user-learner` thực hiện phiên học thử Baseline trên trình duyệt thật.
