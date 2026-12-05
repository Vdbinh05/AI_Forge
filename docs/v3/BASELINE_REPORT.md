# AI FORGE V3 — BÁO CÁO KHẢO SÁT & KIỂM ĐỊNH ĐẦU KỲ (BASELINE REPORT: V2/V2.1 → V3)

- **Ngày lập báo cáo**: `2026-12-05`
- **Giai đoạn**: Kết thúc **Giai đoạn 1/6 — Khảo sát và Kiểm định Baseline** (`VERIFIED`)
- **Nhánh & Commit khảo sát**: `codex/ai-forge-workspace-ux` @ `7191d02` (kèm 8 tệp cải tiến giao diện Workspace chưa commit của Codex được bảo toàn nguyên vẹn 100%)
- **Hồ sơ bằng chứng thành phần**:
  1. Kiểm kê Repository, Giáo trình & Dữ liệu (`BUILDER`): [P1_REPO_AND_CURRICULUM_INVENTORY.md](evidence/P1_REPO_AND_CURRICULUM_INVENTORY.md) & [curriculum_inventory.json](evidence/curriculum_inventory.json)
  2. Kiểm thử Kỹ thuật & Runtime Độc lập (`TESTER`): [P1_TECHNICAL_BASELINE.md](evidence/P1_TECHNICAL_BASELINE.md) (`docs/v3/evidence/logs/01..04-*.log`)
  3. Thẩm định Học thuật Sơ bộ (`INDEPENDENT PROFESSOR`): [P1_PROFESSOR_PRELIMINARY_AUDIT.md](reviews/P1_PROFESSOR_PRELIMINARY_AUDIT.md), [ACADEMIC_ISSUES.json](ACADEMIC_ISSUES.json), [LESSON_AUDIT_MATRIX.json](LESSON_AUDIT_MATRIX.json)
  4. Phiên Học thử Trình duyệt Mô phỏng (`USER`): [P1_USER_BASELINE_SESSION.md](reviews/P1_USER_BASELINE_SESSION.md) (trên `http://127.0.0.1:3000`, tuyên bố rõ là mô phỏng AI, không phải bằng chứng thực nghiệm trên người thật)

---

## 1. Trạng thái Repository, Thay đổi của Codex & Phương án Bảo toàn Dữ liệu

### 1.1. Hiện trạng Git & Mã nguồn
- **Nhánh hiện tại**: `codex/ai-forge-workspace-ux` tại commit `7191d02` (*fix: stabilize AI Forge V2.1 for local learning*, tiếp nối bản V2 `7e2ee71`).
- **8 tệp chưa commit của Codex (được bảo toàn nguyên vẹn)**:
  - Đã sửa (`6` tệp, `+395 / -528` dòng): `src/app/dashboard/page.tsx`, `src/app/globals.css`, `src/components/AppShell.tsx`, `src/components/LearnCatalogClient.tsx`, `src/components/LessonDetailClient.tsx`, `tests/e2e/localhost-only.spec.ts`.
  - Tệp mới (`2` tệp): `src/app/workspace.css`, `tests/e2e/workspace-navigation.spec.ts`.
- **Đánh giá cải tiến của Codex**: Bố cục Workspace sạch hơn, tông giấy ấm – xanh rêu dịu mắt, bảng điều khiển hiển thị đúng tuần đang học (`activeWeek`) thay vì cố định Tuần 1, danh sách bài học tương thích màn hình hẹp `320px`, có mục lục neo nội bộ trong bài học. Tuy nhiên phát hiện `globals.css` làm mất khối `@media (prefers-reduced-motion: reduce)` toàn cục (`V3-BUG-001`) và hàm `searchCurriculum()` chỉ lập chỉ mục `9/258` bài tập cùng `43/153` thuật ngữ (`V3-BUG-002`).

### 1.2. Bảo toàn Dữ liệu Tiến độ Người học
- Ứng dụng dùng IndexedDB cục bộ `AIForgeV2DB` (Dexie `version(2)`, 10 bảng) và định dạng sao lưu JSON `BackupExportBundleSchema` (`SCHEMA_VERSION = 1`, giới hạn `10 MB`, giao dịch nguyên tử `'r'`/`'rw'` kèm tính toán lại trạng thái qua `resolveCurriculumProgress()`).
- **Cam kết nâng cấp V3**: Giữ nguyên tên DB `AIForgeV2DB`, giữ ổn định toàn bộ `125` `lessonId`, `14` `assessmentId`, `9` `projectId`, `25` `skillId` và các `exerciseId` hiện có; chỉ nâng cấp schema Dexie theo hướng bổ sung (`version(3)` kế thừa đầy đủ `version(2)`) và dùng trường `.optional()` / `.default(...)` để tương thích ngược 100% với tệp sao lưu JSON của V2/V2.1.

