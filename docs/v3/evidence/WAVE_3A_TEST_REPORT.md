# BÁO CÁO KIỂM THỬ XÁC MINH WAVE 3A — AI FORGE V3

- **Giai đoạn**: Phase 3 — Wave 3A (`V3-P3-CURRICULUM-UPGRADE`: Nền tảng Chống Gian lận Mastery, DAG, Phản hồi Lỗi & Toàn bộ Lộ trình Python Recovery `Batch 01–02`)
- **Đơn vị kiểm thử độc lập**: `AGENT 3 — TESTER`
- **Thời điểm xác minh**: `2026-12-05T22:15:00+07:00` → `2026-12-05T22:45:00+07:00`
- **Tệp nhật ký thực thi gốc**:
  - `docs/v3/evidence/logs/05-wave3a-pre-e2e.log` (Lượt kiểm tra đầu tiên — bắt được `WAVE3A-QA-01` & `WAVE3A-QA-02`)
  - `docs/v3/evidence/logs/06-wave3a-build-e2e-run1.log` (Lượt E2E đầu tiên)
  - `docs/v3/evidence/logs/07-wave3a-final-suite.log` (Lượt xác minh toàn diện sau khi sửa triệt để — **100% PASS**)

---

## 1. Kết luận Nghiệm thu Kỹ thuật Wave 3A

**TRẠNG THÁI KỸ THUẬT WAVE 3A: VERIFIED (`PASS 100%` sau 1 vòng bắt lỗi & sửa lỗi khép kín `tester` → `builder` → `tester`)**

1. Trong lượt kiểm thử độc lập đầu tiên trên bản cài đặt Wave 3A (`#19`), `tester` đã phát hiện **2 lỗi thực tế nghiêm trọng** và yêu cầu `@builder` sửa ngay trong Wave 3A (`#24` → `#26`):
   - **`WAVE3A-QA-01` (P0 — Kẹt toàn bộ 9 dự án trên Project Studio)**: `scripts/verify-projects/verify.mjs --receipt <projectId>` ghép thẳng `projects/${projectId}` nên trả `exit 1` (`Unknown project directory`) trên toàn bộ 9 `projectId` chuẩn của đồ thị (`proj-1-image-classifier`, `mini-p01-cli-tracker`, `proj-research-ext`...) do tên thư mục trên đĩa khác tên node (`project-1-image-classifier`, `mini-01-cli-tracker`, `research-extension`...). Đã sửa bằng bảng ánh xạ hai chiều `resolveProjectLocation` và luôn ký biên lai theo `canonicalProjectId`.
   - **`WAVE3A-QA-02` (High — `V3-ACAD-006` lọt chép nguyên văn đề bài & lệch ngôn ngữ `eng-q5`)**: Hàm `validateRubricSelfReview` trong `src/lib/assessments/mastery.ts` vẫn trả `true` khi chép nguyên văn `promptMarkdownVi` của các câu có từ khóa trùng với `rubricChecklistVi` (như `p06-q6`) và đảo ngược điều kiện tiếng Anh ở `eng-q5`. Đã sửa triệt để và xác minh tự động trên **toàn bộ `13/13` câu `RUBRIC_SELF_REVIEW`**.
2. Sau khi `@builder` cập nhật (`#26`), toàn bộ chuỗi kiểm thử tĩnh, đơn vị, tích hợp, Python native (`.venv\stabilization-projects`), build production và Playwright Chromium E2E (**`18/18` ca, `retries: 0`**) đều đạt **`exit 0`**.

---

## 2. Bảng Kết quả Thực thi Lượt Cuối (`07-wave3a-final-suite.log`)

