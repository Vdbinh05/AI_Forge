# BÁO CÁO KIỂM THỬ KỸ THUẬT TOÀN DIỆN (FINAL TECHNICAL TEST REPORT — FROZEN-CODE GATE 1) — AI FORGE V3

- **Mã nhiệm vụ**: `V3-GATE1-FINAL-VERIFICATION` (Nghiệm thu Kỹ thuật Độc lập Sau Hoàn tất Tuần tự `Teamwork → Swarm → Boost → Run-Workflow`)
- **Đơn vị thực hiện**: `Tester & Final Audit Verification Engineer`
- **Thời điểm xác minh trên cây đóng băng cuối**: `2026-12-06T21:41:09+07:00` → `2026-12-06T21:46:11+07:00`
- **Nhánh Git / Commit gốc**: `codex/ai-forge-workspace-ux` @ `185ee89a8b08ab7ff90cf210303f3a865172f3df` (trên cây mã nguồn V3 đóng băng sau toàn bộ bản vá Teamwork, Swarm, Boost và Run-Workflow)
- **Môi trường thực thi thực tế**:
  - Windows 11 · Node.js (`%LOCALAPPDATA%\Programs\nodejs\node.exe`)
  - Python `e:\AI_Forge\.venv\Scripts\python.exe` (`Python 3.13.7`, `torch 2.15.0+cpu`, `CUDA=False`, `scikit-learn 1.9.1`, `numpy 2.5.5`, `pandas 3.1.2`, `faiss-cpu 1.16.1`)
- **Tệp nhật ký thực thi gốc (Raw Evidence Logs)**:
  - `docs/v3/evidence/campaign-final/logs/final_audit_verify_all.log` (Nhật ký nguyên văn toàn bộ Gate 1 cuối trên cây đóng băng: `sync:assets:check` + `CI=1 verify:all` + `verify:sources`)
  - `docs/v3/evidence/campaign-final/workflow/audit_71_final_output.json` (`audit-71-minor-fixes.mjs` sau đồng bộ `64 APPROVED / 61 APPROVED_WITH_MINOR_FIXES`)
  - `docs/v3/reviews/WORKFLOW_EXECUTION_REPORT.json` (`scripts/workflows/v3_quality_pipeline.py`)
  - `docs/v3/evidence/campaign-final/logs/gate1_final_verify_all.log` (Mốc Gate 1 trước vòng Swarm/Boost)

---

## 1. Kết luận Nghiệm thu Kỹ thuật Tổng thể (Overall QA Verdict)

**TRẠNG THÁI KỸ THUẬT TOÀN HỆ THỐNG V3 (GATE B): `VERIFIED` (`EXIT_CODE=0` trên toàn bộ cổng kiểm thử tự động & localhost-only Chromium; giữ công bố trung thực giới hạn `torch 2.15.0+cpu` vs RTX 4060 CUDA và `3` bài `LOCAL_WSL2_DOCKER` `syntax_only`)**

