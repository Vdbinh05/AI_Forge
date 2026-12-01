# Kết luận phát hành AI Forge V2.1

**VERIFIED — Release Candidate cho lộ trình cốt lõi chạy cục bộ trên Chromium**, xác minh ngày 02/12/2026. `verify:all` trả `0`, ba lượt Chromium liên tiếp đạt 16/16 và ca lưu tiến độ lặp đạt 20/20. Reviewer độc lập đã kiểm lại các phát hiện và các luồng có ảnh hưởng trực tiếp đến việc học. [Kết quả kiểm thử](FINAL_TEST_RESULTS.md) và [kiểm toán độc lập](INDEPENDENT_REVIEW.md) ghi rõ bằng chứng cho từng phép thử.

## Điều kiện phát hành

| Tiêu chí | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Typecheck, lint, nội dung và production build | VERIFIED | `verify:all` exit 0. Chunk JavaScript lớn nhất 420,9 KB |
| Unit, integration và chấm code | VERIFIED | 53/53 Vitest, 164/164 lời giải Python native, loại 180 biến thể sai |
| Chromium toàn bộ và `verify:all` | VERIFIED | Exit 0, ba lượt 16/16 và 20/20 lượt lặp, với retries tắt |
| Tài nguyên cục bộ và bài NumPy/SQLite | VERIFIED | Cài mới, preflight và Chromium localhost-only đạt trong lượt chuyên đề |
| Học tiếp và bảo toàn dữ liệu | VERIFIED | Chromium đạt ca abort, chuyển bài, reload, mở lại, khôi phục JSON và giữ chẩn đoán khi lưu cài đặt từ tab khác |
| Mastery và các điều kiện tiên quyết | VERIFIED | Kiểm thử tích hợp và trình duyệt đều đạt, gồm hồ sơ thiếu mốc dự án, import và nộp đề cấp cao |
| Lịch 7 giờ mỗi tuần | VERIFIED | Lịch chuẩn 4.680 phút trong 12 tuần đầu, tuần dài nhất 415 phút. Cổng CV ở tuần 13 sau dự án |
| Dự án trong môi trường CPU tùy chọn | VERIFIED | 57/57 ca đã chạy, 9/9 starter thất bại đúng thiết kế |
| Rà soát độc lập các lỗi Critical/High | VERIFIED | Reviewer xác nhận bảy phát hiện đã xử lý và kiểm lại luồng ôn nhanh trên build cuối |
| CUDA, mô hình và dữ liệu thật | PARTIAL | [Giới hạn xác minh](KNOWN_LIMITATIONS.md) |

## Những phần đã thay đổi

- Runtime trình duyệt và cài đặt nằm ở `scripts/sync-public-assets.mjs`, `src/workers/`, `src/lib/code-runner/`, `CodePlaygroundPanel.tsx`, `package.json` và `start-ai-forge.bat`.
- Lưu tiến độ và Học tiếp nằm ở Dashboard, Onboarding, Settings, `ExerciseCard.tsx`, `LessonDetailClient.tsx` và `src/lib/storage/`.
- Điều kiện tiên quyết và lịch nằm ở `src/lib/curriculum/`, `src/lib/scheduling/`, Assessment Hub/Runner, Roadmap và `content/curriculum/`. Tài liệu lịch được kiểm tra đối chiếu với dữ liệu chuẩn khi chạy validation.
- Chấm code và chất lượng dự án nằm ở `content/exercises/`, `scripts/check-examples/`, `scripts/verify-exercise/`, `scripts/verify-projects/`, Project Studio và hai dự án API.
- Các ca hồi quy bổ sung nằm trong `tests/e2e/localhost-only.spec.ts`, `v21-next-progress.spec.ts`, `v21-prerequisites.spec.ts`, `tests/integration/curriculum-prerequisites.test.ts` và `tests/unit/exercise-grader.test.ts`.
