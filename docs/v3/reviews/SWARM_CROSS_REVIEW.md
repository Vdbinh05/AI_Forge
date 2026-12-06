# BÁO CÁO PHẢN BIỆN CHÉO & NGHIỆM THU HỌC THUẬT SWARM (`SWARM_CROSS_REVIEW.md`) — AI FORGE V3

> **Tuyên bố Minh bạch Bắt buộc**: Báo cáo này được thực hiện bởi vai trò mô phỏng học thuật & sư phạm độc lập (`Simulated Academic & Pedagogical Examiner — AI simulation`, tuyệt đối không tuyên bố liên kết thực tế với bất kỳ trường đại học nào và không thay thế kiểm định bởi giảng viên/người học con người thật; trạng thái Gate F giữ nguyên `PENDING_HUMAN_ACCEPTANCE`).

- **Workspace & Nhánh kiểm định**: `e:\AI_Forge` · branch `codex/ai-forge-workspace-ux` · base `HEAD 185ee89a8b08ab7ff90cf210303f3a865172f3df`
- **Tài liệu đầu vào đã đối chiếu trực tiếp**: `AGENTS.md`, `HANDOFF.md`, `docs/v3/reviews/USER_V3_RETEST_REPORT.md`, `docs/v3/TECHNICAL_TEST_REPORT.md`, `docs/v3/KNOWN_LIMITATIONS.md`, `docs/v3/FINAL_INDEPENDENT_AUDIT.md`, `docs/v3/reviews/PROFESSOR_FINAL_EXAM.md`

---

## Phần 1 — Giám định Nguyên nhân Gốc 6 Điểm Ma sát UX/Sư phạm & 5 Bài Tập Bổ sung `tc-3`

### 1.1. Giám định Kỹ thuật & Sư phạm đối với 6 Điểm Ma sát Còn lại

#### (a) Bảng chỉ số Retrieval tại `lesson-p07-08` trên Mobile (`390x844`) bị ép cột 3 xuống `62px`
- **Bằng chứng file & dòng**:
  - `content/lessons/phase-07/lesson-p07-08.json:30`: Mục 1 của `stepByStepExplanationMarkdownVi` chứa bảng GFM 4 cột (`Chỉ số` | `Công thức cho 1 truy vấn $q$` | `Ý nghĩa thực tế` | `Bẫy triển khai phổ biến`).
  - `src/components/MarkdownLesson.tsx:106-116` & `src/app/globals.css:267-271, 315-333`: Thẻ `<table>` được bọc trong `<div className="table-scroll-container my-3">` (`overflow-x: auto`), nhưng `.prose-lesson table` đặt `width: 100%` mà **không có `min-width` cho bảng hay độ rộng tối thiểu cho các cột giải thích tiếng Việt (`<th>`/`<td>`)**.
- **Cơ chế gây lỗi**: Trên khung nhìn Mobile `390x844`, bề rộng lòng thẻ `.surface-card` còn khoảng `290–310px`. Công thức KaTeX ở cột 2 (`186px`, inline-block không ngắt dòng) chiếm gần hết chiều ngang khiến trình duyệt ép cột 3 (*Ý nghĩa thực tế*) xuống chỉ còn `62px` (mỗi dòng chỉ chứa 1–2 âm tiết tiếng Việt), làm tăng tải nhận thức dù khung ngoài đã có `overflow-x: auto`.
- **Yêu cầu khắc phục gốc (trong phạm vi sở hữu file của Builder)**:
  - Tại `src/components/MarkdownLesson.tsx:106-116`: Thiết lập bố cục kích thước tối thiểu hợp lý cho `table` / `th` / `td` bên trong `.table-scroll-container` (ví dụ `minWidth` cho các cột văn bản giải thích cột 3–4 đạt `>= 140px` / bảng nhiều cột có `min-width` sạch sẽ để kích hoạt thanh cuộn ngang nội bộ mượt mà trong `.table-scroll-container`, đồng thời giữ nguyên `max-w-full overflow-x-auto` để **tràn ngang toàn trang `document.documentElement.scrollWidth - window.innerWidth === 0`** trên cả `390x844` và `320x780`).
  - Bảo toàn 100% hợp đồng kiểm thử hiện có tại `tests/e2e/usr-p5-ui.spec.ts:42-56` (4 tiêu đề cột, 3 hàng dữ liệu, `0` `.katex-error`, giữ nguyên các cụm `'Tỷ lệ câu hỏi'`, `'Tỷ lệ phần tử đúng'`, `'Nhạy thứ hạng'`).

#### (b) Ký tự Markdown thô `**given**` (và 4 cụm giới từ khác) nằm bên trong thẻ `<code>` tại `lesson-eng-05`
- **Bằng chứng file & dòng**:
  - `content/lessons/track-b/lesson-eng-05.json:28` (`stepByStepExplanationMarkdownVi`, Bảng Mục 1, Cột 1 — **cả 5 dòng**, không chỉ riêng dòng 1):
    1. `` `probability / likelihood of A **given** B` ``
    2. `` `derivative / gradient of L **with respect to** w` ``
    3. `` `projection of x **onto** subspace U` ``
    4. `` `minimize f(w) **subject to** g(w) <= 0` ``
    5. `` `proportional to ... **up to** a normalizing constant` ``
