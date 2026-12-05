# AI FORGE V3 — NHẬT KÝ QUYẾT ĐỊNH KIẾN TRÚC & ĐIỀU PHỐI (DECISIONS)

## V3-DEC-001 — Tổ chức Native Swarm 5 Vai trò với Phân vùng Quyền ghi File Nghiêm ngặt
- **Ngày**: 2026-12-05
- **Quyết định**: Sử dụng Native Swarm (`/swarm`) với `coordinator` đóng vai trò `LEADER` và 4 worker chuyên trách (`builder`, `tester`, `user-learner`, `professor`) cùng `monitor` chống treo; ở Giai đoạn 6 sẽ khởi tạo thêm một reviewer độc lập mới (`professor-final`) có ngữ cảnh hoàn toàn sạch để phản biện cuối cùng.
- **Lý do**: Trên nhánh `codex/ai-forge-workspace-ux` đang có 8 file thay đổi chưa commit từ Codex (`src/app/dashboard/page.tsx`, `src/app/globals.css`, `src/app/workspace.css`, `src/components/AppShell.tsx`, `src/components/LearnCatalogClient.tsx`, `src/components/LessonDetailClient.tsx`, `tests/e2e/localhost-only.spec.ts`, `tests/e2e/workspace-navigation.spec.ts`). Việc dùng `workspace: "inherit"` kết hợp khóa quyền sở hữu file theo vai trò giúp mọi agent thấy đúng trạng thái cây mã nguồn hiện hành mà không ghi đè lẫn nhau và không tự ý commit khi chưa được phép.

## V3-DEC-002 — Điều phối Tuần tự Server `127.0.0.1:3000` và Giới hạn RAM 16GB
- **Ngày**: 2026-12-05
- **Quyết định**: Không chạy song song `next build` / Playwright E2E của `tester` với phiên trình duyệt trực tiếp của `user-learner` trên cổng `3000`. `tester` chạy bộ build & test trước, sau đó dựng `npm.cmd run start` ổn định ở `http://127.0.0.1:3000` và bàn giao trên bảng tin cho `user-learner`.
- **Lý do**: Tránh xung đột ghi thư mục `.next`, tranh chấp cổng `3000`, và tuân thủ giới hạn tối đa 2–3 tiến trình nặng đồng thời trên máy Windows 11 RAM 16GB.

## V3-DEC-003 — Kiểm toán Độc lập 100% Bài Core (125 Bài) Không Lấy Mẫu Đại diện
- **Ngày**: 2026-12-05
- **Quyết định**: Ở Giai đoạn 2, `professor` (và các helper kiểm toán học thuật thuộc quyền quản lý của `professor` nếu cần chia lô) phải đọc và lập hồ sơ kiểm định riêng cho toàn bộ **125 bài Core Curriculum** theo đúng thứ tự kiến thức tiên quyết; mỗi batch ghi vào file riêng trong `docs/v3/reviews/batches/` trước khi tổng hợp vào `docs/v3/LESSON_AUDIT_MATRIX.json`.
- **Lý do**: Tuân thủ nghiêm ngặt Mục 2.1 & 2.2, ngăn chặn việc suy diễn chất lượng toàn khóa học từ một vài bài mẫu và tránh tranh chấp ghi file JSON.