1. **`$env:CI="1"; npm.cmd run verify:all` (`workers=1`, `retries=0`) trả `exit 0` (`292.6s`)** trên cây mã nguồn đóng băng cuối:
   - **`sync:assets:check`**: `exit 0` (`0.6s`) — xác minh Pyodide `0.29.5` (`numpy`, `sqlite3`), Monaco `0.58.0` và thư viện tham khảo cục bộ.
   - **Kiểm tra tĩnh & Schema (`typecheck`, `lint`, `validate:content`)**: `0` lỗi TypeScript (`2.1s`), `0` lỗi/cảnh báo ESLint (`7.0s`), `validate:content` (`0.5s`): `125/125` bài học cốt lõi (`0 HUMAN_REVIEWED`), **`317` bài tập** (`219` bài tập code = **`160` bài `3+` test cases + `59` bài `2` test cases trên `40` bài học**), `14/14` đề đánh giá, `153` thuật ngữ song ngữ, `14` bài đọc tiếng Anh kỹ thuật, `9/9` dự án Studio, `45` nguồn chuẩn, `22` tuần học (`<= 420` phút/tuần danh nghĩa, `0` dead-end DAG).
   - **Thực thi Python Native & Đột biến Âm (`verify:examples` trên `e:\AI_Forge\.venv\Scripts\python.exe`, `13.1s`)**: `94 + 28 = 122/125` ví dụ bài học chạy thật khớp `expectedOutput` 100% (`3` bài `LOCAL_WSL2_DOCKER` kiểm tra AST); **`219/219` bài tập code** (`181` regular + `38` GPU, `0` `syntax_only`) chạy PASS lời giải chuẩn, chặn `219/219` bài rỗng, `219/219` starter code và **`348/348` biến thể sai (`negativeMutants`)** (`+11` mutant mới từ Swarm & Boost); `15/15` câu `CODE_DEBUG` phân biệt chuẩn xác starter FAIL / reference PASS.
   - **Thực thi 9 Dự án Python (`verify:projects`, `17.8s`)**: `9/9` bản tham chiếu PASS (**`57/57` ca `unittest`, `0` ca bị bỏ qua**), `9/9` bản starter FAIL đúng thiết kế; dự án `research-extension` kiểm chứng cả chế độ `clean` lẫn chế độ chịu tải nhiễu biên `boundary_noise_stress_2x2` (`std > 0`, `quantization_effect_spatial_acc = -0.2156`).
   - **Đơn vị & Tích hợp (`test:unit`, `17.9s`)**: **`14/14` tệp kiểm thử, `85/85` ca Vitest PASS** (`+8` ca trong `tests/unit/swarm-ux-grader.test.ts` và nâng `tests/unit/adversarial-integrity.test.ts` lên `11` ca, đồng thời chạy thật kiểm thử biên lai PyTorch ở `m6-aud-remediation.test.ts`).
   - **Production Build (`next build` Turbopack, `7.9s`)**: `11/11` trang tĩnh + toàn bộ route động biên dịch sạch; chunk JavaScript tĩnh lớn nhất **`454.8 KB < 500 KB`** (`44ccg6n4b56d-.js`, sau khi tích hợp từ điển khôi phục dấu tiếng Việt cho 42 sơ đồ SVG Mermaid và bộ bảo vệ đối kháng Pyodide).
   - **Playwright E2E Chromium (`test:e2e`, `CI=1`, `workers=1`, `retries=0`, `226.0s`)**: **`38/38` ca kiểm thử PASS** trên toàn bộ **`13` tệp `.spec.ts`**, bao gồm `10/10` ca trong `swarm-retest.spec.ts`, `2/2` ca trong `boost-regressions.spec.ts` (`assess-p02-mastery#p02-q6` `sqlite3`, `/playground` `numpy`, chặn `ANY`/`_SmartChameleon` & chép nguyên văn `rubricChecklistVi`), và `177/177` bài tập code trình duyệt trong Production Web Worker với `0` request ngoài `http://127.0.0.1:3000`.
2. **Các cổng kiểm tra bổ sung**:
   - **`verify:sources`**: **`45/45` nguồn trả HTTP `200` (`failures=0`, `8.46s`, `exit 0` ngay lượt đầu)** *(sau khi bổ sung cơ chế retry/backoff có giới hạn chỉ áp dụng cho lỗi mạng tạm thời `status === 0 / 429 / 5xx` trong `scripts/verify-sources/verify-sources.mjs`, không bao giờ che giấu `404`/`soft404`)*.
   - **`audit-71-minor-fixes.mjs`**: **`exit 0`** — `auditedCount=61`, `totalMatrixMinorFixes=61`, `lessonsMissingColdStart=[]`, `twoTestCaseCount=40`, `discrepancyCount=0`, `allWithin420=true` (`125/125` bài học khớp tổng điểm thành phần 100% trong `LESSON_AUDIT_MATRIX.json`).

---

## 2. Tổng hợp Các Lỗi Thực tế Đã Phát hiện & Xác minh Khắc phục Triệt để

