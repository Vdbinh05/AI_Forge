# Báo cáo Học thử Độc lập Wave 3A — Phục hồi Python (`Batch 01–02`) & Sửa lỗi Ma sát Baseline

> [!IMPORTANT]
> **Tuyên bố Minh bạch Bắt buộc (Mandatory Simulation Disclaimer)**: Toàn bộ báo cáo dưới đây là kết quả từ **phiên học thử mô phỏng bằng AI (`AI-simulated learner session`)** do `AGENT 4 — USER (user-learner)` thực hiện trực tiếp qua trình duyệt Chromium (`1440x900`) tại `http://127.0.0.1:3000`. Báo cáo này **KHÔNG PHẢI** là bằng chứng thực nghiệm trên người học thật (`NOT empirical human-subject evidence`). Không đọc bất kỳ tệp mã nguồn, đáp án hay logic chấm bài nào trong `src/**`, `tests/**`, `scripts/**`, `content/exercises/**`, `content/assessments/**` hoặc `projects/*/reference/**`.

---

## 1. Tóm tắt Kết luận Học thử Wave 3A

- **Phạm vi kiểm chứng trên trình duyệt**:
  1. Kiểm tra bảo toàn tiến độ cũ khi nâng cấp cơ sở dữ liệu trình duyệt (`Dexie v2 -> v3`) trên hồ sơ người học từ Giai đoạn 1.
  2. Kiểm chứng toàn bộ **8 nhóm ma sát Baseline (`USR-B-01`..`USR-B-08`)** đã phát hiện ở `P1_USER_BASELINE_SESSION.md`.
  3. Học thử & làm bài thực tế qua **Batch 01** (`lesson-p00-01`, `p01-01`, `p01-02`, `p01-03`, `p01-04`) và **Batch 02** (`lesson-p01-09`, `p01-11`, `p01-14`, `p01-16`), bao gồm: chạy code mẫu, thử lỗi cú pháp C++, kiểm tra phản hồi `AssertionError`, kiểm tra khóa trạng thái khi chỉ bấm *"Đánh dấu đã đọc"*, thử mở `L6` + tải lại trang (`F5`) + tự giải **Bài tập biến thể** để khôi phục quyền `MASTERED`, chạy `with open` UTF-8 thực tế trong Pyodide và tự viết bộ kiểm thử `assert` săn hàm lỗi.
- **Kết luận của Người học (`USER`)**: **ĐẠT (PASS WAVE 3A)** — Toàn bộ 8/8 điểm nghẽn nghiêm trọng và trung bình của Baseline (`USR-B-01..08`) đã được xử lý triệt để và cảm nhận rõ rệt trên màn hình thật. Trải nghiệm chuyển đổi tư duy từ C++ sang Python ở Phase 0–1 hiện liền mạch, không còn bị nhảy bước kiến thức hay hỏng chữ gợi ý. Chỉ còn **2 góp ý đánh bóng giao diện nhỏ (`LOW`)** dành cho Giai đoạn 4 (Learning IDE UX).

