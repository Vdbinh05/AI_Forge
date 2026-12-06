# HỒ SƠ ĐIỀU TRA SÂU & PHẢN CHỨNG ĐỐI KHÁNG BOOST (`BOOST_DEEP_INVESTIGATION.md`) — AI FORGE V3

> **Tuyên bố Minh bạch Bắt buộc**: Hồ sơ điều tra nguyên nhân gốc, phản chứng đối kháng và kiểm chứng thực nghiệm này được thực hiện bởi cơ chế suy luận sâu `/boost` (`Step 3a DeepInvestigator: 56538c72-4855-4f42-b688-02ff9ff29881` kết hợp `Step 3b DeepCoder: 987b6471-17c1-4b7a-806c-3b42d0bafc07` — mô phỏng AI độc lập, `0 HUMAN_REVIEWED`, trạng thái nghiệm thu con người Gate F giữ nguyên `PENDING_HUMAN_ACCEPTANCE`).

- **Workspace & Nhánh**: `e:\AI_Forge` · branch `codex/ai-forge-workspace-ux` · base `HEAD 185ee89a8b08ab7ff90cf210303f3a865172f3df`
- **Phương pháp luận Boost (Mục 3.5 Protocol)**: Mỗi hạng mục đều tuân thủ nghiêm ngặt 7 bước: *(1) Xác định vấn đề thực chứng → (2) Phân tích nguyên nhân gốc → (3) Giả thuyết cạnh tranh → (4) Tìm phản chứng / trường hợp gãy → (5) Kiểm tra bằng code, toán học hoặc nguồn học thuật → (6) Bản sửa phẫu thuật tối thiểu → (7) Kiểm chứng độc lập tự động (Unit + CLI + Chromium E2E)*.

---

## Tổng quan 6 Cụm Vấn đề Thực chứng Được Phát hiện & Khắc phục Tận gốc

