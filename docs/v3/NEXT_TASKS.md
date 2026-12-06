# AI FORGE V3 — NHIỆM VỤ TIẾP THEO (NEXT TASKS)

Chiến dịch hoàn thiện và kiểm định V3 theo `AI_FORGE_V3_ABSOLUTE_QUALITY_PROTOCOL.md` đã thực thi tuần tự đầy đủ cả **4 cơ chế Antigravity (`/teamwork` → `/swarm` → `/boost` → `/run-workflow` → `Final Audit`)** trên `e:\AI_Forge`. Toàn bộ phần việc tự động, kiểm thử đối kháng và đồng bộ bàn giao đã hoàn tất. Các hạng mục còn lại chỉ thuộc quyền quyết định của **Chủ dự án (Gate F)** hoặc mở rộng tùy chọn ngoài V3:

1. **Nghiệm thu Con người — Gate F (`PENDING_HUMAN_ACCEPTANCE`)**:
   - Mở `http://127.0.0.1:3000/dashboard` (server production đã chạy sẵn hoặc khởi động bằng `npm.cmd run start` tại `e:\AI_Forge`), tự kiểm tra các khu vực đã nâng cấp (`lesson-p07-08`, `lesson-eng-05`, `lesson-p01-04` Chế độ 2/3, `lesson-p09-01` & `lesson-dsa-01` & `/resources` sơ đồ SVG có dấu tiếng Việt, `/career`, `lesson-p05-05`/`p05-10`, `/assessments/assess-p02-mastery` câu `p02-q6`, `/playground` preset NumPy, `/projects/proj-research-ext` Tab 1 & Tab 3) và cho người học thật thử nghiệm.
   - Đưa ra quyết định rõ ràng về việc `git commit` / `push` / `merge main` (hiện toàn bộ thay đổi được giữ sạch dưới dạng working changes chưa commit theo quy tắc Git Safety).
2. **Đối chiếu Nguyên văn Đặc tả V3 Mục 6.2 / 6.3 / 6.5 (Nếu Chủ Dự Án Lưu Ở Ngoài Máy)**:
   - Nếu chủ dự án còn giữ tệp gốc chứa nguyên văn V3 Mục 6.2, 6.3 (30 câu gốc) và 6.5 ở ngoài `e:\AI_Forge`, có thể bổ sung vào `docs/v3/` để khép nốt trạng thái `BLOCKED` của phần đối chiếu nguyên văn tại Gate A.
3. **Nâng Cấp Môi Trường CUDA Thật & Hạng Mục Bảo Trì Hậu V3 (Tùy Chọn)**:
   - Cài wheel PyTorch CUDA (`cu124`) vào `.venv` theo [README.md](../../README.md) / [WINDOWS_SETUP.md](../../WINDOWS_SETUP.md) để đo VRAM/AMP `fp16` thật trên `RTX 4060 8GB`.
   - Xem các hạng mục cải tiến dài hạn đã công bố minh bạch tại [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) (`0 HUMAN_REVIEWED`, bổ sung biến thể `variantOfExerciseId` cho `113/125` bài học, nâng nốt `59` bài tập 2-test-case trên `40` bài học lên `3+` test cases, và chạy khung `research-extension` trên tập ảnh thật ngoài `3x8x8`).