| Mã lỗi QA | Giai đoạn phát hiện | Mức độ | Mô tả kỹ thuật & Nguyên nhân gốc | Trạng thái cuối |
|---|---|---|---|---|
| `TECH-BASE-01` & `02` | Phase 1 Baseline | **HIGH** | 4 bài Phase 4 FAIL trên `scikit-learn 1.9.1`; script chưa tự động phân giải `.venv\Scripts\python.exe`. | **FIXED & VERIFIED** (`verify:examples` `exit 0`, `resolve-python.mjs` ưu tiên `.venv`) |
| `WAVE3A-QA-01` & `02` | Phase 3 (Wave 3A) | **CRITICAL / HIGH** | `--receipt <projectId>` lệch tên thư mục; `validateRubricSelfReview` cho qua chép đề `p06-q6`. | **FIXED & VERIFIED** (`exit 3` cho reference, `exit 4` cho starter chưa sửa) |
| `P5-QA-01` | Phase 5 | **CRITICAL / P0** | Bài DSA $15.000$ / $10.000$ nút gây tràn stack C `subtype_dealloc` trong V8 WASM Pyodide. | **FIXED & VERIFIED** (`try...finally` hủy nối lặp; `177/177` bài Pyodide PASS) |
| `USR-P5-01..04` & `M2-SYS-01..04` | M2 Repro | **MEDIUM** | Vỡ bảng LaTeX/pipe, ẩn bài Chế độ 2/3 & đếm `4/3`, Mermaid DSL thô, badge `/career` dính chuỗi & chữ `V2`. | **FIXED & VERIFIED** (`usr-p5-regressions.test.ts` `6/6` + `usr-p5-ui.spec.ts` `7/7`) |
| `SWARM-UX-01..06` & `SWARM-TC3` | Step 2 (`/swarm`) | **MEDIUM** | Cột 3 bảng `p07-08` `62px` trên Mobile, `**given**` trong `<code>` `eng-05`, 42 sơ đồ SVG thiếu dấu tiếng Việt & đè nhãn cạnh, backtick thô tiêu đề L4/L5, khóa JSON thô & `\x0c` ở `proj-research-ext`, thông báo `hasRevealedExplanation`, và 5 bài tập biên chỉ bắt `ValueError` ở `tc-2`. | **FIXED & VERIFIED** (`swarm-ux-grader.test.ts` `8/8` + `swarm-retest.spec.ts` `10/10`) |
| `BOOST-NEW-01..04` & `BOOST-STRUCT-01a..e` | Step 3 (`/boost`) | **HIGH / P0** | `assess-p02-mastery#p02-q6` thiếu `sqlite3` (chặn `101/148` nút) & `/playground` thiếu `numpy`; `unittest.mock.ANY` + `_SmartChameleon`/`_StatefulChameleon` vượt `57–62/219` bài & nhiễm bẩn Worker; chép nguyên văn `rubricChecklistVi`; thiếu chế độ chịu tải INT8 `std>0`; skip ngầm PyTorch; 6 bài 2-TC guard-only còn lại. | **FIXED & VERIFIED** (`adversarial-integrity.test.ts` `11/11` + `boost-regressions.spec.ts` `2/2` + `348/348` mutants) |
| `WORKFLOW-METRICS-01` | Step 4 -> Step 5 | **LOW** | `v3_quality_pipeline.py` lọc `ex.get("type")` thay vì `ex.get("modality")` khiến `coding_exercises=0` và thiếu đọc lại checkpoint/quota khi resume; `verify-sources.mjs` thiếu retry khi đứt socket tạm thời. | **FIXED & VERIFIED** (`coding_exercises=219`, `160` 3+TC, `59` 2-TC trên `40` bài học, checkpoint/quota/resume E2E PASS, `verify:sources` `45/45` `8.46s`) |

---

## 3. Bảng Đối chiếu Số liệu Kiểm thử Thực tế: V2.1 Baseline → Gate 1 M10 → Final Audit Frozen Gate