| Mã Boost | Mức độ | Hạng mục điều tra sâu | Trạng thái trước Boost | Kết quả sau Boost (`VERIFIED`) |
|---|---|---|---|---|
| **`BOOST-NEW-01`** | **HIGH / P0** | Lỗi `ModuleNotFoundError: No module named 'sqlite3'` tại câu bắt buộc `assess-p02-mastery#p02-q6` (chặn `101/148` nút hạ nguồn) & `import numpy` trên `/playground` | `p02-q6` thất bại `0/3` trên Chromium thật vì thiếu `requiredPackages`; `/playground` crash trên preset mặc định | Suy diễn gói nhận biết chuỗi/chú thích `inferPyodidePackages` + AST merge trong Worker + `"requiredPackages": ["sqlite3"]` + preset NumPy; **`p02-q6` đạt `3/3` & `/playground` chạy mượt trên Chromium** |
| **`BOOST-NEW-02` & `BOOST-STRUCT-01a/b`** | **HIGH** | Lỗ hổng `from unittest.mock import ANY`, `_SmartChameleon`/`_StatefulChameleon`, giả mạo `__module__`, `compile(..., 'fake.py')` và nhiễm bẩn trạng thái Worker liên lượt chạy | `ANY` vượt `57/177` bài trình duyệt + `5/15` cổng `CODE_DEBUG` + `60/219` bài CLI; `_SmartChameleon` vượt `62/219` bài; ghi đè `re.search`/`np.seterr`/`torch.set_grad_enabled` làm hỏng lượt chạy sau | Chặn `unittest.mock` theo ngữ cảnh khung gọi + kiểm tra MRO `co_filename` + 4 phép thử hành vi (sentinel kép, cặp hằng `int`/`str`, hiệu số `0`, phản xạ/phi tất định) + ghim `_PINNED_SPECS`; **`0/219` vượt rào, `219/219` lời giải chuẩn PASS** |
| **`BOOST-STRUCT-01c`** | **MEDIUM** | 6 bài tập lập trình 2-test-case còn lại chỉ bắt `ValueError` hoặc trả `{}` ở `tc-2` | Hàm trả hằng số / vẽ ảnh PNG rỗng / quên `sorted()` / dùng `>` thay vì `>=` vượt `2/2` (`100%`) | Bổ sung `tc-3` (`HIDDEN`, gồm giải mã điểm ảnh `mpimg.imread` cho `p02-07`) + 6 `negativeMutants` mới (giữ nguyên `titleVi`); nâng tổng mutant bị diệt lên **`348/348`** |
| **`BOOST-NEW-03` & `BOOST-STRUCT-01d`** | **MEDIUM-HIGH** | Lách `validateRubricSelfReview` bằng cách chép nguyên văn `rubricChecklistVi`, đệm từ vô nghĩa (`xyz abc`) hoặc 1 từ tiếng Việt chung | Chép nguyên văn `rubricChecklistVi` mở ngay bên dưới khung nhập đạt `Đúng` trên các cổng tiếng Việt | Chặn bản chép nguyên văn/từng ý `rubricChecklistVi`, đòi `>= 2` từ tổng hợp riêng ngoài `prompt ∪ checklist`, lọc `FILLER_NONSENSE_TOKENS` (bảo toàn `alpha..epsilon, def`), siết cụm `size >= 4` & mở rộng phủ định ngộ nhận trên đủ 12 cổng tiếng Việt |
| **`BOOST-STRUCT-01e`** | **MEDIUM** | Thực nghiệm `run_ablation.py` ở chế độ sạch tách lớp `~14σ` có `std = 0.0` và `quantization_effect = 0.0` | Chưa có chế độ kiểm chứng nơi INT8 per-tensor suy giảm thực tế so với FP32 | Bổ sung `run_boundary_noise_stress_ablation` (`boundary_noise_stress_2x2`) theo **Nagel et al., ICCV 2019** (gộp BatchNorm gây lệch thang kênh): FP32 bất biến tới `8.88e-16`, `std > 0` và `quantization_effect_spatial_acc = -0.2156`, tương thích ngược 100% |
| **`BOOST-NEW-04` & `BOOST-MINOR-01`** | **MEDIUM / LOW** | Bỏ qua ngầm kiểm thử PyTorch ở `m6-aud-remediation.test.ts` & sai số làm tròn trung gian ở `computeScaledDotProductAttention` / `solveLinearSystem` | `detectPythonWithTorch()` gọi `'python'` hệ thống thay vì `.venv`, âm thầm bỏ qua `ex-p05-01-debug-zero-grad`; Softmax làm tròn 4 chữ số trước khi nhân `V` | Ưu tiên `.venv\Scripts\python.exe` qua `resolve-python.mjs` (ép kiểm chứng `torch` thật), nhân `V` bằng trọng số Softmax chưa làm tròn, chắn `K = []`/`[[]]` và giữ dấu đường chéo âm sát `0` |

---

## Chi tiết Điều tra 7 Bước Theo Chuẩn Mục 3.5