| STT | Lệnh thực thi | Exit Code | Thời gian | Kết quả xác minh chi tiết |
|---:|---|---:|---:|---|
| 1 | `npm.cmd run typecheck` | `0` | `2.45s` | `tsc --noEmit` — `0` lỗi kiểu trên toàn bộ mã nguồn + `tests/**` |
| 2 | `npm.cmd run lint` | `0` | `6.89s` | `eslint src` — `0` lỗi, `0` cảnh báo |
| 3 | `npm.cmd run validate:content` | `0` | `0.57s` | `125/125` lessons, **`273` exercises** (`+15` bài mới ở Phase 0–1), `14/14` assessments, `153` glossary, `14` English readings, `9/9` projects, `36` sources, `22` weeks (`0` dead-end DAG, `0` lỗi thứ tự lịch) |
| 4 | `npm.cmd run test:unit` | `0` | `14.78s` | Vitest `v5.1.2`: **`11/11` tệp kiểm thử PASS, `59/59` ca kiểm thử PASS** (bao gồm tệp mới `tests/unit/wave-3a-regressions.test.ts` với `6` nhóm kiểm thử hồi quy chống gian lận) |
| 5 | `npm.cmd run verify:examples` | `0` | `9.80s` | Tự động dùng `.venv\stabilization-projects\Scripts\python.exe`: Lessons `regular=93, gpu=29, syntax_only=3` (chỉ còn đúng 3 bài `LOCAL_WSL2_DOCKER`; **cả 4 bài Phase 4 `lesson-p04-01/04/09/10` từng lỗi ở Baseline nay đều chạy thật và PASS**); Exercises **`178/178` coding PASS** (`152` Pyodide + `26` GPU, `0` syntax_only); Negative checks: `empty=178, starter=178, mutants=213`; Assessment `CODE_DEBUG`: `15/15` |
| 6 | `npm.cmd run verify:projects` | `0` | `20.31s` | `9/9` bản tham chiếu PASS (**`57/57` test, `0` skip**), `9/9` bản starter FAIL đúng thiết kế |
| 7 | `npm.cmd run build` | `0` | `10.59s` | Next.js `16.4.6` (Turbopack): `11/11` trang tĩnh + route động; chunk JS tĩnh lớn nhất `1eqdgvdclsx_9.js` = **`420.9 KB < 500 KB`** |
| 8 | `npm.cmd run test:e2e -- --reporter=list` (`CI=1`) | `0` | `140.98s` | Playwright Chromium (`workers=1`, `retries=0`): **`18/18` ca kiểm thử PASS** trên `9` tệp `.spec.ts` (gồm `152/152` bài tập code trình duyệt trong Production Worker, `42/42` bài `numpy`/`sqlite3`, `0` request ngoài `127.0.0.1:3000`) |

---

## 3. Các Kiểm thử Hồi quy Mới Đã Bổ sung trong `tests/**`

1. **`tests/unit/wave-3a-regressions.test.ts` (`6/6 PASS`)**:
   - **`V3-ACAD-002` & `USR-B-07`**: Xác minh bấm `"Đánh dấu đã đọc"` (`completedReading = true`) một mình không bao giờ đưa bài vào `completedRefIds`; giải mới `1/2` bài bắt buộc của `lesson-p00-01` giữ trạng thái `LEARNING`; giải đủ `2/2` mới mở khóa DAG.
   - **`V3-ACAD-002`, `007` & `020`**: Xác minh vết mở lời giải `L6` và vết chọn sai trắc nghiệm lần đầu trong `exerciseStates` chặn trạng thái `MASTERED` (chỉ đạt tối đa `ASSESSMENT_PASSED` dù qua cổng thi), không thể xóa vết bằng F5 reload, và chỉ khôi phục lên `MASTERED` khi tự giải sạch bài biến thể liên kết (`variantOfExerciseId`) với mức gợi ý `<= L4` (dùng `L5` trên bài biến thể vẫn bị chặn).
   - **`V3-ACAD-006`**: Quét toàn bộ **`13/13` câu `RUBRIC_SELF_REVIEW`** trên 13 cổng Mastery đảm bảo chép nguyên văn `promptMarkdownVi` đều trả `false`; câu chứa mệnh đề ngộ nhận ngược khoa học (`bật random augmentation trên tập validation`, `gọi model.train() khi đánh giá`) trả `false`; câu `eng-q5` từ chối văn bản tiếng Việt thuần túy và chấp nhận đoạn viết kỹ thuật tiếng Anh có ràng buộc phần cứng + con số định lượng.
   - **`V3-ACAD-009`**: Xác minh `verifyLocalExerciseReceipt` từ chối biên lai thật nếu mã trong trình soạn thảo bị sửa khác `codeSha256Prefix`; `verifyLocalProjectReceipt` từ chối văn bản giả mạo `"Ran 1 test OK"` / `"Ran 10 tests in 0.08s\n\nOK"`; và CLI `verify-projects/verify.mjs --receipt mini-p01-cli-tracker` sinh biên lai hợp lệ khớp `canonicalProjectId`.
   - **`V3-ACAD-005` & `USR-B-03`**: Xác minh `assess-diag-00` có `prerequisites = []` (hết deadlock chẩn đoán đầu vào) và `buildAdaptiveSchedule` xếp các bài luyện tập bổ trợ (`drill-p01-refs-memory`) **sau** bài nền tảng `lesson-p01-01`.
   - **`V3-ACAD-001` / `TECH-BASE-01`**: Gọi trực tiếp `scripts/check-examples/run-verify.mjs` xác nhận `exit 0` trên `.venv\stabilization-projects`.

