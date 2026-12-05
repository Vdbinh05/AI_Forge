# BÁO CÁO KIỂM THỬ KỸ THUẬT TOÀN DIỆN (PHASE 5 TECHNICAL TEST REPORT) — AI FORGE V3

- **Mã nhiệm vụ**: `V3-P5-USER-AND-QA` (Phần Kiểm thử Kỹ thuật Độc lập)
- **Đơn vị thực hiện**: `AGENT 3 — TESTER` (Senior QA Engineer, Software Verification Engineer, Technical Reviewer)
- **Thời điểm xác minh**: `2026-12-06T00:27:00+07:00` → `2026-12-06T00:44:00+07:00`
- **Nhánh Git**: `codex/ai-forge-workspace-ux` (bảo toàn 100% cải tiến UX của Codex và tương thích ngược dữ liệu người học IndexedDB Dexie `v1 -> v2 -> v3`)
- **Tệp nhật ký thực thi gốc (Raw Evidence Logs)**:
  - `docs/v3/evidence/logs/01..04-*.log` (Baseline Phase 1)
  - `docs/v3/evidence/logs/05..07-wave3a-*.log` (Wave 3A QA & Regression Cycle)
  - `docs/v3/evidence/logs/08-phase5-verify-all.log` (Phase 5 Lượt 1 — phát hiện lỗi tràn ngăn xếp Pyodide WASM `P5-QA-01` + xác minh `45/45` nguồn HTTP 200)
  - `docs/v3/evidence/logs/09-phase5-final-verify-all.log` (Phase 5 Lượt Cuối — **`verify:all` exit `0`, `60/60` Vitest, `19/19` E2E, `5/5` lặp ổn định**)

---

## 1. Kết luận Nghiệm thu Kỹ thuật Tổng thể (Overall QA Verdict)

**TRẠNG THÁI KỸ THUẬT TOÀN HỆ THỐNG V3: VERIFIED (`PASS 100%` trên toàn bộ cổng kiểm thử tự động & localhost-only Chromium; giữ công bố trung thực giới hạn PyTorch CPU vs CUDA)**

1. **`npm.cmd run verify:all` (`CI=1`, `workers=1`, `retries=0`) trả `exit 0` (`227.2s`)** sau khi khép kín toàn bộ các vòng bắt lỗi và sửa lỗi độc lập giữa `@tester` và `@builder` ở Phase 1, Wave 3A và Phase 5:
   - **Kiểm tra tĩnh & Schema (`typecheck`, `lint`, `validate:content`)**: `0` lỗi TypeScript, `0` lỗi/cảnh báo ESLint, `125/125` bài học cốt lõi, **`315` bài tập** (`+57` bài so với V2.1), `14/14` đề đánh giá, `153` thuật ngữ song ngữ, `14` bài đọc tiếng Anh kỹ thuật, `9/9` dự án Studio, `45` nguồn chuẩn, `22` tuần học (mỗi tuần gộp cả `readings.json` đều **`<= 420` phút/tuần**, 12 tuần đầu `4.600` phút hoạt động + bài đọc `= 4.789 <= 5.040` phút, `0` dead-end DAG).
   - **Đơn vị & Tích hợp (`test:unit`)**: **`11/11` tệp kiểm thử, `60/60` ca Vitest PASS** (`17.4s`, tăng từ `53` ca ở V2.1).
   - **Thực thi Python Native & Đột biến Âm (`verify:examples` trên `.venv\stabilization-projects` Python `3.13.2`)**: `94 + 28 = 122/125` ví dụ bài học chạy thật khớp `expectedOutput` 100% (chỉ còn đúng `3` bài `LOCAL_WSL2_DOCKER` kiểm tra AST; toàn bộ 4 bài Phase 4 từng lỗi ở Baseline nay đều chạy thật và PASS); **`217/217` bài tập code** (`181` regular + `36` GPU, `0` `syntax_only`) chạy PASS lời giải chuẩn, chặn `217/217` bài rỗng, `217/217` starter code và **`320/320` biến thể sai (`negativeMutants`)**; `15/15` câu `CODE_DEBUG` trong đề đánh giá phân biệt chuẩn xác starter FAIL / reference PASS.
   - **Thực thi 9 Dự án Python (`verify:projects`)**: `9/9` bản tham chiếu PASS (**`57/57` ca `unittest`, `0` ca bị bỏ qua**), `9/9` bản starter FAIL đúng thiết kế (`21.9s`); dự án nghiên cứu `research-extension` chạy thực nghiệm đa seed (`5` seeds) Shortcut-Learning `3x8x8` RGB + lượng tử hóa đối xứng `INT8` đạt tỷ lệ nén `4.0x` và cải thiện `worst_group_acc` có khoảng tin cậy Bootstrap 95%.
   - **Production Build (`next build`)**: `11/11` trang tĩnh + toàn bộ route động biên dịch sạch (`9.1s`); chunk JavaScript tĩnh lớn nhất **`422.1 KB < 500 KB`** (`21t6eboxlwiu-.js`).
   - **Playwright E2E Chromium (`test:e2e`, `CI=1`, `workers=1`, `retries=0`)**: **`19/19` ca kiểm thử PASS** trên `10` tệp `.spec.ts` (`156.0s`), bao gồm thực thi trực tiếp **toàn bộ `177/177` bài tập code trình duyệt** (trong đó có **`56/56` bài dùng wheel cục bộ `numpy`/`sqlite3`**) ngay trong Production Web Worker với **`0` request ra ngoài `http://127.0.0.1:3000`**.
   - **Kiểm thử lặp độ ổn định (`--repeat-each=5`, `retries=0`)**: **`5/5` lượt PASS liên tiếp** (`18.49s`) trên ca giao dịch IndexedDB nguyên tử & tiến trình `"Học tiếp"`.
   - **Xác minh Nguồn Tham khảo Trực tuyến (`verify:sources`)**: **`45/45` nguồn trả HTTP `200` (`failures=0`, `7.13s`)**, bao gồm cả 6 bài báo khoa học nền tảng mới bổ sung (ResNet, U-Net, Attention, ViT, CLIP, RAG, LoRA, SAM).

