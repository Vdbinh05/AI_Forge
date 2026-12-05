# BÁO CÁO BÀN GIAO TỔNG KẾT AI FORGE V3 (`FINAL_REPORT.md`)

- **Thời điểm lập báo cáo**: `2026-12-06T00:54:00+07:00`
- **Nhánh làm việc**: `codex/ai-forge-workspace-ux` (bảo toàn 100% cải tiến giao diện của Codex và tương thích ngược toàn diện dữ liệu người học IndexedDB Dexie `v1 → v2 → v3`)
- **Phân loại Trạng thái Tổng thể AI Forge V3 (theo Phần 4 & Mục 6.5)**:
  - **Kỹ thuật & Runtime (`Technical Acceptance`)**: **`VERIFIED`** (`npm.cmd run verify:all` trả `exit 0`)
  - **Học phần Phục hồi Python (`Phase 0 + Phase 1`: 17 bài học, 55 bài tập)**: **`VERIFIED`** (đạt đầy đủ kiểm định của `professor`, `tester` và học thử trình duyệt của `user-learner`)
  - **Toàn bộ Chương trình V3 (`125` bài học Core)**: **`PARTIAL` *(Đã hoàn tất nâng cấp 125/125 bài & đạt Professor Re-Audit `96.26/100` với `0` lỗi phủ quyết; tạm dừng tại Giai đoạn 5.1 Scenarios B–F và Giai đoạn 6 `professor-final` do chạm trần Quota hệ thống `RESOURCE_EXHAUSTED 429` lúc `00:48:54+07:00`)***

---

## 1. Tóm tắt Những Nâng cấp Cốt lõi của V3 so với V2 / V2.1

1. **Kiểm toán Học thuật 100% Không Lấy Mẫu & Đại tu Toàn bộ 125 Bài học Core**:
   - Ở Giai đoạn 2, `INDEPENDENT PROFESSOR` đã đọc từng dòng toàn bộ `125/125` bài học, `258` bài tập, `14` đề đánh giá và `542` bài tham khảo, phát hiện **538 mục lỗi cấp bài học** và **27 vấn đề hệ thống** (`6 CRITICAL`, `17 HIGH`, `4 MEDIUM` — xem [ACADEMIC_AUDIT.md](ACADEMIC_AUDIT.md)).
   - Ở Giai đoạn 3, toàn bộ `125/125` bài học đã được viết sâu lên **`286–640` từ/bài** (trung vị `406` từ, xóa bỏ hoàn toàn tình trạng `72/125` bài bị nén dưới `140` từ ở V2), bổ sung `125/125` sơ đồ trực quan, sửa toàn bộ các lỗi khoa học/thư viện nghiêm trọng:
     - Sửa lỗi đánh tráo `pipe.score()` (Accuracy `0.80`) thành `'Test F1 ready:'` (F1 thật `0.4286`) ở `lesson-p04-01` và lỗi dự đoán `[0]` vs `[1]` + thiếu `pandas`/`SimpleImputer` ở `lesson-p04-04`.
     - Sửa phát biểu Định lý Eckart–Young–Mirsky (chuẩn phổ $\sigma_{k+1}$ vs chuẩn Frobenius $\sqrt{\sum_{i>k}\sigma_i^2}$) ở `lesson-p03-04` và cài đặt đúng Fused Log-Sum-Exp tránh tràn dưới mất đạo hàm ở `lesson-p03-10`.
     - Cập nhật hành vi Copy-on-Write (`ChainedAssignmentError`) của `pandas 3.0.3` + chạy thật `pandas`, `matplotlib`, `faiss-cpu`, `FastAPI`.
     - Bổ sung trọn vẹn `with open(..., encoding="utf-8")` ở `lesson-p01-11`, kế thừa `super().__init__()` + `@dataclass` ở `lesson-p01-14`, *Mutation vs Rebinding* + Type Hints ở `lesson-p01-09`.
     - Sửa hành vi `BatchNorm2d` vs `BatchNorm1d` khi `B=1` (`p05-09`), công thức ECE đa thùng (`p06-08`), thêm `x = x.to(device)` chống sập trên GPU (`p06-10`, `p07-02`), bẫy đóng băng `BatchNorm` trên 8GB VRAM (`p06-07`), đặc tả Milvus `FLOAT_VECTOR` & WSL2 (`p07-06`), phân biệt `Recall@K` vs `HitRate@K` (`p07-08`), Multi-stage `Dockerfile` 2 tầng (`p08-07`), Token Bucket có thời gian & regex bắt khóa `sk-proj-...` (`p08-08`), đẳng biến hoán vị + Sinusoidal PE (`p09-03`), và `LayerNorm` cuối của Pre-LN ViT (`p09-04`).