| Chỉ số kiểm thử | Baseline Đầu kỳ (V2.1) | Gate 1 Teamwork (M10) | **Final Audit Frozen Gate** | Thay đổi & Bằng chứng |
|---|---:|---:|---:|---|
| Bài học cốt lõi (`validate:content`) | `125/125` | `125/125` (`60/65`) | **`125/125` (`64 APPROVED / 61 MINOR`)** | TB `96.36/100`, `0` dead-end DAG, `0 HUMAN_REVIEWED` |
| Tổng số bài tập (`content/exercises/*`) | `258` | `317` | **`317`** (`+59`) | `219` bài code (`160` bài `3+` TC + `59` bài `2` TC trên `40` bài học) |
| Bài tập code chạy trên Pyodide trình duyệt | `138` | `177` | **`177`** (`56` gói cục bộ) | `177/177` PASS + `p02-q6` `sqlite3` + `/playground` `numpy`, `external = []` |
| Biến thể sai bị tiêu diệt (`negativeMutants`) | `180` | `337` | **`348`** (`+168`) | `348/348` bị đánh trượt (`+5` từ Swarm, `+6` từ Boost) |
| Kiểm thử đơn vị & tích hợp (`Vitest`) | `10` tệp / `53` ca | `13` tệp / `72` ca | **`14` tệp / `85` ca PASS** | `17.9s`; thêm `swarm-ux-grader.test.ts` (`8`) & mở rộng `adversarial-integrity.test.ts` (`11`), `0` skip PyTorch |
| Kiểm thử dự án Python (`verify:projects`) | `9/9` (`57` ca) | `9/9` (`57/57` ca) | **`9/9` (`57/57` ca, `0` skip)** | `17.8s`; kiểm chứng cả `clean` và `boundary_noise_stress_2x2` |
| Kiểm thử E2E Chromium (`retries: 0`, `CI=1`) | `9` tệp / `17` ca | `11` tệp / `26` ca | **`13` tệp / `38` ca PASS** | `226.0s`; thêm `swarm-retest.spec.ts` (`10`) & `boost-regressions.spec.ts` (`2`) |
| Nguồn tài liệu chuẩn HTTP `200` (`verify:sources`) | `36/36` | `45/45` | **`45/45` PASS (`0` lỗi)** | `8.46s` (`exit 0` ngay lượt đầu) |
| Kích thước chunk JS tĩnh lớn nhất (`< 500 KB`) | `420.9 KB` | `438.13 KB` | **`454.8 KB`** | `44ccg6n4b56d-.js` (`< 500 KB` an toàn dưới trần `45.2 KB`) |

---

## 4. Chi tiết Toàn bộ 13 Tệp Kiểm thử Playwright E2E (`38/38 PASS`, `retries: 0`, `workers: 1`, `226.0s`)