### 1. `BOOST-NEW-01` — Gãy `ModuleNotFoundError: No module named 'sqlite3'` tại `assess-p02-mastery#p02-q6` & `/playground`
1. **Xác định vấn đề**: Trong `content/assessments/ASSESSMENTS.json`, câu `CODE_DEBUG` bắt buộc `p02-q6` (*Cổng Mastery Phase 2*) viết `import sqlite3` bên trong `testCases` (`p02-s1..s3`), còn `starterCode`/`referenceSolution` chỉ nhận đối tượng `conn`. Khi học viên bấm `Chạy & Kiểm tra Test Case` trên trình duyệt thật, `AssessmentRunnerClient.tsx` không truyền `requiredPackages`, khiến Pyodide chưa tải wheel `sqlite3` và ném `ModuleNotFoundError` ở cả 3 test case — khóa cứng cổng Phase 2 và chặn `101/148` nút học tập phía sau. Tương tự, gõ `import numpy as np` ở `/playground` dưới preset mặc định (`packages: []`) cũng báo thiếu module.
2. **Nguyên nhân gốc**: `AssessmentQuestionSchema` (`src/types/domain.ts`) chưa có trường `requiredPackages`; `AssessmentRunnerClient.tsx` và `onboarding/page.tsx` gọi `pyodideClient.run()` thiếu `requiredPackages`; đồng thời `pyodideClient.ts` và `pyodide.worker.ts` chưa tự phát hiện các gói hợp lệ trong `pyodidePackages.json` (`["numpy", "sqlite3"]`) xuất hiện ở `code` hoặc `testCases`.
3. **Giả thuyết cạnh tranh**:
   - *H1*: Dùng regex đơn giản `/\bimport\s+(\w+)/g` trên chuỗi thô.
   - *H2*: Kết hợp bộ tách chuỗi/chú thích Python tất định `inferPyodidePackages` ở tầng JS với phân tích cây cú pháp `ast.parse` ngay trong `pyodide.worker.ts` trước khi gọi `loadLearnerPackages`, đồng thời khai báo tường minh `"requiredPackages": ["sqlite3"]` cho `p02-q6`.
4. **Tìm phản chứng**:
   - *Phản chứng bác bỏ H1*: Regex thô bị lừa bởi `# import numpy`, chuỗi `"import sqlite3"`, docstring `"""from numpy import array"""`, hoặc bỏ sót câu lệnh ghép `import math, sqlite3 as sq` và `if cond: import sqlite3; c = ...`. Ngoài ra nếu `pyodide.worker.ts` import ngược `pyodideClient.ts` sẽ tạo vòng lặp phụ thuộc (circular dependency) với `new Worker(new URL('../../workers/pyodide.worker.ts', import.meta.url))`.
   - *Phản chứng biên*: Nếu học viên gõ dở chuỗi chưa đóng dấu nháy trong `code`, việc nối `code + "\n" + testCode` sẽ nuốt mất `import sqlite3` trong `testCases`; đồng thời trên Python 3.12+/3.13 (PEP 701 trong Pyodide), f-string lồng cùng loại dấu nháy như `print(f"val={d[\"a#b\"]}"); import sqlite3` sẽ làm bộ tách chuỗi ngây thơ đóng chuỗi sớm và hiểu nhầm `#` thành chú thích nuốt mất `; import sqlite3` phía sau! Do đó từng đoạn (`code` và từng `tc.testCode`) bắt buộc phải được tách chuỗi/chú thích độc lập kèm ngăn xếp độ sâu `{...}` cho f-string (`f`/`rf`/`fr`).
5. **Bản sửa đã triển khai**:
   - Cài đặt `stripPythonStringsAndComments` và `inferPyodidePackages` tại `src/lib/code-runner/pyodideHarness.ts` (không phụ thuộc vòng), tái xuất tại `src/lib/code-runner/pyodideClient.ts`, và bổ sung `detectRequiredPackages` dùng `ast.walk` trong `src/workers/pyodide.worker.ts`.
   - Bổ sung `requiredPackages` vào `src/types/domain.ts`, `src/lib/content/curriculum.ts`, `src/components/AssessmentRunnerClient.tsx`, `src/app/onboarding/page.tsx`, `"requiredPackages": ["sqlite3"]` cho `p02-q6` trong `content/assessments/ASSESSMENTS.json`, và thêm preset `NumPy Vector & Cosine` tại `src/app/playground/page.tsx`.
6. **Kiểm chứng độc lập**: Unit test `BOOST-NEW-01` trong `tests/unit/adversarial-integrity.test.ts` và E2E Chromium thật `tests/e2e/boost-regressions.spec.ts` xác nhận `p02-q6` đạt `3/3 test cases` và `/playground` tải `numpy` tự động ngay ở preset mặc định.

---

