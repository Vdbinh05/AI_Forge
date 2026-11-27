export interface ErrorTranslation {
  errorType: string;
  hintVi: string;
}

const RULES: Array<{ pattern: RegExp; errorType: string; hintVi: string }> = [
  {
    pattern: /IndentationError/i,
    errorType: 'IndentationError',
    hintVi:
      'Lỗi thụt lề (IndentationError): Python không dùng dấu `{ }` như C++ mà dựa vào thụt đầu dòng 4 dấu cách nhất quán trong các khối `def`, `if`, `for`.',
  },
  {
    pattern: /SyntaxError/i,
    errorType: 'SyntaxError',
    hintVi:
      'Lỗi cú pháp (SyntaxError): Kiểm tra thiếu dấu hai chấm `:` cuối `if/for/def`, thiếu dấu ngoặc đóng `)`, hoặc dùng `&&`/`||` của C++ thay cho `and`/`or`.',
  },
  {
    pattern: /NameError:\s*name\s+'([^']+)'/i,
    errorType: 'NameError',
    hintVi:
      'Lỗi tên biến/hàm chưa định nghĩa (NameError): Kiểm tra lại chính tả, chữ hoa/thường, hoặc biến được tạo trong nhánh `if`/hàm khác phạm vi.',
  },
  {
    pattern: /TypeError/i,
    errorType: 'TypeError',
    hintVi:
      'Lỗi không khớp kiểu (TypeError): Python có Strong Typing nên không tự ghép `str` + `int` (`\"a\" + 1`), hoặc bạn đang gọi hàm sai số lượng tham số / dùng `None` như list.',
  },
  {
    pattern: /IndexError/i,
    errorType: 'IndexError',
    hintVi:
      'Lỗi vượt chỉ số danh sách (IndexError): Chỉ số hợp lệ của list có độ dài `n` nằm từ `0` đến `n - 1` (hoặc `-n` đến `-1`). Kiểm tra điều kiện biên hoặc list rỗng.',
  },
  {
    pattern: /KeyError/i,
    errorType: 'KeyError',
    hintVi:
      'Lỗi thiếu khóa trong dictionary (KeyError): Khóa chưa tồn tại trong `dict`. Hãy dùng `d.get(key, default)` hoặc kiểm tra `if key in d:` trước khi truy cập.',
  },
  {
    pattern: /ValueError/i,
    errorType: 'ValueError',
    hintVi:
      'Lỗi giá trị không hợp lệ (ValueError): Ví dụ ép kiểu `int(\"abc\")` hoặc giải nén (unpack) sai số lượng phần tử.',
  },
  {
    pattern: /ZeroDivisionError/i,
    errorType: 'ZeroDivisionError',
    hintVi:
      'Lỗi chia cho 0 (ZeroDivisionError): Cần kiểm tra `if n == 0:` (ví dụ danh sách rỗng khi tính trung bình) trước khi thực hiện phép chia `/` hoặc `//`.',
  },
  {
    pattern: /EOFError/i,
    errorType: 'EOFError',
    hintVi:
      'Lỗi hết dữ liệu đầu vào `input()` (EOFError): Code gọi `input()` nhiều lần hơn số dòng bạn nhập ở ô Stdin.',
  },
  {
    pattern: /AssertionError/i,
    errorType: 'AssertionError',
    hintVi:
      'Kết quả kiểm tra chưa khớp test case (`AssertionError`). Hãy tự kiểm tra 2 điểm: (1) Nếu hàm thao tác `list` hoặc `dict`, bạn có vô tình sửa trực tiếp bản gốc qua tham chiếu (aliasing) thay vì `.copy()` trước không? (2) Giá trị & kiểu trả về (`int` vs `float`, `None` vs `0`) ở các ca biên.',
  },
  {
    pattern: /bị chặn trong sandbox trình duyệt/i,
    errorType: 'SandboxImportError',
    hintVi:
      'Sandbox trình duyệt chặn các module truy cập DOM hoặc mạng (`js`, `pyodide`, `urllib`, `http`, `socket`). Hãy dùng thư viện chuẩn an toàn (`math`, `json`, `collections`, `re`, `sqlite3`, `numpy`) trong trình duyệt.',
  },
  {
    pattern: /ModuleNotFoundError/i,
    errorType: 'ModuleNotFoundError',
    hintVi:
      'Không tìm thấy thư viện trong Pyodide trình duyệt. Nếu đây là bài PyTorch/pandas/GPU, hãy chạy trong `.venv` cục bộ trên Windows 11 theo hướng dẫn trong bài.',
  },
];

export function translatePythonErrorToVi(tracebackOrError: string): ErrorTranslation | null {
  if (!tracebackOrError.trim()) return null;
  for (const rule of RULES) {
    if (rule.pattern.test(tracebackOrError)) {
      return {
        errorType: rule.errorType,
        hintVi: rule.hintVi,
      };
    }
  }
  return null;
}

export function capOutputText(
  text: string,
  maxBytes: number = 64 * 1024,
  maxLines: number = 500,
): { text: string; truncated: boolean } {
  const lines = text.split(/\r?\n/);
  let truncated = false;
  let joined = text;

  if (lines.length > maxLines) {
    joined = lines.slice(0, maxLines).join('\n');
    truncated = true;
  }

  const encoder = new TextEncoder();
  const encoded = encoder.encode(joined);
  if (encoded.byteLength > maxBytes) {
    const decoder = new TextDecoder('utf-8', { fatal: false });
    joined = decoder.decode(encoded.slice(0, maxBytes));
    truncated = true;
  }

  if (truncated) {
    joined += '\n... [Đầu ra đã bị cắt bớt do vượt ngưỡng 64KB / 500 dòng để bảo vệ trình duyệt]';
  }
  return { text: joined, truncated };
}
