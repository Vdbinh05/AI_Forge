# Mini-Project 2: Pipeline Làm sạch Dữ liệu & SQL (`mini-p02-data-cleaner`)

- **Phase**: Phase 2 — Nền tảng Kỹ thuật & Dữ liệu (`phase-02`)
- **Thời lượng ước tính**: `75 phút`
- **Môi trường thực thi**: `LOCAL_PYTHON_CPU` (Windows 11 PowerShell `.venv`, dùng thư viện chuẩn `csv`, `sqlite3`, `statistics` + kiểm chứng đối chiếu với `pandas`/`numpy` nếu đã cài)
- **Kỹ năng rèn luyện**: `skill-data-numpy-pandas`, `skill-sql-api`

---

## 1. Mục tiêu bài toán (Problem Statement)

Dữ liệu thô thu thập từ biểu mẫu hoặc cảm biến thường dính:
- Khoảng trắng thừa, chữ hoa/thường lộn xộn ở tên danh mục (`"  Computer Vision "`, `"computer vision"`).
- Bản ghi trùng lặp (`record_id` lặp lại).
- Giá trị thiếu (`""`, `"NA"`, `"null"`).
- Giá trị ngoại lai (**Outlier**, giá trị bất thường lệch quá xa phân phối, ví dụ thời lượng `9999` phút).
- Rủi ro **SQL Injection** nếu ghép chuỗi thẳng vào câu lệnh SQL.

Bạn sẽ xây dựng pipeline tái lập gồm 2 phần:
1. **`cleaner.py`**: chuẩn hóa bản ghi, khử trùng lặp có thứ tự xác định, tính **median** & **IQR** (`Q1`, `Q3`, `IQR = Q3 - Q1`) để điền khuyết và cắt ngưỡng ngoại lai (kèm cảnh báo **Anti-Leakage**: khi sang Phase 4 ML, `median` và ngưỡng `IQR` chỉ được fit trên tập `train`!).
2. **`sql_store.py`**: nạp bản ghi sạch vào `SQLite` bằng **Parameterized Query (`?`)** (tuyệt đối không dùng f-string!) và viết truy vấn `GROUP BY` tổng hợp thống kê theo danh mục.

---

## 2. Cấu trúc thư mục

```text
mini-02-data-cleaner/
├── README.md
├── requirements.txt
├── starter/
│   ├── __init__.py
│   ├── cleaner.py
│   └── sql_store.py
├── reference/
│   ├── __init__.py
│   ├── cleaner.py
│   └── sql_store.py
└── tests/
    └── test_project.py
```

---

## 3. Hướng dẫn chạy trên Windows 11 PowerShell

```powershell
# Chạy trên starter/ (mặc định sẽ FAIL tại các hàm khung chưa hoàn thiện)
node scripts/resolve-python.mjs -- -m unittest projects/mini-02-data-cleaner/tests/test_project.py -v

# Chạy đối chiếu reference/ bằng .venv (stdlib + sqlite3)
$env:AIFORGE_TARGET="reference"; node scripts/resolve-python.mjs -- -m unittest projects/mini-02-data-cleaner/tests/test_project.py -v; Remove-Item Env:\AIFORGE_TARGET

# Chạy đối chiếu reference/ bằng Python hệ thống (chạy thêm kiểm tra pandas nếu có)
$env:AIFORGE_TARGET="reference"; node scripts/resolve-python.mjs -- -m unittest projects/mini-02-data-cleaner/tests/test_project.py -v; Remove-Item Env:\AIFORGE_TARGET
```

---

## 4. Danh sách phần việc cần hoàn thiện trong `starter/`

1. **`starter/cleaner.py`**:
   - `parse_optional_float(raw)`: chuyển `"NA"`, `"null"`, `""`, `None` thành `None`; parse số hợp lệ thành `float` (báo `ValueError` nếu là chuỗi rác không phải số).
   - `deduplicate_rows(rows, key="record_id")`: loại bản ghi trùng `record_id`, giữ lại bản ghi đầu tiên theo thứ tự gốc.
   - `fit_numeric_stats(rows)` & `clean_records(raw_rows, fitted_stats=None)`: chuẩn hóa `category` (`strip().lower()`), điền thiếu bằng `median` và kẹp ngoại lai trong `[Q1 - 1.5*IQR, Q3 + 1.5*IQR]`. Lưu ý trả về cả `clean_rows` và `stats` để tái dùng cho tập khác (tránh **Data Leakage**!).
2. **`starter/sql_store.py`**:
   - `init_schema(conn)`: tạo bảng `study_records` với khóa chính `record_id`.
   - `insert_records(conn, records)`: dùng `executemany` với placeholder `?` (`UPSERT` hoặc `INSERT OR REPLACE`).
   - `query_category_stats(conn, min_score=0.0)`: dùng parameterized SQL (`WHERE score >= ?`) và `GROUP BY category`.
   - `summarize_with_pandas(records)` (tùy chọn nếu có `pandas`): tổng hợp bảng đối chiếu nhanh bằng DataFrame.
