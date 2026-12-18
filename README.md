# AI Forge V3 — Local-First Vietnamese AI/ML & Data Analytics Learning IDE

**AI Forge V3** là môi trường học AI/ML & Data Analytics cá nhân hóa chạy hoàn toàn cục bộ (**local-first**) bằng tiếng Việt, thiết kế riêng cho sinh viên CNTT năm 3 tại Việt Nam (nền tảng C++, đã học một phần toán đại học, đang chuyển sang Python, hướng tới **AI Engineer Intern** và **Data Analyst Intern** với quỹ thời gian linh hoạt **`60..420` phút/tuần**, máy đích Windows 11 + RTX 4060 8GB VRAM / 16GB RAM).

> **Minh bạch nguồn gốc & Trạng thái hiện tại:**
> - **Kiểm định nội dung:** `0 HUMAN_REVIEWED` trên toàn bộ học liệu active (`135` bài học active trên `15` phase/track, `460` bài tập thực hành gồm `352` bài code & `108` bài trắc nghiệm/dự đoán, `15` bài đánh giá, `165` thuật ngữ song ngữ, `14` bài đọc tiếng Anh kỹ thuật đều mang nhãn trung thực `VIETNAMESE_AUTHORED` hoặc `AI_TECHNICALLY_REVIEWED`; `542` bài tham khảo chỉ đọc tại `content/imported/` mang nhãn `ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT` và tách biệt hoàn toàn khỏi thống kê active).
> - **Kiểm tra lệch số liệu tự động:** Chạy `npm.cmd run audit:inventory` bất kỳ lúc nào để đếm trực tiếp từ loader/registry và đối soát với dữ liệu trên đĩa (`0` file mồ côi, `0` trùng ID, `0 HUMAN_REVIEWED`).
> - **Không cần tài khoản / máy chủ ngoài:** Toàn bộ tiến độ học, bài nộp code, lịch ôn tập SM-2 (theo múi giờ Việt Nam `UTC+07:00`), ghi chú và mốc dự án lưu trong **IndexedDB trình duyệt (`AIForgeV2DB`, Dexie v3)** kèm sao lưu/khôi phục JSON nguyên tử tại `/settings`.
> - **Trạng thái bàn giao V3 (Carbon BE Upgrade):** Xem chi tiết tại [START_HERE.md](START_HERE.md), [HANDOFF.md](HANDOFF.md), [AGENTS.md](AGENTS.md) và [docs/v3/STATUS.md](docs/v3/STATUS.md).

---

## Tính năng Cốt lõi (AI Forge V3 — Sau Đợt Nâng cấp Carbon BE)

- **135 Bài học Active + 460 Bài tập Thực hành (`352` bài code `100% >= 3` test cases, `660` `negativeMutants`, `135/135 = 100%` bài học có biến thể khôi phục `MASTERED`)** (`/learn`, `/practice`, `/playground`):
  - **Hai lộ trình nghề nghiệp song hành dùng chung nền tảng (`AI_ENGINEER` & `DATA_ANALYST`):**
    - **AI Engineer (`22` tuần tham chiếu = `8.520` phút; lõi 12 tuần đầu = `4.600` phút + bài mở rộng Eval-Driven / Coding Agent Verification `p08-09` & Bounded Agents / MCP / GraphRAG / LLMOps `p08-10`):** Python Recovery → Data/SQL → Toán AI (kèm micro-check 3 chặng để bỏ qua phần đã vững hoặc chèn bài bù 30 phút) → Classical ML → PyTorch/DL → Computer Vision → Embeddings/Visual Search (FAISS/Milvus/CLIP) → Grounded RAG & FastAPI → Transformers/VLM/QLoRA → Detection/Segmentation/TAO.
    - **Practical Data Analyst (`6` tuần chuyên sâu sau nền tảng Phase 0–2 = `2.370` phút tại `420p/tuần`, không bắt học DL/GPU):** Case thương mại điện tử xuyên suốt từ CSV đơn hàng bẩn → Excel/Power Query audit → SQL CTE/Window & chống nhân bản dòng (JOIN fan-out) → Thống kê ứng dụng & KPI tree → Star Schema & DAX/Power BI contract → Funnel/Cohort/Retention & kiểm định A/B → Executive Decision Memo (`proj-4-da-ecommerce`).
  - **6 Chế độ học tập:** `Đầy đủ`, `1. Học lý thuyết`, `2. Thực hành có hướng dẫn`, `3. Tự luyện độc lập` (khóa gợi ý trước lần chạy thử đầu), `4. Ôn tập SM-2`, `5. Thi kiểm tra`, `6. Dự án`.
  - **Pyodide 0.29.5 Web Worker Sandbox (Localhost-only):** Thực thi trực tiếp `289` bài code Python trình duyệt (tổng `376` bài tập mang runtime `PYODIDE_BROWSER`, gồm wheel cục bộ `numpy` và `sqlite3`) hoàn toàn tại `http://127.0.0.1:3000` sau khi đồng bộ tài nguyên, kèm Monaco Editor cục bộ (`/monaco/vs/`).
  - **Xác thực Bài tập & Dự án Cục bộ:** Các bài `LOCAL_PYTHON_CPU` (`8` bài code / `19` tổng) và `LOCAL_RTX4060_GPU` (`55` bài code / `62` tổng) xác minh qua `npm.cmd run verify:exercise -- <exerciseId> <file.py>` (`AIFORGE-RECEIPT-V1`, chuẩn hóa CRLF/LF), và **10 dự án Python** (`63` `unittest`) xác minh qua `npm.cmd run verify:project -- <projectId>` (`AIFORGE-PROJECT-RECEIPT-V1`).