---

## 2. Tổng hợp Các Lỗi Thực tế Do `@tester` Phát hiện Độc lập & Đã Xác minh Sửa Triệt để

| Mã lỗi QA | Giai đoạn phát hiện | Mức độ | Mô tả kỹ thuật & Nguyên nhân gốc | Trạng thái cuối |
|---|---|---|---|---|
| `TECH-BASE-01` | Phase 1 Baseline | **HIGH** | 4 bài học Phase 4 (`lesson-p04-01, 04, 09, 10`) FAIL `verify.py` (`exit 1`) khi chạy trên `.venv\stabilization-projects` có `scikit-learn 1.9.1` (từng bị che khuất dưới `syntax_only=7` ở Python toàn cục thiếu `sklearn`), gồm lỗi gọi `pipe.score()` (Accuracy) nhưng in nhãn `'Test F1 ready:'` ở `p04-01` và đáp án `[0]` sai so với `[1]` ở `p04-04`. | **FIXED & VERIFIED** (`verify:examples` `exit 0`, `122` bài chạy thật) |
| `TECH-BASE-02` | Phase 1 Baseline | **MEDIUM** | `package.json` gọi `python` toàn cục thay vì tự động phân giải `.venv\stabilization-projects` -> `.venv`. | **FIXED & VERIFIED** (`scripts/resolve-python.mjs` dùng thống nhất trên mọi script) |
| `WAVE3A-QA-01` | Phase 3 (Wave 3A) | **CRITICAL / P0** | `scripts/verify-projects/verify.mjs --receipt <projectId>` ghép thẳng `projects/${projectId}`, gây lỗi `Unknown project directory` (`exit 1`) trên cả 9 `projectId` chuẩn của đồ thị (`proj-1-image-classifier`, `mini-p01-cli-tracker`, `proj-research-ext`...) do lệch tên thư mục trên đĩa (`project-1-*`, `mini-01-*`, `research-extension`). | **FIXED & VERIFIED** (ánh xạ hai chiều + chặn `--target reference` với `exit 3` & chặn starter chưa sửa ở Phase 4) |
| `WAVE3A-QA-02` | Phase 3 (Wave 3A) | **HIGH** | `validateRubricSelfReview` trong `src/lib/assessments/mastery.ts` vẫn chấm `true` khi chép nguyên văn `promptMarkdownVi` của `p06-q6` (do từ khóa đề bài trùng `rubricChecklistVi`) và lỗi kiểm tra ngôn ngữ tiếng Anh ở `eng-q5`. | **FIXED & VERIFIED** (`13/13` cổng Mastery từ chối chép đề nguyên văn; `eng-q5` bắt buộc tiếng Anh có ràng buộc + số liệu) |
| `P5-QA-01` | Phase 5 (`verify:all` Lượt 1) | **CRITICAL / P0** | Hai bài tập DSA nâng cấp $N \ge 10^4$ ở Wave 3C (`ex-dsa-04-debug-fast-slow` tạo danh sách liên kết đơn sâu `15.000` nút và `ex-dsa-07-coldstart-inorder-kth` tạo cây nhị phân lệch sâu `10.000` nút) chạy PASS trên CPython x64 (stack 1 MB) nhưng **đánh sập Pyodide WebAssembly Worker trên Chromium** do hàm hủy đệ quy C `subtype_dealloc` (`Py_DECREF` sâu 10.000–15.000 khung gọi làm tràn ngăn xếp C của V8 WASM)! | **FIXED & VERIFIED** (thêm khối `try ... finally` tháo liên kết lặp trước khi kết thúc scope; bảo toàn $N = 15.000$ / $10.000$ và đạt `177/177` bài trình duyệt trong `4.5s`) |