---

## 2. Kiểm kê Chính xác Toàn bộ Học liệu tại Baseline

| Hạng mục Học liệu | Số lượng Xác thực | Phân loại | Trạng thái Kiểm định tại Baseline V3 |
|---|---:|---|---|
| **Tracks / Phases / Modules / Skills** | `4` / `14` / `25` / `25` | Core & Parallel | Khớp 100% giữa `CURRICULUM_GRAPH.json` và tệp trên đĩa |
| **Bài học Core 12 tuần đầu (`phase-00..06`)** | **67 bài** (`2.735` phút bài học) | `CORE` | `4 VIETNAMESE_AUTHORED`, `63 AI_TECHNICALLY_REVIEWED`, **`0 HUMAN_REVIEWED`**; khởi tạo `UNREVIEWED` cho kiểm toán V3 |
| **Bài học Mở rộng Nghề nghiệp & Nghiên cứu (`phase-07..11`)** | **36 bài** (`1.790` phút bài học) | `CORE / EXTENSION` | `36 AI_TECHNICALLY_REVIEWED`, **`0 HUMAN_REVIEWED`**; khởi tạo `UNREVIEWED` |
| **Bài học Nhánh Song song (`track-a` DSA `10` + `track-b` English `12`)** | **22 bài** (`710` phút bài học) | `CORE / PARALLEL` | `22 AI_TECHNICALLY_REVIEWED`, **`0 HUMAN_REVIEWED`**; khởi tạo `UNREVIEWED` |
| **Tổng Bài học Đồ thị Chính (`Core Curriculum`)** | **125 bài** (`5.235` phút bài học) | `68` Pyodide, `25` CPU, `29` GPU, `3` WSL2 | **0 / 125** bài được người thật duyệt; bắt đầu kiểm toán từng bài ở Giai đoạn 2 |
| **Bài tập Thực hành (`content/exercises/*.json`)** | **258 bài** (`1.591` phút ước tính) | `164` bài code (`88` `COLD_START`, `43` `DEBUG_REPAIR`, `33` `FILL_BLANK`) + `94` bài lựa chọn (`63` `MCQ`, `31` `PREDICT_OUTPUT`) | `138` bài code chạy `PYODIDE_BROWSER` (`40` `numpy` + `2` `sqlite3`), `26` bài `LOCAL_RTX4060_GPU`; `338` test cases, `180` mutants |
| **Câu hỏi Kiểm tra Nhanh Nội tuyến (Inline Quizzes)** | **126 câu** | Nội tuyến trong bài học | Đạt kiểm tra phân bố đáp án của `validate.mjs` |
| **Đề Đánh giá & Cổng Mastery (`content/assessments/`)** | **14 đề** (`102` câu hỏi) | `1` Chẩn đoán đầu vào (21 câu) + `13` Cổng Mastery (`15` câu `CODE_DEBUG`) | Phát hiện lỗ hổng chấm tự luận, SQLi `p02-q6` và 10 bài học bị bỏ qua khỏi cổng tiên quyết |
| **Dự án Thực hành (`Project Studio`)** | **9 dự án** (`57` ca `unittest`) | `5` Mini-projects + `3` Portfolio Projects + `1` Research Extension | `57/57` test tham chiếu đạt trên `.venv\stabilization-projects` (dữ liệu tổng hợp/mock) |
| **Phòng Thí nghiệm Tương tác (`Interactive AI Labs`)** | **15 Labs** | Mô phỏng toán học trình duyệt | Công thức toán học trong `src/lib/labs/engines.ts` đạt kiểm tra sơ bộ của Professor |
| **Từ điển Thuật ngữ & Bài đọc Tiếng Anh** | **153 thuật ngữ** + **14 bài đọc** | Bổ trợ chuyên ngành | `readings.json` chưa được tính thời gian vào `WEEKLY_PLAN.json` |
| **Nguồn Tham khảo Chính thống (`SOURCE_CATALOG.json`)** | **36 nguồn** | Tham khảo ngoài (`3` nguồn `CC BY-NC-SA`) | Chỉ dẫn liên kết ngoài, không sao chép trái phép nội dung bản quyền |
| **Thư viện Tham khảo Tĩnh (`content/imported/`)** | **542 bài** | `REFERENCE` (`ORIGINAL_ENGLISH`) | Nhập tĩnh từ `rohitg00/ai-engineering-from-scratch` (`f5c9b4ac...`, MIT), loại trừ `manuals/`, `0` thực thi mã từ upstream |
| **Mục tiêu Nghề nghiệp (`CAREER_SKILL_MATRIX.json`)** | **3 Targets** (`13` nhóm yêu cầu) | FPT, NVIDIA TAO, Qualcomm | Phân biệt trung thực `5 VERIFIED_MANDATORY`, `1 VERIFIED_PREFERRED`, `4 HISTORICAL`, `2 INFERRED_PREPARATION`, `1 UNKNOWN_UNVERIFIED` |

