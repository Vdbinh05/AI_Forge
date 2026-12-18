# Hướng Dẫn Rollback An Toàn (Giữ Nguyên Code Local & Tiến Độ Học IndexedDB)

## 1. Bảo toàn Tiến độ Học tập (`AIForgeV2DB`)
- Toàn bộ tiến độ học tập, bài nộp code, thẻ ôn SM-2, ghi chú và lộ trình (`AI_ENGINEER` / `DATA_ANALYST`) nằm trong **IndexedDB của trình duyệt** tại origin `http://127.0.0.1:3000` (không nằm trong thư mục code Git).
- **Trước khi rollback giao diện/code**, nếu đang mở server tại `http://127.0.0.1:3000/settings`, hãy bấm **Xuất JSON sao lưu** để lưu thêm một bản `.json` ra ổ đĩa cá nhân.
- Quá trình rollback tệp mã nguồn dưới đây **tuyệt đối không chạm vào hay xóa dữ liệu trình duyệt**. Schema `AIForgeV2DB` giữ nguyên `SCHEMA_VERSION = 1` (Dexie v3) tương thích ngược 100%.

## 2. Hoàn Tác Qua Git Về Mốc Trước Tích Hợp (`11f5f53`)
Sau khi bản tích hợp đã được lưu thành commit trên nhánh `codex/ai-forge-workspace-ux`, bạn có thể kiểm tra hoặc quay lại mốc nền `11f5f53b99b41765487be4698dbc76074c564bd4` (hoặc `185ee89a8b08ab7ff90cf210303f3a865172f3df`) bất cứ lúc nào mà không mất lịch sử:

1. **Dừng server đang chạy trên cổng `3000`**:
   Nhấn `Ctrl + C` trong cửa sổ **`AI Forge Server (127.0.0.1:3000)`** (hoặc đóng cửa sổ đó).
2. **Tạo nhánh kiểm tra ở mốc nền cũ (khuyến nghị — không ghi đè nhánh hiện tại)**:
   ```powershell
   git checkout -b backup/pre-fe-be-integration 11f5f53b99b41765487be4698dbc76074c564bd4
   if (Test-Path -LiteralPath ".next") { Remove-Item -LiteralPath ".next" -Recurse -Force }
   npm.cmd run build
   ```
3. **Quay trở lại bản tích hợp mới nhất**:
   ```powershell
   git checkout codex/ai-forge-workspace-ux
   if (Test-Path -LiteralPath ".next") { Remove-Item -LiteralPath ".next" -Recurse -Force }
   npm.cmd run build
   ```

*(Ghi chú máy cục bộ: Bản sao lưu trước tích hợp ngoài repo vẫn được giữ nguyên trên ổ đĩa tại `D:\Code Web\AI_Forge_Swarm_Staging\backup_pre_integration`, đối chiếu theo manifest [SYNCED_TO_STUDYAI_MANIFEST.json](evidence/swarm-final-integration/manifests/SYNCED_TO_STUDYAI_MANIFEST.json)).*