---

## 3. Bảng Đối chiếu Số liệu Kiểm thử Thực tế: V2.1 Baseline vs V3 Final (Phase 5)

| Chỉ số kiểm thử | Baseline Đầu kỳ (V2.1 / Phase 1) | V3 Nghiệm thu Kỹ thuật (Phase 5) | Thay đổi & Bằng chứng |
|---|---:|---:|---|
| Bài học cốt lõi (`validate:content`) | `125/125` | **`125/125`** | Mở rộng chiều sâu sư phạm `286–640` từ/bài + `125/125` sơ đồ, `0` dead-end DAG |
| Tổng số bài tập (`content/exercises/*`) | `258` | **`315`** (`+57`) | Thêm `L5 COLD_START` viết từ trang trắng & bài biến thể khôi phục Mastery (`variantOfExerciseId`) |
| Bài tập lập trình chấm tự động | `164` | **`217`** (`+53`) | `181` regular + `36` GPU (`0` `syntax_only` khi chạy trên `.venv\stabilization-projects`) |
| Bài tập code chạy trên Pyodide trình duyệt | `138` (`42` gói cục bộ) | **`177`** (**`56`** gói cục bộ) | `177/177` PASS trong Production Chromium Worker với `external = []` (`localhost-only.spec.ts`) |
| Biến thể sai bị tiêu diệt (`negativeMutants`) | `180` | **`320`** (`+140`) | `320/320` bị đánh trượt + kiểm tra AST chặn mutant lỗi tên hàm giả tạo |
| Kiểm thử ví dụ bài học trên `.venv\stabilization-projects` | **FAIL (`exit 1`, 4 bài Phase 4 lỗi)** | **PASS (`exit 0`, `122/122` bài khả thi)** | Chỉ còn `3` bài `LOCAL_WSL2_DOCKER` kiểm tra cú pháp AST |
| Kiểm thử đơn vị & tích hợp (`Vitest`) | `10` tệp / `53` ca | **`11` tệp / `60` ca PASS** | Thêm `wave-3a-regressions.test.ts` (`7` nhóm kiểm thử chống gian lận, rubric, biên lai, planner, ablation) |
| Kiểm thử dự án Python (`verify:projects`) | `9/9` (`57` ca, `0` skip trên env phụ) | **`9/9` (`57/57` ca, `0` skip mặc định)** | Tự động phân giải `.venv\stabilization-projects`; nâng cấp `research-extension` lên `3x8x8` RGB + `INT8` |
| Kiểm thử E2E Chromium (`retries: 0`, `CI=1`) | `9` tệp / `17` ca | **`10` tệp / `19` ca PASS** | Thêm ca lưu vết L6 qua F5 + biến thể khôi phục `MASTERED` và `v3-phase4-experience.spec.ts` (6 chế độ học, tìm kiếm 542 bài `/resources`, Lab 13 `√d_k`) |
| Lặp ổn định tiến độ (`--repeat-each=5`) | Đạt | **`5/5` PASS (`18.49s`, `retries=0`)** | Kiểm chứng giao dịch Dexie `v3` nguyên tử sau khi nâng cấp schema |
| Nguồn tài liệu chuẩn HTTP `200` (`verify:sources`) | `36/36` | **`45/45` PASS (`0` lỗi)** | Bổ sung tài liệu Matplotlib, FastAPI, OWASP LLM và 6 bài báo gốc arXiv |
| Kích thước chunk JS tĩnh lớn nhất (`< 500 KB`) | `420.9 KB` | **`422.1 KB`** | Nằm an toàn dưới trần `500 KB` dù bổ sung 6 chế độ học, tìm kiếm toàn cục và Lab 13 mới |

---

## 4. Chi tiết 19 Ca Kiểm thử Playwright E2E Đã Xác minh (`retries: 0`, `workers: 1`)

