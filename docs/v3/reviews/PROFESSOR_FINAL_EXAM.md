# KỲ SÁT HẠCH HỌC THUẬT CUỐI CÙNG ĐỘC LẬP — AI FORGE V3 (`PROFESSOR_FINAL_EXAM.md`)

- **Vai trò**: `PROFESSOR FINAL (Fresh Independent Harvard-Level Academic Examiner)` — bối cảnh kiểm định hoàn toàn độc lập với Builder, Tester và reviewer trước đó.
- **Tuyên bố Vai trò & Liêm chính**: Mô phỏng hội đồng kiểm định học thuật khắt khe lấy cảm hứng từ chuẩn mực nghiên cứu và giảng dạy đại học hàng đầu; **KHÔNG phải** sự chứng nhận của Đại học Harvard hay giảng viên con người thật (`0 HUMAN_REVIEWED`). Mọi điểm số và phán quyết dưới đây được lập lại từ đầu trên tệp nguồn thực tế của workspace `e:\AI_Forge` (nhánh `codex/ai-forge-workspace-ux`, `HEAD 185ee89a8b08ab7ff90cf210303f3a865172f3df` + thay đổi M2/M3/Boost hotfixes chưa commit), **không sao chép** điểm `90.5/100` của V2 hay `96.26/100` trước đó.
- **Thời điểm kiểm định**: `2026-12-06T16:28:00+07:00` (cập nhật đồng bộ hậu kiểm sau hoàn tất tuần tự `/swarm` → `/boost` → `/run-workflow` → `Final Audit Frozen-Code Gate` lúc `2026-12-06T21:48:00+07:00`)
- **Tài liệu đối chiếu & kiểm chứng trực tiếp**:
  - Mã nguồn & nội dung: `src/**`, `content/**`, `projects/**`, `scripts/**`, `tests/**`
  - Thực thi kiểm chứng trực tiếp (read-only): `e:\AI_Forge\.venv\Scripts\python.exe` (`Python 3.13.7`, `torch 2.15.0+cpu`, `CUDA=False`, `numpy 2.5.5`, `scikit-learn 1.9.1`, `faiss-cpu 1.16.1`)
  - Hồ sơ chiến dịch: `docs/v3/LESSON_AUDIT_MATRIX.json`, `docs/v3/reviews/MINOR_FIXES_71_TRACKING.md`, `docs/v3/reviews/USER_V3_RETEST_REPORT.md`, `docs/v3/reviews/SWARM_CROSS_REVIEW.md`, `docs/v3/reviews/SWARM_LEARNER_VERIFICATION.md`, `docs/v3/reviews/BOOST_DEEP_INVESTIGATION.md`, `docs/v3/reviews/WORKFLOW_EXECUTION_REPORT.json`, `docs/v3/USER_LEARNING_REPORT.md`, `docs/overnight/FINAL_ACADEMIC_VERDICT.md`, `RECOVERY_MANIFEST.md`, `final_audit_verify_all.log` (`2026-12-06T21:41:09+07:00` → `21:46:11+07:00`).

---

## Phần 0 — Công Bố Bắt Buộc Về Tài Liệu Đặc Tả Gốc Bị Thiếu (`BLOCKER`: Nguyên Văn V3 Mục 6.2, 6.3, 6.5)

Tuân thủ nghiêm ngặt `AI_FORGE_V3_ABSOLUTE_QUALITY_PROTOCOL.md` (§2 & §17) và `ORIGINAL_REQUEST.md`:

1. **Kết luận**: **KHÔNG TÌM THẤY** văn bản nguyên văn của yêu cầu nghiệm thu V3 gốc cho **Mục 6.2** (Rubric 100 điểm toàn chương trình V3), **Mục 6.3** (nguyên văn đủ 30 câu hỏi phản biện V3) và **Mục 6.5** (ngưỡng/điều kiện nghiệm thu V3) bên trong `e:\AI_Forge` hay thư mục protocol nguồn.
2. **Phạm vi tìm kiếm đã thực hiện trực tiếp (`2026-12-06`)**:
   - Toàn bộ tài liệu gốc repository: `e:\AI_Forge\*.md` (`AGENTS.md`, `HANDOFF.md`, `START_HERE.md`, `README.md`, `ARCHITECTURE.md`, `CURRICULUM_GUIDE.md`, `LEARNER_GUIDE.md`, `WINDOWS_SETUP.md`, `CONTRIBUTING.md`).
   - Toàn bộ `e:\AI_Forge\docs\**` (bao gồm `docs/v3/**`, `docs/overnight/**`, `docs/research/**`, `docs/stabilization/**`).
   - Toàn bộ mã nguồn, học liệu, script và kiểm thử: `e:\AI_Forge\content\**\*.json`, `e:\AI_Forge\src\**\*`, `e:\AI_Forge\scripts\**\*`, `e:\AI_Forge\tests\**\*`.
   - Thư mục tải về: `%USERPROFILE%\Downloads\*.md` (bao gồm `AI_FORGE_V3_ABSOLUTE_QUALITY_PROTOCOL.md`).
3. **Những gì thực sự tồn tại để đối chiếu**:
   - **Rubric từng bài học Mục 6.1 (V3)** trong `docs/v3/LESSON_AUDIT_MATRIX.json` (7 tiêu chí / 100 điểm cho 125 bài Core).
   - **Rubric toàn chương trình 100 điểm của V2 (Section 6.2 — 8 hạng mục)** và **19 câu hỏi phản biện gốc của V2 (Section 6.3)** trong `docs/overnight/FINAL_ACADEMIC_VERDICT.md` (cùng 10 tệp root release Section 6.5 đã được xác minh có mặt `10/10` ở gốc repo: `LICENSE`, `THIRD_PARTY_NOTICES.md`, `README.md`, `WINDOWS_SETUP.md`, `LEARNER_GUIDE.md`, `ARCHITECTURE.md`, `CURRICULUM_GUIDE.md`, `CONTRIBUTING.md`, `.env.example`, `start-ai-forge.bat`).
   - **Tham chiếu gián tiếp tới Câu hỏi #29** trong `docs/v3/USER_LEARNING_REPORT.md:51` (*"Dành cho Câu hỏi #29 & Vòng Hoàn thiện Cuối"*).
4. **Kỷ luật trung thực**:
   - Trạng thái đối với nguyên văn đặc tả V3 Mục 6.2 / 6.3 / 6.5 được ghi nhận chính thức là **`BLOCKED`**.
   - Tài liệu này **tuyệt đối không ngụy tạo** tiêu chí thay thế rồi tuyên bố là nguyên văn Mục 6.2/6.3/6.5. Thay vào đó, kỳ sát hạch sử dụng:
     - (i) **Rubric Mục 6.1 (`125` bài học)** đã có trong `LESSON_AUDIT_MATRIX.json`;
     - (ii) **Rubric Section 6.2 (`100` điểm, `8` hạng mục) đã được ghi nhận ở `docs/overnight/FINAL_ACADEMIC_VERDICT.md`**, chấm lại hoàn toàn từ bằng chứng V3 hiện tại;
     - (iii) **Toàn bộ `19` câu hỏi Section 6.3 đã được ghi nhận (`#1–#19`)** cộng **`11` câu hỏi phản biện V3 (`#20–#30`) được gắn nhãn minh bạch `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]`**;
     - (iv) **Cổng nghiệm thu Evidence-Based Acceptance Gates A–F (Protocol §17)**.

---

## Phần 1 — Kiểm Chứng Rubric Từng Bài Học Mục 6.1 (`docs/v3/LESSON_AUDIT_MATRIX.json`)

Kiểm tra trực tiếp bằng Python trên mảng `lessons` của `docs/v3/LESSON_AUDIT_MATRIX.json` và đối chiếu với `content/lessons/**` + `content/exercises/*.json`:

| Chỉ số kiểm chứng | Giá trị ghi trong `summary` | Giá trị tính trực tiếp từ `lessons[]` (125 mục) | Phán quyết kiểm chứng |
|---|---:|---:|---|
| Tổng số bài Core | `125` | `125` | `VERIFIED` |
| `APPROVED` | `64` (`51.2%`) | `64` | `VERIFIED` (tăng từ `54` sau khi xác minh sửa triệt để `10` bài: `p01-02`, `p01-03`, `p02-04`, `p02-09`, `p03-01`, `p03-05`, `p03-08`, `p05-02`, `p07-07`, `eng-11`) |
| `APPROVED_WITH_MINOR_FIXES` | `61` (`48.8%`) | `61` | `VERIFIED` (giữ trung thực mức `LOW`, không ép nâng hàng loạt) |
| `MAJOR_REVISION_REQUIRED` | `0` | `0` | `VERIFIED` |
| `REJECTED` | `0` | `0` | `VERIFIED` |
| `UNREVIEWED` | `0` | `0` | `VERIFIED` |
| Điểm trung bình Mục 6.1 (/100) | `96.36` | `96.36` (`min = 94` [`lesson-p06-02`], `max = 99` [`lesson-p01-04`]) | `VERIFIED` |
| Tổng bài tập / Bài tập code / Biến thể | `317` / `219` / `12` | `317` / `219` (`160` bài `3+` TC + `59` bài `2` TC trên `40` bài học, `348` mutants) / `12` (`12/125` bài có biến thể) | `VERIFIED` |
| Thời lượng bài học Core (danh nghĩa vs thực tế) | `5,390` vs `5,594` phút (`+204m`) | Khớp JSON | `VERIFIED` (chỉ tính phần bài học Core, chưa tính project/reading) |