- **Cơ chế gây lỗi**: Theo đặc tả CommonMark/GFM, văn bản nằm trong cặp backtick `` `...` `` là code span nguyên văn nên cú pháp in đậm `**...**` không được biên dịch thành `<strong>`, dẫn tới hiển thị dấu sao thô `**given**`, `**with respect to**`, `**onto**`, `**subject to**`, `**up to**` trên giao diện học viên.
- **Yêu cầu khắc phục gốc**:
  - Tại `content/lessons/track-b/lesson-eng-05.json:28`: Tách code span và nhấn mạnh đậm đúng chuẩn Markdown ngoài cặp backtick cho cả 5 hàng cột 1 (ví dụ: `` `probability / likelihood of A` **`given`** `B` ``, `` `derivative / gradient of L` **`with respect to`** `w` ``, `` `projection of x` **`onto`** `subspace U` ``, `` `minimize f(w)` **`subject to`** `g(w) <= 0` ``, `` `proportional to ...` **`up to`** `a normalizing constant` ``) để làm nổi bật giới từ khóa mà không lộ bất kỳ dấu `**` thô nào. Bảo toàn cột 3 (`nằm bên phải (\|)` -> hiển thị `nằm bên phải (|)`) cho `tests/e2e/usr-p5-ui.spec.ts:80-82`.
  - Đồng thời tại `content/lessons/track-b/lesson-eng-05.json:78`, chuẩn hóa nhãn tiếng Việt có dấu trong `diagramMermaidOrSvgNote` (`"Mệnh đề Toán AI tiếng Anh"`).

