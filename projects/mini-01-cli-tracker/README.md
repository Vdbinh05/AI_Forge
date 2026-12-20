# Mini-Project 1: CLI Quản lý Học tập & Chi tiêu (`mini-p01-cli-tracker`)

- **Phase**: Phase 1 — Phục hồi Python từ nền C++ (`phase-01`)
- **Thời lượng ước tính**: `75 phút`
- **Môi trường thực thi**: `PYODIDE_BROWSER` / Python 3.13 chuẩn (không cần cài thêm thư viện ngoài)
- **Kỹ năng rèn luyện**: `skill-py-structures`, `skill-py-functions-oop`, `skill-py-debug-test`

---

## 1. Mục tiêu bài toán (Problem Statement)

Bạn cần xây dựng một ứng dụng dòng lệnh (**CLI — Command Line Interface**, giao diện dòng lệnh) hoàn chỉnh bằng Python thuần (chỉ dùng thư viện chuẩn như `dataclasses`, `json`, `pathlib`, `argparse`) để theo dõi:
1. **Phiên học tập (`study`)**: số phút học từng tuần và từng chủ đề (để kiểm tra xem tổng số phút có vượt ngưỡng `420 phút/tuần` hay không).
2. **Khoản chi tiêu học tập (`expense`)**: sách, khóa học, phần cứng.

Khác với cách viết C++ gộp `cin`/`cout` vào chung hàm xử lý, bài này bắt buộc **tách biệt hoàn toàn**:
- **Lớp dữ liệu & logic thuần túy (`tracker.py`)**: dùng `@dataclass`, hàm thuần túy (`pure functions`), kiểm tra hợp lệ đầu vào (**Input Validation**, xác thực dữ liệu đầu vào) và ném ngoại lệ `ValueError` khi dữ liệu sai.
- **Tầng giao tiếp CLI & lưu trữ JSON (`cli.py`)**: dùng `argparse` và `pathlib.Path` + `json` để đọc/ghi tệp an toàn (`with open(...)` UTF-8).

---

## 2. Cấu trúc thư mục

```text
mini-01-cli-tracker/
├── README.md
├── starter/          # Khung code bài tập để bạn tự hoàn thiện
│   ├── __init__.py
│   ├── tracker.py
│   └── cli.py
├── reference/        # Lời giải chuẩn (chỉ xem sau khi đã tự viết và test)
│   ├── __init__.py
│   ├── tracker.py
│   └── cli.py
└── tests/
    └── test_project.py
```

---

## 3. Hướng dẫn chạy kiểm thử trên Windows 11 PowerShell

Mở PowerShell tại thư mục gốc repo `AI Forge` (chú ý dùng `;` thay cho `&&` nếu dùng PowerShell cũ):

```powershell
# 1. Chạy test trên bộ starter/ (mặc định sẽ FAIL tại các hàm khung chưa cài đặt)
node scripts/resolve-python.mjs -- -m unittest projects/mini-01-cli-tracker/tests/test_project.py -v

# 2. Khi muốn đối chiếu với lời giải reference/
$env:AIFORGE_TARGET="reference"; node scripts/resolve-python.mjs -- -m unittest projects/mini-01-cli-tracker/tests/test_project.py -v; Remove-Item Env:\AIFORGE_TARGET
```

Chạy thử CLI từ dòng lệnh (sau khi hoàn thiện `starter/` hoặc thử trên `reference/`):

```powershell
$env:PYTHONPATH="projects/mini-01-cli-tracker/reference"
node scripts/resolve-python.mjs -- -m cli --storage tmp_tracker.json add --kind study --category python --minutes 60 --note "On tap list va dict"
node scripts/resolve-python.mjs -- -m cli --storage tmp_tracker.json summary --week-ceiling 420
Remove-Item Env:\PYTHONPATH
```

---

## 4. Danh sách công việc cần hoàn thiện trong `starter/`

1. **`starter/tracker.py`**:
   - Hoàn thiện `TrackerEntry.validate()`: kiểm tra `kind` chỉ nhận `"study"` hoặc `"expense"`, `category` không rỗng, `date_iso` đúng định dạng `YYYY-MM-DD`, `minutes >= 0`, `amount_vnd >= 0`, với `"study"` thì `minutes > 0`.
   - Hoàn thiện `add_entry(entries, new_entry)`: **không sửa đổi trực tiếp** list `entries` đầu vào (tránh lỗi **aliasing** giữa C++ value semantics và Python reference binding!), trả về list mới.
   - Hoàn thiện `filter_entries(entries, kind=None, category=None)`: lọc không phân biệt hoa/thường cho `category`.
   - Hoàn thiện `summarize_entries(entries, weekly_budget_minutes=420)`: tính tổng số mục, tổng phút học, kiểm tra `within_weekly_budget` (`total_study_minutes <= weekly_budget_minutes`), tổng chi tiêu VND, và thống kê phút học theo từng `category`.
   - Hoàn thiện `save_entries(path, entries)` và `load_entries(path)`: xử lý sạch trường hợp tệp chưa tồn tại (trả về `[]`), tệp rỗng, hoặc JSON hỏng (ném `ValueError` rõ ràng).
2. **`starter/cli.py`**:
   - Hoàn thiện hàm `run_cli(argv)` dùng `argparse` hỗ trợ 3 lệnh con (`add`, `list`, `summary`).

---

## 5. Tiêu chí tự kiểm tra (Không phụ thuộc AI)

- Tự giải thích được bằng lời: vì sao `add_entry` tạo list mới thay vì `entries.append(...)`?
- Tự viết thêm 1 test edge-case cho trường hợp ngày không hợp lệ (ví dụ `"2026-13-45"`) hoặc tệp JSON bị hỏng cú pháp.