- **Đánh giá & Chống Học vẹt (`/onboarding`, `/assessments`, `/roadmap`)**: Chẩn đoán đầu vào 21 câu / 7 miền (bảo toàn quy tắc C++ Non-Bypass) + kiểm tra vi mô Toán theo 3 chặng (`src/lib/diagnostic/mathReadiness.ts`), bộ lập lịch thích ứng `60..420 phút/tuần` bảo toàn mọi phần `__partN`, lưu vết mở gợi ý `L6` bền vững và khôi phục `MASTERED` qua bài biến thể độc lập trên **100% (`135/135`) bài học**.
- **15 Phòng thí nghiệm AI Labs (`/labs`)**, **Project Studio 10 Dự án (`/projects`)**, **50 Nguồn Tài liệu Chính thức HTTP 200 + Thư viện Tham khảo 542 bài (`/resources`)** và **Career Center 4 Vị trí (`/career`)**: FPT AI Engineer Intern, NVIDIA TAO Multi-Modal Intern, Qualcomm AI Research Residency và Practical Data Analyst Intern.

---

## Cài đặt & Chạy trên Máy Windows 11

### 1. Yêu cầu Phần mềm
- **Git** (Git for Windows)
- **Node.js `>= 22`** và `npm` (dùng `npm.cmd` trong PowerShell)
- **Python `3.11+` / `3.13.x`** (cài đặt sẵn trong PATH để tạo `.venv` cục bộ cho các bài ML/PyTorch và 10 dự án Python)
- **Kết nối Internet ở lần cài đặt đầu tiên** để tải gói npm, wheel Pyodide (`numpy`, `sqlite3`) có kiểm tra SHA-256 và font lúc build. Sau bước build, ứng dụng chạy `100%` cục bộ tại `http://127.0.0.1:3000`.

### 2. Clone Repository & Chuyển Nhánh Đang Phát triển (V3)

```powershell
git clone https://github.com/Vdbinh05/AI_Forge.git
cd AI_Forge
git checkout codex/ai-forge-workspace-ux
```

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