2. **Đóng Toàn bộ Lỗ hổng Chấm bài, Chống Học vẹt & Mở rộng Kho Bài tập lên `315` Bài**:
   - Bấm *"Đánh dấu đã đọc"* chỉ còn ghi nhận `LEARNING`, không còn mở khóa giả toàn bộ đồ thị DAG; bắt buộc giải đạt 100% bài tập bắt buộc mới lên `PRACTICED`.
   - Nâng cấp Dexie `v3` lưu bền vững lịch sử mở đáp án `L6` và số lần đoán sai trắc nghiệm qua cả thao tác `F5` tải lại trang; người học muốn khôi phục trạng thái `MASTERED` phải tự giải sạch bài tập biến thể (`variantOfExerciseId`).
   - Bổ sung **+57 bài tập mới** (`258 → 315` bài, trong đó bài lập trình tăng `164 → 217` bài, `negativeMutants` tăng `180 → 320` và được kiểm tra AST chặn 100% lỗi `NameError` giả), xóa sạch `100%` gợi ý hỏng `"biểu thức tương ứng"` / lộ code, khóa SQL Injection bằng kiểm tra tham số `?`, chặn sao chép đề bài ở câu tự luận `RUBRIC_SELF_REVIEW`, chặn phát hành biên lai dự án từ `--target reference` (`exit 3`) và `starter/` chưa sửa (`exit 4`), và thêm kiểm thử độ phức tạp $N \ge 10^4$ trên toàn bộ 10 bài DSA (kèm tháo liên kết lặp chống tràn ngăn xếp V8 WASM trên Pyodide).
3. **Nâng cấp Trải nghiệm Học tập, Labs, Thư viện Tham khảo & Nghiên cứu (Giai đoạn 4)**:
   - Triển khai thanh **6 Chế độ học tập** (`Học lý thuyết`, `Thực hành có hướng dẫn`, `Tự luyện độc lập` khóa gợi ý trước lần chạy đầu, `Ôn tập SM-2`, `Thi kiểm tra`, `Dự án`).
   - Tắt ligature nối dấu `==` thành `=`, thu gọn ô `Stdin` ở bài viết hàm, hiển thị chênh lệch `Nhận được != kỳ vọng` trên test hiển thị và chẩn đoán lỗi thói quen C++ (`?:`, `else if`, `&&`).
   - Mở khóa toàn bộ **542 bài tham khảo** trên `/resources` (xóa giới hạn cắt ngầm `.slice(0, 8)` từng làm cụt 532 bài), thêm tìm kiếm toàn cục, thêm công tắc chia $\sqrt{d_k}$ trực quan trên `lab-13-attention`, bổ sung 6 bài báo `arXiv` gốc vào `SOURCE_CATALOG.json` (`45/45` HTTP 200), nâng cấp `projects/research-extension` lên thực nghiệm Shortcut-Learning RGB + lượng tử hóa `INT8` (`4.0x`) đa seed có Bootstrap 95% CI, và cân đối lại lịch `22` tuần giữ mọi tuần (kể cả `readings.json`) **`<= 420` phút/tuần**.

---

## 2. Bảng Đối Sánh Định Lượng Thực Tế: V2 / V2.1 Baseline vs V3 Hiện Hành

*(Mọi con số dưới đây đều trích xuất trực tiếp từ bộ kiểm thử tự động và sổ kiểm toán trong `docs/v3/` — tuyệt đối không ước lượng hay làm tròn giả).*