- **Kiểm chứng chéo Sổ 71 Minor Fixes (`docs/v3/reviews/MINOR_FIXES_71_TRACKING.md`)**:
  - Đủ `71/71` bản ghi cá thể với đủ 9 trường bắt buộc: **`10`** bài nâng `APPROVED`, **`2`** bài Phase 5 (`lesson-p05-05`, `lesson-p05-10`) đã bổ sung `L5 COLD_START` mới và sửa lỗi chính trên nội dung thật, **`15`** bài tăng cường bài tập lên 3 test cases (giữ `MINOR` do còn bài 2-TC khác hoặc `RUNTIME_DISCLOSURE`/`EST_MINUTES_DELTA`), **`44`** bài chưa sửa giữ `APPROVED_WITH_MINOR_FIXES` mức `LOW` (`10 + 2 + 15 + 44 = 71`).
  - **Cập nhật sau Boost hotfix trên đĩa**: Hai lỗi `single-backtick \`python` ở Hint L5 của `ex-p05-05-coldstart-adamw-cosine` và `ex-p05-10-coldstart-grad-clip-sanity` (được phát hiện ở M4/Boost) **đã được sửa thành triple-backtick ```` ```python ````** (`content/exercises/phase-03-06.json:6359,6435`), quét trực tiếp toàn bộ `219/219` bài tập code hiện cho kết quả `0` lỗi single-backtick L5, và `scripts/validate-content/validate.mjs:759-763` đã khóa quy tắc cấm lặp lại. Hai bài `lesson-p05-05` và `lesson-p05-10` vẫn giữ hợp lý trạng thái `APPROVED_WITH_MINOR_FIXES` do vẫn còn 1 bài tập 2-test-case (`ex-p05-05-debug-scheduler`, `ex-p05-10-debug-targets`) và cảnh báo ranh giới Pyodide mô phỏng trong bài `LOCAL_RTX4060_GPU`.

---

## Phần 2 — Chấm Điểm Lại Từ Đầu Rubric Toàn Chương Trình 100 Điểm (Theo Section 6.2 Đã Ghi Nhận Ở `docs/overnight/FINAL_ACADEMIC_VERDICT.md`)

> **Lưu ý liêm chính**: Bảng dưới đây sử dụng cấu trúc 8 hạng mục / 100 điểm của Section 6.2 đã được ghi nhận trong `docs/overnight/FINAL_ACADEMIC_VERDICT.md` (do nguyên văn Mục 6.2 riêng của V3 không có trong repository), **chấm lại hoàn toàn độc lập từ bằng chứng V3** — tuyệt đối không giữ điểm `90.5/100` của V2 và trừ điểm thẳng thắn vào mọi lỗ hổng còn tồn tại.

| # | Hạng mục Rubric (Section 6.2) | Tối đa | Điểm V3 chấm lại | Tỷ lệ | Ngưỡng >=80% | Căn cứ bằng chứng & Lý do trừ điểm độc lập |
|---|---|---:|---:|---:|:---:|---|
| 1 | **Scientific correctness** *(Chính xác khoa học)* | 20 | **18.5** | **92.5%** | ĐẠT | Toàn bộ kiến thức toán/ML/DL/CV/Retrieval/Transformer cốt lõi chuẩn xác; lỗi `lesson-p05-05.json:30` (`76.2168 -> SGD 0.5253 vs AdamW 41.1307`) đã sửa và xác minh trực tiếp bằng PyTorch; bảng `p07-08` (`\lvert...\rvert`) và `eng-05` (`` `\|` ``) giữ nguyên nghĩa toán; vòng `/boost` đã bổ sung chế độ `boundary_noise_stress_2x2` (Nagel et al., ICCV 2019) đạt `std > 0` và `quantization_effect_spatial_acc = -0.2156`. **Trừ `1.5` điểm**: (a) chế độ mặc định `regime="clean"` và dữ liệu của `run_ablation.py` vẫn là patch tổng hợp $3\times 8\times 8$ (tỷ lệ nén `4.0x` chỉ tính trọng số, đã kèm `methodology_note` + `2.4x`/`2.0x` additive); (b) `.venv` dùng `torch 2.15.0+cpu` (`CUDA=False`), chưa đo thực nghiệm kernel CUDA / VRAM RTX 4060 trên `28` bài học / `38` bài tập GPU. |
| 2 | **Curriculum sequencing & prerequisites** *(Trình tự & tiên quyết)* | 15 | **13.5** | **90.0%** | ĐẠT | `14` phases, `125` lessons, `0` dead-end DAG, `0` chu trình; cầu nối C++ -> Python -> ML -> CV -> Retrieval -> Transformer hợp lý; `QUICK_REVIEW` bỏ qua `p01-01..08` đúng logic (`scorer.ts`, `planner.ts`). **Trừ `1.5` điểm**: (a) `WEEKLY_PLAN.json` giữ danh nghĩa `<= 420m/tuần` (`8,520m`), nhưng khi cộng `realisticMinutesEstimate` (`LESSON_AUDIT_MATRIX.json`) và `14` bài đọc `readings.json` (`225m` chưa cộng tách dòng), các Tuần `3, 6, 7, 10, 11, 12` vượt ngưỡng `420m` (Tuần 6 lên `451m`) và Tuần `13–15` chạm trần `420/420m` không có biên dự phòng; (b) `W19–W20` (Detection/Panoptic/SAM/TAO) nén lý thuyết nhanh và `track-a` DSA (`10` bài) chỉ ở mức nền tảng. |
| 3 | **Teaching clarity** *(Độ rõ ràng sư phạm)* | 15 | **14.0** | **93.3%** | ĐẠT | Giải thích chi tiết tiếng Việt `286–640` từ/bài, ví dụ nhẩm tay số nhỏ, cầu nối C++ xuyên suốt; `42` sơ đồ Mermaid ở Phase 9–11 + Track A/B nay đã có đầy đủ dấu tiếng Việt tự nhiên, không đè nhãn cạnh và có gợi ý kéo ngang (`SWARM_CROSS_REVIEW.md`); Việt hóa đủ 13 khóa JSON và thêm bảng $2\times 2$ trên `proj-research-ext`; cột 3 bảng `p07-08` Mobile rộng `152px`; `0/219` bài code còn lỗi single-backtick L5. **Trừ `1.0` điểm**: (a) `0 HUMAN_REVIEWED` trên 100% nội dung; (b) `35` bài `LOCAL_*` có bài tập chạy mô phỏng `PYODIDE_BROWSER` vẫn còn nhiều bài chưa công bố ranh giới mô phỏng ngay trong thân bài; (c) một vài chi tiết nhỏ còn lại như nhãn slug kỹ thuật trên bảng liên kết `/career`. |
| 4 | **Practical learning quality** *(Chất lượng thực hành)* | 15 | **12.5** | **83.3%** | ĐẠT | `219/219` bài tập code có `negativeMutants` (**`348/348` mutants**, `160/219` bài đạt `3+` test cases); vòng `/boost` đã vá lỗi thiếu `sqlite3` tại `assess-p02-mastery#p02-q6`, chặn `unittest.mock.ANY`, `_SmartChameleon`/`_StatefulChameleon` (`0/219` vượt rào) và khôi phục trạng thái Worker liên lượt chạy. **Trừ `2.5` điểm**: (a) **`113/125` (`90.4%`) bài học thiếu `variantOfExerciseId`** khiến lỡ sai MCQ/PREDICT_OUTPUT 1 lần hay mở L6 là khóa trạng thái `MASTERED` ở `ASSESSMENT_PASSED` (cả `CodePlaygroundPanel.tsx` và `ExerciseCard.tsx` đã cảnh báo trước & sau đầy đủ); (b) còn `59/219` bài tập code dùng `2` test cases trên `40` bài học (`9/59` có `except/ValueError` ở `tc-2`) và kiến trúc thực thi cùng tiến trình Python (`sys._getframe`); (c) `LOCAL_RECEIPT_HMAC_KEY` ở client JS và `--workspace-dir` ngoài thư mục `reference/`. |
| 5 | **Assessment validity** *(Độ tin cậy đánh giá)* | 10 | **8.0** | **80.0%** | ĐẠT | Cổng `CODE_DEBUG` bắt buộc 100% trên mọi `MASTERY_GATE` (`p02-q6` `sqlite3` chạy mượt `3/3` trên Chromium); vòng `/boost` đã chặn sao chép nguyên văn `rubricChecklistVi`, lọc token rác (`xyz, abc`), siết cụm `size >= 4` và ranh giới Unicode trong `validateRubricSelfReview`. **Trừ `2.0` điểm**: (a) theo bản chất chấm ngoại tuyến không có giám khảo ngữ nghĩa, `validateRubricSelfReview` vẫn là bộ đối sánh từ khóa/cụm từ tất định có thể bị lách nếu ghép câu có nghĩa giả chứa đủ cụm từ khóa ngoài danh sách mẫu ngộ nhận; (b) còn `59` bài tập code 2-test-case trên `40` bài học cần mở rộng dần lên `3–4` test cases. |
| 6 | **Career alignment** *(Độ khớp mục tiêu nghề nghiệp)* | 10 | **8.5** | **85.0%** | ĐẠT | Ma trận `CAREER_SKILL_MATRIX.json` phân loại trung thực trạng thái nhận thức luận (`VERIFIED_MANDATORY`, `INFERRED_PREPARATION`, `UNKNOWN_UNVERIFIED`); FPT AI (RAG/FAISS/CLIP/FastAPI) khớp tốt; NVIDIA (PyTorch/CV/Seg/Transformer) có nền vững trừ TAO container; Qualcomm có khung thống kê/ablation. **Trừ `1.5` điểm**: `p10-06` (NVIDIA TAO + TensorRT) chỉ ở mức Exposure, Qualcomm Research Residency đòi hỏi thực nghiệm dữ liệu thật vượt xa `3x8x8`, và DSA `track-a` mới ở mức nền tảng nhập môn phỏng vấn. |
| 7 | **Project & research quality** *(Chất lượng dự án & nghiên cứu)* | 10 | **8.0** | **80.0%** | ĐẠT | `9/9` dự án Python đạt `57/57` `unittest` trên `reference/` (`0` skip) và `9/9` `FAIL` trên `starter/` (`final_audit_verify_all.log`); `run_ablation.py` có đủ thiết kế giai thừa $2\times 2$ 4 nhánh (`2.4x`/`2.0x` nén thực tế + `methodology_note`) **và đã bổ sung chế độ chịu tải `boundary_noise_stress_2x2` (Nagel et al., ICCV 2019) đạt `std > 0` & `quantization_effect_spatial_acc = -0.2156`**. **Trừ `2.0` điểm**: chế độ mặc định `regime="clean"` vẫn cho `std = 0.0`, và cả hai chế độ vẫn chạy trên patch tổng hợp $3\times 8\times 8$ thay vì bộ dữ liệu ảnh thật; các `proj-1..3` dùng fixture nhỏ tất định trong CI. |
| 8 | **Source reliability & licensing** *(Nguồn tham khảo & bản quyền)* | 5 | **4.5** | **90.0%** | ĐẠT | Có `LICENSE` (MIT), `THIRD_PARTY_NOTICES.md` trích rõ nguồn MIT `rohitg00/ai-engineering-from-scratch` cùng cảnh báo `CC BY-NC-SA`, `45/45` nguồn `SOURCE_CATALOG.json` xác minh HTTP `200` trực tiếp trong Gate 1 (`verify:sources`, `2026-12-06`), và `542` bài nhập gắn nhãn rõ `ORIGINAL_ENGLISH · UNREVIEWED_IMPORT · 0 HUMAN_REVIEWED`. **Trừ `0.5` điểm**: `HTTP 200` chỉ chứng minh URL còn sống tại thời điểm kiểm tra (`2026-12-06`), chưa chứng minh đối chiếu từng khẳng định học thuật trong 125 bài với nội dung nguồn gốc. |
| **TỔNG** | **Tất cả 8 hạng mục (V2 Section 6.2)** | **100** | **87.5** | **87.5%** | **8/8 >= 80% (`< 90` ngưỡng V2)** | Toàn bộ `8/8` hạng mục đạt `>= 80%`, **nhưng tổng điểm `87.5/100` thấp hơn ngưỡng `90/100` của V2 Section 6.2** do trừ trung thực cho các giới hạn kiến trúc/nội dung thực tế còn mở (giới hạn chấm tự luận từ khóa offline & cùng tiến trình `sys._getframe`, `59` bài code 2-TC trên `40` bài học, `113/125` thiếu biến thể, dữ liệu tổng hợp `3x8x8`, `torch+cpu`, quá tải thực tế ở 6 tuần, `0 HUMAN_REVIEWED`). |

---

## Phần 3 — Trả Lời Đầy Đủ 30 Câu Hỏi Phản Biện (19 Câu Gốc V2 Section 6.3 + 11 Câu V3 Phái Sinh)

> **Quy ước ghi nhãn minh bạch**:
> - **Câu #1–#19**: Đúng nguyên văn 19 câu hỏi phản biện Section 6.3 đã ghi nhận tại `docs/overnight/FINAL_ACADEMIC_VERDICT.md`, được kiểm định và trả lời lại hoàn toàn từ dữ liệu V3 hiện tại.
> - **Câu #20–#30**: Được gắn nhãn rõ ràng **`[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]`** vì nguyên văn Mục 6.3 của V3 không có trong repository.
> - Mỗi câu trả lời đều bắt buộc có đủ 6 tiểu mục theo Protocol §4.1: **Kết luận**, **Evidence**, **File liên quan**, **Lập luận kiểm chứng**, **Phản chứng hoặc giới hạn**, **Trạng thái nghiệm thu**.

---

### Câu 1) What important foundations are missing?

