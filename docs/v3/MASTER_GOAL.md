# AI FORGE V3 — MASTER GOAL & ACADEMIC EXCELLENCE CONTRACT

## 1. Sứ mệnh cốt lõi (Supreme Mission)
Nâng cấp nền tảng **AI Forge** hiện tại (tại `D:/Code Web/StudyAI`, nhánh `codex/ai-forge-workspace-ux` từ V2/V2.1) lên **AI Forge V3 — Academic Excellence & Learning Experience**.

- **KHÔNG** xây dựng lại ứng dụng từ đầu; bảo toàn các thành phần đang hoạt động tốt cũng như các thay đổi chưa commit của người dùng và Codex.
- **KHÔNG** đánh đồng số lượng bài học với chất lượng giáo trình, giao diện đẹp với trải nghiệm học tốt, test phần mềm PASS với kiến thức khoa học chính xác, hoàn thành bài với thành thạo kỹ năng, hoặc đánh giá của AI với kiểm định của chuyên gia con người.
- **Mọi tuyên bố chất lượng phải đi kèm bằng chứng xác thực.**
- **Ngôn ngữ**: Toàn bộ giao diện học tập, giáo trình, hướng dẫn và báo cáo bàn giao dành cho người dùng viết bằng **tiếng Việt dễ hiểu**, giữ nguyên thuật ngữ chuyên ngành tiếng Anh và giải thích nghĩa tiếng Việt khi xuất hiện lần đầu.

## 2. Hồ sơ người học mục tiêu (Learner Profile)
- Sinh viên CNTT năm 3 tại Việt Nam, GPA `3.36/4.0`.
- Đã học C++ (hiểu biến, kiểu dữ liệu, điều kiện, vòng lặp, hàm, mảng, tư duy giả mã); đã quên nhiều cú pháp Python.
- Chưa có nền tảng AI/ML vững chắc, không giả định biết sẵn Toán cao cấp cho ML, Deep Learning, Transformer, Vector DB.
- Biết Git cơ bản; có xu hướng phụ thuộc AI sinh code; tiếng Anh trung bình yếu.
- Quan tâm đặc biệt đến **Computer Vision** và nghiên cứu khoa học Machine Learning.
- **Ngân sách thời gian cứng**: **7 giờ/tuần = 420 phút/tuần** (tối đa **5.040 phút = 84 giờ** trong 12 tuần đầu, tính toàn bộ đọc bài, tài liệu bắt buộc, bài tập, debug, toán, project, DSA, tiếng Anh, ôn tập, kiểm tra).
- **Phần cứng**: Windows 11, Intel Core i9, NVIDIA RTX 4060 Laptop GPU (8GB VRAM), 16GB RAM, Python & VS Code đã cài đặt.

## 3. Mục tiêu nghề nghiệp & Nghiên cứu (Career Targets)
1. **Target A — FPT AI Engineer Intern (Landmark72)**: Python, ML, DL, CV, DSA, Embeddings, Visual Retrieval / Image Search, FAISS, Milvus, RAG, Engineering fundamentals.
2. **Target B — NVIDIA AI Research Intern (TAO)**: PyTorch, CV, Transformer, Attention, VLMs, Multimodal learning, Detection & Segmentation, Fine-tuning, Model evaluation, Research methodology, NVIDIA TAO Toolkit.
3. **Target C — Qualcomm Research Residency**: Mathematical foundations, Strong programming, Research competence, ML, CV, Model efficiency, Scientific reasoning, Technical English, Research portfolio.
- Luôn phân biệt rõ yêu cầu từ JD gốc đã xác minh với kỹ năng do đội ngũ giáo dục đề xuất; không cam kết chắc chắn trúng tuyển.