---

## 3. Kết quả Kiểm thử Kỹ thuật Baseline & Kiểm chứng 12 Hạng mục Lịch sử V2/V2.1

### 3.1. Kết quả Chạy Lệnh Thực tế (`TESTER`)
- `npm.cmd run sync:assets:check` → **PASS (`exit 0`, `2.04s`)**
- `npm.cmd run typecheck` → **PASS (`exit 0`, `3.77s`)**
- `npm.cmd run lint` → **PASS (`exit 0`, `17.13s`)**
- `npm.cmd run validate:content` → **PASS (`exit 0`, `0.85s`)**
- `npm.cmd run test:unit` → **PASS (`exit 0`, `20.21s`, `53/53` Vitest trên `10/10` file)**
- `npm.cmd run verify:projects` (với `.venv\stabilization-projects`) → **PASS (`exit 0`, `23.21s`, `57/57` ca tham chiếu PASS với `0` skip, `9/9` starter FAIL đúng thiết kế)**
- `npm.cmd run build` → **PASS (`exit 0`, `12.15s`, chunk JS tĩnh lớn nhất `420.9 KB < 500 KB`)**
- `npm.cmd run test:e2e` (`CI=1`, `workers=1`, `retries=0`) → **PASS (`exit 0`, `130.27s`, `17/17` ca trên `9` file `.spec.ts`, gồm cả `localhost-only.spec.ts` `3/3` và `workspace-navigation.spec.ts` `1/1`)**
- **`.\.venv\stabilization-projects\Scripts\python.exe scripts/check-examples/verify.py`** → **FAIL (`exit 1`, `20.40s`) trên 4 bài học Phase 4 (`lesson-p04-01`, `04`, `09`, `10`)**! (Trước đây bị che khuất do `python` hệ thống thiếu `scikit-learn` nên rơi vào `syntax_only=7`, và `.venv` gốc chỉ có `pip 24.3.1` nên rơi vào `syntax_only=68`).

### 3.2. Tình trạng 12 Hạng mục Lịch sử V2/V2.1
1. **Localhost-only NumPy & SQLite (`42` bài trình duyệt)**: **ĐÃ SỬA & XÁC MINH** (`138/138` bài code trình duyệt + `42/42` bài dùng wheel cục bộ PASS không cần Internet).
2. **Monaco Editor phụ thuộc CDN**: **ĐÃ SỬA & XÁC MINH** (tải cục bộ từ `/monaco/vs/`).
3. **Nút "Học tiếp" trỏ sai về bài vừa xong**: **ĐÃ SỬA & XÁC MINH** (transaction Dexie nguyên tử + `liveQuery`).
4. **Cổng Mastery CV xếp trước dự án `proj-1`**: **ĐÃ SỬA & XÁC MINH** (`proj-1` hoàn tất đầu Tuần 13 trước `assess-p06-mastery`).
5. **Sai lệch số liệu `WEEKLY_PLAN.json` vs `CURRICULUM_SPEC.md`**: **ĐÃ ĐỒNG BỘ SỐ HỌC (`4.680 phút <= 5.040 phút`)**, nhưng còn khối lượng ẩn từ `readings.json` và dồn tải ở Tuần 6, 8, 11.
6. **4 lỗi ví dụ code `scikit-learn` ở Phase 4 (`TECH-BASE-01`)**: **PHÁT HIỆN MỚI KHI CHẠY THẬT** (`lesson-p04-01` dùng nhầm `.score()` tính Accuracy thay vì F1; `lesson-p04-04` ghi sai kết quả `[0]` thay vì `[1]`).
7. **Phân mảnh `.venv` cục bộ (`TECH-BASE-02`)**: **CÒN TỒN TẠI** (`.venv` gốc trống, `package.json` gọi `python` toàn cục).
8. **Xác minh GPU vật lý RTX 4060 8GB (`TECH-BASE-03`)**: **PARTIAL** (máy có `NVIDIA GeForce RTX 4060 Laptop GPU` `8188 MiB`, driver `576.40`, nhưng `torch` đang cài bản `2.14.0+cpu`).
9. **Thẩm định bằng người học thật / giảng viên con người**: **`0 HUMAN_REVIEWED`** (ghi nhận trung thực xuyên suốt).