### 2. `BOOST-NEW-02` & `BOOST-STRUCT-01a/b` — Chặn `unittest.mock.ANY`, Chameleon Đa hình/Phi tất định & Nhiễm bẩn Worker
1. **Xác định vấn đề**:
   - Trong Pyodide trình duyệt (`asyncio` nạp sẵn trong `sys.modules`), `from unittest.mock import ANY` vượt qua `57/177` bài tập trình duyệt + `5/15` câu `CODE_DEBUG` cổng kiểm tra (và `60/219` bài trong `scripts/verify-exercise/verify.mjs`).
   - Đối tượng `_SmartChameleon` (`def __eq__(self, o): return type(o) is not object`, `__sub__ = 0.0`, kèm giả mạo `__module__ = 'numpy'`) và `_StatefulChameleon` (đếm số lần gọi + `compile(..., 'math.py', 'exec')`) vượt qua `62/219` bài tập.
   - Đột biến trạng thái toàn cục (`re.search = None`, `sqlite3.connect = None`, `np.seterr(all='raise')`, `torch.set_grad_enabled(False)`, `torch.set_default_dtype(torch.float64)`) làm hỏng các lượt chấm kế tiếp trên cùng Worker.
2. **Nguyên nhân gốc**: `unittest.mock` chưa nằm trong danh sách chặn của trình nạp module; bộ chấm thực thi cùng không gian tiến trình Python mà chưa kiểm định nguồn gốc `co_filename` của các dunder so sánh/số học trên chuỗi kế thừa MRO cũng như tính nhất quán toán học của giá trị trả về; trạng thái toàn cục của `numpy`/`torch` và các hàm lõi trong `re`/`sqlite3`/`numpy` chưa được khôi phục trong `finally:`.
3. **Giả thuyết cạnh tranh & 4 Phản chứng Kỹ thuật Quan trọng Phát hiện Thực nghiệm**:
   - *Phản chứng 1 (`<test_*>` dùng `unittest.mock.patch`)*: Quét toàn bộ `219` bài tập phát hiện **8 bài tập chính thống** (`ex-p03-06-coldstart-cov-matrix` trên Pyodide và 7 bài PyTorch Phase 5–6) sử dụng `from unittest.mock import patch` ngay bên trong `<test_tc-2>`/`<test_tc-3>`! Ngoài ra `torch/__init__.py` nội bộ cũng nạp `unittest.mock` khi khởi tạo lần đầu, và trên Python 3.13 desktop `unittest/mock.py` nạp `asyncio -> socket/ssl`. Nếu chặn mù `unittest.mock` mọi lúc, cả 8 bài tập trên và toàn bộ `import torch` sẽ vỡ!
     → **Giải pháp chính xác**: Hàm `_is_learner_import_context()` duyệt khung ngăn xếp `sys._getframe()`, bỏ qua khung nội bộ harness/`importlib`/`<frozen>` và kiểm tra **khung gọi thực tế đầu tiên**: nếu là `<test_*>` hoặc tệp thư viện cài đặt trên đĩa (`torch`, `pandas`, ...) thì cho phép; nếu bắt đầu bằng `<` khác `<test_*>` (`<learner_code.py>`, `<learner_solution.py>`, `<learner_dynamic>`, `<training_candidate>`, `<string>`, `<eval>`) thì chặn ngay bằng `ImportError`! Sau mỗi `tc`, dọn sạch `unittest.mock*` khỏi `sys.modules`.
   - *Phản chứng 2 (Đệ quy vô hạn `numpy.__getattr__` khi chụp `_PINNED_SPECS` giữa lúc import)*: Khi `numpy/__init__.py` đang chạy dở (`__spec__._initializing == True`), việc gọi `hasattr(numpy, 'linalg')` bên trong `_safe_import` của module con kích hoạt `numpy.__getattr__ -> import warnings -> _safe_import`, gây `RecursionError`!
     → **Giải pháp chính xác**: Chỉ chụp thuộc tính bằng `object.__getattribute__(canon, "__dict__").get(attr)` khi `import_depth == 0` và `not getattr(spec, "_initializing", False)`. Tuyệt đối không xóa mù các mục `sys.modules` có `__spec__ is None` và không ghim `torch.manual_seed`.
   - *Phản chứng 3 (`@dataclass`, `pydantic.BaseModel`, và `NaN`)*: `ex-p01-14-variant-exp-dataclass` sinh `__eq__` với `co_filename == "<string>"`; `ex-p08-06-coldstart-fastapi-app` kế thừa `pydantic.BaseModel`; giá trị vô hướng `NaN` có `nan == nan` là `False`.
     → **Giải pháp chính xác**: Cho phép `<string>` duy nhất trên các dunder so sánh (`__eq__..__ge__`) khi `dataclasses.is_dataclass(cls)` hoặc kế thừa `pydantic` và không tham chiếu `_getframe`/`sys` trong `co_names`, chặn mọi `<learner*` (bọc cả `builtins.compile`, `builtins.exec` và `builtins.eval` từ ngữ cảnh học viên để mọi `exec("...")` sinh mã mang `co_filename == "<learner_dynamic>"`), đệ quy kiểm tra `co_filename` trên cả descriptor (`__get__`)/callable (`__call__`)/`weakref.proxy` (`__class__`), bọc cả `functools.partial`/callable object/generator `yield`/phương thức lớp giả mạo `__module__`, và miễn trừ `math.isnan(float(val))` ở phép thử phản xạ `val == val`.
   - *Phản chứng 4 (Ngân sách độ phức tạp `< 0.20s` của `ex-dsa-05-fill-bsearch`, ngăn xếp đệ quy sâu & giới hạn 32KB `CreateProcessW` trên Windows)*: `ex-dsa-05-fill-bsearch` gọi hàm `1.000` lần với mảng `N = 20.000` phần tử; ngoài ra truyền trực tiếp `pyDriver` lớn qua đối số `-c` trên Windows chạm trần `32.767` ký tự (`ENAMETOOLONG`).
     → **Giải pháp chính xác**: Bọc bằng `functools.update_wrapper` với chốt `call_depth == 0` tạm trả tên hàm toàn cục về hàm gốc trong suốt lời gọi đệ quy (**`0` khung ngăn xếp phụ**, kiểm chứng `rec(650) == 650`), thoát tức thì $O(1)$ cho kiểu nguyên thủy C (`int, float, str, bytes, bool, None, complex`), giới hạn kiểm tra mẫu tối đa `64` phần tử trên container, và truyền `pyDriver` qua JSON `stdin` với bootstrap `-c` 105 byte trong `scripts/verify-exercise/verify.mjs`.