- **Kết luận**: Chương trình V3 đã lấp được nhiều lỗ hổng thực hành của V2 (như Python Recovery chuyển từ C++, Data Leakage, $2\times 2$ ablation, nạp ảnh thực ở Project 1), nhưng vẫn thiếu thực hành **C++-to-AI inference runtime (`pybind11`/LibTorch/TensorRT C++ API)**, **tính toán/kiểm định thống kê hình thức (MLE/MAP, `t-test`/McNemar)**, **kỹ thuật Python nâng cao (`asyncio`, context manager, packaging `pyproject.toml`)**, và **theo dõi thực nghiệm/profiling thực tế (W&B/MLflow, `torch.profiler`/Nsight)**.
- **Evidence**: Kiểm tra `content/lessons/phase-01/*`, `phase-02/*`, `phase-03/*`, `phase-10/lesson-p10-06.json`, `projects/research-extension/reference/run_ablation.py`, và `PROFESSOR_M4_M5_M7_REVIEW.md` (Phần B & Phần D).
- **File liên quan**: `content/lessons/phase-01/lesson-p01-01.json`..`16.json`, `content/lessons/phase-03/lesson-p03-01.json`..`10.json`, `content/lessons/phase-10/lesson-p10-06.json`, `projects/research-extension/reference/research_eval.py`.
- **Lập luận kiểm chứng**: Với hồ sơ `C1` (sinh viên IT năm 3 có nền C++, hướng NVIDIA TAO & Qualcomm Research), `lesson-p10-06.json` mới dừng ở đọc hiểu cấu hình YAML/JSON TAO và khái niệm Conv-BN Fusion; `phase-03` (`430m` danh nghĩa) dạy đại số tuyến tính, chuẩn phổ vs Frobenius, Log-Sum-Exp và GD nhưng bỏ qua chứng minh MLE/MAP và kiểm định giả thuyết cổ điển (chỉ có Bootstrap 95% CI trong `research_eval.py`).
- **Phản chứng hoặc giới hạn**: Trong ràng buộc trần `154 giờ / 22 tuần` cho người mới bắt đầu AI/ML từ con số 0, việc không nhồi `pybind11`/Nsight/MLflow vào 12 tuần lõi là sự đánh đổi phạm vi hợp lý của V3, không phải lỗi sai khoa học — nhưng cần công bố rõ để sinh viên không ảo tưởng đã học đủ hệ thống C++ inference.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES` *(phạm vi lõi V3 hợp lý, thiếu phần mở rộng nâng cao đã công bố)*.

---

### Câu 2) Which lessons teach advanced concepts too early?

- **Kết luận**: Rủi ro nhảy bước nặng nhất của V2 (`lesson-p07-07` dạy CLIP trước Phase 9) đã được bắc cầu bằng giải thích trực giác Attention & InfoNCE; tuy nhiên **`Tuần 19–20` (`lesson-p09-06..08` và `lesson-p10-01..06`)** vẫn dồn mật độ khái niệm rất cao (VLM, LoRA/QLoRA, KV-cache quantization, Detection, Panoptic/Mask2Former, SAM, NVIDIA TAO) trong thời lượng ngắn.
- **Evidence**: `content/lessons/phase-07/lesson-p07-07.json:29` (đã nâng lên `APPROVED`), `content/curriculum/WEEKLY_PLAN.json` (Tuần 14, 19, 20), `docs/v3/ACADEMIC_ISSUES.json` (`V3-ACAD-004` & `005` đã đóng).
- **File liên quan**: `content/lessons/phase-07/lesson-p07-07.json`, `content/lessons/phase-09/lesson-p09-06.json`..`08.json`, `content/lessons/phase-10/lesson-p10-01.json`..`06.json`, `content/curriculum/WEEKLY_PLAN.json`.
- **Lập luận kiểm chứng**: Ở Phase 0–8, toàn bộ các lỗi dùng khái niệm trước khi dạy (như `lesson-p02-01` hỏi `venv` trước `p02-03`, `lesson-p05-07` dùng BatchNorm/Dropout trước `p05-09`) đã được sửa ở Wave 3A–3C (`ACADEMIC_ISSUES.json`). Còn `lesson-p07-07` (Tuần 14) dạy CLIP trước `phase-09` (Tuần 18) nhưng đã bổ sung đoạn bắc cầu self-contained về Scaled Dot-Product và $\tau$ so với $\sqrt{d_k}$. Ngược lại, `Tuần 19–20` (`400m + 365m` danh nghĩa) chuyển quá nhanh qua 6 kiến trúc phức tạp liên tiếp.
- **Phản chứng hoặc giới hạn**: Sinh viên đã qua Phase 5–8 sẽ đọc hiểu được mặt ý tưởng ở `Tuần 19–20`, nhưng khó đạt mức làm chủ sâu mọi kiến trúc chỉ trong 2 tuần nếu không dành thêm thời gian ngoài khung 7h/tuần.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 3) Which modules are unnecessarily long?

- **Kết luận**: Không có học phần nào thừa nội dung vô ích đối với đúng đối tượng mục tiêu "quên Python"; ngược lại, tính năng `QUICK_REVIEW` cho `phase-01` đã rút ngắn hợp lý cho người đã nhớ Python, trong khi `phase-10` và `track-a` thuộc nhóm gọn.
- **Evidence**: `src/lib/diagnostic/scorer.ts`, `src/lib/scheduling/planner.ts`, `tests/unit/adversarial-integrity.test.ts:220-240`, `WEEKLY_PLAN.json`.
- **File liên quan**: `src/lib/diagnostic/scorer.ts`, `src/lib/scheduling/planner.ts`, `src/lib/curriculum/prerequisites.ts:261-269`.
- **Lập luận kiểm chứng**: `phase-01` (`16` bài) giải quyết đúng nỗi đau của sinh viên nền C++ hay sai `0-based`, mutability, `is None` vs falsy, aliasing; còn nếu `D2_PY_SYNTAX >= 0.85` và `D3_CODE_REPAIR >= 0.85`, `PHASE1_QUICK_REVIEW_SKIP_IDS` cho phép nhảy qua `p01-01..08` vào thẳng `p01-09` (giữ các bẫy khó và `mini-01`), giúp tiết kiệm ~5 giờ ở 3 tuần đầu mà không làm mất trạng thái trung thực `LEARNING` của các bài được bỏ qua.
- **Phản chứng hoặc giới hạn**: Nếu một sinh viên tự tin qua `QUICK_REVIEW` nhưng vẫn hổng kỹ năng `enumerate`/`zip`/`slicing` khi vào Phase 2, bài được skip không bị chặn mở khóa nhưng giữ `LEARNING` trên giao diện để nhắc ôn lại.
- **Trạng thái nghiệm thu**: `APPROVED`.

---

### Câu 4) Which lessons contain technical inaccuracies?

- **Kết luận**: **Không còn lỗi sai khoa học mức `CRITICAL` hoặc `HIGH` nào được phát hiện còn mở** trên `125/125` bài học Core. Mâu thuẫn nghiêm trọng cuối cùng ở `lesson-p05-05.json:30` (giải thích sai số liệu chạy thật của `SGD` vs `AdamW`) đã được sửa khớp 100% với thực thi PyTorch; lỗi bảng Markdown ở `p07-08` và `eng-05` đã được sửa đúng ký hiệu toán học.
- **Evidence**: Thực thi trực tiếp `.venv\Scripts\python.exe` trên `lesson-p05-05.json:34` cho ra chính xác `initial_loss: 76.2168`, `SGD 4-step loss: 0.5253`, `AdamW 4-step loss: 41.1307`, `Cosine LR: [0.05, 0.0427, 0.025, 0.0073]`; kiểm chứng `LESSON_AUDIT_MATRIX.json` ghi `scientificIssues: 0` và `125/125` bài khớp tổng điểm thành phần; Frozen-Code Gate 1 `final_audit_verify_all.log` (`verify:examples` đạt `exit 0` trong `13.1s`: `122` bài học chạy thật [`94+28`] khớp `expectedOutput`, `3` bài `LOCAL_WSL2_DOCKER` `syntax_only`, `219/219` bài tập code + **`348/348` negative mutants**).
- **File liên quan**: `content/lessons/phase-05/lesson-p05-05.json`, `content/lessons/phase-07/lesson-p07-08.json`, `content/lessons/track-b/lesson-eng-05.json`, `docs/v3/ACADEMIC_ISSUES.json`, `docs/v3/LESSON_AUDIT_MATRIX.json`.
- **Lập luận kiểm chứng**: Đã kiểm tra chéo cả `p03-04` (chuẩn phổ vs Frobenius), `p03-10` (Fused Log-Sum-Exp `[-1000, 0] -> 1000.0`), `p04-01` (`Test Accuracy: 0.8 | Test F1: 0.4286`), `p06-05` (`phi tuyến tính`), `p06-08` (`5-bin ECE`), `p09-02/03` (`-np.inf` mask & `.view().transpose(1,2)`), và `engines.ts` (Lab 6 Tikhonov `1e-10`, Lab 13 $\sqrt{d_k}$, Lab 15 IoU/Dice).
- **Phản chứng hoặc giới hạn**:
  1. Ở Lab 15 (`src/lib/labs/engines.ts:853-886`), quy ước `IoU = 1.0, Dice = 1.0` khi cả `pred` và `gt` cùng rỗng (`union == 0`) là hợp lệ theo một số benchmark, nhưng khác với thư viện trả `0.0` khi empty — sinh viên cần biết rõ quy ước biên này.
  2. Do `0 HUMAN_REVIEWED`, kết luận `0` lỗi sai khoa học là trên phạm vi kiểm định AI + thực thi tự động, không thay thế phản biện từ giảng viên con người.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 5) Which explanations are misleading?

- **Kết luận**: Không còn giải thích sai sự thật khoa học trắng trợn, nhưng vẫn còn **hai vùng cần người học lưu ý ngữ cảnh**: (1) `35` bài học gắn nhãn `LOCAL_PYTHON_CPU`/`LOCAL_RTX4060_GPU`/`LOCAL_WSL2_DOCKER` có bài tập cốt lõi chạy `PYODIDE_BROWSER` mô phỏng bằng Python thuần/NumPy; (2) `research-extension` ở chế độ mặc định `regime="clean"` trên bộ dữ liệu tổng hợp $3\times 8\times 8$ cho `std = 0.0` và `quantization_effect = 0.0` *(đã được khắc phục phần hiển thị trên Tab 1 UI của `proj-research-ext` ở vòng `/swarm` và đã bổ sung chế độ chịu tải `boundary_noise_stress_2x2` `std > 0`, `quantization_effect = -0.2156` ở vòng `/boost`, song cả hai chế độ vẫn dùng dữ liệu tổng hợp `3x8x8`)*.
- **Evidence**: `audit_71_final_output.json` (`RUNTIME_DISCLOSURE: 35`), `projects/research-extension/reference/run_ablation.py` (`methodology_note` & `boundary_noise_stress_2x2` đã xác minh khi chạy trực tiếp), `docs/v3/reviews/USER_V3_RETEST_REPORT.md:39-41`, `docs/v3/reviews/SWARM_LEARNER_VERIFICATION.md`.
- **File liên quan**: `content/lessons/phase-02/*.json`, `phase-05/*.json`, `phase-06/*.json`, `phase-10/*.json`, `projects/research-extension/reference/run_ablation.py`, `docs/v3/KNOWN_LIMITATIONS.md`.
- **Lập luận kiểm chứng**: Nếu một bài mang nhãn `LOCAL_RTX4060_GPU` nhưng trình duyệt chạy Pyodide giả lập mô hình tuyến tính bằng list/NumPy mà không nói rõ trong phần đề bài tập, sinh viên dễ tưởng mình vừa chạy kernel GPU PyTorch thật trên trình duyệt. Tương tự, thấy `ablation_bootstrap_95ci = [1.0, 1.0]` và `4.0x` nén bộ nhớ trên 6 trọng số có thể làm người mới hiểu nhầm INT8 luôn bảo toàn 100% accuracy ở mọi mô hình thật và không tốn byte lưu `scale`/`bias`.
- **Phản chứng hoặc giới hạn**: `run_ablation.py` đã bổ sung `effective_compression_with_scale_x = 2.4`, `effective_compression_with_scale_and_bias_x = 2.0` và `methodology_note`; `KNOWN_LIMITATIONS.md` đã ghi nhận ranh giới Pyodide/CPU/GPU.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 6) Which exercises can be passed without understanding?

- **Kết luận**: Vòng `/swarm` và `/boost` đã đóng các lỗ hổng vượt bài nghiêm trọng nhất: chặn `unittest.mock.ANY`, `_SmartChameleon`/`_StatefulChameleon`, giả mạo `__module__`, nhiễm bẩn Worker (`0/219` vượt rào), và nâng toàn bộ `11` bài tập biên chỉ bắt `ValueError`/trả `{}` ở `tc-2` (gồm `ex-p03-01-linear-combo`, `ex-p03-08-debug-gd-sign`, v.v.) lên `3` test cases + `348/348` `negativeMutants` (`160/219` bài đạt `3+` TC). **Tuy nhiên theo bản chất thực thi ngoại tuyến cùng tiến trình, vẫn còn các giới hạn**: (1) còn **`59/219` bài tập code dùng `2` test cases trên `40` bài học** (`9/59` có `except/ValueError` ở `tc-2`); (2) thao tác đọc/sửa sâu qua `sys._getframe` trong cùng tiến trình Python; (3) copy thư mục `reference/` ra thư mục ngoài để chạy `--workspace-dir`.
- **Evidence**: `docs/v3/reviews/BOOST_DEEP_INVESTIGATION.md` (`BOOST-NEW-02`, `BOOST-STRUCT-01a..c`), `docs/v3/reviews/SWARM_CROSS_REVIEW.md`, `tests/unit/adversarial-integrity.test.ts` (`11/11` PASS), `tests/e2e/boost-regressions.spec.ts` (`2/2` PASS).
- **File liên quan**: `src/lib/code-runner/pyodideHarness.ts`, `scripts/verify-exercise/verify.mjs`, `scripts/verify-projects/verify.mjs`, `content/exercises/*.json`.
- **Lập luận kiểm chứng**: Bộ bảo vệ MRO `co_filename`, 4 phép thử hành vi trả về và `_PINNED_SPECS` trong `pyodideHarness.ts` & `verify.mjs` đã chặn đứng cả 12 biến thể tấn công Chameleon/`ANY`, đồng thời `160/219` bài code đã có `>= 3` ca kiểm thử độc lập. Các điểm còn lại thuộc ranh giới kiến trúc client-side/cùng tiến trình và nhóm `59` bài 2-TC còn lại.
- **Phản chứng hoặc giới hạn**: Trong ứng dụng tự học cá nhân `localhost-only` không có máy chủ chấm bài từ xa, can thiệp `sys._getframe` hay copy `reference/` ra ngoài là gian lận cố ý tự dối mình; nhóm `59` bài 2-TC nên tiếp tục được mở rộng lên `3–4` test cases ở các chu kỳ bảo trì sau.
- **Trạng thái nghiệm thu**: `PARTIAL` *(đã đóng `ANY`/Chameleon `0/219` & 11 bài guard-only thành `348/348` mutants; còn `59` bài 2-TC trên `40` bài học và giới hạn cùng tiến trình)*.

---

### Câu 7) Which assessments fail to measure independent ability?

- **Kết luận**: Cổng `MASTERY_GATE` (`13` cổng) đã đóng lỗ hổng `CODE_DEBUG` bypass, khắc phục lỗi thiếu `sqlite3` ở `p02-q6`, và ở vòng `/boost` đã chặn sao chép nguyên văn `rubricChecklistVi` lẫn đệm token rác (`xyz, abc`) kèm siết cụm `size >= 4`. **Tuy nhiên thành phần tự luận `RUBRIC_SELF_REVIEW` ngoại tuyến về bản chất vẫn là bộ đối sánh từ khóa/cụm từ tất định**, chưa thể thay thế giám khảo con người hay phân tích ngữ nghĩa sâu nếu người dùng cố tình ghép văn bản giả có đủ từ nối và cụm từ khóa ngoài danh sách mẫu ngộ nhận.
- **Evidence**: `docs/v3/reviews/BOOST_DEEP_INVESTIGATION.md` (`BOOST-NEW-01`, `BOOST-NEW-03`, `BOOST-STRUCT-01d`), `src/lib/assessments/mastery.ts`, `tests/unit/adversarial-integrity.test.ts`, `tests/e2e/boost-regressions.spec.ts`.
- **File liên quan**: `src/lib/assessments/mastery.ts`, `content/assessments/*.json`, `src/components/AssessmentRunnerClient.tsx`.
- **Lập luận kiểm chứng**: Builder và vòng `/boost` (`BOOST-NEW-03` & `BOOST-STRUCT-01d`) đã sửa xong lỗi `%\b` ở `eng-q5`, bổ sung ranh giới từ Unicode tiếng Việt cho `NEGATED_MISCONCEPTION_PATTERNS`, chặn sao chép nguyên văn `rubricChecklistVi`, lọc token rác (`xyz, abc`) và siết cụm `size >= 4` (`adversarial-integrity.test.ts`). Nhưng về bản chất kiến trúc ngoại tuyến không có mô hình ngữ nghĩa từ xa, `validateRubricSelfReview` vẫn đếm từ nối (`vì`/`because`) và phủ `>= 2` cụm từ hợp lệ ngoài đề bài/checklist mà không phân tích cấu trúc mệnh đề nhân quả — do đó nếu cố tình ghép câu giả có nghĩa hình thức chứa đủ cụm từ khóa hợp lệ thì vẫn vượt qua.
- **Phản chứng hoặc giới hạn**: Không có LLM chấm tự luận từ xa hay giảng viên con người trong mô hình 100% offline; hàm `validateRubricSelfReview` chỉ có tác dụng chống bỏ trống / chống copy đề ở mức sơ cấp, không đo được trình độ viết học thuật thực sự.
- **Trạng thái nghiệm thu**: `PARTIAL` *(CODE_DEBUG chặt chẽ, nhưng RUBRIC_SELF_REVIEW còn giới hạn heuristic từ khóa)*.

---

### Câu 8) Which projects are merely tutorial reproductions?

- **Kết luận**: Không có dự án nào trong `9` dự án (`mini-01..05`, `project-1..3`, `research-extension`) là bài chép tutorial thụ động ở mặt cấu trúc mã (`9/9` `starter/` đều ném `NotImplementedError` với test thật trên `reference/`), **tuy nhiên `project-2` (khi chưa cài `open_clip` dùng `DeterministicDualEncoder`), `project-3` (khi chưa gắn Ollama dùng extractive fallback), và `research-extension` (dùng patch tổng hợp `3x8x8`: `std=0.0` ở chế độ mặc định `clean` và `std>0`, `quantization_effect=-0.2156` ở chế độ chịu tải `boundary_noise_stress_2x2`)** mới dừng ở mức mô phỏng quy mô nhỏ trong bộ test mặc định nếu sinh viên không chạy mở rộng trên dữ liệu thật.
- **Evidence**: `final_audit_verify_all.log` (`verify:projects`: `9/9 reference pass 57/57 tests, 0 optional skips; 9/9 starter fail`), chạy trực tiếp `run_ablation.py` trong `.venv` trên cả `regime="clean"` và `boundary_noise_stress_2x2`, `BOOST_DEEP_INVESTIGATION.md` (Mục 5).
- **File liên quan**: `projects/mini-01..05/**`, `projects/project-1-image-classifier/**`, `projects/project-2-visual-search/**`, `projects/project-3-rag-system/**`, `projects/research-extension/**`.
- **Lập luận kiểm chứng**: Người học tự cài `load_image_folder_records`, `apply_deterministic_color_jitter`, `ExactNumpyIndex`/`FaissIndexAdapter`, `HybridRRFRetriever`, và thiết kế $2\times 2$ trong `run_ablation.py` từ khung `NotImplementedError`. Vòng `/boost` đã bổ sung chế độ `boundary_noise_stress_2x2` (Nagel et al., ICCV 2019) tạo phương sai thật (`std > 0`) và suy giảm INT8 thật (`-0.2156`), song cả hai chế độ vẫn chạy trên patch tổng hợp $3\times 8\times 8$ thay vì bộ ảnh tự nhiên.
- **Phản chứng hoặc giới hạn**: `run_ablation.py` đã công bố rõ hạn chế này qua `methodology_note`; sinh viên cần tự mang khung `research_eval.py` và `run_ablation.py` sang tập ảnh thật (như Waterbirds/PACS hoặc CIFAR/Flowers) để đưa vào CV.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 9) Does the learner gain genuine Computer Vision competence?

- **Kết luận**: Người học đạt được nền tảng CV cốt lõi ở mức **Understanding -> Application** cho bài toán phân loại ảnh, Conv2D, IoU/Dice và Visual Search, **nhưng chưa đạt mức huấn luyện GPU quy mô thật trên Object Detection / Instance Segmentation hay VLM** trong giới hạn chạy mặc định của hệ thống.
- **Evidence**: `content/lessons/phase-06/*`, `phase-07/*`, `phase-10/*`, `projects/project-1-image-classifier/*`, `projects/project-2-visual-search/*`, `.venv` dùng `torch 2.15.0+cpu` (`CUDA=False`).
- **File liên quan**: `content/lessons/phase-06/lesson-p06-01.json`..`10.json`, `content/lessons/phase-10/lesson-p10-01.json`..`06.json`, `src/lib/labs/engines.ts` (Labs 8–10, 15).
- **Lập luận kiểm chứng**: Các bài `lesson-p06-01..10`, `Lab 9`, `Lab 15`, `mini-05` và `project-1` ép người học tự xử lý HWC->CHW, BatchNorm freeze trap khi finetune, ECE, saliency, Conv2D hình chữ nhật và vòng lặp PyTorch từ `NotImplementedError`. Tuy nhiên, do `.venv` hiện tại không có CUDA và Phase 10 (`p10-01..06`) kiểm định bài tập qua Pyodide mô phỏng thuật toán NMS/Panoptic/SAM cache, năng lực thực chiến với dữ liệu COCO/VOC trên RTX 4060 vẫn đòi hỏi người học tự thực hành cục bộ sau khi cài `torch+cu12x`.
- **Phản chứng hoặc giới hạn**: Chưa có benchmark đo VRAM/AMP `fp16` thật trên RTX 4060 trong `.venv` hiện tại.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 10) Does the learner understand ML evaluation?

- **Kết luận**: **Đạt ở mức tốt — là điểm mạnh rõ nét của giáo trình**, phủ xuyên suốt từ `phase-04` (chống Data Leakage, GroupKFold, TimeSeriesSplit, F1/PR-AUC trên lớp lệch) đến `phase-06` (Multi-bin ECE, Macro-F1), `phase-07` (`HitRate@K` vs `Recall@K` vs `mAP`, khử self-match, `p95` latency), `phase-08` (RAG Grounding/Refusal) và `phase-11` (`research_eval.py`).
- **Evidence**: `content/lessons/phase-04/lesson-p04-01.json`, `08.json`, `lesson-p06-08.json`, `lesson-p07-08.json`, `projects/research-extension/reference/research_eval.py`, `USER_LEARNING_REPORT.md` (Scenarios C, E, F).
- **File liên quan**: `content/lessons/phase-04/*.json`, `content/lessons/phase-06/lesson-p06-08.json`, `content/lessons/phase-07/lesson-p07-08.json`, `projects/research-extension/reference/research_eval.py`.
- **Lập luận kiểm chứng**: `lesson-p04-01` chứng minh trực tiếp bằng code chạy thật vì sao `pipe.score()` (`Accuracy = 0.8`) đánh lừa trên tập 80:20 so với `F1 = 0.4286`; `lesson-p07-08` tách rành mạch `HitRate@K` và `Recall@K` kèm chống đếm trùng `dict.fromkeys` và self-match; `research_eval.py` cài chuẩn `ddof=1`, `paired_seed_delta`, Bootstrap 95% CI và `worst_group_acc`.
- **Phản chứng hoặc giới hạn**: Thiếu kiểm định giả thuyết cổ điển (`paired t-test` / McNemar), và trong `run_ablation.py` mặc định `ablation_bootstrap_95ci` suy biến thành `[1.0, 1.0]` vì dữ liệu tổng hợp không có nhiễu biên.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 11) Does the FPT track cover visual retrieval and RAG adequately?

- **Kết luận**: **Đủ vững cho mục tiêu FPT AI Engineer Intern** ở cấp độ nền tảng kỹ thuật thực hành (`phase-07`, `phase-08`, `project-2`, `project-3`), kèm phương án Windows thực tế (`faiss-cpu` thay `faiss-gpu`).
- **Evidence**: `content/lessons/phase-07/lesson-p07-05..08.json`, `phase-08/lesson-p08-01..07.json`, `projects/project-2-visual-search/*`, `projects/project-3-rag-system/*`, `faiss-cpu 1.16.1` trong `.venv` và Frozen-Code Gate 1 `verify:projects` đạt `10/10` (`project-2`) và `10/10` (`project-3`) với `0` skip (`final_audit_verify_all.log`).
- **File liên quan**: `projects/project-2-visual-search/**`, `projects/project-3-rag-system/**`, `content/career/CAREER_SKILL_MATRIX.json`.
- **Lập luận kiểm chứng**: Bao phủ chuẩn `float32 C-contiguous`, `IndexFlatIP` / `IndexIVFFlat`, Okapi BM25 + Hybrid RRF, trích dẫn `[chunk_id]`, chặn prompt injection song ngữ EN/VI, đánh giá `Recall@K`/`mAP`/`p95` và FastAPI schema.
- **Phản chứng hoặc giới hạn**: Nhánh Milvus Standalone (`lesson-p07-06`) đòi hỏi WSL2 + Docker (dễ chiếm 4–8GB trên RAM 16GB nếu thiếu `.wslconfig`); đồng thời `OptionalLocalLLMAdapter` cần cấu hình Ollama cục bộ bên ngoài để thử sinh văn bản LLM thật.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 12) Does the NVIDIA track cover relevant multimodal and segmentation topics?

- **Kết luận**: Phủ **đúng danh mục chủ đề cốt lõi** cho NVIDIA TAO AI Research Intern (PyTorch, CNN/ResNet, Detection/NMS, Semantic/Panoptic/Mask2Former, SAM, Attention/ViT, CLIP, VLM/LoRA, KV-cache), nhưng mức độ đạt được phân hóa rõ: **Application** ở PyTorch/Classification/IoU-Dice và **Understanding / Exposure** ở VLM/SAM/TAO Toolkit.
- **Evidence**: `content/lessons/phase-09/*`, `phase-10/*`, `PROFESSOR_M4_M5_M7_REVIEW.md` (Phần D mục 1), `src/lib/labs/engines.ts` (Lab 13, Lab 15).
- **File liên quan**: `content/lessons/phase-09/*.json`, `content/lessons/phase-10/*.json`, `content/career/CAREER_SKILL_MATRIX.json`.
- **Lập luận kiểm chứng**: `phase-09` dạy đúng bản chất stride `.view().transpose(1,2)` và Equivariance vs Invariance; `Lab 13` minh họa bão hòa Softmax khi bỏ $\sqrt{d_k}$; `phase-10` giải thích chuẩn `batched_nms`, Panoptic Quality và kiến trúc SAM prompt cache. Tuy nhiên, bài tập ở `phase-10` phần lớn chạy thuật toán Python thuần trên `PYODIDE_BROWSER` và `p10-06` (NVIDIA TAO + TensorRT) không thực thi container TAO thật trên Windows 11.
- **Phản chứng hoặc giới hạn**: Để ứng tuyển thực tập NVIDIA TAO có sức cạnh tranh cao, sinh viên phải tự chạy thêm huấn luyện phân đoạn/phát hiện trên tập ảnh thực qua `project-1` hoặc trên WSL2/Colab.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 13) Is Qualcomm preparation realistic?

- **Kết luận**: **Minh bạch và thực tế về mặt nền tảng lý thuyết & công bố điều kiện**, nhưng **chưa đủ một mình để đạt Research Readiness** cho Qualcomm AI Research Residency nếu người học chỉ làm hết bài tập mặc định trong web.
- **Evidence**: `content/career/CAREER_SKILL_MATRIX.json` (ghi rõ `VERIFIED_MANDATORY` GPA >= 3.2 vs `UNKNOWN_UNVERIFIED`), `projects/research-extension/reference/run_ablation.py`, `PROFESSOR_M4_M5_M7_REVIEW.md` (Phần D mục 1).
- **File liên quan**: `content/career/CAREER_SKILL_MATRIX.json`, `content/lessons/phase-03/*`, `phase-11/*`, `projects/research-extension/**`.
- **Lập luận kiểm chứng**: Hồ sơ GPA `3.36/4.0` vượt ngưỡng `3.2`; `phase-03`, `phase-09` (KV-cache quantization), `phase-11` (thiết kế giả thuyết/ablation) và `research-extension` ($2\times 2$ FP32/INT8 kèm chế độ chịu tải nhiễu biên `boundary_noise_stress_2x2` `std>0`, `quantization_effect=-0.2156`) xây dựng tư duy nghiên cứu đúng hướng. Tuy nhiên cả hai chế độ mặc định (`clean` có `std=0.0` và `boundary_noise_stress_2x2`) vẫn chạy trên patch tổng hợp $3\times 8\times 8$ và `track-a` DSA (`10` bài) còn ngắn; sinh viên bắt buộc phải tự triển khai ít nhất 1 nghiên cứu thực trên dữ liệu/mô hình thực và luyện thêm DSA bên ngoài.
- **Phản chứng hoặc giới hạn**: `CAREER_SKILL_MATRIX.json` không hứa hẹn trúng tuyển và đã công bố rõ các tiêu chí chưa xác minh được của JD Qualcomm.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 14) Are the first 12 weeks feasible within 84 hours?

- **Kết luận**: **Khả thi trên kế hoạch danh nghĩa (`4,600` phút = `76.67h <= 84h`)**, nhưng **quá tải nhẹ ở Tuần 3, 6, 7, 10, 11, 12 khi tính theo `realisticMinutesEstimate` và cộng `readings.json`** (`Tuần 6` lên tới `451` phút `> 420` phút).
- **Evidence**: Kiểm tra trực tiếp `WEEKLY_PLAN.json` (`w1_12 = 4600` phút, max tuần `= 420` phút), `LESSON_AUDIT_MATRIX.json` (`realisticMinutesEstimate` chênh `+204m` trên 125 bài), `content/english/readings.json` (`14` bài đọc = `225` phút, trung bình `~15–18m/tuần` chưa cộng tách dòng vào `WEEKLY_PLAN.json`), `PROFESSOR_M4_M5_M7_REVIEW.md` (Phần D mục 2).
- **File liên quan**: `content/curriculum/WEEKLY_PLAN.json`, `content/english/readings.json`, `docs/v3/LESSON_AUDIT_MATRIX.json`.
- **Lập luận kiểm chứng**: Với sinh viên năm 3 mới phục hồi Python và phụ thuộc AI, Tuần 6 (7 bài Toán ML + `dsa-03` + `eng-06` + `reading-w06` = `451` phút thực tế) và Tuần 3 (`444` phút thực tế) sẽ vượt trần 7h/tuần nếu làm không bỏ sót bước nào. Giải pháp đúng là giữ 7h/tuần và gộp bài đọc tiếng Anh vào quỹ ôn tập `review` của tuần thay vì coi là miễn phí thời gian.
- **Phản chứng hoặc giới hạn**: Con số `realisticMinutesEstimate` cũng là ước lượng bằng AI, chưa có nhật ký bấm giờ từ sinh viên con người thật.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 15) Are there hidden costs or hardware barriers?

- **Kết luận**: **Không có chi phí tiền bạc (`$0` API trả phí)**, nhưng **có 3 rào cản môi trường phần cứng cần xử lý khi chuyển từ chế độ CI/học web sang huấn luyện GPU thật**: (1) `.venv` hiện cài `torch 2.15.0+cpu` (`CUDA=False`); (2) RAM 16GB trên Windows 11 dễ căng nếu bật WSL2 + Docker (Milvus/TAO) cùng trình duyệt/IDE nếu không giới hạn `.wslconfig`; (3) fine-tune VLM 7B+ bất khả thi cục bộ trên 8GB VRAM (phải chuyển Colab T4/Kaggle).
- **Evidence**: Thực thi `.venv\Scripts\python.exe` xác nhận `torch 2.15.0+cpu, cuda_avail: False`; `docs/v3/KNOWN_LIMITATIONS.md` (mục 3, 4, 6); `WINDOWS_SETUP.md`; `PROFESSOR_M4_M5_M7_REVIEW.md` (Phần D mục 3).
- **File liên quan**: `WINDOWS_SETUP.md`, `.env.example`, `docs/v3/KNOWN_LIMITATIONS.md`, `src/lib/mentor/adapter.ts`.
- **Lập luận kiểm chứng**: Toàn bộ `177+` bài trình duyệt, `mini-01..05` và `project-3` offline chạy mượt dưới 500MB–1GB RAM, `$0` phí API. Tuy nhiên `28` bài học và `38` bài tập `LOCAL_RTX4060_GPU` hiện chỉ mới xác minh trên CPU trong `.venv`, chưa có số đo thực địa CUDA / AMP `fp16` trên 8GB VRAM vật lý.
- **Phản chứng hoặc giới hạn**: Đã có hướng dẫn fallback Colab T4 và giới hạn batch/resolution/num_workers trong `WINDOWS_SETUP.md` và Project Studio.
- **Trạng thái nghiệm thu**: `PARTIAL` *(chi phí `$0` đã xác minh, nhưng thực thi CUDA thật trên RTX 4060 chưa được đo trực tiếp)*.

---

### Câu 16) Are source licenses respected?

- **Kết luận**: **Tuân thủ minh bạch về ghi công và phân tách bản quyền**, với `LICENSE` (MIT) và `THIRD_PARTY_NOTICES.md` tại gốc repository cùng sự phân tách rõ ràng `542` bài nhập MIT (`UNREVIEWED_IMPORT`) và `45` nguồn tham khảo chọn lọc.
- **Evidence**: `LICENSE`, `THIRD_PARTY_NOTICES.md`, `content/resources/SOURCE_CATALOG.json` (`45` nguồn), `content/imported/manifest.json` (`542` bài), `docs/research/SOURCE_LICENSE_REPORT.md`.
- **File liên quan**: `LICENSE`, `THIRD_PARTY_NOTICES.md`, `content/resources/SOURCE_CATALOG.json`, `content/imported/manifest.json`.
- **Lập luận kiểm chứng**: `THIRD_PARTY_NOTICES.md` ghi rõ commit nguồn `rohitg00/ai-engineering-from-scratch` (`MIT`), loại trừ thư mục độc quyền `manuals/`, và gắn cảnh báo `CC BY-NC-SA` cho các giáo trình học thuật mở liên quan (`Pro Git`, `MIT Missing Semester`, `MIT OCW`).
- **Phản chứng hoặc giới hạn**: Cần lưu ý người sử dụng cuối không tái phân phối thương mại các phần dẫn xuất từ nguồn `CC BY-NC-SA` trái điều khoản ShareAlike/NonCommercial.
- **Trạng thái nghiệm thu**: `APPROVED`.

---

### Câu 17) Does the mentor encourage AI dependency?

- **Kết luận**: **Thiết kế sư phạm chống lệ thuộc AI rất mạnh và thực chất ở quy trình học**, không có LLM sinh code hộ trong app (`adapter.ts`), có Mode 3 khóa gợi ý trước lần thử đầu, có vết `usedSolutionReveal` bền vững qua F5, và có bắt buộc `COLD_START` ở `125/125` bài — dù vẫn tồn tại giới hạn cố hữu của kiến trúc client-only.
- **Evidence**: `src/lib/mentor/adapter.ts`, `src/components/CodePlaygroundPanel.tsx:259-260`, `src/components/LessonDetailClient.tsx:152-167`, `tests/unit/adversarial-integrity.test.ts:100-250`, `USER_V3_RETEST_REPORT.md` (Mục 1 `USR-P5-02` & Mục 3 tiêu chí 6 đạt `9.4/10`).
- **File liên quan**: `src/lib/mentor/adapter.ts`, `src/components/CodePlaygroundPanel.tsx`, `src/components/ExerciseCard.tsx`, `src/lib/assessments/mastery.ts`.
- **Lập luận kiểm chứng**: Phản hồi lỗi trong `CodePlaygroundPanel` dùng `errorHints` dựa trên quy tắc AST/lỗi phổ biến C++ chứ không gọi GPT/Claude viết hộ lời giải; mở L6 hoặc chọn sai MCQ lập tức khóa `independentPassedIds` bền vững trong IndexedDB (`db.exerciseStates`); và trên `lesson-p05-05` / `p05-10`, đã có thêm bài `L5 COLD_START` tự viết từ trang trắng.
- **Phản chứng hoặc giới hạn**: Nếu người học tự mở tab trình duyệt ngoài để hỏi ChatGPT rồi dán vào ô code thì ứng dụng local-first không thể ngăn về mặt kỹ thuật, và `LOCAL_RECEIPT_HMAC_KEY` nằm trong JS bundle phía client (`KNOWN_LIMITATIONS.md`).
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 18) Which skills would still be weak in an actual technical interview?

- **Kết luận**: Dù hoàn thành toàn bộ V3, ứng viên vẫn sẽ yếu ở **4 kỹ năng thực chiến phỏng vấn** nếu không luyện bổ sung bên ngoài: (1) giải thuật toán áp lực thời gian (LeetCode/HackerRank cường độ cao vượt `10` bài `track-a`); (2) huấn luyện đa epoch trên GPU thật với tập ảnh lớn/COCO/VLM và vận hành NVIDIA TAO Docker; (3) tối ưu suy luận C++ / TensorRT / CUDA profiling; (4) trả lời phỏng vấn miệng bằng tiếng Anh trực tiếp trên bảng trắng.
- **Evidence**: `content/lessons/track-a/*` (`10` bài), `content/lessons/track-b/*` (`12` bài đọc/viết), `content/lessons/phase-10/lesson-p10-06.json`, `PROFESSOR_M4_M5_M7_REVIEW.md` (Phần D mục 1).
- **File liên quan**: `content/lessons/track-a/*.json`, `content/lessons/track-b/*.json`, `content/lessons/phase-10/lesson-p10-06.json`, `content/career/CAREER_SKILL_MATRIX.json`.
- **Lập luận kiểm chứng**: `track-b` rèn đọc tài liệu kỹ thuật/abstract paper và viết tóm tắt ngắn (`eng-q5`), không rèn phản xạ nói. `track-a` chỉ đặt nền tảng mẫu kinh điển (`25p/bài`). `p10-06` chỉ ở mức đọc thông số TAO/TensorRT.
- **Phản chứng hoặc giới hạn**: Các giới hạn này bắt nguồn từ trần `154 giờ` và cấu hình ứng dụng local-first không có giọng nói/giám khảo trực tiếp, đã được công bố trung thực trong định hướng lộ trình.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 19) What should be improved first (Post-Approval Polish Backlog)?

- **Kết luận**: Sau khi các vòng `/swarm` và `/boost` đã đóng xong 6 ma sát UX (gồm nhãn `proj-research-ext` & `\x0c`), chặn `ANY`/Chameleon, nâng 11 bài biên rủi ro cao nhất lên `3` TC và bổ sung chế độ chịu tải `boundary_noise_stress_2x2` cho `run_ablation.py`, **4 ưu tiên cải thiện có ROI cao nhất** tiếp theo là: (1) thực hiện kiểm định thực nghiệm bởi **giảng viên + sinh viên con người thật (`HUMAN_REVIEWED`)** để khép Gate F; (2) bổ sung `variantOfExerciseId` cho nhóm bài quan trọng trong **`113/125`** bài đang thiếu biến thể để xóa bẫy khóa `MASTERED`; (3) chạy thực nghiệm `research-extension` trên bộ dữ liệu ảnh thật ngoài patch tổng hợp `3x8x8` và cài wheel CUDA `cu124` đo benchmark VRAM trên RTX 4060; (4) mở rộng dần **`59` bài tập code 2-test-case còn lại trên `40` bài học** lên `3–4` ca kiểm thử độc lập.
- **Evidence**: Tổng hợp từ `BOOST_DEEP_INVESTIGATION.md`, `SWARM_CROSS_REVIEW.md`, `PROFESSOR_M4_M5_M7_REVIEW.md`, `SWARM_LEARNER_VERIFICATION.md`, và `LESSON_AUDIT_MATRIX.json`.
- **File liên quan**: `content/exercises/*.json`, `projects/research-extension/reference/run_ablation.py`, `src/lib/code-runner/pyodideHarness.ts`, `src/components/ProjectStudioClient.tsx`, `docs/v3/KNOWN_LIMITATIONS.md`.
- **Lập luận kiểm chứng**: Hạng mục (1) (`HUMAN_REVIEWED`) là điều kiện bắt buộc duy nhất để khép Gate F, còn các hạng mục (2)–(4) (`variantOfExerciseId` cho `113/125` bài, thực nghiệm dữ liệu ảnh thật + benchmark CUDA RTX 4060, và nâng cấp `59` bài 2-TC còn lại) đánh thẳng vào các khoản trừ điểm chính còn mở ở Rubric Section 6.2 (`Practical learning quality`, `Assessment validity`, `Project & research quality`, `Scientific correctness`).
- **Phản chứng hoặc giới hạn**: Không nên thực hiện vội vàng các thay đổi phá vỡ contract test hiện tại (`wave-3a-regressions.test.ts` hoặc `LessonProgress` Dexie schema) nếu chưa có kế hoạch di trú và kiểm thử hồi quy tương ứng.
- **Trạng thái nghiệm thu**: `APPROVED` *(danh mục backlog ưu tiên rõ ràng, dựa trên bằng chứng)*.

---

### Câu 20) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Tình trạng xử lý 4 lỗi `USR-P5-01..04` và 4 mở rộng hệ thống `M2-SYS-01..04` trên Desktop (`1440x900`) & Mobile (`390x844`)?

- **Kết luận**: Cả **4 lỗi `USR-P5-01..04` lẫn 4 mở rộng hệ thống `M2-SYS-01..04` đều đã được sửa trên mã nguồn/học liệu và xác minh đóng trên trình duyệt Chromium thật** (`1440x900` & `390x844`, `0` lỗi console, `0px` tràn ngang) theo `USER_V3_RETEST_REPORT.md` và đối chiếu file đĩa trực tiếp.
- **Evidence**: Kiểm tra trực tiếp file đĩa `lesson-p07-08.json:30` (`\lvert...\rvert`), `lesson-eng-05.json:28` (`` `\|` `` & tách `**...**` ngoài backtick), `LessonDetailClient.tsx` + `mastery.ts` (`summarizeLessonExerciseCounts`), `MermaidDiagram.tsx` + `src/lib/diagrams/mermaidFlowchart.ts` + `vietnameseDiagramLabels.ts`, `CareerCenterClient.tsx` + `layout.tsx`, cùng `final_audit_verify_all.log` (`test:unit` **`85/85` trên `14` tệp**, `test:e2e` **`38/38` trên `13` specs** `exit 0`, build chunk max **`454.8 KB < 500 KB`**), `USER_V3_RETEST_REPORT.md` và `SWARM_LEARNER_VERIFICATION.md`.
- **File liên quan**: `content/lessons/phase-07/lesson-p07-08.json`, `content/lessons/track-b/lesson-eng-05.json`, `src/lib/markdown/normalizeTables.ts`, `src/components/MarkdownLesson.tsx`, `src/components/LessonDetailClient.tsx`, `src/lib/assessments/mastery.ts`, `src/components/MermaidDiagram.tsx`, `src/lib/diagrams/mermaidFlowchart.ts`, `src/lib/diagrams/vietnameseDiagramLabels.ts`, `src/components/CareerCenterClient.tsx`, `src/app/layout.tsx`, `scripts/validate-content/validate.mjs`.
- **Lập luận kiểm chứng**: Thay vì chỉ vá cục bộ, Builder ở cả Teamwork và Swarm đã thêm guard `normalizeMarkdownTablesWithMath`, mở rộng cột 3 bảng `p07-08` trên Mobile lên `152px`, khôi phục dấu tiếng Việt cho `42/42` sơ đồ SVG Mermaid không chạm viền hộp, sạch backtick tiêu đề L4/L5, Việt hóa 13 nhãn `proj-research-ext` và chuẩn hóa `AI Forge V3` trong khi giữ nguyên các khóa nội bộ backward-compatible (`AIForgeV2DB`, `LOCAL_RECEIPT_HMAC_KEY`, `course-ai-forge-v2`).
- **Phản chứng hoặc giới hạn**: Cả 6 chi tiết trình bày phụ ghi nhận ở M6 retest đều đã được đóng ở vòng `/swarm` (`SWARM_LEARNER_VERIFICATION.md`); chỉ còn chi tiết nhỏ như nhãn slug kỹ thuật trên `/career` và gợi ý kéo ngang cho bảng Markdown rộng trên Mobile.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 21) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Kết quả xử lý thực chất toàn bộ 71 bài `APPROVED_WITH_MINOR_FIXES`, đặc biệt `p05-05`, `p05-10` và việc sửa lỗi single-backtick L5?

- **Kết luận**: Toàn bộ `71/71` bài đã được theo dõi cá thể bằng script tự động trên đĩa kết hợp kiểm tra nội dung (`MINOR_FIXES_71_TRACKING.md`), **`10` bài được sửa triệt để và nâng lên `APPROVED`** (`p01-02`, `p01-03`, `p02-04`, `p02-09`, `p03-01`, `p03-05`, `p03-08`, `p05-02`, `p07-07`, `eng-11`), **`2` bài Phase 5 (`p05-05`, `p05-10`) đã có `L5 COLD_START` mới và đã vá sạch lỗi single-backtick Hint L5**, **`15` bài được tăng cường bài tập lên 3 test cases**, và **`44` bài chưa sửa giữ trung thực `APPROVED_WITH_MINOR_FIXES`** (`summary: 64 APPROVED / 61 APPROVED_WITH_MINOR_FIXES`, TB **`96.36/100`**).
- **Evidence**: Kiểm tra Python trực tiếp trên `LESSON_AUDIT_MATRIX.json` (`64` / `61` / `mean 96.36`) và `audit-71-minor-fixes.mjs` (`auditedCount=61`, `twoTestCaseCount=40`, `discrepancyCount=0`, `allWithin420=true`), `WORKFLOW_EXECUTION_REPORT.json`, `content/exercises/phase-03-06.json:6300-6450` (xác minh `ex-p05-05-coldstart-adamw-cosine` và `ex-p05-10-coldstart-grad-clip-sanity` đều có `3` test cases, `2` negative mutants, fenced ```` ```python ````), `validate.mjs:759-763`, và `tests/unit/adversarial-integrity.test.ts` (`11/11` PASS).
- **File liên quan**: `docs/v3/reviews/MINOR_FIXES_71_TRACKING.md`, `docs/v3/LESSON_AUDIT_MATRIX.json`, `scripts/validate-content/audit-71-minor-fixes.mjs`, `content/exercises/phase-03-06.json`, `content/lessons/phase-05/lesson-p05-05.json`, `content/lessons/phase-05/lesson-p05-10.json`.
- **Lập luận kiểm chứng**: Tuyệt đối không có hiện tượng "chỉnh metadata để nâng 71 bài thành `APPROVED`". Chỉ 4 bài mới có lỗi duy nhất `<= 2` TC đã giải quyết 100% (`p02-09`, `p03-01`, `p03-05`, `p03-08`) mới được nâng lên `APPROVED`; 6 bài có bài mới nâng `3` TC nhưng vẫn còn lưu ý `RUNTIME_DISCLOSURE`, `EST_MINUTES_DELTA` hoặc bài 2-TC khác (`p02-03`, `p02-06`, `p02-07`, `p03-02`, `p04-01`, `p05-06`) chỉ làm mới ghi chú và giữ nguyên ở `APPROVED_WITH_MINOR_FIXES`.
- **Phản chứng hoặc giới hạn**: Trong nhóm `61` bài giữ `APPROVED_WITH_MINOR_FIXES` hiện còn **`40` bài học** có ít nhất 1 bài tập 2-test-case (**`59/219` bài tập code** trên đĩa) cần gia cố dần ở các vòng bảo trì sau.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 22) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Thiết kế giai thừa $2 \times 2$ trong `projects/research-extension/reference/run_ablation.py` có giá trị khoa học và toàn vẹn thống kê đến đâu?

- **Kết luận**: Về **cấu trúc giai thừa $2 \times 2$, quy ước dấu và kiểm chứng chịu tải lượng tử hóa**, `run_ablation.py` hiện tại đã hoàn chỉnh ở cấp phương pháp luận: chế độ mặc định `regime="clean"` giữ tương thích ngược (`4` nhánh, `2.4x`/`2.0x` nén thực tế, `methodology_note`), **đồng thời vòng `/boost` (`BOOST-STRUCT-01e`) đã bổ sung chế độ chịu tải nhiễu biên & lệch thang kênh gộp BatchNorm `boundary_noise_stress_2x2` (Nagel et al., ICCV 2019)** chứng minh thực nghiệm bất biến FP32 (`8.88e-16`), `std > 0` (`0.0178` và `0.1883`) và suy giảm INT8 per-tensor thực tế (`quantization_effect_spatial_acc = -0.2156`). Giới hạn còn lại là cả hai chế độ vẫn dùng patch tổng hợp $3\times 8\times 8$ thay vì bộ dữ liệu ảnh thật.
- **Evidence**: Chạy trực tiếp `.venv\Scripts\python.exe` và `verify:projects` (`57/57` PASS, `0` skip) trên `projects/research-extension/reference/run_ablation.py` xác nhận cả hai chế độ: `clean` (`0.5 ± 0.0` vs `1.0 ± 0.0`) và `boundary_noise_stress_2x2` (`spatial_focus_l2norm_fp32 = 0.8531 ± 0.0178`, `spatial_focus_l2norm_int8_quant = 0.6375 ± 0.1883`, `quantization_effect_spatial_acc = -0.2156`); xem `docs/v3/reviews/BOOST_DEEP_INVESTIGATION.md` (Mục 5).
- **File liên quan**: `projects/research-extension/reference/run_ablation.py`, `projects/research-extension/starter/run_ablation.py`, `projects/research-extension/tests/test_research_tools.py`, `BOOST_INVESTIGATION.md` (Investigation 3).
- **Lập luận kiểm chứng**: Ở chế độ sạch mặc định (`regime="clean"`, bảo toàn hợp đồng `wave-3a-regressions.test.ts` đòi `4.0`), biên phân lớp tối thiểu `+1.9115` lớn hơn sai số lượng tử hóa `0.002484` ~770 lần nên `0/64` mẫu lật nhãn (`std=0.0`, đã công bố qua `methodology_note` + `effective_compression_*`); trong khi chế độ mới `boundary_noise_stress_2x2` mô phỏng đúng hiện tượng lệch thang kênh sau gộp BatchNorm (Nagel et al., ICCV 2019), tạo khoảng tin cậy bootstrap thực chất và suy giảm INT8 `-0.2156` mà không phá tương thích ngược.
- **Phản chứng hoặc giới hạn**: Người học muốn đạt năng lực nghiên cứu thực thụ bắt buộc phải tự thử chạy khung $2\times 2$ này trên bộ dữ liệu ảnh thật có nhiễu biên (như Waterbirds/PACS) như khuyến cáo trong `methodology_note`.
- **Trạng thái nghiệm thu**: `PARTIAL` *(đạt về cấu trúc $2\times 2$, minh bạch khoa học và chế độ chịu tải `boundary_noise_stress_2x2` `std>0`; hạn chế ở dữ liệu tổng hợp `3x8x8` và `std=0.0` ở chế độ mặc định `clean`)*.

---

### Câu 23) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Chế độ học 2/3, lá chắn gợi ý trước lần thử đầu và bộ đếm `Bài bắt buộc đạt / Độc lập / Biến thể` hoạt động có nhất quán và công bằng không?

- **Kết luận**: **Có — đã khắc phục triệt để lỗi giao diện và đồng bộ trạng thái**: Chế độ 2 (`guided`) và Chế độ 3 (`independent`) vẫn giữ phạm vi lọc mục tiêu, nhưng hiển thị banner cảnh báo rõ số/tên bài bắt buộc đang bị ẩn kèm nút mở 1-click ngay trong chế độ hiện tại (bảo toàn lá chắn `hintsShieldedUntilFirstTry` ở Chế độ 3), đồng thời bộ đếm tách riêng `coreIndependentCount` (`<= coreTotal`) và `+variantIndependentCount` (không bao giờ hiện `4/3`).
- **Evidence**: Kiểm tra trực tiếp `src/components/LessonDetailClient.tsx:135-180`, `src/lib/assessments/mastery.ts:449-467` (`summarizeLessonExerciseCounts`), `tests/unit/usr-p5-regressions.test.ts:61-103`, `tests/unit/adversarial-integrity.test.ts:242-250`, và kết quả thực thi trình duyệt trên `lesson-p01-04` tại `USER_V3_RETEST_REPORT.md:17`.
- **File liên quan**: `src/components/LessonDetailClient.tsx`, `src/lib/assessments/mastery.ts`, `src/components/CodePlaygroundPanel.tsx:259-260`.
- **Lập luận kiểm chứng**: Kiểm tra hậu điều kiện `post-fallback`: những bài rơi về fallback đầy đủ không bị hiện banner giả; ở `lesson-p01-04`, người học giải xong 2 bài hiển thị ở Chế độ 3 thấy rõ vì sao cần mở nốt bài `FILL_BLANK` ẩn, bấm nút mở mà không làm mất lá chắn khóa gợi ý cho bài mới mở, sau đó giải cả biến thể thì hiển thị chuẩn `Bài bắt buộc đạt: 3/3 · Độc lập: 3/3 · Biến thể tự luyện: +1`.
- **Phản chứng hoặc giới hạn**: Kiểm thử hồi quy kỹ thuật cho `ExerciseCard`, `LessonDetailClient`, `usr-p5-ui.spec.ts` và `swarm-retest.spec.ts` trên bản đóng băng cuối đã hoàn tất xanh trong Gate 1 (`final_audit_verify_all.log`: **`38/38` E2E trên `13` specs, `85/85` Vitest trên `14` tệp**); phần giới hạn còn lại là `AI-simulated` trên trình duyệt chứ chưa có người học thật.
- **Trạng thái nghiệm thu**: `APPROVED` *(logic, đơn vị và E2E trình duyệt Gate 1 đều `VERIFIED`)*.

---

### Câu 24) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Bẫy khóa cứng `MASTERED` trên `113/125` (`90.4%`) bài học thiếu biến thể (`variantOfExerciseId`) có công bằng với người học không?

- **Kết luận**: Về mặt **chống gian lận** (`V3-ACAD-002/007`), quy tắc khóa độc lập khi chọn sai MCQ/PREDICT_OUTPUT hoặc mở L6 hoạt động chặt chẽ qua `F5`; về mặt **tiến độ học** (`availableEvidence` dùng `passedIds`), không chặn người học đi tiếp bài sau hay thi cổng Mastery. **Tuy nhiên về mặt động lực & công bằng sư phạm, việc thiếu biến thể ở `113/125` bài (`88` bài trong số đó có câu trắc nghiệm/dự đoán kết quả 1-click sai là mất vết)** khiến người học lỡ tay 1 lần trên 90% số bài không thể đạt `MASTERED` trừ phi xóa toàn bộ tiến độ.
- **Evidence**: Quét trực tiếp toàn bộ `317` bài tập cho kết quả đúng `12` bài biến thể trên `12/125` bài học (`113/125` không có biến thể); `tests/unit/adversarial-integrity.test.ts:100-175`; `src/components/CodePlaygroundPanel.tsx:585-680` và `src/components/ExerciseCard.tsx` (đã cập nhật thông báo trung thực theo `hasVariantExercise`); `USER_V3_RETEST_REPORT.md:31-34`.
- **File liên quan**: `src/lib/assessments/mastery.ts:355-429`, `src/lib/curriculum/prerequisites.ts:198-250`, `src/components/ExerciseCard.tsx`, `src/components/CodePlaygroundPanel.tsx`, `content/exercises/*.json`.
- **Lập luận kiểm chứng**: Trước bản vá hậu Boost/Swarm, `ExerciseCard.tsx` và `CodePlaygroundPanel.tsx` từng hứa biến thể trên cả bài có 0 biến thể. Hiện nay cả hai thành phần giao diện (bao gồm cả nút cảnh báo trước khi mở giải thích và hộp thông báo sau khi chọn lại đáp án ở `ExerciseCard.tsx`, xác minh tại `SWARM_LEARNER_VERIFICATION.md:19`) đều giải thích trung thực cả hai nhánh `hasVariantExercise === true/false`.
- **Phản chứng hoặc giới hạn**: Thông báo trung thực giải quyết phần **minh bạch UX**, nhưng chưa giải quyết phần **cơ chế chuộc lỗi sư phạm** cho `113/125` bài — đây vẫn là khuyết điểm cấu trúc cần bổ sung biến thể ở chu kỳ kế tiếp.
- **Trạng thái nghiệm thu**: `PARTIAL` *(đã minh bạch UX và bảo toàn chống gian lận; còn thiếu biến thể trên 113/125 bài)*.

---

### Câu 25) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Tính toàn vẹn của bộ chấm bài (`validateRubricSelfReview`, `pyodideHarness.ts`, `verify.mjs`, `localReceipt.ts`) trước các tấn công đối kháng?

- **Kết luận**: Qua các vòng `/teamwork`, `/swarm` và `/boost`, hệ thống đã đóng thành công toàn bộ các lỗ hổng vượt rào trực tiếp: bảo vệ `_aiforge_user_code`, sửa `p02-q6` `sqlite3`, chặn `unittest.mock.ANY` và `_SmartChameleon`/`_StatefulChameleon`/giả mạo `__module__`/`compile('fake.py')` (**`0/219` vượt rào, `219/219` PASS**), khôi phục sạch trạng thái Worker, chặn sao chép nguyên văn `rubricChecklistVi` và token rác trong `validateRubricSelfReview`, và nâng `11` bài tập biên chỉ bắt `ValueError` lên `3` test cases (**`160/219` bài `3+` TC, `348/348` `negativeMutants`**). **Các giới hạn còn lại thuộc bản chất kiến trúc ngoại tuyến Local-First**: (1) `validateRubricSelfReview` vẫn là bộ đối sánh từ khóa/cụm từ tất định không có giám khảo ngữ nghĩa từ xa; (2) còn `59/219` bài tập code dùng `2` test cases trên `40` bài học (`9/59` có `except/ValueError` ở `tc-2`) và Python chạy cùng tiến trình kiểm thử (`sys._getframe`); (3) `LOCAL_RECEIPT_HMAC_KEY` nằm trong client bundle và `--workspace-dir` nhận bản copy thư mục ngoài.
- **Evidence**: `docs/v3/reviews/BOOST_DEEP_INVESTIGATION.md`, `tests/unit/adversarial-integrity.test.ts` (`11/11` PASS), `tests/e2e/boost-regressions.spec.ts` (`2/2` PASS), `final_audit_verify_all.log`.
- **File liên quan**: `src/lib/assessments/mastery.ts`, `src/lib/code-runner/pyodideHarness.ts`, `src/lib/code-runner/localReceipt.ts`, `scripts/verify-exercise/verify.mjs`, `scripts/verify-projects/verify.mjs`.
- **Lập luận kiểm chứng**: Phải tách bạch rõ hai lớp: (a) **chống sai sót vô tình, chép checklist & lách bằng `ANY`/Chameleon** — bộ chấm hiện đã đóng kín toàn bộ các hướng tấn công này (`0/219` vượt rào Chameleon/`ANY`, khóa `codeSha256Prefix`, tách `test_ns["_aiforge_user_code"]`, ghim `_PINNED_SPECS`, `348/348` `negativeMutants`); (b) **chống người dùng cố tình can thiệp nội bộ trên chính máy mình** — kiến trúc 100% client-side/cùng tiến trình không thể ngăn tuyệt đối việc đọc frame `sys._getframe`, sửa mã JS hoặc ghép câu tự luận giả có đủ cụm từ khóa ngoài danh sách mẫu ngộ nhận.
- **Phản chứng hoặc giới hạn**: Không thay đổi `LOCAL_RECEIPT_HMAC_KEY` để bảo toàn tương thích ngược biên lai cũ (`SPEC.md §1.1`); nhóm `59` bài tập code 2-test-case còn lại trên `40` bài học (trong đó `9` bài kiểm tra `except/ValueError` ở `tc-2`) nên tiếp tục được mở rộng lên `3–4` test cases ở chu kỳ bảo trì sau.
- **Trạng thái nghiệm thu**: `PARTIAL` *(đã đóng `ANY`/Chameleon `0/219`, chép `rubricChecklistVi` & 11 bài guard-only rủi ro cao; còn giới hạn kiến trúc ngoại tuyến cùng tiến trình và `59` bài 2-TC)*.

---

### Câu 26) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Tính trung thực tài liệu tham khảo (`45` nguồn `HTTP 200` vs `542` bài `UNREVIEWED_IMPORT`)?

- **Kết luận**: **Phân tách và ghi nhãn rất trung thực**, tuân thủ đúng nguyên tắc Protocol §10: không đánh đồng `45` nguồn kiểm tra HTTP `200` với `542` bài nhập tham khảo tiếng Anh chưa duyệt (`UNREVIEWED_IMPORT · 0 HUMAN_REVIEWED`).
- **Evidence**: Kiểm tra Python trực tiếp xác nhận `content/resources/SOURCE_CATALOG.json` có `45` nguồn và Frozen-Code Gate 1 `npm.cmd run verify:sources` (`final_audit_verify_all.log`) xác minh trực tiếp **`45/45` nguồn trả HTTP `200`, `failures=0`**; `content/imported/phases/*.json` (`20` file) có tổng `542` bài; `USER_LEARNING_REPORT.md:47,76` xác nhận giao diện `/resources` hiển thị nhãn minh bạch `ORIGINAL_ENGLISH · UNREVIEWED_IMPORT · 0 HUMAN_REVIEWED`.
- **File liên quan**: `content/resources/SOURCE_CATALOG.json`, `content/imported/phases/*.json`, `src/app/resources/page.tsx`, `scripts/verify-sources/verify-sources.mjs`.
- **Lập luận kiểm chứng**: Việc tìm kiếm xuyên suốt `542` bài trên `/resources` phục vụ tra cứu bổ trợ tiếng Anh, còn giáo trình lõi `125` bài chỉ trích dẫn từ `45` nguồn chuẩn trong `SOURCE_CATALOG.json`.
- **Phản chứng hoặc giới hạn**: Cần nhấn mạnh rằng `HTTP 200` ở `45` nguồn chỉ chứng minh đường dẫn truy cập phản hồi thành công tại thời điểm chạy `verify:sources` (`2026-12-06`), **không chứng minh** toàn bộ khẳng định chi tiết trong từng bài học đã được đối chiếu từng câu với nguồn gốc bởi giảng viên con người. Ngoài ra, `verify:sources` là lệnh tách riêng ngoài `verify:all` mặc định (đã chạy bổ sung ở Gate 1).
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 27) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Quỹ thời gian `154 giờ` (`22 tuần x 7h = 420 phút/tuần`) có thực tế khi tính `realisticMinutesEstimate` và bài đọc `readings.json` không?

- **Kết luận**: **Đạt trên số liệu danh nghĩa (`8,520m = 142.0h <= 154h`, mọi tuần `<= 420m`)**, nhưng **bị căng/quá tải nhẹ trên 6 tuần (`Tuần 3, 6, 7, 10, 11, 12`) và sát trần ở 3 tuần làm Portfolio (`Tuần 13–15 = 420/420m`)** nếu cộng `realisticMinutesEstimate` và `14` bài đọc `readings.json` (`225` phút).
- **Evidence**: Kiểm tra trực tiếp `content/curriculum/WEEKLY_PLAN.json` (`22` tuần, tổng `8,520m`, Tuần 1–12 `4,600m`), `docs/v3/LESSON_AUDIT_MATRIX.json` (`5,390m` danh nghĩa vs `5,594m` thực tế bài Core), `content/english/readings.json` (`14` bài đọc = `225m`), và bảng tính từng tuần tại `PROFESSOR_M4_M5_M7_REVIEW.md` (Phần D mục 2: Tuần 6 `405m -> 435m -> 451m`, Tuần 3 `405m -> 428m -> 444m`, Tuần 12 `400m -> 417m -> 433m`).
- **File liên quan**: `content/curriculum/WEEKLY_PLAN.json`, `content/english/readings.json`, `docs/v3/LESSON_AUDIT_MATRIX.json`.
- **Lập luận kiểm chứng**: Phân bổ 280–320 phút (~5 giờ) cho mỗi Portfolio Project lớn (`proj-1`, `proj-2`, `proj-3`, `proj-research-ext`) là đủ để hoàn thành khung code + smoke test kiểm chuẩn trong hệ thống, nhưng rất dễ kéo dài lên 8–12 giờ nếu sinh viên tự thu thập dữ liệu ảnh thật và debug CUDA trên Windows. Không được tự tăng ngân sách tuần của người học (> 7h/tuần); thay vào đó cần coi `Weeks 1–12` là phần lõi bắt buộc (đưa `reading-w01..12` vào quỹ `review` sẵn có) và xem phần mở rộng trên dữ liệu thật của `Weeks 13–22` là nhịp linh hoạt.
- **Phản chứng hoặc giới hạn**: Chưa có đo đạc thời gian học thực tế của sinh viên con người thật để kiểm chứng độ chính xác của cả `estMinutes` lẫn `realisticMinutesEstimate`.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 28) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Khoảng trống phần cứng thực tế (`Intel i9`, `RTX 4060 8GB VRAM`, `16GB RAM`, Windows 11) và `torch+cpu` hiện tại?

- **Kết luận**: **Chưa có bằng chứng thực thi CUDA/VRAM thật trên RTX 4060** vì môi trường Python đang dùng của workspace (`e:\AI_Forge\.venv\Scripts\python.exe`) cài **`torch 2.15.0+cpu` (`torch.cuda.is_available() == False`)**; mọi kiểm thử GPU (`28` bài học, `38` bài tập, `9` dự án) mới xác minh nhánh tương thích CPU.
- **Evidence**: Chạy trực tiếp `e:\AI_Forge\.venv\Scripts\python.exe -c "import torch; ..."` in ra `torch: 2.15.0+cpu cuda_avail: False`; `docs/v3/KNOWN_LIMITATIONS.md` (mục 3); `PROFESSOR_M4_M5_M7_REVIEW.md` (Phần D mục 3).
- **File liên quan**: `WINDOWS_SETUP.md`, `docs/v3/KNOWN_LIMITATIONS.md`, `projects/project-1-image-classifier/*`, `projects/project-2-visual-search/*`, `projects/research-extension/*`.
- **Lập luận kiểm chứng**: Trên cấu hình 8GB VRAM / 16GB RAM: `mini-01..05` và `project-3` offline chạy an toàn tuyệt đối trên CPU; `project-1` (`ResNet-18`/`MobileNetV3`, `AMP fp16`, `num_workers=0..2`) và trích xuất đặc trưng OpenCLIP ở `project-2` (`faiss-cpu` rất đúng cho Windows) vừa khung 8GB VRAM, nhưng cần đóng bớt trình duyệt/IDE để không tràn 16GB RAM; riêng Milvus Standalone / NVIDIA TAO qua WSL2 + Docker đòi hỏi cấu hình `.wslconfig` giới hạn RAM và fine-tune VLM 7B+ phải đẩy lên Google Colab T4 / Kaggle.
- **Phản chứng hoặc giới hạn**: Toàn bộ nhận định về VRAM `1.2–3.8 GB` hay peak `~6.5 GB` là ước lượng kỹ thuật hợp lý chứ chưa phải benchmark đo bằng `nvidia-smi` trên `.venv` có wheel CUDA trong chiến dịch này.
- **Trạng thái nghiệm thu**: `PARTIAL` *(phần mềm chạy sạch trên CPU, nhưng thiếu đo đạc CUDA thực địa trên RTX 4060)*.

---

### Câu 29) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` *(Liên hệ trực tiếp tham chiếu Q29 trong `USER_LEARNING_REPORT.md:51`)* Các ma sát học tập và UX nào còn tồn đọng sau vòng tái kiểm chứng trình duyệt thật (`USER_V3_RETEST_REPORT.md` & `SWARM_LEARNER_VERIFICATION.md`)?

- **Kết luận**: Cả **4 lỗi `USR-P5-01..04` ở Giai đoạn 5 lẫn toàn bộ `6/6` ma sát trình bày phụ ghi nhận ở M6 retest đều đã được sửa dứt điểm ở vòng `/swarm` và xác minh đóng trên trình duyệt Chromium thật** (`1440x900`, `390x844` & `320x780`, `0` lỗi console, `0px` tràn ngang).
- **Evidence**: `docs/v3/reviews/SWARM_CROSS_REVIEW.md` (Bảng 2.1), `docs/v3/reviews/SWARM_LEARNER_VERIFICATION.md` (6/6 hạng mục ĐẠT kèm 12 ảnh chụp toàn cửa sổ), `tests/e2e/swarm-retest.spec.ts` (`10/10` PASS trong `final_audit_verify_all.log`).
- **File liên quan**: `docs/v3/reviews/SWARM_LEARNER_VERIFICATION.md`, `src/components/MarkdownLesson.tsx`, `content/lessons/track-b/lesson-eng-05.json`, `src/lib/diagrams/vietnameseDiagramLabels.ts`, `src/components/MermaidDiagram.tsx`, `src/components/CodePlaygroundPanel.tsx`, `src/components/ExerciseCard.tsx`, `src/components/ProjectStudioClient.tsx`.
- **Lập luận kiểm chứng**: Cột 3 bảng `p07-08` Mobile đã mở từ `62px` lên `152px`; `eng-05` có `0` thẻ `<code>` chứa `**`; `42/42` sơ đồ SVG Mermaid có đầy đủ dấu tiếng Việt, `0` đè nhãn cạnh và có gợi ý `↔ Kéo ngang để xem trọn sơ đồ →`; sạch backtick tiêu đề L4/L5; Việt hóa 13 khóa JSON + bảng $2\times 2$ + làm sạch `\x0c` trên `proj-research-ext`; cảnh báo khóa `MASTERED` đầy đủ ở `ExerciseCard`. Chỉ còn vài ghi chú rất nhỏ không cản trở học tập (nhãn slug kỹ thuật ở bảng liên kết `/career` và gợi ý chữ kéo ngang cho bảng Markdown rộng trên Mobile).
- **Phản chứng hoặc giới hạn**: Tất cả các phiên học thử trên trình duyệt vẫn là mô phỏng AI (`AI-simulated`), không thay thế cảm nhận trực tiếp của nhiều sinh viên con người thật.
- **Trạng thái nghiệm thu**: `APPROVED_WITH_MINOR_FIXES`.

---

### Câu 30) `[DERIVED FROM V3 PROTOCOL & USER_LEARNING_REPORT Q29 — NOT VERBATIM MISSING MỤC 6.3]` Tình trạng `0 HUMAN_REVIEWED`, giá trị và giới hạn của mô phỏng AI, và điều kiện bắt buộc cho Gate F?

- **Kết luận**: **100% nội dung học liệu và 100% lượt học thử/kiểm định hiện tại đều do AI thực hiện và kiểm định (`0 HUMAN_REVIEWED`)**. Do đó **Gate F (`Human Acceptance`) bắt buộc phải giữ nguyên trạng thái `PENDING_HUMAN_ACCEPTANCE`**.
- **Evidence**: Quét trực tiếp toàn bộ `content/**/*.json` cho ra `0` lần xuất hiện `HUMAN_REVIEWED`; `docs/v3/LESSON_AUDIT_MATRIX.json:11` xác nhận `0 HUMAN_REVIEWED`; `docs/v3/USER_LEARNING_REPORT.md:4,84` và `docs/v3/reviews/USER_V3_RETEST_REPORT.md:4` ghi rõ *`AI-simulated learner session — NOT empirical human-subject evidence`*.
- **File liên quan**: `docs/v3/LESSON_AUDIT_MATRIX.json`, `docs/v3/KNOWN_LIMITATIONS.md`, `docs/v3/USER_LEARNING_REPORT.md`, `docs/v3/reviews/USER_V3_RETEST_REPORT.md`, `tests/unit/m3-veto-integrity.test.ts:147-151`.
- **Lập luận kiểm chứng**: Mô phỏng AI (`Professor`, `Boost Challenger`, `Tester`, `User Learner`) có giá trị cao trong việc phát hiện lỗi cấu trúc, công thức, biên test, tràn layout, và lỗ hổng logic tự động — nhưng **không bao giờ thay thế được** hai bằng chứng thực địa của con người: (1) giảng viên/kỹ sư AI có chuyên môn rà soát độ tự nhiên sư phạm và độ chuẩn thuật ngữ tiếng Việt của 125 bài học; (2) sinh viên IT năm 3 thật (nền C++, quên Python, 7h/tuần) học thử dài ngày để đo khả năng hiểu bài, thời lượng thực tế và tỷ lệ bỏ cuộc.
- **Phản chứng hoặc giới hạn**: Dù các cổng tự động đều xanh sau Gate 1, chủ dự án vẫn là người duy nhất quyết định nghiệm thu thực tế, mở thử nghiệm với người học thật, và quyết định thời điểm commit/merge/deploy.
- **Trạng thái nghiệm thu**: `PENDING_HUMAN_ACCEPTANCE`.

---

## Phần 4 — Đối Chiếu Cổng Nghiệm Thu Theo Protocol §17 (Gates A–F) & Tinh Thần Mục 6.5

| Cổng / Nhóm nghiệm thu | Trạng thái trung thực | Bằng chứng xác thực hiện có | Blocker / Giới hạn còn lại |
|---|---|---|---|
| **Đặc tả gốc V3 Mục 6.2 / 6.3 / 6.5** | **`BLOCKED`** | Tìm kiếm toàn diện `e:\AI_Forge` (`*.md`, `docs/**`, `content/**`, `src/**`, `scripts/**`, `tests/**`) và `Downloads` xác nhận không lưu nguyên văn V3 Mục 6.2/6.3/6.5 | Chỉ tồn tại V2 Section 6.2/6.3/6.5 (`docs/overnight/FINAL_ACADEMIC_VERDICT.md`), V3 Mục 6.1 (`LESSON_AUDIT_MATRIX.json`) và tham chiếu Q29 (`USER_LEARNING_REPORT.md:51`) |
| **Giáo trình từng bài (Mục 6.1 — 125 bài)** | **`APPROVED_WITH_MINOR_FIXES`** | `64 APPROVED`, `61 APPROVED_WITH_MINOR_FIXES`, `0 MAJOR/REJECTED/UNREVIEWED`, điểm TB **`96.36/100`** (`min 94`, `max 99`); `MINOR_FIXES_71_TRACKING.md` đủ 71 hồ sơ | Còn 61 bài giữ `LOW` (`59` bài tập 2-test-case trên `40` bài học, runtime disclosure Pyodide trong `35` bài `LOCAL_*`, chênh lệch thời lượng nhỏ ở `21` bài); `0 HUMAN_REVIEWED` |
| **Python Recovery (`Phase 0 + Phase 1`: 17 bài)** | **`APPROVED_WITH_MINOR_FIXES`** | `15 APPROVED`, `2 APPROVED_WITH_MINOR_FIXES` (`p01-11`, `p01-15`), `p01-02` & `p01-03` đã sửa xong và nâng lên `APPROVED`, `USR-P5-02` đã đóng | `0 HUMAN_REVIEWED` |
| **Gate A — Academic Correctness** | **`PARTIAL`** | `0` lỗi `CRITICAL/HIGH` học thuật còn mở; `p05-05` & `p05-10` đã có `L5 COLD_START` + fenced Hint L5 + toán học verified PyTorch; `2x2` factorial + `boundary_noise_stress_2x2` + `methodology_note` đã hoàn thành | (1) `BLOCKED` nguyên văn đặc tả V3 Mục 6.2/6.3/6.5; (2) Chấm lại theo V2 Section 6.2 đạt **`87.5/100`** (`8/8 >= 80%`, nhưng `< 90` ngưỡng V2) do trừ điểm vào `113/125` thiếu biến thể, `59` bài 2-TC trên `40` bài học, dữ liệu tổng hợp `3x8x8`, `torch+cpu`, 6 tuần quá tải thực tế; (3) `0 HUMAN_REVIEWED` |
| **Gate B — Technical Correctness** | **`VERIFIED`** *(trên `.venv` CPU + localhost Chromium; CUDA RTX 4060 & WSL2 Docker giữ `PARTIAL` đã công bố)* | `final_audit_verify_all.log` (`2026-12-06T21:41:09+07:00` → `21:46:11+07:00`, `EXIT_CODE=0` toàn bộ, `0` fail, `0` skip): `sync:assets:check` (`0.6s`), `verify:all` (`292.6s`: `typecheck` `2.1s`, `lint` `7.0s`, `validate:content` `0.5s` `125/317`, `verify:examples` `13.1s` `122/122`+`3 syntax_only` & `219/219`+**`348/348` mutants**, `verify:projects` `17.8s` `9/9` **`57/57`**, `test:unit` `17.9s` **`14/14` `85/85`**, `build` `7.9s` max static chunk **`454.8 KB < 500 KB`**, `test:e2e` `226.0s` **`13` specs `38/38`**), `verify:sources` (`45/45` HTTP `200`, `8.46s`), `audit-71-minor-fixes.mjs` (`61/61`, `discrepancyCount=0`) | Môi trường `.venv` dùng `torch 2.15.0+cpu` (`CUDA=False`): `28` bài học & `38` bài tập `LOCAL_RTX4060_GPU` chạy qua nhánh CPU fallback, chưa benchmark trực tiếp kernel CUDA/AMP `fp16` trên RTX 4060 VRAM; `3` bài `LOCAL_WSL2_DOCKER` chỉ kiểm tra AST (`syntax_only=3`) |
| **Gate C — Learning Quality** | **`APPROVED_WITH_MINOR_FIXES`** *(kèm giới hạn mô phỏng)* | Mode 2/3, lá chắn gợi ý, `p02-q6` `sqlite3`, chặn `ANY`/`_SmartChameleon`, chặn chép `rubricChecklistVi`, vết `L6` bền vững và thông báo trung thực khi `0` biến thể đều đã kiểm chứng | Bẫy khóa `MASTERED` trên `113/125` bài thiếu biến thể chưa có cơ chế chuộc lại ngoài reset tiến độ; mô phỏng AI không thay thế sinh viên thật |
| **Gate D — Product Experience** | **`APPROVED_WITH_MINOR_FIXES`** | `USR-P5-01..04`, `M2-SYS-01..04` và cả `6/6` điểm ma sát UX vòng Swarm xác minh đóng trên Desktop `1440x900` và Mobile `390x844` (`0` console error, `0px` tràn ngang) tại `SWARM_LEARNER_VERIFICATION.md` và `swarm-retest.spec.ts` (`10/10`) | Chỉ còn chi tiết nhỏ như nhãn slug kỹ thuật trên `/career` và gợi ý kéo ngang cho bảng Markdown rộng trên Mobile |
| **Gate E — Handoff Integrity** | **`VERIFIED`** | Cả 4 cơ chế Antigravity (`/teamwork`, `/swarm`, `/boost`, `/run-workflow`) đã thực thi tuần tự kèm đầy đủ mã phiên & hồ sơ đồng bộ 100% xuyên suốt 17 tài liệu bàn giao | Không còn sai lệch số liệu liên tài liệu |
| **Gate F — Human Acceptance** | **`PENDING_HUMAN_ACCEPTANCE`** | Công bố minh bạch `0 HUMAN_REVIEWED` | Chưa có giảng viên con người duyệt học liệu và chưa có sinh viên thật học thử trên RTX 4060 CUDA |

---

## Phần 5 — Tổng Kết Bắt Buộc Cho Hội Đồng & Chủ Dự Án

1. **Những gì AI Forge V3 đã đạt vững chắc**: Giáo trình tiếng Việt 125 bài (`64 APPROVED / 61 MINOR`, TB `96.36/100`, `0` bài sai khoa học nghiêm trọng, `0` dead-end DAG), cầu nối C++ -> Python -> ML -> CV -> RAG/Transformer rõ ràng, `317` bài tập (`219` bài code = `160` bài `3+` TC + `59` bài `2` TC trên `40` bài học) kèm **`348/348` `negativeMutants`**, `9` dự án Python (`57/57` test `reference` PASS, `0` skip), `15` Labs trực quan, `42` sơ đồ SVG Mermaid bài học Core có đầy đủ dấu tiếng Việt + `368` sơ đồ tham khảo, đóng sạch `USR-P5-01..04` + `M2-SYS-01..04` + `6/6` điểm UX vòng Swarm + `6/6` cụm điều tra sâu vòng Boost (`p02-q6` `sqlite3`, chặn `ANY`/`_SmartChameleon` `0/219` vượt rào, chặn chép `rubricChecklistVi`, chế độ chịu tải `boundary_noise_stress_2x2` `std>0`).
2. **Những gì chưa được phép tô hồng**:
   - Nguyên văn đặc tả V3 Mục 6.2 / 6.3 / 6.5 **vắng mặt trong repository (`BLOCKED`)**; điểm chấm lại theo V2 Section 6.2 là **`87.5 / 100`** (thấp hơn mốc `90/100` của V2).
   - `113/125` bài học thiếu bài tập biến thể (`MASTERED` bị khóa ở `ASSESSMENT_PASSED` sau 1 sai sót trừ khi đặt lại tiến độ).
   - Bộ chấm tự luận `validateRubricSelfReview` ngoại tuyến vẫn dựa trên đối sánh từ khóa/cụm từ tất định; còn `59` bài tập code 2-TC trên `40` bài học và giới hạn cùng tiến trình Python (`sys._getframe`).
   - `run_ablation.py` ở chế độ mặc định `clean` cho `std = 0.0` và cả hai chế độ (`clean` + `boundary_noise_stress_2x2`) vẫn dùng patch tổng hợp `3x8x8` thay vì ảnh thật.
   - `.venv` hiện dùng `torch 2.15.0+cpu` (`CUDA=False`), chưa đo thực nghiệm GPU RTX 4060.
   - `6` tuần thực tế vượt nhẹ trần `420` phút/tuần khi tính `realisticMinutesEstimate` + `readings.json`.
   - **`0 HUMAN_REVIEWED`** — Gate F bắt buộc giữ `PENDING_HUMAN_ACCEPTANCE`.
