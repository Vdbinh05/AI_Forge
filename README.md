# AI Forge V3 — Local-First Vietnamese AI/ML Learning IDE

**AI Forge V3** là môi trường học AI/ML cá nhân hóa chạy hoàn toàn cục bộ (**local-first**) bằng tiếng Việt, thiết kế riêng cho sinh viên CNTT năm 3 tại Việt Nam (nền tảng C++, đang phục hồi cú pháp Python, hướng tới AI Engineer / AI Research Intern với quỹ thời gian cứng **7 giờ/tuần = 420 phút/tuần**, Windows 11 + RTX 4060 8GB VRAM / 16GB RAM).

> **Minh bạch nguồn gốc & Trạng thái hiện tại:**
> - **Kiểm định nội dung:** `0 HUMAN_REVIEWED` trên toàn bộ học liệu (`125` bài học Core, `315` bài tập, `14` bài đánh giá, `153` thuật ngữ song ngữ, `14` bài đọc tiếng Anh kỹ thuật đều mang nhãn trung thực `VIETNAMESE_AUTHORED` hoặc `AI_TECHNICALLY_REVIEWED`; `542` bài tham khảo tại `content/imported/` mang nhãn `ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT`).
> - **Không cần tài khoản / máy chủ ngoài:** Toàn bộ tiến độ học, bài nộp code, lịch ôn tập SM-2, ghi chú và mốc dự án lưu trong **IndexedDB trình duyệt (`AIForgeV2DB`, Dexie v3)** kèm sao lưu/khôi phục JSON tại `/settings`.
> - **Trạng thái bàn giao V3:** Xem chi tiết tại [START_HERE.md](START_HERE.md), [HANDOFF.md](HANDOFF.md), [AGENTS.md](AGENTS.md) và [docs/v3/STATUS.md](docs/v3/STATUS.md).

---

## Tính năng Cốt lõi (AI Forge V3)

- **125 Bài học Core + 315 Bài tập Thực hành (217 bài code, 320 `negativeMutants`)** (`/learn`, `/practice`, `/playground`):
  - **6 Chế độ học tập:** `Đầy đủ`, `1. Học lý thuyết`, `2. Thực hành có hướng dẫn`, `3. Tự luyện độc lập` (khóa gợi ý trước lần chạy thử đầu), `4. Ôn tập SM-2`, `5. Thi kiểm tra`, `6. Dự án`.
  - **Pyodide 0.29.5 Web Worker Sandbox (Localhost-only):** Thực thi trực tiếp `177` bài Python trình duyệt (gồm `56` bài dùng wheel `numpy` và `sqlite3`) hoàn toàn tại `http://127.0.0.1:3000` sau khi đồng bộ tài nguyên, kèm Monaco Editor cục bộ (`/monaco/vs/`).
  - **Xác thực Bài tập & Dự án Cục bộ:** Các bài `LOCAL_PYTHON_CPU` / `LOCAL_RTX4060_GPU` xác minh qua `npm.cmd run verify:exercise -- <exerciseId> <file.py>` (`AIFORGE-RECEIPT-V1`), và 9 dự án Python xác minh qua `npm.cmd run verify:project -- <projectId>` (`AIFORGE-PROJECT-RECEIPT-V1`).
- **Đánh giá & Chống Học vẹt (`/onboarding`, `/assessments`, `/roadmap`)**: Chẩn đoán đầu vào 21 câu (không cho bỏ qua Python chỉ vì logic C++), lịch 22 tuần giữ trần `<= 420 phút/tuần` (tính cả 14 bài đọc tiếng Anh), lưu vết mở gợi ý `L6` bền vững qua tải lại trang, và khôi phục `MASTERED` qua bài biến thể (`variantOfExerciseId`).
- **15 Phòng thí nghiệm AI Labs (`/labs`)**, **Project Studio 9 Dự án (`/projects`)**, **Thư viện Tham khảo 542 bài (`/resources`)** và **Career Center (`/career`)** đối chiếu FPT AI, NVIDIA TAO & Qualcomm Research.

---

## Cài đặt & Chạy trên Một Máy Windows 11 Mới

### 1. Yêu cầu Phần mềm
- **Git** (Git for Windows)
- **Node.js `>= 22`** (đã kiểm chứng trên `v24.x`) và `npm` (dùng `npm.cmd` trong PowerShell)
- **Python `3.13.x`** (cài đặt sẵn trong PATH để tạo `.venv` cục bộ cho các bài ML/PyTorch và 9 dự án Python)
- **Kết nối Internet ở lần cài đặt đầu tiên** để tải gói npm, wheel Pyodide (`numpy`, `sqlite3`) có kiểm tra SHA-256 và font lúc build. Sau bước build, ứng dụng chạy `100%` cục bộ tại `http://127.0.0.1:3000`.

### 2. Clone Repository & Chuyển Nhánh Đang Phát triển (V3)

```powershell
git clone https://github.com/Vdbinh05/AI_Forge.git
cd AI_Forge
git checkout codex/ai-forge-workspace-ux
```

*(Nếu chỉ tải nhánh mặc định, luôn chạy `git branch -a` và đảm bảo đang ở nhánh `codex/ai-forge-workspace-ux` chứa toàn bộ mã nguồn và hồ sơ AI Forge V3 mới nhất).*

### 3. Cài đặt Node Dependencies, Đồng bộ Pyodide/Monaco & Khởi chạy

> **Lưu ý Windows PowerShell 5.1:** Dùng dấu `;` thay cho `&&` khi nối lệnh.

