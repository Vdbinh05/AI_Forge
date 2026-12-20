import { stripPythonStringsAndComments } from './pyodideHarness';

export interface ErrorTranslation {
  errorType: string;
  hintVi: string;
}

const DEFAULT_TRUNCATION_NOTICE =
  '\n... [Đầu ra đã bị cắt bớt do vượt ngưỡng 64KB / 500 dòng để bảo vệ trình duyệt]';

function detectCppHabitNotes(sourceCode?: string): string[] {
  if (!sourceCode || !sourceCode.trim()) return [];
  const stripped = stripPythonStringsAndComments(sourceCode);
  const notes: string[] = [];

  if (/\belse\s+if\b/.test(stripped)) {
    notes.push('Phát hiện `else if` kiểu C++: trong Python hãy viết gọn thành `elif dieu_kien:`.');
  }
  if (/&&|\|\|/.test(stripped)) {
    notes.push('Phát hiện toán tử logic `&&` / `||` kiểu C++: trong Python hãy thay bằng từ khóa `and` và `or`.');
  }
  if (/(^|[\s([,:])!(?!=)\s*[A-Za-z0-9_(\[]/m.test(stripped)) {
    notes.push('Phát hiện toán tử phủ định `!` kiểu C++: trong Python hãy dùng `not bieu_thuc` (chỉ so sánh khác `!=` mới dùng dấu `!`).');
  }
  if (/[A-Za-z0-9_]\s*(\+\+|--)|(\+\+|--)\s*[A-Za-z_]/m.test(stripped)) {
    notes.push('Phát hiện `++` / `--` kiểu C++: Python không có toán tử tăng/giảm 1 ngôi (`++x` chỉ là hai dấu cộng!). Hãy viết `x += 1` hoặc `x -= 1`.');
  }
  if (/(?:^|\n)\s*(?:def|class|if|elif|else|for|while|try|except|finally|with)\b[^:\n]*\{/m.test(stripped)) {
    notes.push('Phát hiện dấu ngoặc nhọn `{ ... }` mở khối lệnh kiểu C++: Python dùng dấu hai chấm `:` ở cuối dòng tiêu đề và thụt lề 4 dấu cách cho phần thân.');
  }
  if (/\(\s*(?:int|float|double|bool|str|string)\s*\)\s*[A-Za-z0-9_(]/.test(stripped)) {
    notes.push('Phát hiện ép kiểu `(type)x` kiểu C/C++: trong Python hãy gọi hàm chuyển kiểu `int(x)`, `float(x)`, `str(x)`, `bool(x)`.');
  }
  const hasTernaryLine = stripped.split(/\r?\n/).some((line) => {
    const t = line.trim();
    if (!t || /^(?:def|class|if|elif|else|for|while|try|except|finally|with)\b/.test(t)) return false;
    return /\?\s*[^:\n]+\s*:/.test(t);
  });
  if (hasTernaryLine) {
    notes.push('Phát hiện toán tử 3 ngôi `dieu_kien ? a : b` kiểu C++: cú pháp Python là `gia_tri_dung if dieu_kien else gia_tri_sai`.');
  }
  if (/=\s*[A-Za-z_][A-Za-z0-9_.]*\.(?:sort|append|extend|reverse)\s*\(/.test(stripped)) {
    notes.push(
      'Phát hiện gán kết quả `.sort()` / `.append()` / `.extend()` / `.reverse()` vào biến: các phương thức này sửa list tại chỗ (in-place) và trả về `None`! Hãy dùng `sorted(ds)` để nhận list mới, hoặc gọi phương thức trên một dòng riêng.',
    );
  }
  const missingColonHeader = stripped.split(/\r?\n/).find((line) => {
    const t = line.trim();
    if (!t || t.endsWith(':') || t.endsWith('\\') || t.endsWith(',')) return false;
    return /^(?:else|try|finally)\s*$/.test(t) || /^(?:def|class|if|elif|for|while|except|with)\b.+[^:,(]$/.test(t);
  });
  if (missingColonHeader) {
    notes.push('Kiểm tra xem dòng tiêu đề `def` / `if` / `elif` / `else` / `for` / `while` / `try` đã có dấu hai chấm `:` ở cuối dòng chưa.');
  }

  return notes;
}

const RULES: Array<{ pattern: RegExp; errorType: string; hintVi: string }> = [
  {
    pattern: /OutputLimitError|MemoryError/i,
    errorType: 'OutputLimitError',
    hintVi:
      'Lỗi vượt giới hạn bộ nhớ hoặc đầu ra (OutputLimitError / MemoryError): Chương trình in quá nhiều dữ liệu hoặc cấp phát cấu trúc quá lớn trong trình duyệt. Hãy kiểm tra điều kiện thoát vòng lặp `while` và tránh `print()` bên trong vòng lặp lớn.',
  },
  {
    pattern: /IndentationError/i,
    errorType: 'IndentationError',
    hintVi:
      'Lỗi thụt lề (IndentationError): Python không dùng dấu `{ }` như C++ mà dựa vào thụt đầu dòng 4 dấu cách nhất quán sau dòng có dấu `:`.',
  },
  {
    pattern: /SyntaxError/i,
    errorType: 'SyntaxError',
    hintVi:
      'Lỗi cú pháp (SyntaxError): Kiểm tra thiếu dấu hai chấm `:` cuối `if/elif/else/for/while/def`, ngoặc chưa đóng hết, hoặc dùng cú pháp C++ (`else if`, `&&`, `||`, `? :`, `i++`).',
  },
  {
    pattern: /UnboundLocalError/i,
    errorType: 'UnboundLocalError',
    hintVi:
      'Lỗi biến cục bộ dùng trước khi gán (UnboundLocalError): Khi bạn gán `x = ...` bên trong hàm, Python coi `x` là biến cục bộ mới (quy tắc LEGB) chứ không tự sửa biến ngoài như C++. Nếu hàm lồng nhau cần cập nhật biến hàm bao ngoài, hãy khai báo `nonlocal x`.',
  },
  {
    pattern: /NameError:\s*name\s+'([^']+)'/i,
    errorType: 'NameError',
    hintVi:
      'Lỗi tên biến/hàm chưa định nghĩa (NameError): Kiểm tra chính tả, phân biệt chữ hoa/thường (`True`/`False`/`None` viết hoa chữ đầu, khác `true`/`false`/`nullptr` của C++), hoặc quên `import` thư viện.',
  },
  {
    pattern: /AttributeError/i,
    errorType: 'AttributeError',
    hintVi:
      'Lỗi thuộc tính/phương thức không tồn tại (AttributeError): Nếu thông báo nhắc tới `NoneType`, rất có thể hàm thiếu lệnh `return` (mặc định trả về `None`) hoặc bạn vừa gán `x = ds.sort()` / `ds.append(...)`.',
  },
  {
    pattern: /TypeError/i,
    errorType: 'TypeError',
    hintVi:
      'Lỗi không khớp kiểu (TypeError): Python có Strong Typing nên không tự ghép `str` + `int` (`"a" + 1`), hoặc bạn đang gọi hàm sai số tham số / thao tác trên giá trị `None` (do quên `return` hoặc gán kết quả `.sort()`/`.append()`).',
  },
  {
    pattern: /IndexError/i,
    errorType: 'IndexError',
    hintVi:
      'Lỗi vượt chỉ số danh sách (IndexError): Chỉ số hợp lệ của list độ dài `n` nằm từ `0` đến `n - 1` (hoặc `-n` đến `-1`). Khác C++ (vượt biên gây UB âm thầm), Python dừng ngay để bảo vệ bộ nhớ — hãy kiểm tra điều kiện biên hoặc list rỗng.',
  },
  {
    pattern: /KeyError/i,
    errorType: 'KeyError',
    hintVi:
      'Lỗi thiếu khóa trong dictionary (KeyError): Khác `std::map[k]` của C++ (tự chèn giá trị mặc định!), `d[k]` trong Python ném `KeyError` nếu khóa chưa có. Hãy dùng `d.get(k, mac_dinh)` hoặc `if k in d:`.',
  },
  {
    pattern: /ValueError/i,
    errorType: 'ValueError',
    hintVi:
      'Lỗi giá trị không hợp lệ (ValueError): Ví dụ ép kiểu `int("abc")`, giải nén (tuple unpacking) lệch số phần tử, hoặc tham số nằm ngoài miền hợp lệ.',
  },
  {
    pattern: /ZeroDivisionError/i,
    errorType: 'ZeroDivisionError',
    hintVi:
      'Lỗi chia cho 0 (ZeroDivisionError): Hãy kiểm tra mẫu số `if n == 0:` (ví dụ danh sách rỗng hoặc tổng `tp + fp == 0` khi tính Precision/Recall) trước khi chia `/` hoặc `//`.',
  },
  {
    pattern: /EOFError/i,
    errorType: 'EOFError',
    hintVi:
      'Lỗi hết dữ liệu đầu vào `input()` (EOFError): Code gọi `input()` nhiều lần hơn số dòng dữ liệu hiện có trong ô Stdin.',
  },
  {
    pattern: /AssertionError/i,
    errorType: 'AssertionError',
    hintVi:
      'Kết quả chưa khớp ca kiểm thử (`AssertionError`). Hãy đối chiếu giá trị nhận được vs kỳ vọng ở bảng kết quả và kiểm tra: (1) Hàm đã `return` kết quả thay vì chỉ `print()` chưa? (2) Có vô tình sửa trực tiếp `list`/`dict` gốc qua tham chiếu (aliasing) thay vì `.copy()`/`deepcopy()` không? (3) Đã xử lý đúng ca biên (rỗng, 0, số âm, `int` vs `float`) chưa?',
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
      'Không tìm thấy thư viện trong Pyodide trình duyệt. Nếu đây là bài PyTorch/scikit-learn/GPU, hãy chạy trong `.venv` cục bộ trên Windows 11 theo lệnh hướng dẫn.',
  },
];

export function translatePythonErrorToVi(
  tracebackOrError: string,
  sourceCode?: string,
): ErrorTranslation | null {
  if (!tracebackOrError.trim()) return null;

  const lineMatch =
    tracebackOrError.match(/File "<learner_code\.py>", line (\d+)/i) ??
    tracebackOrError.match(/tại dòng (\d+)/i);
  const linePrefix = lineMatch ? `[Dòng ${lineMatch[1]}] ` : '';
  const cppNotes = detectCppHabitNotes(sourceCode);

  for (const rule of RULES) {
    if (rule.pattern.test(tracebackOrError)) {
      let baseHint = rule.hintVi;
      if (rule.errorType === 'NameError') {
        const missingSym = tracebackOrError.match(/NameError:\s*name\s+'([^']+)'/i)?.[1];
        if (missingSym === 'true' || missingSym === 'false') {
          baseHint = `Trong Python, hằng logic phải viết hoa chữ cái đầu là \`${missingSym === 'true' ? 'True' : 'False'}\` (khác \`${missingSym}\` của C++).`;
        } else if (missingSym === 'null' || missingSym === 'nullptr' || missingSym === 'NULL') {
          baseHint = `Python dùng từ khóa \`None\` thay cho \`${missingSym}\` của C/C++.`;
        }
      }
      const extra = cppNotes.length > 0 ? ` Gợi ý đối chiếu C++ -> Python: ${cppNotes.join(' ')}` : '';
      return {
        errorType: rule.errorType,
        hintVi: `${linePrefix}${baseHint}${extra}`,
      };
    }
  }

  if (cppNotes.length > 0) {
    return {
      errorType: 'PythonDiagnostic',
      hintVi: `${linePrefix}${cppNotes.join(' ')}`,
    };
  }

  return null;
}

/**
 * Bounds arbitrary output in O(maxBytes) time and O(maxBytes) memory without splitting or
 * UTF-8 encoding multi-megabyte strings, and never slices through the middle of a multi-byte
 * UTF-8 codepoint (zero U+FFFD mojibake on Vietnamese text).
 */
export function capOutputText(
  text: string,
  maxBytes: number = 64 * 1024,
  maxLines: number = 500,
): { text: string; truncated: boolean } {
  if (!text) return { text: '', truncated: false };
  const safeMaxBytes = Math.max(0, Math.floor(maxBytes));
  const safeMaxLines = Math.max(1, Math.floor(maxLines));

  let truncated = false;
  let work = text;

  // Every UTF-16 code unit encodes to >= 1 UTF-8 byte (1..3 BMP, 4 bytes per 2-unit surrogate pair).
  // Pre-slicing to safeMaxBytes UTF-16 units bounds subsequent scanning/encoding in O(1) memory.
  if (work.length > safeMaxBytes) {
    let cut = safeMaxBytes;
    if (cut > 0) {
      const code = work.charCodeAt(cut - 1);
      if (code >= 0xd800 && code <= 0xdbff) {
        cut -= 1;
      }
    }
    work = work.slice(0, cut);
    truncated = true;
  }

  // Scan at most safeMaxLines newline boundaries without allocating a full split() array.
  let lineCount = 1;
  let searchFrom = 0;
  while (searchFrom < work.length) {
    const nlIdx = work.indexOf('\n', searchFrom);
    if (nlIdx === -1) break;
    if (lineCount >= safeMaxLines) {
      const lineCut = nlIdx > 0 && work.charCodeAt(nlIdx - 1) === 0x0d ? nlIdx - 1 : nlIdx;
      work = work.slice(0, lineCut).replace(/\r\n/g, '\n');
      truncated = true;
      break;
    }
    lineCount += 1;
    searchFrom = nlIdx + 1;
  }

  const encoder = new TextEncoder();
  const encoded = encoder.encode(work);
  if (encoded.byteLength > safeMaxBytes) {
    let end = safeMaxBytes;
    // If `end` lands on a UTF-8 continuation byte (10xxxxxx), step back to the codepoint start
    // so TextDecoder never emits U+FFFD replacement characters on Vietnamese text.
    if (end < encoded.byteLength && (encoded[end]! & 0b1100_0000) === 0b1000_0000) {
      while (end > 0 && (encoded[end]! & 0b1100_0000) === 0b1000_0000) {
        end -= 1;
      }
    }
    const decoder = new TextDecoder('utf-8', { fatal: false });
    work = decoder.decode(encoded.subarray(0, end));
    truncated = true;
  }

  if (truncated) {
    work += DEFAULT_TRUNCATION_NOTICE;
  }
  return { text: work, truncated };
}
