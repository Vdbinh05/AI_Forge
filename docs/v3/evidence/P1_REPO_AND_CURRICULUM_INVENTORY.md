# Báo cáo Kiểm kê Hiện trạng Repository & Toàn bộ Giáo trình (Giai đoạn 1 — `V3-P1-INVENTORY`)

- **Nhiệm vụ**: `V3-P1-INVENTORY` (Phase 1/6 — Baseline Survey & Inventory)
- **Thực hiện bởi**: `AGENT 2 — BUILDER` (chế độ chỉ đọc đối với mã nguồn & học liệu; bảo toàn nguyên trạng cây thư mục)
- **Dữ liệu kiểm kê chi tiết kèm theo**: [curriculum_inventory.json](file:///d:/Code%20Web/StudyAI/docs/v3/evidence/curriculum_inventory.json)

---

## 1. Hiện trạng Repository, Lịch sử Git & Phân tích Thay đổi của Codex

### 1.1. Trạng thái Git & Chuỗi Commit Gần nhất
- **Thư mục làm việc**: `D:/Code Web/StudyAI`
- **Nhánh hiện tại (`git branch --show-current`)**: `codex/ai-forge-workspace-ux`
- **HEAD hiện tại**: `7191d02c4308ac3cbe3794d8cedcd39ec638d65a` (`7191d02` — *fix: stabilize AI Forge V2.1 for local learning*, cùng trỏ với `codex/ai-forge-v2.1-stabilization`)
- **Nhánh chính V2 trước ổn định**: `7e2ee71` (`main` — *release: finalize AI Forge V2 docs, morning handoff, and verified academic audit*)

| Thứ tự | Commit | Mô tả | Ý nghĩa lịch sử |
|---:|---|---|---|
| 1 | `eceb48f` | `chore: initialize repository, overnight project memory, and UI skills` | Khởi tạo dự án & bộ kỹ năng UI |
| 2 | `4eeedb8` | `feat(m1): complete research, upstream import pipeline, and professor-approved curriculum design` | Nghiên cứu nền tảng cũ, pipeline nhập tĩnh 542 bài upstream & thiết kế DAG |
| 3 | `3931774` | `feat(m2): build Learning IDE core app and verify 19-step vertical slice` | Lõi Learning IDE Next.js + Dexie + Pyodide |
| 4 | `51333fd` | `feat(m3): complete 125 core lessons, 258 exercises, 14 assessments, and professor-approved review` | Hoàn tất 125 bài học 27 điểm, 258 bài tập, 14 bài đánh giá |
| 5 | `07b0dda` | `feat(m4): complete Project Studio, 15 Interactive AI Labs, and Career Center` | 9 dự án, 15 phòng thí nghiệm tương tác & trung tâm nghề nghiệp |
| 6 | `ca57dee` | `test(m5): complete verification, security hardening, and bug resolution` | Kiểm thử tích hợp & gia cố bảo mật V2 |
| 7 | `7e2ee71` | `release: finalize AI Forge V2 docs, morning handoff, and verified academic audit` | Bản bàn giao AI Forge V2 (`main`) |
| 8 | `7191d02` | `fix: stabilize AI Forge V2.1 for local learning` (`76 files changed, +2715 / -952`) | Bản ổn định V2.1: sửa giao dịch Dexie nguyên tử, đồng bộ wheel NumPy/SQLite & Monaco cục bộ, đưa cổng CV sang tuần 13 sau `proj-1`, siết bộ giải điều kiện tiên quyết (`EVIDENCE_INDEX.json`) |

### 1.2. Phân tích Chi tiết 8 Tệp Chưa Commit / Untracked của Codex (`codex/ai-forge-workspace-ux`)
Trên nền commit `7191d02`, nhánh `codex/ai-forge-workspace-ux` đang có **6 tệp đã theo dõi được chỉnh sửa** (`+395 / -528` dòng) và **2 tệp mới chưa theo dõi (untracked)** của Codex (cùng thư mục quản trị `docs/v3/` vừa khởi tạo):

| Tệp | Trạng thái Git | Thay đổi chính của Codex | Đánh giá tác động & rủi ro |
|---|---|---|---|
| [workspace.css](file:///d:/Code%20Web/StudyAI/src/app/workspace.css) | `??` (Untracked, `415` dòng) | Định nghĩa hệ thống bố cục Workspace mới (`.workspace-shell`, `.workspace-header`, `.workspace-rail`, `.study-dashboard`, `.study-resume`, `.lesson-reader`, `.catalog-list`), dùng `@container`, `light-dark()` kèm fallback, đáp ứng tới màn hình nhỏ `320px` và hỗ trợ `forced-colors: active`. | Tốt, sạch, không phụ thuộc thư viện ngoài; cải thiện mạnh khả năng đọc bài dài (`max-inline-size: 70ch`) và hiển thị trên di động. |
| [globals.css](file:///d:/Code%20Web/StudyAI/src/app/globals.css) | `M` (`+50 / -53`) | Import `./workspace.css`; chuyển bảng màu từ xanh dương lạnh (`#1d4ed8` / `#f8fafc`) sang tông giấy ấm & xanh rừng dịu mắt (`#f7f7ef` / `#275c45` sáng, `#151c19` / `#a9d8b3` tối); sửa vị trí `.skip-link:focus` dưới sticky header; **xóa khối `@media (prefers-reduced-motion: reduce)` toàn cục** ở cuối file. | **Lưu ý A11y**: `workspace.css` chỉ bọc `.study-resume-arrow` trong `prefers-reduced-motion: no-preference`, nên các phần tử dùng `transition-*` của Tailwind ở màn hình khác mất cơ chế tắt chuyển động toàn cục khi người dùng bật Reduced Motion. |
| [AppShell.tsx](file:///d:/Code%20Web/StudyAI/src/components/AppShell.tsx) | `M` (`+166 / -238`) | Gom 14 mục điều hướng phẳng thành 3 nhóm ngữ nghĩa (*Học tập*, *Thực hành AI*, *Tài nguyên*); đổi tên thương hiệu hiển thị từ `AI Forge V2` thành `AI Forge`; hỗ trợ phím `Enter` mở kết quả đầu tiên & `Escape` đóng tìm kiếm; thêm nút bật/tắt ô tìm kiếm trên màn hình hẹp (`< 40rem`); đọc `data-theme` qua `MutationObserver`. | **Lưu ý phạm vi tìm kiếm**: Ô tìm kiếm gọi `searchCurriculum()` trong [curriculum.ts](file:///d:/Code%20Web/StudyAI/src/lib/content/curriculum.ts#L455-L564), hàm này hiện chỉ nạp tĩnh `phase-01-vertical.json` (`9/258` bài tập) và `GLOSSARY.json` (`43/153` thuật ngữ) thay vì toàn bộ kho dữ liệu phía server. |
| [dashboard/page.tsx](file:///d:/Code%20Web/StudyAI/src/app/dashboard/page.tsx) | `M` (`+107 / -144`) | Đổi `<h1>` từ `Bảng điều khiển học tập AI Forge V2` thành `Bàn học`; đưa thẻ `Học tiếp: <bài kế>` lên vị trí trung tâm kèm thời lượng & số tuần; hiển thị kế hoạch của **tuần đang học (`activeWeek`)** thay vì luôn cố định `week1`; thêm thanh `<meter>` quỹ thời gian tuần; đưa tiến độ Mastery, ôn tập SM-2 và mục tiêu nghề nghiệp sang cột phải `.study-sidebar`. | Cải thiện UX rất rõ cho sinh viên học từ tuần 2 trở đi (trước đây Dashboard chỉ liệt kê Tuần 1). Đã bỏ câu lưu ý miễn trừ tuyển dụng trên thẻ tóm tắt cột bên (vẫn còn đầy đủ tại `/career`). |
| [LearnCatalogClient.tsx](file:///d:/Code%20Web/StudyAI/src/components/LearnCatalogClient.tsx) | `M` (`+39 / -56`) | Đổi `<h1>` thành `Kho bài học`; thay bảng `<table>` nhiều cột bằng danh sách `<ul>` `.catalog-lesson` không tràn ngang trên màn hình `320px`; Việt hóa nhãn `executionRuntime` (`Trình duyệt`, `Python cục bộ`, `GPU cục bộ`, `WSL2 + Docker`); thêm `<p role="status">{filtered.length} bài</p>`. | Thân thiện hơn cho người học mới chưa quen mã hằng số nội bộ (`PYODIDE_BROWSER`), đồng thời vẫn giữ mã `lesson.id` nhỏ bên dưới tiêu đề. |
| [LessonDetailClient.tsx](file:///d:/Code%20Web/StudyAI/src/components/LessonDetailClient.tsx) | `M` (`+19 / -11`) | Bổ sung thanh mục lục neo nội bộ `<nav aria-label="Mục lục bài học">` (*Mục tiêu*, *Lý thuyết & ví dụ*, *Thực hành*, *Ghi chú*) với `scroll-margin-block-start`; rút gọn tiêu đề phần bài tập thành `Thực hành L1–L5`; ẩn nhãn `graphNode.id` khỏi dòng metadata đầu bài. | Giúp nhảy nhanh tới phần thực hành trong các bài học dài 27 mục mà không phải cuộn nhiều màn hình. |
| [localhost-only.spec.ts](file:///d:/Code%20Web/StudyAI/tests/e2e/localhost-only.spec.ts) | `M` (`+1 / -1`) | Cập nhật kỳ vọng heading trang `/dashboard` từ `'Bảng điều khiển học tập AI Forge V2'` sang `'Bàn học'`. | Đã rà soát toàn bộ `tests/e2e/*.ts`: **0** file test nào khác còn tham chiếu chuỗi heading cũ hoặc tên menu cũ đã đổi. |
| [workspace-navigation.spec.ts](file:///d:/Code%20Web/StudyAI/tests/e2e/workspace-navigation.spec.ts) | `??` (Untracked, `48` dòng) | Kiểm thử E2E trên khung nhìn di động `320x780`: thẻ `Học tiếp:` nằm trong viewport, `Tab` vào skip-link & ngăn kéo điều hướng (`Escape` trả focus), tìm kiếm bàn phím (`Enter`/`Escape` + trạng thái không có kết quả), nhảy mục lục `#lesson-section-practice`, lọc `phase-07` báo `8 bài`, và kiểm tra `scrollWidth === 320`. | Bài kiểm thử chất lượng tốt, bảo vệ trực tiếp các cải tiến điều hướng và responsive của Codex; cần giữ nguyên và mở rộng tương thích trong Giai đoạn 4–5. |

> [!NOTE]
> **Cảnh báo dòng kết thúc tệp trên Windows**: Khi chạy `git diff`, Git báo `LF will be replaced by CRLF` trên 5 file `.tsx`/`.css` đã sửa. Trong Giai đoạn 3–4, Builder cần giữ nguyên định dạng dòng nhất quán và tuyệt đối không xóa/ghi đè các thay đổi UX trên của Codex.

---

## 2. Cơ chế Lưu trữ Tiến độ (Dexie/IndexedDB) & Phương án Bảo toàn 100% Dữ liệu Người học

### 2.1. Cấu trúc Cơ sở Dữ liệu Cục bộ Hiện tại (`AIForgeV2DB`)
Theo [db.ts](file:///d:/Code%20Web/StudyAI/src/lib/storage/db.ts#L22-L60), [curriculumProgress.ts](file:///d:/Code%20Web/StudyAI/src/lib/storage/curriculumProgress.ts), [assessmentProgress.ts](file:///d:/Code%20Web/StudyAI/src/lib/storage/assessmentProgress.ts) và [backup.ts](file:///d:/Code%20Web/StudyAI/src/lib/storage/backup.ts):

- **Tên IndexedDB**: `AIForgeV2DB` (Dexie schema `version(2)` — phiên bản `2` bổ sung bảng `projectMilestones` so với `version(1)` mà không phá vỡ dữ liệu `version(1)`).
- **10 bảng lưu trữ (Object Stores)**:
  1. `userProfile` (khóa chính `'id'`, bản ghi đơn `'learner-primary'` chứa tên, quỹ `60..420` phút/tuần, `activeCareerTargetId`, `themePreference`, `diagnosticResult`).
  2. `lessonProgress` (`'lessonId, masteryState, updatedAt'` — lưu `completedReading`, `bookmarked`, `noteMarkdown`, `passedExerciseIds`, `independentSolveExerciseIds`).
  3. `codingAttempts` (`'id, exerciseId, lessonId, createdAt'` — lưu toàn bộ lịch sử code đã nộp, `passedTests`/`totalTests`, `maxHintLevelUsed`, `usedSolutionReveal`, `durationMs`).
  4. `assessmentResults` (`'id, assessmentId, completedAt'` — lưu điểm, `answers`, `domainBreakdown`, và `codeQuestionDigests` SHA-256 chống giả mạo cờ đạt).
  5. `skillEvidence` (`'skillId, masteryState, updatedAt'` — tổng hợp bằng chứng theo 25 kỹ năng).
  6. `studySessions` (`'id, weekNumber, activityRefId, completedAt'`).
  7. `reviewSchedules` (`'id, itemId, itemType, dueAt'` — lịch ôn tập ngắt quãng SM-2).
  8. `completedProjects` (`'id'` — xác nhận hoàn thành dự án).
  9. `projectMilestones` (`'id, projectId, milestoneId, completedAt'` — checklist từng mốc dự án).
  10. `curriculumVersion` (`'id'`, bản ghi `'active-curriculum'`).
- **Sao lưu & Khôi phục JSON ([backup.ts](file:///d:/Code%20Web/StudyAI/src/lib/storage/backup.ts))**:
  - Định dạng `BackupExportBundleSchema` (`SCHEMA_VERSION = 1` trong [domain.ts](file:///d:/Code%20Web/StudyAI/src/types/domain.ts#L3)), giới hạn kích thước tệp tối đa `10 MB` (`MAX_BACKUP_BYTES`).
  - Khi xuất JSON (`exportBackupBundle`), toàn bộ 10 bảng được đọc trong **một giao dịch chỉ đọc duy nhất (`'r'`)** để đảm bảo tính nhất quán ảnh chụp (snapshot consistency).
  - Khi nhập JSON (`importBackupBundle`), dữ liệu qua kiểm tra cú pháp, kiểm tra schema Zod chi tiết tới từng đường dẫn trường, sau đó chạy lại `resolveCurriculumProgress()` -> `deriveLessonProgress()` + `deriveSkillEvidence()` trước khi ghi nguyên tử (`'rw'`) vào 10 bảng. Nhờ vậy, ghi chú cá nhân, lịch sử bài nộp, mốc dự án và kết quả chẩn đoán được giữ trọn vẹn, còn trạng thái Mastery được đối chiếu trung thực với chuỗi điều kiện tiên quyết.
- **Tác động từ nhánh Codex**: Các thay đổi của Codex chỉ nằm ở tầng hiển thị/điều hướng (`codexTouchesStorageSchema = false`), giữ nguyên 100% schema `AIForgeV2DB` và `BackupExportBundleSchema`.

### 2.2. Quy tắc Bảo toàn Dữ liệu Bắt buộc khi Nâng cấp lên AI Forge V3
1. **Không đổi tên IndexedDB (`AIForgeV2DB`)** và không đổi khóa chính `'learner-primary'` / `'active-curriculum'`.
2. **Bảo toàn định danh học liệu gốc**: Giữ ổn định toàn bộ `125` `lessonId`, `14` `assessmentId`, `9` `projectId` và `25` `skillId`. Khi chỉnh sửa/nâng cấp bài tập trong Giai đoạn 3, ưu tiên giữ nguyên `exerciseId` hiện có; nếu tách hoặc thêm bài tập biến thể mới, bổ sung ID mới để lịch sử `codingAttempts` cũ không bị mồ côi.
3. **Di trú Dexie chỉ thêm (Additive-only Migration)**: Nếu V3 cần lưu thêm dữ liệu (ví dụ trạng thái 6 chế độ học, phiên ôn tập lỗi sai, hoặc nhật ký Explain My Error), khai báo tiếp `this.version(3).stores({ ... })` kế thừa đầy đủ 10 bảng của `version(2)`, tuyệt đối không xóa bảng hoặc đổi khóa chính của bảng cũ.
4. **Tương thích ngược 100% cho JSON Backup v1**: Mọi trường mới thêm vào `UserProfileSchema`, `LessonProgressSchema` hoặc `BackupExportBundleSchema` trong V3 phải có `.optional()` hoặc `.default(...)` (hoặc hỗ trợ đọc cả `schemaVersion: 1` lẫn phiên bản mới) để tệp sao lưu đã xuất từ V2 / V2.1 nhập lại vào V3 không gặp bất kỳ lỗi Zod nào.

---

## 3. Phân loại Trung thực Toàn bộ Kho Học liệu & Trạng thái Kiểm định

> [!IMPORTANT]
> **Xác nhận trung thực về kiểm định con người (`0 HUMAN_REVIEWED`)**: Kiểm tra tự động trên toàn bộ `125` bài học, `258` bài tập, `153` thuật ngữ, `14` bài đọc tiếng Anh và `542` bài nhập khẩu upstream xác nhận có **đúng `0` mục mang trạng thái `HUMAN_REVIEWED`**. Mọi điểm số đánh giá trước đó ở bản V2 (`90,5/100`) là kiểm toán mô phỏng bởi AI, không phải kiểm định của giảng viên con người.

| Phân tầng nội dung | Nguồn dữ liệu | Số lượng xác thực | Phạm vi lịch học | Trạng thái biên soạn / dịch thuật | Trạng thái kiểm chứng hiện tại |
|---|---|---:|---|---|---|
| **1. Core Curriculum — Chặng 12 tuần đầu (`core-12w`)** | `content/lessons/phase-00..06/` | **67 bài học** (`2.735` phút bài học) | Tuần 1–12 (riêng phần cuối `proj-1` + cổng `assess-p06-mastery` sang Tuần 13) | `4 VIETNAMESE_AUTHORED` (`p00-01`, `p01-01..03`), `63 AI_TECHNICALLY_REVIEWED` | Đã qua kiểm tra schema 27 điểm (`validate:content`), chạy code mẫu (`verify:examples`), **chờ Professor V3 kiểm toán từng bài ở Giai đoạn 2** |
| **2. Core Curriculum — Chặng Mở rộng Nghề nghiệp & Nghiên cứu (`extension-post-w12`)** | `content/lessons/phase-07..11/` | **36 bài học** (`1.790` phút bài học) | Tuần 13–22 | `36 AI_TECHNICALLY_REVIEWED` | Đã qua `validate:content` & kiểm tra cú pháp/code mẫu; các bài yêu cầu GPU/Docker cần kiểm toán sâu về độ sâu toán học & thực hành ở Giai đoạn 2–3 |
| **3. Nhánh Song song — Track A (DSA) & Track B (Technical English) (`parallel-track`)** | `content/lessons/track-a/` (`10`) & `track-b/` (`12`) | **22 bài học** (`710` phút bài học) + **14 bài đọc tuần** | Đan xen từ Tuần 1–20 | `22 AI_TECHNICALLY_REVIEWED` + `14` bài đọc `AI_TECHNICALLY_REVIEWED` | Toàn bộ 22 bài chạy `PYODIDE_BROWSER`; tổng 125 bài (`67 + 36 + 22 = 125`) hợp thành đồ thị `CURRICULUM_GRAPH.json` |
| **4. Thư viện Tham khảo Nhập khẩu Tĩnh (`Reference Library`)** | `content/imported/` (`index.json` + `phases/phase-00..19.json`) | **542 bài tham khảo** | Không nằm trong lịch bắt buộc; tra cứu tùy chọn tại `/resources` | `542 ORIGINAL_ENGLISH` | `542 UNREVIEWED_IMPORT` (trích xuất văn bản tĩnh từ `rohitg00/ai-engineering-from-scratch` commit `f5c9b4ac...`, giấy phép MIT) |
| **5. Nguồn Học liệu Chính thống Liên kết Ngoài** | `content/resources/SOURCE_CATALOG.json` | **36 nguồn** | Tham khảo bổ trợ theo bài | Nguồn gốc tiếng Anh có hướng dẫn chương/mục cụ thể | `36/36` đạt `HTTP 200` tại thời điểm xác minh `2026-11-28`; chỉ mở liên kết ngoài, không sao chép trái phép sách có bản quyền |

---

## 4. Kiểm kê Chi tiết Phases, Modules, 125 Core Lessons & Ngân sách Thời gian

### 4.1. Bảng Tổng hợp 14 Phases / Tracks (`CURRICULUM_GRAPH.json` khớp 100% với tệp trên đĩa)
- **Tổng số Tracks**: `4` (`track-core`, `track-extension`, `track-a`, `track-b`)
- **Tổng số Phases**: `14` (`phase-00` đến `phase-11`, `track-a`, `track-b`)
- **Tổng số Modules**: `25` | **Tổng số Skills**: `25`
- **Tổng số Core Curriculum Lessons**: **`125/125`** (`0` bài thiếu trên đĩa, `0` bài thừa ngoài đồ thị)

| Phase ID | Phân vùng (`scope`) | Số Module | Số Bài học (Dải ID) | Tổng phút Bài học | Số Bài tập | Inline Quiz | Cổng Đánh giá | Dự án gắn kèm | AI Labs gắn kèm | Phân bố Runtime Bài học |
|---|---|---:|---|---:|---:|---:|---|---|---|---|
| `phase-00` | `core-12w` | 1 | **1** (`lesson-p00-01`) | 45 | 2 | 1 | `assess-diag-00` | — | — | `1` Pyodide |
| `phase-01` | `core-12w` | 3 | **16** (`lesson-p01-01`..`16`) | 635 | 33 | 16 | `assess-p01-mastery` | `mini-p01-cli-tracker` | — | `16` Pyodide |
| `phase-02` | `core-12w` | 2 | **10** (`lesson-p02-01`..`10`) | 375 | 21 | 10 | `assess-p02-mastery` | `mini-p02-data-cleaner` | — | `3` Pyodide, `7` CPU |
| `phase-03` | `core-12w` | 2 | **10** (`lesson-p03-01`..`10`) | 430 | 20 | 11 | `assess-p03-mastery` | `mini-p03-linalg-numpy-engine` | `lab-01, 02, 04` | `10` Pyodide |
| `phase-04` | `core-12w` | 2 | **10** (`lesson-p04-01`..`10`) | 410 | 21 | 10 | `assess-p04-mastery` | `mini-p04-sklearn-exp` | `lab-03, 05, 06, 11` | `6` Pyodide, `4` CPU |
| `phase-05` | `core-12w` | 2 | **10** (`lesson-p05-01`..`10`) | 425 | 20 | 10 | `assess-p05-mastery` | `mini-p05-pytorch-loop` | `lab-07` | `2` Pyodide, `8` GPU |
| `phase-06` | `core-12w` | 2 | **10** (`lesson-p06-01`..`10`) | 415 | 20 | 10 | `assess-p06-mastery` | `proj-1-image-classifier` | `lab-08, 09, 10` | `3` Pyodide, `7` GPU |
| `phase-07` | `extension-post-w12` | 2 | **8** (`lesson-p07-01`..`08`) | 375 | 16 | 8 | `assess-p07-mastery` | `proj-2-visual-search` | `lab-12` | `2` Pyodide, `3` CPU, `2` GPU, `1` WSL2 |
| `phase-08` | `extension-post-w12` | 2 | **8** (`lesson-p08-01`..`08`) | 380 | 16 | 8 | `assess-p08-mastery` | `proj-3-rag-system` | `lab-14` | `7` CPU, `1` WSL2 |
| `phase-09` | `extension-post-w12` | 2 | **8** (`lesson-p09-01`..`08`) | 415 | 16 | 8 | `assess-p09-mastery` | — | `lab-13` | `2` Pyodide, `6` GPU |
| `phase-10` | `extension-post-w12` | 2 | **6** (`lesson-p10-01`..`06`) | 310 | 12 | 6 | `assess-p10-mastery` | — | `lab-15` | `1` Pyodide, `4` GPU, `1` WSL2 |
| `phase-11` | `extension-post-w12` | 1 | **6** (`lesson-p11-01`..`06`) | 310 | 13 | 6 | `assess-p11-mastery` | `proj-research-ext` | — | `4` CPU, `2` GPU |
| `track-a` | `parallel-track` | 1 | **10** (`lesson-dsa-01`..`10`) | 420 | 21 | 10 | `assess-dsa-mastery` | — | — | `10` Pyodide |
| `track-b` | `parallel-track` | 1 | **12** (`lesson-eng-01`..`12`) | 290 | 27 | 12 | `assess-eng-mastery` | — | — | `12` Pyodide |
| **Tổng** | **14 Phases** | **25** | **125 bài học** | **5.235p** | **258** | **126** | **14 đề** | **9 dự án** | **15 Labs** | `68` Pyodide, `25` CPU, `29` GPU, `3` WSL2 |

### 4.2. Bảng Kiểm kê Toàn bộ 25 Modules (`MODULES`)
| STT | Mã Module | Phase | Tên Module (Tiếng Việt) | Số bài | Tổng phút | Danh sách Lesson IDs |
|---:|---|---|---|---:|---:|---|
| 1 | `mod-p00-onboarding` | `phase-00` | Chẩn đoán & Định hướng | 1 | 45 | `lesson-p00-01` |
| 2 | `mod-p01-syntax-control` | `phase-01` | Cú pháp lõi & Luồng điều khiển (C++ -> Python) | 5 | 190 | `lesson-p01-01` .. `lesson-p01-05` |
| 3 | `mod-p01-collections-funcs` | `phase-01` | Cấu trúc dữ liệu, Hàm & File I/O | 6 | 250 | `lesson-p01-06` .. `lesson-p01-11` |
| 4 | `mod-p01-oop-debug` | `phase-01` | OOP, Ngoại lệ, Gỡ lỗi & Kiểm thử | 5 | 195 | `lesson-p01-12` .. `lesson-p01-16` |
| 5 | `mod-p02-tooling-git` | `phase-02` | PowerShell Windows 11, Git & .venv | 4 | 135 | `lesson-p02-01` .. `lesson-p02-04` |
| 6 | `mod-p02-data-stack` | `phase-02` | NumPy, Pandas, SQL & REST API | 6 | 240 | `lesson-p02-05` .. `lesson-p02-10` |
| 7 | `mod-p03-linalg` | `phase-03` | Đại số tuyến tính cho AI | 4 | 175 | `lesson-p03-01` .. `lesson-p03-04` |
| 8 | `mod-p03-prob-calc` | `phase-03` | Xác suất, Giải tích Gradient & Hàm mất mát | 6 | 255 | `lesson-p03-05` .. `lesson-p03-10` |
| 9 | `mod-p04-ml-hygiene-linear` | `phase-04` | Chống rò rỉ dữ liệu & Mô hình tuyến tính | 5 | 210 | `lesson-p04-01` .. `lesson-p04-05` |
| 10 | `mod-p04-eval-ensembles` | `phase-04` | Điều chuẩn, Thước đo ML & Ensembles | 5 | 200 | `lesson-p04-06` .. `lesson-p04-10` |
| 11 | `mod-p05-dl-core` | `phase-05` | PyTorch Tensors, MLP & Backpropagation | 5 | 215 | `lesson-p05-01` .. `lesson-p05-05` |
| 12 | `mod-p05-dl-ops` | `phase-05` | DataLoader, Training Loop AMP & 8GB VRAM | 5 | 210 | `lesson-p05-06` .. `lesson-p05-10` |
| 13 | `mod-p06-cv-conv` | `phase-06` | Ảnh số, Tích chập 2D & CNN từ đầu | 5 | 205 | `lesson-p06-01` .. `lesson-p06-05` |
| 14 | `mod-p06-cv-transfer` | `phase-06` | Transfer Learning, Đánh giá & Error Analysis CV | 5 | 210 | `lesson-p06-06` .. `lesson-p06-10` |
| 15 | `mod-p07-retrieval` | `phase-07` | Vector Embeddings, ANN & FAISS | 5 | 230 | `lesson-p07-01` .. `lesson-p07-05` |
| 16 | `mod-p07-clip-eval` | `phase-07` | Milvus, CLIP/OpenCLIP & Thước đo Truy xuất | 3 | 145 | `lesson-p07-06` .. `lesson-p07-08` |
| 17 | `mod-p08-rag-core` | `phase-08` | Chunking, Hybrid Retrieval & Grounded RAG | 5 | 235 | `lesson-p08-01` .. `lesson-p08-05` |
| 18 | `mod-p08-prod-security` | `phase-08` | FastAPI, Docker & Bảo mật Hệ thống AI | 3 | 145 | `lesson-p08-06` .. `lesson-p08-08` |
| 19 | `mod-p09-attention-vit` | `phase-09` | Attention, Transformers & Vision Transformers | 4 | 205 | `lesson-p09-01` .. `lesson-p09-04` |
| 20 | `mod-p09-vlm-lora` | `phase-09` | CLIP Internals, VLMs & LoRA 8GB VRAM | 4 | 210 | `lesson-p09-05` .. `lesson-p09-08` |
| 21 | `mod-p10-detection-seg` | `phase-10` | Object Detection, Segmentation & IoU/Dice | 3 | 145 | `lesson-p10-01` .. `lesson-p10-03` |
| 22 | `mod-p10-sam-tao` | `phase-10` | SAM & NVIDIA TAO Toolkit (WSL2/Docker) | 3 | 165 | `lesson-p10-04` .. `lesson-p10-06` |
| 23 | `mod-p11-research` | `phase-11` | Đọc Paper, Thực nghiệm, Ablations & Nghiên cứu | 6 | 310 | `lesson-p11-01` .. `lesson-p11-06` |
| 24 | `mod-track-a-dsa` | `track-a` | Track A: Cấu trúc dữ liệu & Giải thuật | 10 | 420 | `lesson-dsa-01` .. `lesson-dsa-10` |
| 25 | `mod-track-b-english` | `track-b` | Track B: Tiếng Anh kỹ thuật cho AI | 12 | 290 | `lesson-eng-01` .. `lesson-eng-12` |

*(Hồ sơ chi tiết từng bài trong đủ 125 bài — gồm `titleVi`, `titleEn`, `estMinutes`, `scheduledWeeks`, `translationStatus`, `executionRuntime`, `requiredPackages`, `prerequisites`, `skillIds`, `guidedPracticeExerciseId`, `independentPracticeExerciseIds` — được xuất đầy đủ tại mảng `coreCurriculumLessons` trong [curriculum_inventory.json](file:///d:/Code%20Web/StudyAI/docs/v3/evidence/curriculum_inventory.json)).*

### 4.3. Phân tích Lịch học 22 Tuần (`WEEKLY_PLAN.json`) & Phát hiện về Ngân sách 420 Phút/Tuần
- **Trần mỗi tuần**: `420 phút` (`0/22` tuần vượt trần; tuần cao nhất là Tuần 11 với `415 phút`, thấp nhất là Tuần 12 với `335 phút`).
- **Tổng thời lượng 12 tuần đầu (`Weeks 1–12`)**: **`4.680 phút`** (`78,0 giờ` <= trần cứng `5.040 phút = 84 giờ`), trong đó dành `660 phút` cho hoạt động ôn tập chủ động (`review`). *(Lưu ý lịch sử: Ở bản V2 gốc con số này là `4.720 phút` vì xếp `assess-p06-mastery` `40 phút` ở Tuần 12 trước khi `proj-1-image-classifier` hoàn tất; bản V2.1 `7191d02` đã chuyển `assess-p06-mastery` sang Tuần 13 ngay sau phần 2 của `proj-1-image-classifier`, đưa tổng Tuần 1–12 về đúng `4.680 phút` và đồng bộ với `CURRICULUM_SPEC.md`).*
- **Tổng thời lượng toàn lịch 22 tuần (`Weeks 1–22`)**: **`8.515 phút`** (`141,9 giờ`), gồm:
  - `5.235 phút` cho `125` bài học (`lesson`)
  - `535 phút` cho `14` bài đánh giá (`assessment`)
  - `1.585 phút` cho `9` dự án (`project`)
  - `1.160 phút` cho ôn tập ngắt quãng (`review`)
- **Phát hiện quan trọng cần đối chiếu ở Giai đoạn 2 & 3 (Ẩn số thời gian làm bài tập)**:
  - Trong `WEEKLY_PLAN.json`, mỗi bài học được cấp đúng số phút bằng `lesson.estMinutes` (`20–55 phút`, tổng `5.235 phút`).
  - Tuy nhiên, `258` bài tập trong `content/exercises/*.json` cũng khai báo trường `estMinutes` riêng với tổng cộng **`1.591 phút`** (và `14` bài đọc tiếng Anh ở `/english` có bài đọc + câu hỏi riêng ngoài bài học `lesson-eng-*`). Nếu một sinh viên quên cú pháp Python phải vừa đọc lý thuyết 27 mục, chạy code mẫu, vừa tự giải 2–3 bài tập L1–L5 + debug lỗi từ trang trắng, tổng thời gian thực tế có nguy cơ vượt `lesson.estMinutes` nếu độ dài bài đọc hoặc số bài bắt buộc không được cân đối kỹ trong Giai đoạn 3.

---

## 5. Kiểm kê Bài tập, Quiz Nội tuyến, Cổng Mastery, Dự án & Phòng thí nghiệm AI

### 5.1. Kho Bài tập Thực hành (`258` Bài tập — `content/exercises/*.json`)
- **Phân bố theo tệp nguồn** (`0` ID trùng lặp giữa các tệp):
  - `phase-00-02.json`: `47` bài
  - `phase-01-vertical.json`: `9` bài
  - `phase-03-06.json`: `81` bài
  - `phase-07-11-tracks.json`: `121` bài
- **Phân loại hình thức (`modality`) & cấp độ (`L1–L5`)**:
  - **Nhóm viết/sửa code (`164` bài)**: `COLD_START` (`88` bài — toàn bộ ở `L5`), `DEBUG_REPAIR` (`43` bài — toàn bộ ở `L4`), `FILL_BLANK` (`33` bài — `32` bài `L3` và `1` bài `L1`).
  - **Nhóm trắc nghiệm khái niệm & đọc hiểu truy vết (`94` bài)**: `MCQ` (`63` bài `L1`), `PREDICT_OUTPUT` (`31` bài `L2`).
- **Môi trường thực thi (`executionRuntime`) & Thư viện Pyodide Cục bộ**:
  - Tính trên cả `258` bài: `185 PYODIDE_BROWSER`, `22 LOCAL_PYTHON_CPU` (đều là bài `MCQ`/`PREDICT_OUTPUT`), `48 LOCAL_RTX4060_GPU`, `3 LOCAL_WSL2_DOCKER` (đều là bài `MCQ`/`PREDICT_OUTPUT`).
  - Tính riêng trên **`164` bài viết/sửa code**:
    - **`138` bài chạy trực tiếp trên trình duyệt (`PYODIDE_BROWSER`)**, trong đó có đúng **`42` bài yêu cầu wheel cục bộ** (**`40` bài `numpy`** + **`2` bài `sqlite3`**: `ex-p02-09-sqlite-query`, `ex-p02-09-sqlite-agg`). Nếu tính cả bài `MCQ`/`PREDICT_OUTPUT` gắn nhãn Pyodide, có `48` bài khai báo `numpy` và `2` bài khai báo `sqlite3`.
    - **`26` bài chạy Python/PyTorch GPU cục bộ (`LOCAL_RTX4060_GPU`)**, xác minh qua script `npm run verify:exercise -- <exerciseId> <file.py>` sinh biên lai `AIFORGE-RECEIPT-V1`.
- **Bộ kiểm thử & Thang gợi ý 6 tầng**:
  - `174` test cases hiển thị (`VISIBLE`) + `164` test cases ẩn (`HIDDEN`) = **`338` test cases**, kèm **`180` biến thể sai (`negativeMutants`)** phủ 100% (`164/164`) bài code.
  - `258/258` bài có đủ 6 tầng gợi ý (`L1–L6`). Tuy nhiên, kiểm tra tự động ghi nhận tồn đọng `AUD-11`: có **`14` bài code** mà gợi ý `L4` vẫn chứa biểu thức Python/comprehension/f-string/SQL khá sát lời giải, và **`19` bài ở Phase 1–2** có gợi ý `L4` dùng cụm khuôn mẫu máy móc `"biểu thức tương ứng"` cần được biên tập lại tự nhiên, giàu tính sư phạm hơn ở Giai đoạn 3.

### 5.2. Câu hỏi Kiểm tra Nhanh Nội tuyến (`Inline Lesson Quiz Checks`)
- **Tổng số**: **`126` câu** trên `125` bài học (`124` bài có 1 câu, `1` bài ở `phase-03` có 2 câu).
- **Phân bố vị trí đáp án đúng (`correctIndex`)**: `Index 0`: `31` (`24,6%`), `Index 1`: `33` (`26,2%`), `Index 2`: `32` (`25,4%`), `Index 3`: `30` (`23,8%`) — hoàn toàn cân bằng, không thiên lệch vị trí.

### 5.3. Bài Đánh giá & Cổng Thông thạo (`14` Đề — `content/assessments/*.json`)
- **Tổng số**: **`14` đề** (`102` câu hỏi tổng cộng: `44 SINGLE_CHOICE`, `17 NUMERIC`, `15 CODE_DEBUG`, `13 MULTI_SELECT`, `13 RUBRIC_SELF_REVIEW`).
  1. **Chẩn đoán đầu vào (`assess-diag-00`, `30 phút`, Tuần 1)**: `21` câu phủ đủ 7 miền (`D1_CPP_LOGIC`, `D2_PY_SYNTAX`, `D3_CODE_REPAIR`, `D4_GIT_CLI`, `D5_MATH_AI`, `D6_ML_HYGIENE`, `D7_TECH_ENGLISH`). Nếu người học đạt `>= 85%` ở cả `D2_PY_SYNTAX` và `D3_CODE_REPAIR` (`QUICK_REVIEW`), hệ thống cấp tín chỉ miễn 8 bài cơ bản `lesson-p01-01..08` và xếp học thẳng từ `lesson-p01-09` (bẫy tham chiếu & đối số mặc định khả biến).
  2. **13 Cổng Mastery (`MASTERY_GATE`, `examModeDefault: true`, ngưỡng đạt `passThreshold = 0.80`)**: Gồm `assess-p01-mastery` đến `assess-p11-mastery`, `assess-dsa-mastery` và `assess-eng-mastery` (`5–7` câu/đề). Mọi cổng đều có ít nhất `1` câu `CODE_DEBUG` bắt buộc chạy qua bộ test (`assess-p02-mastery` có `2` câu `CODE_DEBUG`) — nếu trượt `CODE_DEBUG`, cổng tự động không đạt dù điểm trắc nghiệm đủ 80%.

### 5.4. Hệ thống 9 Dự án Thực hành (`content/projects/PROJECTS_STUDIO.json` & `projects/*`)
Tất cả `9/9` dự án đều có thư mục riêng trong `projects/` với tách biệt `starter/` (chứa `NotImplementedError`/khung sườn), `reference/` (lời giải chuẩn) và `tests/` (`50/50` tệp xem trước trong `PROJECTS_STUDIO.json` khớp 100% với tệp trên đĩa):

| Mã Dự án (`CURRICULUM_GRAPH`) | Loại | Thư mục trên đĩa | Phase / Tuần | Thời lượng | Môi trường | Số mốc | Tệp Preview (Starter+Ref) | Tiên quyết mở khóa |
|---|---|---|---|---:|---|---:|---:|---|
| `mini-p01-cli-tracker` | `mini-project` | `projects/mini-01-cli-tracker` | `phase-01` / W3 | 75p | `PYODIDE_BROWSER` | 3 | 2 + 2 | `lesson-p01-16` |
| `mini-p02-data-cleaner` | `mini-project` | `projects/mini-02-data-cleaner` | `phase-02` / W5 | 75p | `LOCAL_PYTHON_CPU` | 3 | 2 + 2 | `lesson-p02-09`, `lesson-p02-10` |
| `mini-p03-linalg-numpy-engine` | `mini-project` | `projects/mini-03-linalg-numpy-engine` | `phase-03` / W7 | 75p | `PYODIDE_BROWSER` | 3 | 2 + 2 | `lesson-p03-10` |
| `mini-p04-sklearn-exp` | `mini-project` | `projects/mini-04-sklearn-exp` | `phase-04` / W8 | 75p | `LOCAL_PYTHON_CPU` | 3 | 2 + 2 | `lesson-p04-10` |
| `mini-p05-pytorch-loop` | `mini-project` | `projects/mini-05-pytorch-loop` | `phase-05` / W10 | 85p | `LOCAL_RTX4060_GPU` | 3 | 2 + 2 | `lesson-p05-10` |
| `proj-1-image-classifier` | `portfolio-project` | `projects/project-1-image-classifier` | `phase-06` / W12–13 | 280p | `LOCAL_RTX4060_GPU` | 3 | 4 + 4 | `lesson-p06-10` |
| `proj-2-visual-search` | `portfolio-project` | `projects/project-2-visual-search` | `phase-07` / W14–15 | 300p | `LOCAL_RTX4060_GPU` | 3 | 4 + 4 | `lesson-p07-08`, `proj-1-image-classifier` |
| `proj-3-rag-system` | `portfolio-project` | `projects/project-3-rag-system` | `phase-08` / W17–18 | 300p | `LOCAL_PYTHON_CPU` | 3 | 5 + 5 | `lesson-p08-08` |
| `proj-research-ext` | `research-extension` | `projects/research-extension` | `phase-11` / W22 | 320p | `LOCAL_RTX4060_GPU` | 3 | 2 + 2 | `assess-p11-mastery`, `lesson-p09-08`, `lesson-p10-06`, `proj-2-visual-search` |

- **Ghi chú trung thực về Dự án & Nghiên cứu**: `ProjectStudioClient` hiện hiển thị cả tab *Starter* và tab *Reference* trên cùng màn hình dự án (cần lưu ý yêu cầu Giai đoạn 4 của V3: *không đưa full solution ngay đầu* để tránh người học sao chép thụ động). Riêng `projects/research-extension/research_blueprints.json` có `4` bản thiết kế đề tài nghiên cứu vừa sức RTX 4060 8GB, nhưng script `run_ablation.py` mẫu hiện mới chạy mô hình tuyến tính giả lập 4 chiều (4D linear probe).

### 5.5. 15 Phòng thí nghiệm Tương tác Toán & AI (`src/lib/labs/engines.ts`)
Toàn bộ **`15/15` AI Labs** đều tính toán xác định trên trình duyệt, gắn nhãn công bố trung thực *"Mô phỏng toán học trong trình duyệt — không phải huấn luyện GPU thật"*, có hướng dẫn tham số, kịch bản thí nghiệm và 1 câu hỏi kiểm tra bản chất đi kèm:
1. `lab-01-vector-cosine` (`phase-03` -> `lesson-p03-01`): Vector, Tích vô hướng & Cosine Similarity
2. `lab-02-matrix-mult` (`phase-03` -> `lesson-p03-02`): Nhân ma trận & Kiểm tra Shape $(M \times K) \cdot (K \times N)$
3. `lab-03-linear-regression` (`phase-04` -> `lesson-p04-02`): Hồi quy tuyến tính & Hàm mất mát MSE
4. `lab-04-gradient-descent` (`phase-03` -> `lesson-p03-08`): Gradient Descent & Bẫy Learning Rate phân kỳ
5. `lab-05-decision-boundary` (`phase-04` -> `lesson-p04-03`): Biên quyết định Tuyến tính & Xác suất Sigmoid
6. `lab-06-poly-overfitting` (`phase-04` -> `lesson-p04-06`): Bias-Variance, Overfitting & Ridge Regularization
7. `lab-07-nn-forward` (`phase-05` -> `lesson-p05-03`): Forward Pass Mạng nơ-ron 2 tầng (ReLU + BCE)
8. `lab-08-rgb-tensor` (`phase-06` -> `lesson-p06-01`): Ma trận Pixel RGB & Chuẩn hóa Tensor `[0, 1]` / ImageNet
9. `lab-09-conv2d` (`phase-06` -> `lesson-p06-03`): Tích chập 2D (Kernels, Padding & Stride)
10. `lab-10-pooling` (`phase-06` -> `lesson-p06-04`): Max Pooling vs Average Pooling Downsampling
11. `lab-11-confusion-matrix` (`phase-04` -> `lesson-p04-08`): Confusion Matrix & Đánh đổi Precision / Recall
12. `lab-12-vector-search` (`phase-07` -> `lesson-p07-02`): Tìm kiếm Vector Cosine & Xếp hạng Top-K
13. `lab-13-attention` (`phase-09` -> `lesson-p09-01`): Scaled Dot-Product Attention ($Q, K, V$)
14. `lab-14-rag-chunking` (`phase-08` -> `lesson-p08-02`): RAG Chunk Size, Overlap & Độ phủ trích dẫn
15. `lab-15-iou-dice` (`phase-10` -> `lesson-p10-03`): Thước đo Phân vùng Ảnh — IoU & Dice Score

---

## 6. Kiểm kê Thuật ngữ Song ngữ, Tiếng Anh Kỹ thuật, DSA & Ma trận Nghề nghiệp

### 6.1. Từ điển Thuật ngữ (`153`), Tiếng Anh Kỹ thuật (`Track B`) & DSA (`Track A`)
- **Từ điển song ngữ (`content/glossary/*.json`)**: Tổng cộng **`153` thuật ngữ** không trùng lặp (`GLOSSARY.json`: `43`, `glossary-p03-06.json`: `47`, `glossary-p07-11.json`: `63`), trải trên 19 chuyên mục, 100% gắn `AI_TECHNICALLY_REVIEWED`, trong đó có `34` mục kèm phép liên hệ trực tiếp sang C++ (`cppAnalogyVi`).
- **Track B — Tiếng Anh Kỹ thuật cho AI**:
  - **`12` bài học chính khóa** (`lesson-eng-01` .. `lesson-eng-12`, tổng `290 phút`, `27` bài tập thực hành, cổng `assess-eng-mastery`).
  - **`14` bài đọc hiểu chuyên ngành theo tuần** trong [readings.json](file:///d:/Code%20Web/StudyAI/content/english/readings.json) (`reading-w01` .. `reading-w12`, `reading-w18`, `reading-w20`), tổng cộng `56` mục từ vựng ngữ cảnh và `28` câu hỏi đọc hiểu + đề bài tự tóm tắt có rubric.
- **Track A — Cấu trúc Dữ liệu & Giải thuật Python (`DSA`)**:
  - **`10` bài học chính khóa** (`lesson-dsa-01` .. `lesson-dsa-10`, tổng `420 phút = 7 giờ`, `21` bài tập chạy Pyodide trình duyệt, cổng `assess-dsa-mastery` ở Tuần 16). Bao phủ độ phức tạp Big-O, Two Pointers/Sliding Window, Hash Map, Stack/Queue/Deque, Đệ quy/Backtracking, Binary Search, Linked List, Cây nhị phân, BFS/DFS đồ thị và Quy hoạch động cơ bản.

### 6.2. Ma trận Kỹ năng Nghề nghiệp (`CAREER_SKILL_MATRIX.json`) & Trạng thái Xác minh JD
Toàn bộ **`3` mục tiêu nghề nghiệp** gồm **`13` nhóm yêu cầu** và **`8` câu hỏi phỏng vấn chuyên sâu** ([CAREER_PREP.json](file:///d:/Code%20Web/StudyAI/content/career/CAREER_PREP.json)), tách bạch nghiêm ngặt bằng chứng từ JD thật với khuyến nghị sư phạm suy luận:

| Mục tiêu | Vai trò & Đơn vị | Chân trời dự kiến | Tổng yêu cầu | Phân loại Trạng thái Nhận thức luận (`epistemic_status`) | Ghi chú Xác minh Nguồn JD Thực tế |
|---|---|---|---:|---|---|
| **Target A** (`career-fpt-ai-intern`) | AI Engineer Intern — FPT Software / FPT Smart Cloud (Hà Nội / Landmark72) | Ngắn-trung hạn (Tuần 24–30+ sau Core + Projects 1–3) | **6** | `4 HISTORICAL`, `2 INFERRED_PREPARATION` (`0` JD trực tiếp Landmark72 đang mở do cổng `career.fpt-software.com` trả HTTP 403 với client tự động) | Đối chiếu từ các tin tuyển dụng FPT Jobs công khai đã hết hạn (`HTTP 200`, gắn nhãn `HISTORICAL`) và thông báo FPT AI Residency chính thức; riêng chi tiết DSA phỏng vấn và FAISS/Milvus tại Landmark72 được gắn nhãn trung thực là **`INFERRED_PREPARATION`**. |
| **Target B** (`career-nvidia-tao-research`) | AI Research Intern — TAO Multi-Modal Model Development (NVIDIA) | Nâng cao (Tuần 40–52+) | **4** | `3 VERIFIED_MANDATORY`, `1 VERIFIED_PREFERRED` | Xác minh trực tiếp nguyên văn trên tin tuyển dụng sống của NVIDIA (`jobs.nvidia.com/careers/job/893396530651`, `HTTP 200` ngày `2026-11-28`) và trang tài liệu chính thức NVIDIA TAO Toolkit (nêu rõ yêu cầu Linux hoặc Windows 11 WSL2 + Docker). |
| **Target C** (`career-qualcomm-residency`) | Qualcomm AI Research Residency (Vietnam / Global Track) | Dài hạn (Năm cuối / Mới tốt nghiệp) | **3** | `2 VERIFIED_MANDATORY`, `1 UNKNOWN_UNVERIFIED` | Xác minh tiêu chí chương trình chính thức từ `qualcomm.com` (GPA tối thiểu `>= 3.2/4.0` hoặc `8.0/10` — sinh viên hiện đạt `3.36/4.0`, thành thạo Toán, Python/PyTorch và tiếng Anh nghiên cứu); lịch mở đợt tuyển và chỉ tiêu cụ thể sau năm 2026 được gắn nhãn trung thực là **`UNKNOWN_UNVERIFIED`**. |

---

## 7. Nguồn gốc Upstream, Tuân thủ Giấy phép & Đối sánh với Nền tảng Cũ

### 7.1. Kiểm tra Upstream (`reference/upstream-aifs`) & Tuân thủ Giấy phép
- **Repository gốc**: `https://github.com/rohitg00/ai-engineering-from-scratch.git` (`Copyright (c) 2026 Rohit Ghumare`, giấy phép gốc **MIT License**).
- **Xác minh trạng thái Git chỉ đọc**: `HEAD` khớp chính xác SHA `f5c9b4ac005ef93cc2200b565387f658660859e9`, cây thư mục sạch (`git status --porcelain` rỗng), nằm trong `.gitignore`. **Tuyệt đối không một script, hook, `.claude/`, `skills/` hay lệnh `npm`/`python` nào trong `reference/upstream-aifs/` được thực thi.**
- **Ranh giới nhập khẩu an toàn & Bản quyền**:
  - Đúng **`542` bài học** thuộc `phases/phase-00..19` của upstream được trích xuất tĩnh thành chuỗi văn bản trơ vào `content/imported/` (`index.json` + 20 tệp `phases/phase-00.json..phase-19.json`), giữ đầy đủ `sourceRepo`, `sourceCommit`, `originalPath`, `license: "MIT"`, `translationStatus: "ORIGINAL_ENGLISH"` và `reviewStatus: "UNREVIEWED_IMPORT"`.
  - Thư mục `manuals/` của upstream (đặc biệt `manuals/docker-sandboxes-101/research/sources/LICENSES.md` Mục 2.4 chứa đoạn trích `docker/sbx-releases` **Proprietary — All rights reserved**) cùng toàn bộ tệp thực thi/nhị phân (`.o`, `.pyc`, `.class`, `.dylib`, `.stripped`) **đã bị loại trừ hoàn toàn**, không nhập vào AI Forge.
  - Gốc dự án có đầy đủ [LICENSE](file:///d:/Code%20Web/StudyAI/LICENSE) (MIT) và [THIRD_PARTY_NOTICES.md](file:///d:/Code%20Web/StudyAI/THIRD_PARTY_NOTICES.md) ghi công tác giả upstream và liệt kê rõ `3` nguồn ngoài mang giấy phép **CC BY-NC-SA** (`Pro Git`, `MIT Missing Semester`, `MIT OCW` — chỉ dẫn link học cá nhân, không sao chép thương mại).

### 7.2. Bảng Đối sánh Trực diện: Nền tảng Cũ vs Upstream Gốc vs AI Forge Hiện tại (Baseline V3)

| Tiêu chí đối sánh | Nền tảng Cũ (`ai-engineering-from-scratch-plum.vercel.app`) | Repo Upstream Gốc (`rohitg00/ai-engineering-from-scratch`) | Hiện trạng AI Forge V2.1 + Codex UX (Baseline đầu vào V3) |
|---|---|---|---|
| **Nguồn & Commit** | Fork `Dbinh05` tại commit `b127165ab025` | Upstream gốc tại `f5c9b4ac005ef93cc2200b565387f658660859e9` | Nhánh `codex/ai-forge-workspace-ux` tại `7191d02` (+ 8 tệp UX chưa commit) |
| **Quy mô bài học** | `503` bài / `20` phases (`~1.054,5 giờ` khai báo; Phase 19 chiếm `620 giờ`) | `542` bài dưới `phases/` (`20` phases) | **`125` bài Core tiếng Việt chọn lọc** (`14` phases, `25` modules) + **`542` bài upstream** tách riêng làm thư viện tra cứu chỉ đọc |
| **Ngôn ngữ & Trạng thái duyệt** | `316` bản dịch máy (`62,8%`), `187` bài chưa dịch (`37,2%`), **`0` người duyệt**; mặc định `?lang=vi` bị **trắng nội dung (`0 byte`)** ở 187 bài chưa dịch | `100%` tiếng Anh gốc | `125/125` bài tiếng Việt cấu trúc 27 điểm (`121 AI_TECHNICALLY_REVIEWED`, `4 VIETNAMESE_AUTHORED`), **`0 HUMAN_REVIEWED`**; thư viện tham khảo gắn rõ `ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT` |
| **Chuyển đổi C++ -> Python & Chống lệ thuộc AI** | Không có (thậm chí dùng cả Julia ở bài Đại số tuyến tính đầu tiên); chỉ đọc thụ động | Không thiết kế riêng cho sinh viên C++ quên cú pháp Python | Có chẩn đoán 7 miền (`assess-diag-00`), cầu nối C++ -> Python (aliasing, slicing, mutable default, traceback), bài tập 5 hình thức `L1–L5`, `180` negative mutants và thang gợi ý 6 bậc |
| **Thực thi Code, Toán & Mô phỏng** | `0` thẻ `<script>` phía client, không có sandbox Python, không có KaTeX/MathML (công thức Unicode thô, hình vẽ ASCII) | Mã nguồn tĩnh trên repo | Pyodide 0.29.5 Web Worker chạy cục bộ (kèm wheel NumPy & SQLite local), Monaco Editor 0.58.0 local, KaTeX công thức toán, **15 AI Labs tương tác SVG** & **9 dự án TDD** |
| **Lưu tiến độ & Hạ tầng** | `/login` và `/register` lỗi **HTTP 503** do thiếu PostgreSQL local; mất hoàn toàn khả năng lưu tiến độ và nộp quiz | Tĩnh / không có hệ thống lưu tiến độ cá nhân hóa | Local-first 100% trên trình duyệt với **Dexie IndexedDB (`AIForgeV2DB`)** nguyên tử + xuất/nhập JSON `BackupExportBundle` v1 |
| **Quản lý Quỹ thời gian 420p/tuần & Phần cứng** | Không có lịch học 7h/tuần, không tính giới hạn Windows 11 / RTX 4060 8GB VRAM | Không giới hạn theo 420p/tuần hay Windows 11 8GB VRAM | Lịch chuẩn `4.680 phút` trong 12 tuần đầu (`<= 420 phút/tuần`), ghi chú rõ PowerShell `;`, `.venv`, `faiss-cpu` trên Windows, AMP `fp16` cho 8GB VRAM và WSL2/Docker cho NVIDIA TAO |

---

## 8. Tóm tắt Các Điểm Cần Lưu ý Cho Giai đoạn 2–4

1. **Bảo toàn tuyệt đối công sức của Codex**: Giữ nguyên 8 tệp giao diện/test trên `codex/ai-forge-workspace-ux`; khôi phục hỗ trợ `prefers-reduced-motion: reduce` an toàn cho các thành phần ngoài `.study-resume-arrow` và mở rộng dữ liệu chỉ mục cho `searchCurriculum()` trên thanh tìm kiếm toàn cục (`258` bài tập & `153` thuật ngữ thay vì `9` & `43`).
2. **Trọng tâm nâng cấp học thuật & sư phạm (Giai đoạn 2–3)**:
   - Xử lý triệt để `AUD-11` (`14` gợi ý `L4` lộ biểu thức code và `19` gợi ý `L4` khuôn mẫu `"biểu thức tương ứng"`).
   - Kiểm tra độ chân thực của tổng thời lượng học (`lesson.estMinutes = 5.235p` so với `exercise.estMinutes = 1.591p`) khi sinh viên thực sự tự gõ code và gỡ lỗi trong trần `420 phút/tuần`.
3. **Trọng tâm nâng cấp trải nghiệm Learning IDE & Dự án (Giai đoạn 4)**:
   - Bổ sung 6 chế độ học rõ rệt và công cụ **Explain My Error** trung thực (phân tích lỗi rule-based/deterministic cho người học C++ sang Python, không mạo nhận LLM).
   - Cải tiến `ProjectStudioClient` để khóa/ẩn hợp lý mã `reference/` theo từng milestone thay vì đặt tab lời giải đầy đủ ngay cạnh tab starter từ phút đầu tiên.