#### (c) Mất dấu tiếng Việt & Chạm viền nhãn cạnh trong sơ đồ SVG Mermaid (`mermaidFlowchart.ts` & `MermaidDiagram.tsx`)
- **Bằng chứng file & dòng**:
  - **Nguồn dữ liệu**: Kiểm tra toàn bộ `125` tệp bài học xác nhận có đúng **`42` bài học** (`lesson-p09-01..08`, `lesson-p10-01..06`, `lesson-p11-01..06`, `lesson-dsa-01..10`, `lesson-eng-01..12`) chứa khối ```` ```mermaid ```` trong `diagramMermaidOrSvgNote`, trong đó phần lời tiếng Việt bên trong nhãn khối/cạnh đang được viết không dấu ASCII (ví dụ: `lesson-dsa-01`: `"Bai toan N >= 10^4 phan tu"`, `"~10^8+ phep toan"`, `"Hoan thanh trong vai mili-giay"`; `lesson-p10-03`: `"Dung (ca 2 cung rong)"`, `"Tach vien 1px... nhay voi loi nhoe bien"`; `lesson-p11-02`: `"Ma tran Khoang trong (2-3 truc ky thuat)"`, `"Gia thuyet Khoa hoc..."`). *(Lưu ý riêng: ở `lesson-p09-01`, hai từ tiếng Việt `"Chia"` và `"theo"` vốn không có dấu thanh/dấu mũ trong chính tả tiếng Việt chuẩn, nhưng nhãn cạnh `"swapaxes(-2, -1)"` bị đè vào khung hộp kế bên).*
  - **Bộ phân tích & bố cục `src/lib/diagrams/mermaidFlowchart.ts`**:
    - Dòng `72-88` (`decodeLabelText`): giữ nguyên chuỗi đầu vào nên các nhãn không dấu từ 42 bài học hiển thị không dấu trên SVG (trong khi Builder không có quyền ghi vào 40 tệp bài học ngoài `lesson-p07-08.json` và `lesson-eng-05.json`).
    - Dòng `118, 125, 193, 215, 227`: biểu thức chính quy định danh node/subgraph mới chỉ khớp ASCII `[A-Za-z0-9_.-]+` thay vì hỗ trợ Unicode `[\p{L}\p{N}_.-]+`u.
    - Dòng `598-605`: `charW = 7.3`, `lineHeight = 17`, `vPad = 18` hơi sát khi hiển thị chữ tiếng Việt có dấu chồng tầng (`ể`, `ộ`, `ữ`, `ắ`, `ệ`).
    - **Nguyên nhân toán học làm nhãn cạnh đè viền hộp** (dòng `613, 640-645, 793-796`): Khoảng cách cố định giữa hai lớp `layerGap = isHorizontal ? 68 : 54` (`68px`), trong khi nhãn cạnh `"swapaxes(-2, -1)"` (ở `lesson-p09-01`, dài 16 ký tự) và `"~10^8+ phep toan"` (ở `lesson-dsa-01`, dài 16 ký tự) có `labelWidth = Math.round(16 * 6.5 + 14) = 118px > 68px`, khiến hộp nhãn cạnh tràn sang hai bên `25px` và va chạm trực tiếp vào đường viền node nguồn/đích!
  - **Hiển thị khung cuộn `src/components/MermaidDiagram.tsx:122-143, 277-291`**: Các sơ đồ `LR` rộng (`817px–1761px`) nằm trong khung `overflow-x-auto` nhưng chưa có dòng chỉ dẫn trực quan báo cho sinh viên biết có thể kéo ngang để xem trọn sơ đồ.
- **Yêu cầu khắc phục gốc**:
  1. Trong `src/lib/diagrams/` (`mermaidFlowchart.ts` và tệp từ điển phụ trợ trong `src/lib/diagrams/` nếu cần):
     - Hỗ trợ đầy đủ ký tự UTF-8 tiếng Việt có dấu ở parser, wrap dòng và đo kích thước hộp (`charW`, `lineHeight`, `vPad` đủ thoáng để không bao giờ cắt dấu mũ/dấu nặng).
     - Bổ sung bước khôi phục dấu tiếng Việt tất định, giới hạn chặt theo danh mục cụm từ tiếng Việt không dấu xuất hiện trong 42 sơ đồ bài học Core (tuyệt đối **không** làm biến đổi tên hàm/biến Python như `in_deg`, `pad_keep`, `swapaxes(-2, -1)`, `loss_i2t`, `free_pixels`, ký hiệu toán học hay nhãn tiếng Anh của `368` sơ đồ tham khảo trên `/resources`).
     - Tính động khoảng cách giữa hai tầng liên tiếp theo bề rộng/chiều cao thực tế của nhãn cạnh nối giữa hai tầng đó (ví dụ trong bố cục ngang `LR`/`RL`, khoảng cách giữa tầng `l` và `l+1` tối thiểu bằng `Math.max(layerGap, maxEdgeLabelWidthBetweenLayers + 32)`), triệt tiêu hoàn toàn hiện tượng nhãn cạnh chạm/đè viền node trên `lesson-p09-01`, `lesson-dsa-01` và toàn bộ sơ đồ khác.
  2. Trong `src/components/MermaidDiagram.tsx`:
     - Giữ nguyên `<figure aria-label="Sơ đồ luồng kiến trúc">`, `<svg role="img" ...>` và `<details>` gập mặc định chứa nguyên bản `{code}` (để không phá vỡ `tests/e2e/usr-p5-ui.spec.ts:100-135`), bổ sung `<title>{accessibleSummary}</title>` bên trong `<svg>`, và hiển thị gợi ý tiếng Việt có dấu rõ ràng (ví dụ `"↔ Kéo ngang để xem trọn sơ đồ →"` khi `layout.width` rộng) ngay trên phần đầu sơ đồ.

#### (d) Lộ dấu backtick thô `` `...` `` trên tiêu đề khung code bài tập L4/L5 & tiêu đề ví dụ (`CodePlaygroundPanel.tsx` / `ExerciseCard.tsx` / `LessonDetailClient.tsx`)
- **Bằng chứng file & dòng**:
  - Quét toàn bộ kho nội dung ghi nhận **`73/317` bài tập** có cặp backtick `` `...` `` trong `exercise.titleVi` (gồm `23` bài `L4` như `ex-p05-05-debug-scheduler` và `37` bài `L5` như `ex-p05-05-coldstart-adamw-cosine`, `ex-p05-10-coldstart-grad-clip-sanity`) và **`8/125` bài học** có backtick trong `runnableCodeExample.titleVi`.
  - `src/components/ExerciseCard.tsx:174` đã render `<MarkdownLesson inline content={exercise.titleVi} />` đúng chuẩn ở tiêu đề thẻ ngoài, **nhưng** ở dòng `276` lại truyền chuỗi `titleVi={\`Bài code \${exercise.level}: \${exercise.titleVi}\`}` xuống `CodePlaygroundPanel`.
  - `src/components/CodePlaygroundPanel.tsx:292` render `<h2 className="text-base font-semibold m-0">{titleVi}</h2>` dưới dạng plain text nên lộ nguyên dấu `` ` `` thô! Tương tự, `CodePlaygroundPanel.tsx:642` render `{hint.labelVi}` dạng plain text và `LessonDetailClient.tsx:589` nối chuỗi `ex.titleVi` thô trong hộp cảnh báo bài ẩn Chế độ 2/3.
- **Ràng buộc bất biến cực kỳ quan trọng**: **TUYỆT ĐỐI KHÔNG sửa trường `titleVi` trong `content/exercises/*.json`**, vì `scripts/validate-content/evidence-index.mjs:28-31` băm trực tiếp `titleVi` vào `content/curriculum/EVIDENCE_INDEX.json` (nằm ngoài quyền ghi của Builder).
- **Yêu cầu khắc phục gốc**:
  - Tại `src/components/CodePlaygroundPanel.tsx:290-293` & `641-643`: Dùng `<MarkdownLesson inline content={titleVi} />` trong `<h2>` và `<MarkdownLesson inline content={hint.labelVi} />` cho tiêu đề từng mức gợi ý L1–L6; đồng thời làm sạch dấu `` ` `` khỏi chuỗi thuộc tính `aria-label` (`titleVi.replace(/`/g, '')`, và tương tự ở `ExerciseCard.tsx:186`) để trình đọc màn hình đọc tự nhiên.
  - Tại `src/components/LessonDetailClient.tsx:588-590`: Hiển thị tên bài bắt buộc đang ẩn qua `<MarkdownLesson inline ... />` hoặc lược bỏ dấu backtick thô để không lộ `` ` `` trên banner Chế độ 2/3.

#### (e) Lộ tên khóa JSON tiếng Anh thô & thiếu bảng tóm tắt giai thừa $2\times 2$ trên Tab 1 `/projects/proj-research-ext`
- **Bằng chứng file & dòng**:
  - *Ghi chú phân vùng tệp*: Tệp dữ liệu thực tế nằm tại `content/projects/PROJECTS_STUDIO.json` (không tồn tại `content/curriculum/PROJECTS_STUDIO.json`), do đó toàn bộ khắc phục thực hiện gọn sạch 100% trong `src/components/ProjectStudioClient.tsx`.
  - `src/components/ProjectStudioClient.tsx:443-453`: Khi duyệt `studio.researchBlueprints`, giao diện in thẳng `<strong>{k}:</strong>` cho 13 trường JSON (`titleEn`, `researchQuestionVi`, `literatureBackgroundVi`, `hypothesisVi`, `datasetVi`, `baselinesVi`, `experimentalDesignVi`, `metricsVi`, `resourceEstimateVi`, `confoundersVi`, `reproducibilityVi`, `limitationsVi`, `realResearchVsRunningLoraVi`), trong khi ngay đầu tệp (`dòng 29-79`) đã có sẵn cơ chế `STUDIO_FIELD_LABELS_VI` và `humanizeStudioKey(k)`.
  - `content/projects/PROJECTS_STUDIO.json:1660` & `src/components/ProjectStudioClient.tsx:542-546`: Chuỗi `todosVi[1]` của `run_ablation.py` chứa ký tự điều khiển form-feed `"\x0cactorial_2x2"` (do gõ `"\factorial_2x2"` trong JSON) khiến từ `factorial_2x2` bị mất chữ `f` hoặc hiện ký tự lạ trên Tab 3.
- **Yêu cầu khắc phục gốc tại `src/components/ProjectStudioClient.tsx`**:
  1. Bổ sung đầy đủ nhãn tiếng Việt chuẩn học thuật cho cả 13 khóa của `researchBlueprints` vào `STUDIO_FIELD_LABELS_VI` và dùng `humanizeStudioKey(k)` tại dòng `447` (có thể hiển thị `titleEn` như dòng phụ đề tiếng Anh thanh lịch ngay dưới `titleVi`, tuyệt đối không còn bất kỳ khóa camelCase thô nào như `titleEn:` hay `researchQuestionVi:`).
  2. Làm sạch ký tự `\x0cactorial_2x2` / `\factorial_2x2` thành `` `factorial_2x2` `` khi render `file.todosVi` ở Tab 3.
  3. Trên Tab 1 (`tab === 'overview'`) khi `projectId === 'proj-research-ext'`, bổ sung thẻ/bảng trực quan tóm tắt **Thiết kế Thực nghiệm Giai thừa $2\times 2$ (`Feature Extraction × Precision`)** gồm 4 nhánh (`global_pool` vs `spatial_focus_l2norm` × `FP32` vs `INT8 [-127, 127]` trên `>= 3 seeds`), các đại lượng kiểm định (`Mean ± Std`, `Paired Delta`, `Bootstrap 95% CI`, `Worst-Group Accuracy` giữa `aligned_bg` và `counter_bg`, tỷ số nén trọng số `4.0x` / kèm `scale` `2.4x` / kèm `scale+bias` `2.0x`) và ghi chú trung thực về giới hạn dữ liệu tổng hợp `3x8x8`.

#### (f) Độ rõ ràng thông báo `hasRevealedExplanation` khi `hasVariantExercise === false` (`ExerciseCard.tsx`)
- **Bằng chứng file & dòng**:
  - `src/components/ExerciseCard.tsx:244-252`: Khi học viên bấm `Xem giải thích & đáp án` trước rồi mới chọn đáp án đúng (`mcqFeedback.passed && hasRevealedExplanation`), dòng `246` chỉ hiện:
    `'Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập).'`
    mà bỏ qua cờ `hasVariantExercise` (khác với nhánh `wrongChoiceCount > 0` ở dòng `248-250` đã phân biệt rõ bài có biến thể vs bài chưa có biến thể trên `113/125` bài học).
  - **Ràng buộc kiểm thử hồi quy**: `tests/e2e/m6-aud-remediation.spec.ts:60, 68` kiểm tra nút khớp `/Xem giải thích & đáp án/i` và thông báo chứa chuỗi con `'đã mở giải thích trước khi chọn lại — không tính tự giải độc lập'`.
- **Yêu cầu khắc phục gốc tại `src/components/ExerciseCard.tsx:244-268`**:
  - Giữ nguyên tiền tố `'Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập'` để tương thích tuyệt đối với `m6-aud-remediation.spec.ts:68`, đồng thời nối tiếp vế giải thích minh bạch theo `hasVariantExercise`:
    - Khi `hasVariantExercise === true`: `'Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập; hãy tự giải bài biến thể bên dưới nếu muốn khôi phục điểm tự lực cho MASTERED).'`
    - Khi `hasVariantExercise === false`: `'Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập; bài tập vẫn đạt để mở khóa bài tiếp theo, nhưng bài học này chưa có bài biến thể khôi phục nên trạng thái MASTERED sẽ bị khóa tới khi có biến thể hoặc đặt lại tiến độ).'`
  - Đồng thời trên nút mở giải thích (dòng `260-266`), giữ nguyên cụm `'Xem giải thích & đáp án'` nhưng nêu rõ hơn hậu quả khi `!hasVariantExercise` (ví dụ: `'Xem giải thích & đáp án (sẽ khóa điểm tự giải độc lập & MASTERED vì bài chưa có biến thể)'` khi `!hasVariantExercise`).

---

### 1.2. Kiểm toán Nhóm Bài tập 2 Test Cases (`18/70`) & Tuyển chọn 5 Bài Tập Rủi ro Cao nhất Bổ sung `tc-3`

#### Phân loại thực chứng toàn bộ `70` bài tập lập trình 2-test-case
Quét trực tiếp toàn bộ `content/exercises/*.json` xác nhận có đúng **`70` bài tập code** (`12` bài trong `phase-00-02.json` và `58` bài trong `phase-03-06.json`; `0` bài trong `phase-01-vertical.json` và `phase-07-11-tracks.json`) đang có 2 test cases:
- Trong đó có đúng **`18/70` bài tập** sử dụng khối bắt ngoại lệ `try ... except ValueError` ở test case thứ hai (`testCases[1]`, mã `tc-2` — từng được ghi vắn tắt theo chỉ số 0-based `tc-1` trong `KNOWN_LIMITATIONS.md`).
- Nguy hiểm hơn cả, trong 18 bài này có **`9` bài mà `tc-2` hoàn toàn KHÔNG kiểm tra bất kỳ giá trị đầu ra nào ngoài việc ném `ValueError`** (`ex-p02-03-coldstart-parse-reqs`, `ex-p02-07-coldstart-plot-curve`, `ex-p03-01-linear-combo`, `ex-p03-08-debug-gd-sign`, `ex-p05-06-custom-dataset`, `ex-p03-02-coldstart-two-layer`, `ex-p03-05-coldstart-multiclass-bayes`, `ex-p03-08-coldstart-vec-gd`, `ex-p04-01-coldstart-group-leak`), khiến `tc-1` (`VISIBLE`) trở thành phép thử giá trị duy nhất: chỉ cần giữ câu lệnh `if ...: raise ValueError` rồi `return <hằng_số_của_tc_1>` là vượt qua `2/2` (`100%`) test cases!

#### 5 Bài Tập Rủi ro Cao nhất Được Chọn Bổ sung `tc-3` (Đã Kiểm chứng Toán học & Thực thi trên `.venv`)

Cả 5 bài được chọn đều thuộc nhóm `PYODIDE_BROWSER` (chạy kiểm chứng đồng thời trên cả `.venv` Python lẫn trình duyệt Pyodide Web Worker), trải đều trên 5 bài học khác nhau và từng bị lỗ hổng trả hằng số hoặc sai công thức toán học mà vẫn đạt `2/2`:

1. **`ex-p02-03-coldstart-parse-reqs`** (`content/exercises/phase-00-02.json`, `lesson-p02-03`, `L5 COLD_START`):
   - **Lỗ hổng của `tc-1` + `tc-2` hiện tại**: `tc-2` chỉ kiểm tra `ValueError`; hàm trả cứng `{'numpy': '2.1.3', 'torch': '2.6.0'}` sau vòng lặp kiểm tra `==` vượt qua `2/2`. Chưa kiểm tra tệp chỉ chứa dòng trống/comment (`{}`), tên gói có dấu gạch ngang (`Scikit-Learn`) và ghi đè phiên bản khi lặp tên gói khác hoa/thường.
   - **Đặc tả `tc-3` (`HIDDEN`) đã kiểm chứng**:
     ```json
     {
       "id": "tc-3",
       "nameVi": "Xử lý tệp chỉ có comment/dòng trống trả {} và gói có dấu gạch ngang hoặc ghi đè dòng sau",
       "visibility": "HIDDEN",
       "testCode": "assert parse_pinned_requirements('   \\n# comment only\\n\\n') == {}\ntxt2 = 'Scikit-Learn == 1.6.1\\ntorch==2.5.1\\n  TORCH == 2.6.0 # override\\nPillow==11.0.0\\n'\nassert parse_pinned_requirements(txt2) == {'scikit-learn': '1.6.1', 'torch': '2.6.0', 'pillow': '11.0.0'}"
     }
     ```

2. **`ex-p03-01-linear-combo`** (`content/exercises/phase-03-06.json`, `lesson-p03-01`, `L5 COLD_START`):
   - **Lỗ hổng của `tc-1` + `tc-2` hiện tại**: Nêu đích danh tại `PROFESSOR_FINAL_EXAM.md:69`. `tc-1` chỉ thử `0.5 * [2, 4] + 2.0 * [1, -1] = [3.0, 0.0]`; `tc-2` chỉ kiểm tra `ValueError`. Trả cứng `np.array([3.0, 0.0])` đạt `2/2`; chưa kiểm tra vector 3 chiều, trọng số âm, trọng số `0.0` và ép kiểu `float` từ mảng số nguyên.
   - **Kiểm chứng toán học**: $-1.5 \cdot [4, -2, 6] + 0.25 \cdot [-8, 12, 4] = [-6, 3, -9] + [-2, 3, 1] = [-8.0, 6.0, -8.0]$ (số thực nhị phân chính xác tuyệt đối).
   - **Đặc tả `tc-3` (`HIDDEN`) đã kiểm chứng**:
     ```json
     {
       "id": "tc-3",
       "nameVi": "Tổ hợp chính xác trọng số âm trên mảng số nguyên 3 phần tử và trả về kiểu float",
       "visibility": "HIDDEN",
       "testCode": "import numpy as np\nout = combine_features(-1.5, np.array([4, -2, 6]), 0.25, np.array([-8, 12, 4]))\nassert isinstance(out, np.ndarray) and out.shape == (3,) and np.issubdtype(out.dtype, np.floating)\nassert np.allclose(out, [-8.0, 6.0, -8.0])\nassert np.allclose(combine_features(0.0, np.array([3, -5, 7]), 0.0, np.array([1, 2, 3])), [0.0, 0.0, 0.0])"
     }
     ```

3. **`ex-p03-02-coldstart-two-layer`** (`content/exercises/phase-03-06.json`, `lesson-p03-02`, `L5 COLD_START`):
   - **Lỗ hổng kép nghiêm trọng của `tc-1` + `tc-2` hiện tại**: `tc-1` dùng `X = np.ones((2, 3))`, `W1 = np.ones((4, 3))`, **`b1 = np.zeros(4)`**, `W2 = np.full((2, 4), 0.5)`, còn `tc-2` chỉ bắt `ValueError`. Hệ quả là không chỉ trả hằng số `[[7.0, 5.0], [7.0, 5.0]]` vượt `2/2`, mà **code quên hoàn toàn việc cộng `+ b1` ở tầng 1 (`H = X @ W1.T`) cũng vượt `2/2` (`100%`)**!
   - **Kiểm chứng toán học**: Với `X` shape `(3, 2)` gồm `[[1, -2], [0, 3], [-1, 1]]`, `W1 = [[2, 1], [-1, 3], [0.5, -0.5]]`, `b1 = [1.0, -2.0, 0.5]` ($\ne \mathbf{0}$):
     - $H = X W_1^T + b_1 = [[1.0, -9.0, 2.0], [4.0, 7.0, -1.0], [0.0, 2.0, -0.5]]$.
     - Với `W2 = [[1.0, 2.0, -1.0], [-2.0, 0.5, 3.0]]`, `b2 = [-0.5, 1.5]`:
       $Y = H W_2^T + b_2 = [[-19.5, 1.0], [18.5, -6.0], [4.0, 1.0]]$ (mọi phần tử là bội của `0.5`, chính xác tuyệt đối trong IEEE-754).
   - **Đặc tả `tc-3` (`HIDDEN`) đã kiểm chứng**:
     ```json
     {
       "id": "tc-3",
       "nameVi": "Tính đúng 2 tầng với b1 khác 0 và phân biệt từng mẫu bất đối xứng trong batch (3, 2) -> (3, 2)",
       "visibility": "HIDDEN",
       "testCode": "import numpy as np\nX = np.array([[1.0, -2.0], [0.0, 3.0], [-1.0, 1.0]])\nW1 = np.array([[2.0, 1.0], [-1.0, 3.0], [0.5, -0.5]])\nb1 = np.array([1.0, -2.0, 0.5])\nW2 = np.array([[1.0, 2.0, -1.0], [-2.0, 0.5, 3.0]])\nb2 = np.array([-0.5, 1.5])\nY = two_stage_affine(X, W1, b1, W2, b2)\nassert Y.shape == (3, 2) and np.allclose(Y, [[-19.5, 1.0], [18.5, -6.0], [4.0, 1.0]])"
     }
     ```

4. **`ex-p03-05-coldstart-multiclass-bayes`** (`content/exercises/phase-03-06.json`, `lesson-p03-05`, `L5 COLD_START`):
   - **Lỗ hổng kép của `tc-1` + `tc-2` hiện tại**: Ở `tc-1`, `priors = [0.2, 0.3, 0.5]` ngẫu nhiên có hậu nghiệm đúng bằng mảng đảo ngược `[0.5, 0.3, 0.2]`, còn `tc-2` chỉ kiểm tra `ValueError`. Do đó cả `return np.array([0.5, 0.3, 0.2])` lẫn lỗi đảo mảng `return p[::-1]` đều đạt `2/2`! Đồng thời chưa kiểm tra $K = 4$ có một lớp `likelihood == 0.0` hợp lệ và biên $K = 1$.
   - **Kiểm chứng toán học**: `priors = [0.1, 0.4, 0.3, 0.2]`, `likelihoods = [0.5, 0.25, 0.0, 0.25]` $\implies \text{unnorm} = [0.05, 0.10, 0.0, 0.05]$, $\text{evidence} = 0.20 \implies \text{posterior} = [0.25, 0.5, 0.0, 0.25]$; với $K = 1$: `priors = [1.0], likelihoods = [0.35]` $\implies [1.0]$.
   - **Đặc tả `tc-3` (`HIDDEN`) đã kiểm chứng**:
     ```json
     {
       "id": "tc-3",
       "nameVi": "Tính đúng hậu nghiệm 4 lớp có nhánh likelihood bằng 0 và trường hợp biên K = 1",
       "visibility": "HIDDEN",
       "testCode": "import numpy as np\nout4 = bayes_multiclass_posterior([0.1, 0.4, 0.3, 0.2], [0.5, 0.25, 0.0, 0.25])\nassert out4.shape == (4,) and np.allclose(out4, [0.25, 0.5, 0.0, 0.25])\nout1 = bayes_multiclass_posterior([1.0], [0.35])\nassert out1.shape == (1,) and np.allclose(out1, [1.0])"
     }
     ```

5. **`ex-p03-08-debug-gd-sign`** (`content/exercises/phase-03-06.json`, `lesson-p03-08`, `L4 DEBUG_REPAIR`):
   - **Lỗ hổng ba tầng của `tc-1` + `tc-2` hiện tại**: Nêu đích danh tại `PROFESSOR_FINAL_EXAM.md:69`. `tc-1` chạy 50 bước tới điểm bất động `3.0` (`minimize_quadratic(0.0, 0.2, 50)`), còn `tc-2` chỉ kiểm tra `ValueError` ở `lr = 1.5`. Do đó: (i) hàm giả `if lr >= 1.0: raise ValueError(); return 3.0`, (ii) code phớt lờ `w0` và `steps`, và (iii) code tính sai hằng số đạo hàm `4.0 * (w - 3.0)` thay vì `2.0 * (w - 3.0)` **đều vượt qua `2/2` (`100%`)**!
   - **Kiểm chứng toán học**:
     - `minimize_quadratic(10.0, 0.25, 2)`: bước 1: $w_1 = 10.0 - 0.25 \times 14.0 = 6.5$; bước 2: $w_2 = 6.5 - 0.25 \times 7.0 = 4.75$.
     - `minimize_quadratic(-5.0, 0.125, 1)`: $w_1 = -5.0 - 0.125 \times (-16.0) = -3.0$.
     - `minimize_quadratic(-2.0, 0.1, 0)`: `0` bước trả nguyên `-2.0`.
   - **Đặc tả `tc-3` (`HIDDEN`) đã kiểm chứng**:
     ```json
     {
       "id": "tc-3",
       "nameVi": "Đúng quỹ đạo cập nhật hữu hạn bước từ w0 dương/âm bất kỳ và giữ nguyên w0 khi steps = 0",
       "visibility": "HIDDEN",
       "testCode": "assert abs(minimize_quadratic(10.0, 0.25, 2) - 4.75) < 1e-9\nassert abs(minimize_quadratic(-5.0, 0.125, 1) - (-3.0)) < 1e-9\nassert abs(minimize_quadratic(-2.0, 0.1, 0) - (-2.0)) < 1e-9"
     }
     ```

*(Khuyến nghị bổ sung cho Builder: Ngoài việc thêm `tc-3` vào `testCases` của 5 bài tập trên, có thể bổ sung thêm 1 `negativeMutant` dạng trả hằng số vượt guard cho mỗi bài trong 5 bài này để khóa vĩnh viễn ngay trong `npm.cmd run verify:examples` — lưu ý giữ nguyên chữ ký `def ...` top-level hợp lệ theo `validate.mjs:841-855` và tuyệt đối không chạm vào `titleVi` để bảo toàn `EVIDENCE_INDEX.json`.)*

---

## Phần 2 — Nghiệm thu Chéo Cuối Cùng & Ký duyệt Học thuật (`FINAL ACADEMIC & PEDAGOGICAL SIGN-OFF`)

- **Thời điểm ký duyệt**: `2026-12-06T18:09:00+07:00`
- **Các bàn giao đã tái kiểm chứng độc lập trên đĩa & trình duyệt**:
  - Bàn giao triển khai gốc của `@builder` (board `#10`)
  - Bộ kiểm thử đối kháng đơn vị, Python/Pyodide harness & E2E của `@tester` (board `#12`: `tests/unit/swarm-ux-grader.test.ts`, `tests/e2e/swarm-retest.spec.ts`)
  - Biên bản học thử mô phỏng sinh viên năm 3 CNTT của `@user-learner` (board `#13`: `docs/v3/reviews/SWARM_LEARNER_VERIFICATION.md` cùng `8` ảnh chụp toàn cửa sổ đã kiểm tra tồn tại trên đĩa `> 5 KB`)

### 2.1. Bảng Đối chiếu Nghiệm thu Từng Hạng mục (`7/7 ĐẠT — VERIFIED`)

| # | Hạng mục kiểm định | Bằng chứng mã nguồn / dữ liệu trên đĩa | Bằng chứng kiểm thử tự động & học thử thực tế | Phán quyết |
|---|---|---|---|---|
| **1a** | **Bảng Retrieval `lesson-p07-08` trên Mobile `390x844`** | `src/components/MarkdownLesson.tsx:108-138`: thêm `scope="col"` và `min-w-[9.5rem] first:min-w-[7rem]` cho `<th>`/`<td>` trong `.table-scroll-container` (`w-full max-w-full overflow-x-auto`). | Cột 3 (*Ý nghĩa thực tế*) trên Mobile `390x844` mở rộng từ `62px` lên **`152px`** (`[112px, 186px, 152px, 152px]`), cuộn ngang nội bộ mượt, `0` lỗi KaTeX, **`0px` tràn ngang toàn trang** ở `1440x900`, `390x844`, `320x780` (`swarm-retest.spec.ts:24-79`, `SWARM_LEARNER_VERIFICATION.md:16`). | **VERIFIED_FIXED** |
| **1b** | **Inline code sạch ký tự `**` thô trên `lesson-eng-05`** | `content/lessons/track-b/lesson-eng-05.json:28,78`: tách cặp backtick code span và thẻ đậm `**...**` ngoài backtick trên cả **5 dòng** cột 1 (`given`, `with respect to`, `onto`, `subject to`, `up to`); khôi phục dấu tiếng Việt ở dòng `78`. | `0` thẻ `<code>` còn chứa `**` thô; giữ nguyên vẹn cột 3 (`nằm bên phải (|)`); sơ đồ SVG hiển thị đúng `"Mệnh đề Toán AI tiếng Anh"` (`swarm-ux-grader.test.ts:123-157`, `swarm-retest.spec.ts:80-116`). | **VERIFIED_FIXED** |
| **1c** | **Dấu tiếng Việt, khoảng cách nhãn cạnh & gợi ý cuộn trên Sơ đồ SVG Mermaid** | `src/lib/diagrams/vietnameseDiagramLabels.ts` (`515` dòng), `src/lib/diagrams/mermaidFlowchart.ts` (`[\p{L}\p{N}_.-]+`u, `charW=7.7`, `lineHeight=19`, giãn động khoảng cách liên tầng `Math.max(layerGap, labelSpan + 36)`), `src/components/MermaidDiagram.tsx:130-162` (`<title>` + gợi ý cuộn ngang). | Toàn bộ `42/42` sơ đồ bài học Core hiển thị đầy đủ tiếng Việt có dấu tự nhiên (kể cả `"co biên"` chuẩn thuật ngữ tại `lesson-dsa-05.json:26`), bảo toàn 100% định danh Python (`swapaxes(-2, -1)`, `pad_keep`, `in_deg`) và toàn bộ sơ đồ tiếng Anh trên `/resources`; **`0` va chạm nhãn cạnh – viền node**, **`0` chữ bị cắt**, có gợi ý `↔ Kéo ngang để xem trọn sơ đồ →` (`swarm-ux-grader.test.ts:160-259`, `swarm-retest.spec.ts:121-286`). | **VERIFIED_FIXED** |
| **1d** | **Tiêu đề bài tập/gợi ý L4–L5 sạch dấu backtick thô & bảo toàn `EVIDENCE_INDEX.json`** | `src/components/CodePlaygroundPanel.tsx:289-296,645-647`, `src/components/ExerciseCard.tsx:190`, `src/components/LessonDetailClient.tsx:588-595`: render `<MarkdownLesson inline />` cho tiêu đề `<h2>`, tiêu đề gợi ý `L1–L6` và banner bài ẩn Chế độ 2/3; lọc sạch `` ` `` khỏi `aria-label`; không chạm `titleVi` trong JSON. | `0` dấu `` ` `` thô trên mọi tiêu đề `h2`/`h3`, `aria-label`, banner Chế độ 2/3 và tiêu đề gợi ý `Mức 1..5`; `node scripts/validate-content/validate.mjs` đạt `exit 0` (`EVIDENCE_INDEX.json` khớp 100%) (`swarm-ux-grader.test.ts:261-327`, `swarm-retest.spec.ts:288-363`). | **VERIFIED_FIXED** |
| **1e** | **Việt hóa khóa JSON, bảng Giai thừa $2\times 2$ & làm sạch `\f` trên `/projects/proj-research-ext`** | `src/components/ProjectStudioClient.tsx:69-89,451-620,705`: Việt hóa đủ 13 trường `researchBlueprints` (kèm phụ đề nghiêng `titleEn`), thêm bảng tóm tắt **Khung Thực nghiệm Giai thừa 2×2** + công bố giới hạn `3×8×8` ngay tại Tab 1, và làm sạch `\x0cactorial_2x2` thành `` `factorial_2x2` `` ở Tab 3. | `0` khóa camelCase thô trên Tab 1; bảng giai thừa $2\times 2$ rõ ràng, không tràn ngang ở cả `1440x900` và `390x844`; Tab 3 hiển thị sạch `factorial_2x2` không còn ký tự form-feed `\x0c` hay dấu gạch chéo thừa (`swarm-ux-grader.test.ts:400-470`, `swarm-retest.spec.ts:404-483`). | **VERIFIED_FIXED** |
| **1f** | **Tính minh bạch `hasRevealedExplanation` khi `hasVariantExercise === false`** | `src/components/ExerciseCard.tsx:82-98,252-277`: tự động suy diễn `resolvedHasVariantExercise` từ `getLessonVariantsMap(exercise.lessonId)` khi prop không truyền, cảnh báo trước ngay trên nút mở giải thích và nêu rõ trạng thái `MASTERED` tạm khóa (vẫn mở khóa bài kế tiếp) sau khi mở giải thích trên `113/125` bài chưa có biến thể. | Tương thích ngược 100% với `m6-aud-remediation.spec.ts` (`PASS`), đồng thời kiểm chứng cả nhánh `lesson-p05-05` (`hasVariantExercise === false`) lẫn `lesson-p01-01` (`hasVariantExercise === true`) trên unit test và trình duyệt thật (`swarm-ux-grader.test.ts:329-397`, `swarm-retest.spec.ts:364-394`). | **VERIFIED_FIXED** |
| **2** | **Gia cố `tc-3` (`HIDDEN`) + `negativeMutant` cho 5 bài tập biên rủi ro cao nhất** | `content/exercises/phase-00-02.json` (`ex-p02-03-coldstart-parse-reqs`) & `content/exercises/phase-03-06.json` (`ex-p03-01-linear-combo`, `ex-p03-02-coldstart-two-layer`, `ex-p03-05-coldstart-multiclass-bayes`, `ex-p03-08-debug-gd-sign`): cả 5 bài đều nâng lên `3` test cases (`tc-3` `HIDDEN`) và `2` `negativeMutants` mỗi bài (`0` trùng lặp). | Tại thời điểm chốt vòng Swarm, bài tập `<= 2` test cases giảm từ `70` xuống `65` (`154/219` `3+` TC) và `negativeMutants` tăng từ `337` lên `342/342` *(và sau vòng `/boost` nâng thêm 6 bài kế tiếp, trạng thái cuối toàn kho đạt **`160/219` bài `3+` TC, `59/219` bài `2` TC trên `40` bài học, `348/348` `negativeMutants`**, giúp nâng thêm 4 bài lên **`64 APPROVED / 61 APPROVED_WITH_MINOR_FIXES`**)*; cả 10 mutant đối kháng (trả hằng số, quên `+ b1`, `p[::-1]`, sai hệ số đạo hàm `4.0`) đều bị **`tc-3` bắt trượt chính xác** trên cả `.venv` và Pyodide trình duyệt (`swarm-ux-grader.test.ts:472-695`, `swarm-retest.spec.ts:486-703`, `SWARM_LEARNER_VERIFICATION.md:21`). | **VERIFIED_FIXED** |

### 2.2. Tổng hợp Số liệu Kiểm định & Kỷ luật An toàn Kho Mã

1. **Toàn bộ cổng kiểm tra kỹ thuật & hồi quy đạt `EXIT_CODE = 0`**:
   - `node scripts/validate-content/validate.mjs`: **`PASS`** (`125/125` bài học, `317` bài tập, `14/14` đề đánh giá, `153` thuật ngữ, `14` bài đọc tiếng Anh, `9/9` dự án Studio, `45` nguồn chuẩn, `22` tuần `<= 420p/tuần`).
   - `npm.cmd run typecheck` & `npm.cmd run lint`: **`exit 0`** (`0` lỗi/cảnh báo).
   - `npm.cmd run verify:examples`: **`exit 0`** (`219/219` bài tập code PASS lời giải chuẩn, chặn `219` rỗng + `219` starter + `342/342` `negativeMutants` tại mốc chốt Swarm; **`348/348` `negativeMutants`** ở cổng đóng băng cuối sau `/boost`).
   - `npm.cmd run test:unit`: **`exit 0`** (`14/14` tệp, `80/80` ca Vitest PASS tại mốc chốt Swarm nhờ bổ sung `tests/unit/swarm-ux-grader.test.ts` gồm `8` ca; tăng lên **`85/85` ca trên `14/14` tệp** ở cổng đóng băng cuối sau `/boost`).
   - `npx.cmd playwright test`: **`exit 0`** trên `swarm-retest.spec.ts` (**`10/10` ca PASS** ở Desktop `1440x900`, Mobile `390x844` & Pyodide thực tế); ở cổng đóng băng cuối toàn kho đạt **`38/38` ca Chromium E2E PASS trên `13` tệp `.spec.ts`** (`final_audit_verify_all.log`).
   - Production build sạch & server đang chạy ổn định tại `http://127.0.0.1:3000/dashboard` (**`HTTP 200`, `38,040` bytes**).
2. **Tuân thủ tuyệt đối quy tắc trung thực & vệ sinh kho mã**:
   - `0` tệp trong `content/**/*.json`, `tests/unit/swarm-ux-grader.test.ts`, `tests/e2e/swarm-retest.spec.ts`, hoặc `docs/v3/reviews/SWARM_*.md` mạo nhận kiểm duyệt bởi con người.
   - Không có bất kỳ thao tác `git reset`, `stash`, `commit`, hay `push` nào; thư mục gốc `e:\AI_Forge` hoàn toàn sạch sẽ (`0` tệp nháp/tạm); phân vùng sở hữu tệp của cả 4 thành viên (`@professor`, `@builder`, `@tester`, `@user-learner`) được giữ nghiêm ngặt.

### 2.3. Các Giới hạn Mở Còn lại Được Công bố Trung thực (Đồng bộ Trạng thái Cuối Sau `/boost` & `/run-workflow`)
- **Phạm vi bài tập 2-TC & biến thể còn lại**: Sau khi vòng `/swarm` nâng 5 bài và vòng `/boost` nâng tiếp 6 bài lên `3` test cases, trạng thái cuối toàn kho là **`64 APPROVED / 61 APPROVED_WITH_MINOR_FIXES`** (`TB 96.36/100`), **`160/219` bài tập code có `3+` test cases**, còn **`59/219` bài tập code dùng `2` test cases trên `40` bài học** (kèm **`348/348` `negativeMutants`**) và **`113/125` bài học chưa có bài tập biến thể** khôi phục `MASTERED` (giao diện đã thông báo trước & sau minh bạch 100%).
- **Giới hạn môi trường & mô phỏng**: `.venv` hiện dùng `torch 2.15.0+cpu` (`CUDA=False`), nguyên văn đặc tả V3 Mục 6.2/6.3/6.5 không có trong kho mã (`BLOCKED`, Gate A = `PARTIAL`), và mọi phiên học thử/phản biện trong chiến dịch này là mô phỏng AI (`AI-simulated`, `0 HUMAN_REVIEWED`), chờ **Chủ dự án nghiệm thu con người thật tại Gate F (`PENDING_HUMAN_ACCEPTANCE`)**.

**PHÁN QUYẾT KÝ DUYỆT CUỐI CÙNG CỦA `@professor`**: **ĐẠT TOÀN BỘ TIÊU CHÍ NGHIỆM THU CỦA VÒNG SWARM (`ALL 6 UX/PEDAGOGICAL FRICTION ITEMS + TOP 5 TC-3 EXERCISES VERIFIED WITH HARD EVIDENCE`) — BÀN GIAO CHO ĐIỀU PHỐI VIÊN (`@coordinator`).**