Mở **[http://127.0.0.1:3000](http://127.0.0.1:3000)** trên Chrome hoặc Edge. Từ lần mở sau, chạy `npm.cmd run start` hoặc mở đúp `start-ai-forge.bat`.

### 4. Khôi phục Môi trường Python Cục bộ (`.venv`) cho Phase 2–11, Track DA & 10 Dự án

Mọi script kiểm thử (`scripts/resolve-python.mjs`) tự động ưu tiên tìm `.venv\stabilization-projects\Scripts\python.exe` → `.venv\Scripts\python.exe` → `python` hệ thống (kèm kiểm chứng `python --version` thực tế, tránh shim Windows Store rỗng):

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install numpy pandas scikit-learn scipy matplotlib pillow fastapi pydantic httpx uvicorn faiss-cpu transformers

# Tùy chọn PyTorch (CPU hoặc CUDA 12.x cho GPU RTX 4060 8GB):
.\.venv\Scripts\python.exe -m pip install torch torchvision
# HOẶC bản CUDA 12.4 cho RTX 4060 8GB:
# .\.venv\Scripts\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124
```

Xem chi tiết tối ưu 16GB RAM, `num_workers=0`, AMP `fp16` và WSL2/Docker tại [WINDOWS_SETUP.md](WINDOWS_SETUP.md).

### 5. Sao lưu & Khôi phục Tiến độ Học tập Cá nhân

1. Trên **máy cũ**: mở `http://127.0.0.1:3000/settings` → bấm **Xuất JSON sao lưu**.
2. Trên **máy mới**: mở `http://127.0.0.1:3000/settings` → bấm **Nhập JSON sao lưu** (hỗ trợ rollback nguyên tử nếu tệp hỏng và cờ bảo vệ tiến độ mới hơn).

---

## Các Lệnh Kiểm định Chất lượng (Verification Commands)

| Lệnh PowerShell | Mục đích |
|---|---|
| `npm.cmd run audit:inventory` | Đếm trực tiếp từ loader & đối soát dữ liệu trên đĩa (`135` lessons, `460` exercises, `660` mutants, `135/135` variants, `0` orphans, `0 HUMAN_REVIEWED`) |
| `npm.cmd run sync:assets:check` | Xác minh SHA-256 của Pyodide (`numpy`, `sqlite3`), Monaco và thư viện tham khảo cục bộ |
| `npm.cmd run typecheck` | Kiểm tra kiểu TypeScript (`tsc --noEmit`) |
| `npm.cmd run lint` | Kiểm tra ESLint toàn bộ `src/` |
| `npm.cmd run validate:content` | Kiểm tra schema & đồ thị cho `135` bài học, `460` bài tập (`352` code `>=3` TC), `15` đề đánh giá, `165` thuật ngữ, `14` bài đọc, `10` dự án, `50` nguồn, lịch AI `22` tuần & DA `6` tuần `<= 420p` |
| `npm.cmd run verify:examples` | Chạy thực tế các ví dụ bài học, `352/352` bài code, `660/660` `negativeMutants` và `16/16` câu `CODE_DEBUG` qua `.venv` |
| `npm.cmd run verify:projects` | Chạy `63` `unittest` cho cả `10` dự án Python (`reference` PASS, `starter` FAIL) |
| `npm.cmd run verify:exercise -- <id> <file.py>` | Chấm bài cục bộ và xuất biên lai `AIFORGE-RECEIPT-V1` |
| `npm.cmd run verify:project -- <projectId>` | Chấm dự án từ thư mục `starter/` đã sửa và xuất biên lai `AIFORGE-PROJECT-RECEIPT-V1` |
| `npm.cmd run test:unit` | Chạy bộ kiểm thử đơn vị, hợp đồng FE-BE & tích hợp Vitest (`92` tests trên `15` tệp) |
| `npm.cmd run test:e2e` | Chạy Playwright Chromium E2E (`npx.cmd playwright install chromium` ở lần đầu) |
| `npm.cmd run verify:sources` | Kiểm tra HTTP `200` cho `50` liên kết nguồn chuẩn trong `SOURCE_CATALOG.json` |
| `npm.cmd run verify:cuda` | Kiểm chứng thực tế GPU RTX 4060 8GB, CUDA AMP `fp16` & ngân sách VRAM trên máy đích |
| `npm.cmd run verify:all` | Chạy toàn bộ cổng kiểm thử hợp nhất (`typecheck` → `test:e2e`) |

---

## Bảo mật, Giới hạn & Multi-AI Handoff

- **Thư mục `reference/upstream-aifs/`** là dữ liệu không tin cậy chỉ đọc — **tuyệt đối không thực thi** script/hook bên trong.
- Đọc [AGENTS.md](AGENTS.md) và [HANDOFF.md](HANDOFF.md) trước khi tiếp tục tích hợp FE hoặc chạy nghiệm thu trên máy đích.
- Xem đầy đủ giới hạn đã công bố (PyTorch CPU vs CUDA thật trên RTX 4060, WSL2/Docker AST-only khi chưa mở Docker, `0 HUMAN_REVIEWED`, kiến trúc local-first) tại [docs/v3/KNOWN_LIMITATIONS.md](docs/v3/KNOWN_LIMITATIONS.md).