4. **Kiểm chứng độc lập**: Thực thi thực tế trên `.venv\Scripts\python.exe` xác nhận **`177/177` bài Pyodide PASS**, **`219/219` bài tập lập trình PASS**, **`15/15` câu `CODE_DEBUG` PASS**, **`0/219` vượt rào** trước toàn bộ 12 biến thể tấn công (`ANY`, `from unittest import mock`, `importlib.import_module`, `spec_from_file_location("unittest/mock.py")`, `_SmartChameleon`, `_StatefulChameleon`, `functools.partial`, callable `__call__`, `@dataclass` + `exec` frame-aware, custom `__get__` descriptor, `weakref.proxy`, generator `yield`, và giả mạo `cls.__module__`), đồng thời khôi phục sạch `re.search`, `random.randint`, `sqlite3.connect`, `np.allclose`, `np.linalg.norm`, `pd.DataFrame.equals`, `np.geterr()`, `torch.is_grad_enabled()`, `torch.get_default_dtype()`.

---

### 3. `BOOST-STRUCT-01c` — Gia cố `tc-3` (`HIDDEN`) + `negativeMutant` cho 6 Bài Tập Lập trình Biên
Không chạm vào `titleVi` (bảo toàn băm `content/curriculum/EVIDENCE_INDEX.json`), bổ sung ca kiểm thử ẩn `tc-3` và 1 `negativeMutant` định nghĩa mức đỉnh cho cả 6 bài:
1. **`ex-p02-07-coldstart-plot-curve`**: Giải mã trực tiếp chuỗi byte PNG bằng `matplotlib.image.imread(io.BytesIO(raw), format='png')` trên 2 bộ đường cong khác nhau, xác minh kích thước ảnh `>= 100x100`, độ lệch chuẩn kênh màu `> 0.01`, điểm ảnh thay đổi thực sự theo dữ liệu đầu vào (`raw1 != raw2`) và `len(plt.get_fignums()) == 0`.
2. **`ex-p05-06-custom-dataset`**: Kiểm tra giá trị thực `ds[2]` và `ds[0]` trên tensor bất đối xứng ép từ `float64`/`int32` sang `float32`/`int64` (chặn lỗi trả cứng `features[0], labels[0]`).
3. **`ex-p03-08-coldstart-vec-gd`**: Kiểm tra quỹ đạo hữu hạn 2 bước trên mảng số nguyên 3 chiều `[4, 2, -2] -> [1.0, 3.75, -1.0]`, biên `steps = 0` và `steps = -1`.
4. **`ex-p04-01-coldstart-group-leak`**: Kiểm tra khử trùng lặp và sắp xếp từ điển `['p02', 'p05', 'p09']` khi thứ tự xuất hiện bị đảo lộn ở cả `train_groups` lẫn `eval_groups` (chặn mutant quên `sorted()`).
5. **`ex-p02-06-coldstart-pandas-agg`**: Kiểm tra đồng thời nhiều mô hình, điều kiện biên `score == min_score` (`0.60`, chặn lỗi dùng `>` thay vì `>=`) và làm tròn `.round(4)` (`0.7667`).
6. **`ex-p02-09-sqlite-agg`**: Kiểm tra 3 nhãn mới kèm bản ghi ảnh mồ côi `label_id = 999` không thuộc bảng `labels` và nhãn `0` ảnh.
- **Bằng chứng**: `npm.cmd run verify:examples` đạt **`exit 0`** với **`219/219` bài tập PASS** và **`348/348` `negativeMutants` bị tiêu diệt**.