1. **`localhost-only.spec.ts` (3/3 PASS)**:
   - Tất cả route cốt lõi, chuyển giao diện Sáng/Tối, KaTeX, SVG Lab 9, Monaco Editor cục bộ (`/monaco/vs/`), font `.woff2`, Pyodide SQLite in-memory, ngắt vòng lặp vô hạn (`TimeoutError` -> khởi động lại Worker sạch), và bài tập NumPy/SQLite đều chạy hoàn toàn trên `127.0.0.1:3000` (`0` request ngoài).
   - Thực thi liên tiếp **toàn bộ `177/177` lời giải chuẩn của bài tập code trình duyệt** (bao gồm **`56/56` bài yêu cầu `numpy`/`sqlite3`** và các bài DSA $N = 15.000$ sau bản vá `P5-QA-01`) ngay trên Production Worker thực tế với `0` lỗi.
   - Giả lập lỗi HTTP `404` cho wheel `sqlite3` hiển thị đúng hướng dẫn khắc phục `npm.cmd run sync:assets` và tự phục hồi khi có tệp lại.
2. **`m2-vertical-slice.spec.ts` (3/3 PASS)**:
   - `14/14` route chính trả HTTP `200`, không tải trước Pyodide/Reference trên `/dashboard`, không tràn ngang ở màn hình di động `390x844`, chạy trọn vẹn hành trình 19 bước từ chẩn đoán đầu vào → học bài → giải bài tập L2/L4/L5 → qua cổng thi Exam Mode → lưu ghi chú chống XSS → sao lưu/khôi phục JSON → dừng vòng lặp vô hạn.
3. **`m3-integration.spec.ts` (2/2 PASS)**:
   - Lộ trình hiển thị chuẩn **`4.600 phút trong 12 tuần đầu`**, kho bài học `125/125` kèm nhãn trung thực `0 HUMAN_REVIEWED`, kho thực hành **`315` bài** kèm test ẩn chống hardcode `stdin`, `14` cổng đánh giá khóa trước khi đủ tiên quyết, `14` bài đọc tiếng Anh + `153` thuật ngữ.
4. **`m4-studio-labs-career.spec.ts` (3/3 PASS)**:
   - `9/9` dự án trong Project Studio lưu mốc qua F5 và khóa Reference Code sau hộp thoại cảnh báo; `15/15` phòng thí nghiệm AI Labs dựng hình SVG và cập nhật toán học trực tiếp; Career Center đối chiếu minh chứng kỹ năng thật theo 3 mục tiêu FPT / NVIDIA TAO / Qualcomm.
5. **`m5-28-flows.spec.ts` (1/1 PASS)**:
   - Thi trượt cổng Mastery (`0%`) → xem giải thích ôn tập → thi lại đạt `100%`; hàng đợi SM-2 & flashcard; điều hướng bàn phím & tìm kiếm toàn cục (`315` bài tập + `153` thuật ngữ); Project Studio **từ chối chuỗi giả mạo `'Ran 10 tests... OK'`, chặn `--target reference` (`exit 3`)**, và chỉ nghiệm thu bằng biên lai ký số hợp lệ từ không gian làm việc ngoài (`--workspace-dir`).
6. **`m6-aud-remediation.spec.ts` (1/1 PASS)**:
   - Ẩn giải thích khi chọn sai MCQ lần đầu; chặn biên lai bài tập GPU khi mã nguồn trong khung soạn thảo lệch `codeSha256Prefix` cũng như khi sai chữ ký HMAC; yêu cầu hoàn thành đủ **`3/3` bài tập lõi** của `lesson-p05-01` mới lên `PRACTICED` -> `MASTERED`; nhánh `QUICK_REVIEW` cập nhật động nút `"Học tiếp"`.
7. **`v21-next-progress.spec.ts` (3/3 PASS + `5/5` Lặp Ổn định)**:
   - Bảo toàn nguyên tử khi giao dịch IndexedDB bị hủy giữa chừng và thử lại không nhân đôi bản ghi.
   - Chặn triệt để hành vi chỉ bấm `"Đánh dấu đã đọc"` để nhảy cóc bài học; giữ vững trạng thái `"Học tiếp"` qua F5, mở lại tab và khôi phục JSON.
   - Giữ vết mở lời giải `L6` bền vững qua F5 (chặn ở `ASSESSMENT_PASSED`) và khôi phục lên `MASTERED` khi người học tự giải sạch bài biến thể (`variantOfExerciseId`).
8. **`v21-prerequisites.spec.ts` (1/1 PASS)**:
   - Cổng Computer Vision (`assess-p06-mastery`) chỉ cho xem trước và khóa nút nộp bài cho tới khi hoàn thành đủ toàn bộ các mốc của `proj-1-image-classifier`.