2. **Cập nhật & mở rộng kiểm thử trình duyệt Playwright (`18/18 PASS`)**:
   - `tests/e2e/localhost-only.spec.ts`: Mở rộng kiểm thử Worker thực tế từ `138` lên **toàn bộ `152/152` bài tập code trình duyệt** (gồm 14 bài code mới của Wave 3A Phase 0–1 + `42` bài `numpy`/`sqlite3`) với `0` kết nối ra ngoài localhost.
   - `tests/e2e/v21-next-progress.spec.ts`:
     - Kiểm tra chặn bypass chỉ đọc bài trên `/learn/lesson-p00-01` (`Học tiếp` giữ nguyên `lesson-p00-01` cho tới khi giải đủ 2 bài tập lõi).
     - Bổ sung **Ca E2E số 16** kiểm chứng trực tiếp trên trình duyệt: Mở `L6` ở `ex-p01-01-debug-alias` → nhấn `F5` tải lại trang → nhãn cảnh báo `Đã mở L6 — lưu vết lâu dài` vẫn hiển thị từ IndexedDB `exerciseStates` → giải đủ 3 bài lõi với cổng Phase 1 đã qua nhưng bài học bị giữ ở `ASSESSMENT_PASSED` → giải sạch bài biến thể `ex-p01-01-variant-safe-replace` → trạng thái bài học lập tức nâng lên `MASTERED`.
   - `tests/e2e/m6-aud-remediation.spec.ts`: Kiểm chứng trên trình duyệt cả 2 lớp bảo vệ biên lai bài tập GPU (`codeSha256Prefix` lệch mã trình soạn thảo bị từ chối trước, sau đó chữ ký HMAC giả bị từ chối, và chỉ khi khớp cả hai mới được xác nhận).
   - `tests/e2e/m5-28-flows.spec.ts`: Kiểm chứng trên trình duyệt Project Studio từ chối chuỗi giả mạo `'Ran 10 tests in 0.08s\n\nOK'` và nghiệm thu thành công bằng biên lai ký số `AIFORGE-PROJECT-RECEIPT-V1:proj-1-image-classifier:...`.

---

## 4. Ghi chú Tồn đọng Nhỏ Chuyển tiếp Sang Wave 3B

- **Hạn chế biên lai dự án `--target reference` (`V3-ACAD-009` phần còn lại từ rà soát của `@professor` ở `#25`)**: Mặc dù lệnh hướng dẫn cho người học `npm run verify:project -- <projectId>` mặc định kiểm tra thư mục `starter/` (sẽ FAIL cho tới khi người học tự hoàn thiện code), tham số CLI tùy chọn `--target reference` (dùng cho kiểm thử tự động) hiện vẫn ký cùng định dạng `AIFORGE-PROJECT-RECEIPT-V1`. Đề nghị ở Wave 3B/Phase 4 tách nhãn hoặc gắn cờ `target=reference` để không tính điểm tự làm độc lập nếu người học cố tình truyền `--target reference`.

---

## 5. Xác nhận Bàn giao Server cho `@user-learner`

- Production server mới đã được khởi động lại sạch sẽ từ bản build Wave 3A cuối cùng tại `http://127.0.0.1:3000` (`npm.cmd run start` chạy nền, không còn tiến trình build/Playwright nào cạnh tranh RAM 16GB).
- Đã kiểm tra HTTP `200` trên các route học tập cho `@user-learner`.