---

### 4. `BOOST-NEW-03` & `BOOST-STRUCT-01d` — Gia cố An toàn `validateRubricSelfReview` (`src/lib/assessments/mastery.ts`)
1. **Xác định vấn đề**: Trên giao diện cổng kiểm tra, thẻ `<details>Tiêu chí tự đối chiếu</details>` nằm ngay dưới ô tự luận. Trước khi sửa, việc sao chép nguyên văn toàn bộ `rubricChecklistVi` (hoặc ghép thêm `"vì xyz abc"`) vẫn vượt qua bộ chấm từ khóa trên các cổng tiếng Việt.
2. **Phản chứng học thuật & tương thích ngược**:
   - *Phản chứng từ vựng toán/Python*: Nếu danh sách từ rác chặn nhầm `alpha`, `beta`, `gamma`, `delta`, `epsilon`, hoặc `def`, các câu trả lời giải thích chuẩn về hệ số điều chuẩn, AdamW `beta1/beta2`, hay từ khóa Python `def` sẽ bị đánh trượt oan! Do đó `FILLER_NONSENSE_TOKENS` chỉ chứa đúng 13 token vô nghĩa (`xyz, abc, foo, bar, baz, qux, asdf, qwerty, zxcv, lorem, ipsum, blah`).
   - *Phản chứng trên `p01-q4`*: Câu trả lời chuẩn ngắn gọn trong `engines.test.ts` / `m2-vertical-slice.spec.ts` / `m5-28-flows.spec.ts` (`"0.0 là falsy nên if not lr bỏ sót 0.0, còn is None kiểm tra đúng None."`) có 3 từ tổng hợp riêng (`bỏ, sót, đúng >= 2`) và khớp cụm 1 qua thuật ngữ kỹ thuật `"falsy"`. Do đó quy tắc cụm `cluster.tokens.size >= 4` yêu cầu **ít nhất 1 định danh kỹ thuật ASCII/code (`falsy`, `autograd`, `batch_size`, `dijkstra`, `qlora`, ...) HOẶC `>= 2` từ tiếng Việt trong cụm**, vừa chặn triệt để việc trúng ngẫu nhiên 1 từ tiếng Việt chung (`"dùng"`, `"sẽ"`, `"đúng"`), vừa bảo toàn 100% đáp án hợp lệ!