### Ảnh chụp Màn hình Minh chứng (`1440x900`)
1. [w3a_01_dashboard_remedial_ordering.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/w3a_01_dashboard_remedial_ordering.png) — Bàn học Wave 3A sau Chẩn đoán: nhãn `380 / 420 phút đã xếp lịch` rõ nghĩa và bài `Luyện tập bổ sung` được xếp đúng **sau** `lesson-p01-01..03`.
2. [w3a_02_p01_01_cpp_diagnostic_no_ligature.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/w3a_02_p01_01_cpp_diagnostic_no_ligature.png) — `lesson-p01-01`: tắt ligature (`==` hiển thị rõ 2 dấu bằng), thu gọn ô `Stdin` trên bài viết hàm, và bộ đếm `Bài bắt buộc đạt: 0/3 · Độc lập: 0/3`.
3. [w3a_03_variant_redemption_mastery.png](file:///C:/Users/Admin/.gemini/antigravity/brain/657f0347-99fb-45d0-95e4-f3b405c1f46e/w3a_03_variant_redemption_mastery.png) — `lesson-p01-03`: sau khi mở `L6` (bị khóa `Độc lập: 1/2` kể cả sau khi `F5`), tự giải sạch bài biến thể `compare_refs` giúp khôi phục `Độc lập: 2/2`.

---

## 2. Đối chiếu Kết quả Khắc phục 8 Vấn đề Baseline (`USR-B-01`..`USR-B-08`)

| Mã Baseline | Vấn đề ở Giai đoạn 1 | Trạng thái trên Trình duyệt Wave 3A | Bằng chứng Quan sát Thực tế |
|---|---|---|---|
| **Bảo toàn dữ liệu** | Nguy cơ mất tiến độ khi nâng cấp DB | **ĐẠT 100%** | Mở lại profile trình duyệt Giai đoạn 1: giữ nguyên `3 đã thực hành`, `Rủi ro lệ thuộc AI: Cao` và con trỏ `Học tiếp: Toán tử, is vs == & Điều kiện rẽ nhánh`. |
| **`USR-B-01`** | Gợi ý `L4` hỏng chữ *"biểu thức tương ứng"*; `L2` lộ thẳng code đáp án | **ĐÃ SỬA TRIỆT ĐỂ** | Kiểm tra `L1–L4` tại `lesson-p01-02` và `L1–L5` tại `lesson-p01-03`: câu văn tiếng Việt mạch lạc, `L2` chỉ nhắc phương pháp (không chép sẵn `int(s.strip())` hay `{pct:.2f}%`), `L4` là mã giả 3–4 bước đúng bài. |
| **`USR-B-02`** | Nhảy bước tiên quyết ở Bài 0 (`/`, jargon, type hints) & Bài 1 (`elif`, `def`) | **ĐÃ SỬA TRIỆT ĐỂ** | `lesson-p00-01` thêm mục *"3 cú pháp Python tối thiểu"* (dạy rõ `def`, `/` trả `float` vs `//` làm tròn xuống $-\infty$ trên số âm) và hộp *"Chú thích yên tâm cho Tuần 1"* giải nghĩa gọn `AMP fp16`, `FAISS/Milvus`, `CLIP/LoRA`. Bài 3 của `p01-01` đổi sang `clone_and_audit` thuần tuần tự không đòi `if/elif`, còn `compare_refs` chuyển sang bài biến thể của `p01-03` (sau khi đã học `if/elif/else`). |
| **`USR-B-03`** | Lịch Tuần 1 chèn 3 bài bổ trợ *Slicing/Dict* lên trước cả `lesson-p01-01` | **ĐÃ SỬA TRIỆT ĐỂ** | Sau khi đạt `0%` cú pháp Python ở `/onboarding`, `Kế hoạch tuần 1` xếp chuẩn: `p00-01` -> `Diagnostic (Hoàn thành)` -> `p01-01` -> `p01-02` -> `p01-03` -> rồi mới đến `Luyện tập bổ sung: Tham chiếu Python, Aliasing & Trace tay`, đồng thời giữ được bài `Chuỗi & Slicing (p01-05)` trong Tuần 1 (`380 / 420 phút`). |
| **`USR-B-04`** | Font ligature gộp `==` thành một nét ngang giống `=` | **ĐÃ SỬA TRIỆT ĐỂ** | Cả trong khung soạn code, hộp gợi ý lẫn thanh thuật ngữ bên phải đều hiển thị hai dấu `= =` tách rời rõ ràng. |
| **`USR-B-05`** | `AssertionError` trống trơn; gợi ý lỗi tĩnh; lộ khung `_aiforge_execute` | **ĐÃ SỬA TRIỆT ĐỂ** | (1) Traceback gọn sạch từ `File "<learner_code.py>", line 2` (ẩn `_aiforge_execute`). (2) Khi sai aliasing ở `p01-01`, test hiện rõ: `AssertionError: Nhận được ['a', 'b', 'c'] != kỳ vọng ['a', 'b']`. (3) Khi gõ `ok = (tags == new_tag) ? True : False;`, hộp *Phân tích lỗi thông minh (Rule-based — không tự sinh code bằng AI)* bắt trúng: *"Phát hiện toán tử 3 ngôi `dieu_kien ? a : b` kiểu C++: cú pháp Python là `gia_tri_dung if dieu_kien else gia_tri_sai`"*. |
| **`USR-B-06`** | Thiếu nút *Bài tiếp theo* cuối bài; nhảy `PRACTICED` sớm khi mới làm `1/2` hoặc `2/3` bài | **ĐÃ SỬA TRIỆT ĐỂ** | Cuối mỗi trang bài học đều có thẻ **Bước tiếp theo trong lộ trình -> Tiếp tục lộ trình**. Bấm *"Đánh dấu đã đọc"* khi chưa giải hết bài bắt buộc chỉ dừng ở `LEARNING · Bài bắt buộc đạt: 0/3 · Độc lập: 0/3`. |
| **`USR-B-07`** | `/onboarding` không tự cuộn lên kết quả; nhãn `350 / 420 phút` gây nhầm | **ĐÃ SỬA TRIỆT ĐỂ** | Bấm nộp bài ở Câu 21 (`scrollY = 6061`) tự cuộn mượt lên bảng kết quả (`scrollY = 226`). Bàn học ghi rõ `Ngân sách tuần 1 (trần 420p): 350 / 420 phút đã xếp lịch`. Tài liệu ngoài ghi rõ *(Tự chọn — không tính vào trần 420 phút/tuần)*. |
| **`USR-B-08`** | Ô `Stdin` luôn mở ở bài viết hàm; tìm kiếm header thiếu bài tập/thuật ngữ | **ĐÃ SỬA TRIỆT ĐỂ** | Bài viết hàm thu gọn Stdin thành dòng `► Mở ô Stdin tùy chọn (bài này chấm trực tiếp qua tham số hàm, không cần nhập Stdin)`. Gõ `"dataclass"` trên thanh tìm kiếm trả về đủ bài học, bài tập gốc, bài biến thể và mục từ điển. |

---

## 3. Nhận xét Học thử Chuyên sâu các Bài Nâng cấp Mới (Batch 01 & Batch 02)

1. **Cơ chế Chống Gian lận L6 qua `F5` & Chuộc lại Mastery bằng Bài Biến thể (`lesson-p01-03`)**:
   - Khi bấm mở tới `L6`, một hộp thoại cảnh báo rõ ràng (`<dialog>`) hiện lên yêu cầu xác nhận trước khi mở lời giải.
   - Sau khi xác nhận mở `L6` ở Bài 1 (`resolve_lr`), tôi thử **tải lại trang (`F5`)** rồi mới điền code giải đúng cả Bài 1 lẫn Bài 2 (`can_unlock_mastery`). Kết quả cột phải ghi nhận: **`Hiện tại: PRACTICED · Bài bắt buộc đạt: 2/2 · Độc lập: 1/2`** — chứng tỏ tải lại trang không thể xóa vết mở đáp án!
   - Tiếp đó, tôi cuộn xuống phần **Bài tập biến thể** và tự viết hàm `compare_refs(a, b)` từ trang trắng bằng `if / elif / else` vừa học ở Bài 3 (không mở bất kỳ gợi ý nào). Ngay khi đạt `3/3 test cases`, chỉ số cột phải lập tức phục hồi lên **`Bài bắt buộc đạt: 2/2 · Độc lập: 2/2`**. Cơ chế này vừa nghiêm khắc vừa rất nhân văn, tạo động lực tự làm lại thật sự thay vì bỏ cuộc.
2. **Độ sâu Sư phạm C++ -> Python ở Batch 02 (`p01-09`, `p01-11`, `p01-14`, `p01-16`)**:
   - **`lesson-p01-09` (Hàm, Call-by-Sharing & Type Hints)**: Phân biệt rất sáng sủa giữa *gán lại nhãn cục bộ (rebinding `rebind_list = [999]`)* không ảnh hưởng bên ngoài với *biến đổi tại chỗ (mutation `mutate_list.append(999)`)*, kèm cú pháp `list[float] | None = None` và `**hparams` thực tế trong ML.
   - **`lesson-p01-11` (File I/O UTF-8 thực tế trong Pyodide)**: Code mẫu và bài `COLD_START` `save_and_append_run` thực sự tạo cây thư mục bằng `Path.mkdir`, ghi/đọc JSON tiếng Việt với `with open(..., encoding="utf-8")` + `ensure_ascii=False`, và nối dòng log bằng mode `'a'` ngay trong hệ thống tệp ảo của trình duyệt (`3/3 test cases` đạt trong `18 ms`).
   - **`lesson-p01-14` (OOP, `super().__init__()` & `@dataclass`)**: Giải thích cực kỳ rõ vì sao constructor lớp con Python **không** tự gọi constructor lớp cha như C++, gắn trực tiếp với lỗi kinh điển của `torch.nn.Module` ở Phase 5, kèm bẫy Class Attribute vs `self.` và `field(default_factory=list)`.
   - **`lesson-p01-16` (Tự viết Unit Test `assert` săn hàm lỗi)**: Trải nghiệm rất thú vị cho sinh viên năm 3 — khi cố tình viết bộ test sơ sài chỉ kiểm tra ca đẹp `assert math.isclose(fn(8, 2), 0.8)`, hệ thống báo trượt `1/3` với thông điệp rõ: *"Bộ test của bạn đã bỏ lọt hàm tính sai công thức hoặc sai ca biên `(0, 0)`!"* và nhắc thiếu kiểm tra `ValueError` cho số âm. Sau khi bổ sung kiểm tra `(0, 0)` (kèm `abs_tol=1e-9` vừa học ở `p01-03`!) và khối `try / except ValueError:`, bài đạt trọn vẹn `3/3`.

---

## 4. Hai Góp ý Nhỏ (`LOW`) Ghi nhận cho Giai đoạn 4 (Nâng cấp Learning IDE UX)

1. **`USR-W3A-P1` (Ẩn nốt các mã định danh nội bộ trong câu chữ hướng dẫn)**: Một vài dòng chữ hiển thị cho người học vẫn còn đính kèm slug kỹ thuật trong ngoặc như `Quy tắc Mastery: Giải đạt toàn bộ 3 bài tập bắt buộc (ex-p01-01-predict-alias, ...)`, nút `Bắt đầu bài lesson-p01-01 ->` ở trang `/onboarding`, hoặc cụm `Không Exam Bypass từ C++` trên tiêu đề `/onboarding`. Đổi sang tên tiếng Việt thân thiện ở Giai đoạn 4 sẽ giúp giao diện chỉn chu 10/10.
2. **`USR-W3A-P2` (Đồng bộ tên phiên bản V3)**: Tiêu đề `<title>` trình duyệt và câu hỏi trắc nghiệm nhanh cuối `lesson-p00-01` hiện vẫn ghi `AI Forge V2` (nên đồng bộ sang `AI Forge V3` khi cập nhật giao diện/tài liệu ở Giai đoạn 4–6).