1. **`localhost-only.spec.ts` (3/3 PASS)**: Toàn bộ route, KaTeX, SVG Lab 9, Monaco `/monaco/vs/`, Pyodide SQLite/NumPy và **`177/177` bài tập code trình duyệt** chạy hoàn toàn trên `127.0.0.1:3000` (`0` request ngoài).
2. **`m2-vertical-slice.spec.ts` (3/3 PASS)**: `14/14` route HTTP `200`, không tràn ngang `390x844`, trọn vẹn 19 bước E2E học tập -> Exam Mode -> ghi chú XSS -> backup/restore JSON -> ngắt vòng lặp vô hạn.
3. **`m3-integration.spec.ts` (2/2 PASS)**: Lộ trình `4.600 phút trong 12 tuần đầu`, `125/125` bài học (`0 HUMAN_REVIEWED`), `317` bài thực hành, `ex-p01-02-stdin-summary` (`1/3` cho hardcode & `3/3` cho lời giải đọc `input()`), `14` cổng đánh giá, `14` bài đọc tiếng Anh + `153` thuật ngữ.
4. **`m4-studio-labs-career.spec.ts` (3/3 PASS)**: `9/9` dự án Studio, `15/15` AI Labs SVG tương tác trực tiếp, Career Center đối chiếu bằng chứng thực tế.
5. **`m5-28-flows.spec.ts` (1/1 PASS)**: Thi trượt -> ôn tập -> thi lại đạt, hàng đợi SM-2, điều hướng bàn phím, tìm kiếm toàn cục (`317` bài tập + `153` thuật ngữ), chặn log giả và `--target reference` (`exit 3`).
6. **`m6-aud-remediation.spec.ts` (1/1 PASS)**: Chặn giải thích MCQ khi sai lần đầu, xác minh `codeSha256Prefix` + HMAC, yêu cầu đủ `3/3` bài lõi `lesson-p05-01`, nhánh `QUICK_REVIEW`.
7. **`v21-next-progress.spec.ts` (3/3 PASS)**: Giao dịch Dexie `v3` nguyên tử, chặn `"Đánh dấu đã đọc"`, lưu vết `L6` qua F5 và khôi phục `MASTERED` qua biến thể.
8. **`v21-prerequisites.spec.ts` (1/1 PASS)**: Khóa nộp `assess-p06-mastery` cho tới khi hoàn tất `proj-1-image-classifier`.
9. **`workspace-navigation.spec.ts` (1/1 PASS)**: Giao diện di động `320x780`, phím tắt `Tab`/`Enter`/`Escape`, mục lục bài học, `0` tràn ngang.
10. **`v3-phase4-experience.spec.ts` (1/1 PASS)**: 6 chế độ học tập trên `lesson-p01-01`, tìm kiếm 542 bài `/resources`, công tắc `Chia cho √d_k` trên Lab 13.
11. **`usr-p5-ui.spec.ts` (7/7 PASS)**: Kiểm chứng `USR-P5-01..04` & `M2-SYS-01..04` trên Desktop `1440x900` & Mobile `390x844` (`0` `.katex-error`, `0` tràn ngang).
12. **`swarm-retest.spec.ts` (10/10 PASS — Bổ sung ở `/swarm`)**: Kiểm chứng cột 3 bảng `p07-08` rộng `152px` trên Mobile `390x844`, sạch `**` trong `<code>` trên `eng-05`, 42 sơ đồ SVG có dấu tiếng Việt & không chạm viền hộp, sạch backtick tiêu đề L4/L5, Việt hóa 13 nhãn + bảng giai thừa $2\times 2$ trên `proj-research-ext`, thông báo khóa `MASTERED` trung thực, và chạy thật Pyodide cho các bài mới nâng cấp `tc-3`.
13. **`boost-regressions.spec.ts` (2/2 PASS — Bổ sung ở `/boost`)**: Kiểm chứng trực tiếp trên Chromium thật câu `assess-p02-mastery#p02-q6` nạp `sqlite3` đạt `3/3`, `/playground` nạp `numpy` & cô lập trạng thái liên lượt chạy, chặn `from unittest.mock import ANY` / `_SmartChameleon`, và chặn sao chép nguyên văn `rubricChecklistVi`.

---

## 5. Giới hạn Xác minh Kỹ thuật Được Công bố Trung thực (Honest Technical Limitations)

1. **PyTorch CUDA trên GPU vật lý RTX 4060 (`PARTIAL`)**: Máy kiểm thử có `NVIDIA GeForce RTX 4060 Laptop GPU` (`8188 MiB` VRAM), nhưng `e:\AI_Forge\.venv\Scripts\python.exe` cài `torch 2.15.0+cpu` (`torch.cuda.is_available() == False`). Toàn bộ `28` bài học và `38` bài tập `LOCAL_RTX4060_GPU`, `9` dự án và biên lai `m6-aud-remediation.test.ts` chạy thật qua nhánh CPU (`0` skip), chưa đo trực tiếp kernel CUDA / AMP `fp16` trên VRAM thật.
2. **3 bài học `LOCAL_WSL2_DOCKER` (`PARTIAL`)**: Các bài đặc thù yêu cầu Linux container / WSL2 + Docker (`p07-06`, `p08-07`, `p10-06`) kiểm tra cú pháp AST (`syntax_only=3`), không chạy container Docker trực tiếp trên Windows PowerShell.
3. **Kiến trúc Chấm Ngoại tuyến Local-First (`MITIGATED / BY DESIGN`)**: Công bố minh bạch tại `docs/v3/KNOWN_LIMITATIONS.md` (Mục 7).
4. **Cảnh báo cấu hình phụ Vite 5 (`LOW`)**: `vitest.config.ts` in cảnh báo tương thích `configLoader: 'native'` trên stderr nhưng không ảnh hưởng tới kết quả `85/85` Vitest PASS.