3. **Bản sửa & Kiểm chứng**:
   - Chặn bản sao nguyên văn toàn bộ hoặc từng gạch đầu dòng của `rubricChecklistVi`; yêu cầu `>= 2` từ tổng hợp có nghĩa nằm ngoài `promptTokens ∪ checklistTokens` cho 12 câu tự luận tiếng Việt; giữ nguyên `<details>Tiêu chí tự đối chiếu</details>` trên DOM.
   - Mở rộng `isDirectModalNegation` (`không|chưa|chẳng|đừng|cấm`), thay thế ranh giới từ ASCII `\b` bằng lookaround Unicode `(?<![\p{L}\p{N}_])...(?![\p{L}\p{N}_])` và chạy `boundaryRe` trên chuỗi đầy đủ trước `matchStart` (khắc phục lỗi JS `\b` không khớp sau ký tự có dấu tiếng Việt như `mà`, `đừng` hoặc sau cụm `và nên`/`tránh Data Leakage và dùng...`), mở rộng `WARNING_ADVICE_PREFIX_RE` lên `{0,45}` ký tự (`chứ không`, `không thể/hề/đúng`, `ngộ nhận`, `sai khi`, `lỗi khi`) và bổ sung mẫu ngộ nhận cả dạng khẳng định không trợ động từ khuyết thiếu trên toàn bộ các cổng tiếng Việt.

---

### 5. `BOOST-STRUCT-01e` — Thực nghiệm Chịu tải Nhiễu Biên & Lệch Thang Kênh Gộp BatchNorm (`boundary_noise_stress_2x2`)
1. **Cơ sở học thuật**: Theo **Nagel et al., ICCV 2019** (*Data-Free Quantization Through Weight Equalization and Bias Correction*), khi gộp tầng BatchNorm có phương sai kênh nhỏ vào trọng số tuyến tính ($w'_c = S \cdot w_c$, $x'_c = x_c / S$ với $S = 360$), tích vô hướng số thực dấu phẩy động FP32 là **bất biến toán học tuyệt đối**:
   $$\mathbf{w}'^\top \mathbf{x}' + b = \sum_{j \ne c} w_j x_j + (S w_c)(x_c / S) + b = \mathbf{w}^\top \mathbf{x} + b$$
   Ngược lại, lượng tử hóa đối xứng **per-tensor INT8** dùng chung một hệ số $\Delta = \max_j |w'_j| / 127$ bị kênh $c$ thống trị, làm thô hóa bước lượng tử của các kênh hình dạng nhân quả và dịch chuyển logit so với ngưỡng $b \ne 0$.
2. **Kết quả thực nghiệm tất định trên `seeds = (7, 21, 42, 77, 99)`**:
   - Sai lệch bất biến FP32 cực đại: **`8.88e-16 < 1e-12`**.
   - `spatial_focus_l2norm_fp32`: `mean = 0.8531`, **`std = 0.0178 > 0`**, `worst_group_acc = 0.8125` (`+0.8063` so với `global_pool` bị sập bẫy màu nền `0.0062`).
   - `spatial_focus_l2norm_int8_quant`: `mean = 0.6375`, **`std = 0.1883 > 0`**, **`quantization_effect_spatial_acc = -0.2156 < 0`** — chứng minh thực nghiệm hiện tượng suy giảm INT8 per-tensor khi lệch thang kênh mà không phá vỡ bất kỳ khóa JSON hay bài kiểm thử `regime="clean"` nào (`starterCounts.ran === refCounts.ran === 4`, `0` skip, đã đồng bộ `content/projects/PROJECTS_STUDIO.json`).

