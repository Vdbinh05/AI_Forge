# Báo Cáo Nghiệm Thu Tích Hợp Cuối Cùng — AI Forge V3 (`BE` + `FE` Upgrade)

## 1. Đường dẫn Bản chạy Cuối, Launcher & Trạng thái Git
- **Workspace chạy chính thức**: `D:\Code Web\StudyAI` (`origin = https://github.com/Vdbinh05/AI_Forge.git`, nhánh `codex/ai-forge-workspace-ux`)
- **Đường dẫn học ngay**: `http://127.0.0.1:3000` (`http://127.0.0.1:3000/dashboard`, `/learn/lesson-p00-01`, `/onboarding`, `/roadmap`, `/settings`)
- **Launcher Windows mới**: [START_AI_FORGE.cmd](../../START_AI_FORGE.cmd) (giữ nguyên launcher cũ [start-ai-forge.bat](../../start-ai-forge.bat))
- **Hướng dẫn học ngay 1 trang**: [BAT_DAU_HOC.md](../../BAT_DAU_HOC.md)
- **Đối chiếu SHA & Tích hợp**:
  - Base SHA của cả hai gói nâng cấp (`origin/codex/ai-forge-workspace-ux`): `11f5f53b99b41765487be4698dbc76074c564bd4` (`0` xung đột 3-chiều)
  - SHA-256 gói BE: `eeece8488f06e88fc51404a4f0c08f0824c10edade070e7edde22e73d82d55e6` (`83/83` tệp khớp manifest)
  - SHA-256 gói FE: `978b0008cf31fe197de61ad92f160bf2474274fe15cdfc1cd730e10ab1e56c0b` (`41/41` tệp `dropin/`, `0` giao nhau với BE)
  - Tổng số tệp đồng bộ có kiểm soát sang workspace (từ mốc `185ee89a` lên `11f5f53` + `BE` + `FE` + Swarm fixes): **`228` tệp** (`116` tệp sửa + `112` tệp mới, `0` tệp xóa — khớp `100%` SHA-256 theo [SYNCED_TO_STUDYAI_MANIFEST.json](evidence/swarm-final-integration/manifests/SYNCED_TO_STUDYAI_MANIFEST.json))
- **Trạng thái Nghiệm thu Con người & Minh bạch Nguồn gốc**:
  - **`Gate F = PENDING_HUMAN_ACCEPTANCE`** ([STATUS.md](STATUS.md))
  - **`0 HUMAN_REVIEWED`** trên toàn bộ `content/**/*.json`

---

## 2. Tóm tắt Thay đổi Hợp đồng FE–BE Đã Nối (Phần B)
1. **Một nguồn tính lịch & Hai lộ trình thật (`AI_ENGINEER` 22 tuần vs `DATA_ANALYST` 6 tuần)**:
   - Mở rộng tương thích ngược `UserProfileSchema` ([src/types/domain.ts](../../src/types/domain.ts)): bổ sung `mathMicroCheckAnswers?: Record<string, number | string>` và `includeOptionalExtensions?: boolean` cạnh `learningPath?: 'AI_ENGINEER' | 'DATA_ANALYST'` và `activeCareerTargetId`; bổ sung `draftCode?: string` trên `ExerciseInteractionStateSchema`.
   - Mọi consumer giao diện (`/dashboard`, `/roadmap`, `/learn`, `/learn/[lessonId]`) gọi qua `buildAdaptiveScheduleOptions` / `buildAdaptiveScheduleFromSnapshot` ([src/lib/scheduling/planner.ts](../../src/lib/scheduling/planner.ts)). Hồ sơ cũ chỉ có `activeCareerTargetId: 'career-da-intern'` (`learningPath === undefined`) tự suy ra `'DATA_ANALYST'` và không bị ghi đè thành `'AI_ENGINEER'` khi mở trang hay đổi giao diện sáng/tối.
   - Thay thế duyệt cứng `WEEKLY_PLAN.weeks` trong [LessonDetailClient.tsx](../../src/components/LessonDetailClient.tsx) bằng `resolveLessonScheduleNavigation`: tôn trọng lịch đang chọn, `QUICK_REVIEW`, điều kiện tiên quyết, tách phần `__partN` (không bao giờ link `__partN` làm route bài học, không hiện Tuần 1 hoặc dấu hoàn thành khi bài đang khóa, bài ngoài lịch có nút `Quay về lộ trình`), và ngân sách `420 -> 60 -> 420 phút/tuần`.
   - Thay toàn bộ số đếm/mô tả cứng cũ trên UI bằng dữ liệu loader & lịch thực tế (`135` bài active, `460` bài tập, `15` đề đánh giá, `10` dự án, `15` lab, `12 Phase + 3 Track`; tách riêng `542` mục lưu trữ `ORIGINAL_ENGLISH`).
