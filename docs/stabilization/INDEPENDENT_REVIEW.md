# Kiểm toán hồi quy độc lập AI Forge V2.1

Reviewer là subagent có ngữ cảnh riêng với các nhóm triển khai. Kiểm toán đối chiếu `git diff 7e2ee71` và các tệp nguồn mới trên nhánh `codex/ai-forge-v2.1-stabilization`. Các kết quả dưới đây lấy từ lần chạy do reviewer thực hiện trên Windows và Chromium headless. Reviewer dùng hồ sơ mới hoặc dữ liệu kiểm thử trong browser context riêng.

## Kiểm tra độc lập

| Tiêu chí | Trạng thái | Bằng chứng |
|---|---|---|
| Kiểm thử đơn vị và tích hợp trọng điểm | VERIFIED | Ba tệp trọng điểm đạt 16/16 ca trên bản trung gian. Chạy lại với `npm.cmd run test:unit -- tests/integration/curriculum-prerequisites.test.ts tests/unit/exercise-grader.test.ts tests/unit/engines-adversarial.test.ts tests/integration/m5-integration.test.ts` đạt 21/21 ca sau thay đổi bộ giải điều kiện. |
| Đồ thị và lịch chuẩn | VERIFIED | `npm.cmd run validate:content` exit 0 với 125 bài học, 258 bài tập, 14 đề đánh giá, 9 dự án và 22 tuần. Báo cáo lịch lấy phút từ danh sách hoạt động, gồm 4.680 phút trong 12 tuần đầu. Cổng CV ở tuần 13 sau phần 2 của Image Classifier. |
| Kiểm tra tài nguyên trên đĩa | VERIFIED | `npm.cmd run sync:assets:check` exit 0 với Pyodide 0.29.5, NumPy, SQLite và Monaco 0.58.0. |
| Chromium localhost-only | VERIFIED | Chromium mở Monaco và hiển thị tô màu cú pháp, chạy SQLite `CREATE`, `INSERT`, `SELECT` cho tổng 760, rồi chạy bài NumPy `ex-p02-05-numpy-broadcast` kèm phép nhân ma trận cho 8 và 18. Quan sát wheel và tệp Monaco được phục vụ cục bộ. Số request ngoài origin cho phép bằng 0. |
| Học tiếp và khôi phục tiến độ | VERIFIED | Từ hồ sơ mới, đánh dấu đọc `lesson-p00-01` rồi chuyển Dashboard. **Học tiếp** trỏ tới `/onboarding`. Xuất JSON qua Settings, nhập trong browser context mới, mở lại Dashboard và reload đều giữ đích này. Chạy lại các bước trên bản build tích hợp đều đạt. |
| Ôn nhanh trước định hướng và ghi nhận sau định hướng | VERIFIED | Chromium nộp chẩn đoán hợp lệ trước khi đọc bài định hướng. Lộ trình hiển thị nhánh QUICK_REVIEW với `lesson-p01-09` có nhãn “Xem trước” và bỏ các bài Python đã được miễn khỏi lịch đề xuất. Dashboard vẫn dẫn tới `lesson-p00-01`. Sau khi đánh dấu đã đọc, Trung tâm Nghề nghiệp ghi nhận một đánh giá hoàn tất. Dashboard dẫn tới `lesson-eng-01`, rồi tới `lesson-p01-09` sau khi đọc bài tiếng Anh. |
| Cổng Computer Vision ở hồ sơ trắng và hồ sơ thiếu một mốc | VERIFIED | URL trực tiếp `/assessments/assess-p06-mastery` hiển thị bản xem trước và chưa hiện nút nộp khi hồ sơ trắng hoặc chỉ thiếu mốc cuối của Image Classifier. Sau khi bổ sung mốc cuối, điền form và chạy phần Python bằng Pyodide, cổng chấm 100% và xuất hiện là đã đạt trong danh sách đánh giá. |
| Ghi hồ sơ từ hai thẻ Chromium | VERIFIED | Mở Settings trước khi nộp chẩn đoán ở thẻ khác, sau đó lưu tên và quỹ 300 phút trong Settings. Tải lại Onboarding vẫn thấy `lesson-p01-09` và danh sách đánh giá ghi nhận đã làm chẩn đoán. JSON xuất ra chứa đồng thời tên mới, quỹ 300 phút và kết quả chẩn đoán. |