---

### 6. `BOOST-NEW-04` & `BOOST-MINOR-01` — Xóa Bỏ Skip Ngầm Kiểm thử PyTorch & Tinh chỉnh Độ chính xác Biên Lab
1. **Xóa skip ngầm PyTorch (`BOOST-NEW-04`)**: Cập nhật `scripts/resolve-python.mjs`, `scripts/check-examples/verify.py`, `tests/unit/m6-aud-remediation.test.ts` và `tests/unit/wave-3a-regressions.test.ts` ưu tiên `.venv\Scripts\python.exe` thay vì đường dẫn cũ `.venv\stabilization-projects` hoặc `'python'` hệ thống; ép `m6-aud-remediation.test.ts` khẳng định `torchAvailable === true` khi có `.venv` và chạy thật biên lai `ex-p05-01-debug-zero-grad`.
2. **Độ chính xác biên Lab (`BOOST-MINOR-01`, `src/lib/labs/engines.ts`)**:
   - `computeScaledDotProductAttention`: Chắn `K = []` và `K = [[]]`, tính `output` từ trọng số Softmax **chưa làm tròn** (với 3 khóa giống hệt nhau và `V = [[10], [10], [10]]`, đầu ra đạt chính xác `[[10]]` thay vì `[[9.999]]`).
   - `solveLinearSystem`: Bảo toàn dấu âm khi phần tử trụ đường chéo ở bước thế ngược có `|diag| < 1e-12` (`diag < 0 ? -1e-12 : 1e-12`).

---

## Biên bản Kiểm chứng Độc lập Sau Bản Sửa Boost

- `node scripts/validate-content/validate.mjs`: **`PASS`** (`125/125` bài học, `317` bài tập, `14/14` đề đánh giá, `9/9` dự án Studio khớp preview 100%, `EVIDENCE_INDEX.json` nguyên vẹn).
- `npm.cmd run typecheck` & `npm.cmd run lint`: **`PASS` (`exit 0`)**.
- `npm.cmd run verify:examples`: **`PASS` (`exit 0`)** — `219/219` bài tập lập trình, **`348/348` `negativeMutants`** bị chặn, `15/15` câu `CODE_DEBUG` cổng đánh giá đạt chuẩn.
- `npm.cmd run verify:projects`: **`PASS` (`exit 0`)** — `9/9` dự án (`57` kiểm thử reference PASS, `0` skip, `9/9` starter FAIL đúng thiết kế).
- `npm.cmd run test:unit`: **`PASS` (`exit 0`)** — **`14/14` tệp, `85/85` ca kiểm thử Vitest PASS** (bao gồm kiểm thử PyTorch thật ở `m6-aud-remediation.test.ts` và 5 ca kiểm thử sâu mới trong `tests/unit/adversarial-integrity.test.ts`).
- `npx.cmd playwright test -c tests/e2e/playwright.config.ts boost-regressions.spec.ts` + các spec hồi quy liên quan (`m2-vertical-slice.spec.ts`, `m5-28-flows.spec.ts`, `m6-aud-remediation.spec.ts`, `swarm-retest.spec.ts`): **`PASS` (`17/17` ca kiểm thử Chromium E2E PASS; riêng `boost-regressions.spec.ts` đạt `2/2` trong `8.7s`)**, kiểm chứng trực tiếp trên trình duyệt Chromium thật đối với `assess-p02-mastery#p02-q6` (`sqlite3`), `/playground` (`numpy` + cô lập trạng thái liên lượt chạy), chặn `unittest.mock.ANY` / `_SmartChameleon` và chặn sao chép nguyên văn `rubricChecklistVi`.
- Production build `npm.cmd run build` thành công (`0` lỗi) và máy chủ đang hoạt động ổn định tại `http://127.0.0.1:3000/dashboard` (`HTTP 200`, `38,040` bytes).