2. **Kiểm tra nhanh Toán 3 chặng, Phân lô SM-2 & Sao lưu/Khôi phục an toàn**:
   - Nối 6 câu `getPublicMathMicroChecks` & `evaluateMathStageReadiness` ([src/lib/diagnostic/mathReadiness.ts](../../src/lib/diagnostic/mathReadiness.ts) + [MathReadinessMicroCheckCard.tsx](../../src/components/MathReadinessMicroCheckCard.tsx)): tự chọn, bỏ qua/làm lại được, không lộ đáp án trước khi nộp, câu bỏ trống không tính sai, nhánh DA chỉ nhận bài bù `MATH_PROB_STATS`, và cả 3 bài bù Toán (`drill-math-*`) + 9 bài bù chẩn đoán (`drill-*`) đều mở trang nội dung/ví dụ/tự kiểm thật tại `/practice/<drillId>` qua [RemedialDrillClient.tsx](../../src/components/RemedialDrillClient.tsx) + [remedialDrillData.ts](../../src/components/remedialDrillData.ts) (tương thích RSC Next.js 16).
   - Nối đúng chữ ký thật `prioritizeSm2Backlog(reviews, new Date(), 15)` (`{ dueTodayBatch, deferredBacklog, totalOverdueCount }`) đồng nhất giữa `/dashboard` và `/notes`, không đổi `dueAt` của thẻ chưa học.
   - `/settings` gọi `importBackupBundle(rawText, { protectNewerLocalProgress: true })` kèm hộp thoại xác nhận khi dữ liệu trên máy mới hơn bản sao lưu, báo lỗi tiếng Việt rõ ràng với JSON hỏng và bảo toàn `L6`, `variant`, `projectReveals`, `notesVi`, `learningPath`, `mathMicroCheckAnswers`, `includeOptionalExtensions`, `draftCode`.
3. **Bộ chọn Python `.venv` (`scripts/resolve-python.mjs`) & Phông chữ Offline**:
   - [scripts/resolve-python.mjs](../../scripts/resolve-python.mjs) kiểm tra thực tế `import numpy` nên tự động bỏ qua `.venv\Scripts\python.exe` rỗng và chọn đúng `.venv\stabilization-projects\Scripts\python.exe` (Python `3.13.2` đủ full stack).
   - Vendored local `Be Vietnam Pro` & `JetBrains Mono` (`src/app/fonts/*.woff2`) qua `next/font/local` để build và học offline `100%` trên `127.0.0.1`.

---

## 3. Phân Loại Trung Thực 4 Tầng Runtime Trên Máy Đích

