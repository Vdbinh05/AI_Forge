# AI FORGE V3 — NHIỆM VỤ TIẾP THEO (NEXT TASKS SAU CARBON BE UPGRADE)

1. **Tích hợp & Kiểm thử Chung với Nhánh Giao diện Mới (Antigravity + Gemini FE)**:
   - Áp dụng gói `AI_FORGE_BE_UPGRADE.zip` trên bản sao sạch của SHA `11f5f53b99b41765487be4698dbc76074c564bd4` theo hướng dẫn tại `00_START_HERE.md` và `handoff/ANTIGRAVITY_PROMPT.md`.
   - Kết nối tùy chọn bộ chọn hướng học (`learningPath: 'AI_ENGINEER' | 'DATA_ANALYST'`) và 6 câu kiểm tra vi mô Toán (`MATH_STAGE_MICRO_CHECKS`) lên giao diện mới theo hợp đồng trong `handoff/FE_HANDOFF.md`.
2. **Xác minh Thực tế trên Máy Đích Windows 11 + RTX 4060 8GB + Chromium E2E**:
   - Chạy `powershell -ExecutionPolicy Bypass -File scripts/verify-target-env/verify_windows_host.ps1` (bao gồm Playwright Chromium E2E `npm.cmd run test:e2e`).
   - Sau khi cài PyTorch CUDA `cu124`, chạy `npm.cmd run verify:cuda` để chuyển trạng thái nhóm GPU từ `CPU_ONLY` sang `VERIFIED` trên RTX 4060 8GB.
   - Nếu có bật WSL2 + Docker Desktop, chạy `bash scripts/verify-target-env/verify_wsl2_docker.sh` cho 3 bài `LOCAL_WSL2_DOCKER`.
3. **Nghiệm thu Con người — Gate F (`PENDING_HUMAN_ACCEPTANCE`)**:
   - Chủ dự án trực tiếp học thử lộ trình Tuần 1 (`WEEK1_SESSION_STARTER.md`), kiểm tra cả nhánh AI Engineer và Data Analyst tại `http://127.0.0.1:3000`, và quyết định `git commit` / `push` sau khi nghiệm thu.
