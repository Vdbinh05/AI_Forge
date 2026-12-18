import {
  MATH_STAGE_REMEDIALS,
  type MathStageRemedialSpec,
} from '@/lib/diagnostic/mathReadiness';

export interface ReinforcementDrillSpec {
  refId: string;
  titleVi: string;
  minutes: number;
  domainLabelVi: string;
  anchoredLessonId: string;
  nextMilestoneId: string;
  summaryVi: string;
  checklistVi: string[];
}

export const DIAGNOSTIC_REINFORCEMENT_DRILLS: Record<string, ReinforcementDrillSpec> = {
  'drill-p01-refs-memory': {
    refId: 'drill-p01-refs-memory',
    titleVi: 'Luyện tập bổ sung: Tham chiếu Python, Aliasing & Trace tay',
    minutes: 45,
    domainLabelVi: 'Cú pháp Python & Mô hình tham chiếu (D2)',
    anchoredLessonId: 'lesson-p01-03',
    nextMilestoneId: 'assess-p01-mastery',
    summaryVi:
      'Củng cố sự khác biệt cốt lõi giữa biến giá trị / tham chiếu C++ (`int&`, copy constructor) và tên gắn nhãn đối tượng (`object binding`) trong Python để tránh lỗi sửa nhầm danh sách dùng chung.',
    checklistVi: [
      'Phân biệt toán tử so sánh giá trị `==` với so sánh định danh vùng nhớ `is`.',
      'Trace tay phép gán `b = a` vs `b = a.copy()` và tham số mặc định khả biến (`def f(x, buf=None)`).',
      'Giải lại độc lập các bài tập thực hành của bài học nền bên dưới mà không mở lời giải L6.',
    ],
  },
  'drill-p01-collections-debug': {
    refId: 'drill-p01-collections-debug',
    titleVi: 'Luyện tập bổ sung: Slicing, Dict/Set & Debug không AI',
    minutes: 45,
    domainLabelVi: 'Cấu trúc dữ liệu Python (D2)',
    anchoredLessonId: 'lesson-p01-08',
    nextMilestoneId: 'assess-p01-mastery',
    summaryVi:
      'Rèn thao tác cắt lát (`start:stop:step`), tra cứu bảng băm `dict`/`set` $O(1)$ và viết comprehension rõ ràng thay cho vòng lặp chỉ số kiểu C++.',
    checklistVi: [
      'Kiểm tra biên nửa mở `[start, stop)` và chỉ số âm `seq[-1]`, `seq[::-1]`.',
      'Dùng `dict.get(key, default)` hoặc `collections.Counter` để gom nhóm an toàn không dính `KeyError`.',
    ],
  },
  'drill-p01-traceback-lab': {
    refId: 'drill-p01-traceback-lab',
    titleVi: 'Luyện tập bổ sung: Giải mã 8 Traceback phổ biến bằng tay',
    minutes: 40,
    domainLabelVi: 'Đọc Traceback & Tự sửa lỗi (D3)',
    anchoredLessonId: 'lesson-p01-15',
    nextMilestoneId: 'assess-p01-mastery',
    summaryVi:
      'Đọc khung ngăn xếp (call stack) từ dưới lên để khoanh vùng đúng dòng gây ngoại lệ, đặt giả thuyết nhân quả và viết test tái hiện lỗi trước khi sửa.',
    checklistVi: [
      'Đọc dòng cuối cùng của Traceback trước (loại ngoại lệ + thông điệp), sau đó dò ngược lên khung hàm của bạn.',
      'In kiểu dữ liệu `type(x)` / kích thước `len(x)` tại biên hàm thay vì đoán mò.',
    ],
  },
  'drill-p02-git-venv': {
    refId: 'drill-p02-git-venv',
    titleVi: 'Luyện tập bổ sung: PowerShell, .venv & Git branch/merge an toàn',
    minutes: 40,
    domainLabelVi: 'Quy trình Git, CLI & Môi trường .venv (D4)',
    anchoredLessonId: 'lesson-p02-04',
    nextMilestoneId: 'assess-p02-mastery',
    summaryVi:
      'Thiết lập môi trường ảo cô lập trên Windows 11 PowerShell, kiểm tra đường dẫn `python -m pip` và quản lý nhánh Git sạch không đẩy nhầm dữ liệu nặng hay khóa bí mật.',
    checklistVi: [
      'Luôn xác nhận `(venv)` và `Get-Command python` trước khi cài gói.',
      'Kiểm tra `git status --short` và `.gitignore` trước mỗi lần tạo commit.',
    ],
  },
  'drill-p03-vector-grad': {
    refId: 'drill-p03-vector-grad',
    titleVi: 'Luyện tập bổ sung: Tích vô hướng, Ma trận & Gradient bằng số',
    minutes: 45,
    domainLabelVi: 'Toán học ứng dụng cho AI (D5)',
    anchoredLessonId: 'lesson-p03-08',
    nextMilestoneId: 'assess-p03-mastery',
    summaryVi:
      'Kết nối công thức đại số tuyến tính và đạo hàm riêng với mảng NumPy vector hóa, tự kiểm chứng gradient bằng sai phân hữu hạn trước khi dùng autograd.',
    checklistVi: [
      'Ghi chú kích thước tensor ở dạng comment `# (B, D)` sau mỗi phép biến đổi.',
      'Kiểm chứng đạo hàm giải tích với `(f(x + eps) - f(x - eps)) / (2 * eps)`.',
    ],
  },
  'drill-p04-leakage-audit': {
    refId: 'drill-p04-leakage-audit',
    titleVi: 'Luyện tập bổ sung: Phát hiện Data Leakage & Đánh giá lệch lớp',
    minutes: 40,
    domainLabelVi: 'Kỷ luật Dữ liệu & Thẩm định ML (D6)',
    anchoredLessonId: 'lesson-p04-08',
    nextMilestoneId: 'assess-p04-mastery',
    summaryVi:
      'Rà soát toàn bộ pipeline tiền xử lý (`StandardScaler`, điền khuyết, chọn đặc trưng) để bảo đảm chỉ `fit` trên tập huấn luyện và chọn đúng thước đo trên tập lệch lớp.',
    checklistVi: [
      'Tách train/val/test (theo thời gian hoặc nhóm thực thể) TRƯỚC mọi bước chuẩn hóa/thống kê.',
      'Báo cáo Precision, Recall, F1 / PR-AUC song song với ma trận nhầm lẫn.',
    ],
  },
  'drill-eng-glossary': {
    refId: 'drill-eng-glossary',
    titleVi: 'Luyện tập bổ sung: Đọc 15 thông báo lỗi & Glossary Anh-Việt',
    minutes: 30,
    domainLabelVi: 'Tiếng Anh Kỹ thuật cho Lập trình & AI (D7)',
    anchoredLessonId: 'lesson-eng-02',
    nextMilestoneId: 'lesson-eng-04',
    summaryVi:
      'Rèn phản xạ đọc trực tiếp tài liệu hàm chuẩn tiếng Anh (Parameters, Returns, Raises) và giải nghĩa thuật ngữ C++ → Python/AI không phụ thuộc dịch máy.',
    checklistVi: [
      'Nắm chắc các từ khóa thông báo lỗi: `broadcast`, `immutable`, `shape mismatch`, `axis`, `stride`.',
      'Ôn thẻ thuật ngữ tại mục Tiếng Anh & Thuật ngữ (/english) để vào hàng đợi SM-2.',
    ],
  },
  'drill-da-sql-join-grain': {
    refId: 'drill-da-sql-join-grain',
    titleVi: 'Bài bù DA (35p): Kiểm toán bẫy nhân bản dòng JOIN 1-N, NULL & Hoàn tiền',
    minutes: 35,
    domainLabelVi: 'Kiểm soát Grain SQL & Chất lượng dữ liệu DA (D6)',
    anchoredLessonId: 'lesson-da-02',
    nextMilestoneId: 'assess-da-mastery',
    summaryVi:
      'Phòng chống lỗi phình doanh thu ảo khi `JOIN` bảng đơn hàng với bảng chi tiết dòng hàng hoặc lịch sử thanh toán (fan-out 1-N) và xử lý đúng đơn hoàn tiền / giá trị `NULL`.',
    checklistVi: [
      'Xác định rõ mỗi dòng đại diện cho thực thể nào (grain) trước và sau phép `JOIN`.',
      'Tiền tổng hợp bằng CTE về cùng grain khóa chính trước khi kết nối nhiều bảng sự kiện.',
    ],
  },
  'drill-da-ab-stats': {
    refId: 'drill-da-ab-stats',
    titleVi: 'Bài bù Thống kê DA (30p): Cỡ mẫu, Khoảng tin cậy 95% & Lỗi Peeking A/B Test',
    minutes: 30,
    domainLabelVi: 'Thống kê thực nghiệm & Kiểm định A/B cho DA (D5)',
    anchoredLessonId: 'lesson-da-07',
    nextMilestoneId: 'assess-da-mastery',
    summaryVi:
      'Thẩm định tính hợp lệ của thử nghiệm A/B: kiểm tra lệch tỷ lệ phân bổ mẫu (SRM), diễn giải khoảng tin cậy 95% gắn với ý nghĩa kinh doanh thực tế và tránh bẫy dừng sớm.',
    checklistVi: [
      'Kiểm tra Sample Ratio Mismatch (SRM) và chỉ số bảo vệ (guardrail metrics) trước khi đọc uplift.',
      'Không kết luận sớm khi chưa chạy đủ cỡ mẫu và chu kỳ hành vi tuần đã thiết kế.',
    ],
  },
};

export function findMathRemedialByDrillId(drillId: string): MathStageRemedialSpec | null {
  const baseId = drillId.split('__part')[0] ?? drillId;
  for (const spec of Object.values(MATH_STAGE_REMEDIALS)) {
    if (spec.activity.refId === baseId) return spec;
  }
  return null;
}
