# ĐẶC TẢ YÊU CẦU CHỈNH SỬA HỌC THUẬT & SƯ PHẠM CHO GIAI ĐOẠN 3 (`PROFESSOR_REVISION_REQUESTS.md`)

- **Cơ quan ban hành**: `professor` (`AGENT 5 — INDEPENDENT PROFESSOR`, Hội đồng Kiểm định Học thuật Độc lập)
- **Thời điểm ban hành**: `2026-12-05T21:14:00+07:00`
- **Người nhận thực thi chính ở Phase 3**: `@builder` (kiểm chứng độc lập bởi `@tester` và chạy thử trải nghiệm thực tế bởi `@user-learner`, trước khi trình lại `@professor` nghiệm thu Gate 3 / Phase 4)
- **Phạm vi bắt buộc**: Khắc phục triệt để **27 vấn đề học thuật hệ thống (`V3-ACAD-001`..`V3-ACAD-027`: `6 CRITICAL`, `17 HIGH`, `4 MEDIUM`)** và các yêu cầu chỉnh sửa cụ thể trên **`125/125` bài học Core** (`2 REJECTED`, `102 MAJOR_REVISION_REQUIRED`, `21 APPROVED_WITH_MINOR_FIXES`, `0 APPROVED`, `0 UNREVIEWED`).
- **Quy tắc bất khả xâm phạm khi sửa ở Phase 3**:
  1. Không làm hỏng 8 tệp uncommitted UX đang có trên nhánh `codex/ai-forge-workspace-ux` (phối hợp qua `@coordinator` trước khi đụng vào `LessonDetailClient.tsx`, `CodePlaygroundPanel.tsx`, v.v.).
  2. Mọi bài học sửa xong tối đa giữ nhãn `AI_TECHNICALLY_REVIEWED` hoặc `VIETNAMESE_AUTHORED` trung thực — **TUYỆT ĐỐI KHÔNG gắn `HUMAN_REVIEWED`**.
  3. Mọi `runnableCodeExample`, `referenceSolution`, `testCases` và `negativeMutants` phải thực thi PASS 100% (`exit 0`) trên môi trường `.venv` có đủ gói (`numpy`, `pandas`, `scikit-learn`, `torch`, `faiss-cpu`, `fastapi`).

---

## PHẦN I — CÁC YÊU CẦU CHỈNH SỬA HỆ THỐNG, BỘ CHẤM BÀI, ĐỒ THỊ DAG & LỊCH HỌC (THEO MỨC ĐỘ ƯU TIÊN P0 -> P2)

### Nhóm P0 — Chặn Nghiệm thu Tuyệt đối (`CRITICAL` — Bắt buộc giải quyết đầu tiên)

#### `V3-ACAD-001` · [CRITICAL] · `A_SCIENTIFIC_CORRECTNESS` — Sai lệch bản chất thước đo trong lesson-p04-01 (pipe.score() trả về Accuracy nhưng in nhãn 'Test F1 ready:'), sai kết quả dự đoán mẫu ở lesson-p04-04 ([0] vs [1]), và expectedOutput không tất định ở 3 bài Phase 4
- **Tệp liên quan**: `content/lessons/phase-04/lesson-p04-01.json`, `content/lessons/phase-04/lesson-p04-04.json`, `content/lessons/phase-04/lesson-p04-09.json`, `content/lessons/phase-04/lesson-p04-10.json`
- **Bằng chứng lỗi**: (1) Trong content/lessons/phase-04/lesson-p04-01.json (dòng 35-41), cross_val_score dùng scoring='f1' nhưng dòng cuối gọi pipe.score(X_test, y_test) vốn gọi LogisticRegression.score() trả về Mean Accuracy (scikit-learn ClassifierMixin.score) trên dữ liệu mất cân bằng weights=[0.8, 0.2] rồi in thành 'Test F1 ready:'. (2) Trong lesson-p04-04.json (dòng 36-41), với y_train=[0,1,0,1] có cả 2 mẫu lớp 0 thuộc city='HN' và cả 2 mẫu lớp 1 thuộc HCM/DN (age>=30), hệ số tự do b > 0 khiến df_test={'age':[NaN],'city':['CanTho']} (sau chuẩn hóa z_age=0, OHE=[0,0,0]) thực tế dự đoán ra [1] chứ không phải [0] như expectedOutput ghi nhận; đồng thời code thiếu SimpleImputer ở nhánh 'cat' so với định nghĩa dòng 30. (3) lesson-p04-01.json:41, lesson-p04-09.json:41 và lesson-p04-10.json:41 để chuỗi khoảng ước lượng '<~0.75-0.85...>' thay vì kết quả tất định.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Sửa lesson-p04-01 sang f1_score(y_test, pipe.predict(X_test)) (hoặc in đối sánh rõ cả Test Accuracy vs Test F1), đồng bộ nhánh 'cat' + sửa đúng expectedOutput=[1] (kèm giải thích toán học vì sao z=0, OHE=[0,0,0] rơi vào dấu của hệ số chặn b) ở lesson-p04-04, và cập nhật expectedOutput tất định chính xác từ môi trường thực thi scikit-learn chuẩn cho cả 4 bài Phase 4.

#### `V3-ACAD-002` · [CRITICAL] · `C_ASSESSMENT_VALIDITY` — Lỗ hổng mở khóa toàn bộ DAG tiên quyết chỉ bằng nút 'Đánh dấu đã đọc' và xóa dấu vết mở đáp án L6 khi tải lại trang
- **Tệp liên quan**: `src/lib/curriculum/prerequisites.ts`, `src/lib/assessments/mastery.ts`, `src/components/CodePlaygroundPanel.tsx`
- **Bằng chứng lỗi**: (1) src/lib/curriculum/prerequisites.ts:151-153 đưa mọi bài có lesson.completedReading === true vào availableEvidence -> completedRefIds (dòng 188-197), cho phép người học bấm 'Đánh dấu đã đọc' qua 100% bài học để mở khóa Project và Cổng Mastery mà không cần giải một bài tập nào. (2) src/components/CodePlaygroundPanel.tsx:59-61 chỉ lưu hintState (usedSolutionReveal) trong React useState tạm thời; nếu người học mở L6 xem lời giải tham khảo, copy code, tải lại trang rồi dán vào bấm Chạy code, bản ghi CodingAttempt mới có usedSolutionReveal=false và computeLessonMasteryState (mastery.ts:223-227) cấp ngay trạng thái MASTERED.
- **Yêu cầu sửa bắt buộc cho `@builder`**: (1) Tách bạch trạng thái 'đã đọc' (LEARNING) khỏi điều kiện hoàn thành bài học để mở khóa cổng Mastery/Project (yêu cầu đạt thực hành độc lập tối thiểu trên bài tập bắt buộc của bài học). (2) Lưu bền vững lịch sử mở gợi ý L1-L6/đáp án theo từng exerciseId trong IndexedDB; một khi đã mở L6 cho một bài tập, không cho phép bài tập đó tự xóa cờ usedSolutionReveal chỉ bằng tải lại trang mà phải hoàn thành bài biến thể (variant/transfer) hoặc chế độ làm lại sạch không gợi ý sau khoảng trễ.

#### `V3-ACAD-003` · [CRITICAL] · `B_PEDAGOGICAL_QUALITY` — Hỏng thang gợi ý L1-L6 trên diện rộng: 19 bài dính cụm vô nghĩa 'biểu thức tương ứng', 18 gợi ý L5 chứa lỗi cú pháp Python/SQL ('+ =', '- =', '> =', thiếu ')') hoặc IndentationError, 1 gợi ý L6 crash trên Pyodide (ex-p11-04-fill-seed), 54 gợi ý văn mẫu rập khuôn, và hàng loạt gợi ý L1-L4 lộ code (AUD-11)
- **Tệp liên quan**: `content/exercises/phase-00-02.json`, `content/exercises/phase-01-vertical.json`, `content/exercises/phase-03-06.json`, `content/exercises/phase-07-11-tracks.json`, `scripts/validate-content/validate.mjs`
- **Bằng chứng lỗi**: Kiểm tra tự động toàn bộ 258 bài tập phát hiện: (1) 19 bài ở phase-00-02.json và phase-01-vertical.json bị script regex cũ thay thế ký hiệu code bằng chuỗi 'biểu thức tương ứng' lặp đi lặp lại tạo câu vô nghĩa (ví dụ ex-p01-01-debug-alias:242: 'Dùng biểu thức tương ứng (hoặc biểu thức tương ứng) tạo đối tượng biểu thức tương ứng mới...'). (2) 54 gợi ý L4/L5 chép chung văn mẫu tổng quát không gắn với bài toán. (3) 19 bài FILL_BLANK có gợi ý L5 chứa nhiều dấu '___' hơn cả starterCode ban đầu (như ex-p04-02-fill-gd starter 2 chỗ trống -> L5 12 chỗ trống). (4) 19 gợi ý L1-L4 vẫn lộ nguyên văn biểu thức Python của đáp án (ví dụ ex-p01-04-zip-enumerate L2/L4, ex-p01-07-dict-key-tuple L4, ex-p01-08-set-diff L4, ex-p01-13-counter-stdlib L4). Bổ sung từ kiểm toán 100% ở Giai đoạn 2: (5) 11 bài có gợi ý L5 tách toán tử gán thành '+ = ___', '- = ___', '> = ___' (ex-p01-16-cli-checkpoint-core, ex-p02-09-sqlite-query, ex-p03-07-finite-diff, ex-p04-02-fill-gd, ex-p04-07-early-stopping, ex-p05-01-debug-zero-grad, ex-p06-08-cm-ece, ex-p08-02-debug-chunk-loop, ex-p11-03-debug-split-audit, ex-dsa-02-coldstart-max-subarray-k, ex-dsa-09-debug-kahn-dir) và 8 bài thiếu dấu ngoặc đóng ')' ở L5 (ex-p05-05, p05-10, p06-02, p06-05, p06-06, p06-09, p07-06, dsa-06) gây SyntaxError trực tiếp; (6) ex-p11-04-fill-seed có lời giải L6 gọi 'import torch' trên PYODIDE_BROWSER gây ModuleNotFoundError và sai chữ ký hàm.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Biên soạn lại toàn bộ các gợi ý bị hỏng/rập khuôn/lộ code theo đúng thang sư phạm 6 bậc tự nhiên bằng tiếng Việt dễ hiểu (L1 làm rõ yêu cầu -> L2 nhắc khái niệm/C++ bridge -> L3 chiến lược giải -> L4 giả mã tư duy không lộ cú pháp đáp án -> L5 khung gợi ý sát hơn starterCode mà không lộ dòng lệnh chốt -> L6 lời giải đối chiếu), đồng thời siết chặt bộ kiểm tra validate.mjs chặn cụm 'biểu thức tương ứng' và kiểm tra độ hữu ích L5 so với starterCode.

#### `V3-ACAD-017` · [CRITICAL] · `C_ASSESSMENT_VALIDITY` — 14 Negative Mutants giả ('Fake Negative Mutants') đặt sai tên hàm/lớp hoặc thiếu định nghĩa phụ trợ nên chết vì NameError thay vì kiểm chứng bộ test
- **Tệp liên quan**: `content/exercises/phase-00-02.json`, `content/exercises/phase-07-11-tracks.json`, `scripts/validate-content/validate.mjs`
- **Bằng chứng lỗi**: Phân tích AST toàn bộ kho bài tập phát hiện 9 negativeMutants trong phase-00-02.json đặt sai tên hàm/class so với starterCode/referenceSolution: create_zero_matrix thay vì make_grid (ex-p01-06:380), filter_and_sort thay vì top_passed_names (ex-p01-10:906), validate_splits thay vì validate_split_ratios (ex-p01-12:1174), MetricBuffer thay vì MetricsHistory (ex-p01-14:1375), summarize_study_log thay vì tally_study_logs (ex-p01-16:1711), cosine_similarity thay vì cosine_sim (ex-p02-05:2352), best_epoch thay vì best_checkpoint_epoch (ex-p02-07:2602), và cả 2 mutants safe_standardize thay vì scale_features (ex-p02-08:2727-2728), cùng 5 bài ở phase-07-11-tracks.json thiếu lớp ListNode/TreeNode khi chạy độc lập. Việc trượt vì NameError đã che giấu trực tiếp các lỗ hổng test case nghiêm trọng (như ex-p01-12 bỏ lọt tỷ lệ âm có tổng bằng 1.0).
- **Yêu cầu sửa bắt buộc cho `@builder`**: Đồng bộ chính xác tên hàm/lớp của mọi negativeMutants khớp 100% starterCode/referenceSolution, bổ sung kiểm tra AST trong validate.mjs buộc mọi negativeMutant phải định nghĩa đúng tập ký hiệu mục tiêu và thất bại vì AssertionError (sai kết quả nghiệp vụ) chứ không phải NameError hay SyntaxError.

#### `V3-ACAD-018` · [CRITICAL] · `C_ASSESSMENT_VALIDITY` — Điểm mù toán học & thuật toán trong bộ test bài tập và Cổng Mastery cho phép công thức sai bản chất, trả hằng số hoặc O(N^2) đạt 100% điểm
- **Tệp liên quan**: `content/exercises/phase-00-02.json`, `content/exercises/phase-03-06.json`, `content/exercises/phase-07-11-tracks.json`, `content/assessments/phase-03-06.json`, `content/assessments/phase-07-11-tracks.json`, `content/english/readings.json`
- **Bằng chứng lỗi**: (1) ex-p03-03-debug-cosine-zero và câu thi Cổng Mastery p03-q7 chỉ test cos in {+1, 0, -1}, nên hàm sai 'np.sign(np.dot(a,b))' (bỏ qua chuẩn L2) PASS 100%; ex-p02-05-numpy-cosine chỉ test vector trên trục tọa độ nên chuẩn L1 PASS 100%. (2) ex-p04-08-pr-metrics có FP==FN và ex-p08-05-coldstart-mrr-faith có mrr==faithfulness=0.75, nên tráo ngược hai chỉ số vẫn PASS 100%. (3) ex-p06-10-predict-fn PASS hàm giả không gọi model; ex-p09-04 và ex-p09-06 chỉ check shape nên 'torch.zeros' PASS 100%; ex-p09-07-debug-lora-freeze PASS cả khi khởi tạo A=0, B=0 (chết hoàn toàn gradient LoRA!). (4) ex-p01-12 bỏ lọt nghiệm âm (1.2, -0.1, -0.1); ex-p01-16 test ẩn đòi kẹp remaining>=0 không nêu trong đề; ex-p02-04 referenceSolution quên kiểm tra isinstance(seed, int); ex-p10-02 & p11-04 truyền sẵn mảng đã sort; ex-p11-02 bị nhiễu biến; ex-p11-05 không check giá trị CI; câu thi p09-q6 lệch tên hàm causal_attention_scores vs causal_attention_weights; câu thi p10-q6 thiếu ca 1 mask rỗng. (5) 10/10 bài DSA chỉ chạy N <= 8 (vét cạn O(N^2) PASS hết); 14/14 bài readings.json lặp cố định đáp án tuần lẻ (0,2), tuần chẵn (3,1).
- **Yêu cầu sửa bắt buộc cho `@builder`**: Bổ sung test cases đối xứng bị phá vỡ (asymmetric / non-axis / unsorted / unconfounded / numerical value assertions / backward gradient checks / N >= 10^4 cho DSA), đồng bộ tên hàm ở p09-q6, ghi rõ đặc tả kẹp 0 ở ex-p01-16, sửa referenceSolution của ex-p02-04, và xáo trộn ngẫu nhiên vị trí đáp án đúng trong readings.json.

#### `V3-ACAD-019` · [CRITICAL] · `B_PEDAGOGICAL_QUALITY` — Bài học File I/O lesson-p01-11 bị cắt cụt không có nổi một lệnh 'with open(...)', thiếu kế thừa super().__init__() ở lesson-p01-14 và bỏ sót nhiều mục tiêu cam kết trong Phase 1 Python Recovery
- **Tệp liên quan**: `content/lessons/phase-00/lesson-p00-01.json`, `content/lessons/phase-01/`
- **Bằng chứng lỗi**: (1) lesson-p01-11 ('Đọc/ghi tệp với with open, pathlib & JSON', 78 từ) hoàn toàn KHÔNG có bất kỳ câu lệnh 'with open(...)' hay đọc/ghi tệp nào trong cả bài giảng, ví dụ lẫn 2 bài tập, đẩy sinh viên vào mini-p01-cli-tracker mà chưa từng thấy cú pháp mở tệp. (2) lesson-p01-14 (81 từ) ghi trong careerRelevanceVi rằng 'super().__init__()' là bắt buộc cho PyTorch nn.Module nhưng không dạy một chữ nào về kế thừa lớp hay super().__init__(), cũng không có bài tập nào kiểm tra @dataclass. (3) lesson-p01-09 thiếu phân biệt sửa tại chỗ (v.append) vs gán lại nhãn (v = []) trong Call-by-Sharing dễ làm sinh viên C++ lầm với T&, và bỏ quên hoàn toàn phần dạy type hints đã hứa ở mục tiêu 4. (4) lesson-p01-04 thiếu while/break/continue; p01-10 thiếu code LEGB/closure và bài tập Dict Comprehension; p01-12 thiếu EAFP vs LBYL và khối else/finally; p01-16 dạy viết pytest/assert nhưng không có bài tập nào yêu cầu người học viết assert; p00-01 nói '//' giống '/' của int C++ sai trên số âm.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Bổ sung trọn vẹn các nội dung và bài tập thực hành bị khuyết trong Batch 01-02 (đặc biệt khối with open(..., encoding='utf-8') thực thi trên /tmp Pyodide ở p01-11, kế thừa lớp & super().__init__() + bài tập @dataclass ở p01-14, đối chiếu rebinding vs mutation + type hints ở p01-09, code LEGB & Dict Comprehension ở p01-10, while/break/continue ở p01-04, EAFP/LBYL ở p01-12, và bài tập tự viết assert ở p01-16).

### Nhóm P1 — Cốt lõi Học thuật, Sư phạm, Chấm điểm & Lịch trình (`HIGH`)

#### `V3-ACAD-004` · [HIGH] · `B_PEDAGOGICAL_QUALITY` — 10/125 bài học Core là nhánh cụt không được yêu cầu bởi Cổng Mastery hoặc Mini-Project của chính Phase đó dù đề thi vẫn kiểm tra
- **Tệp liên quan**: `content/curriculum/CURRICULUM_GRAPH.json`
- **Bằng chứng lỗi**: Phân tích tổ tiên (ancestors) trên đồ thị CURRICULUM_GRAPH.json cho thấy 10 bài học không nằm trên đường tiên quyết dẫn tới cổng assess-*-mastery của Phase tương ứng: lesson-p01-05 (Strings), lesson-p01-07 (Tuples), lesson-p02-07 (Matplotlib), lesson-p02-08 (Làm sạch dữ liệu & Scaling — thậm chí không phải tiên quyết của mini-p02-data-cleaner!), lesson-p03-03 (Dot Product & Cosine), lesson-p03-04 (Rank & SVD), lesson-p04-05 (K-Means & PCA), lesson-p07-06 (Milvus), lesson-p08-05 (Đánh giá RAG), và lesson-dsa-09 (Topo Sort & Dijkstra) — mặc dù đề thi Mastery hỏi trực tiếp Cosine/L2/SVD (p03-q1..q3, q7), PCA (p04-q1), Milvus (p07-q2), RAG Faithfulness (p08-q2) và Topo/Dijkstra (dsa-q2, dsa-q5).
- **Yêu cầu sửa bắt buộc cho `@builder`**: Nối đầy đủ các cạnh tiên quyết còn thiếu trong CURRICULUM_GRAPH.json (và đồng bộ trường prerequisites trong từng file bài học/project/assessment) sao cho mọi bài học cốt lõi của một Phase đều hội tụ hợp lý về Mini-Project/Portfolio Project hoặc Cổng Mastery của Phase đó mà vẫn bảo toàn tính phi chu trình (DAG) và thứ tự lịch tuần.

#### `V3-ACAD-005` · [HIGH] · `B_PEDAGOGICAL_QUALITY` — Nghịch lý tiên quyết Phase 0: Làm xong Chẩn đoán đầu vào (/onboarding) trước lesson-p00-01 vẫn bị hệ thống coi là chưa hoàn thành bài chẩn đoán
- **Tệp liên quan**: `content/curriculum/CURRICULUM_GRAPH.json`, `src/lib/curriculum/prerequisites.ts`, `src/app/onboarding/page.tsx`, `docs/research/CURRICULUM_SPEC.md`
- **Bằng chứng lỗi**: CURRICULUM_SPEC.md:46 nêu 'Bài chẩn đoán có thể làm ngay' và /onboarding cho phép nộp assess-diag-00 ngay lập tức. Nhưng CURRICULUM_GRAPH.json:2802-2804 đặt prerequisites của assess-diag-00 là ['lesson-p00-01']. Trong resolveCurriculumProgress (src/lib/curriculum/prerequisites.ts:188-197), vì lesson-p00-01 chưa nằm trong completedRefIds nên assess-diag-00 bị chặn không vào completedRefIds, khiến sinh viên vừa làm xong chẩn đoán chuyển sang lesson-p01-01 lại thấy cảnh báo thiếu 'Bài chẩn đoán đầu vào (Diagnostic)'.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Chỉnh lại quan hệ tiên quyết ở Phase 0 (ví dụ để assess-diag-00 không bị chặn ngầm bởi lesson-p00-01 trong completedRefIds hoặc yêu cầu rõ ràng cả định hướng lesson-p00-01 với thông báo minh bạch) để trải nghiệm ngày đầu của người học nhất quán 100% giữa /onboarding, nút Học tiếp và /learn/lesson-p01-01.

#### `V3-ACAD-006` · [HIGH] · `C_ASSESSMENT_VALIDITY` — Hàm chấm tự luận validateRubricSelfReview bị lách dễ dàng bằng cách lặp lại từ khóa trong chính câu hỏi (kể cả viết sai ngược bản chất) và lệch ngôn ngữ ở eng-q5
- **Tệp liên quan**: `src/lib/assessments/mastery.ts`, `content/assessments/ASSESSMENTS.json`, `content/assessments/phase-03-06.json`, `content/assessments/phase-07-11-tracks.json`
- **Bằng chứng lỗi**: src/lib/assessments/mastery.ts:78-105 gộp luôn question.promptMarkdownVi vào referenceTexts và chấm ĐÚNG nếu khớp >= 2 từ miền hoặc 1 từ trong backtick kèm từ nối ('vì', 'nên'...). Người học chỉ cần chép lại các từ/ký hiệu có sẵn trong đề bài kèm câu khẳng định sai ngược hoàn toàn bản chất khoa học vẫn đạt điểm tối đa (~14-20% tổng điểm cổng Mastery). Ngoài ra câu eng-q5 (phase-07-11-tracks.json:747-756) yêu cầu viết bằng tiếng Anh nhưng REASONING_MARKERS chỉ kiểm tra từ nối tiếng Việt.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Loại bỏ hoàn toàn promptMarkdownVi khỏi tập từ khóa chấm điểm; yêu cầu khớp đồng thời các khái niệm cốt lõi riêng biệt thuộc từng ý trong rubricChecklistVi (tách nhóm khái niệm bắt buộc cho mỗi luận điểm), kiểm tra các mẫu phủ định sai phổ biến (anti-misconception patterns), và bổ sung bộ từ nối/khái niệm tiếng Anh cho câu tự luận tiếng Anh eng-q5.

#### `V3-ACAD-007` · [HIGH] · `C_ASSESSMENT_VALIDITY` — Bài tập MCQ và PREDICT_OUTPUT cho phép đoán mò bấm thử liên tiếp 4 đáp án mà vẫn được công nhận 'Tự giải độc lập'
- **Tệp liên quan**: `src/components/ExerciseCard.tsx`, `src/lib/assessments/mastery.ts`
- **Bằng chứng lỗi**: Trong src/components/ExerciseCard.tsx:68-90, mỗi lần bấm 'Kiểm tra dự đoán' không bị giới hạn và chỉ gán usedSolutionReveal = hasRevealedExplanation. Người học có thể bấm thử lần lượt phương án 1 (sai) -> 2 (sai) -> 3 (đúng) mà không mở giải thích, hệ thống vẫn lưu passed=true, usedSolutionReveal=false và tuyên bố 'Chính xác! Đã ghi nhận thực hành độc lập.', làm mất tác dụng rèn tự trace code không cần AI của toàn bộ 31 bài PREDICT_OUTPUT và 63 bài MCQ.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Theo dõi số lần nộp sai của MCQ/PREDICT_OUTPUT (lưu bền vững trong IndexedDB); nếu người học chọn sai ở lần đầu trên câu trắc nghiệm 4 lựa chọn, yêu cầu giải thích/làm câu biến thể hoặc không cấp tín chỉ 'giải độc lập ngay lần đầu' bằng cách bấm dò từng nút radio.

#### `V3-ACAD-008` · [HIGH] · `C_ASSESSMENT_VALIDITY` — Lỗ hổng chấm đậu SQL Injection f-string ở CẢ bài tập ex-p02-09-sqlite-query LẪN câu thi Cổng Mastery p02-q6
- **Tệp liên quan**: `content/assessments/ASSESSMENTS.json`, `content/exercises/phase-00-02.json`
- **Bằng chứng lỗi**: Trong content/assessments/ASSESSMENTS.json:532-554, đề bài p02-q6 yêu cầu dùng sqlite3 tham số '?' thay cho f-string của starterCode. Tuy nhiên cả hai test p02-s1 và p02-s2 chỉ truyền số thực 0.8 và 0.9 vào sqlite3.Connection thật mà không kiểm tra xem người học có thực sự truyền tham số qua dấu '?' hay vẫn giữ f"SELECT id FROM items WHERE score >= {min_score} ORDER BY id ASC". Kiểm toán Giai đoạn 2 xác nhận bài tập ex-p02-09-sqlite-query (phase-00-02.json:2790-2856) cũng mắc lỗi hệt như p02-q6: chỉ truyền số thực 0.8, 0.95 mà không kiểm tra placeholder '?' hay conn.set_trace_callback.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Bổ sung test case kiểm tra hợp đồng tham số hóa (ví dụ bọc/kiểm tra đối tượng connection/trace callback của sqlite3 set_trace_callback hoặc kiểm tra AST/tham số truyền vào conn.execute phải chứa placeholder '?' và tuple tham số riêng biệt).

#### `V3-ACAD-009` · [HIGH] · `C_ASSESSMENT_VALIDITY` — Biên lai bài tập cục bộ không kiểm tra khớp mã băm với code đang mở, script verify:exercise gọi nhầm python toàn cục, và ProjectStudioClient chấp nhận chuỗi giả 'Ran 1 test OK'
- **Tệp liên quan**: `src/components/CodePlaygroundPanel.tsx`, `src/lib/code-runner/localReceipt.ts`, `scripts/verify-exercise/verify.mjs`, `src/components/ProjectStudioClient.tsx`
- **Bằng chứng lỗi**: (1) CodePlaygroundPanel.tsx:151-196 gọi verifyLocalExerciseReceipt nhưng không so sánh parsed.codeSha256Prefix với sha256Hex(code) trong trình soạn thảo. (2) scripts/verify-exercise/verify.mjs:106 dùng process.env.AIFORGE_PYTHON || 'python' thay vì ưu tiên .venv\Scripts\python.exe trên Windows 11. (3) ProjectStudioClient.tsx:159-167 chỉ kiểm tra regex /Ran\s+(\d+)\s+tests?/i và /\bOK\b/ (gõ 'Ran 1 test OK' là qua cổng nghiệm thu mọi Portfolio Project) và việc mở khóa Reference Code (dòng 739) không được ghi nhận vào lịch sử.
- **Yêu cầu sửa bắt buộc cho `@builder`**: (1) Bắt buộc đối chiếu codeSha256Prefix trong biên lai khớp với code hiện tại trong editor trước khi ghi nhận hoàn thành. (2) Cập nhật verify.mjs tự động phát hiện .venv\Scripts\python.exe trên Windows trước khi fallback sang python. (3) Bổ sung cơ chế biên lai xác thực cho Project Studio (verify:project) và lưu vết trạng thái mở khóa Reference Code minh bạch.

#### `V3-ACAD-010` · [HIGH] · `B_PEDAGOGICAL_QUALITY` — 72/125 bài học Core (57.6%) có phần giải thích chi tiết dưới 140 từ dạng tóm tắt quá cô đọng, thiếu phân tích cơ chế sâu và không hiển thị sơ đồ trực quan
- **Tệp liên quan**: `content/lessons/`, `src/components/LessonDetailClient.tsx`
- **Bằng chứng lỗi**: Đo đếm toàn bộ 125 bài học cho thấy 72 bài có stepByStepExplanationMarkdownVi < 140 từ (ví dụ lesson-p01-14 OOP/@dataclass ước tính 50 phút nhưng giải thích chỉ 61 từ và workedExample 29 từ; lesson-p01-11 File I/O 64 từ; lesson-p06-07 Transfer Learning không giải thích bẫy BatchNorm cập nhật running_mean/running_var trên batch nhỏ khi chỉ tắt requires_grad mà quên đặt eval()). Ngoài ra trường diagramMermaidOrSvgNote không được render trong LessonDetailClient.tsx.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Mở rộng chiều sâu sư phạm cho các bài bị nén quá mức trong Giai đoạn 3 (đặc biệt Python Recovery từ C++, Toán, ML/DL/CV) với giải thích từng bước tường minh, ví dụ tính tay/trace bộ nhớ đầy đủ, kích thước tensor ở từng tầng, điều kiện áp dụng, và render sơ đồ trực quan thực sự trên giao diện bài học.

#### `V3-ACAD-011` · [HIGH] · `B_PEDAGOGICAL_QUALITY` — Thiếu bài tự viết từ trang trắng (COLD_START L5) ở 38/125 bài học, 93.6% bài chỉ có 2 bài tập (thiếu bài biến thể), và 93.9% bài code chỉ có 2 test cases kèm phản hồi lỗi chung chung
- **Tệp liên quan**: `content/exercises/phase-00-02.json`, `content/exercises/phase-01-vertical.json`, `content/exercises/phase-03-06.json`, `content/exercises/phase-07-11-tracks.json`, `src/lib/code-runner/errorHints.ts`
- **Bằng chứng lỗi**: (1) 117/125 bài học chỉ có đúng 2 bài tập (1 guided + 1 independent), không có bài tập biến thể để tự làm lại khi đã dùng gợi ý sâu. (2) 38/125 bài không có bài COLD_START L5 nào, bao gồm 5 bài nền tảng Phase 1 (lesson-p01-04, p01-06, p01-09, p01-13, p01-15). (3) 154/164 bài code chỉ có 2 test cases, và khi trượt assert chỉ nhận được thông báo AssertionError chung trong errorHints.ts:62-66 mà không rõ giá trị kỳ vọng vs thực tế hay khái niệm cần ôn.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Bổ sung bài tự viết từ trang trắng (L5) và bài biến thể cho các bài trọng điểm (nhất là Phase 1 Python Recovery, Toán, ML, PyTorch/CV), tăng cường test biên/chống hardcode (>= 3-4 test cases có thông điệp chẩn đoán rõ ràng), và nâng cấp bộ giải thích lỗi khi trượt test chỉ rõ đầu vào, kỳ vọng vs thực tế (với test hiển thị) hoặc tính chất ca biên bị vi phạm (với test ẩn) mà không lộ code đáp án.

#### `V3-ACAD-012` · [HIGH] · `B_PEDAGOGICAL_QUALITY` — Thời lượng ẩn chưa hạch toán của 14 bài đọc tiếng Anh (readings.json), đỉnh quá tải nhận thức ở Tuần 6/8/11 và nhãn thời lượng tài liệu tham khảo gây hiểu nhầm đối với trần 420 phút/tuần
- **Tệp liên quan**: `content/curriculum/WEEKLY_PLAN.json`, `content/english/readings.json`, `src/components/LessonDetailClient.tsx`
- **Bằng chứng lỗi**: (1) lesson-eng-01..12 chỉ được cấp 20-25 phút/tuần trong WEEKLY_PLAN.json nhưng đã chứa trọn bài học + 2 bài tập (có bài code L5), lại yêu cầu làm thêm bài đọc hiểu + viết tóm tắt ở content/english/readings.json (chưa có estMinutes riêng trong lịch tuần). (2) Tuần 6 nhồi 9 bài (7 bài Toán AI nặng liên tiếp + DSA + Eng = 410/420m), Tuần 8 nhồi 8 bài ML + Mini-Project 4 = 410/420m (chỉ còn 30m ôn tập), Tuần 11 nhồi 9 bài (7 bài CNN/Transfer Learning + DSA + Eng = 415/420m, chỉ dư 5m cho debug GPU). (3) LessonDetailClient.tsx:476-478 hiện (~150p-240p) của SOURCE_CATALOG.json mà không ghi rõ là tài liệu tra cứu tùy chọn.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Hạch toán trung thực thời lượng bài đọc tiếng Anh vào ngân sách tuần, cân đối lại tải nhận thức và dự phòng thời gian debug ở các tuần sát trần (Tuần 6, 8, 11) hoặc tách rõ Core vs Optional Deep-Dive để tổng thời gian học thực tế của sinh viên mới luôn <= 420 phút/tuần (<= 5.040 phút trong 12 tuần đầu), đồng thời gắn nhãn rõ 'Tài liệu tra cứu tự chọn' cho liên kết ngoài.

#### `V3-ACAD-020` · [HIGH] · `B_PEDAGOGICAL_QUALITY` — Nhảy cóc kiến thức chưa học trong bài tập (def, if, comprehensions, set, Dropout/BatchNorm, Cosine), chèn bài ôn tập trước bài học gốc ở Tuần 1 (USR-B-03) và cấp trạng thái PRACTICED sớm (USR-B-06)
- **Tệp liên quan**: `src/lib/scheduling/planner.ts`, `src/lib/storage/curriculumProgress.ts`, `content/lessons/`, `content/exercises/phase-01-vertical.json`, `content/exercises/phase-00-02.json`, `content/curriculum/CURRICULUM_GRAPH.json`
- **Bằng chứng lỗi**: (1) planner.ts:311-315 chèn các bài EXTRA_PRACTICE ('Aliasing', 'Slicing, Dict/Set', '8 Tracebacks') lên ĐẦU Tuần 1 trước cả lesson-p01-01 (khớp phản ánh thực nghiệm USR-B-03 của @user-learner). (2) Bài tập của p00-01..p01-08 bắt viết hàm 'def', type hints và 'if/elif' trước khi p01-03 dạy 'if' và p01-09 dạy 'def'; p01-05, p01-06, p01-07 dùng List/Set Comprehension trước p01-10; ex-p01-07 dùng set trước p01-08; p01-03:64 bảo sinh viên Bài 3 đi thi assess-p01-mastery đang bị khóa. (3) ex-p02-01 hỏi venv trước p02-03; ex-p02-05 hỏi keepdims & Cosine Similarity trước Phase 3; p05-01 hỏi optimizer.zero_grad() trước p05-05; p05-07 dùng dày đặc Dropout & BatchNorm2d trước p05-09; Track B (eng-01..12) không có cạnh tiên quyết chéo từ Phase 1-6 (eng-08 ở Tuần 8 dẫn chiếu p06-08 ở Tuần 12). (4) curriculumProgress.ts đánh dấu bài học đạt PRACTICED ngay khi mới làm 1/3 bài tập (USR-B-06).
- **Yêu cầu sửa bắt buộc cho `@builder`**: Sửa planner.ts chỉ xếp bài ôn tập khắc phục SAU khi người học đã hoàn thành bài học gốc; yêu cầu hoàn thành đủ bài tập cốt lõi mới chuyển trạng thái PRACTICED; khử toàn bộ các tham chiếu nhảy cóc chưa dạy trong bài tập Phase 1, 2, 5 và bổ sung cạnh tiên quyết hợp lý cho Track B.

#### `V3-ACAD-021` · [HIGH] · `A_SCIENTIFIC_CORRECTNESS` — Phát biểu sai Định lý Eckart–Young–Mirsky (đánh đồng chuẩn phổ với chuẩn Frobenius ở lesson-p03-04) và cài đặt Log-Sum-Exp giả gây tràn dưới mất gradient ở lesson-p03-10
- **Tệp liên quan**: `content/lessons/phase-03/lesson-p03-02.json`, `content/lessons/phase-03/lesson-p03-04.json`, `content/lessons/phase-03/lesson-p03-06.json`, `content/lessons/phase-03/lesson-p03-07.json`, `content/lessons/phase-03/lesson-p03-10.json`
- **Bằng chứng lỗi**: (1) lesson-p03-04.json (dòng 29, 39, 79) gọi lẫn 'sai số L2 (Frobenius)' và kết luận sai số chuẩn Frobenius của xấp xỉ hạng-1 bằng đúng giá trị kỳ dị sigma_2 (chỉ đúng với ma trận hạng <= 2; tổng quát chuẩn phổ ||A - A_k||_2 = sigma_{k+1}, còn chuẩn Frobenius ||A - A_k||_F = sqrt(sum_{i>k} sigma_i^2) theo Deisenroth et al. Sec. 4.6). (2) lesson-p03-10.json (dòng 30, 35-38) đặt tiêu đề 'Trick Log-Sum-Exp' nhưng tính rời 'probs = stable_softmax(logits)' rồi '-np.log(np.clip(probs, 1e-12, 1.0))', gây tràn dưới về 0 (loss bị kẹp sai ở 27.631 và đạo hàm bằng 0) khi |z_y - max(z)| > 745 thay vì công thức gộp log_softmax '-(z_y - m) + log(sum(exp(z - m)))', đồng thời dùng hàm Sigmoid mà chưa từng định nghĩa công thức 1/(1+exp(-z)). (3) p03-02 hỏi quy ước chuyển vị W.T của nn.Linear trong cả 3 bài kiểm tra mà chưa dạy trong bài; p03-06 bỏ trống hoàn toàn các phân phối xác suất và N vs N-1; p03-07 (80 từ) thiếu đạo hàm riêng nhiều biến.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Chỉnh sửa chính xác phát biểu toán học của Định lý Eckart–Young–Mirsky tại lesson-p03-04, thay thế phép kẹp clip rời rạc bằng công thức gộp Log-Sum-Exp (log_softmax) chuẩn giải tích số kèm định nghĩa hàm Sigmoid tại lesson-p03-10, và bổ sung đầy đủ phần lý thuyết bị khuyết ở p03-02, p03-06, p03-07.

#### `V3-ACAD-022` · [HIGH] · `A_SCIENTIFIC_CORRECTNESS` — Lạc hậu so với Pandas 3.0 Copy-on-Write (ChainedAssignmentError), lỗi parser PEP 440 ở lesson-p02-03, và dạy Pandas/Matplotlib không hề import thư viện thật ở Phase 2
- **Tệp liên quan**: `content/lessons/phase-02/`, `content/lessons/track-b/lesson-eng-04.json`, `content/assessments/ASSESSMENTS.json`
- **Bằng chứng lỗi**: (1) lesson-p02-06.json (dòng 15, 38) và lesson-eng-04 vẫn dạy hành vi Pandas 1.x/2.x ('SettingWithCopyWarning'), trong khi môi trường dự án chạy pandas 3.0.3 đã bật mặc định Copy-on-Write và ném trực tiếp ChainedAssignmentError. (2) Cả lesson-p02-06 (Pandas, chỉ 69 từ!) lẫn lesson-p02-07 (Matplotlib) đều KHÔNG import pandas hay matplotlib trong runnableCodeExample và bài tập. (3) lesson-p02-03.json:33 tách chuỗi ràng buộc gói bị gãy với đặc tả ghép PEP 440 như 'pytest<=9.0,>=8.0'. (4) lesson-p02-08 bỏ sót hoàn toàn công thức IQR (Q3 - Q1) bắt buộc phải dùng ngay ở mini-p02-data-cleaner; lesson-p02-10 bỏ sót GET/POST/PUT/DELETE, timeout và bị bỏ quên khỏi đề thi assess-p02-mastery.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Cập nhật chính xác cơ chế Copy-on-Write / ChainedAssignmentError của Pandas 3.0 ở lesson-p02-06 và lesson-eng-04, bổ sung code thực thi Pandas/Matplotlib thật, sửa bộ tách tên gói PEP 440 bằng regex chuẩn ở lesson-p02-03, dạy đầy đủ IQR + imputation ở lesson-p02-08, và bổ sung nội dung + câu hỏi thi HTTP JSON Validation cho lesson-p02-10 / assess-p02-mastery.

#### `V3-ACAD-023` · [HIGH] · `A_SCIENTIFIC_CORRECTNESS` — Lỗi khoa học BatchNorm2d (batch_size=1) ở lesson-p05-09, sai công thức ECE 1-bin ở lesson-p06-08, crash lệch thiết bị CUDA thiếu .to(device) ở p06-10/p07-02, và lộ đáp án trong phương án nhiễu quiz
- **Tệp liên quan**: `content/lessons/phase-05/`, `content/lessons/phase-06/`, `content/lessons/phase-07/lesson-p07-02.json`, `content/exercises/phase-03-06.json`, `content/exercises/phase-07-11-tracks.json`
- **Bằng chứng lỗi**: (1) lesson-p05-09.json (dòng 28, 57-66) khẳng định sai rằng nn.BatchNorm2d ném ValueError khi batch_size=1 ở chế độ train(); thực tế trên PyTorch 2.14, BatchNorm2d gộp trên (N, H, W) nên khi H*W > 1 không hề ném lỗi (chỉ BatchNorm1d trên (1, C) hoặc H=W=1 mới ném ValueError, còn vấn đề của B=1 trên ảnh là phương sai mẫu quá nhiễu). (2) lesson-p06-08.json:34 tính ECE bằng 1 thùng duy nhất '|acc.mean() - confs.mean()|' làm triệt tiêu vùng tự tin thái quá và thiếu tự tin thay vì chia M bins theo Guo et al. (ICML 2017). (3) predict_single (lesson-p06-10.json:35), lời giải ex-p06-10-predict-fn và lời giải ex-p07-02-debug-extractor quên chuyển tensor x sang next(model.parameters()).device, gây RuntimeError ngay trên GPU RTX 4060. (4) p06-07 (74 từ) bỏ sót bẫy BatchNorm running_mean/running_var bị trôi khi freeze backbone; p06-04 bỏ sót công thức truy hồi Receptive Field; p06-06 mâu thuẫn số tham số MobileNetV3-Small; 3 câu quiz (qc-p05-04-1, qc-p06-01-1, qc-p06-05-1) tự lộ ghi chú '(sai...)' ngay trong các lựa chọn sai.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Sửa chính xác hành vi BatchNorm1d vs BatchNorm2d tại lesson-p05-09, cài đặt đúng công thức ECE chia M khoảng tại lesson-p06-08, thêm x = x.to(device) vào mọi hàm suy luận/trích xuất đặc trưng PyTorch (p06-10, p07-02), bổ sung lưu ý khóa BatchNorm ở p06-07 + công thức Receptive Field ở p06-04 + AdamW ở p05-05, và xóa các ghi chú lộ đáp án khỏi phương án nhiễu của inline quiz.

#### `V3-ACAD-024` · [HIGH] · `A_SCIENTIFIC_CORRECTNESS` — Sai đặc tả Milvus (dim % 8 == 0 & Windows milvus-lite), sai tính tuyến tính Recall theo nprobe, mâu thuẫn ký hiệu CLIP tau, Dockerfile 1-stage đội lốt multi-stage, và lỗi Token Bucket / Regex che khóa sk-proj ở Phase 7-8
- **Tệp liên quan**: `content/lessons/phase-07/`, `content/lessons/phase-08/`
- **Bằng chứng lỗi**: (1) lesson-p07-06.json:27,32 ép sai 'dim % 8 == 0' cho FLOAT_VECTOR (chỉ đúng cho BINARY_VECTOR) và ngụ ý milvus-lite chạy trực tiếp trên Windows native (thực tế cần Linux/macOS/WSL2). (2) lesson-p07-04.json:29 nói sai tăng nprobe làm 'Recall tăng tuyến tính' (thực tế tăng lõm bão hòa). (3) lesson-p07-07.json:28-29 dùng chung ký hiệu tau cho cả exp(tau) lẫn 1/tau; lesson-p07-08 đánh đồng HitRate@K với Recall@K và thiếu code p95 Latency đã hứa. (4) lesson-p08-03 thiếu hoàn toàn công thức Okapi BM25; lesson-p08-07 mô tả Multi-stage Dockerfile nhưng code chỉ có 1 stage; lesson-p08-08 gọi bộ đếm vĩnh viễn không thời gian là Token Bucket (20 req/min) và KEY_RE = r'\bsk-[A-Za-z0-9]{8,}\b' bỏ lọt 100% khóa API thực tế dạng 'sk-proj-...' và 'sk-ant-...'. (5) lesson-p07-05 (faiss-cpu) và lesson-p08-06 (FastAPI) không chạy thư viện thật dù đã cài sẵn trong .venv.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Sửa toàn bộ các khẳng định kỹ thuật sai ở Phase 7-8: bỏ điều kiện dim%8 cho FLOAT_VECTOR và ghi rõ milvus-lite chạy trong WSL2 trên Windows 11 (p07-06); sửa quan hệ lõm nprobe-Recall (p07-04); tách ký hiệu logit_scale vs nhiệt độ tau (p07-07); tách bạch Recall@K vs HitRate@K + thêm tính p95 (p07-08); thêm công thức BM25 (p08-03); viết đúng Multi-stage Dockerfile 2 tầng (p08-07); cài đặt Token Bucket có mốc thời gian + sửa KEY_RE bao gồm dấu '-'/'_' (p08-08); và dùng faiss-cpu / FastAPI thật ở p07-05, p08-06.

#### `V3-ACAD-025` · [HIGH] · `A_SCIENTIFIC_CORRECTNESS` — Đánh đồng Equivariance với Invariance & sai vị trí cộng Positional Encoding ở lesson-p09-03, thiếu LayerNorm cuối của Pre-LN ViT ở lesson-p09-04, và thiếu cảnh báo tràn -1e9 FP16 / InfoNCE micro-batch ở Phase 9
- **Tệp liên quan**: `content/lessons/phase-09/`, `src/lib/labs/engines.ts`
- **Bằng chứng lỗi**: (1) lesson-p09-03.json:22,28,32 gọi tính chất SelfAttn(pi(X)) = pi(SelfAttn(X)) là 'bất biến hoán vị' (invariance) thay vì 'đồng biến hoán vị' (permutation equivariance), nói sai rằng Sinusoidal/Learned PE được cộng riêng vào Q, K thay vì cộng vào đầu vào X_0 = E + P (Vaswani et al. 2017 Sec. 3.5), và bỏ quên code Sinusoidal PE đã hứa ở tiêu đề ví dụ. (2) lesson-p09-04.json:34 cài đặt MiniViT theo kiến trúc Pre-LN nhưng thiếu lớp nn.LayerNorm(dim) cuối cùng trước classification head (Phương trình 4, Dosovitskiy et al. 2021). (3) lesson-p09-02 bỏ sót cách tạo Padding Mask (B,1,1,T_k) và không cảnh báo giá trị che -1e9 gây lỗi tràn số Half (-65504) khi bật AMP fp16 trên RTX 4060. (4) lesson-p09-05 nêu gradient accumulation khắc phục batch nhỏ cho InfoNCE mà không cảnh báo cộng dồn ngây thơ vẫn chỉ có m-1 mẫu âm; lesson-p09-08 dùng trùng ký hiệu T cho 3 đại lượng khác nhau; lab-13-attention thiếu nút bật/tắt chia sqrt(d_k) mà lesson-p09-01 yêu cầu.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Sửa thuật ngữ sang đồng biến hoán vị (permutation equivariance), chỉnh đúng vị trí cộng PE vào X_0 = E + P kèm hàm Sinusoidal PE ở lesson-p09-03; thêm self.norm = nn.LayerNorm(dim) trước head trong MiniViT (p09-04); thêm Padding Mask & cảnh báo dùng float('-inf') hoặc finfo.min cho fp16 (p09-02); làm rõ giới hạn mẫu âm của gradient accumulation trong InfoNCE (p09-05); tách ký hiệu T/L/tau ở p09-08; và đồng bộ điều khiển sqrt(d_k) trong lab-13.

#### `V3-ACAD-026` · [HIGH] · `B_PEDAGOGICAL_QUALITY` — Pha trộn hai quy ước Binary Search ở lesson-dsa-05, bỏ trống nội dung mục tiêu cam kết ở 5 bài DSA, lọc thiếu đường dẫn Windows '\Lib\' ở lesson-eng-02 và lỗi so khớp từ con ở lesson-eng-12
- **Tệp liên quan**: `content/lessons/track-a/`, `content/lessons/track-b/`, `content/exercises/phase-07-11-tracks.json`
- **Bằng chứng lỗi**: (1) lesson-dsa-05.json:26-27 định nghĩa Binary Search trên đoạn đóng [lo, hi] (hi = mid - 1) nhưng code ngay bên dưới viết đoạn nửa mở [lo, hi) (while lo < hi: hi = mid) mà không phân biệt rõ hai bất biến dễ gây lặp vô tận. (2) 7/10 bài DSA dưới 140 từ và bỏ sót mục tiêu đã hứa: dsa-04 thiếu code deque/Floyd cycle; dsa-07 thiếu Pre/In/Postorder trước khi hỏi Inorder lặp ở L5; dsa-08 thiếu DFS; dsa-10 thiếu @lru_cache và quy hoạch động 2D LCS trước khi bắt tự viết LCS ở bài L5. (3) lesson-eng-02 & ex-eng-02-coldstart-tb-filter chỉ lọc 'lib/python' kiểu Linux, bỏ lọt đường dẫn chuẩn '...\Python313\Lib\...' trên Windows 11; lesson-eng-10 chưa cập nhật mặc định weights_only=True từ PyTorch 2.6+; lesson-eng-12 & ex-eng-12-coldstart-pitch-linter dùng 'k in low' không có ranh giới từ khiến 'sample' khớp nhầm 'amp', 'problems' khớp 'ms', 'various' khớp 'iou'.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Đối chiếu rạch ròi 2 mẫu Binary Search ([lo, hi] vs [lo, hi)) ở dsa-05, bổ sung đầy đủ lý thuyết & ví dụ cho Floyd/deque (dsa-04), 4 phép duyệt cây (dsa-07), DFS (dsa-08), @lru_cache & bảng 2D LCS (dsa-10); chuẩn hóa lọc đường dẫn đa hệ điều hành Windows/Linux ở eng-02, cập nhật tài liệu torch.load PyTorch 2.6+ ở eng-10, và dùng regex ranh giới từ \b ở eng-12.

#### `V3-ACAD-027` · [HIGH] · `D_CAREER_RESEARCH_READINESS` — Giao diện /resources cắt cụt âm thầm 532/542 bài tham khảo ở '.slice(0, 8)', gãy 80 ảnh tương đối '../assets/', dễ nhầm số thứ tự Phase với lộ trình chính, và thiếu 6 bài báo gốc trụ cột trong SOURCE_CATALOG.json
- **Tệp liên quan**: `src/app/resources/page.tsx`, `content/resources/SOURCE_CATALOG.json`
- **Bằng chứng lỗi**: (1) src/app/resources/page.tsx:269 viết cứng '(selectedRefLesson.sections ?? []).slice(0, 8)' làm 532/542 bài đọc tham khảo (98.2%) bị mất hơn một nửa nội dung phía sau mà không có thông báo hay nút mở rộng; đồng thời thiếu ô tìm kiếm cho 542 bài, dropdown chỉ hiện tên file 'phase-01.json' (upstream là Math, dễ nhầm với Core Phase 1 Python), thẻ bài đọc thiếu nhãn UNREVIEWED_IMPORT, 80 bài gãy ảnh tương đối '../assets/...' và 213 bài hiện mã nguồn thô ```mermaid. (2) SOURCE_CATALOG.json mới có 2 paper arXiv (Attention, ViT) nhưng thiếu mục bài báo gốc cho 6 kiến trúc cốt lõi của hướng nghiên cứu NVIDIA/Qualcomm: ResNet (1512.03385), U-Net (1505.04597), CLIP (2103.00020), RAG (2005.11401), LoRA (2106.09685), SAM (2304.02643), cùng tài liệu chính thức của Matplotlib và OWASP Top 10 for LLM.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Bỏ giới hạn cắt ngầm .slice(0, 8) (hiển thị đầy đủ các mục không rỗng kèm xem code Python/quiz tham khảo), bổ sung ô tìm kiếm theo index.json + tên Phase rõ ràng + huy hiệu UNREVIEWED_IMPORT trên từng bài đọc, xử lý sạch đường dẫn ảnh tương đối '../assets/' không tồn tại, và bổ sung các bài báo gốc arXiv / tài liệu chính thức còn khuyết vào SOURCE_CATALOG.json.

### Nhóm P2 — Đồng bộ Liên kết, Runtime, Dự án & Chuẩn bị Nghề nghiệp (`MEDIUM`)

#### `V3-ACAD-013` · [MEDIUM] · `A_SCIENTIFIC_CORRECTNESS` — Sai mã định danh AI Lab trong văn bản bài học (lesson-p07-01, lesson-p10-03) bị validate.mjs bỏ sót và lệch từ khóa từ vựng ở lesson-p10-06
- **Tệp liên quan**: `content/lessons/phase-07/lesson-p07-01.json`, `content/lessons/phase-10/lesson-p10-03.json`, `content/lessons/phase-10/lesson-p10-06.json`, `scripts/validate-content/validate.mjs`
- **Bằng chứng lỗi**: lesson-p07-01.json viết `lab-01-vectors-cosine` (ID thật trong src/lib/labs/engines.ts:28 là `lab-01-vector-cosine`) và lesson-p10-03.json:79 viết `lab-15-segmentation-iou-dice` (ID thật ở engines.ts:406 là `lab-15-iou-dice`). validate.mjs:182 chỉ kiểm tra khi có chuỗi '/labs/'. Ngoài ra lesson-p10-06.json:72 gắn nhầm vocabularyKey 'term-p09-kv-cache' vào bài NVIDIA TAO / TensorRT.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Sửa đúng ID lab thành liên kết chuẩn `/labs/lab-01-vector-cosine` và `/labs/lab-15-iou-dice`, cập nhật vocabularyKeys phù hợp cho lesson-p10-06, và mở rộng validate.mjs quét mọi chuỗi `lab-\d{2}-[a-z0-9-]+` kể cả ngoài đường dẫn Markdown.

#### `V3-ACAD-014` · [MEDIUM] · `D_CAREER_RESEARCH_READINESS` — Lệch nhãn môi trường thực thi ở 8 bài GPU/WSL2 (bài học ghi LOCAL_RTX4060_GPU/LOCAL_WSL2_DOCKER nhưng toàn bộ bài tập code chỉ mô phỏng Python thuần trên Pyodide)
- **Tệp liên quan**: `content/lessons/phase-07/`, `content/lessons/phase-08/`, `content/lessons/phase-10/`, `content/lessons/phase-11/`, `content/exercises/phase-07-11-tracks.json`
- **Bằng chứng lỗi**: 8 bài học nâng cao (lesson-p07-06, p08-07, p10-01, p10-02, p10-05, p10-06, p11-03, p11-04) khai báo executionRuntime là LOCAL_RTX4060_GPU hoặc LOCAL_WSL2_DOCKER nhưng tất cả bài tập lập trình đi kèm đều là PYODIDE_BROWSER mô phỏng bằng dict/list Python thuần; bài lesson-p07-05 (FAISS) gắn nhãn LOCAL_PYTHON_CPU nhưng ví dụ chạy lại viết class MiniFaissFlatIP bằng NumPy thay vì script kiểm chứng faiss-cpu thật song song với mô phỏng.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Phân định minh bạch trên UI và nội dung bài học giữa (a) bài mô phỏng thuật toán lõi trên trình duyệt (Pyodide) và (b) bài thực thi thư viện thật trên .venv / RTX 4060 / WSL2, đồng thời bổ sung hướng dẫn kiểm chứng thực tế với PyTorch/TorchVision/faiss-cpu ở các bài trọng điểm.

#### `V3-ACAD-015` · [MEDIUM] · `D_CAREER_RESEARCH_READINESS` — Lệnh README của Project 1 & 2 gọi python hệ thống thay vì .venv, Project 3 lệch số tuần so với WEEKLY_PLAN, và Research Extension mặc định chỉ chạy linear probe tổng hợp 4 chiều
- **Tệp liên quan**: `projects/project-1-image-classifier/README.md`, `projects/project-2-visual-search/README.md`, `projects/project-3-rag-system/README.md`, `projects/research-extension/README.md`, `content/projects/PROJECTS_STUDIO.json`
- **Bằng chứng lỗi**: project-1/README.md:64-71 và project-2/README.md:66-69 hướng dẫn chạy 'python -m unittest' thay vì '.\.venv\Scripts\python.exe -m unittest' (trái quy tắc .venv trên Windows 11); project-3/README.md:4 ghi 'Tuần 16–17' trong khi WEEKLY_PLAN.json xếp ở Tuần 17–18; research-extension/reference/run_ablation.py mặc định chỉ chạy mô hình tuyến tính 4 chiều giả lập. Bổ sung P2: mini-p02-data-cleaner (M3), mini-p03-linalg-numpy-engine (M2/M3) và mini-p04-sklearn-exp (M2/M3) trong PROJECTS_STUDIO.json cũng gọi 'python -m unittest' toàn cục thay vì .\.venv\Scripts\python.exe.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Chuẩn hóa toàn bộ lệnh PowerShell sang .\.venv\Scripts\python.exe, đồng bộ tuần học của Project 3 khớp WEEKLY_PLAN.json, và bổ sung kịch bản thực nghiệm mẫu trên dữ liệu ảnh/embedding thật vừa sức RTX 4060 8GB cho Research Extension.

#### `V3-ACAD-016` · [MEDIUM] · `D_CAREER_RESEARCH_READINESS` — Khoảng chuyển tiếp sớm khi học CLIP (Phase 7) trước Attention/ViT (Phase 9), độ phủ luyện tập DSA còn mỏng (1 bài code/chủ đề) và chưa khai thác cầu nối C++ cho suy luận tối ưu
- **Tệp liên quan**: `content/lessons/phase-07/lesson-p07-07.json`, `content/lessons/track-a/`, `content/career/CAREER_SKILL_MATRIX.json`
- **Bằng chứng lỗi**: lesson-p07-07 giới thiệu CLIP/OpenCLIP ở Tuần 14 trước khi học Self-Attention, ViT và InfoNCE ở Phase 9 (Tuần 18-19); ở Track A DSA, kiểm toán 100% ở P2 ghi nhận 7/10 bài có 2-3 bài code còn 3 bài (dsa-01, dsa-06, dsa-10) chỉ có 1 bài code duy nhất, và toàn bộ 10/10 bài DSA chỉ test mảng N <= 8 khiến lời giải vét cạn O(N^2) vẫn đậu 100%; đồng thời Phase 9-10 (đặc biệt lesson-p10-06 NVIDIA TAO) chưa khai thác sâu cơ chế Conv+BN+ReLU layer fusion, L1 structured pruning và INT8 calibration cho sinh viên có gốc C++.
- **Yêu cầu sửa bắt buộc cho `@builder`**: Làm rõ ranh giới mức sử dụng hộp xám (API & không gian embedding) ở lesson-p07-07 so với giải phẫu kiến trúc nội bộ ở lesson-p09-05, bổ sung bài tập tự code/biến thể trọng tâm cho Track A DSA trong khung thời gian cho phép, và thêm liên hệ bản chất thực thi C++/TensorRT/ONNX ở Phase 9-10.

---

## PHẦN II — DANH MỤC YÊU CẦU CHỈNH SỬA TỪNG BÀI HỌC THEO 14 BATCHES (`orderIndex 1..125`)

> Dữ liệu gốc đầy đủ 28 trường/bài (bao gồm `scientificIssues`, `pedagogicalIssues`, `assessmentIssues`, `sourceEvidence`) nằm tại `docs/v3/LESSON_AUDIT_MATRIX.json` và `docs/v3/reviews/batches/batch-01.json`..`batch-14.json`. Dưới đây là danh sách hành động bắt buộc cho từng bài học theo đúng thứ tự tiên quyết.

### Batch 01 — Định hướng & Phục hồi Python Nền tảng (`lesson-p00-01`, `lesson-p01-01..08`)

#### `001` · `lesson-p00-01` — Định hướng IDE, Đánh giá đầu vào & Thiết lập Windows 11 (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-00/lesson-p00-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `[]` -> `[]`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p00-01.json:32`: Khẳng định `//` 'giống `/` giữa hai `int` trong C++' sai trên miền số nguyên âm (`-5 // 2 == -3` trong Python vs `-2` trong C++11+).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p00-01.json:24`: Bảng phần cứng nhồi nhét hàng loạt thuật ngữ chuyên sâu chưa giải thích (`AMP fp16`, `CLIP`, `LoRA`, `FAISS`, `Milvus`, `VLMs`) ngay giờ học đầu tiên gây ngợp cho sinh viên mới quay lại Python (`USR-B-01`).
  - `phase-01-vertical.json:17,86`: Bài tập yêu cầu đọc chữ ký hàm có type hint `def remaining_budget(spent_minutes: int) -> int:` và phân biệt `/` vs `//` trước khi `lesson-p01-02` (chia `/` vs `//`) và `lesson-p01-09` (`def`, type hints) dạy các khái niệm này.
  - `lesson-p00-01.json:25`: Văn bản viết 'trong khung chạy code bên phải' mâu thuẫn bố cục 1 cột dọc thực tế của trang bài học (`USR-B-04`).
  - `content/curriculum/CURRICULUM_GRAPH.json:2802`: Đặt `assess-diag-00` phụ thuộc vào `lesson-p00-01` gây kẹt mở khóa DAG nếu người học làm `/onboarding` trước khi bấm hoàn thành bài đọc `lesson-p00-01` (`V3-ACAD-005`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-01-vertical.json:116`: Hint L4 của `ex-p00-01-predict-budget` là văn mẫu copy-paste ('Thuật toán suy luận cho bài...').
  - `src/components/ExerciseCard.tsx:44-50`: Cho phép thử sai liên tiếp cả 4 đáp án ở `ex-p00-01-predict-budget` mà vẫn ghi nhận `solvedIndependently: true` (`V3-ACAD-007`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa `lesson-p00-01.json:32` nói rõ `//` chia lấy phần nguyên làm tròn xuống (giống `/` giữa hai số nguyên dương C++, nhưng khác với số âm — sẽ học kỹ ở `lesson-p01-02`).
  - [ ] Thêm chú thích ngắn gọn 1 dòng giải thích các từ viết tắt trong bảng phần cứng (`lesson-p00-01.json:24`) rằng người học chưa cần biết ngay ở Tuần 1, và bổ sung 3 dòng giới thiệu ngắn về `def`, `/` vs `//` trước khi làm 2 bài tập mở đầu.
  - [ ] Sửa cụm 'trong khung chạy code bên phải' (`lesson-p00-01.json:25`) thành 'trong khung Thực hành Code bên dưới'.
  - [ ] Viết lại Hint L4 đặc thù cho `ex-p00-01-predict-budget` (`phase-01-vertical.json:116`) và gỡ deadlock điều kiện tiên quyết giữa `/onboarding` (`assess-diag-00`) và `lesson-p00-01`.

#### `002` · `lesson-p01-01` — Biến, kiểu động & tham chiếu đối tượng (C++ vs Python) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-diag-00']` -> `['lesson-p00-01', 'assess-diag-00']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `phase-01-vertical.json:202,276`: Nhảy cóc điều kiện tiên quyết (`USR-B-02`): `ex-p01-01-debug-alias` và `ex-p01-01-clone-and-tag` bắt sinh viên viết hàm `def ... -> str:` và cấu trúc rẽ nhánh nhiều tầng `if a is b: return ...` ngay ở Bài 1 của Phase 1, trong khi câu lệnh `if/elif/else` mới dạy ở `lesson-p01-03` và hàm `def` mới dạy ở `lesson-p01-09`!
  - `src/lib/scheduling/planner.ts:311-315`: Chèn 3 bài ôn tập khắc phục (`Aliasing`, `Slicing, Dict/Set`, `8 Tracebacks`) lên đầu Tuần 1 TRƯỚC KHI người học được học `lesson-p01-01` (`USR-B-03`).
  - `USR-B-04`: Font hiển thị code bật ligatures làm `==` nối liền dễ nhìn nhầm thành `=` đối với người mới chuyển từ C++.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-01-vertical.json:242`: Hint L4 của `ex-p01-01-debug-alias` bị hỏng do script thay thế regex, sinh câu vô nghĩa: 'Mã giả khái niệm (Dùng biểu thức tương ứng (hoặc biểu thức tương ứng) tạo đối tượng biểu thức tương ứng mới tách biệt hoàn toàn với biểu thức tương ứng gốc)...' (`V3-ACAD-003`).
  - `phase-01-vertical.json:172,177`: Hint L4 và L5 của `ex-p01-01-predict-alias` là văn mẫu chung chung không mang thông tin của bài.
  - `src/lib/storage/curriculumProgress.ts`: Đánh dấu bài học đạt `PRACTICED` ngay khi mới làm xong 1/3 bài tập (`ex-p01-01-predict-alias`), bỏ qua bài code độc lập (`USR-B-06`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Thiết kế lại bài tập của `lesson-p01-01` để chỉ dùng phép gán tuần tự, `.copy()`, `.append()`, `print()` (hoặc cung cấp sẵn khung hàm và giải thích ngắn cú pháp `return` nếu giữ hàm, tuyệt đối không bắt tự viết `if/elif` ở `ex-p01-01-clone-and-tag` trước `lesson-p01-03` — có thể chuyển bài `compare_refs` sang `lesson-p01-03` và thay bằng bài `COLD_START` tách bản sao biến tuần tự in ra kết quả kiểm chứng `is`/`==`).
  - [ ] Viết lại toàn bộ Hint L4 của `ex-p01-01-debug-alias` (`phase-01-vertical.json:242`) và Hint L4–L5 của `ex-p01-01-predict-alias` (`lines 172, 177`).
  - [ ] Sửa `planner.ts` để chỉ xếp `EXTRA_PRACTICE` SAU bài học gốc tương ứng, và tắt `font-variant-ligatures` cho vùng hiển thị mã Python.

#### `003` · `lesson-p01-02` — Kiểu dữ liệu cơ bản, ép kiểu & Input/Output (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `35p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-01']` -> `['lesson-p01-01']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-02.json:30-40`: `runnableCodeExample` gọi `input()` 2 lần nhưng không ghi rõ giá trị `stdin` mẫu (`5\n0.001`) trong lời dẫn hoặc chú thích, khiến người học bấm Run nếu ô stdin rỗng sẽ gặp `EOFError` thay vì `Epochs=5, LR=0.0010, HalfSteps=250`.
  - `phase-01-vertical.json:349`: `ex-p01-02-fill-casting` dùng `def` và `if total <= 0:` trước khi học `if` (`p01-03`) và `def` (`p01-09`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-01-vertical.json:379,389,394`: Ở `ex-p01-02-fill-casting`, Hint L2 lộ thẳng đáp án (`int(s.strip())`, `{pct:.2f}%`), Hint L4 hỏng nặng với 4 cụm 'biểu thức tương ứng' (`V3-ACAD-003`), và Hint L5 có tới **6 chỗ trống `___`** trong khi `starterCode` chỉ có **3 chỗ trống** (mở gợi ý cao hơn lại xóa mất code gốc!).
  - `phase-01-vertical.json:415-422,458`: `ex-p01-02-stdin-summary` gắn nhãn `L5 COLD_START` nhưng `starterCode` đã viết sẵn hộ 2 dòng cốt lõi nhất của bài (`lessons = int(input().strip())` và `mins_per_lesson = float(input().strip())`), còn Hint L4 lộ nguyên văn dòng `print` cuối cùng (`f"Total: {total:.1f} min ({hours:.1f}h)"`, vi phạm `AUD-11`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Ghi rõ dữ liệu nhập mẫu `5` và `0.001` cho `runnableCodeExample` (`lesson-p01-02.json:33-40`).
  - [ ] Xóa 2 dòng code làm sẵn trong `starterCode` của `ex-p01-02-stdin-summary` (`phase-01-vertical.json:422`) để đúng chuẩn `L5 COLD_START` tự viết từ đầu, và sửa Hint L4 (`line 458`) thành mã giả không lộ cú pháp f-string nguyên văn.
  - [ ] Sửa Hint L2 (không lộ code), viết lại Hint L4 bị hỏng 'biểu thức tương ứng', và đồng bộ Hint L5 của `ex-p01-02-fill-casting` (`lines 379-395`) giữ nguyên các dòng đã cho sẵn trong `starterCode`.

#### `004` · `lesson-p01-03` — Toán tử, is vs == & Điều kiện rẽ nhánh (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `35p -> thực tế 40p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-02']` -> `['lesson-p01-02']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p01-03.json:23`: Khuyên dùng `math.isclose(a, b)` khi 'kiểm tra hội tụ loss' (thường tiến về `0.0`) mà không truyền `abs_tol` — theo tài liệu chuẩn Python, `math.isclose(x, 0.0)` với mặc định `abs_tol=0.0` luôn trả về `False` với mọi $x \neq 0$.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-03.json:64`: `recommendedReviewActivityVi` yêu cầu người học ở Bài 3/16 đi làm ngay cổng đánh giá cuối pha `assess-p01-mastery` tại `/assessments/assess-p01-mastery` — bài kiểm tra này đang bị khóa sau `lesson-p01-16` và `mini-p01-cli-tracker`, gây hoang mang cho người học!
  - `lesson-p01-03.json:24` & `phase-01-vertical.json:492,565`: Sử dụng hàm `def` và `return` trước khi `lesson-p01-09` dạy hàm.
  - Chưa nhắc thứ tự ưu tiên `not` thấp hơn `==` (`not a == b` là `not (a == b)`, còn `a == not b` gây `SyntaxError`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-01-vertical.json:605`: Hint L4 của `ex-p01-03-coldstart-grade` bị hỏng văn bản với 3 lần lặp 'biểu thức tương ứng' (`V3-ACAD-003`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung lưu ý `abs_tol=1e-9` khi dùng `math.isclose` so sánh với `0.0` tại `lesson-p01-03.json:22-23` và thêm 1 gạch đầu dòng về độ ưu tiên của `not`.
  - [ ] Sửa `recommendedReviewActivityVi` (`lesson-p01-03.json:64`) thành hoạt động tự luyện phù hợp ngay tại Bài 3 thay vì trỏ tới `assess-p01-mastery` đang bị khóa.
  - [ ] Viết lại Hint L4 bị lỗi 'biểu thức tương ứng' của `ex-p01-03-coldstart-grade` (`phase-01-vertical.json:605`).

#### `005` · `lesson-p01-04` — Vòng lặp for/while, range, enumerate & zip (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-03']` -> `['lesson-p01-03']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-04.json:5,21,28`: Tiêu đề và Mục tiêu 4 cam kết dạy `while`, `break`, `continue`, nhưng `stepByStepExplanationMarkdownVi` (`135` từ) và `runnableCodeExample` bỏ trống hoàn toàn phần này (`V3-ACAD-010`).
  - `lesson-p01-04.json:70`: Gắn nhầm từ vựng `term-p01-slicing` vào Bài 4 trước khi Bài 5 (`lesson-p01-05`) dạy slicing.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - Thiếu hoàn toàn bài tập tự viết từ trang trắng `L5 COLD_START` (`V3-ACAD-011`) — với một bài cốt lõi như vòng lặp Python, sinh viên C++ chỉ điền đúng 1 từ `enumerate` rồi trắc nghiệm là không đủ hình thành phản xạ code!
  - `phase-00-02.json:41,51,56`: Ở `ex-p01-04-zip-enumerate` (chỉ điền 1 từ `enumerate`), cả Hint L2 lẫn Hint L4 đều lộ thẳng đáp án `enumerate(zip(names, scores), start=1)` (`AUD-11`), còn Hint L5 lại đục **4 lỗ `___`** nhiều hơn `starterCode` (1 lỗ `___`) (`V3-ACAD-003`).
  - `phase-00-02.json:110`: Hint L4 của `ex-p01-04-predict-range` là văn mẫu copy-paste.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung mục ngắn giải thích + ví dụ `while`, `break`, `continue` (ví dụ vòng lặp early-stopping theo ngưỡng loss) vào `stepByStepExplanationMarkdownVi` (`lesson-p01-04.json:28`) và gỡ `term-p01-slicing` khỏi `vocabularyKeys`.
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` bắt người học tự viết vòng lặp kết hợp `enumerate`/`zip` hoặc `while` + `break` từ đầu.
  - [ ] Sửa Hint L2, L4, L5 của `ex-p01-04-zip-enumerate` (`phase-00-02.json:41-56`) và viết lại Hint L4 của `ex-p01-04-predict-range` (`line 110`).

#### `006` · `lesson-p01-05` — Chuỗi (Strings), Slicing & Định dạng văn bản (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-04']` -> `['lesson-p01-04']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `content/curriculum/CURRICULUM_GRAPH.json:118-137`: `lesson-p01-05` là **nút cụt (dead-end sink, `out-degree = 0`)** — người học có thể bỏ qua hoàn toàn Bài 5 mà vẫn mở khóa `lesson-p01-06`..`p01-16` và cổng `assess-p01-mastery` (`V3-ACAD-004`)!
  - `lesson-p01-05.json:33` & `phase-00-02.json:254`: Nhảy cóc dùng List Comprehension `[p.strip() for p in ...]` tại Bài 5 trong khi mãi tới Bài 10 (`lesson-p01-10`) mới dạy List Comprehension.
  - `lesson-p01-05.json:28`: `stepByStepExplanationMarkdownVi` quá ngắn (`113` từ, `V3-ACAD-010`), không hề giải thích sơ đồ chỉ số dương `0..n-1`, chỉ số âm `-n..-1` và khoảng nửa mở `s[start:stop:step]`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-00-02.json:174,241`: Cả 2 bài tập (`ex-p01-05-slicing-clean` và `ex-p01-05-log-parser`) đều bị hỏng Hint L4 với các cụm 'biểu thức tương ứng' (`V3-ACAD-003`).
  - `phase-00-02.json:202-204`: `ex-p01-05-log-parser` đặt tiêu đề 'và ghép nhãn bằng join' nhưng đề bài chỉ ghép 2 biến bằng `f"{model}:{acc * 100:.1f}%"`, dẫn tới toàn bộ Bài 5 không có bất kỳ test case nào kiểm tra `.join()`!
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Nối cạnh điều kiện tiên quyết `lesson-p01-05 -> lesson-p01-06` trong `lesson-p01-06.json` và `CURRICULUM_GRAPH.json` (`V3-ACAD-004`).
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (`lesson-p01-05.json:28`) lên >= 220 từ để giải thích tường minh bảng chỉ số dương/âm và cú pháp `s[start:stop:step]`; thay List Comprehension ở `runnableCodeExample` (`line 33`) và `ex-p01-05-log-parser` (`phase-00-02.json:254`) bằng phép gán tách biến tuần tự phù hợp Bài 5.
  - [ ] Cập nhật `ex-p01-05-log-parser` (hoặc bài tập đi kèm) để thực sự kiểm tra `'.join(...)` khớp tiêu đề và mục tiêu bài học, đồng thời viết lại Hint L4 bị hỏng ở cả 2 bài tập (`phase-00-02.json:174,241`).

#### `007` · `lesson-p01-06` — List vs C++ std::vector, Aliasing & Shallow/Deep Copy (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-04']` -> `['lesson-p01-05']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-06.json:9`: Thiếu `lesson-p01-05` trong `prerequisites` dù sử dụng `a[:]` ở dòng 15, 23, 38.
  - `lesson-p01-06.json:24,29` & `phase-00-02.json:326`: Bắt người học viết List Comprehension `[[0] * cols for _ in range(rows)]` ngay ở Bài 6 trong khi List Comprehension mãi tới Bài 10 (`lesson-p01-10`) mới được dạy! Ở Bài 6 cần hướng dẫn cả cách vòng lặp `for _ in range(rows): grid.append([0] * cols)` rồi giới thiệu ngắn cú pháp rút gọn `[... for _ in range(rows)]`.
  - `lesson-p01-06.json:24`: `stepByStepExplanationMarkdownVi` quá sơ sài (`95` từ, `V3-ACAD-010`), chưa phân biệt `append([1, 2])` (thêm 1 phần tử list con) với `extend([1, 2])` (nối phẳng 2 phần tử) — bẫy rất hay gặp khi gom batch.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - Thiếu bài tập `L5 COLD_START` (`V3-ACAD-011`) và không có bất kỳ bài code nào kiểm tra `copy.deepcopy(...)` dù tiêu đề `ex-p01-06-matrix-deepcopy` nhắc tới `deepcopy`!
  - `phase-00-02.json:380`: **Lỗi kiểm định Negative Mutant nghiêm trọng**: Hàm cần viết là `make_grid`, nhưng `negativeMutants[0]` lại định nghĩa `def create_zero_matrix(...)` — mutant bị đánh trượt chỉ vì `NameError` chứ không phải nhờ test bắt được lỗi chia sẻ hàng!
  - `phase-00-02.json:300`: Hint L4 của `ex-p01-06-predict-copy` là văn mẫu chung chung.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Cập nhật `prerequisites` của `lesson-p01-06` thành `["lesson-p01-05"]`.
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (`lesson-p01-06.json:24`) giải thích ngắn cú pháp `[expr for _ in range(n)]` (hoặc cách viết vòng `for` tương đương) cùng sự khác biệt `append` vs `extend`.
  - [ ] Sửa tên hàm trong `negativeMutants[0]` của `ex-p01-06-matrix-deepcopy` (`phase-00-02.json:380`) thành `def make_grid`, sửa Hint L4 của `ex-p01-06-predict-copy`, và bổ sung 1 bài `L5 COLD_START` yêu cầu sao chép sâu/biến đổi an toàn cấu trúc `list[dict]` bằng `copy.deepcopy`.

#### `008` · `lesson-p01-07` — Tuple, Unpacking & Tính bất biến (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `30p -> thực tế 35p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-06']` -> `['lesson-p01-06']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `content/curriculum/CURRICULUM_GRAPH.json:158-177`: `lesson-p01-07` là **nút cụt (`out-degree = 0`)** không chặn `lesson-p01-08` hay `assess-p01-mastery` (`V3-ACAD-004`).
  - `phase-00-02.json:459-511`: Nhảy cóc kép ở `ex-p01-07-dict-key-tuple`: yêu cầu dùng `set` (mới dạy ở Bài 8 `lesson-p01-08`) và Set Comprehension `{tuple(p) for p in coords}` (chưa dạy kể cả ở Bài 10!).
  - `lesson-p01-07.json:28`: `stepByStepExplanationMarkdownVi` ngắn (`104` từ, `V3-ACAD-010`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-00-02.json:431,498`: Lộ nguyên văn code lời giải ngay ở Hint L4 tại cả 2 bài tập: `trả về (max(0, x2-x1), max(0, y2-y1)).` và `trả về len({tuple(p) for p in coords}).` (`AUD-11` / `V3-ACAD-003`).
  - `phase-00-02.json:436`: Hint L5 của `ex-p01-07-tuple-swap` xóa bớt cấu trúc `max(0, x2 - x1)` đã có sẵn trong `starterCode`.
  - `phase-00-02.json:459`: Tiêu đề `ex-p01-07-dict-key-tuple` ghi 'Tạo Tuple 1 phần tử và đếm tọa độ lưới' nhưng đề bài và test case hoàn toàn không kiểm tra kỹ năng tạo tuple 1 phần tử `(x,)`!
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Nối `lesson-p01-07 -> lesson-p01-08` trong `lesson-p01-08.json` và `CURRICULUM_GRAPH.json`.
  - [ ] Sửa `ex-p01-07-dict-key-tuple` để tập trung đúng kiến thức Bài 7 (ví dụ: đóng gói shape 1 chiều `(n,)` / giải nén `*rest` / chuẩn hóa danh sách tọa độ sang `list[tuple[int, int]]`), còn bài khử trùng bằng `set` chuyển sang sau Bài 8.
  - [ ] Sửa Hint L4–L5 của cả hai bài tập (`phase-00-02.json:431-436, 498`) để không lộ code đáp án và không xóa khung `starterCode`.

#### `009` · `lesson-p01-08` — Dictionary & Set (từ std::unordered_map) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-06']` -> `['lesson-p01-07']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-08.json:11`: Bỏ sót `lesson-p01-07` trong `prerequisites`.
  - `lesson-p01-08.json:28`: `stepByStepExplanationMarkdownVi` bị nén chỉ còn **88 từ** (`V3-ACAD-010`) — thiếu hướng dẫn `k in d` kiểm tra khóa chứ không phải giá trị, `.keys()` / `.values()`, `set.add()` và khác biệt giữa `set.remove(x)` (ném `KeyError`) với `set.discard(x)` (an toàn).
  - `phase-00-02.json:646`: `ex-p01-08-set-diff` yêu cầu gọi `sorted(...)` trước khi `lesson-p01-10` giới thiệu `sorted()` (nên chú thích nhanh 1 dòng về `sorted(iterable)` ngay trong bài hoặc đề bài).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-00-02.json:566,571`: Hint L4 của `ex-p01-08-word-freq` bị hỏng văn bản ('biểu thức tương ứng thay thế gọn pattern kiểm tra biểu thức tương ứng'), còn Hint L5 đưa thẳng biểu thức đáp án `` `counts.get(lb, 0) + 1` `` cho bài chỉ điền 1 từ `get` (`V3-ACAD-003`).
  - `phase-00-02.json:623,628,633`: Ở bài `L5 COLD_START` `ex-p01-08-set-diff`, Hint L2 + L3 ghép lại đã ra toàn bộ code, còn Hint L4 in thẳng lời giải nguyên văn: `trả sorted(set(train_ids) & set(test_ids)).` (`AUD-11`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Đổi `prerequisites` của `lesson-p01-08` sang `["lesson-p01-07"]`.
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (`lesson-p01-08.json:28`) lên >= 220 từ bao phủ `k in d`, `.keys()`/`.values()`/`.items()`, `set.add()`/`discard()` và giới thiệu `sorted(iterable)` trước khi vào bài tập.
  - [ ] Viết lại Hint L4–L5 của `ex-p01-08-word-freq` (`phase-00-02.json:566-571`) và khử lộ code ở Hint L2–L4 của `ex-p01-08-set-diff` (`lines 623-633`).

### Batch 02 — Hàm, Phạm vi LEGB, File/JSON, Ngoại lệ, OOP, Debug & Pytest (`lesson-p01-09..16`)

#### `010` · `lesson-p01-09` — Hàm, Tham số mặc định & Bẫy Mutable Default (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-09.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-08']` -> `['lesson-p01-08']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p01-09.json:25,28`: Đặt cạnh nhau `void f(vector<int>& v)` của C++ với 'mọi tham số đều truyền tham chiếu đối tượng' mà bỏ qua phép đối chiếu giữa **sửa đối tượng khả biến tại chỗ (`v.append(1)`)** với **gán lại nhãn cục bộ (`v = [1]`)** dễ làm sinh viên C++ hiểu lầm Python truyền tham chiếu biến `T&`.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-09.json:21,28,33`: Mục tiêu 4 cam kết dạy `type hints` (`-> float`, `list[int] | None`), nhưng toàn bộ phần giải thích (`93` từ, `V3-ACAD-010`), ví dụ từng bước và `runnableCodeExample` không có nổi một chữ ký hàm mang `type hints`!
  - Độ trễ cấu trúc: Mãi tới Bài 9 mới chính thức dạy `def`, sau khi người học đã phải chạm trán `def` và `type hints` suốt 8 bài trước.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - Thiếu hoàn toàn bài tập `L5 COLD_START` (`V3-ACAD-011`) — không có bài nào yêu cầu tự viết hàm kết hợp tham số từ khóa, `type hints` hoặc `**kwargs` từ trang trắng.
  - `phase-00-02.json:700`: Hint L4 của `ex-p01-09-fix-mutable-default` bị hỏng văn bản ('Dùng biểu thức tương ứng sentinel...').
  - `phase-00-02.json:759`: Hint L4 của `ex-p01-09-predict-default-trap` là văn mẫu chung chung.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (`lesson-p01-09.json:28`) lên >= 250 từ, bổ sung: (a) ví dụ 6 dòng phân biệt rõ `v.append(9)` (đổi bản gốc) vs `v = [9]` (chỉ đổi nhãn cục bộ, khác C++ `vector<int>&`), và (b) mục hướng dẫn `type hints` Python 3.10+ (`list[float] | None = None -> list[float]`).
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` yêu cầu tự viết hàm cấu hình thí nghiệm có `type hints`, sentinel `None` và `**kwargs`.
  - [ ] Viết lại Hint L4 của `ex-p01-09-fix-mutable-default` (`phase-00-02.json:700`) và `ex-p01-09-predict-default-trap` (`line 759`).

#### `011` · `lesson-p01-10` — Phạm vi LEGB, Lambda & List/Dict Comprehensions (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-10.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-09']` -> `['lesson-p01-09']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-10.json:14-15,24,27-30`: Hứa dạy LEGB, `nonlocal`, `global` và đặt tên ví dụ 'kiểm chứng LEGB' nhưng không hề có ví dụ code minh họa hàm lồng nhau (`Enclosing`), lỗi `UnboundLocalError`, hay bẫy closure muộn `[lambda x: x + i for i in range(3)]`.
  - `phase-00-02.json:851,903`: `ex-p01-10-dict-comp-filter` đặt tiêu đề 'bằng lambda và Dict Comprehension' nhưng đề bài lại yêu cầu trả về `list[str]` và `referenceSolution` dùng 2 List Comprehensions chứ không hề dùng Dict Comprehension!
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - Không có bài tập nào kiểm tra quy tắc phạm vi biến LEGB / `UnboundLocalError` hay Dict Comprehension thực sự.
  - `phase-00-02.json:906`: **Lỗi Negative Mutant sai tên hàm**: Hàm cần kiểm thử là `top_passed_names`, nhưng `negativeMutants[0]` định nghĩa `def filter_and_sort(...)` -> trượt do `NameError` chứ không kiểm chứng được test case bắt lỗi quên sắp xếp!
  - `phase-00-02.json:890,895`: `ex-p01-10-dict-comp-filter` bị hỏng Hint L4 ('biểu thức tương ứng') và lộ gần như trọn vẹn code ở Hint L5; `ex-p01-10-list-comp` Hint L5 (`line 828`) xóa mất khung `[___ for x in nums if ___]` của `starterCode`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung đoạn code minh họa thực tế quy tắc LEGB + cách tránh `UnboundLocalError` vào `stepByStepExplanationMarkdownVi` và `runnableCodeExample` (`lesson-p01-10.json:24-35`).
  - [ ] Cập nhật `ex-p01-10-dict-comp-filter` (hoặc thêm 1 bài `PREDICT_OUTPUT` về LEGB/closure) sao cho thực sự kiểm tra cả Dict Comprehension lẫn LEGB.
  - [ ] Đổi tên hàm trong `negativeMutants[0]` (`phase-00-02.json:906`) thành `def top_passed_names`, sửa Hint L4–L5 của cả hai bài tập.

#### `012` · `lesson-p01-11` — Đọc/ghi tệp với with open, pathlib & JSON (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `35p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-11.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-10']` -> `['lesson-p01-10']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-11.json:28`: **Bài học bị cắt cụt nội dung trọng tâm (`78` từ, `V3-ACAD-010`)**: Dưới tiêu đề `### 1. Bắt buộc ghi encoding="utf-8" trên Windows 11`, khối code dừng đột ngột ở `metrics_path = Path("runs") / "exp01" / "metrics.json"` mà quên viết khối `with open(metrics_path, "w", encoding="utf-8") as f:` cũng như giải thích `'r'`, `'w'`, `'a'`! Điều này đẩy sinh viên vào `mini-p01-cli-tracker` (yêu cầu lưu/đọc file JSON) mà chưa từng thấy cú pháp `with open` trọn vẹn một lần nào!
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - Độ phủ kiểm tra bằng 0 đối với `with open(..., encoding="utf-8")`, `Path.write_text`/`read_text`, `json.dump`/`json.load` và chế độ `'r'`/`'w'`/`'a'`.
  - `phase-00-02.json:957,962`: `ex-p01-11-json-summary` bị hỏng Hint L4 ('biểu thức tương ứng') và lộ nguyên đáp án điền khuyết `ensure_ascii=False` ở Hint L5 (`V3-ACAD-003`).
  - `phase-00-02.json:1024`: Hint L4 của bài `COLD_START` `ex-p01-11-safe-path-join` lộ nguyên văn code đáp án: `trả str(PurePosixPath(root) / exp_name / f'epoch_{epoch}.pt').` (`AUD-11`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Viết đầy đủ mục `with open(..., mode, encoding="utf-8") as f:` (so sánh `'r'`, `'w'`, `'a'`, `json.dump`/`json.load` và `path.parent.mkdir(parents=True, exist_ok=True)`) trong `stepByStepExplanationMarkdownVi` (`lesson-p01-11.json:28`) và minh họa đọc/ghi tệp thật trên `/tmp` trong `runnableCodeExample`.
  - [ ] Bổ sung hoặc nâng cấp bài tập để kiểm tra đọc/ghi tệp JSON UTF-8 thật với `with open(..., encoding="utf-8")` trong sandbox Pyodide.
  - [ ] Sửa Hint L4–L5 của `ex-p01-11-json-summary` (`phase-00-02.json:957-962`) và khử lộ code ở Hint L4 của `ex-p01-11-safe-path-join` (`line 1024`).

#### `013` · `lesson-p01-12` — Ngoại lệ (try/except/finally) & Xử lý lỗi an toàn (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `35p -> thực tế 40p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-12.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-09']` -> `['lesson-p01-09']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-12.json:21,28`: Mục tiêu 4 nêu 'Hiểu triết lý EAFP của Python so với kiểm tra trước LBYL trong C' nhưng phần thân bài (`102` từ, `V3-ACAD-010`) không hề giải thích hai chữ viết tắt EAFP / LBYL là gì hay cho ví dụ so sánh!
  - `lesson-p01-12.json:28,33`: Thiếu khối code mẫu minh họa đầy đủ cả 4 nhánh `try / except / else / finally` hoạt động cùng nhau.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-00-02.json:1132-1137, 1174`: **Lỗ hổng kép Test Case + Negative Mutant ở `ex-p01-12-custom-validation`**: `tc-2` chỉ gọi `validate_split_ratios(0.8, 0.3, 0.0)` (vừa có tổng `1.1 != 1.0` vừa có `0.0 <= 0`), nên một hàm viết thiếu hoàn toàn kiểm tra số âm/0 (chỉ kiểm tra `abs(sum - 1.0) > 1e-6`) vẫn ĐẠT 100% test với bộ phản ví dụ như `(1.2, -0.1, -0.1)`! Tệ hơn, `negativeMutants[0]` vốn định kiểm tra lỗi bỏ quên `<= 0` nhưng lại gõ sai tên hàm thành `def validate_splits(...)` (trượt giả do `NameError`!) và trả `bool` thay vì `raise ValueError`!
  - `phase-00-02.json:1163`: Hint L5 của `ex-p01-12-custom-validation` lộ nguyên dòng code điều kiện và `raise ValueError(...)`.
  - `phase-00-02.json:1081,1091,1096`: Ở `ex-p01-12-safe-parse` (chỉ có 1 chỗ trống `except ___:`), cả Hint L2 lẫn L4 đều nói thẳng đáp án `ValueError`, còn Hint L5 lại đục thêm 2 lỗ trống vào code đã cho.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (`lesson-p01-12.json:28`) bổ sung khối code đầy đủ `try / except / else / finally` và giải thích rõ EAFP vs LBYL kèm ví dụ Python vs C/C++.
  - [ ] Sửa `tc-2` của `ex-p01-12-custom-validation` (`phase-00-02.json:1136`) kiểm tra riêng biệt hai ca lỗi: (a) tổng bằng `1.0` nhưng có tỷ lệ `<= 0` như `(1.0, 0.0, 0.0)` và `(1.2, -0.1, -0.1)`, và (b) cả 3 tỷ lệ `> 0` nhưng tổng khác `1.0` như `(0.5, 0.3, 0.3)`. Đồng thời sửa `negativeMutants[0]` (`line 1174`) đúng tên hàm `def validate_split_ratios`.
  - [ ] Khử lộ đáp án ở Hint L2, L4, L5 của `ex-p01-12-safe-parse` và Hint L5 của `ex-p01-12-custom-validation`.

#### `014` · `lesson-p01-13` — Module, Package & Thư viện chuẩn Python (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `30p -> thực tế 35p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-13.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-11']` -> `['lesson-p01-11']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-13.json:28`: `stepByStepExplanationMarkdownVi` ngắn (`101` từ, `V3-ACAD-010`), không có đoạn code mẫu minh họa cách viết `if __name__ == "__main__":` chuẩn mực hay cách dùng `defaultdict(list)` / `heapq` đã nêu ở Mục tiêu 1–2.
  - `lesson-p01-13.json:70`: Gắn nhầm `vocabularyKeys: ["term-p01-dataclass"]` (thuộc về `lesson-p01-14`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - Thiếu hoàn toàn bài tập `L5 COLD_START` (`V3-ACAD-011`) — sinh viên không được tự tay viết bài toán dùng `collections.deque` / `defaultdict` / `Counter` từ đầu.
  - `phase-00-02.json:1225,1230`: Hint L4 và Hint L5 của `ex-p01-13-counter-stdlib` đều in nguyên văn biểu thức đáp án `Counter(labels).most_common(1)[0][0]` (`AUD-11`).
  - `phase-00-02.json:1292`: Hint L4 của `ex-p01-13-math-isclose` bị hỏng nặng với 3 cụm 'biểu thức tương ứng' (`V3-ACAD-003`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (`lesson-p01-13.json:28`) thêm mẫu code `if __name__ == "__main__":` và ví dụ ngắn `defaultdict(list)` + `heapq`; cập nhật `vocabularyKeys` đúng chủ đề module/stdlib.
  - [ ] Thêm 1 bài tập `L5 COLD_START` sử dụng `collections.defaultdict` hoặc `deque`.
  - [ ] Sửa Hint L4–L5 của `ex-p01-13-counter-stdlib` (`phase-00-02.json:1225-1230`) và viết lại Hint L4 bị hỏng của `ex-p01-13-math-isclose` (`line 1292`).

#### `015` · `lesson-p01-14` — OOP cơ bản: Class, self, __init__ & @dataclass (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-14.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-13']` -> `['lesson-p01-13']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-14.json:20,24`: **Lỗ hổng kiến thức tiên quyết cho PyTorch (`Phase 5`)**: `careerRelevanceVi` ghi rõ hiểu `super().__init__()` là điều kiện bắt buộc để viết `nn.Module`, nhưng phần giải thích (`81` từ, `V3-ACAD-010`), ví dụ và bài tập hoàn toàn KHÔNG dạy kế thừa `class Sub(Base):` và `super().__init__()`! Đến `lesson-p05-03`, sinh viên sẽ gặp `class MLP(nn.Module): def __init__(self): super().__init__()` mà chưa từng được học.
  - `lesson-p01-14.json:17,27`: Mục tiêu 4 và tiêu đề ví dụ ghi `__repr__`, nhưng code lại cài `__getitem__` mà chưa giải thích giao thức indexing `__getitem__` trong phần lý thuyết.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-00-02.json:1313-1378`: Dù mang ID `ex-p01-14-dataclass-config`, bài tập chỉ sửa class thường `MetricsHistory` mà hoàn toàn không kiểm tra `@dataclass` hay `field(default_factory=list)`.
  - `phase-00-02.json:1375`: **Lỗi Negative Mutant sai tên lớp**: Lớp cần kiểm thử là `MetricsHistory`, nhưng `negativeMutants[0]` lại khai báo `class MetricBuffer:` -> trượt do `NameError`!
  - `phase-00-02.json:1359`: Hint L4 của `ex-p01-14-dataclass-config` bị hỏng văn bản ('trong biểu thức tương ứng').
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (`lesson-p01-14.json:24`) lên >= 250 từ để dạy đủ 3 trụ cột: (1) Class vs Instance attributes, (2) Kế thừa cơ bản `class CustomModule(BaseModule): def __init__(self): super().__init__()`, và (3) `@dataclass` với `field(default_factory=list)` + dunder `__len__`, `__getitem__`, `__repr__`.
  - [ ] Sửa tên lớp trong `negativeMutants[0]` (`phase-00-02.json:1375`) thành `class MetricsHistory:`, sửa Hint L4 (`line 1359`), và cập nhật bài tập (hoặc bổ sung test) để kiểm tra thực tế `@dataclass` / `field(default_factory=list)`.

#### `016` · `lesson-p01-15` — Đọc Traceback & Tự gỡ lỗi không phụ thuộc AI (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-15.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-12', 'lesson-p01-14']` -> `['lesson-p01-12', 'lesson-p01-14']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p01-15.json:21,29`: Mục tiêu 3 hứa phân biệt 6 loại lỗi cốt lõi của Python nhưng `stepByStepExplanationMarkdownVi` chỉ giải thích 2 mẫu (`NoneType` `TypeError` và `KeyError`), thiếu bảng tra cứu nhanh triệu chứng & cách khoanh vùng cho cả 6 lỗi.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - Thiếu bài tập `L5 COLD_START` (`V3-ACAD-011`) — nên có 1 bài đưa vào đoạn Traceback nhiều tầng thực tế hoặc yêu cầu tự viết hàm trích xuất/bảo vệ pipeline dữ liệu nhiều bước không có khung sẵn.
  - `phase-00-02.json:1493,1560`: Cả hai bài tập (`ex-p01-15-debug-traceback` và `ex-p01-15-fix-nested-dict`) đều bị hỏng Hint L4 với các cụm 'biểu thức tương ứng' (`V3-ACAD-003`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung bảng phân biệt nhanh 6 ngoại lệ cốt lõi (`SyntaxError`, `NameError`, `TypeError`, `IndexError`, `KeyError`, `ValueError`) kèm ví dụ dòng lỗi điển hình vào `stepByStepExplanationMarkdownVi` (`lesson-p01-15.json:29`).
  - [ ] Nâng cấp hoặc bổ sung 1 bài tập `L5 COLD_START` tự gỡ lỗi/viết hàm phòng vệ call stack nhiều tầng.
  - [ ] Viết lại Hint L4 bị hỏng ở cả `ex-p01-15-debug-traceback` (`phase-00-02.json:1493`) và `ex-p01-15-fix-nested-dict` (`line 1560`).

#### `017` · `lesson-p01-16` — Kiểm thử với assert/pytest & Chuẩn bị CLI Checkpoint (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-01/lesson-p01-16.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-15']` -> `['lesson-p01-15']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `phase-00-02.json:1581-1714`: **Lệch mục tiêu thực hành**: Bài học dạy viết unit test với `assert` / `pytest` (và bài 1 còn mang tên `ex-p01-16-assert-suite`), nhưng cả 2 bài tập chỉ bắt người học viết hàm nghiệp vụ (`compute_precision`, `tally_study_logs`) chứ không có bài nào yêu cầu người học tự viết bộ `test_*` dùng `assert` để bắt hàm lỗi (mutation testing thực hành)!
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-00-02.json:1657` vs `1673`: **Đặc tả đề bài thiếu yêu cầu của Hidden Test**: Đề bài `ex-p01-16-cli-checkpoint-core` chỉ ghi trả về `"remaining": int` mà KHÔNG hề nói khi `total > budget` phải kẹp `remaining` về `0` (`max(0, budget - total)`). Người học viết hợp lệ `budget - total` sẽ qua test hiện `tc-1` nhưng trượt oan ở test ẩn `tc-2` (`tally_study_logs([('dl', 500)])['remaining'] == 0`)!
  - `phase-00-02.json:1700`: **Lỗi cú pháp Python trong Hint L5**: Khung gợi ý của `ex-p01-16-cli-checkpoint-core` in `total + = ___` (dư khoảng trắng giữa `+` và `=`), người học điền vào khung sẽ gặp `SyntaxError: invalid syntax` ngay lập tức!
  - `phase-00-02.json:1711`: **Lỗi Negative Mutant sai tên hàm**: Hàm cần viết là `tally_study_logs`, nhưng `negativeMutants[0]` lại định nghĩa `def summarize_study_log(...)` -> trượt giả do `NameError`!
  - `phase-00-02.json:1627,1632,1685,1695`: Hỏng Hint L4 ('biểu thức tương ứng') ở cả 2 bài, lộ công thức ở Hint L2 bài 2 (`line 1685`), và đục thêm lỗ trống ở Hint L5 bài 1 (`line 1632`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Thiết kế lại `ex-p01-16-assert-suite` thành bài tập nơi người học **trực tiếp viết các câu lệnh `assert`** (bao phủ happy path, ca biên rỗng/chia 0, và bắt ngoại lệ `ValueError`) được chấm bằng cách chạy bộ test của người học chống lại cả hàm đúng lẫn các hàm buggy!
  - [ ] Bổ sung rõ quy tắc kẹp `remaining = max(0, budget - total)` vào `promptMarkdownVi` của `ex-p01-16-cli-checkpoint-core` (`phase-00-02.json:1657`).
  - [ ] Sửa lỗi cú pháp `total + = ___` thành `total += ___` ở Hint L5 (`line 1700`), đổi tên hàm trong `negativeMutants[0]` (`line 1711`) thành `def tally_study_logs`, và viết lại các Hint L2/L4/L5 bị hỏng hoặc lộ đáp án.

### Batch 03 — Phase 2: Kỹ thuật Phần mềm, NumPy, Pandas, SQLite & HTTP (`lesson-p02-01..10`)

#### `018` · `lesson-p02-01` — Terminal Windows 11 PowerShell & Hệ thống tệp (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `30p -> thực tế 35p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p01-mastery']` -> `['assess-p01-mastery']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lệch mục tiêu - nội dung tại lesson-p02-01.json:18: learningObjectivesVi tuyên bố dạy 'quản lý tiến trình trên PowerShell Windows 11' nhưng toàn bộ bài học không có bất kỳ lệnh xem/dừng tiến trình nào (như Get-Process, Stop-Process, Ctrl+C).
  - Lệch nhãn executionRuntime tại lesson-p02-01.json:14: khai báo 'LOCAL_PYTHON_CPU' nhưng runnableCodeExample chỉ dùng pathlib.PureWindowsPath (stdlib) chạy tốt trên trình duyệt và bài tập code ex-p02-01-venv-path-check lại dùng 'PYODIDE_BROWSER'.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Nén giải thích quá mức: stepByStepExplanationMarkdownVi chỉ có 110 từ và workedExampleMarkdownVi chỉ có 20 từ; chưa giải thích cơ chế Get-Location/Set-Location, Get-Process/Stop-Process hay cách xử lý khi đường dẫn chứa khoảng trắng đi kèm toán tử gọi lệnh '& "D:\...\python.exe"' trong PowerShell (nếu chỉ viết '"D:\...\python.exe" --version' không có toán tử '&' sẽ báo lỗi ParserError trên PowerShell!).
  - [HIGH] Nhảy bước tiên quyết ở bài tập ex-p02-01-powershell-sep (phase-00-02.json:1729): kiểm tra cú pháp 'python -m venv .venv' trước khi bài lesson-p02-03 giới thiệu mô-đun venv.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [CRITICAL — V3-ACAD-003] Hỏng gợi ý sư phạm tại ex-p02-01-venv-path-check: Hint L4 (phase-00-02.json:1818) chứa cụm vô nghĩa 'tránh nhầm với file như biểu thức tương ứng' kèm 4 bước văn mẫu rỗng; Hint L5 (dòng 1823) xóa bớt code có sẵn thành nhiều dấu '___' hơn starterCode; Hint L2 (dòng 1808) lộ trực tiếp '.split("/")'.
  - [HIGH — V3-ACAD-011] Thiếu bài tập tự viết từ trang trắng (L5 COLD_START) và thiếu bài tập biến thể; ex-p02-01-venv-path-check chỉ có 2 test cases.
  - [CRITICAL — V3-ACAD-002/007] Chịu ảnh hưởng lỗ hổng hệ thống mở khóa qua nút 'Đánh dấu đã đọc' và đoán mò MCQ không giới hạn.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung giải thích toán tử gọi lệnh '& "D:\Code Web\StudyAI\.venv\Scripts\python.exe"' trên PowerShell (vì đặt chuỗi ngoặc kép đứng đầu dòng không có '&' trên PowerShell chỉ in ra chuỗi chứ không thực thi!) và bổ sung mục quản lý tiến trình cơ bản (Get-Process python, Stop-Process) khớp learningObjectivesVi (nâng stepByStepExplanation lên ~250-350 từ).
  - [ ] Đổi bài ex-p02-01-powershell-sep sang kiểm tra đúng nội dung PowerShell của bài 1 (ví dụ nối lệnh ';', '$LASTEXITCODE', toán tử '&' với đường dẫn có dấu cách) thay vì hỏi trước 'python -m venv' của bài 3.
  - [ ] Viết lại toàn bộ hints L2, L4, L5 của ex-p02-01-venv-path-check (xóa sạch 'biểu thức tương ứng' và văn mẫu), bổ sung >= 3 test cases (thêm ca biên '.venv_notes/python.exe' -> False) và thêm 1 bài L5 COLD_START (ví dụ hàm chuẩn hóa & xây dựng lệnh chạy PowerShell an toàn với toán tử '&' khi đường dẫn chứa dấu cách).

#### `019` · `lesson-p02-02` — Git & GitHub: Branch, Merge & .gitignore cho dự án AI (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 40p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p02-01']` -> `['lesson-p02-01']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Bất nhất nhỏ giữa lý thuyết và code tại lesson-p02-02.json:24 vs 29: mẫu .gitignore chuẩn dùng '.env' (bắt cả '.env' gốc) và '.env.*' trong khi code mẫu viết '*.env'; ngoài ra ex-p02-02-gitignore-rules dùng p.startswith('.venv/') sẽ bỏ lọt đường dẫn Windows '.venv\x' hoặc 'sub/.venv/x'.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Giải thích quá cô đọng (100 từ): không minh họa khối xung đột thật gồm '<<<<<<< HEAD', '=======', '>>>>>>> exp/...' nên sinh viên chưa từng gặp merge conflict không thể hình dung cách sửa tệp Python bị đánh dấu xung đột.
  - [MEDIUM] Nhãn executionRuntime='LOCAL_PYTHON_CPU' gây nhầm lẫn với phạm vi chạy code mẫu (chỉ dùng fnmatch trong stdlib).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH — V3-ACAD-003/AUD-11] Lộ đáp án trực tiếp trong thang gợi ý của ex-p02-02-gitignore-rules: Hint L2 nêu 'str.endswith(tuple_of_suffixes)', Hint L4 viết nguyên câu code 'not p.startswith(".venv/") and not p.endswith((".pt", ".env"))', Hint L5 đưa nguyên cụm đáp án.
  - [HIGH — V3-ACAD-011] Không có bài tập L5 COLD_START nào cho bài 40 phút; bài ex-p02-02-branch-conflict đặt tên 'branch-conflict' nhưng hoàn toàn không kiểm tra kỹ năng xử lý Merge Conflict (mục tiêu số 3 bị bỏ trống không có bài kiểm tra).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~280-350 từ) bổ sung ví dụ trực quan một đoạn xung đột '<<<<<<< HEAD ... ======= ... >>>>>>> feat/...' trong file cấu hình Python và các bước giải quyết + chạy test trước khi commit.
  - [ ] Sửa lại gợi ý L2-L5 của ex-p02-02-gitignore-rules để không lộ thẳng cú pháp '.endswith((".pt", ".env"))', đồng thời chuẩn hóa dấu '\' -> '/' và mở rộng test cases.
  - [ ] Bổ sung 1 bài tập L5 COLD_START thực chất kiểm tra Mục tiêu 3 (ví dụ viết hàm 'has_unresolved_conflict_markers(source_text: str) -> bool' phát hiện thẻ '<<<<<<<', '=======', '>>>>>>>' bị bỏ sót trước khi commit).

#### `020` · `lesson-p02-03` — Môi trường ảo .venv trên Python 3.13.2 & Quản lý gói (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `35p -> thực tế 40p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p02-01']` -> `['lesson-p02-01']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lỗi thuật toán phân tích ràng buộc phiên bản trong runnableCodeExample (lesson-p02-03.json:33-37): kiểm tra chuỗi con theo thứ tự cố định ['==', '>=', '<='] thay vì tìm vị trí toán tử xuất hiện đầu tiên trong dòng (hoặc tách dấu ',' theo PEP 440), dẫn đến tách sai tên gói khi viết 'pkg<=9.0,>=8.0' và bỏ sót '~=', '!=', '<', '>'.
  - Thiếu nội dung cho Mục tiêu 4 (lesson-p02-03.json:21): hứa dạy kiểm tra dung lượng RAM 16GB / ổ cứng trước khi cài đặt các gói nặng (như wheel torch CUDA ~2.5GB cần ~5-6GB trống lúc giải nén pip) nhưng thân bài bỏ trống hoàn toàn.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ dài 95 từ; chưa hướng dẫn cụ thể lệnh cài PyTorch CUDA trên Windows 11 RTX 4060 ('--index-url') và cách xử lý comment nội dòng ('pkg==1.0 # note') trong requirements.txt.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [CRITICAL — V3-ACAD-003] Hỏng thang gợi ý ở cả 2 bài tập: ex-p02-03-requirements-pin có Hint L4 văn mẫu rỗng và Hint L5 đục 9 lỗ '___' tệ hơn starterCode 1 lỗ; ex-p02-03-venv-predict gắn nhầm modality PREDICT_OUTPUT và dán văn mẫu trace biến C++ vô nghĩa ở Hint L4/L5.
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START; bài FILL_BLANK hiện tại chỉ bắt gõ lại tên biến 'ops' đã khai báo cách đó 5 dòng.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa runnableCodeExample (lesson-p02-03.json:33) tách tên gói và danh sách ràng buộc phiên bản đúng chuẩn PEP 440 (ví dụ dùng regex hoặc tìm vị trí đầu tiên của các toán tử '===', '~=', '==', '!=', '<=', '>=', '<', '>' sau khi cắt bỏ inline comment '#').
  - [ ] Bổ sung mục kiểm tra dung lượng đĩa trống (ví dụ Get-PSDrive C hoặc shutil.disk_usage) và lưu ý kích thước wheel PyTorch CUDA (~2.5GB) khớp Mục tiêu 4 (mở rộng giải thích lên ~250-320 từ).
  - [ ] Nâng cấp ex-p02-03-requirements-pin hoặc bổ sung bài L5 COLD_START tự viết hàm 'parse_requirements(text: str) -> dict[str, str]' xử lý dòng trống, comment '#' đầu dòng lẫn cuối dòng và kiểm tra ghim phiên bản đầy đủ; đổi ex-p02-03-venv-predict sang modality MCQ với gợi ý L4/L5 đúng chủ đề .venv.

#### `021` · `lesson-p02-04` — Cấu trúc dự án sạch, Cấu hình & Logging chuẩn (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `30p -> thực tế 35p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p02-02', 'lesson-p02-03']` -> `['lesson-p02-02', 'lesson-p02-03']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Sai lệch giữa đặc tả và lời giải chuẩn tại ex-p02-04-config-loader (phase-00-02.json:2093, 2144): đề bài yêu cầu kiểm tra 'seed' (int) nhưng code chuẩn bỏ qua hoàn toàn kiểm tra kiểu int (chấp nhận 'seed': 'bad' hoặc 'seed': True) và gặp lỗi TypeError không mong muốn khi 'lr': null hoặc JSON là mảng.
  - Thiếu giải thích luồng xuất sys.stderr của logging.basicConfig trong runnableCodeExample (lesson-p02-04.json:5, 17, 39): logger.info ghi ra stderr nên không xuất hiện trong expectedOutput (vốn chỉ chụp stdout).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Nén lý thuyết cực mạnh: stepByStepExplanationMarkdownVi chỉ có 71 từ (ngắn thứ nhì toàn Batch 03!), chưa giải thích thang mức độ DEBUG < INFO < WARNING < ERROR < CRITICAL và cách ghi đồng thời ra tệp log thí nghiệm (FileHandler).
  - [LOW] Distractors của quiz qc-p02-04-1 ('nhân đôi dung lượng VRAM GPU', 'biên dịch thành mã máy như C++') quá cực đoan, loại trừ bằng mẹo không cần hiểu bài.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [CRITICAL — V3-ACAD-003] ex-p02-04-config-loader có Hint L4 hỏng chuỗi 'biểu thức tương ứng' + văn mẫu 4 bước và Hint L5 nhiều chỗ trống hơn starterCode; ex-p02-04-structured-log lộ thẳng đáp án f-string ngay tại Hint L1 và Hint L4 (vi phạm AUD-11).
  - [MEDIUM] Bài L5 COLD_START chưa kiểm tra năng lực xác thực cấu hình dataclass/dict hoàn chỉnh mà chỉ kiểm tra f-string của Phase 1.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~250-320 từ): giải thích 5 mức độ log, vì sao basicConfig mặc định ghi ra stderr (hoặc truyền stream=sys.stdout trong ví dụ để expectedOutput hiển thị rõ dòng '[INFO] Bắt đầu thí nghiệm...'), và cách lưu config JSON kèm kết quả mỗi run.
  - [ ] Sửa starterCode, referenceSolution và testCases của ex-p02-04-config-loader để thực sự kiểm tra isinstance(cfg, dict), isinstance(seed, int) and not isinstance(seed, bool), và isinstance(lr, (int, float)) and not isinstance(lr, bool) and lr > 0; viết lại hoàn toàn Hint L4 và Hint L5.
  - [ ] Sửa Hint L1-L4 của ex-p02-04-structured-log để không lộ nguyên văn biểu thức f-string, bổ sung test case kiểm tra thêm tham số seed hoặc nâng cấp bài tập kết hợp xác thực config + định dạng log; viết lại distractors thực tế hơn cho qc-p02-04-1.

#### `022` · `lesson-p02-05` — NumPy nền tảng: ndarray, Vector hóa & Broadcasting (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `50p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p01-mastery', 'lesson-p02-03']` -> `['assess-p01-mastery', 'lesson-p02-03']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lỗ hổng toán học trong bộ test của ex-p02-05-numpy-cosine (phase-00-02.json:2308-2314): chỉ kiểm thử trên các vector thưa 1 chiều khác không ([3,0], [5,0], [1,0], [0,2]) nơi ||v||_1 == ||v||_2 == ||v||_inf == sum(v), khiến hàm tính sai chuẩn (dùng L1 norm hoặc sum) vẫn vượt qua 100% kiểm thử; thiếu hoàn toàn vector đa tọa độ như [3.0, 4.0] và vector ngược hướng (cos = -1.0).
  - Mutant giả (fake negative mutant) tại ex-p02-05-numpy-cosine (phase-00-02.json:2352): hàm yêu cầu tên 'cosine_sim' nhưng mutant khai báo 'def cosine_similarity', làm trình kiểm tra mutant báo PASS giả tạo nhờ lỗi NameError thay vì lỗi chia cho 0.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Nhảy bước kiến thức kép: (a) Bài tập ex-p02-05-numpy-broadcast bắt dùng tham số 'keepdims=True' chưa từng xuất hiện trong bài học; (b) Bài tập ex-p02-05-numpy-cosine bắt cài đặt Tích vô hướng, Chuẩn L2 và Cosine Similarity trước khi học Phase 3 (lesson-p03-01 & lesson-p03-03) mà không có bất kỳ định nghĩa nào trong bài.
  - [HIGH — V3-ACAD-010] Phần giải thích 139 từ còn quá ngắn cho bài nền tảng 50 phút quan trọng nhất Phase 2: thiếu giải thích trực quan trục axis=0 vs axis=1 trên mảng 2D/3D, thiếu 'keepdims=True', và thiếu phân biệt Fancy Indexing / Boolean Masking (trả về Copy) với Basic Slicing (trả về View).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [CRITICAL — V3-ACAD-003] Cả hai bài code ex-p02-05-numpy-broadcast và ex-p02-05-numpy-cosine đều bị hỏng văn bản Hint L4 ('biểu thức tương ứng...'), kèm lộ đáp án 'keepdims=True' ngay ở Hint L1/L2 của bài đầu.
  - [HIGH] Mutant kiểm tra chất lượng test bị vô hiệu hóa do sai tên hàm ('cosine_similarity' != 'cosine_sim').
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~350-450 từ): dạy tường minh cơ chế axis=0 vs axis=1, tham số 'keepdims=True' (đối sánh với reshape/-1/None), bảng phân biệt Basic Slicing (View) vs Boolean Masking/Fancy Indexing (Copy), và liên hệ mảng phẳng contiguous row-major trong C++.
  - [ ] Thay thế ex-p02-05-numpy-cosine (chuyển về đúng chỗ ở Phase 3) bằng một bài L5 COLD_START thuần NumPy Phase 2 (ví dụ: viết hàm 'min_max_normalize_cols(X: np.ndarray) -> np.ndarray' hoặc 'zero_center_and_clip_outliers' dùng vectorization, axis=0, keepdims, np.where và trả về bản sao không làm đổi mảng gốc); nếu vẫn giữ bài cosine ở đâu thì bắt buộc sửa tên hàm mutant và thêm test vector [3.0, 4.0] vs [4.0, 3.0] -> 24/25 = 0.96 cùng vector ngược hướng [-3.0, -4.0] -> -1.0.
  - [ ] Viết lại toàn bộ gợi ý L1-L5 của ex-p02-05-numpy-broadcast (không lộ 'keepdims=True' ở L1/L2, xóa bỏ 'biểu thức tương ứng' ở L4).

#### `023` · `lesson-p02-06` — Pandas: DataFrame, Lọc dữ liệu & GroupBy (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p02-05']` -> `['lesson-p02-05']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Thông tin phiên bản thư viện chưa cập nhật với môi trường Python 3.13 / pandas 3.0.3 tại lesson-p02-06.json:15, 38 và ex-p02-06-filter-rows:2490: trên Pandas 3.0+, Copy-on-Write bật mặc định nên chained assignment 'df[...]["col"] = val' luôn thất bại tất định và phát sinh 'ChainedAssignmentError' thay vì 'SettingWithCopyWarning' của Pandas 1.x/2.x.
  - Thiếu hụt nội dung kỹ thuật đã cam kết tại lesson-p02-06.json:15, 17: không có bất kỳ cú pháp hay ví dụ nào cho '.iloc[row_idx, col_idx]' và 'groupby(...).agg(...)' trong toàn bộ phần lý thuyết lẫn ví dụ.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ có vỏn vẹn 69 từ (ngắn nhất toàn Batch 03!), hoàn toàn không đủ để sinh viên nắm được DataFrame, Series, Index, .loc vs .iloc, isna(), value_counts() và groupby().agg().
  - [HIGH] Đánh tráo thực hành thư viện bằng mô phỏng Python thuần: cả runnableCodeExample lẫn bài tập code duy nhất đều không import pandas dù bài học gắn nhãn LOCAL_PYTHON_CPU và yêu cầu gói pandas.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] 0% bài tập lập trình kiểm tra kỹ năng viết code Pandas thực tế (ex-p02-06-tabular-groupby chỉ kiểm tra vòng lặp dict của Phase 1).
  - [LOW] Quiz qc-p02-06-1 và bài MCQ ex-p02-06-filter-rows kiểm tra trùng một quy tắc boolean '&' duy nhất, bỏ trống kiểm tra .iloc vs .loc và groupby.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~350-450 từ) dạy đầy đủ: khởi tạo/đọc DataFrame, phân biệt '.loc' (nhãn/boolean mask — lưu ý slice '.loc[0:2]' BAO GỒM cả điểm cuối 2!) vs '.iloc' (vị trí nguyên 0-based — '.iloc[0:2]' KHÔNG gồm 2 giống slice Python!), boolean masking '&'/'|', 'groupby().agg()' và cập nhật giải thích Copy-on-Write / ChainedAssignmentError trên Pandas 3.0 song song với lưu ý SettingWithCopyWarning khi đọc tài liệu cũ Pandas 2.x.
  - [ ] Viết lại runnableCodeExample dùng 'import pandas as pd' thật (khớp nhãn LOCAL_PYTHON_CPU và gói pandas 3.0.3 có sẵn), in rõ kết quả lọc '.loc' và tổng hợp '.groupby(...).agg(...)'.
  - [ ] Nâng cấp bài tập thực hành để có bài viết code Pandas thật (hoặc nếu Pyodide trình duyệt chưa gói pandas thì phân tách rõ 1 bài chạy local .venv với pandas thật và 1 bài trên trình duyệt, đồng thời đổi quiz/MCQ để phủ cả bẫy '.loc[0:2]' vs '.iloc[0:2]' và 'groupby').

#### `024` · `lesson-p02-07` — Trực quan hóa dữ liệu & Loss Curve với Matplotlib (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `35p -> thực tế 40p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p02-05']` -> `['lesson-p02-05']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Trích dẫn sai nguồn tham khảo tại lesson-p02-07.json:75-78: gắn 'src-data-numpy-learn' và 'src-data-kaggle-learn' nhưng các chương khai báo của 2 nguồn này trong SOURCE_CATALOG.json chỉ dạy NumPy, Pandas, Data Cleaning và SQL, hoàn toàn không dạy Matplotlib.
  - Mutant kiểm thử giả tại ex-p02-07-loss-trend (phase-00-02.json:2602): negativeMutants[0] khai báo sai tên hàm 'best_epoch' thay vì 'best_checkpoint_epoch' (gây NameError giả tạo).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-004] Nút cụt đồ thị tiên quyết (DAG Dead-End): trong CURRICULUM_GRAPH.json, lesson-p02-07 có bậc ra bằng 0 (out-degree = 0), không nối vào bất kỳ bài học, dự án hay cổng đánh giá assess-p02-mastery nào.
  - [HIGH] Nhảy bước khái niệm nặng ở Tuần 4: chưa học hàm mất mát (Phase 3), chưa học Bias-Variance (lesson-p04-06) hay Backprop/Gradient (Phase 5), nhưng bài học và bài tập ex-p02-07-early-stop-check đã dùng các thuật ngữ 'Underfitting (High Bias)', 'Overfitting (High Variance)', 'Exploding Gradient' không kèm giải thích nền tảng; ngược lại bỏ quên các biểu đồ dữ liệu cốt lõi của Phase 2 (Histogram phân phối, Boxplot/Scatter phát hiện ngoại lai, Bar chart kiểm tra lệch nhãn).
  - [HIGH — V3-ACAD-010] Giải thích ngắn (112 từ) và ví dụ chạy không dùng Matplotlib.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH — V3-ACAD-003] ex-p02-07-early-stop-check gắn sai modality PREDICT_OUTPUT và dán văn mẫu trace biến C++ vô nghĩa ở Hint L4/L5.
  - [MEDIUM] Cổng assess-p02-mastery hoàn toàn không có câu hỏi nào kiểm tra kiến thức trực quan hóa / Matplotlib của lesson-p02-07.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Nối cạnh tiên quyết từ lesson-p02-07 vào lộ trình hội tụ của Phase 2 (ví dụ vào lesson-p02-08 hoặc assess-p02-mastery) trong CURRICULUM_GRAPH.json và bổ sung 1 câu hỏi kiểm tra Matplotlib OO API / đọc biểu đồ trong assess-p02-mastery.
  - [ ] Bổ sung nguồn chính thức 'Matplotlib Quick Start Guide (matplotlib.org/stable/users/explain/quick_start.html)' vào SOURCE_CATALOG.json (sau khi xác minh HTTP) hoặc ghi chú trung thực nguồn tài liệu chính thức.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~300-380 từ): bổ sung cách vẽ Histogram/Bar/Scatter để khám phá dữ liệu bẩn & lệch lớp (phục vụ ngay Phase 2), giải thích tự chứa nhẹ nhàng khái niệm Epoch & Loss khi vẽ đường cong theo dõi mà không ném thuật ngữ 'High Bias / High Variance / Exploding Gradient' chưa học.
  - [ ] Sửa tên hàm trong negativeMutants[0] của ex-p02-07-loss-trend thành 'best_checkpoint_epoch', đổi modality + viết lại Hint L4/L5 cho ex-p02-07-early-stop-check (bỏ 'High Bias/Variance/Exploding Gradient' hoặc giải thích tự chứa), và cài gói matplotlib vào .venv chuẩn để có ví dụ Matplotlib thật.

#### `025` · `lesson-p02-08` — Làm sạch dữ liệu & Scaling (kèm ranh giới chống Data Leakage) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p02-06']` -> `['lesson-p02-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Bỏ trống hoàn toàn phần lý thuyết & công thức của Mục tiêu 1 (lesson-p02-08.json:21): không giải thích khi nào dùng median thay cho mean (phân phối lệch / có ngoại lai), không dạy công thức phân vị Q1, Q3, IQR = Q3 - Q1 và ngưỡng [Q1 - 1.5*IQR, Q3 + 1.5*IQR] dù Mini-Project 2 (mini-p02-data-cleaner) yêu cầu cài đặt chính xác công thức này!
  - Thiếu cảnh báo sai lệch mặc định ddof giữa NumPy/scikit-learn (np.std ddof=0) và Pandas (Series.std ddof=1) dù bài học liệt kê requiredPackages=['numpy', 'pandas'].
  - Lỗi biên tập phương án nhiễu tại ex-p02-08-mcq-leak-trap (phase-00-02.json:2741 vs 2746): đề bài hỏi cột 'income' nhưng đáp án A lại viết cột 'age'.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-004] Lỗi cấu trúc DAG nghiêm trọng: trong CURRICULUM_GRAPH.json, lesson-p02-08 có bậc ra bằng 0, không được khai báo làm tiên quyết của 'mini-p02-data-cleaner' hay 'assess-p02-mastery', cho phép người học nhảy thẳng vào làm Mini-Project làm sạch dữ liệu và thi câu p02-q4/p02-q5 mà chưa học bài này!
  - [HIGH — V3-ACAD-010] Giải thích chỉ có 114 từ, thiếu nửa đầu chủ đề 'Làm sạch dữ liệu' trong chính tên bài học.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Cả 2 negativeMutants của ex-p02-08-scale-no-leak (dòng 2727-2728) dùng sai tên hàm 'safe_standardize' thay vì 'scale_features' (vô hiệu hóa kiểm tra độ chặt của test suite).
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START (ví dụ tự viết hàm điền khuyết median + kẹp IQR hoặc Min-Max scaling không rò rỉ để bắc cầu sang Mini-Project 2 và câu thi p02-q5).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Trong CURRICULUM_GRAPH.json và PROJECTS_STUDIO.json, bổ sung ngay 'lesson-p02-08' vào mảng prerequisites của 'mini-p02-data-cleaner'.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~350-450 từ): bổ sung đầy đủ (a) Xử lý giá trị thiếu bằng median của tập train (vì sao median bền vững trước ngoại lai hơn mean), (b) Phát hiện & kẹp ngoại lai bằng IQR = Q3 - Q1 trên tập train (chuẩn bị trực tiếp cho Mini-Project 2), (c) Xử lý ca biên x_max == x_min trong Min-Max Scaling, và (d) Ghi chú rõ sự khác biệt ddof=0 (np.std / sklearn StandardScaler) vs ddof=1 (pandas .std()).
  - [ ] Sửa tên hàm cả 2 negativeMutants trong ex-p02-08-scale-no-leak thành 'scale_features', sửa chữ 'age' -> 'income' ở ex-p02-08-mcq-leak-trap, giảm lộ code ở Hint L2, và bổ sung 1 bài L5 COLD_START về điền thiếu median + kẹp ngoại lai không rò rỉ dữ liệu.

#### `026` · `lesson-p02-09` — SQL cơ bản cho Dữ liệu & AI (SQLite) (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-09.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p02-06']` -> `['lesson-p02-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lỗi cú pháp SQL trong gợi ý L5 của ex-p02-09-sqlite-query (phase-00-02.json:2842): viết 'WHERE acc > = ___' (tách dấu '>' và '=' thành hai token không hợp lệ trong SQLite, gây OperationalError: near '=': syntax error) kèm chuỗi chưa đóng dấu nháy kép.
  - Lệch trích dẫn nguồn tại lesson-p02-09.json:74-77: gắn 'src-tool-mit-missing' (không dạy SQL) và bỏ sót 'src-data-kaggle-learn' (có chương Intro to SQL: Select, Group By, Joins đã liên kết ngược về lesson-p02-09 trong SOURCE_CATALOG.json).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Phần giải thích (145 từ) đi thẳng vào 2 bẫy nâng cao (placeholder '?' và LEFT JOIN + COUNT(col)) mà chưa có 1 mục ngắn nhắc lại thứ tự đánh giá logic của câu lệnh SQL (FROM/JOIN -> WHERE -> GROUP BY -> SELECT -> ORDER BY) cho sinh viên C++ quên SQL.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH — V3-ACAD-008 mở rộng] Lỗ hổng chấm điểm bảo mật kép ở CẢ ex-p02-09-sqlite-query LẪN câu cổng Mastery p02-q6: lời giải nối chuỗi f-string dính lỗi SQL Injection vẫn vượt qua 100% test cases vì bộ test không kiểm tra cơ chế truyền tham số '?' (cần dùng conn.set_trace_callback hoặc kiểm tra AST / wrapper cursor để xác minh SQL thực thi chứa dấu '?' và tách rời tham số).
  - [CRITICAL — V3-ACAD-003] Hint L5 của ex-p02-09-sqlite-query vừa nhiều lỗ trống hơn starterCode vừa chứa lỗi cú pháp '> ='; Hint L2 & L5 của ex-p02-09-sqlite-agg lộ gần trọn câu truy vấn đáp án.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung test chống SQL Injection thực chất cho CẢ ex-p02-09-sqlite-query (phase-00-02.json) LẪN p02-q6 (ASSESSMENTS.json): ví dụ đăng ký 'executed_sql = []; c.set_trace_callback(executed_sql.append)' hoặc bọc đối tượng Connection kiểm tra chuỗi SQL truyền vào 'execute' bắt buộc chứa dấu '?' (hoặc kiểm tra với tham số chuỗi nếu mở rộng) và bổ sung negativeMutant dùng f-string để verify.py bắt buộc đánh trượt f-string!
  - [ ] Sửa ngay Hint L5 bị lỗi cú pháp 'acc > = ___' của ex-p02-09-sqlite-query và giảm mức lộ câu SQL nguyên văn ở Hint L2/L5 của ex-p02-09-sqlite-agg.
  - [ ] Bổ sung mục ngắn tóm tắt thứ tự thực thi mệnh đề SQL (giải thích vì sao lọc bảng phải ở WHERE lại diễn ra SAU LEFT JOIN nên biến thành INNER JOIN) và đồng bộ sourceIds thêm 'src-data-kaggle-learn' + tài liệu Python sqlite3 library.

#### `027` · `lesson-p02-10` — HTTP, JSON Schema & REST API cơ bản (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `35p -> thực tế 40p`)
- **Tệp**: `content/lessons/phase-02/lesson-p02-10.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p02-04']` -> `['lesson-p02-04']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - LỖI BẤT NHẤT Ở CỔNG MASTERY PHASE 2 (ASSESSMENTS.json:441 vs 450-555): descriptionVi của assess-p02-mastery tuyên bố đánh giá '...SQLite và HTTP JSON Validation', nhưng toàn bộ 6 câu hỏi (p02-q1..p02-q6) chỉ hỏi PowerShell/Git, NumPy View, NumPy Broadcast, Data Leakage, Min-Max Scale và SQLite — có 0 câu hỏi nào về HTTP hay JSON Validation của lesson-p02-10!
  - Thiếu hoàn toàn nội dung kỹ thuật cho Mục tiêu 1 (phân biệt GET, POST, PUT, DELETE & tính idempotent) và Mục tiêu 3 (cách đặt timeout và bắt TimeoutError/URLError ở phía client) trong thân bài giảng.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Bỏ trống 2/4 mục tiêu học tập trong thân bài (153 từ) và dùng thuật ngữ 'JSON Schema' trên tiêu đề mà không giải thích khái niệm lược đồ JSON hay liên hệ sang Pydantic ở Phase 8.
  - [LOW] Nhãn executionRuntime='LOCAL_PYTHON_CPU' không khớp thực tế code mẫu stdlib chạy hoàn toàn được trên trình duyệt.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START cho bài học chốt cuối Phase 2 (ví dụ tự viết hàm 'validate_inference_payload(raw_json: str) -> tuple[int, dict]' xử lý đủ 400 / 422 / 200).
  - [HIGH] Cổng Mastery assess-p02-mastery thiếu câu hỏi kiểm tra lesson-p02-10 dù phần mô tả cổng khẳng định có kiểm tra HTTP JSON Validation.
  - [MEDIUM] Hint L2 của ex-p02-10-json-payload lộ trực tiếp biểu thức code đáp án ngay từ bậc gợi ý thứ 2.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~320-400 từ): (a) Bổ sung bảng phân biệt GET, POST, PUT, DELETE (có gửi body không, tính idempotent — giải thích vì sao suy luận AI gửi ảnh/văn bản dài dùng POST dù chỉ đọc kết quả!), (b) Làm rõ khái niệm JSON Schema / Boundary Validation (và预告 Pydantic ở Phase 8), (c) Minh họa rõ quy tắc bắt buộc truyền 'timeout=10.0' và công thức exponential backoff có giới hạn số lần thử.
  - [ ] Bổ sung 1 bài tập L5 COLD_START yêu cầu tự viết hàm xác thực payload JSON hoàn chỉnh trả về mã HTTP 200/400/422; sửa Hint L2 của ex-p02-10-json-payload để gợi mở bản chất kế thừa lớp của bool thay vì đưa thẳng code.
  - [ ] Bổ sung ít nhất 1 câu hỏi về HTTP Status / JSON Boundary Validation vào Cổng Mastery 'assess-p02-mastery' (ASSESSMENTS.json) để khớp đúng mô tả cổng dòng 441!
  - [ ] Cập nhật sourceIds hoặc bổ sung nguồn chuẩn về HTTP/FastAPI/Python urllib trong SOURCE_CATALOG.json.

### Batch 04 — Phase 3: Toán học cho AI — Đại số Tuyến tính, Xác suất & Giải tích (`lesson-p03-01..10`)

#### `028` · `lesson-p03-01` — Vector, Không gian đặc trưng & Ý nghĩa hình học (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `40p -> thực tế 40p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p02-mastery']` -> `['assess-p02-mastery']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM — V3-ACAD-010] Phần giải thích stepByStepExplanationMarkdownVi dài 141 từ (ngay sát ngưỡng 140 từ): khái niệm 'Tổ hợp tuyến tính' (Linear Combination: alpha*u + beta*v) được đưa vào technicalDefinitionVi và bài tập L5 nhưng chưa được giải thích ý nghĩa hình học (quy tắc hình bình hành / bao tuyến tính span) trong thân bài.
  - [LOW] Sơ đồ diagramMermaidOrSvgNote chưa được hiển thị trên giao diện LessonDetailClient.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [MEDIUM — V3-ACAD-011] ex-p03-01-linear-combo mới có 2 test cases (chưa kiểm tra riêng ca 2 mảng 1D lệch độ dài như (3,) và (4,)) và bài học chưa có bài tập biến thể khi học viên đã mở gợi ý sâu.
  - [HIGH — V3-ACAD-002/007] Chịu ảnh hưởng cơ chế chung của hệ thống (bấm 'Đánh dấu đã đọc' qua bài và thử đáp án trắc nghiệm nhiều lần).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng mục giải thích ý nghĩa hình học của Tổ hợp tuyến tính (Linear Combination) và không gian con sinh bởi các vector đặc trưng (~220-280 từ) kèm sơ đồ trực quan.
  - [ ] Bổ sung test case thứ 3 cho ex-p03-01-linear-combo kiểm tra hai mảng 1D lệch độ dài (ví dụ shape (2,) và (3,) bắt buộc ném ValueError) và 1 bài biến thể dự phòng.

#### `029` · `lesson-p03-02` — Ma trận, Nhân ma trận & Phép biến đổi tuyến tính (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p03-01']` -> `['lesson-p03-01']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích stepByStepExplanationMarkdownVi chỉ dài 131 từ: chưa giải thích trực giác hình học vì sao các cột của ma trận biến đổi W chính là vị trí mới của các vector cơ sở chuẩn e_1, e_2 (trọng tâm của 3Blue1Brown), và chưa giải thích hai quy ước lưu trọng số W: '(d_in, d_out)' vs quy ước PyTorch nn.Linear '(d_out, d_in)' (Y = X @ W^T + b) trước khi hỏi dồn dập ở quiz và bài tập.
  - [MEDIUM] Ba câu kiểm tra (qc-p03-02-1, ex-p03-02-mcq-shape, ex-p03-02-fill-linear) lặp lại cùng một mô-típ chuyển vị W.T, bỏ sót bài kiểm tra bẫy A * B vs A @ B trên ma trận vuông.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START (ví dụ tự viết hàm kiểm tra tính tương thích chiều nhân ma trận + thực hiện biến đổi tuyến tính 2 tầng hoặc cài nhân ma trận kiểm chứng với '@' cho sinh viên C++).
  - [MEDIUM — V3-ACAD-003] Hint L5 của ex-p03-02-fill-linear (phase-03-06.json:243) y hệt starterCode ('return ___'), không có giá trị hỗ trợ thêm so với Mức 4.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~280-350 từ): bổ sung mục giải thích rõ quy ước PyTorch 'nn.Linear(in_features, out_features)' lưu W theo shape '(d_out, d_in)' nên công thức xuôi là 'Y = X @ W.T + b', đồng thời giải thích ý nghĩa cột của ma trận biến đổi trên mặt phẳng 2D.
  - [ ] Bổ sung 1 bài L5 COLD_START cho lesson-p03-02 (ví dụ tự viết hàm 'two_layer_linear(X, W1, b1, W2, b2)' có kiểm tra khớp chiều và ném ValueError rõ ràng khi lệch shape, hoặc đối chiếu bẫy '*' vs '@' trên ma trận vuông) và cải thiện Hint L5 của ex-p03-02-fill-linear.
  - [ ] Đa dạng hóa câu quiz (thêm câu bẫy A * B vs A @ B khi A, B cùng kích thước (2, 2)).

#### `030` · `lesson-p03-03` — Dot Product, Chuẩn L1/L2 & Độ tương đồng Cosine (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p03-01']` -> `['lesson-p03-01']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lỗ hổng bộ kiểm thử toán học tại ex-p03-03-debug-cosine-zero (phase-03-06.json:275-292) VÀ câu thi cổng Mastery p03-q7 (content/assessments/phase-03-06.json:109-126): toàn bộ test cases chỉ có đáp án thuộc tập {-1.0, 0.0, +1.0}, cho phép hàm sai hoàn toàn không chia chuẩn L2 như 'return float(np.sign(np.dot(a, b)))' vượt qua 100% kiểm thử!
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-004] Lỗi cấu trúc đồ thị tiên quyết (CURRICULUM_GRAPH.json): lesson-p03-03 không nằm trên đường dẫn bắt buộc tới lesson-p03-10, mini-p03-linalg-numpy-engine và assess-p03-mastery, dù cả Mini-Project 3 lẫn 4/7 câu thi cổng Mastery kiểm tra trực tiếp kiến thức bài này!
  - [MEDIUM — V3-ACAD-010] Phần giải thích đúng 140 từ: thiếu dòng biến đổi đại số ngắn 2 bước chứng minh ||a_hat - b_hat||_2^2 = ||a_hat||^2 + ||b_hat||^2 - 2 a_hat.b_hat = 2 - 2 cos(theta), và ví dụ code minh họa hằng đẳng thức này trên hai vector trùng hướng làm kết quả suy biến về 0.0 == 0.0.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Cả ex-p03-03-debug-cosine-zero và câu thi p03-q7 đều thiếu test case góc trung gian (như cosine_sim([3.0, 4.0], [1.0, 0.0]) == 0.6 hoặc cosine_sim([3.0, 4.0], [4.0, 3.0]) == 0.96) và thiếu negativeMutant 'np.sign(np.dot(a, b))' hoặc chia thiếu chuẩn.
  - [LOW] Chưa có câu hỏi hoặc test nhỏ nào kiểm tra chuẩn L1 (Manhattan norm) đã nêu trong learningObjectivesVi.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Trong CURRICULUM_GRAPH.json, nối nhánh Đại số tuyến tính (lesson-p03-03 -> lesson-p03-04) hội tụ vào mini-p03-linalg-numpy-engine và assess-p03-mastery (cũng như nối lesson-p03-03 vào lesson-p07-01 về sau).
  - [ ] Bổ sung ngay test case góc trung gian 'assert abs(cosine_sim([3.0, 4.0], [4.0, 3.0]) - 0.96) < 1e-9' vào CẢ ex-p03-03-debug-cosine-zero LẪN câu cổng Mastery p03-q7, kèm negativeMutant không chia chuẩn L2.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~240-300 từ) trình bày 2 dòng chứng minh hằng đẳng thức 2 - 2cos(theta), so sánh hình học quả cầu đơn vị L1 (hình thoi) vs L2 (hình tròn), và đổi cặp vector kiểm chứng ở dòng 16-17 sang hai vector lệch góc (ví dụ [3, 4] và [4, 3]) để ra 0.08 == 0.08 thay vì 0.0 == 0.0.

#### `031` · `lesson-p03-04` — Độc lập tuyến tính, Rank, Phép chiếu & Trực giác SVD (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p03-02', 'lesson-p03-03']` -> `['lesson-p03-02', 'lesson-p03-03']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] Sai sót toán học khi phát biểu Định lý Eckart-Young-Mirsky tại lesson-p03-04.json:29, 39, 79: đánh đồng chuẩn phổ ma trận (||A - A_k||_2 = sigma_{k+1}) với chuẩn Frobenius (||A - A_k||_F = sqrt(sum_{i=k+1}^r sigma_i^2), là giá trị mặc định của np.linalg.norm trên mảng 2D), dẫn đến khẳng định sai cho trường hợp tổng quát r >= 3 rằng sai số Frobenius hạng-1 luôn bằng đúng sigma_2.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-004] Nút cụt đồ thị tiên quyết (out-degree = 0 trong CURRICULUM_GRAPH.json): bị bỏ qua trên đường tới cả Mini-Project 3, Cổng Mastery Phase 3 lẫn bài PCA (lesson-p04-05).
  - [HIGH — V3-ACAD-010] Nhồi 4 khái niệm nặng (Độc lập tuyến tính, Rank, Phép chiếu trực giao, SVD) vào vỏn vẹn 135 từ giải thích trong Tuần 6 vốn đã quá tải 7 bài Toán liên tiếp (V3-ACAD-012)!
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH — V3-ACAD-003] Hint L4 và L5 của ex-p03-04-predict-rank (phase-03-06.json:443, 448) bị dán văn mẫu trace biến C++ không ăn nhập với bài toán tìm hạng ma trận.
  - [MEDIUM] ex-p03-04-projection chỉ kiểm thử hình chiếu lên trục Ox (u = [2.0, 0.0]), cần thêm vector không nằm trên trục tọa độ (ví dụ u = [1.0, 1.0]); thiếu câu hỏi kiểm tra SVD / kích thước U, s, Vt.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa chính xác phát biểu toán học tại lesson-p03-04.json:29, 39, 79: phân biệt rõ chuẩn phổ ||A - A_k||_2 = sigma_{k+1} (`np.linalg.norm(..., ord=2)`) với chuẩn Frobenius ||A - A_k||_F = sqrt(sum_{i>k} sigma_i^2) (`np.linalg.norm(...)` mặc định trên ma trận 2D), và đổi ma trận ví dụ SVD sang kích thước 3x3 để sinh viên thấy tận mắt sự khác biệt giữa hai chuẩn này!
  - [ ] Nối cạnh tiên quyết từ lesson-p03-04 vào mini-p03-linalg-numpy-engine, assess-p03-mastery và lesson-p04-05 trong CURRICULUM_GRAPH.json.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~320-400 từ) giải thích từng bước từ phép chiếu trực giao sang xấp xỉ hạng thấp SVD (và cách gộp Sigma vào U/V tạo phân tích B*A cỡ m x k và k x n của LoRA).
  - [ ] Viết lại Hint L4/L5 đúng chuyên môn đại số cho ex-p03-04-predict-rank và thêm test case chiếu lên vector xiên u = [3.0, 4.0] cho ex-p03-04-projection.

#### `032` · `lesson-p03-05` — Xác suất, Xác suất có điều kiện & Định lý Bayes (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 40p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p02-mastery']` -> `['assess-p02-mastery']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Bỏ sót nội dung Mục tiêu 3 (lesson-p03-05.json:22): chưa giải thích mối liên hệ giữa xác suất hậu nghiệm P(y=1|x), hợp lý P(x|y) và tiên nghiệm lớp P(y) trong bài toán phân loại học máy (cầu nối sang Logistic Regression và Imbalanced Classification ở Phase 4).
  - Import thừa không sử dụng 'import numpy as np' trong runnableCodeExample (lesson-p03-05.json:15, 34).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích stepByStepExplanationMarkdownVi chỉ có 85 từ (rất ngắn), thiếu phần phân biệt sự kiện độc lập thống kê P(A cap B) = P(A)P(B) với xung khắc và thiếu cầu nối sang P(y|x) trong ML.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Lộ đáp án ngay trên cùng trang bài học ở CẢ 2 bài tập: ex-p03-05-mcq-bayes hỏi lại y nguyên bộ số 1% / 90% / 5% -> 15.4% của Worked Example, còn ex-p03-05-bayes-posterior bắt điền lại chính hàm 'bayes_posterior' đã hiển thị trọn vẹn trong khung Runnable Code Example ngay phía trên!
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START tự giải một biến thể mới (ví dụ: cập nhật Bayes tuần tự qua 2 lần kiểm tra độc lập có điều kiện, hoặc tính Bayes đa lớp K giả thuyết P(H_k | E)).
  - [MEDIUM — V3-ACAD-003] Hint L5 của ex-p03-05-bayes-posterior chứa nhiều dấu '___' hơn starterCode.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~250-320 từ): bổ sung khái niệm độc lập thống kê vs độc lập có điều kiện, và giải thích rõ cách ML ước lượng hậu nghiệm P(y|x) cũng như ảnh hưởng của lệch tiên nghiệm P(y) (prior shift).
  - [ ] Đổi bộ số của ex-p03-05-mcq-bayes sang kịch bản mới khác hẳn Worked Example để buộc sinh viên tự tính nhẩm.
  - [ ] Thay thế hoặc bổ sung bài L5 COLD_START mới không trùng code mẫu trên trang (ví dụ viết hàm 'bayes_multiclass_posterior(priors: np.ndarray, likelihoods: np.ndarray) -> np.ndarray' bằng NumPy có kiểm tra đầu vào hợp lệ, vừa dùng thật NumPy vừa kiểm tra năng lực chuyển giao!).

#### `033` · `lesson-p03-06` — Phân phối, Kỳ vọng, Phương sai & Hiệp phương sai (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p03-05']` -> `['lesson-p03-05']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Thiếu hoàn toàn khái niệm 'Phân phối (Distributions)' được nêu ngay trong tiêu đề bài học (lesson-p03-06.json:5-6): không giới thiệu phân phối Bernoulli (cho nhãn nhị phân) hay phân phối chuẩn Gaussian N(mu, sigma^2) (cơ sở của khởi tạo trọng số, nhiễu hồi quy và Z-score).
  - Bất nhất ký hiệu chia N vs N-1 tại lesson-p03-06.json:28 mà không giải thích hiệu chỉnh Bessel (ddof=0 vs ddof=1).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ dài 92 từ: chưa giải thích ý nghĩa dấu (+/- / ~0) của Covariance, mối liên hệ sang hệ số tương quan Pearson (chuẩn hóa Covariance về [-1, 1]), và chưa giải thích trực quan hình học (contour elip dẹt vs hình tròn) vì sao chuẩn hóa Z-score giúp Gradient Descent hội tụ nhanh hơn (Mục tiêu 3).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Lệch tên và nội dung bài tập ex-p03-06-debug-cov: đặt ID là 'debug-cov' nhưng thực tế chỉ kiểm tra lại Z-score trùng với bài p02-08 và p04-01, khiến toàn bộ kỹ năng tính/hiểu Hiệp phương sai (Covariance / np.cov rowvar=False) có 0 bài tập kiểm tra!
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START; Cổng Mastery assess-p03-mastery bỏ trống không kiểm tra bài học này; Hint L4 của ex-p03-06-predict-std bị dán văn mẫu rập khuôn.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~300-380 từ): (a) Giới thiệu ngắn gọn phân phối Bernoulli và phân phối chuẩn Gaussian N(mu, sigma^2) khớp tiêu đề bài học, (b) Giải thích rõ chia N (quần thể/MLE) vs chia N-1 (ước lượng mẫu không chệch), (c) Giải thích dấu của Covariance (+ cùng chiều, - ngược chiều, 0 không tương quan tuyến tính) và lý do đường đồng mức hàm loss tròn đều hơn sau chuẩn hóa Z-score.
  - [ ] Bổ sung 1 bài L5 COLD_START thực sự về Ma trận Hiệp phương sai (ví dụ tự viết hàm 'sample_covariance_matrix(X: np.ndarray) -> np.ndarray' bằng phép nhân ma trận tâm hóa '(X_c.T @ X_c) / (N - 1)' kiểm tra N >= 2, đối chiếu trực tiếp với np.cov(X, rowvar=False)!), đồng thời sửa văn mẫu Hint L4 của ex-p03-06-predict-std.

#### `034` · `lesson-p03-07` — Đạo hàm, Đạo hàm riêng, Gradient & Chain Rule (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p03-02']` -> `['lesson-p03-02']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lỗi cú pháp Python trong khung code Hint L5 của ex-p03-07-finite-diff (phase-03-06.json:890): viết 'wp[i] + = ___' và 'wm[i] - = ___' (tách dấu toán tử gán phức hợp gây SyntaxError).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Bị nén nặng nhất toàn Batch 04: stepByStepExplanationMarkdownVi chỉ vỏn vẹn 80 từ để dạy cả Đạo hàm, Đạo hàm riêng, Vector Gradient, Chain Rule, Đồ thị tính toán và Sai phân trung tâm! Hoàn toàn thiếu ví dụ tính đạo hàm riêng của hàm 2 biến có tương tác như L(w, b) = (w*x + b - y)^2 và công thức gradient dạng ma trận nabla_w (1/N ||Xw - y||_2^2) = (2/N) X^T (Xw - y) — khiến sinh viên sẽ bị hẫng lớn khi sang Mini-Project 3 và lesson-p04-02!
  - [HIGH] Bài tập L5 COLD_START (ex-p03-07-finite-diff) trùng khớp gần 100% với hàm 'numerical_grad' hiển thị sẵn trong khung Runnable Code Example ngay trên cùng trang bài học.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [MEDIUM — V3-ACAD-003] Hint L5 của ex-p03-07-finite-diff chứa lỗi cú pháp '+ =' / '- ='; Hint L4 của ex-p03-07-mcq-gradient tính thẳng ra đáp án '18'.
  - [HIGH] Thiếu bài tập buộc sinh viên tự tính biểu thức đạo hàm riêng / Chain Rule bằng code (ví dụ cài đặt đạo hàm giải tích của hàm mất mát MSE tuyến tính hoặc hàm Sigmoid rồi kiểm chứng với sai phân trung tâm).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng mạnh stepByStepExplanationMarkdownVi (~350-450 từ): (1) Minh họa rõ đạo hàm riêng trên hàm nhiều biến L(w, b) = (w*x + b - y)^2 (giữ b cố định đạo hàm theo w ra 2(wx+b-y)*x; giữ w cố định đạo hàm theo b ra 2(wx+b-y)*1), (2) Khái quát hóa lên dạng vector/ma trận cho N mẫu nabla_w L = (2/N) X^T (Xw + b - y) để bắc cầu êm sang Mini-Project 3 và Hồi quy tuyến tính Phase 4, (3) Giải thích ngắn vì sao sai phân trung tâm khử bậc nhất sai số Taylor.
  - [ ] Sửa lỗi cú pháp '+ =' -> '+=' và '- =' -> '-=' trong Hint L5 của ex-p03-07-finite-diff; chỉnh lại Hint L3/L4 của ex-p03-07-mcq-gradient không tính hộ ra số 18.
  - [ ] Thay đổi hoặc bổ sung bài tập L5 COLD_START yêu cầu tự viết đạo hàm giải tích (analytical gradient) cho một hàm hợp nhiều biến (ví dụ L(w, b) trên batch dữ liệu) và bộ test dùng chính sai phân trung tâm để chấm độ chính xác < 1e-6 (thay vì bắt chép lại hàm numerical_grad đã cho sẵn trên trang!).

#### `035` · `lesson-p03-08` — Tối ưu hóa & Gradient Descent bằng NumPy (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p03-07']` -> `['lesson-p03-07']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Thiếu xét hai trường hợp biên eta = 0.5 (hội tụ tức thì sau 1 bước) và đặc biệt eta = 1.0 (dao động điều hòa không tắt |1 - 2*eta| = 1, không hội tụ về cực tiểu) trong phân tích toán học tại lesson-p03-08.json:28.
  - Tiêu đề bài và Mục tiêu 1 ghi 'Gradient Descent bằng NumPy' + khai báo requiredPackages=['numpy'], nhưng cả runnableCodeExample (import numpy không dùng) lẫn bài tập code đều chỉ tính số thực vô hướng Python thuần.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Giải thích chỉ dài 98 từ: chưa mở rộng từ parabol 1 chiều L(w)=w^2 sang thung lũng elip 2 chiều L(w_1, w_2) = w_1^2 + 50 w_2^2 (giải thích trực tiếp câu nói ở whyItMattersVi dòng 24: 'thiếu chuẩn hóa đầu vào làm độ cong hàm loss quá gắt' gây zíc-zắc!).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START viết hàm Gradient Descent vector hóa trên mảng NumPy 'w: np.ndarray' (chuẩn bị cho Mini-Project 3 'fit_ridge_gd' và Linear/Logistic Regression ở Phase 4).
  - [MEDIUM] Trùng lặp câu hỏi số học (L(w)=w^2, w_0=2, eta=1.5) giữa quiz qc-p03-08-1, bài ex-p03-08-predict-divergence và đề thi cổng Mastery p03-q4; Hint L5 của ex-p03-08-predict-divergence dính văn mẫu C++.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~280-360 từ): bổ sung 2 điểm biên eta = 0.5 và eta = 1.0, đồng thời minh họa hàm 2 biến bất đối xứng L(w) = 0.5*(w_0^2 + 20*w_1^2) bằng vector NumPy để học viên thấy vì sao một chiều đòi lr nhỏ trong khi chiều kia bò chậm.
  - [ ] Cập nhật runnableCodeExample để thực sự dùng vector NumPy 2D (thay vì import numpy để không), và bổ sung 1 bài L5 COLD_START viết vòng lặp Gradient Descent vector hóa NumPy.
  - [ ] Đổi hàm/tham số ở câu thi p03-q4 hoặc câu quiz qc-p03-08-1 để không trùng khít bộ số (w_0=2, eta=1.5), và xóa văn mẫu C++ ở Hint L5 của ex-p03-08-predict-divergence.

#### `036` · `lesson-p03-09` — Entropy, Cross-Entropy & KL Divergence (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-09.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p03-06']` -> `['lesson-p03-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lệch trích dẫn nguồn tại lesson-p03-09.json:72-75: các chương liệt kê của 'src-math-mml-book' và 'src-math-3blue1brown' trong SOURCE_CATALOG.json không bao phủ Lý thuyết thông tin (Entropy, Cross-Entropy, KL Divergence).
  - Chưa phân biệt rõ đơn vị đo Entropy theo cơ số logarit ('ln' -> nats vs 'log2' -> bits mà sinh viên CNTT từng gặp ở môn Lý thuyết thông tin đại cương!) và sự khác nhau giữa quy ước toán học D_KL = +inf (khi p_i > 0, q_i = 0) với xấp xỉ số học np.clip(q, eps, 1.0).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ có 91 từ: sinh viên CNTT ở Việt Nam thường học công thức Entropy cơ số 2 (-sum p log2 p, đơn vị bit), nên khi gặp công thức cơ số tự nhiên (-sum p ln p, đơn vị nat) rất hay thắc mắc tại sao đồng xu 50-50 ra 0.6931 chứ không phải 1.0 bit — cần giải thích ngay điểm giao thoa này!
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Bài code duy nhất ex-p03-09-fill-ce trùng khít từng dòng với hàm mẫu trong runnableCodeExample ngay phía trên (lộ đáp án ngay trên trang!); thiếu hoàn toàn bài L5 COLD_START (ví dụ tự viết hàm tính KL Divergence D_KL(P||Q) kiểm tra đầu vào là phân phối xác suất hợp lệ và xử lý đúng 0*ln(0) = 0).
  - [MEDIUM — V3-ACAD-003] Hint L5 của ex-p03-09-fill-ce xóa bớt khung np.clip có sẵn trong starterCode.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~260-340 từ): giải thích rõ đơn vị 'bit' (log2, đồng xu công bằng = 1 bit) vs 'nat' (ln, đồng xu công bằng = ln 2 ≈ 0.6931 nats — dùng trong ML vì đạo hàm của ln(x) là 1/x gọn không vướng hằng số ln 2!), phân biệt quy ước 0*ln(0)=0 với p_i>0, q_i=0 (+inf -> cần clip eps trong code), và giải thích trực giác bất đối xứng D_KL(P||Q) vs D_KL(Q||P).
  - [ ] Bổ sung 1 bài L5 COLD_START tự viết hàm 'kl_divergence(p: np.ndarray, q: np.ndarray, eps: float = 1e-12) -> float' (kiểm tra p, q >= 0, tổng xấp xỉ 1, xử lý p_i == 0 không cộng nhiễu sai từ eps, và trả kết quả chính xác); sửa Hint L5 của ex-p03-09-fill-ce.
  - [ ] Cập nhật sourceIds dẫn tới nguồn mở có dạy Lý thuyết thông tin cho ML (ví dụ bổ sung mục tương ứng của D2L 'src-dl-d2l' hoặc ghi chú nguồn chuẩn).

#### `037` · `lesson-p03-10` — Hàm mất mát (MSE, BCE, CE) nối thẳng vào Code (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-03/lesson-p03-10.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p03-08', 'lesson-p03-09']` -> `['lesson-p03-08', 'lesson-p03-09']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lệch bản chất giải tích số tại lesson-p03-10.json:30, 35-38: gọi tên 'Trick Log-Sum-Exp' nhưng cài đặt bằng 2 bước rời 'np.log(np.clip(stable_softmax(logits), 1e-12, 1.0))' vẫn bị lỗi underflow về 0 (trả về hằng số trần 27.63 và mất sạch gradient) khi |z_y - max(z)| > 745, thay vì công thức Log-Sum-Exp thực thụ 'log_probs = (logits - m) - np.log(np.sum(np.exp(logits - m), axis=-1, keepdims=True))'.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ có 110 từ: nhắc tới hàm 'Sigmoid p in (0, 1)' trong bảng (dòng 30) và 'khi sigmoid bão hòa' (dòng 43) nhưng CHƯA HỀ định nghĩa công thức Sigmoid sigma(z) = 1 / (1 + e^{-z}) ở bất kỳ bài nào từ đầu khóa học tới đây!
  - [HIGH — V3-ACAD-004] Mảng prerequisites ['lesson-p03-08', 'lesson-p03-09'] chưa gộp nhánh Đại số tuyến tính ('lesson-p03-04'), khiến lesson-p03-03 và lesson-p03-04 bị tách rời khỏi Mini-Project 3 và Cổng Mastery Phase 3.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] ex-p03-10-debug-softmax-overflow mới có 2 test cases (nên thêm ca tất cả logits rất âm như [-1000.0, -1001.0] nơi không trừ max sẽ sinh 0.0 / 0.0 = NaN do underflow toàn bộ mẫu số!).
  - [HIGH — V3-ACAD-006] Ở cổng Mastery 'assess-p03-mastery', câu tự luận 'p03-q6' hỏi đúng trọng tâm bài này (vì sao trừ max(logits) và vì sao chặn norm==0), nhưng bộ chấm tự luận hiện tại bị lách qua nếu lặp lại từ khóa trong đề bài.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Cập nhật prerequisites của lesson-p03-10 (hoặc mini-p03-linalg-numpy-engine & assess-p03-mastery) bổ sung 'lesson-p03-04' để khép kín toàn bộ DAG của Phase 3.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~300-380 từ): (a) Định nghĩa tường minh công thức hàm Sigmoid sigma(z) = 1 / (1 + e^{-z}) và tính chất sigma(0)=0.5 trước khi đưa vào BCE và sang bài Hồi quy Logistic (lesson-p04-03), (b) Viết đúng công thức Log-Sum-Exp gộp 'log_softmax(z) = (z - m) - ln sum exp(z - m)' và giải thích vì sao PyTorch CrossEntropyLoss gộp chung LogSoftmax + NLLLoss để tránh cả overflow lẫn underflow!
  - [ ] Cập nhật runnableCodeExample bổ sung hàm 'stable_cross_entropy_from_logits' dùng Log-Sum-Exp chuẩn + minh họa ngắn hàm BCE, và thêm test case logits rất âm [-1000.0, -1001.0] cho ex-p03-10-debug-softmax-overflow.

### Batch 05 — Phase 4: Học máy Cổ điển, Chống Rò rỉ Dữ liệu & Đánh giá (`lesson-p04-01..10`)

#### `038` · `lesson-p04-01` — Train/Val/Test Split, Cross-Validation & Chống Data Leakage (`REJECTED` | Mức độ: `CRITICAL` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p03-mastery']` -> `['assess-p03-mastery']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [CRITICAL — V3-ACAD-001] Đánh tráo thước đo Accuracy thành F1 tại lesson-p04-01.json:35-41: gọi 'pipe.score(X_test, y_test)' (trả về Mean Accuracy = 0.8000 trên dữ liệu lệch weights=[0.8, 0.2]) nhưng in nhãn 'Test F1 ready:' (trong khi 'f1_score(y_test, pipe.predict(X_test))' thực tế chỉ là 0.4286!), đồng thời đặt chuỗi giả '<~0.75-0.85...>' trong expectedOutput làm FAIL verify.py.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích stepByStepExplanationMarkdownVi chỉ dài 99 từ: chưa giải thích rõ cơ chế phân tầng của StratifiedKFold (giữ nguyên tỷ lệ lớp ở mọi fold), GroupKFold và TimeSeriesSplit dù đã nêu trong mục tiêu số 2.
  - [MEDIUM] Dùng LogisticRegression và scoring='f1' trong code mẫu ở bài 1 trước khi học ở bài 3 và bài 8 mà chưa có chú thích ngắn giải thích vai trò hộp đen của chúng.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [MEDIUM] Bài tập L5 COLD_START (ex-p04-01-fit-train-scaler) lặp lại bài chuẩn hóa Z-score lần thứ 3 trong khóa học, bỏ qua kiểm thử thực hành chia K-Fold hoặc phát hiện rò rỉ ID nhóm (Group Leakage).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa ngay lesson-p04-01.json:35-41: import 'f1_score' từ 'sklearn.metrics', in tường minh cả hai chỉ số 'Test Accuracy: 0.8' vs 'Test F1: 0.4286' (biến lỗi cũ thành bài học cảnh tỉnh cực hay về sự chênh lệch giữa Accuracy và F1 trên tập lệch 80:20!), và cập nhật expectedOutput tất định khớp thực thi scikit-learn chuẩn trong .venv.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~280-360 từ): giải thích rõ 3 loại rò rỉ (Preprocessing Leakage, Group Leakage — ví dụ 10 khung hình từ cùng 1 video giao thông lọt vào cả train và test, Temporal Leakage) và thêm 1 câu giải thích hộp đen cho LogisticRegression / F1.
  - [ ] Bổ sung hoặc nâng cấp bài tập L5 COLD_START kiểm tra trực tiếp kỹ năng chia K-Fold không rò rỉ hoặc kiểm chứng không trùng Group ID giữa train và val/test.

#### `039` · `lesson-p04-02` — Hồi quy tuyến tính (Linear Regression) từ đầu (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p04-01']` -> `['lesson-p04-01']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lỗi cú pháp Python trong khung code Hint L5 của ex-p04-02-fill-gd (phase-03-06.json:1470): viết 'w - = ___' và 'b - = ___' (gây SyntaxError).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ có 97 từ: chưa trình bày ngắn gọn cách suy ra đạo hàm vector (2/N) X^T err và phương trình chuẩn (X^T X) theta = X^T y cũng như khi nào chọn Normal Equation (d nhỏ <= vài nghìn) vs Gradient Descent (d hoặc N rất lớn).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [CRITICAL — V3-ACAD-003] Hint L5 của ex-p04-02-fill-gd vừa chứa lỗi cú pháp '- =' vừa xóa sạch code có sẵn của starterCode (từ 2 chỗ trống tăng vọt lên 12 chỗ trống!).
  - [LOW] ex-p04-02-r2-score chưa có test case đối chiếu một giá trị trung gian chính xác như 0 < R^2 < 1 (ví dụ y=[1,2,3], y_pred=[1.5, 2.0, 2.5] -> ss_res=0.5, ss_tot=2.0 -> R^2 = 0.75).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~280-350 từ): chứng minh ngắn gọn công thức đạo hàm (2/N) X^T (Xw + b - y), đối sánh độ phức tạp tính toán & điều kiện khả nghịch giữa Normal Equation / lstsq và Gradient Descent.
  - [ ] Sửa ngay Hint L5 của ex-p04-02-fill-gd (giữ nguyên phần khung starterCode đã cho, sửa lỗi cú pháp '- =', chỉ gợi ý cấu trúc của 2 dòng grad_w và grad_b mà không lộ nguyên code).
  - [ ] Thêm test case kiểm tra giá trị trung gian chính xác 'assert abs(r2_score_np([1, 2, 3], [1.5, 2.0, 2.5]) - 0.75) < 1e-9' vào ex-p04-02-r2-score.

#### `040` · `lesson-p04-03` — Hồi quy Logistic & Phân loại nhị phân (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p04-02']` -> `['lesson-p04-02']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Bị nén cực mạnh: stepByStepExplanationMarkdownVi chỉ có 75 từ và workedExample chỉ có 36 từ! Chưa trình bày phép rút gọn Chain Rule 3 dòng tuyệt đẹp 'dl/dz = p - y', chưa giải thích hình học siêu phẳng phân cách 'w^T x + b = 0' trong không gian 2D, và chưa nhắc lưu ý hệ số '1/N' (BCE) so với '2/N' (MSE của bài trước).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START tự cài đặt hàm 'fit_logistic_gd(X, y, lr, steps)' hoặc 'predict_logistic(X, w, b, threshold)' — khiến Mục tiêu học tập số 3 không được kiểm chứng độc lập và tạo khoảng hẫng khi làm Mini-Project 4.
  - [HIGH — V3-ACAD-003] Hint L4 và L5 của ex-p04-03-predict-threshold bị dán văn mẫu C++ rập khuôn không đúng ngữ cảnh.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~300-380 từ): (a) Bổ sung 3 dòng rút gọn Chain Rule từ BCE + Sigmoid ra 'dl/dz = p - y' (chỉ rõ sự triệt tiêu p(1-p) giúp tránh bão hòa đạo hàm so với MSE!), (b) Giải thích ý nghĩa hình học siêu phẳng ranh giới quyết định w^T x + b = 0 (liên kết tới AI Lab 05 Decision Boundary), (c) So sánh cả 2 cách viết Sigmoid ổn định số học (clip vs phân nhánh dấu).
  - [ ] Bổ sung 1 bài L5 COLD_START yêu cầu tự viết hàm huấn luyện & dự đoán Logistic Regression nhị phân bằng NumPy (tạo bước đệm vững chắc cho class LogisticRegressionL2 ở Mini-Project 4).
  - [ ] Viết lại Hint L4 và L5 của ex-p04-03-predict-threshold theo đúng tư duy dịch chuyển ngưỡng xác suất (xóa bỏ văn mẫu C++).

#### `041` · `lesson-p04-04` — Feature Engineering & Scikit-learn Pipeline không rò rỉ (`REJECTED` | Mức độ: `CRITICAL` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p04-01', 'lesson-p04-03']` -> `['lesson-p04-01', 'lesson-p04-03']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [CRITICAL — V3-ACAD-001] Sai kết quả tất định trong expectedOutput tại lesson-p04-04.json:41: ghi '[0]' trong khi code thực tế luôn dự đoán '[1]' (do z_test = [0, 0, 0, 0] và hệ số chặn b = +0.1436 > 0).
  - Thiếu gói 'pandas' trong requiredPackages tại lesson-p04-04.json:16 dù code mẫu import pandas.
  - Lệch cấu trúc nhánh 'cat' giữa technicalDefinitionVi (dòng 30, có SimpleImputer) và runnableCodeExample (dòng 36, bỏ quên SimpleImputer); dùng tên 'LabelEncoder' (vốn chỉ dành cho nhãn y trong sklearn) thay vì 'OrdinalEncoder' khi nói về mã hóa cột đặc trưng X.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ dài 95 từ: chưa giải thích trực quan vì sao vector '[0, 0, 0]' cho hạng mục lạ đẩy dự đoán về đúng xác suất nền của hệ số tự do 'b' (nếu giải thích điều này, học viên sẽ hiểu ngay vì sao kết quả ra '[1]'!).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] ex-p04-04-coldstart-ohe mới có 2 test cases (nên thêm ca train_cats rỗng hoặc test_cats rỗng để kiểm tra shape (0, K)).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa expectedOutput tại lesson-p04-04.json:41 thành 'Test prediction (unseen city + NaN age): [1]' (kèm giải thích rõ ở lineExplanationsVi: vì age=NaN được điền median 30 -> chuẩn hóa thành 0.0 và 'CanTho' lạ thành [0, 0, 0], quyết định thuộc về dấu của hệ số tự do b > 0!), thêm 'pandas' vào requiredPackages, và bọc thêm SimpleImputer(strategy='most_frequent') vào nhánh 'cat' cho khớp dòng 30.
  - [ ] Chỉnh thuật ngữ dòng 30 từ 'LabelEncoder' thành 'OrdinalEncoder (hoặc dùng nhầm LabelEncoder của y lên X)' cho chuẩn xác tài liệu chính thức scikit-learn, và mở rộng stepByStepExplanation lên ~260-340 từ.

#### `042` · `lesson-p04-05` — Học không giám sát: K-Means & PCA (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p04-01']` -> `['lesson-p03-04', 'lesson-p03-06', 'lesson-p04-01']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-004] Lỗi cấu trúc đồ thị tiên quyết hai đầu: đầu vào thiếu cạnh bắt buộc từ 'lesson-p03-04' (SVD), đầu ra là nút cụt 'out-degree = 0' không nối vào 'assess-p04-mastery' dù câu thi 'p04-q1' hỏi trực tiếp về chống rò rỉ khi fit PCA!
  - [HIGH — V3-ACAD-010] Nén cả K-Means lẫn PCA vào chỉ 89 từ giải thích: chưa cảnh báo K-Means có thể rơi vào cực tiểu địa phương phụ thuộc khởi tạo (lý do dùng 'k-means++') và chưa viết tường minh dòng code chiếu 'Xc @ Vt[:k].T' tránh nhầm cột của Vt với cột của V.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START (ví dụ: tự viết hàm 'pca_fit_transform(X_train, X_val, k)' trừ 'mu_train', phân rã SVD trên 'X_train_c' và trả về hình chiếu k chiều cho cả hai tập không rò rỉ dữ liệu!).
  - [MEDIUM — V3-ACAD-003] Hint L5 của ex-p04-05-kmeans-step đục 9 chỗ trống '___' trong khi starterCode chỉ đục 2 chỗ trống.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Trong CURRICULUM_GRAPH.json, bổ sung 'lesson-p03-04' vào tiên quyết (trực tiếp hoặc bắc cầu qua assess-p03-mastery sau khi sửa nhánh Phase 3) và nối cạnh từ 'lesson-p04-05' vào 'assess-p04-mastery' (cũng như liên kết sang 'lesson-p07-04' ANN/IVF).
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~300-380 từ): nêu rõ vai trò của khởi tạo k-means++, giải thích vì sao s^2 tỷ lệ với phương sai, và bổ sung dòng code chiếu 'X_proj = Xc @ Vt[:k, :].T' vào cả lý thuyết lẫn runnableCodeExample để triệt tiêu bẫy nhầm V với Vt.
  - [ ] Sửa Hint L5 của ex-p04-05-kmeans-step giữ nguyên các dòng code đã cho trong starterCode, và bổ sung 1 bài L5 COLD_START tự cài đặt PCA chiếu dữ liệu 'fit on train, transform on val'.

#### `043` · `lesson-p04-06` — Bias–Variance Tradeoff: Overfitting vs Underfitting (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `40p -> thực tế 40p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p04-04']` -> `['lesson-p04-04']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Bất nhất số liệu giữa lời giảng/tiêu đề và mã nguồn tại lesson-p04-06.json:29, 32 vs 34: lời giảng và tiêu đề ghi '6 điểm dữ liệu' và 'đa thức bậc 5', trong khi code thực tế tạo 7 điểm và khớp đa thức bậc 6; đồng thời dòng 'np.random.seed(42)' thừa không sử dụng.
  - Thiếu nội dung Mục tiêu 2 (lesson-p04-06.json:21): chưa phân biệt 'Model Complexity Curve' (trục hoành là độ phức tạp mô hình) với 'Learning Curve' thực thụ (trục hoành là kích thước tập huấn luyện N: khi High Bias cả hai đường hội tụ cao sát nhau nên thêm dữ liệu không cứu được; khi High Variance hai đường cách xa nhau và thu hẹp dần khi tăng N).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM — V3-ACAD-010] Phần giải thích 134 từ sát ngưỡng nén (< 140 từ): bổ sung phân tích Learning Curves theo kích thước dữ liệu N sẽ lấp đầy trọn vẹn Mục tiêu 2.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] ex-p04-06-poly-gap mới có 2 test cases (nên thêm test case kiểm tra biên chính xác gap == 0.05 và train_err == 2 * baseline_err).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Đồng bộ văn bản dòng 29 và tiêu đề ví dụ dòng 32 của lesson-p04-06.json thành '7 điểm dữ liệu' và 'đa thức bậc 6' khớp với code, xóa dòng 'np.random.seed(42)' không dùng tới.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~250-320 từ) bổ sung mục đọc 'Learning Curves theo số lượng mẫu N' để sinh viên hiểu rõ tại sao thêm dữ liệu giúp giảm High Variance nhưng vô hiệu trước High Bias.
  - [ ] Bổ sung test case biên cho ex-p04-06-poly-gap.

#### `044` · `lesson-p04-07` — Điều chuẩn (L1/L2 Regularization) & Early Stopping (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p04-06']` -> `['lesson-p04-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lỗi cú pháp Python trong khung code Hint L5 của ex-p04-07-early-stopping (phase-03-06.json:2175): viết 'wait + = ___' (gây SyntaxError).
  - Thiếu giải thích toán học cho Mục tiêu 2 (vì sao L1 đẩy trọng số về đúng 0 còn L2 thì không: đạo hàm/dưới vi phân của L1 là hằng số +-lambda không nhỏ dần khi w -> 0, khác với đạo hàm L2 là 2*lambda*w tiến về 0 khi w nhỏ!) và thiếu phần code Early Stopping đã nêu trong tiêu đề ví dụ dòng 32.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ có 93 từ: bỏ trống lý giải bản chất nghiệm thưa của L1 (cả theo góc nhìn lực kéo đạo hàm +-lambda lẫn hình học tiếp xúc góc quả cầu L1) và chưa cảnh báo tham số nghịch đảo 'C = 1/lambda' trong scikit-learn LogisticRegression.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [CRITICAL — V3-ACAD-003] Cả hai bài tập đều bị hỏng Hint L5: ex-p04-07-fill-ridge đục 6 lỗ so với 1 lỗ của starterCode; ex-p04-07-early-stopping đục 12 lỗ và gãy cú pháp 'wait + = ___'.
  - [HIGH — V3-ACAD-011] Thiếu bài L5 COLD_START (ví dụ: tự viết hàm cập nhật Ridge Gradient Descent hoặc ngưỡng mềm Soft-Thresholding / L1-L2 penalty hoàn chỉnh từ đầu).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~300-380 từ): (a) Giải thích trực diện bằng cả đạo hàm (2*lambda*w giảm dần khi w -> 0 vs +-lambda giữ lực kéo hằng số đẩy w chạm đúng 0!) lẫn hình học mặt cầu L1/L2 vì sao L1 tạo nghiệm thưa, (b) Cảnh báo rõ sự khác nhau giữa 'alpha = lambda' (Ridge/Lasso) và 'C = 1 / lambda' (LogisticRegression/SVC) trong scikit-learn, (c) Bổ sung đoạn minh họa ngắn Early Stopping trong ví dụ cho khớp tiêu đề dòng 32.
  - [ ] Sửa ngay Hint L5 của cả hai bài ex-p04-07-fill-ridge và ex-p04-07-early-stopping (xóa lỗi cú pháp '+ =', không xóa ngược các dòng đã viết sẵn của starterCode) và bổ sung 1 bài L5 COLD_START.

#### `045` · `lesson-p04-08` — Thước đo ML: Precision, Recall, F1, ROC-AUC & Dữ liệu lệch (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p04-04']` -> `['lesson-p04-04']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - Lỗ hổng bộ kiểm thử toán học tại ex-p04-08-pr-metrics (phase-03-06.json:2262-2275): mọi test case đều có FP == FN (tc-1 cho P = R = 0.5) hoặc TP == 0 (tc-2 cho P = R = 0.0), khiến hàm viết ngược công thức Precision thành TP/(TP+FN) và Recall thành TP/(TP+FP) vẫn vượt qua 100% test cases!
  - Tiêu đề runnableCodeExample (lesson-p04-08.json:32) ghi có tính 'PR-AUC' nhưng code thực tế không tính PR-AUC.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích dài 130 từ (< 140 từ): chưa giới thiệu công thức tính Average Precision (PR-AUC rời rạc) và ví dụ tính tay nhỏ trên 4 mẫu trước khi giao bài tập L5 COLD_START 'ex-p04-08-pr-auc', đồng thời chưa nhắc ngắn về Macro-F1 vs Micro-F1 / Weighted-F1 khi mở rộng sang đa lớp (sẽ gặp ở Project 1 Phase 6).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] ex-p04-08-pr-metrics thiếu test case bất đối xứng có FP != FN (ví dụ TP=4, FP=1, FN=3 -> Precision=0.8 != Recall=0.5714) và thiếu negativeMutant đảo vị trí trả về '(r, p, f1)'.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung ngay test case bất đối xứng 'p, r, f1 = classification_metrics([1, 1, 1, 1, 0], [1, 0, 0, 0, 1]); assert abs(p - 0.5) < 1e-9 and abs(r - 0.25) < 1e-9' và negativeMutant tráo Precision/Recall vào ex-p04-08-pr-metrics!
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~300-380 từ): bổ sung công thức và ví dụ tính tay 4 mẫu cho Average Precision (AP) + cập nhật runnableCodeExample tính luôn AP để khớp tiêu đề dòng 32 và làm bệ phóng tự nhiên cho ex-p04-08-pr-auc; giải thích thêm Macro-F1 vs Weighted-F1.

#### `046` · `lesson-p04-09` — Cây quyết định, Random Forest & Gradient Boosting (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-09.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p04-04', 'lesson-p04-08']` -> `['lesson-p04-04', 'lesson-p04-08']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH — V3-ACAD-001] expectedOutput tại lesson-p04-09.json:41 dùng chuỗi khoảng mờ '<~0.75-0.85>...' thay vì giá trị thực thi chuẩn, gây FAIL (exit 1) khi chạy scripts/check-examples/verify.py trên môi trường có scikit-learn.
  - Bất nhất giữa tên test 'Nút 3 lớp và nút rỗng' và dữ liệu test thực tế '[0, 0, 0, 1]' (chỉ có 2 lớp) tại ex-p04-09-gini-impurity (phase-03-06.json:2465-2467).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ dài 102 từ: thiếu công thức tính độ giảm Gini có trọng số 'Delta G = G(parent) - (N_L/N)*G(left) - (N_R/N)*G(right)' để học viên hiểu thực sự cây quyết định chọn ngưỡng cắt t như thế nào (Mục tiêu 1), và thiếu tiên quyết trực tiếp từ lesson-p04-06 (Bias-Variance).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] Ba câu trắc nghiệm (qc-p04-09-1, ex-p04-09-mcq-ensemble và p04-q5 ở cổng Mastery) hỏi lặp lại gần như cùng một câu về Random Forest giảm Variance vs Boosting giảm Bias; tc-2 của bài Gini chưa test 3 lớp như mô tả.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Cập nhật expectedOutput tất định của lesson-p04-09.json:41 khớp thực thi scikit-learn chuẩn ('Tree(depth=4)  -> CV F1: 0.8349\nRandomForest   -> CV F1: 0.8907\nHistGB         -> CV F1: 0.8757') kèm giải thích thực tế vì sao trên tập nhỏ N=300 RandomForest rất mạnh mà không cần chỉnh nhiều siêu tham số; bổ sung 'lesson-p04-06' vào prerequisites.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~280-350 từ) bổ sung công thức & 1 ví dụ tính tay nhỏ cho Weighted Gini Gain khi chia một nút 4 mẫu thành 2 nút con.
  - [ ] Cập nhật tc-2 của ex-p04-09-gini-impurity thêm kiểm tra mảng 3 lớp thực sự 'abs(gini_impurity([0, 1, 2]) - (2.0 / 3.0)) < 1e-9' để khớp đúng mô tả 'Nút 3 lớp và nút rỗng'.

#### `047` · `lesson-p04-10` — Thiết kế thí nghiệm ML & Phân tích lỗi có hệ thống (`MAJOR_REVISION_REQUIRED` | Mức độ: `CRITICAL` | Giờ: `35p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-04/lesson-p04-10.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p04-07', 'lesson-p04-09']` -> `['lesson-p04-07', 'lesson-p04-09']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [CRITICAL — V3-ACAD-001] expectedOutput tại lesson-p04-10.json:41 ghi chuỗi ước chừng sai thực tế ('<~0.65-0.80>' và '<~0.60-0.80>' so với giá trị tất định thật là '0.9091' và '0.8800'), làm FAIL verify.py.
  - Bất nhất giữa tiêu đề runnableCodeExample ('& Phân tích lỗi theo Slice', dòng 34) và mã nguồn thực tế (hoàn toàn không có code phân tích theo slice; đồng thời 'import numpy as np' không được dùng).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH — V3-ACAD-010] Phần giải thích chỉ dài vỏn vẹn 76 từ (ngắn thứ nhì toàn Batch 05!): chưa hướng dẫn cách tổ chức bảng đối chứng với DummyClassifier (most_frequent / stratified) làm mức sàn trước LogisticRegression và cách đọc sự đánh đổi Precision-Recall khi bật class_weight='balanced'.
  - [HIGH — V3-ACAD-012] Nằm cuối Tuần 8 trong WEEKLY_PLAN.json vốn bị dồn tải cực nặng (7 bài ML liên tiếp p04-04..p04-10 + English 08 + Mini-Project 4 = 410/420 phút, ép thời gian ôn tập cả tuần còn 30 phút!).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] ex-p04-10-slice-error mới có 2 test cases, chưa kiểm tra ca độ dài 3 mảng đầu vào không khớp nhau hoặc mảng rỗng (raise ValueError).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa ngay runnableCodeExample và expectedOutput của lesson-p04-10.json:34-41: bổ sung 6-8 dòng tính Slice Error Analysis bằng NumPy ngay sau vòng lặp LogisticRegression (để vừa dùng thật NumPy đã import, vừa khớp tiêu đề dòng 34!), cập nhật đúng con số thực thi tất định ('0.9091' vs '0.8800') và bình luận ý nghĩa thực nghiệm vì sao 'balanced' làm giảm nhẹ F1 trên tập này.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (~260-340 từ): hướng dẫn quy trình 4 bước từ DummyClassifier sàn -> LogisticRegression baseline -> Ablation từng yếu tố -> Slice Error Analysis trên Validation.
  - [ ] Nối thêm 'lesson-p04-05' vào prerequisites của lesson-p04-10 (hoặc assess-p04-mastery) để xóa nút cụt Phase 4, và cân đối lại tải Tuần 8 trong WEEKLY_PLAN.json.

### Batch 06 — Phase 5: PyTorch, Autograd, Training Loop, AMP & 8GB VRAM (`lesson-p05-01..10`)

#### `048` · `lesson-p05-01` — PyTorch Tensors, RTX 4060 CUDA & Autograd (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 60p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p03-mastery', 'assess-p04-mastery']` -> `['assess-p03-mastery', 'assess-p04-mastery']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [MEDIUM] runnableCodeExample (dòng 35) và môi trường .venv hiện tại âm thầm fallback sang CPU ('torch 2.14.0+cpu') mà không in 'device' hay 'torch.version.cuda', khiến người học trên RTX 4060 không nhận ra PyTorch chưa chạy trên GPU thật.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Nén giải thích quá mức (stepByStepExplanationMarkdownVi chỉ 85 từ, workedExample 54 từ — V3-ACAD-010): bỏ sót hoàn toàn nội dung dtype float32 vs float64/int64 đã hứa ở learningObjectivesVi[0] và cầu nối bộ nhớ C++ (torch.from_numpy vs torch.tensor).
  - [HIGH] Nhảy bước kiến thức: ex-p05-01-debug-zero-grad yêu cầu sửa lỗi in-place 'w -= lr * w.grad' bằng 'with torch.no_grad():' trên leaf tensor nhưng toàn bộ thân bài học chưa hề giải thích lỗi 'leaf Variable used in an in-place operation'; đồng thời learningObjectivesVi[2] và qc-p05-01-1 hỏi 'optimizer.zero_grad()' trước khi dạy Optimizer (lesson-p05-05).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Thiếu bài tập L5 COLD_START tự viết thao tác Tensor/broadcasting/Autograd từ đầu; cả bài chỉ có 2 bài tập.
  - [HIGH] Gợi ý L5 (hints[4]) của ex-p05-01-debug-zero-grad (phase-03-06.json:2746) bị hỏng regex thành cú pháp lỗi 'w - = ___' và '# ... ___' tệ hơn starterCode; bài code lách được bằng công thức đóng mà không cần gọi .backward().
  - [LOW] ex-p05-01-predict-grad khai báo executionRuntime='LOCAL_RTX4060_GPU' dù là bài PREDICT_OUTPUT chạy thuần trình duyệt.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi lên >= 250–350 từ: giải thích rõ (1) dtype mặc định float32 của PyTorch vs float64 của NumPy và int64 cho chỉ số, (2) cầu nối C++: torch.from_numpy chia sẻ vùng nhớ vs torch.tensor copy độc lập, (3) vì sao cập nhật tham số thủ công 'w -= lr * w.grad' phải bọc trong 'with torch.no_grad():' (tránh sửa in-place leaf tensor trong DAG).
  - [ ] Tách/chỉnh qc-p05-01-1 và learningObjectivesVi[2] tập trung vào 'w.grad.zero_()' (hoặc chú thích ngắn gọn optimizer.zero_grad() sẽ học kỹ ở bài 5).
  - [ ] In rõ 'device' trong runnableCodeExample kèm ghi chú kiểm tra 'torch.cuda.is_available()' trên .venv Windows 11.
  - [ ] Sửa sạch gợi ý L5 của ex-p05-01-debug-zero-grad (xóa lỗi 'w - = ___'), bổ sung kiểm tra AST/mock xác nhận có gọi .backward(), đổi runtime của ex-p05-01-predict-grad về PYODIDE_BROWSER, và thêm 1 bài L5 COLD_START viết hàm chuẩn hóa/tính gradient bằng PyTorch Tensor.

#### `049` · `lesson-p05-02` — Mạng nơ-ron đa tầng (MLP) & Hàm kích hoạt (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p05-01']` -> `['lesson-p05-01']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [LOW] learningObjectivesVi[1] (dòng 21) nêu 'Hiểu công thức, đạo hàm... của ReLU, LeakyReLU/GELU, Sigmoid và Softmax', nhưng nội dung bài học bỏ trống công thức của GELU và đạo hàm giải tích của Sigmoid (sigma*(1-sigma) <= 0.25), LeakyReLU, GELU cũng như quy ước subgradient tại x = 0.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Giải thích còn cô đọng (114 từ — V3-ACAD-010): cần bổ sung bảng tổng hợp công thức + đạo hàm + miền giá trị của 4 hàm kích hoạt và giải thích trực quan cách không gian ẩn 2D gấp 4 điểm XOR thành tập tách tuyến tính được.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] ex-p05-02-mlp-forward mới có 2 test cases (chưa kiểm tra trường hợp đầu vào 1D hoặc lệch shape) và chưa có bài tập biến thể dự phòng khi người học mở gợi ý sâu (V3-ACAD-011).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (>= 220 từ): thêm bảng công thức & đạo hàm của ReLU (nêu rõ quy ước đạo hàm = 0 tại x=0 trong PyTorch), LeakyReLU, GELU, Sigmoid (chỉ rõ max đạo hàm = 0.25 gây triệt tiêu gradient) và chứng minh Linear Collapse đầy đủ cả vector bias b.
  - [ ] Giải thích ngắn gọn từng hàng của ma trận hidden trong ví dụ XOR để sinh viên thấy rõ phép chiếu phi tuyến biến bài toán không khả tách thành khả tách tuyến tính.
  - [ ] Bổ sung thêm 1–2 test cases biên cho ex-p05-02-mlp-forward và 1 bài tập biến thể (ví dụ cài LeakyReLU + đạo hàm).

#### `050` · `lesson-p05-03` — Lan truyền xuôi (Forward Pass) & nn.Module (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p05-02']` -> `['lesson-p01-14', 'lesson-p05-02']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Nén kiến thức quá mức (stepByStepExplanationMarkdownVi chỉ 79 từ — V3-ACAD-010): chưa giải thích cơ chế __call__ (operator() của C++), chưa cảnh báo lỗi kinh điển đặt các tầng vào Python list thường 'self.layers = [...]' khiến model.parameters() bỏ sót tham số (phải dùng nn.ModuleList/nn.Sequential), và chưa lưu ý quy ước weight shape (out_f, in_f) trước khi sang công thức (in_f, out_f) ở lesson-p05-04.
  - [LOW] Bài học gắn nhãn LOCAL_RTX4060_GPU nhưng code mẫu không minh họa model.to(device) hoặc nên đổi nhãn sang LOCAL_PYTHON_CPU nếu chủ đích chạy nhẹ trên CPU.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (hints[4], phase-03-06.json:2998) của ex-p05-03-build-module bị hỏng cấu trúc cú pháp ('self.net = ___\n # ... ___' thiếu ngoặc nn.Sequential).
  - [LOW] ex-p05-03-mcq-logits gắn sai executionRuntime='LOCAL_RTX4060_GPU' cho câu hỏi trắc nghiệm; bài học chưa có bài tập biến thể.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (>= 220 từ): bổ sung cầu nối C++ (base constructor vs super().__init__(), functor operator() vs __call__), bẫy Python list vs nn.ModuleList, chứng minh ngắn vì sao Double-Softmax chèn ép phạm vi xác suất, và nhấn mạnh quy ước nn.Linear lưu W theo (out_features, in_features).
  - [ ] Sửa lại gợi ý L5 của ex-p05-03-build-module thành khung code Python hợp lệ có ngoặc nn.Sequential(...) rõ ràng.
  - [ ] Đổi executionRuntime của ex-p05-03-mcq-logits về PYODIDE_BROWSER và thêm model.to(device) vào runnableCodeExample (hoặc gán đúng nhãn runtime).

#### `051` · `lesson-p05-04` — Lan truyền ngược (Backprop) tự viết & Kiểm tra Gradient (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 60p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p05-03']` -> `['lesson-p03-07', 'lesson-p05-03']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [MEDIUM] Trong runnableCodeExample (dòng 34), cả hai mẫu đều cho tiền kích hoạt dương Z = [[3.5], [0.5]] > 0, khiến nhánh chặn âm của ReLU '(Z > 0.0)' không hề được kiểm chứng (bỏ dòng chặn ReLU vẫn khớp numeric grad!).
  - [LOW] Phương án nhiễu thứ 3 của qc-p05-04-1 (dòng 62) viết '(dY @ W).T (nhầm sang dX)' trong khi tích dY (32,10) @ W (64,10) thậm chí không nhân được (dX phải là dY @ W.T).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Giải thích ngắn (95 từ — V3-ACAD-010): thiếu dẫn giải tính đối ngẫu giữa broadcasting forward (cộng b cho B hàng) và quy tắc cộng tổng gradient theo trục batch backward (db = sum_{axis=0} dY), thiếu cảnh báo điểm gãy không khả vi tại Z=0 khi chạy grad check, và thiếu chú thích đối chiếu quy ước chuyển vị của nn.Linear.weight (d_out, d_in) vừa học ở lesson-p05-03.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Câu hỏi inline quiz qc-p05-04-1 (lesson-p05-04.json:59-64) tự lộ đáp án do ghi chú lỗi '(sai chiều nhân)', '(không khớp chiều trong)', '(nhầm sang dX)' ngay bên trong 3 phương án sai.
  - [LOW] Gợi ý L5 của ex-p05-04-fill-backprop trùng hệt starterCode; ex-p05-04-coldstart-relu-backward nên thêm test case tensor 2D/3D.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Xóa toàn bộ các chú thích lộ đáp án trong ngoặc ở 3 phương án nhiễu của qc-p05-04-1 và sửa phương án nhiễu thứ 3 thành '`dY @ W.T`' (có chiều (32, 64) là dX chứ không phải dW).
  - [ ] Cập nhật dữ liệu X hoặc W trong runnableCodeExample (và workedExample) để có cả phần tử Z > 0 lẫn Z < 0 (ví dụ Z = [[3.5], [-1.0]]), đảm bảo numeric grad check thực sự kiểm chứng mặt nạ ReLU, rồi cập nhật lại expectedOutput tương ứng.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (>= 250 từ): giải thích nguyên lý đối ngẫu broadcast -> sum_axis, lưu ý kink Z=0 trong finite-difference, và so sánh công thức dW giữa quy ước NumPy W:(d_in, d_out) với PyTorch nn.Linear.weight:(d_out, d_in).
  - [ ] Cải thiện gợi ý L5 của ex-p05-04-fill-backprop (gợi ý trục axis=0 cho db hoặc toán tử @/.T cho 1 biến) và thêm test 2D cho ex-p05-04-coldstart-relu-backward.

#### `052` · `lesson-p05-05` — Bộ tối ưu (SGD, Momentum, AdamW) & LR Schedulers (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p05-04']` -> `['lesson-p05-04']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Nén nội dung quá mức (stepByStepExplanationMarkdownVi 85 từ, workedExample 46 từ — V3-ACAD-010): thiếu phương trình toán học tường minh của AdamW (m_t, v_t, hiệu chỉnh độ chệch 1-beta^t, cập nhật tách rời -eta*lambda*theta) và công thức CosineAnnealingLR; tiêu đề runnableCodeExample ghi 'So sánh SGD vs AdamW' nhưng code không có SGD.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (hints[4], phase-03-06.json:3264) của ex-p05-05-debug-scheduler bị hỏng cú pháp ('opt.zero_grad(set_to_none = ___' mất ngoặc đóng) và đục 10 chỗ trống trên bài DEBUG_REPAIR vốn chỉ cần đổi chỗ 1 dòng lệnh.
  - [MEDIUM] Thiếu bài tập L5 COLD_START cho phần Optimizers & Schedulers; ex-p05-05-mcq-adamw gắn nhầm runtime LOCAL_RTX4060_GPU.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (>= 240 từ): viết đầy đủ công thức cập nhật của AdamW (bao gồm hiệu chỉnh bias bậc 1/bậc 2 và thành phần weight decay tách rời), công thức CosineAnnealingLR, phân biệt scheduler theo epoch vs theo step (OneCycleLR/warmup), và lưu ý bộ nhớ trạng thái m, v.
  - [ ] Cập nhật runnableCodeExample (hoặc đổi tiêu đề trung thực) để thực sự so sánh hội tụ giữa SGD và AdamW trên hàm mục tiêu có độ co giãn chiều lệch nhau (ill-conditioned quadratic).
  - [ ] Sửa gợi ý L5 của ex-p05-05-debug-scheduler giữ nguyên khung starterCode hợp lệ, đổi runtime của ex-p05-05-mcq-adamw sang PYODIDE_BROWSER, và bổ sung 1 bài L5 COLD_START.

#### `053` · `lesson-p05-06` — Dataset, DataLoader & Tối ưu RAM trên Windows 11 (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p05-01']` -> `['lesson-p05-03']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Giải thích ngắn (87 từ — V3-ACAD-010): dùng pin_memory trong code mẫu nhưng không giải thích cơ chế page-locked host memory + .to(device, non_blocking=True), và nhắc tới BatchNorm (dòng 30) trước khi dạy ở lesson-p05-09.
  - [LOW] Tiên quyết hiện tại chỉ ghi ['lesson-p05-01'] trong khi gợi ý bài tập dùng kiến thức Linear/CrossEntropyLoss của lesson-p05-03.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (hints[4], phase-03-06.json:3392) của ex-p05-06-custom-dataset bị cắt cụt thân hàm __getitem__ thành '# ... hoàn thiện các nhánh còn lại -> ___'.
  - [LOW] ex-p05-06-mcq-windows gắn nhầm executionRuntime='LOCAL_RTX4060_GPU'; bài code mới có 2 test cases.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Cập nhật prerequisites của lesson-p05-06 thành ['lesson-p05-03'] trong cả file bài học và CURRICULUM_GRAPH.json.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (>= 220 từ): giải thích cơ chế pinned (page-locked) RAM -> DMA sang VRAM trên RTX 4060 kết hợp .to(device, non_blocking=True), và chú thích ngắn nếu nhắc trước BatchNorm.
  - [ ] Sửa gợi ý L5 của ex-p05-06-custom-dataset thành khung code đầy đủ 3 phương thức (__init__, __len__, __getitem__), đổi runtime của ex-p05-06-mcq-windows sang PYODIDE_BROWSER, và thêm test case thứ 3.

#### `054` · `lesson-p05-07` — Training Loop, eval/no_grad & Mixed Precision (AMP fp16) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 60p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p05-05', 'lesson-p05-06']` -> `['lesson-p05-05', 'lesson-p05-06', 'lesson-p05-09']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Đảo ngược tiên quyết: toàn bộ bài học, code mẫu và 2 bài tập dựa trực tiếp vào hành vi của nn.Dropout và nn.BatchNorm2d vốn chưa được định nghĩa cho tới lesson-p05-09.
  - [HIGH] Giải thích ngắn (102 từ — V3-ACAD-010): chưa giải thích bản chất tràn dưới (underflow) của số dấu phẩy động FP16 so với FP32/BF16 trên RTX 4060 để người học hiểu vì sao phải có GradScaler.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Không có bài tập L5 COLD_START và không có bài tập nào kiểm tra viết Training Loop hay AMP GradScaler (cả 2 bài tập chỉ kiểm tra phần Eval).
  - [MEDIUM] Gợi ý L5 (hints[4], phase-03-06.json:3519) của ex-p05-07-debug-eval-loop bị rút thành '# ... ___' vô nghĩa; ex-p05-07-mcq-eval gắn dư runtime GPU.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Đảo thứ tự bài học trong Phase 5 (đưa nội dung Khởi tạo, BatchNorm/LayerNorm & Dropout của lesson-p05-09 lên trước lesson-p05-07 trong CURRICULUM_GRAPH.json và WEEKLY_PLAN.json) để sinh viên nắm vững Dropout/BatchNorm trước khi học Training/Eval Loop.
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (>= 260 từ): giải thích cấu trúc bit IEEE-754 FP32 vs FP16 vs BF16 (cầu nối C++), lý do FP16 cần GradScaler chống underflow, và nhắc luôn việc bật lại model.train() sau khi kết thúc vòng validation mỗi epoch.
  - [ ] Bổ sung 1 bài tập L5 COLD_START bắt buộc yêu cầu tự viết hoàn chỉnh hàm `train_and_eval_epoch(model, train_loader, val_loader, opt, crit, device)` (bao gồm cả chuyển lại `model.train()`, `zero_grad`, `backward`, `step` và khối `eval` + `no_grad`), đồng thời sửa gợi ý L5 của `ex-p05-07-debug-eval-loop`.

#### `055` · `lesson-p05-08` — Checkpointing, Early Stopping & Quản lý 8GB VRAM (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p05-07']` -> `['lesson-p04-07', 'lesson-p05-07']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [MEDIUM] commonMisconceptionsVi[1] (dòng 43) viết 'torch.cuda.empty_cache() chỉ trả mảnh bộ nhớ cho OS' chưa chính xác kỹ thuật (hàm này trả vùng nhớ đệm rỗi của PyTorch caching allocator về cho bộ nhớ GPU/CUDA driver, không trả về host OS và không giải phóng tensor đang tham chiếu).
  - [LOW] stepByStepExplanationMarkdownVi (dòng 29) ghi 'AdamW tốn gấp 2x weights!' không nêu rõ đơn vị byte (8 bytes FP32 cho m,v = 2x trọng số FP32 4B nhưng = 4x trọng số FP16 2B), dễ gây mâu thuẫn với câu hỏi p09-q5 ở Phase 9; đồng thời chưa cảnh báo Gradient Accumulation không gộp thống kê của BatchNorm.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Bị nén nghiêm trọng nhất Phase 5 (stepByStepExplanationMarkdownVi chỉ 74 từ — V3-ACAD-010): bỏ sót hoàn toàn mẫu code kết hợp Early Stopping + lưu best checkpoint dù 'Early Stopping' nằm ngay trên tiêu đề bài học.
  - [MEDIUM] Lệch giữa mục tiêu và thực hành: learningObjectivesVi[0] và technicalDefinitionVi yêu cầu lưu cả 'optimizer.state_dict()', nhưng cả runnableCodeExample lẫn bài tập ex-p05-08-checkpoint-io đều chỉ lưu 'model.state_dict()'.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [MEDIUM] Gợi ý L5 (hints[4], phase-03-06.json:3646) của ex-p05-08-checkpoint-io bị hỏng thành '# ... ___'; chưa có bài tập code hoặc test case nào kiểm tra viết đúng Gradient Accumulation (`loss / accum_steps` + xử lý batch lẻ cuối epoch).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng stepByStepExplanationMarkdownVi (>= 260 từ): lập bảng tính toán VRAM theo byte (FP32 4B vs FP16 2B cho Weights, Gradients, Master Weights, AdamW m/v, Activations), thêm mẫu code chuẩn Early Stopping chỉ lưu đè 'best.pt' khi val_loss cải thiện, lưu ý BatchNorm vẫn chạy theo micro_batch khi dùng Gradient Accumulation, và sửa chính xác câu giải thích torch.cuda.empty_cache().
  - [ ] Bổ sung lưu và nạp 'optimizer.state_dict()' vào runnableCodeExample (và ex-p05-08-checkpoint-io) cho khớp 100% learningObjectivesVi[0].
  - [ ] Sửa gợi ý L5 của ex-p05-08-checkpoint-io, đổi runtime của ex-p05-08-mcq-vram sang PYODIDE_BROWSER, và thêm 1 bài tập biến thể code vòng lặp Gradient Accumulation an toàn với số batch không chia hết cho accum_steps.

#### `056` · `lesson-p05-09` — Khởi tạo trọng số, BatchNorm/LayerNorm & Dropout (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-09.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p05-07']` -> `['lesson-p05-03', 'lesson-p05-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] Lỗi chính xác khoa học ở quizChecks[0] (qc-p05-09-1, dòng 58–66) và technicalDefinitionVi (dòng 28): khẳng định `BatchNorm2d` luôn báo lỗi ValueError vì phương sai bằng 0 khi batch cuối có `batch_size == 1`. Thực tế `BatchNorm2d` tính phương sai trên `N * H * W` phần tử mỗi kênh nên KHÔNG báo lỗi khi `H * W > 1` (chỉ bị nhiễu thống kê batch nhỏ); lỗi ValueError chỉ xảy ra với `BatchNorm1d` trên `(1, C)` hoặc `BatchNorm2d` trên feature map `1x1` `(1, C, 1, 1)`.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Giải thích ngắn (110 từ — V3-ACAD-010), thiếu hoàn toàn công thức Xavier/Glorot (`Var(W) = 2 / (fan_in + fan_out)`) đã nêu trong `learningObjectivesVi[0]`, và chưa giải thích cơ chế cập nhật `running_mean`/`running_var` bằng EMA lúc `train()` để làm nền cho bài Transfer Learning `lesson-p06-07`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Câu hỏi `qc-p05-09-1` chấm sai bản chất PyTorch `BatchNorm2d` (cần sửa đề sang `BatchNorm1d` hoặc feature map `(1, C, 1, 1)` và giải thích rõ hai trường hợp).
  - [HIGH] Gợi ý L4 & L5 của `ex-p05-09-predict-dropout` (phase-03-06.json:3702-3707) chứa văn mẫu rập khuôn C++ không liên quan bài toán (`V3-ACAD-003`); bài học thiếu bài tập `L5 COLD_START`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa ngay lỗi khoa học ở `qc-p05-09-1` và `technicalDefinitionVi` (cũng như đối chiếu câu `p05-q6` ở cổng Mastery): phân biệt chính xác (a) `BatchNorm1d` trên `(1, C)` hoặc `BatchNorm2d` trên `(1, C, 1, 1)` ném `ValueError` vì chỉ có 1 giá trị/kênh, với (b) `BatchNorm2d` trên `(1, C, H, W)` (`H*W > 1`) không ném lỗi nhưng làm nhiễu nặng `running_mean`/`running_var` (do đó vẫn nên dùng `drop_last=True` ở `train_loader` hoặc đổi sang `GroupNorm`/`LayerNorm` khi batch rất nhỏ).
  - [ ] Chuyển vị trí `lesson-p05-09` lên trước `lesson-p05-07` trong đồ thị tiên quyết.
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 250 từ): bổ sung Xavier/Glorot vs Kaiming/He, và giải thích rõ sự tách biệt giữa learnable parameters (`weight`, `bias`) với non-trainable buffers (`running_mean`, `running_var`) trong `BatchNorm`.
  - [ ] Viết lại gợi ý L4/L5 đúng chuyên môn cho `ex-p05-09-predict-dropout` (đổi runtime sang `PYODIDE_BROWSER`) và bổ sung 1 bài `L5 COLD_START` (ví dụ cài đặt `layer_norm_forward` bằng NumPy/PyTorch).

#### `057` · `lesson-p05-10` — Tính tái lập (Seeds) & Gỡ lỗi NaN / Gradient (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-05/lesson-p05-10.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p05-08', 'lesson-p05-09']` -> `['lesson-p05-08', 'lesson-p05-09']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [MEDIUM] Hàm `seed_everything` trong `runnableCodeExample` (dòng 35) chỉ đặt `random.seed`, `np.random.seed`, `torch.manual_seed` mà không đề cập `torch.backends.cudnn.deterministic = True`, `torch.backends.cudnn.benchmark = False` (và tính không kết hợp của phép cộng float song song trên CUDA), khiến người học lầm tưởng chỉ 3 dòng đó đảm bảo tái lập tuyệt đối 100% bit-exact trên GPU RTX 4060.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Giải thích ngắn (94 từ — `V3-ACAD-010`): chưa nêu công thức toán học của `clip_grad_norm_` (bảo toàn hướng vector gradient) so với `clip_grad_value_` và chưa giải thích vì sao lỗi nhãn vượt biên trên CUDA lại báo lỗi bất đồng bộ (`CUDA_LAUNCH_BLOCKING=1` để định vị dòng lỗi).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (`hints[4]`, `phase-03-06.json:3900`) của `ex-p05-10-debug-targets` bị lỗi cú pháp thiếu ngoặc đóng `opt.zero_grad(set_to_none = ___` và cắt mất nửa sau hàm.
  - [MEDIUM] Thiếu bài tập `L5 COLD_START` (ví dụ tự viết hàm kiểm tra tính hợp lệ dữ liệu đầu vào + nhãn + overfit 1 batch).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Hoàn thiện hàm `seed_everything` và phần giải thích (>= 240 từ): bổ sung `torch.cuda.manual_seed_all(seed)`, giải thích cờ `cudnn.deterministic` vs `cudnn.benchmark` (kèm cầu nối C++ về tính không kết hợp của phép cộng float song song trên GPU và biến môi trường `CUDA_LAUNCH_BLOCKING=1` khi gặp `device-side assert triggered`), và nêu công thức `clip_grad_norm_`.
  - [ ] Sửa gợi ý L5 của `ex-p05-10-debug-targets` thành code khung hợp lệ, đổi runtime của `ex-p05-10-mcq-nan` sang `PYODIDE_BROWSER`, và bổ sung 1 bài tập `L5 COLD_START`.

### Batch 07 — Phase 6: Thị giác Máy tính, CNN, Transfer Learning & Calibration (`lesson-p06-01..10`)

#### `058` · `lesson-p06-01` — Biểu diễn ảnh số: Pixel, RGB, HWC vs CHW & dtype (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `35p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p05-mastery']` -> `['lesson-p02-05', 'assess-p05-mastery']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Giải thích bị nén (89 từ — V3-ACAD-010): thiếu hướng dẫn reshape `mean`/`std` thành `(3, 1, 1)` khi chuẩn hóa mảng `CHW`, thiếu cảnh báo negative stride của `[:, :, ::-1]` khi chuyển sang PyTorch (`np.ascontiguousarray` / `.copy()`), và thiếu cầu nối công thức stride bộ nhớ C++.
  - [LOW] `masteryGateRuleVi` (dòng 68) ghi tên hàm `hwc_to_chw_norm` lệch với tên hàm thực tế `bgr_hwc_to_rgb_chw` trong `ex-p06-01-hwc-to-chw`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Inline quiz `qc-p06-01-1` (lesson-p06-01.json:61-62) ghi chú thích giải thích lỗi `(duỗi thẳng)` và `(đảo H và W)` ngay trong phương án nhiễu làm giảm độ giá trị kiểm tra.
  - [LOW] Thiếu bài tập biến thể kiểm tra chuẩn hóa ImageNet theo từng kênh `(3, 1, 1)`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 220 từ): bổ sung công thức tính địa chỉ bộ nhớ C++ của HWC vs CHW, quy tắc broadcasting `(3, 1, 1)` khi chuẩn hóa ImageNet trên tensor `CHW`, và cảnh báo `.copy()` sau `[:, :, ::-1]` trước khi gọi `torch.from_numpy`.
  - [ ] Xóa các chú thích lộ đáp án trong ngoặc ở phương án nhiễu của `qc-p06-01-1` và đồng bộ tên hàm `bgr_hwc_to_rgb_chw` trong `masteryGateRuleVi`.
  - [ ] Thêm test case hoặc bài tập biến thể chuẩn hóa ImageNet `(chw - mean[:, None, None]) / std[:, None, None]`.

#### `059` · `lesson-p06-02` — Tiền xử lý ảnh & Augmentation với TorchVision v2 (train-only) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p06-01']` -> `['lesson-p04-01', 'lesson-p06-01']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Giải thích ngắn (`98` từ, `workedExample` `41` từ — `V3-ACAD-010`): thiếu cảnh báo bẫy Aliasing kinh điển trong PyTorch khi chia `random_split` từ chung một `ImageFolder` khiến `train_tf` ghi đè sang cả tập `val`, và nằm trong Tuần 11 dồn tải `415/420` phút (`V3-ACAD-012`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (`hints[4]`, `phase-03-06.json:4157`) của `ex-p06-02-build-transforms` bị gãy cú pháp Python trên 6 dòng liên tiếp (thiếu ngoặc đóng `)` và cắt cụt code bằng `# ... hoàn thiện các nhánh còn lại -> ___`).
  - [LOW] `ex-p06-02-mcq-aug` gắn dư `executionRuntime='LOCAL_RTX4060_GPU'` cho câu hỏi trắc nghiệm.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa toàn bộ khung code gợi ý L5 của `ex-p06-02-build-transforms` thành cú pháp Python hợp lệ và đổi runtime của `ex-p06-02-mcq-aug` về `PYODIDE_BROWSER`.
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 220 từ): bổ sung cảnh báo bẫy chia sẻ đối tượng `Dataset` khi dùng `Subset`/`random_split` (phải khởi tạo 2 instance `Dataset` riêng cho `train_tf` và `eval_tf`) và giải thích khác biệt giữa `Resize(256) + CenterCrop(224)` (giữ tỷ lệ vật thể) với `Resize((224, 224))` (làm méo tỷ lệ khung hình).
  - [ ] Cân đối lại lịch Tuần 11 trong `WEEKLY_PLAN.json` để có đủ thời gian thực hành và gỡ lỗi PyTorch cục bộ.

#### `060` · `lesson-p06-03` — Phép tích chập 2D (Convolution), Kernel, Padding & Stride (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p06-01']` -> `['lesson-p03-03', 'lesson-p06-01']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Phần giải thích (`127` từ) chưa minh họa cơ chế cộng gộp qua $C_{\text{in}}$ kênh màu để tạo 1 bản đồ đặc trưng đầu ra (Sec. 7.4 D2L) và cảnh báo `np.pad` trên mảng 3D `(C, H, W)` cần `((0,0), (p,p), (p,p))`.
  - [LOW] Không nhất quán tên hàm giữa `masteryGateRuleVi` (`conv2d_single`), `titleVi` (`conv2d_same_or_strided`) và `starterCode` (`conv2d_2d`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (`hints[4]`, `phase-03-06.json:4282`) của `ex-p06-03-conv2d-pad` bị cắt mất thân vòng lặp thành `# ... hoàn thiện các nhánh còn lại -> ___`; đồng thời cả 2 test cases của bài code đều dùng ảnh vuông (`3x3`, `5x5`) nên bỏ lọt lỗi gõ nhầm `H` vào công thức `w_out`!
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 220 từ): giải thích rõ phép chập đa kênh `(C_in, K, K)` cộng tổng qua kênh + 1 scalar bias cho mỗi filter `C_out`, ghi chú công thức tổng quát khi có `dilation`, và cảnh báo cách dùng `np.pad` cho mảng 3D.
  - [ ] Đồng bộ tên hàm thống nhất là `conv2d_2d` ở mọi trường, sửa gợi ý L5 của `ex-p06-03-conv2d-pad` đầy đủ vòng lặp, và bổ sung test case thứ 3 với ảnh chữ nhật `H != W` (ví dụ `4 x 6`) để bắt lỗi nhầm chiều cao/rộng.

#### `061` · `lesson-p06-04` — Tầng Pooling, Kích thước đầu ra & Receptive Field (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p06-03']` -> `['lesson-p06-03']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] Bài học mang tiêu đề 'Pooling & Receptive Field Geometry' và mục tiêu `learningObjectivesVi[1]` cam kết giải thích Receptive Field tăng qua `Conv + Pool`, nhưng hoàn toàn thiếu công thức truy hồi $J_{l} = J_{l-1} S_l, \; RF_l = RF_{l-1} + (K_l - 1) J_{l-1}$ và không có ví dụ số nào có mặt tầng `Pool`.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Giải thích ngắn (`101` từ — `V3-ACAD-010`), chưa giải thích kỹ thuật tách trục 5D `(C, H//2, 2, W//2, 2)` trước khi dùng trong `ex-p06-04-pool-gap`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (`hints[4]`, `phase-03-06.json:4407`) của `ex-p06-04-pool-gap` tệ hơn `starterCode` (xóa mất biểu thức `reshape` đã cho sẵn thành `pooled = ___` — `V3-ACAD-003`).
  - [HIGH] Thiếu bài tập `L5 COLD_START` và không có bất kỳ bài tập/câu hỏi nào kiểm tra tính Receptive Field.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung công thức truy hồi Receptive Field ($J_0 = 1, RF_0 = 1$; qua tầng $(K_l, S_l)$: $RF_l = RF_{l-1} + (K_l - 1) J_{l-1}, J_l = J_{l-1} S_l$) kèm bảng truy vết cụ thể qua chuỗi `Conv3x3(S=1) -> MaxPool2x2(S=2) -> Conv3x3(S=1)` ($RF = 8$) vào `technicalDefinitionVi` và `stepByStepExplanationMarkdownVi` (>= 240 từ).
  - [ ] Sửa gợi ý L5 của `ex-p06-04-pool-gap` sao cho giữ nguyên toàn bộ `starterCode` và gợi ý sát hơn (ví dụ đã điền `axis=(1, 2)` cho `gap` hoặc gợi ý chỉ số trục kích thước `2`).
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` viết hàm `compute_receptive_field(layers: list[tuple[int, int]]) -> int` nhận danh sách `(kernel_size, stride)` và trả về kích thước Receptive Field cuối cùng.

#### `062` · `lesson-p06-05` — Xây dựng CNN nhỏ từ đầu & Kiểm chứng shape từng tầng (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p06-04']` -> `['lesson-p05-09', 'lesson-p06-04']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Giải thích ngắn (`87` từ — `V3-ACAD-010`) và thiếu minh họa kiểm chứng 'Overfit 1 batch ảnh nhỏ' đã nêu trong `learningObjectivesVi[2]`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Câu hỏi inline quiz `qc-p06-05-1` (`lesson-p06-05.json:60-63`) ghi chú thích giải thích lỗi ngay bên trong cả 3 phương án nhiễu, làm lộ hoàn toàn đáp án đúng.
  - [HIGH] Gợi ý L4 của `ex-p06-05-predict-cnn` (`phase-03-06.json:4463`) dán văn mẫu rập khuôn, và gợi ý L5 của `ex-p06-05-build-small-cnn` (`phase-03-06.json:4534`) lỗi cú pháp mất dấu ngoặc đóng (`V3-ACAD-003`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Xóa bỏ toàn bộ chú thích trong ngoặc ở 3 phương án nhiễu của `qc-p06-05-1` (chỉ giữ biểu thức code thuần túy như `` `torch.flatten(x)` ``, `` `x.transpose(0, 1)` ``, `` `x.squeeze(0)` ``, `` `torch.flatten(x, 1)` ``).
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 220 từ): bổ sung so sánh dung lượng VRAM của feature map tầng đầu vs tham số tầng cuối và thêm kiểm chứng nhanh Overfit 1 batch ảnh nhỏ khớp `learningObjectivesVi[2]`.
  - [ ] Viết lại gợi ý L4 cụ thể theo từng tầng cho `ex-p06-05-predict-cnn` (đổi runtime sang `PYODIDE_BROWSER`) và sửa khung code gợi ý L5 hợp lệ cho `ex-p06-05-build-small-cnn`.

#### `063` · `lesson-p06-06` — Kiến trúc CNN hiện đại: ResNet, MobileNet & ConvNeXt-Tiny (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p06-05']` -> `['lesson-p06-05']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [MEDIUM] Bất nhất số liệu ngay trong cùng bài học mà không giải thích: bảng dòng 30 ghi `MobileNetV3-Small ~2.5M` (head 1000 lớp ImageNet) nhưng dòng 40, 44, 78 lại khẳng định `1.52M` (`num_classes=5`); đồng thời Mục 2 dòng 30 viết thiếu `stride` và `BatchNorm2d` ở nhánh chiếu shortcut.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Giải thích ngắn (`114` từ — `V3-ACAD-010`): chưa chỉ cách viết Depthwise Convolution trong PyTorch (`groups=in_channels`) và chưa giải thích cấu trúc Inverted Bottleneck (`d -> 4d -> d`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (`hints[4]`, `phase-03-06.json:4662`) của `ex-p06-06-resblock-proj` bị lỗi cú pháp thiếu ngoặc đóng trên nhiều dòng và cắt mất phần nhánh `self.shortcut` cần sửa.
  - [MEDIUM] Thiếu bài tập `L5 COLD_START` (nên thêm bài tự cài `DepthwiseSeparableConv` bằng PyTorch).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Ghi chú rõ trong bảng dòng 30 cả hai cột hoặc chú thích tường minh: `MobileNetV3-Small: 2.54M (1000 lớp ImageNet) -> 1.52M (5 lớp)` để sinh viên hiểu ngay đầu phân loại 1000 lớp chiếm tới ~1M tham số!
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 250 từ): viết đầy đủ nhánh chiếu `Conv2d(in_ch, out_ch, 1, stride=stride, bias=False) + BatchNorm2d(out_ch)`, hướng dẫn tham số `groups=in_ch` của Depthwise Conv trong PyTorch, và giải thích Inverted Bottleneck + đạo hàm $\partial y / \partial x = \partial F / \partial x + I$ của ResNet.
  - [ ] Sửa gợi ý L5 của `ex-p06-06-resblock-proj`, đổi runtime của `ex-p06-06-mcq-arch` sang `PYODIDE_BROWSER`, và thêm 1 bài `L5 COLD_START` cài đặt `DepthwiseSeparableConv`.

#### `064` · `lesson-p06-07` — Transfer Learning & Fine-tuning trên GPU 8GB VRAM (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 60p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p06-02', 'lesson-p06-06']` -> `['lesson-p05-05', 'lesson-p05-09', 'lesson-p06-02', 'lesson-p06-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] Bỏ sót bẫy kỹ thuật cốt tử của PyTorch (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` (dòng 31) không giải thích rằng `requires_grad = False` KHÔNG ngăn `nn.BatchNorm2d` cập nhật `running_mean`/`running_var` khi để `model.train()`, gây trôi lệch thống kê nghiêm trọng khi fine-tune với `batch_size = 8..16` trên RTX 4060 8GB VRAM.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Nén nội dung cực đoan (`stepByStepExplanationMarkdownVi` chỉ vỏn vẹn **74 từ** — `V3-ACAD-010`): thiếu hướng dẫn lấy chuẩn hóa tự động từ `ResNet18_Weights.DEFAULT.transforms()`, thiếu tiêu chí chọn chiến lược theo ma trận (Kích thước dữ liệu Nhỏ/Lớn x Độ tương đồng miền Gần/Xa với ImageNet từ CS231n), và thiếu hướng dẫn xử lý `BatchNorm`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (`hints[4]`, `phase-03-06.json:4802`) của `ex-p06-07-diff-lr` bị lỗi cú pháp cắt cụt `return ___ / # ... ___`; chưa có kiểm tra khóa `BatchNorm` running stats.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Viết lại sâu sắc `stepByStepExplanationMarkdownVi` (>= 300 từ): (1) Ma trận quyết định 4 kịch bản Transfer Learning theo CS231n (dữ liệu ít/nhiều x miền giống/khác ImageNet); (2) Giải thích chi tiết và minh họa bằng code vì sao phải gọi `.eval()` trên các tầng `BatchNorm2d` đóng băng để bảo vệ `running_mean`/`running_var` trên batch nhỏ 8GB VRAM; (3) Cách lấy transform chuẩn từ `ResNet18_Weights.DEFAULT.transforms()`.
  - [ ] Bổ sung dòng kiểm tra `bn1.running_mean` không bị trôi vào `runnableCodeExample` (hoặc bài tập biến thể) và sửa gợi ý L5 hợp lệ cho `ex-p06-07-diff-lr`.

#### `065` · `lesson-p06-08` — Đánh giá phân loại ảnh: Top-1, Confusion Matrix & Calibration (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p06-07']` -> `['lesson-p04-08', 'lesson-p06-07']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] `runnableCodeExample` (dòng 34) tính `ece_single_bin = |acc.mean() - confs.mean()|` thay vì ECE chia nhiều khoảng (bins), làm các khoảng overconfident và underconfident tự triệt tiêu nhau và dễ khiến học viên cài đặt sai thước đo ECE trong Portfolio Project 1.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Giải thích ngắn (`91` từ — `V3-ACAD-010`) và bỏ sót hoàn toàn công thức/code tính **Macro-F1** đa lớp từ Confusion Matrix đã nêu trong `learningObjectivesVi[0]`.
  - [MEDIUM] `masteryGateRuleVi` (dòng 68) khẳng định học viên tự cài hàm tính ECE trong `ex-p06-08-cm-ece`, nhưng bài tập đó thực chất chỉ tính Top-1 và Confusion Matrix.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (`hints[4]`, `phase-03-06.json:4929`) của `ex-p06-08-cm-ece` bị lỗi cú pháp `cm[t, p] + = ___`; thiếu bài tập code (hoặc mở rộng bài hiện tại) kiểm tra cài đặt hàm tính ECE `n_bins` thực thụ.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Thay `ece_single_bin` trong `runnableCodeExample` bằng hàm `compute_ece(confs, corrects, n_bins=5)` chia khoảng thực sự bằng `torch.linspace(0, 1, n_bins + 1)` và bổ sung tính `macro_f1` từ ma trận `cm`.
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 240 từ): hướng dẫn rút trích `TP_c, FP_c, FN_c` từ hàng/cột của `cm` để tính Macro-F1 (xử lý an toàn mẫu số bằng 0) và giải thích cách tối ưu nhiệt độ $T$ bằng NLL loss trên tập Validation.
  - [ ] Sửa lỗi cú pháp `+ =` trong gợi ý L5 của `ex-p06-08-cm-ece`, đổi runtime của `ex-p06-08-mcq-calib` về `PYODIDE_BROWSER`, và bổ sung bài tập `L5 COLD_START` viết hàm `expected_calibration_error(probs, targets, n_bins)` để khớp đúng `masteryGateRuleVi`.

#### `066` · `lesson-p06-09` — Phân tích lỗi CV: Saliency, Hard Slices & Data Bugs (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-09.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p06-08']` -> `['lesson-p04-10', 'lesson-p06-08']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Giải thích ngắn (`107` từ — `V3-ACAD-010`): chưa chỉ cách dùng `nn.CrossEntropyLoss(reduction='none')` để xếp hạng Top-Losses tìm Hard Slices, và chưa nêu giới hạn nhiễu của Vanilla Saliency so với Grad-CAM.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 (`hints[4]`, `phase-03-06.json:5055`) của `ex-p06-09-saliency-fn` bị lỗi cú pháp mất dấu ngoặc đóng `model.zero_grad(set_to_none = ___`.
  - [LOW] `ex-p06-09-mcq-shortcut` gắn dư `executionRuntime='LOCAL_RTX4060_GPU'`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 220 từ): bổ sung mẫu code trích xuất Top-K mẫu sai nặng nhất bằng `F.cross_entropy(logits, targets, reduction='none').topk(k)`, giải thích vì sao lấy backward từ logit trước Softmax thay vì xác suất sau Softmax, và nêu ngắn gọn giới hạn của Vanilla Gradient Saliency (gợi mở Grad-CAM).
  - [ ] Sửa lỗi cú pháp thiếu ngoặc đóng trong gợi ý L5 của `ex-p06-09-saliency-fn` và đổi runtime của `ex-p06-09-mcq-shortcut` về `PYODIDE_BROWSER`.

#### `067` · `lesson-p06-10` — Đóng gói Pipeline Image Classifier & Inference Check (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-06/lesson-p06-10.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p06-09']` -> `['lesson-p05-08', 'lesson-p06-02', 'lesson-p06-09']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] Hàm `predict_single` trong `runnableCodeExample` (dòng 35) và lời giải chuẩn `ex-p06-10-predict-fn` (`phase-03-06.json:5192`) quên đồng bộ thiết bị `x = eval_tf(img).unsqueeze(0).to(next(model.parameters()).device)`, dẫn đến crash `RuntimeError` ngay khi `model` nằm trên GPU RTX 4060 còn ảnh đầu vào nằm trên CPU.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Giải thích ngắn (`80` từ — `V3-ACAD-010`), chưa cảnh báo trường hợp ảnh thực tế ngoài đời là ảnh PNG `RGBA` 4 kênh hoặc ảnh xám `1` kênh làm lỗi `Normalize` 3 kênh.
  - [LOW] `recommendedReviewActivityVi` (dòng 78) ghi sai thời lượng `proj-1-image-classifier` là `240 phút` thay vì `280 phút`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [MEDIUM] Gợi ý L5 (`hints[4]`, `phase-03-06.json:5184`) của `ex-p06-10-predict-fn` bị rút gọn thành `# ... ___`; bài code chưa kiểm tra chuyển `device` hoặc kiểm tra ảnh sai số kênh.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung dòng `device = next(model.parameters()).device` và `.to(device)` vào cả `predict_single` trong `runnableCodeExample` lẫn lời giải/hướng dẫn của `ex-p06-10-predict-fn`.
  - [ ] Sửa thời lượng `proj-1-image-classifier` ở `recommendedReviewActivityVi` (dòng 78) từ `240 phút` thành `280 phút` khớp `WEEKLY_PLAN.json`.
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 220 từ): bổ sung xử lý đầu vào thực tế (`PIL Image.convert('RGB')` chống lỗi ảnh PNG 4 kênh RGBA / ảnh xám 1 kênh), đóng gói trọn vẹn bundle dict, và sửa gợi ý L5 của `ex-p06-10-predict-fn`.

### Batch 08 — Phase 7: Embeddings, FAISS, Milvus, CLIP & Đánh giá Truy xuất (`lesson-p07-01..08`)

#### `068` · `lesson-p07-01` — Biểu diễn Vector, Cosine Similarity vs L2 Distance (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `45p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-07/lesson-p07-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p06-mastery']` -> `['lesson-p03-03', 'assess-p06-mastery']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] `recommendedReviewActivityVi` (lesson-p07-01.json:78) ghi sai mã lab `lab-01-vectors-cosine`; mã đúng trong `src/lib/labs/engines.ts` là `lab-01-vector-cosine` (V3-ACAD-013).
  - [LOW] Hàm `normalize` trong bài dùng `max(norm, 1e-12)` trong khi `ex-p07-01-fill-l2norm` dùng `if norm < 1e-12: return [0.0...]` (khác nhau trên vector nhiễu `1e-15`); nên thống nhất trả về vector 0 khi `norm < 1e-12` và ghi chú rõ vector 0 nằm ở tâm cầu nên không thỏa đẳng thức `2 - 2*cos`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] Gợi ý L5 của `ex-p07-01-fill-l2norm` ẩn luôn các dòng đã cho sẵn trong `starterCode` (`norm = ...`, `return [0.0 for _ in vec]`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa `lab-01-vectors-cosine` thành `lab-01-vector-cosine` ở `lesson-p07-01.json:78`.
  - [ ] Đồng bộ hàm `normalize` trả về `[0.0 for _ in v]` khi `norm < eps` giống `ex-p07-01-fill-l2norm`, và giữ nguyên phần code có sẵn của `starterCode` trong gợi ý L5 của `ex-p07-01-fill-l2norm`.

#### `069` · `lesson-p07-02` — Trích xuất đặc trưng (Feature Extraction) & Normalization (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-07/lesson-p07-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p07-01']` -> `['lesson-p05-07', 'lesson-p06-06', 'lesson-p07-01']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] `ex-p07-02-debug-extractor` (`referenceSolution`, phase-07-11-tracks.json:163-169) khai báo `LOCAL_RTX4060_GPU` nhưng không chuyển `x` lên `device = next(model.parameters()).device` trước khi gọi `model(x)`, gây crash `RuntimeError` khi model đặt trên GPU còn batch `x` ở CPU.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] `runnableCodeExample` không minh họa cắt classification head (`model.fc = nn.Identity()`), `torch.amp.autocast`, và ghi từng lô vào mảng NumPy pre-allocated dù cả 3 đều nằm trong `learningObjectivesVi`.
  - [LOW] Chưa giải thích lý do số học IEEE-754 vì sao phải `.float()` trước `F.normalize(..., eps=1e-12)` (tránh `1e-12` underflow về `0` ở `float16`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Thiếu bài tập `L5 COLD_START` tự viết hàm trích xuất embedding theo lô (`batch_size`) ghi ra mảng `np.ndarray` `float32` C-contiguous.
  - [MEDIUM] Gợi ý L5 của `ex-p07-02-debug-extractor` chứa hai dòng `# ... ___` làm gãy cấu trúc khối `with torch.no_grad():`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Cập nhật `runnableCodeExample` minh họa trọn vẹn: gán `model.fc = nn.Identity()`, chạy vòng lặp theo batch với `torch.inference_mode()` + `torch.amp.autocast(device.type, enabled=(device.type == 'cuda'))`, `.float()` -> `F.normalize` -> ghi vào `bank = np.empty((N, D), dtype=np.float32)`.
  - [ ] Sửa `ex-p07-02-debug-extractor`: thêm `device = next(model.parameters()).device; x = x.to(device)` vào `referenceSolution`, bổ sung test kiểm tra đồng bộ device, và viết lại gợi ý L5 không chứa `# ... ___`.
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` viết hàm `extract_batched_embeddings(model, dataset_tensor, batch_size)` trả về `np.ndarray` shape `(N, D)` kiểu `float32` chuẩn hóa L2.

#### `070` · `lesson-p07-03` — Tìm kiếm láng giềng gần nhất chính xác (Exact kNN) (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `45p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-07/lesson-p07-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p07-02']` -> `['lesson-p02-05', 'lesson-p03-02', 'lesson-p07-02']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Hàm `exact_knn_cosine` trong `runnableCodeExample` (lesson-p07-03.json:34) thiếu kiểm tra `k <= 0` hoặc `len(bank) == 0` (gây `ValueError` ở `k - 1`), và chưa minh họa truy vấn theo lô `Q @ X.T` đã nêu ở `learningObjectivesVi[0]` cũng như cầu nối C++ `std::nth_element`.
  - [LOW] `recommendedReviewActivityVi` (dòng 79) tham chiếu `lesson-dsa-06` mà chưa ghi chú đây là bài thuộc Track A tự chọn.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] `ex-p07-03-coldstart-exact-knn` chưa có test case kiểm tra trường hợp `q` hoặc một hàng của `bank` là vector 0 `[0.0, 0.0]`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung điều kiện biên `if k <= 0 or len(scores) == 0:` vào `exact_knn_cosine` trong `runnableCodeExample`, thêm đoạn ngắn liên hệ `np.argpartition` với C++ `std::nth_element` và so sánh GEMV vs batched GEMM `Q @ X.T`.
  - [ ] Thêm 1 test case ẩn chứa vector `[0.0, 0.0]` vào `ex-p07-03-coldstart-exact-knn` và ghi chú rõ Track A ở `recommendedReviewActivityVi`.

#### `071` · `lesson-p07-04` — Tìm kiếm gần đúng (ANN): IVF, PQ & HNSW (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-07/lesson-p07-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p07-03']` -> `['lesson-p04-06', 'lesson-p07-03']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] Bảng so sánh ở `stepByStepExplanationMarkdownVi` (lesson-p07-04.json:29) khẳng định sai `'tăng nprobe -> Recall tăng tuyến tính'`; thực tế chi phí quét tăng xấp xỉ tuyến tính còn Recall tăng theo đường cong lõm bão hòa dần về 100%.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [LOW] `executionRuntime` của bài học đặt `LOCAL_PYTHON_CPU` dù code chỉ dùng `numpy` thuần chạy trực tiếp được trên `PYODIDE_BROWSER` (giống bài tập đi kèm).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [MEDIUM] Gợi ý L5 của `ex-p07-04-coldstart-ivf-probe` chứa `# ... ___` thay vì gợi ý dòng `out.extend(...)` rõ ràng.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa ô bảng `IVF-Flat` ở `lesson-p07-04.json:29` thành: `'Tăng nprobe làm chi phí quét tăng xấp xỉ tuyến tính, còn Recall tăng đơn điệu với biên độ giảm dần (bão hòa gần 100%)'`.
  - [ ] Sửa gợi ý L5 của `ex-p07-04-coldstart-ivf-probe` bỏ `# ... ___` và cân nhắc đổi `executionRuntime` của `lesson-p07-04` sang `PYODIDE_BROWSER` để học viên chạy trực tiếp ngay trong trình duyệt.

#### `072` · `lesson-p07-05` — FAISS Indexing (faiss-cpu trên Windows 11) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 60p`)
- **Tệp**: `content/lessons/phase-07/lesson-p07-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p07-04']` -> `['lesson-p07-01', 'lesson-p07-04']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Thay thế thực hành thư viện thật bằng mô phỏng đồ chơi (`V3-ACAD-014`): bài học chạy trên `LOCAL_PYTHON_CPU` để dạy `faiss-cpu` nhưng `requiredPackages` thiếu `faiss-cpu`, `runnableCodeExample` dùng `MiniFaissFlatIP` tự chế, và tiêu đề ví dụ (dòng 32) hứa hẹn cả `IndexIVFFlat` nhưng trong code không hề có.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Thiếu bài tập `L5 COLD_START` và không có bài tập nào kiểm tra gọi API `faiss` thật (`faiss.normalize_L2`, `IndexFlatIP`, `IndexIVFFlat.train/add/search`, `IndexIDMap`) trên `LOCAL_PYTHON_CPU`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Thêm `'faiss-cpu'` vào `requiredPackages` của `lesson-p07-05`, viết lại `runnableCodeExample` chạy thật với `import faiss` minh họa cả `IndexFlatIP` + `IndexIDMap` lẫn `IndexIVFFlat` (`.train()`, `.add()`, `nprobe`, `.search()`).
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` trên `LOCAL_PYTHON_CPU` (`requiredPackages: ['numpy', 'faiss-cpu']`) yêu cầu học viên xây dựng hàm lập chỉ mục và tìm kiếm với `faiss.IndexIVFFlat` hoặc `faiss.IndexIDMap(faiss.IndexFlatIP(d))` (giữ bài `ex-p07-05-debug-faiss-contract` làm bài rèn tiền xử lý mảng C-contiguous).

#### `073` · `lesson-p07-06` — Cơ sở dữ liệu vector Milvus (Milvus Lite CPU vs Docker/WSL2) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 65p`)
- **Tệp**: `content/lessons/phase-07/lesson-p07-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p07-05']` -> `['lesson-p07-05']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] `MilvusCollectionSpec.validate()` (lesson-p07-06.json:32) bắt buộc sai `self.dim % 8 == 0` cho vector thực (`FLOAT_VECTOR`), trong khi quy tắc bội số của 8 chỉ dành cho `BINARY_VECTOR`.
  - [HIGH] Bảng so sánh (lesson-p07-06.json:27), `qc-p07-06-1` và `ex-p07-06-mcq-milvus-arch` chưa nêu rõ `milvus-lite` KHÔNG hỗ trợ Windows 11 gốc (chỉ chạy trên Linux/macOS hoặc bên trong WSL2 Ubuntu trên máy Windows 11).
  - [MEDIUM] `commonErrorsVi[1]` (lesson-p07-06.json:46) gọi nhầm cơ chế lọc HNSW của Milvus là `post-filtering starvation` thay vì giải thích hiện tượng đứt liên thông đồ thị khi áp dụng bitset pre-filtering quá gắt.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Nút cụt đồ thị chương trình (`V3-ACAD-004`): `lesson-p07-06` có `out-degree = 0` trong `CURRICULUM_GRAPH.json` (`lesson-p07-08` bỏ qua `lesson-p07-06`), dù `assess-p07-mastery` (`p07-q2`) kiểm tra trực tiếp kiến trúc Milvus.
  - [MEDIUM] Bài học gắn `LOCAL_WSL2_DOCKER` nhưng thiếu hướng dẫn lab/script thực hành `pymilvus` trong WSL2 (`V3-ACAD-014`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [MEDIUM] Gợi ý L5 của `ex-p07-06-coldstart-filter-search` (phase-07-11-tracks.json:758) chứa `# ... ___` và lỗi cú pháp thiếu ngoặc đóng `scored.sort(key = ___`.
  - [LOW] `promptMarkdownVi` của `ex-p07-06-coldstart-filter-search` thiếu quy ước phá hòa theo `id` tăng dần và biên `k <= 0` (chỉ xuất hiện trong gợi ý L3 và lời giải).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa `MilvusCollectionSpec.validate()` trong `lesson-p07-06.json:32`: cho phép `2 <= self.dim <= 32768` với `FLOAT_VECTOR` (chỉ kiểm tra `dim % 8 == 0` nếu `vector_type == 'BINARY_VECTOR'`) và đồng bộ chiều vector mẫu.
  - [ ] Ghi rõ trong bảng Windows 11 (`lesson-p07-06.json:27`), `qc-p07-06-1` và `ex-p07-06-mcq-milvus-arch`: trên Windows 11, `milvus-lite` cũng phải chạy trong Python của WSL2 Ubuntu (không có wheel Windows native), còn Milvus Standalone chạy qua Docker Compose trên WSL2; sửa thuật ngữ `post-filtering` ở dòng 46 thành đứt gãy đường đi HNSW dưới bộ lọc bitset quá hẹp.
  - [ ] Thêm `'lesson-p07-06'` vào `prerequisites` của `lesson-p07-08` trong `CURRICULUM_GRAPH.json` và `lesson-p07-08.json` để xóa dead-end DAG.
  - [ ] Sửa `promptMarkdownVi` và gợi ý L5 của `ex-p07-06-coldstart-filter-search` (bổ sung quy tắc phá hòa, xóa `# ... ___` và đóng ngoặc `scored.sort(...)`).

#### `074` · `lesson-p07-07` — CLIP & OpenCLIP cho Tìm kiếm ảnh bằng văn bản (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 60p`)
- **Tệp**: `content/lessons/phase-07/lesson-p07-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p07-02']` -> `['lesson-p07-02', 'lesson-p07-05']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] Mâu thuẫn ký hiệu toán học và khái niệm ở `lesson-p07-07.json:28-29`: dòng 28 định nghĩa $s = \exp(\tau)(\mathbf{u}\cdot\mathbf{v})$ ($\tau$ là log-scale), nhưng dòng 29 lại viết $\langle \hat{q}, \hat{k}_j \rangle / \tau$ ($\tau$ là nhiệt độ) và nói phép chia $\tau$ này 'giống hệt Scaled Dot-Product trong Attention' (đánh đồng nhiệt độ tương phản học được $\tau$ với hệ số phương sai chiều $\sqrt{d_k}$).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [LOW] Thiếu `'lesson-p07-05'` trong `prerequisites` dù bước 1 của bài sử dụng `IndexFlatIP` của FAISS; thiếu snippet API chuẩn `open_clip.create_model_and_transforms`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Thiếu bài tập `L5 COLD_START` (hiện chỉ có L1 MCQ + L3 FILL_BLANK 3 chỗ trống đơn giản).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Thống nhất ký hiệu nhiệt độ ở `technicalDefinitionVi` và `stepByStepExplanationMarkdownVi`: viết $s = \frac{1}{\tau}(\mathbf{u}\cdot\mathbf{v})$ với nhiệt độ $\tau > 0$ (ghi chú trong code CLIP lưu $\text{logit\_scale} = \ln(1/\tau)$ nên nhân $\exp(\text{logit\_scale})$), và phân biệt rõ nhiệt độ $\tau$ của InfoNCE với hệ số $\sqrt{d_k}$ của Self-Attention.
  - [ ] Thêm `'lesson-p07-05'` vào `prerequisites` của `lesson-p07-07` và bổ sung đoạn code tham chiếu `open_clip` 8 dòng.
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` bằng PyTorch cài đặt Prompt-Ensembled Cross-Modal Retrieval (chuẩn hóa L2 từng template embedding -> cộng trung bình -> chuẩn hóa L2 lại lần 2 -> tính Top-K và margin).

#### `075` · `lesson-p07-08` — Đánh giá truy xuất: Recall@K, mAP, Latency & RAM (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-07/lesson-p07-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p07-05', 'lesson-p07-07']` -> `['lesson-p04-08', 'lesson-p07-05', 'lesson-p07-06', 'lesson-p07-07']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] Đánh đồng `Recall@K` với `Hit@K` ngay trong `everydayAnalogyVi` (lesson-p07-08.json:26), `masteryGateRuleVi` (dòng 68) và tiêu đề bài tập `ex-p07-08-coldstart-eval` (hàm chỉ tính `hit_at_k` nhị phân chứ không tính `Full Recall@K`).
  - [MEDIUM] Hàm `evaluate_retrieval` (dòng 33) và `eval_image_to_image` không khử trùng lặp ID trong danh sách dự đoán trước khi đếm `matched` và `rel_hits`, có thể làm `Recall@K` và `AP@K` vượt quá giá trị thực (thậm chí `> 1.0`).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Thiếu `'lesson-p07-06'` trong `prerequisites` của `lesson-p07-08`, làm `lesson-p07-06` bị mồ côi khỏi đường dẫn bắt buộc (`V3-ACAD-004`).
  - [MEDIUM] `runnableCodeExample.titleVi` (dòng 31) ghi tính cả `p95 Latency` nhưng phần code hoàn toàn không có đoạn đo latency hay tính `p50`/`p95`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [MEDIUM] `ex-p07-08-coldstart-eval` chỉ kiểm tra trường hợp `|gt| = 1` (khiến `Hit@K == Full Recall@K`) và chỉ trả về `hit_at_k`; chưa kiểm tra tính `Full Recall@K` khi `|gt| > 1` hay tính `p95` latency.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa `everydayAnalogyVi` ở `lesson-p07-08.json:26` phân biệt rõ `Hit@5` (có ít nhất 1 trang đúng) với `Full Recall@5` (tìm được bao nhiêu phần trăm trên tổng số trang đúng), và khử trùng lặp giữ thứ tự (`dict.fromkeys`) trong `evaluate_retrieval`.
  - [ ] Bổ sung đoạn tính `p50_ms` và `p95_ms` bằng `time.perf_counter()` (có warmup) vào `runnableCodeExample` để khớp đúng tiêu đề dòng 31 và mục tiêu học tập số 2.
  - [ ] Cập nhật `ex-p07-08-coldstart-eval` trả về `(hit_at_k, recall_at_k, map_at_k)` kèm test case có `|gt| = 2` (để `hit_at_k != recall_at_k`) và khử trùng ID dự đoán.
  - [ ] Thêm `'lesson-p07-06'` vào `prerequisites` của `lesson-p07-08`.

### Batch 09 — Phase 8: Hệ thống Grounded RAG, FastAPI, Docker & Bảo mật AI (`lesson-p08-01..08`)

#### `076` · `lesson-p08-01` — Text Embeddings, Tokenization & SBERT (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-08/lesson-p08-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p07-mastery']` -> `['lesson-p07-01', 'lesson-p07-07', 'assess-p07-mastery']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] `learningObjectivesVi[2]` (lesson-p08-01.json:22) hứa hẹn `'tính toán đúng bộ nhớ khi nhúng văn bản bằng CPU/GPU 8GB'`, nhưng trong bài hoàn toàn không có công thức hay ví dụ tính bộ nhớ RAM/VRAM.
  - [LOW] Nên nêu tên cụ thể 1–2 mô hình embedding đa ngữ hỗ trợ tiếng Việt nhẹ cho RTX 4060 8GB (như `paraphrase-multilingual-MiniLM-L12-v2` hoặc `intfloat/multilingual-e5-small`) bên cạnh việc cảnh báo `all-MiniLM-L6-v2`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Thiếu bài tập `L5 COLD_START` (hiện chỉ dừng ở L2 PREDICT_OUTPUT + L4 DEBUG_REPAIR).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung mục ngắn trong `stepByStepExplanationMarkdownVi` / `workedExampleMarkdownVi` tính dung lượng kho embedding văn bản (`N * 384 * 4B`) và giải thích vì sao bộ nhớ kích hoạt khi encode tăng theo `batch_size * seq_len^2` trên GPU 8GB (thực hiện đúng `learningObjectivesVi[2]`), kèm gợi ý mô hình đa ngữ tiếng Việt.
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` yêu cầu học viên viết từ đầu hàm `encode_chunks_postprocess(token_ids_list, max_len, hidden, mask)` vừa thống kê tỷ lệ chunk bị cắt cụt quá `max_len`, vừa tính Masked Mean Pooling + chuẩn hóa L2.

#### `077` · `lesson-p08-02` — Chiến lược Chunking & Nạp tài liệu (Document Ingestion) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-08/lesson-p08-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p08-01']` -> `['lesson-p08-01']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] `technicalDefinitionVi` (lesson-p08-02.json:26) định nghĩa Recursive Structure-Aware Chunking nhưng `runnableCodeExample` chỉ dùng `text.split()` phẳng, chưa kết hợp tách Markdown heading + chia cửa sổ khi mục vượt `chunk_size`.
  - [LOW] Bài học không dùng thư viện ngoài nhưng đặt `LOCAL_PYTHON_CPU` thay vì `PYODIDE_BROWSER`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 của `ex-p08-02-debug-chunk-loop` (phase-07-11-tracks.json:1202) chứa lỗi cú pháp Python `i + = ___`, hai dòng `# ... ___`, và làm mất phần code đã cho sẵn trong `starterCode`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa ngay gợi ý L5 của `ex-p08-02-debug-chunk-loop`: giữ nguyên khung `starterCode`, sửa `i + = ___` thành `i += step` và bỏ `# ... ___`.
  - [ ] Cập nhật `runnableCodeExample` của `lesson-p08-02` tách theo tiêu đề Markdown `## ` trước rồi áp dụng cửa sổ trượt `chunk_size`/`overlap` trên những mục dài để minh họa trọn vẹn Recursive Structure-Aware Chunking.

#### `078` · `lesson-p08-03` — Hybrid Retrieval (BM25 + Dense) & Cross-Encoder Reranking (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-08/lesson-p08-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p08-02']` -> `['lesson-p07-05', 'lesson-p08-01', 'lesson-p08-02']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Bài học dạy `BM25` ngay trong tiêu đề và `vocabularyKeys` nhưng không trình bày công thức hay trực giác 3 thành phần cốt lõi của Okapi BM25 (IDF từ hiếm, bão hòa tần suất lặp từ $k_1$, chuẩn hóa độ dài đoạn văn $b$).
  - [MEDIUM] Hàm `reciprocal_rank_fusion` trong `runnableCodeExample` (lesson-p08-03.json:32) quên lọc trùng `doc_id` trong cùng một danh sách xếp hạng — mắc đúng lỗi do chính `commonErrorsVi[0]` (dòng 45) cảnh báo.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [MEDIUM] Gợi ý L5 của `ex-p08-03-coldstart-rrf` (phase-07-11-tracks.json:1393) chứa 2 dòng `# ... ___`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung mục giải thích ngắn gọn công thức & 3 trụ cột của Okapi BM25 (IDF, bão hòa TF $k_1 \approx 1.2–1.5$, chuẩn hóa độ dài $b \approx 0.75$) vào `stepByStepExplanationMarkdownVi`.
  - [ ] Thêm `seen = set()` vào từng danh sách trong `reciprocal_rank_fusion` của `runnableCodeExample` (kèm 1 bước ngắn minh họa rerank Top-K ứng viên sau RRF).
  - [ ] Sửa gợi ý L5 của `ex-p08-03-coldstart-rrf` thay `# ... ___` bằng khung `continue` và `seen.add(doc_id)` rõ ràng.

#### `079` · `lesson-p08-04` — Sinh câu trả lời có trích dẫn (Citations) & Giảm ảo giác (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `45p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-08/lesson-p08-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p08-03']` -> `['lesson-p08-03']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] `technicalDefinitionVi` (lesson-p08-04.json:26) phát biểu quy tắc trích dẫn trên *từng câu khẳng định $a_i$*, nhưng `verify_grounded_answer` (dòng 32) chỉ kiểm tra toàn bộ câu trả lời có ít nhất 1 thẻ `[...]` hợp lệ; đồng thời nên nêu rõ ngay trong bài rằng regex chỉ bắt được ID giả/thiếu ID, còn Fake Grounding cần bộ kiểm chứng hàm kéo theo ngữ nghĩa (NLI/Faithfulness ở `lesson-p08-05`).
  - [LOW] `workedExampleMarkdownVi` (dòng 28) dùng khóa `'id'` thay vì `'chunk_id'` như trong code chạy và bài tập.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] `ex-p08-04-coldstart-citation-guard` mới có 1 `negativeMutant` (bỏ quên kiểm tra `min_score`); nên thêm 1 mutant thứ hai bỏ quên kiểm tra `cid in valid`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Đồng bộ `'id'` thành `'chunk_id'` ở `lesson-p08-04.json:28`, bổ sung kiểm tra từng câu (hoặc ghi chú rõ sự khác biệt giữa kiểm tra mức câu vs toàn văn và giới hạn của regex trước Fake Grounding).
  - [ ] Thêm 1 `negativeMutant` thứ hai vào `ex-p08-04-coldstart-citation-guard` để đảm bảo bộ chấm luôn bắt được lỗi không đối chiếu `valid_ids`.

#### `080` · `lesson-p08-05` — Đánh giá RAG: Retrieval Recall vs Answer Faithfulness (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-08/lesson-p08-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p08-04']` -> `['lesson-p07-08', 'lesson-p08-04']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Nút cụt đồ thị chương trình (`V3-ACAD-004`): `lesson-p08-05` có `out-degree = 0` trong `CURRICULUM_GRAPH.json` (`lesson-p08-06` nối thẳng từ `lesson-p08-04`, bỏ qua `lesson-p08-05`), mặc dù `assess-p08-mastery` (`p08-q2`) và `proj-3-rag-system` đều yêu cầu kiến thức bài này.
  - [LOW] `evaluate_rag_suite` (lesson-p08-05.json:32) chia trực tiếp cho `len(recalls)` (sẽ ném `ZeroDivisionError` nếu chạy riêng tập unanswerable); `technicalDefinitionVi` nêu tên `Citation Precision` nhưng chưa ghi công thức.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Điểm mù bộ test đối xứng trong `ex-p08-05-coldstart-mrr-faith` (phase-07-11-tracks.json:1609-1621): cả `tc-1` `(0.75, 0.75)` lẫn `tc-2` `(0.0, 0.0)` đều có `mrr == faithfulness`, khiến code sai trả về `(mrr, mrr)`, `(faithfulness, faithfulness)` hoặc đảo thứ tự `(faithfulness, mrr)` vượt qua 100% test cases!
  - [MEDIUM] Lệch hợp đồng giữa `masteryGateRuleVi` (yêu cầu tính cả `Refusal Accuracy`) với `ex-p08-05-coldstart-mrr-faith` (chỉ tính `mrr` và `faithfulness`).
  - [MEDIUM] Gợi ý L5 của `ex-p08-05-coldstart-mrr-faith` (phase-07-11-tracks.json:1647) chứa 2 dòng `# ... ___`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Cập nhật `prerequisites` của `lesson-p08-06` từ `['lesson-p08-04']` thành `['lesson-p08-05']` trong cả `lesson-p08-06.json` và `CURRICULUM_GRAPH.json` để xóa dead-end DAG.
  - [ ] Bổ sung công thức `Citation Precision` vào `technicalDefinitionVi` và dùng `max(len(recalls), 1)` trong `evaluate_rag_suite`.
  - [ ] Sửa ngay `testCases` của `ex-p08-05-coldstart-mrr-faith` sao cho `mrr != faithfulness` (ví dụ `mrr = 1.0, faithfulness = 0.25` và `mrr = 0.25, faithfulness = 1.0`), thêm `negativeMutant` trả về `(mrr, mrr)`, đồng bộ `Refusal Accuracy` với `masteryGateRuleVi`, và sửa gợi ý L5 bỏ `# ... ___`.

#### `081` · `lesson-p08-06` — Xây dựng API AI với FastAPI, Pydantic & Pytest (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 65p`)
- **Tệp**: `content/lessons/phase-08/lesson-p08-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p08-04']` -> `['lesson-p02-10', 'lesson-p08-05']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [HIGH] Không dạy cú pháp thật của thư viện mục tiêu (`V3-ACAD-014`): bài học về FastAPI, Pydantic v2 & Pytest (`LOCAL_PYTHON_CPU`) nhưng chỉ dài 135 từ, không có đoạn code mẫu `FastAPI(lifespan=...)`, `BaseModel`, hay `TestClient(app)`, mà dùng `@dataclass` giả lập.
  - [HIGH] `prerequisites` trỏ về `['lesson-p08-04']` làm `lesson-p08-05` bị bỏ qua trong DAG (`V3-ACAD-004`).
  - [MEDIUM] `sourceIds` (`src-py-cs50p`, `src-tool-mit-missing`) không chứa nội dung FastAPI/Pydantic.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Thiếu bài tập `L5 COLD_START` viết endpoint FastAPI + Pydantic v2 schema + kiểm thử bằng `TestClient` trên `LOCAL_PYTHON_CPU`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` (>= 250 từ) trình bày đầy đủ mẫu code hoàn chỉnh của `@asynccontextmanager async def lifespan(app: FastAPI)`, `pydantic.BaseModel` (`ConfigDict(str_strip_whitespace=True)`, `Field`), endpoint `def ask(...)`, và hàm test `TestClient(app)`.
  - [ ] Cập nhật `requiredPackages: ['fastapi', 'pydantic']` và chuyển `runnableCodeExample` sang chạy thật bằng `FastAPI` + `TestClient(app)` (hoặc `pydantic.BaseModel` thật).
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` trên `LOCAL_PYTHON_CPU` yêu cầu xây dựng `AskRequest`/`AskResponse` bằng Pydantic v2 và endpoint FastAPI vượt qua bộ test `TestClient` (`200`, `422`, `503`).
  - [ ] Đổi `prerequisites` thành `['lesson-p08-05']` và bổ sung nguồn tài liệu chính thức FastAPI vào `SOURCE_CATALOG.json`.

#### `082` · `lesson-p08-07` — Docker, Structured Logging & Triển khai dịch vụ (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 65p`)
- **Tệp**: `content/lessons/phase-08/lesson-p08-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p08-06']` -> `['lesson-p08-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] Mâu thuẫn kỹ thuật trực tiếp ở `lesson-p08-07.json:18, 26 vs 27`: mục tiêu và định nghĩa quy định **Multi-stage Dockerfile** (`builder` + `runtime`), nhưng đoạn code mẫu `Dockerfile` duy nhất trong bài chỉ là **Single-stage Dockerfile**.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [MEDIUM] Nội dung giải thích ngắn (135 từ) và nhãn `LOCAL_WSL2_DOCKER` chưa đi kèm bài thực hành/kiểm chứng lệnh `docker build` & `/readyz` thực tế (`V3-ACAD-014`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [HIGH] Gợi ý L5 của `ex-p08-07-fill-logger` (phase-07-11-tracks.json:1901) bị lỗi regex `# ... ___` 5 dòng liên tiếp, xóa sạch cấu trúc `payload` đã cho sẵn trong `starterCode`.
  - [HIGH] Thiếu bài tập `L5 COLD_START` (hiện chỉ có L1 MCQ + L3 FILL_BLANK cơ bản).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Viết lại mẫu `Dockerfile` trong `stepByStepExplanationMarkdownVi` thành **multi-stage build thật sự** (Stage 1 `builder` cài dependencies vào `/opt/venv`; Stage 2 `runtime` copy `/opt/venv` sang, tạo `appuser`, cấu hình `HEALTHCHECK` và chạy `uvicorn`), khớp 100% với mục tiêu 1 và định nghĩa.
  - [ ] Sửa ngay gợi ý L5 của `ex-p08-07-fill-logger` giữ nguyên 4 khóa của `starterCode` và xóa sạch `# ... ___`.
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` (ví dụ viết bộ kiểm tra tĩnh `audit_dockerfile_and_readyz(dockerfile_text, dockerignore_lines, state)` phát hiện lỗi copy `.venv`, chạy bằng `root`, thiếu `--no-cache-dir`, và kiểm tra logic `/healthz` vs `/readyz`, kèm checklist chạy `docker build` trên WSL2).

#### `083` · `lesson-p08-08` — Bảo mật RAG & AI Systems (Prompt Injection, PII, Rate Limit) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-08/lesson-p08-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p08-07']` -> `['lesson-p08-04', 'lesson-p08-07']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - [HIGH] `technicalDefinitionVi` (lesson-p08-08.json:26) gọi bộ giới hạn tốc độ là **Token Bucket** và dòng 27 nêu **20 request/phút**, nhưng `SimpleRateLimiter` trong `runnableCodeExample` (dòng 32) là bộ đếm tích lũy vĩnh viễn không có thời gian hay cơ chế hồi token (khóa cứng client mãi mãi sau `limit` request).
  - [MEDIUM] Regex `KEY_RE = re.compile(r'\bsk-[A-Za-z0-9]{8,}\b')` (dòng 32) bỏ lọt các API key thực tế phổ biến hiện nay có dấu gạch ngang như `sk-proj-...` (OpenAI) và `sk-ant-...` (Anthropic), gây nguy cơ rò rỉ khóa thật vào log.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - [LOW] Chưa nhắc việc lọc/escape thẻ đóng `</retrieved_context>` khi cách ly ngữ cảnh bằng thẻ XML; `sourceIds` (`src-tool-mit-missing`, `src-vs-sbert`) không khớp chủ đề bảo mật AI.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - [LOW] `ex-p08-08-coldstart-pii-guard` dùng bộ đếm tĩnh không có cửa sổ thời gian và chưa kiểm tra khóa dạng `sk-proj-...`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Cập nhật `SimpleRateLimiter` trong `lesson-p08-08.json:32` nhận `now: float` theo đúng thuật toán **Token Bucket** (hoặc sửa định nghĩa + code đồng bộ dùng **Fixed-Window / Sliding-Window theo phút**), tránh dạy bộ đếm khóa vĩnh viễn dưới tên gọi Token Bucket.
  - [ ] Sửa `KEY_RE` thành `re.compile(r'\bsk-[A-Za-z0-9_-]{8,}\b')` (kèm tùy chọn che `Bearer\s+[A-Za-z0-9._-]+`), bổ sung lưu ý escape `</retrieved_context>`, và cập nhật `sourceIds` tham chiếu tài liệu bảo mật LLM chuẩn (như OWASP LLM Top 10).

### Batch 10 — Phase 9: Self-Attention, Transformers, ViT, VLMs & QLoRA (`lesson-p09-01..08`)

#### `084` · `lesson-p09-01` — Cơ chế Attention: Query, Key, Value & Chia tỷ lệ sqrt(d_k) (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-09/lesson-p09-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p08-mastery']` -> `['assess-p08-mastery', 'lesson-p03-03', 'lesson-p03-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p09-01.json:80` (`recommendedReviewActivityVi`): hướng dẫn người học mở `lab-13-attention` và 'bật/tắt hệ số $\sqrt{d_k}$ khi tăng $d_k$', nhưng `src/lib/labs/engines.ts:352-377, 797-824` cố định chiều vector và không hề có nút bật/tắt $\sqrt{d_k}$ hay thanh trượt đổi $d_k$ (chỉ có thanh `Query Scale` 0.5..4.0).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p09-01.json:29` (`stepByStepExplanationMarkdownVi`): bỏ qua giải thích ngắn vì sao $\text{Var}(q_i k_i) = \mathbb{E}[q_i^2]\mathbb{E}[k_i^2] = 1$ và chưa cảnh báo bẫy dùng `.T` thay vì `swapaxes(-2, -1)` / `transpose(-2, -1)` khi nâng từ ma trận 2D lên batch tensor 3D/4D `(B, H, T, d_k)`.
  - `phase-07-11-tracks.json:2077-2085` (`ex-p09-01-predict-variance.hints[3..4]`): gợi ý L4/L5 dán văn mẫu trace code C++/Python rập khuôn (`V3-ACAD-003`) trên bài toán phương sai không có code.
  - `lesson-p09-01.json`: thiếu trường sơ đồ trực quan luồng nhân ma trận `(T_q, d_k) x (d_k, T_k) -> (T_q, T_k) x (T_k, d_v)`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:2113-2126` (`ex-p09-01-coldstart-sdpa.testCases`): chỉ có 2 test cases; hàm viết sai hardcode `/ 2.0` thay cho `/ np.sqrt(Q.shape[-1])` vẫn PASS 100% cả `tc-1` (`d_k=4`) lẫn `tc-2` (`Q=[[2000.0, 0.0]]` bão hòa).
  - `phase-07-11-tracks.json:2044-2060` (`ex-p09-01-predict-variance`): gắn nhầm `PREDICT_OUTPUT` thay vì `MCQ`, và chịu lỗ hổng đoán mò 4 lựa chọn `V3-ACAD-007`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa `lesson-p09-01.json:80` khớp đúng thao tác thật của `/labs/lab-13-attention` (kéo `Query Scale` từ 0.5 lên 4.0) kèm liên kết Markdown chuẩn `[/labs/lab-13-attention](/labs/lab-13-attention)` (hoặc bổ sung nút bật/tắt chia $\sqrt{d_k}$ vào Lab 13 ở Giai đoạn 4).
  - [ ] Bổ sung 1 dòng giải thích $\text{Var}(q_i k_i) = \mathbb{E}[q_i^2]\mathbb{E}[k_i^2] = 1$ và hộp lưu ý chuyển từ `K.T` (2D) sang `np.swapaxes(K, -2, -1)` / `K.transpose(-2, -1)` cho batch 3D/4D trong `stepByStepExplanationMarkdownVi`.
  - [ ] Đổi `ex-p09-01-predict-variance` sang `MCQ` (hoặc thêm đoạn code NumPy mô phỏng phương sai thật để đoán output) và viết lại hoàn toàn `hints[3]` (L4), `hints[4]` (L5) đúng bản chất toán phương sai.
  - [ ] Bổ sung ít nhất 2 test cases mới vào `ex-p09-01-coldstart-sdpa` với `d_k = 9` (không bão hòa, để chặn hardcode `/ 2.0`) và `T_q != T_k, d_k != d_v` (ví dụ `T_q=3, T_k=5, d_k=9, d_v=4`), kèm mutant hardcode `/ 2.0`.

#### `085` · `lesson-p09-02` — Self-Attention & Causal Masking từ đầu (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-09/lesson-p09-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p09-01']` -> `['lesson-p09-01', 'lesson-p08-01']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `phase-07-11-tracks.json` (Assessment `assess-p09-mastery`, câu `p09-q6`, dòng 317-318): đề bài ghi tên hàm `causal_attention_scores(scores)` nhưng `starterCode`, `referenceSolution` và `testCases` đều gọi `causal_attention_weights(scores)` — nguy cơ gây `NameError` oan cho sinh viên trong chế độ thi.
  - `lesson-p09-02.json:29, 34`: trộn lẫn `-inf` (PyTorch `masked_fill`) với `-1e9` (NumPy `np.where`) mà không cảnh báo `-1e9` gây tràn số `OverflowError` trên kiểu `float16` (AMP RTX 4060) và `(-inf) - (-inf) = NaN` khi trừ `max` trên hàng bị mask toàn bộ.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p09-02.json:29` (`stepByStepExplanationMarkdownVi`): chỉ có **139 từ** (nằm trong nhóm 72 bài nén quá mức `< 140` từ của `V3-ACAD-010`), chưa giải thích cơ chế **Padding Mask** (che cột token `[PAD]` chiều `K`) dù `commonErrorsVi[0]` nhắc đến giao giữa padding mask và causal mask, và chưa giải thích rõ hai luồng Bidirectional Encoder (BERT/ViT) vs Causal Decoder (GPT) đã nêu ở `learningObjectivesVi[0]`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:2252-2265` (`ex-p09-02-coldstart-future-test.testCases`): chỉ có 2 test cases đơn giản; thiếu ca kiểm thử hàm Self-Attention không che thật sự và ca rò rỉ nhân tính `lambda X: X * X[-1]` (sẽ bắt được lỗi người học khởi tạo `X1 = np.zeros((T, D))` thay vì ngẫu nhiên).
  - `phase-07-11-tracks.json:2176` (`ex-p09-02-debug-causal-mask`): đề bài tiết lộ trực tiếp tham số `k=1` và giá trị `-1e9`, giảm độ tự suy luận ở mức L4.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-p09-02.json` lên ~300–400 từ: (1) phân biệt Bidirectional Attention (Encoder: BERT, ViT) vs Causal Attention (Decoder: GPT, LLaVA LLM); (2) giải thích rõ **Padding Mask** che cột $j$ là `[PAD]` vs **Causal Mask** che $j > i$ và cách kết hợp cả hai; (3) giải thích bẫy `-1e9` tràn `float16` (`-65504`) trên RTX 4060 AMP (nên dùng `-np.inf` / `float('-inf')` hoặc `torch.finfo(dtype).min`) và lý do hàng toàn `-inf` gây `NaN`.
  - [ ] Trong `ex-p09-02-debug-causal-mask`: diễn đạt lại `promptMarkdownVi` nêu triệu chứng lỗi (tổng hàng < 1 và tự che mất chính token hiện tại) thay vì đọc sẵn lời giải `k=1` và `-1e9`; thêm test case thứ 3.
  - [ ] Trong `ex-p09-02-coldstart-future-test`: bổ sung test case truyền vào một hàm dot-product attention thực sự bị thiếu mask và một hàm rò rỉ nhân tính `lambda X: X * X[-1:]` để ép người học sinh đầu vào `X1` đa dạng khác 0.
  - [ ] Sửa tên hàm trong đề bài câu `p09-q6` (`content/assessments/phase-07-11-tracks.json:317`) thành `causal_attention_weights(scores)` khớp với `starterCode`.

#### `086` · `lesson-p09-03` — Multi-Head Attention & Positional Encoding (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `55p -> thực tế 60p`)
- **Tệp**: `content/lessons/phase-09/lesson-p09-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p09-02']` -> `['lesson-p09-02', 'lesson-p05-03']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p09-03.json:22, 28`: đánh đồng **permutation equivariance** ($\text{SelfAttn}(\pi(X)) = \pi(\text{SelfAttn}(X))$, đẳng biến hoán vị) với **permutation invariance** (bất biến hoán vị).
  - `lesson-p09-03.json:28` (`technicalDefinitionVi`): khẳng định sai rằng Sinusoidal/Learned Positional Encoding chỉ cộng 'vào $Q, K$' (thực tế cộng vào token embeddings đầu vào $X$, ảnh hưởng cả $Q, K, V$; chỉ RoPE mới xoay riêng $Q, K$).
  - `lesson-p09-03.json:32-34` (`runnableCodeExample`): tiêu đề hứa cài đặt 'Multi-Head Attention + Sinusoidal Positional Encoding' nhưng code hoàn toàn bỏ quên Positional Encoding.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p09-03.json:28-30`: thiếu công thức tường minh của Sinusoidal PE ($10000^{2i/d_{\text{model}}}$) và thiếu cầu nối C++ giải thích vì sao mảng liên tiếp row-major `(B, T, D)` có stride `(T*D, D, 1)` nên `.view(B, h, T, d_k)` đọc nhầm qua ranh giới các token.
  - `lesson-p09-03.json:51-54`: đảo ngược thứ tự độ khó giữa Guided Practice (`L4 DEBUG_REPAIR`) và Independent Practice (`L1 MCQ`), đồng thời thiếu hoàn toàn bài tự code từ đầu `L5 COLD_START` (`V3-ACAD-011`).
  - `lesson-p09-03.json:75-79`: thiếu `src-tfm-attention-paper` (Vaswani et al., 2017) trong `sourceIds` dù bài giảng trích dẫn trực tiếp 'Sinusoidal (Vaswani 2017)'.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:2314` (`ex-p09-03-debug-view-transpose.promptMarkdownVi`): lộ nguyên văn biểu thức đáp án `.view(B, T, num_heads, d_k).transpose(1, 2)` ngay trong đề bài.
  - Không có bất kỳ bài tập code hay câu hỏi quiz nào kiểm tra kiến thức Positional Encoding (50% chủ đề bài học không được đánh giá).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa thuật ngữ ở `lesson-p09-03.json:22, 28` thành **đẳng biến hoán vị (permutation equivariance)** $\text{SelfAttn}(\pi(X)) = \pi(\text{SelfAttn}(X))$ và tách rõ: Sinusoidal/Learned PE cộng vào đầu vào $X$ (`X + PE`), còn RoPE xoay cặp tọa độ của $Q, K$ theo vị trí.
  - [ ] Bổ sung công thức toán Sinusoidal PE chuẩn Vaswani et al. (2017), thêm cầu nối C++ row-major memory stride giải thích lỗi `.view(B, h, T, d_k)`, gắn thêm `src-tfm-attention-paper` vào `sourceIds`, và cài đặt thật hàm/lớp `sinusoidal_positional_encoding(max_len, d_model)` ngay trong `runnableCodeExample` đúng như tiêu đề.
  - [ ] Xóa đoạn lộ đáp án `.view(B, T, num_heads, d_k).transpose(1, 2)` khỏi `promptMarkdownVi` của `ex-p09-03-debug-view-transpose` và sửa lại gợi ý L5 cho khớp `starterCode`.
  - [ ] Đảo `ex-p09-03-mcq-mha-params` lên làm Guided Practice (hoặc warmup) và bổ sung 1 bài **`L5 COLD_START`** bắt buộc yêu cầu tự cài đặt `MultiHeadAttention` hoặc `sinusoidal_positional_encoding` (có >= 3 test cases kiểm tra giá trị số, bất biến hoán vị khi chưa có PE vs phá vỡ đẳng biến khi có PE).

#### `087` · `lesson-p09-04` — Kiến trúc Transformer & Vision Transformers (ViT) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-09/lesson-p09-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p09-03']` -> `['lesson-p09-03', 'lesson-p06-03', 'lesson-p05-09']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p09-04.json:28, 34`: thiếu phép chuẩn hóa cuối `y = LN(z_L^0)` (Final LayerNorm trên luồng Pre-LN trước tầng phân loại `head`) theo đúng Eq. (4) của Dosovitskiy et al. (ICLR 2021).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `phase-07-11-tracks.json:2468-2476` (`ex-p09-04-predict-vit-tokens.hints[3..4]`): dính văn mẫu trace code rập khuôn `V3-ACAD-003` không ăn nhập gì với câu hỏi tính kích thước patch ViT.
  - `phase-07-11-tracks.json:2540-2543` (`ex-p09-04-fill-patch-embed.hints[4]`): gợi ý cấp L5 chứa 9 dấu `___`, trống rỗng hơn cả `starterCode` (3 dấu `___`).
  - Lệch lịch tuần giữa `readings.json` (`reading-w18` gắn vào `lesson-p09-04` ở Tuần 18) và `WEEKLY_PLAN.json` (`lesson-p09-04` nằm ở Tuần 19).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:2504-2516` (`ex-p09-04-fill-patch-embed.testCases`): chỉ kiểm tra `out.shape`, để lọt hoàn toàn các lỗi quên cộng `pos_embed`, ghép sai thứ tự `[patches, cls]`, hoặc trả về tensor hằng `zeros`.
  - Thiếu bài tự viết từ trang trắng `L5 COLD_START` cho khối Pre-LN Transformer Block hoặc ViT (`V3-ACAD-011`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung `self.norm_final = nn.LayerNorm(dim)` trước `self.head(self.norm_final(x[:, 0]))` trong `MiniViT` và cập nhật Eq. (4) $\mathbf{y} = \text{LN}(\mathbf{z}_L^0)$ trong `technicalDefinitionVi`.
  - [ ] Đổi `ex-p09-04-predict-vit-tokens` sang `MCQ` và viết lại gợi ý L4/L5 đúng toán học lưới patch 2D.
  - [ ] Sửa gợi ý L5 và siết chặt `testCases` của `ex-p09-04-fill-patch-embed`: gán giá trị khác 0 cho `cls_token` và `pos_embed`, kiểm tra giá trị số tại `out[:, 0]` đúng bằng `cls_token + pos_embed[:, 0]`, kiểm tra `out[:, 1:]` khớp phép chiếu `proj(x)` + `pos_embed[:, 1:]`, và thêm `negativeMutants` quên `pos_embed` / đảo thứ tự `cat`.
  - [ ] Thêm 1 bài tập `L5 COLD_START` tự viết khối `PreLNTransformerBlock` (kiểm tra residual identity khi trọng số bằng 0, kiểm tra gradient flow và shape) và đồng bộ tuần của `reading-w18` với `WEEKLY_PLAN.json`.

#### `088` · `lesson-p09-05` — Học tương phản (Contrastive Learning) & Nội bộ CLIP (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-09/lesson-p09-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p09-04']` -> `['lesson-p09-04', 'lesson-p07-07', 'lesson-p03-09']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p09-05.json:22` (`learningObjectivesVi[2]`): nêu 'gradient accumulation' như cách khắc phục trực tiếp giới hạn batch nhỏ của InfoNCE mà không chỉ rõ rằng Gradient Accumulation tiêu chuẩn vẫn giữ nguyên số lượng mẫu âm nhỏ $m - 1$ trong mỗi micro-batch (cần phân biệt với **GradCache**, **MoCo queue**, hoặc **SigLIP**).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p09-05.json:30` (`workedExampleMarkdownVi`): dừng giữa chừng ở hàng 0 và cột 0, chưa tính nốt hàng 1, cột 1 và trung bình cộng `0.5 * (loss_i2t + loss_t2i)`.
  - Thiếu bài tập tự cài đặt từ trang trắng `L5 COLD_START` (`V3-ACAD-011`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:2630-2643` (`ex-p09-05-debug-clip-loss.testCases`): **Lỗ hổng bypass 100%** — cả 2 test cases chỉ kiểm tra bất biến tỷ lệ/đối xứng/kẹp trần nên `return torch.tensor(0.0)` PASS tuyệt đối! Bắt buộc phải đối chiếu giá trị số chính xác của InfoNCE và kiểm tra `loss.requires_grad` / `.backward()`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Chính xác hóa `learningObjectivesVi[2]` và Mục 3 của `stepByStepExplanationMarkdownVi`: giải thích rõ vì sao Gradient Accumulation thông thường KHÔNG tăng số in-batch negatives ($m-1$) trong InfoNCE, và đối chiếu 3 hướng xử lý đúng trên 8GB VRAM (SigLIP sigmoid loss độc lập kích thước batch, GradCache hai pha, hoặc LoRA fine-tune kèm hard negatives).
  - [ ] Hoàn tất phép tính trung bình cuối cùng trong `workedExampleMarkdownVi`.
  - [ ] Vá ngay lỗ hổng chấm điểm ở `ex-p09-05-debug-clip-loss`: thêm test kiểm tra giá trị số chính xác của `clip_loss` (ví dụ khớp `0.0008...` cho cặp khớp và `> 5.0` cho cặp nghịch đảo, cộng kiểm tra gradient khác 0 khi gọi `.backward()`) và thêm `negativeMutant` trả về `torch.tensor(0.0)`.
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` (ví dụ tự viết hàm tính `clip_zero_shot_probs(img_emb, class_txt_embs, temperature)` hoặc `siglip_pairwise_loss`).

#### `089` · `lesson-p09-06` — Vision-Language Models (VLM) & Multimodal Fusion (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `55p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-09/lesson-p09-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p09-05']` -> `['lesson-p09-05']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p09-06.json:29`: nên bổ sung 1 lưu ý ngắn về việc gán `labels = -100` (`ignore_index`) tại toàn bộ vị trí `N_vis` visual tokens và prompt người dùng khi tính Causal LM Cross-Entropy Loss cho VLM.
  - `phase-07-11-tracks.json:2721-2725` (`ex-p09-06-predict-vlm-tokens.hints[3]`): gợi ý L4 dán văn mẫu trace code `V3-ACAD-003` không khớp bài toán tính số lượng token.
  - `phase-07-11-tracks.json:2750 vs 2800` (`ex-p09-06-coldstart-cross-attn`): đề bài không nêu rõ yêu cầu cộng nhánh residual `q + out` nhưng lời giải và gợi ý L3/L5 lại dùng `q + out`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:2758-2769` (`ex-p09-06-coldstart-cross-attn.testCases`): **Lỗ hổng chỉ kiểm tra `.shape`** — trả về `torch.zeros(B, num_queries, dim)` không cần `MultiheadAttention` vẫn PASS 100% mọi test! Cần kiểm tra sự tồn tại của `nn.MultiheadAttention`, sự thay đổi của `out` khi `vis_tokens` thay đổi, và lan truyền gradient `.backward()` về cả `self.queries` lẫn `vis_tokens`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung lưu ý `ignore_index = -100` trên visual tokens khi tính Causal LM Loss vào `stepByStepExplanationMarkdownVi` của `lesson-p09-06.json`.
  - [ ] Đổi `ex-p09-06-predict-vlm-tokens` sang `MCQ` và viết lại gợi ý L4 đúng ngữ cảnh tính toán token VLM.
  - [ ] Trong `ex-p09-06-coldstart-cross-attn`: nêu rõ hợp đồng đầu ra (ví dụ `return q + attn_out` hoặc `return attn_out`) trong `promptMarkdownVi`, và nâng cấp bộ test lên >= 4 ca kiểm thử: (1) kiểm tra shape với nhiều `N_vis` khác nhau; (2) kiểm tra module chứa `nn.MultiheadAttention` và `nn.Parameter` queries; (3) kiểm tra `out` thay đổi khi `vis_tokens` thay đổi (chặn `return zeros` hoặc `return q`); (4) gọi `out.sum().backward()` kiểm tra `vis_tokens.grad` và `queries.grad` khác 0.

#### `090` · `lesson-p09-07` — Fine-Tuning hiệu quả tham số: LoRA & PEFT trên 8GB VRAM (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `55p -> thực tế 60p`)
- **Tệp**: `content/lessons/phase-09/lesson-p09-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p09-06']` -> `['lesson-p09-06', 'lesson-p05-05', 'lesson-p05-08']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p09-07.json:22 vs 29-34`: mục tiêu học tập cam kết dạy cài đặt/áp dụng **Gradient Accumulation** nhưng phần giải thích và code mẫu không trình bày thuật toán chia `loss / accum_steps` (cũng như lỗi nhân nhầm learning rate nếu quên chia `accum_steps` và quên flush batch dư cuối epoch).
  - `lesson-p09-07.json:28`: ghi `Hu et al. 2021` thay vì dẫn chuẩn hội nghị bình duyệt `Hu et al., ICLR 2022 (arXiv:2106.09685)`.
  - `phase-07-11-tracks.json:2876 vs 2882`: đề bài `ex-p09-07-debug-lora-freeze` gọi tên lớp là `BrokenLoRA` trong khi `starterCode` ghi `class FixedLoRA`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:2884-2895` (`ex-p09-07-debug-lora-freeze.testCases`): **Lỗ hổng chấm ĐẬU cho chính lỗi chí mạng bài học cảnh báo** — đặt cả `A = torch.zeros(...)` và `B = torch.zeros(...)` hoặc sửa `forward` thành `return self.base(x)` vẫn PASS 100% cả 2 test cases! Bắt buộc kiểm tra `m(x).sum().backward()` cho `m.B.grad.abs().sum() > 0` và kiểm tra đầu ra thay đổi đúng công thức `scale * (x @ A.T) @ B.T` khi cập nhật `B`.
  - Thiếu bài tập tự viết từ trang trắng `L5 COLD_START` (ví dụ tự viết `LoRALinear` + vòng lặp `gradient_accumulation_step` hoàn chỉnh).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung tiểu mục ngắn và đoạn code chuẩn về **Gradient Accumulation** (`(loss / accum_steps).backward()`, step mỗi `accum_steps` hoặc cuối DataLoader) vào `lesson-p09-07.json` để hoàn thành trọn vẹn `learningObjectivesVi[2]`; cập nhật trích dẫn `Hu et al., ICLR 2022 (arXiv:2106.09685)`.
  - [ ] Đồng bộ tên lớp `FixedLoRA` trong đề bài `ex-p09-07-debug-lora-freeze`, sửa gợi ý L5 không xóa code có sẵn, và thêm 2 test cases mới: (1) gọi `m(x).sum().backward()` kiểm tra `m.B.grad` khác 0 và `m.base.weight.grad is None` (chặn lỗi `A=0, B=0` và lỗi xóa nhánh LoRA); (2) gán giá trị cụ thể cho `A, B` kiểm tra khớp `m.base(x) + (x @ A.T @ B.T) * (alpha / r)`. Thêm `negativeMutant` có `A=0, B=0`.
  - [ ] Bổ sung 1 bài tập `L5 COLD_START` tự viết hàm `merge_lora_weight` + bước huấn luyện tích lũy gradient `accum_steps`.

#### `091` · `lesson-p09-08` — Tối ưu hiệu suất mô hình: Quantization, Distillation & KV-Cache (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-09/lesson-p09-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p09-07']` -> `['lesson-p09-07', 'lesson-p03-09']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p09-08.json:28` (`technicalDefinitionVi`): dùng trùng một ký hiệu $T$ cho 3 đại lượng khác nhau trong cùng một định nghĩa (độ dài chuỗi $T$, nhiệt độ chưng cất $T$, và chỉ số mô hình thầy $z_T$).
  - `lesson-p09-08.json:29`: trộn lẫn phép chia nhị phân `1024^2` (`224 MiB`) với phép chia thập phân `1000` (`14.3 GB` thay vì `14.0 GiB` hoặc `15.03 GB`).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p09-08.json:29` (`stepByStepExplanationMarkdownVi`, 148 từ): chưa giải thích ngắn về Knowledge Distillation (như lưu ý thứ tự đối số ngược `F.kl_div(log_softmax_student, softmax_teacher, reduction='batchmean')` trong PyTorch) và chưa liên hệ sang kiểu `int8_t` / căn chỉnh bộ nhớ C++ (`V3-ACAD-016`).
  - `phase-07-11-tracks.json:2979-2982` (`ex-p09-08-predict-kv-cache.hints[4]`): gợi ý L5 dán văn mẫu rập khuôn `V3-ACAD-003` không khớp nội dung bài tính bộ nhớ KV-Cache.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:2941-2956` (`ex-p09-08-predict-kv-cache`): gắn nhầm `PREDICT_OUTPUT` thay vì `MCQ` và dính lỗ hổng đoán mò `V3-ACAD-007`.
  - `phase-07-11-tracks.json:3010-3022` (`ex-p09-08-coldstart-quantize.testCases`): chỉ có 2 test cases; nên thêm test thứ 3 kiểm tra `sc.shape == (w.size(0), 1)` và kẹp đối xứng `q.min() >= -127` (tránh nhầm sang `-128` của asymmetric int8).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Đổi ký hiệu nhiệt độ trong công thức Knowledge Distillation ở `lesson-p09-08.json:28` thành $\tau$ ($\text{KL}(\text{softmax}(z_{\text{teacher}} / \tau) \parallel \text{softmax}(z_{\text{student}} / \tau)) \cdot \tau^2$), bổ sung 1 đoạn ngắn lưu ý `F.kl_div` trong PyTorch + liên hệ `int8_t` C++/Tensor Core, và chuẩn hóa đơn vị `MiB`/`GiB` (`224.0 MiB` -> `14.0 GiB` khi nhân 64).
  - [ ] Đổi `ex-p09-08-predict-kv-cache` sang `MCQ` và viết lại gợi ý L5 (`2^25 / 2^20 = 2^5 MiB`).
  - [ ] Bổ sung test case thứ 3 cho `ex-p09-08-coldstart-quantize` kiểm tra `sc.shape` và giá trị âm cực biên `-127`.

### Batch 11 — Phase 10: Object Detection, Segmentation, SAM & NVIDIA TAO (`lesson-p10-01..06`)

#### `092` · `lesson-p10-01` — Phát hiện vật thể, Bounding Boxes, Box IoU & NMS (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-10/lesson-p10-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p09-mastery']` -> `['assess-p09-mastery', 'lesson-p06-08', 'lesson-p07-08']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p10-01.json:20 vs 28-30`: nêu mục tiêu phân biệt `[x1, y1, x2, y2]` vs `[cx, cy, w, h]` nhưng thiếu bảng công thức quy đổi tọa độ giữa 3 chuẩn (`xyxy`, YOLO `cxcywh`, và COCO `xywh` góc trên-trái).
  - `lesson-p10-01.json:14, 34` (`V3-ACAD-014`): gắn nhãn `LOCAL_RTX4060_GPU` nhưng code mẫu chỉ lặp `.tolist()` Python thuần và bài tập chỉ chạy trên trình duyệt, chưa giới thiệu `torchvision.ops.batched_nms` (tối ưu C++/CUDA).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:3144-3157` (`ex-p10-01-coldstart-nms.testCases`): mới có 2 test cases; thiếu test chuỗi 3 hộp `A-B-C` kiểm tra đúng tính chất tham lam tuần tự của NMS (hộp `B` đã bị loại không được phép loại tiếp hộp `C`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung bảng quy đổi 3 chuẩn hộp giới hạn (`xyxy`, `cxcywh` chuẩn hóa, COCO `xywh`) và ghi chú hàm chuẩn công nghiệp `torchvision.ops.batched_nms` (kernel C++/CUDA) vào `stepByStepExplanationMarkdownVi` của `lesson-p10-01.json`.
  - [ ] Thêm test case thứ 3 cho `ex-p10-01-debug-iou-neg` (hai hộp chỉ lệch theo 1 trục và hộp suy biến) và thêm test chuỗi 3 hộp `A-B-C` + sắp xếp đa lớp xen kẽ cho `ex-p10-01-coldstart-nms`.

#### `093` · `lesson-p10-02` — Phân vùng Semantic, Instance & Panoptic Segmentation (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-10/lesson-p10-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p10-01']` -> `['lesson-p10-01']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p10-02.json:28-29`: nên ghi rõ trích dẫn nguồn gốc công thức PQ từ bài báo gốc **Kirillov et al., CVPR 2019** và quy ước $\text{PQ} = 0$ khi $|\text{TP}| = 0$.
  - `lesson-p10-02.json:14` (`V3-ACAD-014`): gắn nhãn `LOCAL_RTX4060_GPU` trong khi bài tập lập trình chỉ chạy Python thuần trên trình duyệt.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:3269-3280` (`ex-p10-02-coldstart-panoptic-merge.testCases`): cả 2 test cases đều đưa đầu vào `instances` đã sắp xếp sẵn giảm dần theo `score` và không có ca chồng lấn một phần (`0.5 <= free_ratio < 1.0`), bỏ lọt lỗi quên sort theo `score` và lỗi ghi đè cả vùng `coords` thay vì chỉ vùng `free`!
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Ghi chú trích dẫn `Kirillov et al., CVPR 2019` và điều kiện biên $|\text{TP}| = 0 \implies \text{PQ} = 0$ ở công thức Panoptic Quality trong `lesson-p10-02.json:29`; làm rõ nhãn runtime mô phỏng Pyodide vs thực thi PyTorch.
  - [ ] Bổ sung 2 test cases mới vào `ex-p10-02-coldstart-panoptic-merge`: (1) danh sách `instances` **chưa sắp xếp** (`score = 0.4` đứng trước `score = 0.95` trên cùng vùng pixel); (2) hai instance chồng lấn 1/3 diện tích (`free_ratio = 2/3 >= 0.5`) kiểm tra pixel giao nhau vẫn giữ `instance_id = 1` của thực thể điểm cao hơn, đồng thời kiểm tra `stuff_map` đầu vào không bị sửa tại chỗ (aliasing). Thêm `negativeMutants` quên sort và ghi đè toàn bộ `coords`.

#### `094` · `lesson-p10-03` — Thước đo phân vùng: Mask IoU, Dice Coefficient & Boundary mAP (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `45p -> thực tế 45p`)
- **Tệp**: `content/lessons/phase-10/lesson-p10-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p10-02']` -> `['lesson-p10-02', 'lesson-p02-05']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p10-03.json:79` (`V3-ACAD-013`): ghi sai mã Lab thành `lab-15-segmentation-iou-dice` thay vì ID thật `/labs/lab-15-iou-dice`.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `phase-07-11-tracks.json:3325-3341` (`ex-p10-03-predict-dice`): gắn modality `PREDICT_OUTPUT` dù là bài tập tính tay trắc nghiệm không có đoạn code Python.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:3394-3407` (`ex-p10-03-coldstart-boundary.testCases`) & `content/assessments/phase-07-11-tracks.json:431-444` (`p10-q6`): cả hai đều chỉ test trường hợp `empty-empty` (`(1.0, 1.0)`) mà quên test trường hợp **chỉ 1 mặt nạ rỗng** (`pred = 0, gt = 1 -> (0.0, 0.0)`), khiến lỗi `if ps == 0 or gs == 0: return 1.0` vẫn PASS 100%!
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa `lesson-p10-03.json:79` thành liên kết chuẩn `[/labs/lab-15-iou-dice](/labs/lab-15-iou-dice)`.
  - [ ] Đổi `ex-p10-03-predict-dice` sang `MCQ`.
  - [ ] Bổ sung test chỉ 1 mặt nạ rỗng (`pred=zeros, gt=ones -> (0.0, 0.0, 0.0)`) và test hình vuông đồng tâm lệch viền (`6x6` vs `4x4 -> Boundary IoU = 0.0`) vào `ex-p10-03-coldstart-boundary`, đồng thời thêm test `iou_and_dice_safe([0, 0], [1, 0]) == (0.0, 0.0)` vào câu thi `p10-q6` (`assess-p10-mastery`).

#### `095` · `lesson-p10-04` — Kiến trúc Segmentation: U-Net, Mask Decoder & Transformer Seg (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `55p -> thực tế 60p`)
- **Tệp**: `content/lessons/phase-10/lesson-p10-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p10-03']` -> `['lesson-p10-03', 'lesson-p06-05', 'lesson-p09-03']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p10-04.json:29` (`stepByStepExplanationMarkdownVi`): chỉ dài **132 từ** (thuộc nhóm nén quá mức `< 140` từ của `V3-ACAD-010`), chưa giải thích cụ thể cơ chế hoạt động của Query-based Mask Decoder (Mask2Former) và chưa dạy cú pháp `torch.einsum('bqd,bdhw->bqhw', ...)` (cùng cách viết tương đương `(query @ pixel.flatten(2)).view(B, Q, H, W)`) trước khi bắt làm ở bài L5 và dùng lại ở `lesson-p10-05`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:3456` (`ex-p10-04-debug-unet-cat.promptMarkdownVi`): tiết lộ nguyên văn đoạn code sửa lỗi `size=skip.shape[-2:]` ngay trong đề bài, và `testCases` chỉ kiểm tra `.shape` mà không kiểm tra giá trị đi qua `self.conv(torch.cat([up, skip], dim=1))`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-p10-04.json` lên ~300–350 từ: giải thích rõ luồng Query-based Mask Decoder (Mask2Former), hướng dẫn cả 2 cách nhân Query `(B, Q, D)` với Pixel Features `(B, D, H, W)` bằng `(query @ pixel.flatten(2)).view(B, Q, H, W)` và `torch.einsum('bqd,bdhw->bqhw', query, pixel)`, đồng thời bổ sung minh họa ngắn vào `runnableCodeExample`.
  - [ ] Xóa đoạn lộ code `Hãy sửa bằng size=skip.shape[-2:]` khỏi đề bài `ex-p10-04-debug-unet-cat` (chỉ mô tả lỗi `RuntimeError` khi `skip` có kích thước lẻ `35x35`) và bổ sung kiểm tra giá trị/gradient qua cả `low` và `skip` trong `testCases`.
  - [ ] Thêm test case thứ 3 cho `ex-p10-04-coldstart-query-mask` với `B > 1, Q > 1, H != W` kiểm tra chính xác giá trị số.

#### `096` · `lesson-p10-05` — Segment Anything (SAM): Promptable Masks & Zero-Shot (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `55p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-10/lesson-p10-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p10-04']` -> `['lesson-p10-04', 'lesson-p09-04']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p10-05.json:32-34` (`runnableCodeExample`): tiêu đề gọi là `'2-way Cross-Attn'` trong khi code chỉ thực hiện 1 chiều Cross-Attention (`tokens` -> `img_flat`) và dự đoán IoU trực tiếp từ `mask_out` thay vì `iou_token` riêng như Kirillov et al. (2023, Appendix A).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p10-05.json:48`: nêu đúng lỗi thực tế quên quy đổi tọa độ prompt `(x, y)` khi resize cạnh dài ảnh về `1024`, nhưng trong thân bài chưa cung cấp công thức biến đổi tọa độ `scale = 1024 / max(H, W)`.
  - `lesson-p10-05.json:14 vs 51-54` (`V3-ACAD-011`, `V3-ACAD-014`): bài học nâng cao 55 phút gắn nhãn `LOCAL_RTX4060_GPU` nhưng chỉ có bài điền khuyết L3 chuỗi Python cơ bản, thiếu bài `L5 COLD_START`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - Thiếu bài tập `L5 COLD_START` đòi hỏi tư duy hình học CV / PyTorch tương xứng với chuẩn đầu ra Phase 10 (`V3-ACAD-011`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Chỉnh tiêu đề `runnableCodeExample.titleVi` của `lesson-p10-05.json` thành mô phỏng rút gọn (hoặc thêm dòng thứ 2 `img_flat = img_flat + cross_attn_i2t(img_flat, tokens, tokens)` để thực sự là 2-way Cross-Attention!) và ghi chú ngắn về `iou_token` + công thức `ResizeLongestSide(1024)` biến đổi tọa độ điểm/hộp prompt.
  - [ ] Giữ `ex-p10-05-fill-sam-cache` làm bài khởi động nhanh nhưng **bổ sung 1 bài `L5 COLD_START`** thực chất: viết hàm `transform_sam_prompts_and_select_mask(point_xy, orig_hw, masks_3hw, iou_scores, multimask=True)` thực hiện (1) ánh xạ chính xác tọa độ `(x, y)` từ `(H, W)` sang không gian cạnh dài `1024` giữ tỷ lệ khung hình, và (2) chọn mặt nạ nhị phân `(logits > 0.0)` có `iou_scores` cao nhất (với >= 3 test cases kiểm tra ảnh ngang, ảnh dọc, và ngưỡng logit `0.0`).

#### `097` · `lesson-p10-06` — NVIDIA TAO Toolkit, TensorRT & WSL2/Docker trên Windows (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `55p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-10/lesson-p10-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p10-05']` -> `['lesson-p10-05', 'lesson-p08-07', 'lesson-p09-08']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-p10-06.json:72` (`V3-ACAD-013`): gắn sai từ khóa từ vựng `term-p09-kv-cache` không liên quan tới pipeline phân vùng/phát hiện vật thể của NVIDIA TAO & TensorRT.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p10-06.json:26-30` (`V3-ACAD-016`): chưa khai thác nền tảng C++ của sinh viên để giải thích cách TensorRT hợp nhất tầng (**Layer Fusion**: gộp `Conv2d + BatchNorm2d + ReLU` thành 1 CUDA kernel duy nhất để tránh đọc/ghi VRAM trung gian) và nguyên lý cắt tỉa kênh có cấu trúc (**Structured $L_1$ Channel Pruning**).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:3775` (`ex-p10-06-coldstart-spec-check.promptMarkdownVi`): đọc chép nguyên văn cả 4 biểu thức điều kiện Python ngay trong đề bài của một bài gắn nhãn `L5 COLD_START`.
  - `phase-07-11-tracks.json:3780-3793` (`ex-p10-06-coldstart-spec-check.testCases`): chỉ có `tc-1` (0 lỗi) và `tc-2` (cả 4 lỗi cùng lúc), để lọt hoàn toàn lời giải chỉ kiểm tra 1 điều kiện rồi trả cứng cả 4 chuỗi lỗi, hoặc nhầm `pruned=False, retrained=False` thành lỗi!
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Thay `term-p09-kv-cache` ở `lesson-p10-06.json:72` bằng từ khóa phù hợp (ví dụ `term-p10-sam` hoặc thêm từ mục mới cho TensorRT / Structured Pruning), và bổ sung mục giải thích **Conv-BatchNorm Folding** + **Structured Channel Pruning** kèm liên hệ C++/CUDA memory-bandwidth fusion vào `stepByStepExplanationMarkdownVi`.
  - [ ] Thiết kế lại hoặc nâng cấp `ex-p10-06-coldstart-spec-check`: (1) nếu giữ bài kiểm tra cấu hình thì mô tả yêu cầu bằng ngôn ngữ kỹ thuật tự nhiên (KHÔNG chép sẵn code `cfg.get(...)`) và bổ sung ít nhất 3 test cases từng lỗi đơn lẻ (ví dụ `pruned=False, retrained=False` -> `[]`; chỉ lệch `build_gpu != target_gpu` -> `['ENGINE_ARCH_MISMATCH']`); HOẶC tốt hơn là nâng bài L5 thành cài đặt hàm **gộp trọng số `fuse_conv_bn_eval(w_conv, b_conv, mean, var, gamma, beta, eps)`** bằng NumPy/PyTorch kiểm chứng đầu ra khớp tuyệt đối trước/sau khi gộp tầng cho TensorRT!

### Batch 12 — Phase 11: Phương pháp Nghiên cứu Khoa học AI Đại học (`lesson-p11-01..06`)

#### `098` · `lesson-p11-01` — Phương pháp đọc bài báo khoa học AI (3-Pass Method) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 65p`)
- **Tệp**: `content/lessons/phase-11/lesson-p11-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-p10-mastery', 'assess-eng-mastery']` -> `['assess-p10-mastery', 'assess-eng-mastery']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p11-01.json:27`: dẫn tên `Keshav's 3-Pass Paper Reading Framework` nhưng thiếu thông tin trích dẫn học thuật chuẩn (`Keshav, ACM SIGCOMM CCR 2007`) làm gương cho sinh viên học cách trích dẫn khoa học ở Phase 11.
  - `lesson-p11-01.json:54-67` vs `ex-p11-01-mcq-3pass`: câu hỏi inline quiz `qc-p11-01-1` lặp lại gần y nguyên nội dung câu hỏi `ex-p11-01-mcq-3pass` (cùng hỏi mục tiêu Lượt 1).
  - `lesson-p11-01.json` & `WEEKLY_PLAN.json:1428-1450` (`V3-ACAD-012`): chưa liên kết rõ và chưa tính ~15–20 phút của `reading-w20` (`readings.json:852`) vào thời lượng thực tế (Tuần 20 đang `400/420` phút, cộng thêm `reading-w20` sẽ chạm/vượt trần `420` phút).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:3899-3916` (`ex-p11-01-coldstart-paper-audit`): đề bài lộ sẵn toàn bộ cú pháp `note.get(...)` và `testCases` chỉ kiểm tra 2 cực (đạt hết vs trượt hết), bỏ lọt lỗi chuỗi toàn khoảng trắng `'   '`, lỗi thiếu chỉ 1 trường trong 5C, và lỗi gộp chung 3 cờ cảnh báo vào 1 câu `if`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung trích dẫn đầy đủ `Keshav (ACM SIGCOMM CCR, 2007)` vào `lesson-p11-01.json:27`, đổi câu hỏi `qc-p11-01-1` sang kiểm tra phản biện bảng số liệu Lượt 2 (tránh trùng `ex-p11-01-mcq-3pass`), và hạch toán minh bạch thời lượng của `reading-w20` trong ngân sách Tuần 20.
  - [ ] Viết lại đề `ex-p11-01-coldstart-paper-audit` theo yêu cầu nghiệp vụ tự nhiên (không đọc chép code `note.get(...)`) hoặc nâng cấp thành bài phân tích bảng thực nghiệm phát hiện bất thường (ví dụ phát hiện chênh lệch pretrain data / lệch backbone / thiếu std giữa các hàng bảng kết quả), kèm >= 4 test cases tách biệt từng lỗi đơn lẻ và chuỗi toàn dấu cách `'   '`.

#### `099` · `lesson-p11-02` — Đặt câu hỏi nghiên cứu, Giả thuyết & Tổng quan tài liệu (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-11/lesson-p11-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p11-01']` -> `['lesson-p11-01']`
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:4028-4041` (`ex-p11-02-coldstart-rq-validator.testCases`): bộ test bị nhiễu biến (confounded) giữa `naive_tool_only=True` và độ dài chuỗi `< 5`, khiến lời giải bỏ quên hoàn toàn kiểm tra `naive_tool_only` HOẶC bỏ quên hoàn toàn kiểm tra 4 trường phương pháp luận vẫn PASS 100%!
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Cô lập từng biến kiểm thử trong `ex-p11-02-coldstart-rq-validator.testCases` (đúng tinh thần bài học!): (1) `tc-2`: đủ cả 4 trường dài `>= 10` ký tự NHƯNG `naive_tool_only=True` -> phải trả `False`; (2) `tc-3`: `naive_tool_only=False` nhưng thiếu hoặc để chuỗi trắng `'     '` ở đúng 1 trong 4 trường (lần lượt kiểm tra cả 4 khóa) -> phải trả `False`; (3) bổ sung 2 `negativeMutants` tương ứng với hai lỗi thiếu 1 vế trên.

#### `100` · `lesson-p11-03` — Xây dựng Baseline công bằng & Thiết kế thực nghiệm (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-11/lesson-p11-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p11-02']` -> `['lesson-p11-02', 'lesson-p04-01', 'lesson-p04-10']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `phase-07-11-tracks.json:4188-4191` (`ex-p11-03-debug-split-audit.hints[4]`): hỏng cú pháp Python trong khung gợi ý L5 (`=` thay cho `==`, `> =` thay cho `>=` — thuộc nhóm lỗi regex tự động `V3-ACAD-003`).
  - `lesson-p11-03.json:14-15` (`V3-ACAD-014`): gắn nhãn `LOCAL_RTX4060_GPU` nhưng `requiredPackages: []` và không có dòng code GPU nào.
  - Thiếu bài tự viết từ trang trắng `L5 COLD_START` (`V3-ACAD-011`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:4152-4165` (`ex-p11-03-debug-split-audit.testCases`): không có ca test lệch `split_hash` và không có ca test `base['selected_on'] == 'test'`, cho phép lời giải bỏ qua cả 2 điều kiện này vẫn đạt 100% điểm!
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa ngay lỗi cú pháp Python (`=` -> `==`, `> =` -> `>=`) trong gợi ý L5 của `ex-p11-03-debug-split-audit`, diễn đạt lại đề bài tự nhiên không chép sẵn biểu thức code, và bổ sung 2 test cases kiểm tra `base['split_hash'] != prop['split_hash'] -> False` cùng `base['selected_on'] = 'test' -> False` (kèm `negativeMutants` tương ứng).
  - [ ] Đồng bộ `executionRuntime` của `lesson-p11-03.json` (chuyển sang `LOCAL_PYTHON_CPU` hoặc bổ sung ví dụ ghi nhật ký thực nghiệm PyTorch + VRAM), và thêm 1 bài tập `L5 COLD_START` (ví dụ viết hàm kiểm tra tính cô lập Single-Factor-at-a-Time giữa hai cấu hình thí nghiệm và chọn checkpoint theo `val` trước khi lấy điểm `test` tương ứng).

#### `101` · `lesson-p11-04` — Tính tái lập (Reproducibility) & Nghiên cứu cắt bỏ (Ablations) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `55p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-11/lesson-p11-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p11-03']` -> `['lesson-p11-03', 'lesson-p05-10']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `phase-07-11-tracks.json:4315-4322` (`ex-p11-04-fill-seed.hints[4..5]`): lời giải đối chiếu `L6` (và gợi ý `L5`) import trực tiếp `torch` không tồn tại trên `PYODIDE_BROWSER` và làm mất tham số `torch_mod=None`, gây lỗi `ModuleNotFoundError` / `TypeError` trên chính `tc-1`.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p11-04.json:29`: nêu `PYTHONHASHSEED` nhưng chưa dặn phải đặt ở biến môi trường PowerShell (`$env:PYTHONHASHSEED='42'`) trước khi gọi `python.exe` mới có tác dụng.
  - `phase-07-11-tracks.json:4242-4250` (`ex-p11-04-predict-ablation.hints[3..4]`): dính văn mẫu trace code rập khuôn `V3-ACAD-003` trên câu hỏi đọc bảng Ablation.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:4345-4357` (`ex-p11-04-coldstart-ablation.testCases`): `tc-1` đặt sẵn `'A': 0.74` đứng trước `'C': 0.72` theo thứ tự chèn của dict, khiến lời giải quên sắp xếp giảm dần theo mức tăng điểm vẫn PASS 100%; đồng thời chưa kiểm tra ca biên sai số dấu phẩy động `0.72 - 0.70 >= 0.02` đã nhắc trong gợi ý L2.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa ngay gợi ý `L5` và lời giải `L6` của `ex-p11-04-fill-seed` khớp chính xác chữ ký `def lock_all_seeds(seed: int = 42, torch_mod=None) -> None:` của `referenceSolution`.
  - [ ] Đổi `ex-p11-04-predict-ablation` sang `MCQ` và viết lại gợi ý L4, L5 theo đúng phân tích đóng góp biên và độ trễ.
  - [ ] Trong `ex-p11-04-coldstart-ablation`: sửa/bổ sung test case có thứ tự đầu vào ngược chiều sắp xếp (ví dụ `{'C': 0.72, 'B': 0.705, 'A': 0.75}` -> phải trả `['A', 'C']` chứ không phải `['C', 'A']`), thêm test biên dấu phẩy động `base_score=0.70, {'M': 0.72}, min_gain=0.02 -> ['M']`, và thêm `negativeMutant` không gọi `sort`.
  - [ ] Bổ sung 1 dòng lưu ý cách đặt `$env:PYTHONHASHSEED='42'` và `$env:CUBLAS_WORKSPACE_CONFIG=':4096:8'` trên Windows PowerShell vào `lesson-p11-04.json`.

#### `102` · `lesson-p11-05` — Độ bất định thống kê, Seed Variance & Error Analysis sâu (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `55p -> thực tế 55p`)
- **Tệp**: `content/lessons/phase-11/lesson-p11-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p11-04']` -> `['lesson-p11-04', 'lesson-p03-06', 'lesson-p06-09']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p11-05.json:28, 34`: nên bổ sung lưu ý 2 dòng phân biệt Paired Bootstrap cho metric cộng tuyến tính từng mẫu (`diffs[idx].mean()` cho Accuracy) với metric phi tuyến toàn tập (`F1`, `mAP` cần tính lại hàm metric trên `y_pred[idx]` ở mỗi lượt bốc mẫu).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:4471-4484` (`ex-p11-05-coldstart-bootstrap.testCases`): chưa kiểm tra giá trị số của cận dưới `ci_lo` và cận trên `ci_hi` (hoặc trường hợp hai mảng tương quan hoàn hảo `m1 = m0 + 0.02` có phương sai hiệu bằng `0` nên `ci_lo == ci_hi == 0.02`), để lọt hàm cộng trừ hằng số giả tạo không chạy bootstrap.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Thêm ghi chú phân biệt Paired Bootstrap trên metric tuyến tính theo mẫu (Accuracy) vs phi tuyến toàn tập (F1, mAP) vào `stepByStepExplanationMarkdownVi` của `lesson-p11-05.json`.
  - [ ] Bổ sung test case thứ 3 cho `ex-p11-05-coldstart-bootstrap`: kiểm tra ca dịch chuyển hằng số cặp `m0 = [0., 1., 0., 1.], m1 = m0 + 0.05` bắt buộc cho `lo == 0.05` và `hi == 0.05` (chứng minh lấy mẫu **theo cặp** thực sự thay vì lấy mẫu độc lập hay cộng trừ `±0.1` cứng!), đồng thời kiểm tra khoảng số gần đúng của `lo, hi` ở `tc-1`.

#### `103` · `lesson-p11-06` — Thiên lệch dữ liệu, Giới hạn, Đạo đức & Viết báo cáo học thuật (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `50p -> thực tế 50p`)
- **Tệp**: `content/lessons/phase-11/lesson-p11-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p11-05']` -> `['lesson-p11-05', 'lesson-eng-08']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-p11-06.json:26-27`: nên trích dẫn tên bài báo kinh điển `Geirhos et al. (2020)` về Shortcut Learning và `Ribeiro et al. (2016)` cho ví dụ Sói vs Husky trên nền tuyết để người học có nguồn đọc sâu cho `proj-research-ext`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:4595-4608` (`ex-p11-06-coldstart-slice-gap.testCases`): chỉ có 2 test cases với đúng 2 nhóm `slice`; nên bổ sung test >= 4 nhóm lệch kích thước và ca biên `rows = []` (kèm quy ước rõ trong đề bài).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung trích dẫn ngắn `Geirhos et al. (Nature Machine Intelligence, 2020)` và `Ribeiro et al. (KDD, 2016)` vào `lesson-p11-06.json`.
  - [ ] Mở rộng `ex-p11-06-coldstart-slice-gap`: nêu rõ quy ước `rows` rỗng trả `(0.0, 0.0, 0.0)` (hoặc thêm ngưỡng bỏ qua slice có `< min_count` mẫu để tăng độ thử thách khác biệt với ví dụ mẫu!) và bổ sung thêm 2 test cases với 4 nhóm con không đều nhau.

### Batch 13 — Track A: Cấu trúc Dữ liệu & Giải thuật Python từ C++ (`lesson-dsa-01..10`)

#### `104` · `lesson-dsa-01` — DSA 01: Độ phức tạp Big-O & Phân tích bộ nhớ (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `35p -> thực tế 40p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-p01-04']` -> `['lesson-p01-04']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-dsa-01.json:27`: nên làm rõ `''.join(parts)` đảm bảo $O(N)$ bất biến theo đặc tả ngôn ngữ (tránh phụ thuộc tối ưu `refcount == 1` riêng của CPython đối với `s += c`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:4714-4726` (`ex-dsa-01-coldstart-linear-dup`): chỉ có 2 test mảng cực nhỏ (`N <= 6`), khiến thuật toán $O(N^2)$ `if x in nums[:i]` vượt qua 100% dù đề yêu cầu $O(N)$ thời gian; thiếu bài tập code L3/L4 rèn sửa lỗi $O(N^2)$ ẩn (`pop(0)` / `x in list`) sang $O(N)$.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Tinh chỉnh câu giải thích nối chuỗi ở `lesson-dsa-01.json:27` để nêu rõ tính khả chuyển $O(N)$ của `''.join(parts)`.
  - [ ] Bổ sung test mảng lớn (`N = 15000` không trùng tới phần tử cuối) kèm giới hạn thời gian hoặc đếm số phép tra cứu vào `ex-dsa-01-coldstart-linear-dup`, và thêm 1 bài `L4 DEBUG_REPAIR` tối ưu hàm lọc log đang bị $O(N^2)$ vì `x in list` + `pop(0)`.

#### `105` · `lesson-dsa-02` — DSA 02: Mảng, Chuỗi, Two Pointers & Sliding Window (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-dsa-01', 'lesson-p01-06']` -> `['lesson-dsa-01', 'lesson-p01-06']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-dsa-02.json:27` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` bị nén chỉ còn `104` từ (`< 140` từ), chỉ nói về Sliding Window mà chưa giải thích mẫu Two Pointers ngược chiều/cùng chiều (vốn nằm trong mục tiêu học tập số 1) và cách trượt cửa sổ cố định `k`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:4891` (`ex-dsa-02-coldstart-max-subarray-k`, `V3-ACAD-003`): gợi ý L5 chứa lỗi cú pháp Python `win + = ___` (`SyntaxError`).
  - `phase-07-11-tracks.json:4854-4867` (`ex-dsa-02-coldstart-max-subarray-k`): thiếu ca biên `k == len(nums)` và thiếu test kích thước lớn (`N = 10000, k = 2500`), để lọt thuật toán $O(N \cdot k)$ cắt lát `sum(nums[i:i+k])`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-dsa-02.json` lên >= 220 từ, trình bày đủ 3 mẫu: (a) Two Pointers đầu-cuối & đọc-ghi tại chỗ, (b) Cửa sổ cố định kích thước `k` (`+ nums[i] - nums[i-k]`), (c) Cửa sổ co giãn với bất biến đơn điệu của `left`.
  - [ ] Sửa lỗi cú pháp `win + = ___` thành `win += ___` ở gợi ý L5 của `ex-dsa-02-coldstart-max-subarray-k`, thu gọn gợi ý L5 của `ex-dsa-02-debug-abba-window` chỉ tập trung vào nhánh `if`, và bổ sung test `k == len(nums)` + test `N = 10000, k = 2500`.

#### `106` · `lesson-dsa-03` — DSA 03: Hash Maps & Sets trong bài toán tối ưu O(N) (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `40p -> thực tế 45p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-dsa-02', 'lesson-p01-08']` -> `['lesson-dsa-02', 'lesson-p01-08']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-dsa-03.json:27` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` hơi ngắn (`121` từ `< 140` từ); nên bổ sung ví dụ đếm ký tự $O(|w|)$ bằng tuple 26 chữ cái thay cho `tuple(sorted(w))` $O(|w|\log|w|)$ và ghi chú `dict` Python 3.7+ giữ thứ tự chèn khác `std::unordered_map`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:4909` (`ex-dsa-03-debug-prefix-zero`, `V3-ACAD-002`): đề bài lộ sẵn nguyên nhân và cách sửa cả 2 lỗi thay vì chỉ mô tả triệu chứng sai kết quả trên `[1, -1, 0], k=0`.
  - `phase-07-11-tracks.json:4973-4986` (`ex-dsa-03-coldstart-two-sum`): thiếu test mảng lớn (`N = 10000`) để loại bỏ lời giải hai vòng lặp lồng nhau $O(N^2)$.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-dsa-03.json` lên >= 180 từ (thêm so sánh thứ tự chèn của Python `dict` vs `std::unordered_map` và khóa đếm 26 ký tự).
  - [ ] Ẩn lời giải khỏi đề `ex-dsa-03-debug-prefix-zero` (chỉ đưa triệu chứng `subarray_sum([1, -1, 0], 0)` trả về `6` thay vì `3`) và thêm test `N = 10000` vào `ex-dsa-03-coldstart-two-sum`.

#### `107` · `lesson-dsa-04` — DSA 04: Stack, Queue & Linked Lists (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-dsa-03']` -> `['lesson-dsa-03']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-dsa-04.json:30-32`: `runnableCodeExample.titleVi` hứa hẹn minh họa `BFS Queue bằng deque & Phát hiện chu trình Linked List` nhưng trong `code` không hề có `deque` hay Floyd Tortoise-Hare.
  - `lesson-dsa-04.json:27` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` bị nén ở mức `134` từ (`< 140` từ), chưa giải thích vì sao thuật toán rùa-thỏ Floyd chắc chắn gặp nhau trong chu trình mà không nhảy qua nhau.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:5030 & 5066` (`ex-dsa-04-debug-fast-slow`): đề bài lộ nguyên nhân lỗi `while fast and fast.next`, gợi ý L5 đục lỗ lại cả `ListNode.__init__`, và thiếu test chu trình 1 nút.
  - `phase-07-11-tracks.json:5095-5107` (`ex-dsa-04-coldstart-mono-stack`): thiếu test mảng giảm dần dài (`N = 8000`) để chặn lời giải vét cạn $O(N^2)$.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung ví dụ dùng `collections.deque` và hàm `has_cycle` vào `runnableCodeExample` của `lesson-dsa-04.json` cho khớp tiêu đề, đồng thời mở rộng `stepByStepExplanationMarkdownVi` lên >= 200 từ (giải thích bất biến khoảng cách giảm 1 mỗi bước của Floyd cycle detection).
  - [ ] Bỏ gợi ý lộ đáp án trong đề `ex-dsa-04-debug-fast-slow`, giữ nguyên `ListNode.__init__` ở gợi ý L5, thêm test chu trình 1 nút, và thêm test `N = 8000` cho `ex-dsa-04-coldstart-mono-stack`.

#### `108` · `lesson-dsa-05` — DSA 05: Đệ quy & Tìm kiếm nhị phân (Binary Search) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `40p -> thực tế 50p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-dsa-04']` -> `['lesson-dsa-04']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-dsa-05.json:26-27`: trộn lẫn mô tả cận `hi = mid - 1` (đoạn đóng `[lo, hi]`) ở định nghĩa kỹ thuật với mẫu `while lo < hi: hi = mid` (nửa mở `[lo, hi)`) ở phần hướng dẫn mà không đối chiếu điều kiện dừng tương ứng, dễ dẫn tới lỗi lặp vô tận.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-dsa-05.json:48-52`: đảo ngược thứ tự scaffolding khi xếp bài L4 (`ex-dsa-05-debug-backtrack-copy`) làm bài thực hành có hướng dẫn trước bài L3 (`ex-dsa-05-fill-bsearch`).
  - Thiếu liên hệ ngắn gọn tới mô-đun chuẩn `bisect.bisect_left` của Python (tương ứng trực tiếp với `std::lower_bound` trong C++).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:5277` (`ex-dsa-05-fill-bsearch`): gợi ý L5 đục 7 chỗ trống trong khi `starterCode` chỉ có 3 chỗ trống (gợi ý L5 phản tác dụng).
  - `phase-07-11-tracks.json:5306-5318` (`ex-dsa-05-coldstart-bs-answer`): giá trị `sizes` quá nhỏ (`sum <= 32`) nên thuật toán quét tuyến tính không dùng tìm kiếm nhị phân vẫn đậu 100%.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Thống nhất và đặt bảng so sánh rõ ràng 2 mẫu Binary Search (đoạn đóng `[lo, hi]` dùng `while lo <= hi, hi = mid - 1` vs nửa mở `[lo, hi)` cho `lower_bound` dùng `while lo < hi, hi = mid`, kèm ghi chú `bisect.bisect_left`) trong `lesson-dsa-05.json:26-27`.
  - [ ] Đổi `ex-dsa-05-fill-bsearch` (L3) lên làm `guidedPracticeExerciseId`, sửa gợi ý L5 của nó chỉ giữ đúng 3 chỗ trống của `starterCode`, và thêm test trọng số lớn (`sizes = [10**7 * i ...]`, `sum ~ 10**11`) vào `ex-dsa-05-coldstart-bs-answer` để buộc phải dùng Binary Search $O(N \log S)$.

#### `109` · `lesson-dsa-06` — DSA 06: Thuật toán Sắp xếp & Heap / Top-K Retrieval (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `35p -> thực tế 45p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-dsa-05']` -> `['lesson-dsa-05']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-dsa-06.json:27` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` bị nén còn `112` từ (`< 140` từ), chưa giải thích rõ tính ổn định (stability) của Timsort và `heapq.heapify` $O(N)$ vs $N$ lần `heappush` $O(N \log N)$.
  - `lesson-dsa-06.json:54` vs `ex-dsa-06-predict-heap-sort`: câu quiz `qc-dsa-06-1` trùng ý `.sort() -> None` với bài thực hành L2.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:5484` (`ex-dsa-06-coldstart-topk-freq`, `V3-ACAD-003`): gợi ý L5 thiếu dấu đóng ngoặc đơn `heap.sort(key = ___` gây `SyntaxError`.
  - `phase-07-11-tracks.json:5446-5458` (`ex-dsa-06-coldstart-topk-freq`): không kiểm tra việc sử dụng `heapq` hay giới hạn kích thước heap $\le k$ (sắp xếp toàn mảng vẫn đậu), và chỉ có 1 bài code duy nhất cho cả chủ đề Sorting + Priority Queue (`V3-ACAD-016`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa ngay lỗi thiếu ngoặc `heap.sort(key=___)` ở gợi ý L5 của `ex-dsa-06-coldstart-topk-freq` (`phase-07-11-tracks.json:5484`).
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-dsa-06.json` lên >= 190 từ (bổ sung `heapq.heapify` $O(N)$ và ví dụ tính ổn định Timsort), đổi `qc-dsa-06-1` sang hỏi về lỗi `TypeError` khi hòa tuple `(score, dict)`, và thêm 1 bài `L4 DEBUG_REPAIR` sửa lỗi `heapq` văng `TypeError` khi 2 bản ghi RAG trùng điểm.

#### `110` · `lesson-dsa-07` — DSA 07: Cây nhị phân & Binary Search Tree (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-dsa-06']` -> `['lesson-dsa-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-dsa-07.json:45`: `commonErrorsVi[1]` diễn đạt dễ gây hiểu lầm về `range(len(q))` trong Python (vốn chỉ đánh giá `len(q)` một lần duy nhất khi khởi tạo đối tượng `range`).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-dsa-07.json:18, 27, 32` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` chỉ dài `121` từ (`< 140` từ) và bỏ trống hoàn toàn quy tắc/code của 3 phép duyệt DFS (**Preorder, Inorder đệ quy & lặp bằng stack, Postorder**), khiến học viên bị hẫng khi gặp bài L5 yêu cầu Inorder bằng stack.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:5508 & 5545` (`ex-dsa-07-debug-bst-bound`): đề bài lộ chiến lược sửa lỗi `(low, high)` và gợi ý L5 đục lỗ lại `TreeNode.__init__` đã cho sẵn.
  - `phase-07-11-tracks.json:5606` (`ex-dsa-07-coldstart-inorder-kth`): gợi ý L5 đục lỗ thừa `TreeNode.__init__` và hướng dẫn mẫu Inorder lặp chưa từng xuất hiện trong bài học.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-dsa-07.json` lên >= 240 từ, bổ sung bảng định nghĩa & mẫu code gọn cho cả Preorder (`Root-L-R`), Inorder đệ quy + lặp bằng stack (`L-Root-R`), Postorder (`L-R-Root`) và sửa lại câu `commonErrorsVi[1]` cho chuẩn ngữ nghĩa Python `range(len(q))`.
  - [ ] Bỏ câu lộ đáp án trong đề `ex-dsa-07-debug-bst-bound` và giữ nguyên `TreeNode.__init__` trong gợi ý L5 của cả hai bài tập `dsa-07`.

#### `111` · `lesson-dsa-08` — DSA 08: Đồ thị, BFS & DFS (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 55p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-dsa-07']` -> `['lesson-dsa-07']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-dsa-08.json:20, 27, 32` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` chỉ dài `124` từ (`< 140` từ) và thiếu hoàn toàn cài đặt **DFS** (đặc biệt là mẫu DFS lặp dùng `stack` tránh tràn đệ quy Python) dù mục tiêu số 3 cam kết dạy DFS.
  - `lesson-dsa-08.json:69` (`V3-ACAD-013`): gắn sai từ khóa `term-dsa-monotonic-stack`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:5633-5651` (`ex-dsa-08-debug-bfs-visited`): đề bài lộ sẵn 2 lỗi cần sửa, và bộ test 5 đỉnh không phân biệt được đánh dấu `visited` đúng lúc `enqueue` với đánh dấu muộn lúc `popleft()` (ví dụ cần đồ thị lưới/kim cương nhiều tầng kiểm tra tổng số lần đẩy vào hàng đợi $\le V$).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-dsa-08.json` lên >= 210 từ, bổ sung mẫu **Iterative DFS (`stack`) vs Recursive DFS** vào bài giảng/code mẫu để hoàn thành mục tiêu học tập số 3, và xóa từ khóa thừa `term-dsa-monotonic-stack`.
  - [ ] Ẩn lời giải trong đề `ex-dsa-08-debug-bfs-visited` và thêm test đồ thị kim cương 25 tầng (hoặc lưới `30x30` kiểm tra số phần tử tối đa vào queue / thời gian chạy) để đánh trượt lỗi đánh dấu `visited` muộn sau `popleft()`.

#### `112` · `lesson-dsa-09` — DSA 09: Sắp xếp Topo (DAG) & Đường đi ngắn nhất (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `45p -> thực tế 55p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-09.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-dsa-08']` -> `['lesson-dsa-06', 'lesson-dsa-08']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - LỖI ĐỒ THỊ TIÊN QUYẾT MỒ CÔI (`HIGH`, `V3-ACAD-004`): `lesson-dsa-09` có bậc ra bằng `0` trong `CURRICULUM_GRAPH.json`, không chặn trước `lesson-dsa-10` hay `assess-dsa-mastery` dù cổng Mastery kiểm tra trực tiếp cả Kahn lẫn Dijkstra.
  - `lesson-dsa-09.json:27` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` hơi ngắn (`130` từ `< 140` từ), nên bổ sung phản ví dụ ngắn 3 đỉnh với cạnh âm chỉ ra cụ thể vì sao Dijkstra chốt sớm đỉnh sai.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:5819` (`ex-dsa-09-debug-kahn-dir`, `V3-ACAD-003`): gợi ý L5 dính `SyntaxError` (`in_deg[course] + = ___`) và `IndentationError` (vòng `for` rỗng); đề bài lộ sẵn cả 2 lỗi.
  - `phase-07-11-tracks.json:5885` (`ex-dsa-09-coldstart-dijkstra`): gợi ý L5 bị cắt cụt gây `IndentationError`; thiếu test chuỗi kim cương dày để kiểm chứng `if d > dist[u]: continue`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Nối `lesson-dsa-09` vào `prerequisites` của `lesson-dsa-10` và/hoặc `assess-dsa-mastery` trong `CURRICULUM_GRAPH.json` (`V3-ACAD-004`), đồng thời mở rộng `stepByStepExplanationMarkdownVi` lên >= 180 từ (thêm ví dụ phản chứng cạnh âm 3 đỉnh).
  - [ ] Sửa lỗi cú pháp `in_deg[course] += ___` và hoàn thiện khung thụt lề hợp lệ cho gợi ý L5 của `ex-dsa-09-debug-kahn-dir` & `ex-dsa-09-coldstart-dijkstra`; bỏ lộ đáp án trong đề `ex-dsa-09-debug-kahn-dir` và thêm hàm kiểm tra tính hợp lệ Topo tổng quát trên DAG phân nhánh.

#### `113` · `lesson-dsa-10` — DSA 10: Quy hoạch động (Dynamic Programming) cơ bản (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `50p -> thực tế 65p`)
- **Tệp**: `content/lessons/track-a/lesson-dsa-10.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-dsa-08']` -> `['lesson-dsa-08', 'lesson-dsa-09']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-dsa-10.json:19-20, 27-32`: cam kết dạy `@lru_cache` Top-Down và LCS 2D trong mục tiêu học tập và bắt làm bài L5 về LCS 2D, nhưng bài giảng chỉ dạy DP 1D (`House Robber`, `Coin Change`), gây đứt gãy kiến thức từ 1D sang bảng 2D `(m+1) x (n+1)`.
  - `lesson-dsa-10.json:54-64` (`qc-dsa-10-1`): câu hỏi inline quiz lặp lại y hệt bộ số `coins = [1, 3, 4], amount = 6` của `workedExampleMarkdownVi`.
  - `lesson-dsa-10.json:11` & `assess-dsa-mastery`: thiếu cạnh tiên quyết từ `lesson-dsa-09` (`V3-ACAD-004`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:5908 & 5939-5946` (`ex-dsa-10-predict-coin-greedy`, `V3-ACAD-003`): sai `modality` (`PREDICT_OUTPUT` không có code) và gợi ý L4/L5 bị hỏng do dán văn mẫu dò biến từng dòng C++.
  - Chỉ có 1 bài code cho toàn bộ chủ đề Quy hoạch động 1D + 2D (`V3-ACAD-016`), thiếu bài tập code L3/L4 chuyển đệ quy Memoization sang Tabulation 1D trước khi nhảy lên DP 2D.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung `'lesson-dsa-09'` vào `prerequisites` của `lesson-dsa-10` (và `assess-dsa-mastery`), thêm mục giải thích công thức truy hồi bảng 2D LCS `(m+1) x (n+1)` (cùng bẫy tạo mảng 2D `[[0]*(n+1)]*(m+1)` bị aliasing hàng!) và 1 hàm mẫu `@lru_cache` vào `lesson-dsa-10.json`.
  - [ ] Đổi `ex-dsa-10-predict-coin-greedy` sang `modality: 'MCQ'`, viết lại gợi ý L4/L5 tính cụ thể `9+1+1 = 3` xu vs `5+6 = 2` xu (xóa văn mẫu C++), đổi câu hỏi `qc-dsa-10-1` sang kiểm tra bẫy khởi tạo bảng 2D `[[0]*C for _ in range(R)]` hoặc `@lru_cache`, và thêm 1 bài `L4 DEBUG_REPAIR` sửa lỗi DP 1D/2D (ví dụ lỗi tạo mảng 2D bằng phép nhân list `*`).

### Batch 14 — Track B: Tiếng Anh Kỹ thuật & Đọc Bài báo AI (`lesson-eng-01..12` + `readings.json`)

#### `114` · `lesson-eng-01` — English 01: Đọc Python Docs & Thông báo lỗi cơ bản (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `25p -> thực tế 42p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-01.json` · **Tiên quyết hiện tại -> yêu cầu**: `['assess-diag-00']` -> `['assess-diag-00', 'lesson-p01-03']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-01.json:7 & 76` (`V3-ACAD-012`): `estMinutes = 25` chưa tính khối lượng bắt buộc của `reading-w01` trên `/english` và bài code L5 (thực tế ~42 phút).
  - `lesson-eng-01.json:11-13`: thiếu tiên quyết `lesson-p01-03` được nhắc tới trong `quickRecallVi`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:6064` (`ex-eng-01-mcq-err-meaning`, `V3-ACAD-003`): gợi ý L4 bị hỏng do dán văn mẫu dò biến từng dòng không liên quan.
  - `content/english/readings.json:33-53` (`reading-w01`..`reading-w20`): 14/14 bài đọc có quy luật vị trí đáp án xen kẽ cố định tuần lẻ `(0, 2)` – tuần chẵn `(3, 1)`, dễ bị đoán mò không cần đọc hiểu.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Viết lại gợi ý L4 của `ex-eng-01-mcq-err-meaning` (`phase-07-11-tracks.json:6064`) tập trung phân tích cụm `'invalid literal for int() with base 10'`.
  - [ ] Bổ sung `lesson-p01-03` vào `prerequisites`, nâng `estMinutes` (hoặc tách hạch toán rõ `reading-w01` ~15 phút trong `WEEKLY_PLAN.json`), và xáo trộn ngẫu nhiên vị trí `correctIndex` trong toàn bộ `content/english/readings.json`.

#### `115` · `lesson-eng-02` — English 02: Đọc Python Tracebacks & Stdlib Reference (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `25p -> thực tế 48p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-02.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-01']` -> `['lesson-eng-01', 'lesson-p01-07']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-eng-02.json:32` & `phase-07-11-tracks.json:6272`: bộ lọc khung thư viện chuẩn `'lib/python'` chỉ đúng trên POSIX/Linux, sai trên đường dẫn Traceback thực tế của Python trên Windows 11 (`...\Python313\Lib\...`).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-02.json:20 & 27` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` bị nén chỉ còn `115` từ (`< 140` từ) và bỏ sót phần hướng dẫn đọc `Versionadded` / `Changed in version` / `Deprecated` trong Stdlib Docs.
  - `lesson-eng-02.json:7` (`V3-ACAD-012`): `estMinutes = 25` thấp hơn gần một nửa so với thực tế `~48` phút (bài giảng + 3 bài tập `14m` + `reading-w02` `~18m`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:6213 & 6245-6250` (`ex-eng-02-predict-tb`, `V3-ACAD-003`): sai `modality` (`PREDICT_OUTPUT`) và hỏng cả gợi ý L4 lẫn L5 do văn mẫu C++.
  - `phase-07-11-tracks.json:6272-6289` (`ex-eng-02-coldstart-tb-filter`): thiếu test đường dẫn Windows `C:\Python313\Lib\...` và `.venv\Lib\site-packages\...`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-eng-02.json` lên >= 200 từ (thêm mục giải nghĩa `New in version`, `Changed in version`, `Deprecated since version` trong Python Stdlib Docs) và chuẩn hóa đường dẫn `norm = f.replace('\\', '/').lower()` bắt cả `site-packages` lẫn `/lib/` trên Windows 11.
  - [ ] Đổi `ex-eng-02-predict-tb` sang `modality: 'MCQ'`, viết lại gợi ý L4/L5 đúng ngữ cảnh Chained Exceptions, cập nhật `ex-eng-02-coldstart-tb-filter` hỗ trợ cả đường dẫn Windows `\Lib\`, và cập nhật thời lượng thực tế kèm `reading-w02`.

#### `116` · `lesson-eng-03` — English 03: Đọc GitHub README, Issues & Changelogs (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `20p -> thực tế 42p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-03.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-02']` -> `['lesson-eng-02', 'lesson-p02-02']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-eng-03.json:26 & 28`: nên bổ sung quy ước SemVer cho nhánh `0.y.z` (tăng `MINOR` ở `0.x` vẫn có thể chứa `Breaking Change`, khớp với chính ví dụ `v0.14.0 — BREAKING` ở dòng 28).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-03.json:7` & `WEEKLY_PLAN.json` Tuần 3 (`V3-ACAD-012`): `estMinutes = 20` thấp hơn nửa thời gian thực (`42` phút tính cả `reading-w03`), làm Tuần 3 (`410m`) vượt trần `420` phút/tuần.
  - `lesson-eng-03.json:11-13`: thiếu tiên quyết `lesson-p02-02`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:6401-6413` (`ex-eng-03-coldstart-semver-check`): `tc-2` dùng `'1.4.2' -> '1.9.0'` nên lời giải sai dùng so sánh chuỗi trực tiếp `new_ver < pinned_ver` VẪN ĐẬU 100%! Bắt buộc phải có test `'1.2.0' -> '1.10.0'` (so chuỗi sẽ báo sai `'DOWNGRADE'`) và tiền tố `'v'`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Thêm test `'1.2.0' -> '1.10.0'` (cùng mutant so sánh chuỗi `if new_ver < pinned_ver`) vào `ex-eng-03-coldstart-semver-check`, và ghi chú quy tắc `0.y.z` của SemVer vào `lesson-eng-03.json:26`.
  - [ ] Bổ sung `lesson-p02-02` vào `prerequisites` và cân đối lại thời lượng Tuần 3 (`410m` + `reading-w03`) dưới trần `420` phút.

#### `117` · `lesson-eng-04` — English 04: Đọc Tài liệu NumPy & Pandas API (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `25p -> thực tế 45p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-04.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-03']` -> `['lesson-eng-03', 'lesson-p02-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-eng-04.json:20 & 45`: chỉ nhắc `SettingWithCopyWarning` (Pandas 1.x/2.x) mà chưa cập nhật sang Copy-on-Write & `ChainedAssignmentError` trên Pandas 3.0+.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-04.json:7` (`V3-ACAD-012`): `estMinutes = 25` chưa phản ánh ~15–20 phút làm bài L5 + bài đọc `reading-w04` (thực tế ~45 phút).
  - `lesson-eng-04.json:11-13`: thiếu tiên quyết `lesson-p02-06`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:6525-6538` (`ex-eng-04-coldstart-sig-parser`): thiếu test chữ ký rỗng `def f():` và chữ ký có type hint `x: float = 1.0`, đồng thời nên ghi rõ trong đề là đầu vào không chứa dấu phẩy bên trong generic type (như `tuple[int, int]`).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung `lesson-p02-06` vào `prerequisites` của `lesson-eng-04` và cập nhật thời lượng thực tế bao gồm `reading-w04`.
  - [ ] Thêm test chữ ký không tham số `def empty():` và có type annotation `def scale(x: float, /, *, copy: bool = True):` (kèm ghi chú phạm vi đầu vào đơn giản) vào `ex-eng-04-coldstart-sig-parser`.

#### `118` · `lesson-eng-05` — English 05: Thuật ngữ Toán AI (Vectors, Projections, Bayes) (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `25p -> thực tế 42p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-05.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-04']` -> `['lesson-eng-04', 'lesson-p03-06']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-eng-05.json:45`: cần làm rõ rằng trong đại số tuyến tính `normalize a vector` thường là chia cho $\|\mathbf{v}\|$ (`unit norm`), nhưng trong tài liệu Deep Learning (`BatchNorm`, `LayerNorm`, `transforms.Normalize`) từ `normalization` bao hàm cả chuẩn hóa theo thống kê `mean/std`.
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-05.json:11-13 & 68`: thiếu tiên quyết `lesson-p03-06` và gắn nhầm từ khóa `term-eng-paper-abstract`.
  - `lesson-eng-05.json:7` (`V3-ACAD-012`): `estMinutes = 25` chưa tính thời gian `reading-w05` (~42 phút thực tế, đẩy Tuần 5 từ `400m` lên sát/vượt `420m`).
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:6639-6662` (`ex-eng-05-coldstart-math-mapper`): lặp lại gần nguyên cấu trúc hàm `match_math_notation` trong `runnableCodeExample` của chính bài học.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Làm rõ đa nghĩa theo ngữ cảnh của từ `normalize` (Linear Algebra `unit-norm` vs Deep Learning `BatchNorm/LayerNorm`) tại `lesson-eng-05.json:45`, thay `term-eng-paper-abstract` bằng từ khóa Toán phù hợp, và thêm tiên quyết `lesson-p03-06`.
  - [ ] Nâng cấp `ex-eng-05-coldstart-math-mapper` sang trích xuất cặp biến `(target, condition_or_var)` từ câu tiếng Anh (ví dụ `'probability of y given x' -> ('conditional', 'y', 'x')`, `'derivative of L with respect to w' -> ('derivative', 'l', 'w')`) để học viên thực sự phân tích cấu trúc giới từ thay vì chỉ `in low`.

#### `119` · `lesson-eng-06` — English 06: Mô tả Gradient, Optimization & Loss bằng tiếng Anh (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `25p -> thực tế 48p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-06.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-05']` -> `['lesson-eng-05', 'lesson-p03-10']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-06.json:7` & `WEEKLY_PLAN.json` Tuần 6 (`V3-ACAD-012`): `estMinutes = 25` thấp hơn gần một nửa thực tế `~48` phút (3 bài tập + `reading-w06`), làm Tuần 6 (`410m`) vượt trần `420` phút.
  - `lesson-eng-06.json:11-13`: thiếu tiên quyết `lesson-p03-10`; `readings.json:378` (`reading-w06`) chỉ có 1 tiêu chí rubric tóm tắt.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:6811` (`ex-eng-06-fill-loss`): gợi ý L5 đục 5 chỗ trống xóa mất cấu trúc có sẵn của `starterCode` (vốn chỉ có 2 chỗ trống).
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Sửa gợi ý L5 của `ex-eng-06-fill-loss` giữ nguyên khung `starterCode` với đúng 2 chỗ trống, và bổ sung tiêu chí rubric thứ 2–3 cho `reading-w06`.
  - [ ] Thêm `lesson-p03-10` vào `prerequisites` và điều chỉnh ngân sách Tuần 6 dưới `420` phút sau khi tính đủ `reading-w06`.

#### `120` · `lesson-eng-07` — English 07: Đọc Scikit-learn User Guide (CV & Leakage) (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `25p -> thực tế 45p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-07.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-06']` -> `['lesson-eng-06', 'lesson-p04-04']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-07.json:18-20 & 27` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` bị nén còn `128` từ (`< 140` từ), bỏ sót định nghĩa `estimator` vs `transformer`, `imputation` (điền khuyết phải fit trên train) và `target encoding` đã nêu trong mục tiêu học tập.
  - `lesson-eng-07.json:7` & `WEEKLY_PLAN.json` Tuần 7 (`V3-ACAD-012`): chưa hạch toán thời gian `reading-w07`, làm Tuần 7 (`410m`) vượt trần `420` phút; thiếu tiên quyết `lesson-p04-04`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:6959 vs 7009` (`ex-eng-07-coldstart-leak-audit`): đặc tả đề bài chỉ nêu `transform` trên `'test'` trong khi `referenceSolution` kiểm tra `transform` trên mọi `split`; thiếu test pipeline nhiều stage (`imputer` + `scaler`) và trường hợp `'val'`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-eng-07.json` lên >= 210 từ, giải thích đủ `estimator` (có `fit` + `predict`), `transformer` (có `fit` + `transform`), `imputation` và `target encoding`.
  - [ ] Đồng bộ đề bài `ex-eng-07-coldstart-leak-audit` thành *'gọi `transform` trên bất kỳ tập nào trước khi `stage` đó được `fit`/`fit_transform` trên `'train'`'*, thêm test đa stage + tập `'val'`, bổ sung tiên quyết `lesson-p04-04` và cân đối lại Tuần 7 dưới `420` phút.

#### `121` · `lesson-eng-08` — English 08: Đọc Metrics, Model Cards & Evaluation Reports (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `20p -> thực tế 42p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-08.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-07']` -> `['lesson-eng-07', 'lesson-p04-08']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-08.json:24` (`V3-ACAD-004`): `quickRecallVi` ở Tuần 8 nhắc lại bài `lesson-p06-08` (vốn mãi Tuần 12 học viên mới được học!); `vocabularyKeys` cũng gắn sớm `term-p11-dataset-bias` của Phase 11.
  - `lesson-eng-08.json:19 & 27`: mục tiêu học tập nêu `Calibration` và `Latency (p50/p95)` nhưng phần giải thích bỏ trống hoàn toàn hai khái niệm này.
  - `lesson-eng-08.json:7` & `WEEKLY_PLAN.json` Tuần 8 (`V3-ACAD-012`): `estMinutes = 20` bỏ sót thời gian `reading-w08`, đẩy Tuần 8 (`410m`) vượt trần `420` phút.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:7083-7100` (`ex-eng-08-coldstart-card-check`): kiểm tra chuỗi con thô toàn văn thay vì lọc các dòng tiêu đề Markdown (`line.lstrip().startswith('#')`), dễ dương tính giả khi từ khóa nằm trong câu văn thường.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung mục giải thích ngắn gọn thuật ngữ `p50 (median) vs p95 (tail) latency` và `probability calibration (overconfident predictions)` vào `lesson-eng-08.json:27`, sửa `quickRecallVi` bỏ tham chiếu sớm tới `lesson-p06-08`, và thêm `lesson-p04-08` vào `prerequisites`.
  - [ ] Cập nhật đề và test của `ex-eng-08-coldstart-card-check` để chỉ xét các dòng tiêu đề Markdown bắt đầu bằng `#` (thêm test có từ `'limitations'` nằm trong đoạn văn thường không có `#` phải báo thiếu `'limitations'`), và cân đối ngân sách Tuần 8 dưới `420` phút.

#### `122` · `lesson-eng-09` — English 09: Đọc PyTorch Tutorials & Lỗi CUDA/Shape (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `25p -> thực tế 42p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-09.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-08']` -> `['lesson-eng-08', 'lesson-p05-04']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-09.json:18`: nêu từ khóa `contiguous` trong mục tiêu học tập số 1 nhưng chưa giải thích thông báo lỗi `view size is not compatible with input tensor's size and stride (at least one dimension spans across two contiguous subspaces)` rất hay gặp sau `.permute()` / `.transpose()`.
  - `lesson-eng-09.json:7` & `WEEKLY_PLAN.json` Tuần 9 (`V3-ACAD-012`): chưa hạch toán thời gian `reading-w09`, làm Tuần 9 (`410m`) vượt nhẹ trần `420` phút; thiếu tiên quyết `lesson-p05-04`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung 1 dòng trong bảng giải mã của `lesson-eng-09.json:27` cho lỗi non-contiguous tensor sau `.transpose()`/`.permute()` (cách sửa: `.contiguous().view(...)` hoặc `.reshape(...)`) để khớp 100% mục tiêu số 1.
  - [ ] Thêm `lesson-p05-04` vào `prerequisites` và cân đối ngân sách Tuần 9 dưới `420` phút sau khi cộng `reading-w09`.

#### `123` · `lesson-eng-10` — English 10: Tài liệu Training Loops, Checkpoints & AMP (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `25p -> thực tế 50p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-10.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-09']` -> `['lesson-eng-09', 'lesson-p05-08']`
- **Lỗi Khoa học / Toán / Kỹ thuật**:
  - `lesson-eng-10.json:27 & 44`: nên cập nhật chính xác hành vi PyTorch 2.6+ (`weights_only=True` đã là mặc định mới trong `torch.load`, truyền tường minh giúp tương thích ngược an toàn).
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-10.json:20 & 27` (`V3-ACAD-010`): `stepByStepExplanationMarkdownVi` chỉ dài `121` từ (`< 140` từ), chưa giảng rõ chuỗi lệnh chuẩn của `GradScaler`: `scaler.scale(loss).backward()` $\to$ `scaler.unscale_(optimizer)` (bắt buộc trước `clip_grad_norm_`!) $\to$ `scaler.step(optimizer)` $\to$ `scaler.update()`.
  - `lesson-eng-10.json:7` & `WEEKLY_PLAN.json` Tuần 10 (`V3-ACAD-012`): `estMinutes = 25` thấp hơn nửa thực tế (`~50` phút cho bài giảng + 3 bài tập + `reading-w10`), làm Tuần 10 (`410m`) vượt trần `420` phút; thiếu tiên quyết `lesson-p05-08`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:7331` (`ex-eng-10-debug-loop`): đề bài viết nhầm tên hàm `simulate_epoch_steps(actions)` ở câu mở đầu thay vì `find_loop_bugs(events)`.
  - `phase-07-11-tracks.json:7398-7416` (`ex-eng-10-coldstart-ckpt-audit`): bỏ lọt trường hợp `map_location='cuda:0'` khi `target_device == 'cpu'` và trường hợp viết `weights_only=False`.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Mở rộng `stepByStepExplanationMarkdownVi` của `lesson-eng-10.json` lên >= 210 từ (giải thích đầy đủ 4 bước `scale -> unscale_ -> step -> update` của `GradScaler` và ghi chú mặc định `weights_only=True` trên PyTorch 2.6+).
  - [ ] Sửa tên hàm bị nhầm trong đề `ex-eng-10-debug-loop` thành `find_loop_bugs(events)`, siết điều kiện kiểm tra `map_location` đích `'cpu'` trong `ex-eng-10-coldstart-ckpt-audit`, thêm tiên quyết `lesson-p05-08` và cân đối lại Tuần 10 dưới `420` phút.

#### `124` · `lesson-eng-11` — English 11: Đọc Abstract & Method trong Paper Thị giác máy tính (`APPROVED_WITH_MINOR_FIXES` | Mức độ: `MEDIUM` | Giờ: `25p -> thực tế 45p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-11.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-10']` -> `['lesson-eng-10', 'lesson-p06-02']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-11.json:19`: mục tiêu số 2 nêu tên cả CLIP, SAM và phần Experimental Results nhưng bài giảng chỉ dừng ở Abstract của ViT (nên thu gọn câu mục tiêu cho trung thực hoặc bổ sung 1 ví dụ đọc câu nhận xét bảng thực nghiệm `outperforms X by +Y% under comparable FLOPs`).
  - `lesson-eng-11.json:7` & `WEEKLY_PLAN.json` Tuần 11 (`V3-ACAD-012`): Tuần 11 đang ở `415/420` phút, cộng thời gian thực của `reading-w11` sẽ vượt trần lên `~435` phút; thiếu tiên quyết `lesson-p06-02`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `phase-07-11-tracks.json:7517-7540` (`ex-eng-11-coldstart-abstract-tagger`): trùng lặp cao với hàm `tag_abstract_sentence` đã viết sẵn trong ví dụ code ngay phía trên.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Bổ sung 1 mục nhỏ giải mã câu mô tả bảng thực nghiệm (`Experimental Results`: `under comparable compute/FLOPs`, `ablating X degrades mIoU by 2.1 points`) vào `lesson-eng-11.json:27` (hoặc tinh chỉnh `learningObjectivesVi[1]`), và thêm tiên quyết `lesson-p06-02`.
  - [ ] Đổi `ex-eng-11-coldstart-abstract-tagger` sang kiểm tra trích xuất mệnh đề điều kiện biên khoa học (`when pre-trained...`, `under comparable...`, `unless otherwise...`) để không trùng code mẫu, đồng thời giảm tải nhẹ Tuần 11 (`415m`) để không vượt trần `420` phút.

#### `125` · `lesson-eng-12` — English 12: Giao tiếp phỏng vấn kỹ thuật & Tóm tắt dự án CV (`MAJOR_REVISION_REQUIRED` | Mức độ: `HIGH` | Giờ: `25p -> thực tế 45p`)
- **Tệp**: `content/lessons/track-b/lesson-eng-12.json` · **Tiên quyết hiện tại -> yêu cầu**: `['lesson-eng-11']` -> `['lesson-eng-11', 'lesson-p06-08']`
- **Lỗi Sư phạm / DAG / Độ sâu**:
  - `lesson-eng-12.json:18 & 28`: ở Tuần 12 học viên mới đang làm Portfolio Project 1 (Image Classifier), nên ghi rõ ví dụ Visual Search (Phase 7) và Grounded RAG (Phase 8) là mẫu tham khảo cho các chặng sắp tới.
  - `lesson-eng-12.json:7 & 11`: chưa tính ~18 phút của `reading-w12` vào thời lượng thực tế (~45 phút) và thiếu tiên quyết `lesson-p06-08`.
- **Lỗi Bài tập / Chấm điểm / Gợi ý**:
  - `lesson-eng-12.json:32` & `phase-07-11-tracks.json:7646-7698` (`ex-eng-12-coldstart-pitch-linter`): đối chiếu chuỗi con không ranh giới từ (`'amp'` khớp `'sample'`, `'ms'` khớp `'problems'`, `'iou'` khớp `'various'`), và thiếu test kiểm tra kết quả định lượng thực sự có chữ số đi kèm.
  - `content/assessments/phase-07-11-tracks.json:747-760` (`assess-eng-mastery` câu `eng-q5`) & `src/lib/assessments/mastery.ts:42-45, 84-105` (`V3-ACAD-006`): câu hỏi yêu cầu viết tiếng Anh P-A-T-R trong khi hàm chấm chỉ có từ nối lập luận tiếng Việt và thiếu stopwords tiếng Anh 2 ký tự.
- **Hành động sửa bắt buộc (`revisionRequests`)**:
  - [ ] Dùng tách token theo từ (`re.findall(r'[a-z0-9%]+', text.lower())`) và yêu cầu nhóm `'RESULT'` phải chứa ít nhất một con số định lượng kèm tên metric trong cả `evaluate_interview_pitch` (`lesson-eng-12.json:32`) lẫn `ex-eng-12-coldstart-pitch-linter` (thêm test bẫy `'I solved various problems with a sample'`).
  - [ ] Bổ sung `lesson-p06-08` vào `prerequisites` của `lesson-eng-12`, và sửa bộ chấm `validateRubricSelfReview` (`src/lib/assessments/mastery.ts`) hỗ trợ đầy đủ stopwords tiếng Anh + từ khóa lập luận tiếng Anh + kiểm tra đủ tối thiểu 3/4 trụ cột P-A-T-R cho câu `eng-q5` của `assess-eng-mastery` (`V3-ACAD-006`).

---

## PHẦN III — TIÊU CHÍ NGHIỆM THU BẮT BUỘC ĐỂ VƯỢT QUA VETO CỦA GIÁO SƯ Ở GIAI ĐOẠN 4 (`GATE 3 / PHASE 4`)

1. **Độ chính xác Khoa học & Thực thi (`0` lỗi `REJECTED`, `0` lỗi công thức/code sai)**:
   - `scripts/check-examples/verify.py` chạy bằng `.\.venv\stabilization-projects\Scripts\python.exe` đạt **PASS 125/125 bài (`exit 0`)** với `expectedOutput` tất định.
   - Sửa triệt để cả 2 bài `REJECTED` (`lesson-p04-01`, `lesson-p04-04`) và toàn bộ các lỗi công thức/API (`Eckart–Young–Mirsky` ở `p03-04`, `Log-Sum-Exp` ở `p03-10`, `Pandas 3.0 CoW` ở `p02-06`/`eng-04`, `BatchNorm2d` ở `p05-09`, `ECE multi-bin` ở `p06-08`, `.to(device)` ở `p06-10`/`p07-02`, `Milvus` ở `p07-06`, `Multi-stage Dockerfile` ở `p08-07`, `Token Bucket` & `KEY_RE` ở `p08-08`, `Equivariance` & `PE` ở `p09-03`, `Final LayerNorm ViT` ở `p09-04`, `Binary Search invariants` ở `dsa-05`, `Windows traceback path` ở `eng-02`, word-boundary regex ở `eng-12`).
2. **Độ tin cậy Cổng Mastery & Chấm bài (`0` bypass gian lận, `0` Fake Negative Mutants)**:
   - Đóng hoàn toàn lỗ hổng mở khóa DAG chỉ bằng nút 'Đánh dấu đã đọc', lưu bền vững trạng thái mở gợi ý L6 trong IndexedDB, chặn đoán mò 4 đáp án liên tiếp ở MCQ/Predict Output, kiểm tra `codeSha256Prefix` biên lai cục bộ và chặn chuỗi giả `'Ran 1 test OK'` ở Project Studio.
   - Toàn bộ `negativeMutants` khớp 100% tên hàm/class của đề và thất bại vì `AssertionError` (không còn `NameError`); đóng kín các điểm mù bộ test (`Cosine sign(dot)`, `Precision==Recall`, `MRR==Faithfulness`, `SQL injection`, `LoRA A=0,B=0`, `DSA N >= 10^4`, `validateRubricSelfReview` tiếng Việt & tiếng Anh).
3. **Chất lượng Sư phạm, Thang gợi ý L1–L6 & Ngân sách 420 phút/tuần**:
   - `0` bài tập còn cụm rác `'biểu thức tương ứng'`, `0` gợi ý L5 lỗi cú pháp (`+ =`, `- =`, `> =`, thiếu `)`), `0` gợi ý L5 nhiều lỗ `___` hơn `starterCode`, `0` lời giải L6 crash.
   - Nối kín toàn bộ `10` nút cụt trên `CURRICULUM_GRAPH.json`, khử nhảy cóc kiến thức trong bài tập Phase 1–2–5, xếp `EXTRA_PRACTICE` sau bài học gốc trên `planner.ts`, mở rộng thực chất các bài giảng bị nén `< 140` từ (đặc biệt `with open` ở `p01-11` và `super().__init__()` ở `p01-14`), và cân đối lại `WEEKLY_PLAN.json` (tính đủ `readings.json`) đảm bảo **mọi tuần `<= 420 phút/tuần` thực tế**.