| Tầng môi trường | Trạng thái | Chi tiết thực chứng trên máy |
|---|---|---|
| **1. Học ngay trên trình duyệt (`PYODIDE_BROWSER`)** | **`VERIFIED`** | `http://127.0.0.1:3000` (Pyodide `0.29.5` + `numpy` + `sqlite3` + Monaco `0.58.0` + KaTeX + local fonts): `289/289` bài code trình duyệt (`87/87` bài NumPy/SQLite) chạy thật kể cả khi ngắt toàn bộ mạng ngoài chỉ giữ loopback `127.0.0.1`. |
| **2. Python local (`.venv` Windows 11)** | **`VERIFIED`** | `.venv\stabilization-projects\Scripts\python.exe` (Python `3.13.2`): `352/352` bài code + `660/660` mutants + `16/16` `CODE_DEBUG` + `10/10` dự án Python (`63/63` `unittest`) + biên lai `AIFORGE-RECEIPT-V1` / `AIFORGE-PROJECT-RECEIPT-V1` đều `PASS`. |
| **3. GPU NVIDIA CUDA (`LOCAL_RTX4060_GPU`)** | **`CPU_ONLY`** | Máy có GPU vật lý `NVIDIA GeForce RTX 4060 Laptop GPU` (`8188 MiB`, driver `576.40`), nhưng `.venv` hiện cài bản `torch==2.14.0+cpu` nên `npm.cmd run verify:cuda` trả `{"status":"CPU_ONLY","cuda_available":false}` (`exit 2`). Toàn bộ `28` bài học & `55` bài tập PyTorch đã xác minh chạy đúng trên CPU; không tự tải wheel CUDA nhiều GB theo quy tắc bảo toàn môi trường. |
| **4. WSL2 / Docker (`LOCAL_WSL2_DOCKER` — 3 bài)** | **`BLOCKED` / `NOT_RUN`** | Máy có WSL2 (`Ubuntu`, `docker-desktop` v2) và `Docker CLI 29.7.2`, nhưng Docker Desktop daemon đang tắt (`Stopped`) nên `verify_wsl2_docker.sh` trả `{"status":"BLOCKED","reason":"docker daemon not reachable..."}` (`exit 2`). 3 bài Phase 7 Docker chỉ kiểm tra cú pháp AST/MCQ, **chưa chạy container Docker thật**; không cản trở lộ trình học trên trình duyệt và Python local. |

---

## 4. Kết Quả Kiểm Thử & Exit Code Thực Tế

| Lệnh / Bộ kiểm thử | Exit Code | Kết quả chi tiết |
|---|---|---|
| `npm.cmd run sync:assets:check` | **`0`** | Pyodide `0.29.5`, Monaco `0.58.0`, `542` mục tham khảo khớp SHA-256 |
| `npm.cmd run audit:inventory` | **`0`** | `135` bài active (`135/135` variants), `460` bài tập (`0` `<3` TC, `660` mutants), `15` đề, `10` dự án, `15` lab, `0` orphans, `0 HUMAN_REVIEWED` |
| `npm.cmd run typecheck` (`tsc --noEmit`) | **`0`** | `0` lỗi kiểu TypeScript |
| `npm.cmd run lint` (`eslint src`) | **`0`** | `0` lỗi, `0` cảnh báo |
| `npm.cmd run validate:content` | **`0`** | `135/135` bài, `460` bài tập, `15/15` đề, `165` thuật ngữ, `10/10` dự án, `50` nguồn |
| `npm.cmd run verify:examples` | **`0`** | `135` bài học, `352/352` bài code, `660/660` mutants bị bắt, `16/16` `CODE_DEBUG` |
| `npm.cmd run verify:projects` | **`0`** | `10/10` reference `PASS` (`63` `unittest`, `0` skip), `10/10` starter `FAIL` đúng thiết kế |
| `npm.cmd run test:unit` | **`0`** | `16/16` tệp Vitest, **`98/98` unit & integration tests PASS** |
| `npm.cmd run build` (clean `.next`) | **`0`** | Next.js `16.4.6` biên dịch sạch toàn bộ `21` route (`max chunk = 484.9 KB < 500 KB`) |
| `npm.cmd run test:e2e` (`verify:all`) | **`0`** | **`50/50` Playwright E2E tests PASS** (`18/18` spec files, gồm `D1..D5`, restart server, offline loopback) |
| Kiểm thử thực tế `START_AI_FORGE.cmd` + Smoke E2E | **`0`** | Cổng bận bởi app lạ -> từ chối an toàn (`exit 1`, giữ tiến trình lạ); Cold start -> HTTP `200`; Gọi lần 2 -> không chạy chồng (`exit 0`); Học `lesson-p00-01` + chạy Pyodide `3/3` + chọn `DATA_ANALYST` -> tắt server -> mở lại qua `START_AI_FORGE.cmd` -> khôi phục nguyên vẹn tiến độ & lộ trình |
| `npm.cmd run verify:cuda` | **`2`** | `CPU_ONLY` (`torch 2.14.0+cpu` trên máy có RTX 4060 Laptop GPU) |
| `bash scripts/verify-target-env/verify_wsl2_docker.sh` | **`2`** | `BLOCKED` (Docker Desktop daemon đang dừng) |