```powershell
# 1. Cài đặt đúng phiên bản dependency theo package-lock.json
npm.cmd ci

# 2. Đồng bộ Pyodide 0.29.5 (numpy, sqlite3), Monaco 0.58.0 và chỉ mục 542 bài tham khảo
npm.cmd run sync:assets

# 3. Build bản production (tự kiểm tra tài nguyên cục bộ trước khi build)
npm.cmd run build

# 4. Khởi động máy chủ cục bộ tại http://127.0.0.1:3000
npm.cmd run start
```

Mở **[http://127.0.0.1:3000](http://127.0.0.1:3000)** trên Chrome hoặc Edge. Từ lần mở sau (khi đã có `.next`), bạn có thể chạy nhanh `npm.cmd run start` hoặc mở đúp tệp `start-ai-forge.bat`. Để phát triển giao diện nóng (hot-reload), dùng `npm.cmd run dev`.

### 4. Khôi phục Môi trường Python Cục bộ (`.venv`) cho Phase 2–11 & 9 Dự án

Mọi script kiểm thử (`scripts/resolve-python.mjs`) tự động ưu tiên tìm `.venv\stabilization-projects\Scripts\python.exe` → `.venv\Scripts\python.exe` → `python` hệ thống. Không cài package vào Python toàn cục:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install numpy pandas scikit-learn scipy pillow fastapi pydantic httpx uvicorn faiss-cpu transformers

# Tùy chọn PyTorch (CPU hoặc CUDA 12.x cho GPU RTX 4060 8GB):
# Bản CPU nhẹ:
.\.venv\Scripts\python.exe -m pip install torch torchvision
# HOẶC bản CUDA 12.x (xem hướng dẫn chi tiết tại WINDOWS_SETUP.md):
# .\.venv\Scripts\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124
```

Xem chi tiết tối ưu 16GB RAM, `num_workers=0`, AMP `fp16` và WSL2/Docker tại [WINDOWS_SETUP.md](WINDOWS_SETUP.md).

### 5. Chuyển Tiến độ Học tập Cá nhân từ Máy Cũ sang Máy Mới

Tiến độ học tập lưu trong IndexedDB của trình duyệt nên **không đồng bộ qua Git**:
1. Trên **máy cũ**: mở `http://127.0.0.1:3000/settings` → bấm **Xuất JSON sao lưu** (lưu file ra USB/Cloud cá nhân, không commit vào Git).
2. Trên **máy mới**: mở `http://127.0.0.1:3000/settings` → bấm **Nhập JSON sao lưu** để khôi phục toàn bộ lịch sử bài học, bài nộp, ghi chú, lịch SM-2 và mốc dự án.

---

## Các Lệnh Kiểm định Chất lượng (Verification Commands)

| Lệnh PowerShell | Mục đích |
|---|---|
| `npm.cmd run sync:assets:check` | Xác minh SHA-256 của Pyodide (`numpy`, `sqlite3`), Monaco và thư viện tham khảo cục bộ |
| `npm.cmd run typecheck` | Kiểm tra kiểu TypeScript (`tsc --noEmit`) |
| `npm.cmd run lint` | Kiểm tra ESLint toàn bộ `src/` |
| `npm.cmd run validate:content` | Kiểm tra `125` bài học, `315` bài tập, `14` đề đánh giá, `153` thuật ngữ, `14` bài đọc, `9` dự án, `45` nguồn, `22` tuần `<= 420p` |
| `npm.cmd run verify:examples` | Chạy thực tế các ví dụ bài học, `217` bài code, `320` `negativeMutants` và `15` câu `CODE_DEBUG` qua `.venv` |
| `npm.cmd run verify:projects` | Chạy `unittest` cho cả `9` dự án Python (`reference` PASS, `starter` FAIL) |
| `npm.cmd run verify:exercise -- <id> <file.py>` | Chấm bài cục bộ và xuất biên lai `AIFORGE-RECEIPT-V1` |
| `npm.cmd run verify:project -- <projectId>` | Chấm dự án từ thư mục `starter/` đã sửa và xuất biên lai `AIFORGE-PROJECT-RECEIPT-V1` |
| `npm.cmd run test:unit` | Chạy bộ kiểm thử đơn vị & tích hợp Vitest (`60` tests) |
| `npm.cmd run test:e2e` | Chạy Playwright Chromium E2E (nếu lần đầu trên máy mới: chạy `npx.cmd playwright install chromium` trước) |
| `npm.cmd run verify:sources` | Kiểm tra HTTP `200` cho `45` liên kết nguồn chuẩn trong `SOURCE_CATALOG.json` |
| `npm.cmd run verify:all` | Chạy toàn bộ cổng kiểm thử hợp nhất (`typecheck` → `test:e2e`) |

---

## Bảo mật, Giới hạn & Multi-AI Handoff

- **Thư mục `reference/upstream-aifs/`** (nếu tự clone nguồn upstream) là dữ liệu không tin cậy chỉ đọc — **tuyệt đối không thực thi** script/hook bên trong; thư mục này đã bị bỏ qua trong `.gitignore`.
- Đọc [AGENTS.md](AGENTS.md) và [HANDOFF.md](HANDOFF.md) trước khi tiếp tục phát triển bằng Codex hoặc Antigravity trên máy mới.
- Xem đầy đủ giới hạn đã công bố (PyTorch CPU vs CUDA, `0 HUMAN_REVIEWED`, kiến trúc local-first) tại [docs/v3/KNOWN_LIMITATIONS.md](docs/v3/KNOWN_LIMITATIONS.md).