## Phát hiện trong bản trung gian

| Phát hiện | Bằng chứng | Trạng thái kiểm lại |
|---|---|---|
| Cổng Phase 3–11, DSA và Technical English thiếu dữ liệu khi ghi và đọc bằng chứng. | Bản trung gian chỉ đọc ba đề từ tệp chung. Chromium mở được form P03 với dữ liệu tiên quyết kiểm thử, nhưng nộp trả lỗi lưu. Bản tích hợp lấy đề của route để chấm và lấy quy tắc của toàn bộ cổng từ chỉ mục. Nộp form P03 và P06 qua giao diện thật đạt 100%, dùng Pyodide cho câu code và kiểm tra trạng thái đã đạt trong danh sách đánh giá. | VERIFIED |
| Import kết quả đánh giá có thể ghi nhận mastery từ điểm đã lưu dù câu trả lời khách quan mâu thuẫn. | Bộ giải điều kiện ban đầu tin cờ `passed` và `score`, chỉ kiểm tra chuỗi CODE_DEBUG khác rỗng. Kiểm thử tích hợp sau sửa xác nhận import bản điểm đủ điều kiện sẽ chấm lại câu khách quan, giữ kết quả cũ trong lịch sử và kiểm tra dấu băm của mã khi có. | VERIFIED |
| Chẩn đoán dùng kết quả chạy mã cũ. | Chromium chạy lời giải đạt 2/2, thay mã bằng starter và chạy lại thất bại, rồi nộp với các câu khách quan đúng. Bản trung gian cấp nhánh `lesson-p01-09`. Cùng thao tác trên bản tích hợp xếp người học về `lesson-p01-01`. | VERIFIED |
| Chẩn đoán yếu hơn có thể thu hồi tín chỉ ôn nhanh đã đạt. | Bộ giải điều kiện ban đầu dựa vào hồ sơ mới nhất để miễn tám bài Python. Kiểm thử tích hợp sau sửa xác nhận kết quả cũ hợp lệ vẫn cấp tín chỉ cho tám bài Python khi lần chẩn đoán mới có điểm thấp hơn. | VERIFIED |
| Thẻ chẩn đoán hiển thị trạng thái sai. | Bản trung gian hiện “Chưa đạt” sau khi chẩn đoán đã lưu trong Chromium. Bản tích hợp hiện “Đã làm chẩn đoán” và hiển thị điểm lần gần nhất. | VERIFIED |
| Hai bài code Phục hồi Python chấp nhận lời giải sai. | Bản trung gian chấm 2/2 cho `ex-p01-07-dict-key-tuple` khi trả `float` và cho `ex-p01-16-assert-suite` khi trả cố định `0.75` nếu mẫu khác 0. Bản tích hợp chấm hai lời giải sai lần lượt 0/2 và 1/2, đồng thời chấm 2/2 cho từng lời giải khác mẫu có hành vi đúng. | VERIFIED |
| Project Studio có bản sao mã API cũ. | Ở lần đầu, bốn bản xem trước API của Visual Search và RAG còn annotation hoãn. Sau sửa, đối chiếu độc lập cho thấy 50/50 đoạn mã trong các tab Starter và Reference của cả 9 dự án khớp nội dung trên đĩa sau chuẩn hóa xuống dòng. | VERIFIED |

## Phạm vi kiểm toán

Các phát hiện hồi quy trên đã được kiểm lại. Phần độc lập của báo cáo này bao phủ các luồng mẫu trên và kiểm thử tích hợp liên quan. Bằng chứng chạy toàn bộ E2E, 42 bài NumPy/SQLite và 9 bộ test dự án nằm trong [kết quả kiểm thử](FINAL_TEST_RESULTS.md). Kiểm thử phần cứng GPU và đánh giá tất cả phương án lời giải cho 164 bài vẫn có giới hạn theo [phạm vi xác minh](KNOWN_LIMITATIONS.md).