9. **`workspace-navigation.spec.ts` (1/1 PASS)**:
   - Giao diện di động `320x780` của Codex ưu tiên thẻ `"Học tiếp"`, hỗ trợ phím tắt `Tab`/`Enter`/`Escape` trên trình đơn & ô tìm kiếm, nhảy mục lục bài học và không tràn ngang.
10. **`v3-phase4-experience.spec.ts` (1/1 PASS — Mới bổ sung ở Phase 5)**:
    - Kiểm chứng thanh **6 chế độ học tập** trên `/learn/lesson-p01-01` (`1. Học lý thuyết & Trace` ẩn phần bài tập; `3. Tự luyện độc lập` khóa gợi ý trước lần chạy thử đầu tiên; liên kết trực tiếp sang `4. Ôn tập SM-2`, `5. Thi kiểm tra`, `6. Dự án thực chiến`).
    - Kiểm chứng tìm kiếm xuyên suốt **toàn bộ `542` bài tham khảo gốc** không bị cắt `.slice(0, 8)` trên `/resources` kèm nhãn `Upstream 00..19` và `UNREVIEWED_IMPORT`.
    - Kiểm chứng công tắc **`Chia cho √d_k (Scaled Dot-Product)`** và bộ chọn `d_k = 16` trên `/labs/lab-13-attention` thể hiện trực quan hiện tượng bão hòa Softmax khi tắt chia $\sqrt{d_k}$.

---

## 5. Giới hạn Xác minh Kỹ thuật Được Công bố Trung thực (Honest Technical Limitations)

1. **PyTorch CUDA trên GPU vật lý RTX 4060 (`PARTIAL`)**: Máy kiểm thử có phần cứng thật **`NVIDIA GeForce RTX 4060 Laptop GPU` (`8188 MiB` VRAM, Driver `576.40`)**, nhưng môi trường `.venv\stabilization-projects` hiện cài gói **`torch 2.14.0+cpu`** (`torch.cuda.is_available() == False`), còn `.venv` gốc chỉ có `pip 24.3.1`. Do đó `28` bài học và `36` bài tập gắn nhãn `LOCAL_RTX4060_GPU` cùng 9 dự án đã được xác minh thực thi 100% qua nhánh tương thích CPU (`device = 'cuda' if torch.cuda.is_available() else 'cpu'`), chưa đo trực tiếp kernel CUDA / AMP `fp16` trên VRAM thật.
2. **3 bài học `LOCAL_WSL2_DOCKER` (`PARTIAL`)**: Các bài đặc thù yêu cầu Linux container / WSL2 + Docker (như NVIDIA TAO container, Milvus standalone/Lite, Docker multi-stage) được xác minh cú pháp AST và cấu trúc nội dung, không chạy container Docker trực tiếp trong bài kiểm thử tự động Windows PowerShell.
3. **Khóa ký biên lai cục bộ ở mô hình Local-First (`BY DESIGN / SELF-STUDY`)**: Sau khi đóng lỗ hổng `--target reference` (`exit 3`) và kiểm tra mã băm starter chưa sửa (`exit 4`), ứng dụng đơn người dùng không máy chủ chấm bài từ xa vẫn lưu khóa HMAC cục bộ trên máy người học — phù hợp mục tiêu chống tự dối mình khi tự học, không thay thế hệ thống thi có giám thị phía server.
4. **Cảnh báo cấu hình phụ Vite 5 (`LOW`)**: `vitest.config.ts` in cảnh báo tương thích tương lai của Vite (`configLoader: 'native'`) trên stderr nhưng không ảnh hưởng tới bất kỳ kết quả kiểm thử nào (`60/60 PASS`).

---

## 6. Bàn giao Production Server Sạch cho `@user-learner` (Scenarios A–F)

- Tiến trình `npm.cmd run start` (`next start -H 127.0.0.1 -p 3000`) đã được khởi chạy sạch sẽ từ bản build V3 Phase 5 vừa đạt `verify:all` (`exit 0`).
- Đã kiểm tra phản hồi **HTTP `200`** trên `/dashboard`, `/onboarding`, `/learn/lesson-p01-01`, `/resources`, `/labs/lab-13-attention`, `/projects`, `/career`.
- Toàn bộ tiến trình build/test nặng đã kết thúc, nhường trọn vẹn tài nguyên RAM 16GB và cổng `127.0.0.1:3000` cho `@user-learner` thực hiện độc lập 6 kịch bản hành trình người học (Scenarios A–F).