---

## 4. Tóm tắt Phát hiện Cốt lõi từ Professor & Học thử USER (Đầu vào cho Giai đoạn 2–4)

### 4.1. Nhóm Rủi ro Học thuật & Đánh giá (`INDEPENDENT PROFESSOR` — `V3-ACAD-001..016`)
- **Khoa học (`CRITICAL`)**: Lỗi `.score()` (Accuracy) gắn nhãn `'Test F1 ready:'` ở `lesson-p04-01`; dự đoán sai `[0]` vs `[1]` và thiếu `SimpleImputer` phân loại ở `lesson-p04-04`; sai mã Lab ở `lesson-p07-01` và `lesson-p10-03`.
- **Đồ thị Tiên quyết (`HIGH`)**: **10/125 bài học** (`p01-05`, `p01-07`, `p02-07`, `p02-08`, `p03-03`, `p03-04`, `p04-05`, `p07-06`, `p08-05`, `dsa-09`) là nhánh cụt không bắt buộc trước Cổng Mastery dù có câu hỏi trong đề thi; `assess-diag-00` bị khóa ngược bởi `lesson-p00-01`.
- **Sư phạm (`CRITICAL/HIGH`)**: `72/125` bài học nén giải thích dưới `140` từ (`lesson-p01-14` OOP chỉ `61` từ); `19` gợi ý `L4` bị biến dạng thành câu vô nghĩa `"biểu thức tương ứng"`; `54` gợi ý dùng văn mẫu chung; `5/16` bài Python Recovery thiếu bài tự viết hàm `COLD_START`; sơ đồ `diagramMermaidOrSvgNote` chưa được render.
- **Độ giá trị Đánh giá (`CRITICAL`)**: Bấm `"Đánh dấu đã đọc"` mở khóa toàn bộ DAG mà không cần làm bài tập; mở đáp án `L6` rồi F5 tải lại trang vẫn lên `MASTERED`; bấm dò 4 đáp án trắc nghiệm vẫn tính tự giải độc lập; chấm tự luận `validateRubricSelfReview` cho qua khi nhại lại đề bài; câu `p02-q6` chấm Đạt cả code dính SQL Injection; Project Studio qua cổng chỉ bằng chuỗi `"Ran 1 test OK"`.

### 4.2. Nhóm Ma sát Trải nghiệm Học tập Thực tế (`USER` — `USR-B-01..08`)
- Bài tập nhảy trước lý thuyết ở ngay đầu khóa: `lesson-p00-01` hỏi `/` ra `float` khi chỉ mới dạy `//`; `lesson-p01-01` Bài 3 bắt viết `def`, `elif`, `and`, `is not` khi đến `lesson-p01-03` mới dạy.
- Sau chẩn đoán đầu vào (`0%` cú pháp Python), 3 bài *Luyện tập bổ sung* bị chèn lên **đầu Tuần 1 trước cả `lesson-p01-01`**.
- Phông chữ monospace bật ligature làm toán tử `==` hiển thị thành một vạch ngang liền giống hệt dấu gán `=` ngay trong bài phân biệt `=`, `==`, `is`.
- Khi sai logic chỉ hiện `AssertionError:` trống trơn (không có input/expected/actual) kèm dòng nội bộ `_aiforge_execute`; hộp giải thích lỗi tiếng Việt tĩnh chưa nhận diện các lỗi đặc trưng từ thói quen C++ (`?:`, `(int)x`, `else if`).
- Thiếu nút *"Bài tiếp theo"* ở cuối trang bài học; thanh `350 / 420 phút` trên Bàn học mới mở trông như đã tiêu tốn 83% thời gian; ô `Stdin` hiện cả ở bài viết hàm thuần túy.

---

## 5. Kết luận Gate 1 & Chuyển sang Giai đoạn 2/6
Tất cả 6 điều kiện kết thúc Giai đoạn 1 đã hoàn thành với bằng chứng đầy đủ. Hệ thống chuyển ngay sang **Giai đoạn 2/6 — Professor Kiểm toán Học thuật Toàn bộ 125 Bài học Core Curriculum** theo đúng thứ tự kiến thức tiên quyết (`Batch 01` → `Batch 14`).