## 4. Tổ chức Swarm 5 Vai trò chính
1. **LEADER (`coordinator`)**: Kiến trúc sư trưởng, quản lý phạm vi, lập kế hoạch, quản lý phụ thuộc & quyền sở hữu file, tích hợp checkpoint, bảo vệ tiêu chuẩn nghiệm thu.
2. **BUILDER (`builder`)**: Kỹ sư Full-stack, AI/ML & Instructional Designer — sửa lỗi phần mềm, nâng cấp giáo trình, ví dụ, bài tập L1–L5, hint/feedback, AI Labs, Project Studio, xử lý mọi revision request từ Professor.
3. **TESTER (`tester`)**: Kỹ sư QA & Verification độc lập — chạy build, typecheck, lint, unit/integration/E2E, thực thi code mẫu/bài tập/project, kiểm tra localhost-only Pyodide, có quyền bác bỏ nghiệm thu kỹ thuật.
4. **USER (`user-learner`)**: Mô phỏng trung thực sinh viên CNTT năm 3 học trên trình duyệt thật (`http://127.0.0.1:3000`), không đọc đáp án/source code trước khi làm, thử lỗi phổ biến của người mới, ghi nhận ma sát nhận thức và trả lời 8 câu hỏi độc lập.
5. **INDEPENDENT PROFESSOR (`professor` & fresh `professor-final`)**: Hội đồng kiểm định học thuật độc lập có quyền phủ quyết tuyệt đối trên 4 lĩnh vực: (A) Scientific correctness, (B) Pedagogical quality, (C) Assessment validity, (D) Career & research readiness.

## 5. Sáu Giai đoạn Liên tục (Continuous 6-Phase Pipeline)
- **Giai đoạn 1/6**: Khảo sát repository, kiểm tra lại các lỗi V2/V2.1 & thay đổi của Codex, kiểm kê toàn bộ giáo trình, chạy ứng dụng & ghi nhận Baseline (`docs/v3/BASELINE_REPORT.md`).
- **Giai đoạn 2/6**: Professor kiểm toán học thuật từng bài trong toàn bộ **125 bài Core Curriculum** theo thứ tự tiên quyết (`docs/v3/LESSON_AUDIT_MATRIX.json`, `docs/v3/ACADEMIC_ISSUES.json`, `docs/v3/ACADEMIC_AUDIT.md`, `docs/v3/PROFESSOR_REVISION_REQUESTS.md`).
- **Giai đoạn 3/6**: Builder nâng cấp giáo trình, phương pháp sư phạm, Python Recovery (tư duy C++ sang Python, viết từ trang trắng, biến thể), Toán, ML, DL/CV, bài tập L1–L5, feedback hữu ích, hệ thống Mastery và bảo vệ ngân sách 420 phút/tuần theo chu trình khép kín từng batch (Professor -> Builder -> Tester -> USER -> Professor re-verify).
- **Giai đoạn 4/6**: Nâng cấp trải nghiệm học tập Learning IDE, các chế độ học (Learn, Guided Practice, Independent Practice, Exam, Review, Project), AI Mentor / Explain My Error trung thực, Interactive AI Labs, Project Studio (3 project trọng tâm + mini-projects), Career Center và đề tài nghiên cứu phù hợp RTX 4060 8GB.
- **Giai đoạn 5/6**: USER thực hiện 6 kịch bản hành trình học thử độc lập (Scenarios A–F + bài transfer) và TESTER chạy toàn bộ hệ thống kiểm thử kỹ thuật, localhost-only Pyodide, kiểm thử đáp án/biến thể và độ ổn định (`USER_LEARNING_REPORT.md`, `TECHNICAL_TEST_REPORT.md`), kèm vòng sửa lỗi hồi quy.
- **Giai đoạn 6/6**: Professor Final Examination (instance độc lập mới `professor-final`) chấm điểm từng bài & toàn chương trình theo Rubric 100 điểm, trả lời 30 câu hỏi phản biện gắt gao có dẫn chứng, xử lý vòng sửa lỗi cuối cùng, lập toàn bộ báo cáo bàn giao V3 và cập nhật `START_HERE.md`.

## 6. Nguyên tắc Bất biến (Non-Negotiable Rules)
- `SCIENTIFIC ACCURACY OVER IMPRESSIVE CONTENT.`
- `UNDERSTANDING OVER MEMORIZATION.`
- `MASTERY OVER COMPLETION.`
- `EVIDENCE OVER CLAIMS.`
- `LEARNER INDEPENDENCE OVER AI DEPENDENCY.`
- Bảo toàn dữ liệu người học (IndexedDB + JSON export/import) và thay đổi hiện có của người dùng/Codex.
- Không thực thi bất kỳ script/hook nào trong `reference/upstream-aifs/`.
- Không cài package toàn cục; dùng `.venv` cục bộ; tối đa 2–3 tiến trình nặng đồng thời trên RAM 16GB.
- Không tự động commit/push/deploy lên remote bên ngoài khi chưa có yêu cầu rõ ràng của người dùng.