| Hạng mục đối sánh | V2 / V2.1 Baseline (Khảo sát GĐ 1) | AI Forge V3 (Hiện trạng đã xác minh) | Nguồn bằng chứng |
|---|---:|---:|---|
| **Số bài học Core đã kiểm toán từng dòng** | `0 / 125` (V2 chỉ lấy mẫu đại diện) | **`125 / 125` (`0 UNREVIEWED`)** | [LESSON_AUDIT_MATRIX.json](LESSON_AUDIT_MATRIX.json) |
| **Phán quyết học thuật `125` bài của Professor** | `0 APPROVED`, `21 MINOR`, `102 MAJOR_REV`, `2 REJECTED` | **`54 APPROVED`, `71 MINOR (LOW)`, `0 MAJOR_REV`, `0 REJECTED`** | [WAVE_3BC_PROFESSOR_REVIEW.md](reviews/WAVE_3BC_PROFESSOR_REVIEW.md) |
| **Điểm Rubric 100 điểm từng bài (AI-evaluated)** | Chưa chấm từng bài ở V2 | **TB `96.26 / 100` (Thấp nhất `94.0`, Cao nhất `99.0`)** | [LESSON_AUDIT_MATRIX.json](LESSON_AUDIT_MATRIX.json) |
| **Số bài được chuyên gia con người duyệt (`HUMAN_REVIEWED`)** | `0` | **`0` (Công bố trung thực 100%)** | `validate.mjs` & UI Badges |
| **Vấn đề học thuật hệ thống (`ACADEMIC_ISSUES.json`)** | `27` phát hiện (`6 CRITICAL`, `17 HIGH`, `4 MEDIUM`) | **`27 / 27 RESOLVED_VERIFIED` (`0 OPEN`)** | [ACADEMIC_ISSUES.json](ACADEMIC_ISSUES.json) |
| **Số mục lỗi cấp bài học đã phát hiện & xử lý** | `538` mục lỗi (`96` KH, `224` SP, `218` ĐG) | **Đã xử lý toàn bộ lỗi `CRITICAL`/`HIGH`/`MEDIUM` trên `125/125` bài** | [CURRICULUM_CHANGES.md](CURRICULUM_CHANGES.md) |
| **Độ dài giải thích từng bước (`stepByStepExplanationMarkdownVi`)** | `61–310` từ (`72/125` bài `< 140` từ) | **`286–640` từ (trung vị `406` từ, `0` bài `< 200` từ)** | [WAVE_3BC_PROFESSOR_REVIEW.md](reviews/WAVE_3BC_PROFESSOR_REVIEW.md) |
| **Tổng số bài tập / Bài tập lập trình** | `258` bài / `164` bài code | **`315` bài (`+57`) / `217` bài code (`+53`)** | [TECHNICAL_TEST_REPORT.md](TECHNICAL_TEST_REPORT.md) |
| **Số `negativeMutants` bị tiêu diệt (kiểm tra AST)** | `180` (có `14` mutant lỗi `NameError` giả) | **`320 / 320` (`0` mutant giả `NameError`)** | [TECHNICAL_TEST_REPORT.md](TECHNICAL_TEST_REPORT.md) |
| **Kết quả chạy ví dụ bài học trên `scikit-learn 1.9.1`** | **FAIL (`exit 1`, 4 bài Phase 4 lỗi)** | **PASS (`exit 0`, `122/122` bài khả thi chạy thật)** | [TECHNICAL_TEST_REPORT.md](TECHNICAL_TEST_REPORT.md) |
| **Bài tập code chạy thực tế trên Pyodide trình duyệt** | `138/138` (`42` bài dùng wheel cục bộ) | **`177/177` PASS (`56` bài dùng wheel NumPy/SQLite, `0` request ngoài)** | `localhost-only.spec.ts` |
| **Unit & Integration Tests (`Vitest`)** | `53 / 53` PASS (`10` file) | **`60 / 60` PASS (`11` file, `0` fail)** | [TECHNICAL_TEST_REPORT.md](TECHNICAL_TEST_REPORT.md) |
| **Playwright Chromium E2E (`retries: 0`, `CI=1`)** | `17 / 17` PASS (`9` file) | **`19 / 19` PASS (`10` file) + `5/5` lượt lặp ổn định** | [TECHNICAL_TEST_REPORT.md](TECHNICAL_TEST_REPORT.md) |
| **Kiểm thử 9 Dự án Python (`verify:projects`)** | `57 / 57` PASS (chỉ khi trỏ tay env phụ) | **`57 / 57` PASS mặc định (`0` skip) + khóa biên lai giả** | [TECHNICAL_TEST_REPORT.md](TECHNICAL_TEST_REPORT.md) |
| **Nguồn tài liệu chuẩn (`SOURCE_CATALOG.json`)** | `36 / 36` HTTP `200` | **`45 / 45` HTTP `200` (+6 paper arXiv gốc, Matplotlib, FastAPI, OWASP)** | [TECHNICAL_TEST_REPORT.md](TECHNICAL_TEST_REPORT.md) |
| **Ngân sách học 12 tuần đầu (tính cả `readings.json`)** | `4.680p` danh nghĩa (bỏ sót `readings.json`, tràn ở Tuần 6/8/11) | **`4.600p` + `readings.json` = `4.789p <= 5.040p` (`0/22` tuần `> 420p`)** | `WEEKLY_PLAN.json` & `validate.mjs` |
| **Luồng học thử trình duyệt của `USER` (`user-learner`)** | Chưa chạy ở V3 | **Đã xác minh Baseline + Scenario A (`8/8` lỗi UX đã sửa); Scenarios B–F tạm dừng do lỗi Quota `429`** | [USER_LEARNING_REPORT.md](USER_LEARNING_REPORT.md) |
| **Vòng sát hạch cuối của `professor-final` (Giai đoạn 6)** | Điểm tự chấm V2 `90,5/100` (đã bác bỏ làm căn cứ V3) | **`professor` đã duyệt lại `125/125` bài (`96.26/100`); `professor-final` mới (30 câu hỏi) chờ reset Quota `429`** | [FINAL_ACADEMIC_VERDICT.md](FINAL_ACADEMIC_VERDICT.md) |

