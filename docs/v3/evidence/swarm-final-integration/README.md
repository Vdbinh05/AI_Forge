# Hồ Sơ Bằng Chứng Chiến Dịch Tích Hợp & Khởi Chạy Cuối Cùng (`swarm-final-integration`)

Thư mục này lưu trữ trực tiếp trong repository toàn bộ nhật ký kiểm thử, manifest đối chiếu SHA-256 và ảnh chụp màn hình thực chứng của chiến dịch **AI Forge Final Integration & Launch** (`AI_FORGE_BE_UPGRADE.zip` + `AI_FORGE_FE_UPGRADE.zip` trên nền `11f5f53b99b41765487be4698dbc76074c564bd4`).

- Báo cáo tổng hợp: [AI_FORGE_FINAL_INTEGRATION_REPORT.md](../../AI_FORGE_FINAL_INTEGRATION_REPORT.md)
- Hướng dẫn rollback an toàn: [ROLLBACK_GUIDE.md](../../ROLLBACK_GUIDE.md)

## Cấu trúc thư mục

1. **`logs/` — Nhật ký Kiểm thử Kỹ thuật & Khởi động Lại Thực tế**
   - [verify-all-final.log](logs/verify-all-final.log): Nhật ký chạy trọn bộ `npm.cmd run verify:all` (`typecheck`, `lint`, `validate:content`, `verify:examples`, `verify:projects`, `test:unit` `98/98 PASS`, `build`, `test:e2e` `50/50 PASS`, `EXIT_CODE=0`).
   - [e2e-d1-d5-full.log](logs/e2e-d1-d5-full.log): Nhật ký chi tiết bộ kiểm thử hành trình người học `D1..D5`.
   - [d5-port3000-restart.log](logs/d5-port3000-restart.log): Nhật ký kiểm chứng dừng hẳn và khởi động lại production server trên cổng `3000` giữ nguyên dữ liệu IndexedDB.
   - [build-clean.log](logs/build-clean.log): Nhật ký clean build Next.js `16.4.6` (`max static chunk = 484.9 KB < 500 KB`).

2. **`manifests/` — Hồ sơ Đối chiếu SHA-256**
   - [INTEGRATED_124_SHA256_VERIFICATION.json](manifests/INTEGRATED_124_SHA256_VERIFICATION.json): Xác minh `100%` SHA-256 cho `83` tệp BE và `41` tệp FE trên nền `11f5f53b99b41765487be4698dbc76074c564bd4`.
   - [SYNCED_TO_STUDYAI_MANIFEST.json](manifests/SYNCED_TO_STUDYAI_MANIFEST.json): Danh sách và mã băm SHA-256 trước/sau của `228` tệp đồng bộ về workspace `D:\Code Web\StudyAI`.

3. **`screenshots/` — Ảnh Chụp Màn Hình Thực Chứng (`1366×768` & `360×800`, Light/Dark Mode & Restart)**
   - `final_studyai_lesson_practiced.png`, `final_studyai_after_restart_dashboard.png`: Ảnh kiểm thử smoke E2E trực tiếp trên bản chạy cuối `http://127.0.0.1:3000` qua `START_AI_FORGE.cmd`.
   - `d2_da_roadmap_1366x768.png`: Lộ trình 6 tuần nhánh `DATA_ANALYST`.
   - `d4_*.png` (`12` tệp): Đối chứng giao diện Desktop (`1366×768`), Mobile (`360×800`) và Dark Mode cho `dashboard`, `roadmap`, `lesson`, `coding`.
   - `d5_server_restart_p3000_1366x768.png`: Khôi phục tiến độ sau khi khởi động lại server trên cổng `3000`.