---

## 5. Nhật Ký (Logs), Ảnh Chụp Màn Hình & Phần Chưa Xác Minh (Đã Lưu Trong Repo)
- **Thư mục bằng chứng tích hợp cuối**: [docs/v3/evidence/swarm-final-integration/README.md](evidence/swarm-final-integration/README.md)
  - Nhật ký kiểm chứng: [verify-all-final.log](evidence/swarm-final-integration/logs/verify-all-final.log), [d5-port3000-restart.log](evidence/swarm-final-integration/logs/d5-port3000-restart.log), [e2e-d1-d5-full.log](evidence/swarm-final-integration/logs/e2e-d1-d5-full.log), [build-clean.log](evidence/swarm-final-integration/logs/build-clean.log)
  - Manifest SHA-256: [INTEGRATED_124_SHA256_VERIFICATION.json](evidence/swarm-final-integration/manifests/INTEGRATED_124_SHA256_VERIFICATION.json), [SYNCED_TO_STUDYAI_MANIFEST.json](evidence/swarm-final-integration/manifests/SYNCED_TO_STUDYAI_MANIFEST.json)
  - Ảnh chụp màn hình thực chứng (`16` tệp): [final_studyai_lesson_practiced.png](evidence/swarm-final-integration/screenshots/final_studyai_lesson_practiced.png), [final_studyai_after_restart_dashboard.png](evidence/swarm-final-integration/screenshots/final_studyai_after_restart_dashboard.png), cùng bộ ảnh `1366×768` & `360×800` (Light + Dark mode + DA Roadmap + Server Restart) trong `evidence/swarm-final-integration/screenshots/`.
- **Phần chưa xác minh trên máy đích**:
  1. Thực thi huấn luyện AMP `fp16` trực tiếp trên nhân CUDA của RTX 4060 (`CPU_ONLY` hiện tại do `.venv` đang dùng wheel `torch 2.14.0+cpu`; có thể cài wheel `cu124` theo [WINDOWS_SETUP.md](../../WINDOWS_SETUP.md) khi học tới Phase 5).
  2. Chạy container thực tế cho 3 bài lý thuyết/kiến trúc `LOCAL_WSL2_DOCKER` ở Phase 7 (`BLOCKED` do Docker Desktop daemon đang tắt).
  3. Nghiệm thu học thuật bởi con người (`Gate F = PENDING_HUMAN_ACCEPTANCE`, `0 HUMAN_REVIEWED`).

---

## 6. Quy Trình Rollback Bảo Toàn Code Local & Tiến Độ Học IndexedDB
Chi tiết đầy đủ tại [ROLLBACK_GUIDE.md](ROLLBACK_GUIDE.md). Tiến độ học tập (`AIForgeV2DB`) nằm độc lập trong IndexedDB trình duyệt tại `http://127.0.0.1:3000` (có thể xuất thêm tệp `.json` tại `http://127.0.0.1:3000/settings`) và không bị ảnh hưởng khi chuyển nhánh hoặc hoàn tác mã nguồn Git.