---

## 3. Blocker Hiện Tại & Hướng Dẫn Tiếp Tục Hoàn Tất Giai Đoạn 5.1 & 6 Khi Có Lại Quota

- **Blocker thực tế của nền tảng**: Vào `2026-12-06T00:48:54+07:00`, hệ thống trả về `RESOURCE_EXHAUSTED (code 429): Individual quota reached` trên `gemini-4-carbon-high` (toàn bộ nhóm model Gemini báo `0% remaining`, reset `2026-12-11T07:59:54Z`; nhóm model Claude bên thứ ba cũng báo `429`).
- **Cách tiếp tục chính xác 2 bước cuối cùng không mất ngữ cảnh**:
  1. Toàn bộ các worker trong Swarm (`builder`, `tester`, `user-learner`, `professor`) vẫn được giữ nguyên trạng thái `waiting` (không bị `kill`) và server production vẫn đang chạy sạch tại `http://127.0.0.1:3000`.
  2. Ngay khi quota được làm mới hoặc bật thêm AI credits, chỉ cần nhắn **"Tiếp tục hoàn tất Scenarios B–F và Giai đoạn 6"**:
     - `coordinator` gọi lại `@user-learner` hoàn thành **Scenarios B–F** trên `http://127.0.0.1:3000` và cập nhật `docs/v3/USER_LEARNING_REPORT.md`.
     - `coordinator` khởi tạo worker độc lập mới `professor-final` thực hiện sát hạch cuối (Rubric tổng thể Mục 6.2 + trả lời đầy đủ **30 câu hỏi phản biện Mục 6.3**) vào `docs/v3/FINAL_ACADEMIC_VERDICT.md`, xử lý chỉnh sửa nếu có, và nâng trạng thái `COMPLETION_MATRIX.json` từ `PARTIAL` lên `VERIFIED`.
