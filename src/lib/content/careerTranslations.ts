export const CAREER_EPISTEMIC_NOTE_VI =
  'Mức độ sẵn sàng nghề nghiệp phản ánh bằng chứng học tập và dự án đã xác minh bên trong AI Forge V3 — KHÔNG phải xác suất trúng tuyển hay bảo đảm nhận việc. Mỗi yêu cầu tách rõ nguồn xác minh bắt buộc/ưu tiên, tin lịch sử, suy luận chuẩn bị hợp lý và điểm chưa thể kiểm chứng trước.';

export const CAREER_TARGET_VI: Record<
  string,
  {
    targetLabelVi: string;
    roleTitleVi: string;
    horizonVi: string;
    disclaimerVi: string;
  }
> = {
  'career-fpt-ai-intern': {
    targetLabelVi: 'Mục tiêu A',
    roleTitleVi: 'Thực tập sinh Kỹ sư AI (FPT Software / FPT Smart Cloud / Landmark72 Hà Nội)',
    horizonVi: 'Ngắn-trung hạn (ước tính tạm sau Lộ trình cốt lõi + Dự án Portfolio 1–3, ~Tuần 24–30+)',
    disclaimerVi:
      'Trang tuyển dụng trực tiếp Landmark72 chặn trình thu thập tự động (HTTP 403). Các tiêu chí được tổng hợp trung thực từ tin tuyển dụng CV công khai của FPT Jobs (đánh dấu HISTORICAL khi đã hết hạn), thông báo FPT AI Residency (HTTP 200), và ghi nhận mục tiêu FAISS/Milvus/RAG ở mức suy luận chuẩn bị (INFERRED_PREPARATION) để bạn đối chiếu lại khi nộp hồ sơ.',
  },
  'career-nvidia-tao-research': {
    targetLabelVi: 'Mục tiêu B',
    roleTitleVi: 'Thực tập sinh Nghiên cứu AI — Mô hình Đa phương thức TAO (NVIDIA)',
    horizonVi: 'Nâng cao (ước tính ~Tuần 40–52+)',
    disclaimerVi:
      'Đối chiếu trực tiếp từ tin tuyển dụng NVIDIA số 893396530651 (HTTP 200 ngày 2026-11-28) và tài liệu NVIDIA TAO Toolkit. Lưu ý phần cứng: chạy container TAO Toolkit đầy đủ thường yêu cầu Linux hoặc Windows 11 WSL2 + Docker + NVIDIA Container Toolkit.',
  },
  'career-da-intern': {
    targetLabelVi: 'Mục tiêu DA',
    roleTitleVi: 'Thực tập sinh Phân tích Dữ liệu (Data / BI Analyst Intern — SQL, Python, Power BI & A/B Testing)',
    horizonVi: 'Nhánh thực dụng ngắn hạn (~9–10 tuần ở mức 420p/tuần, dùng chung nền tảng Phase 0–2, không bắt buộc DL/GPU)',
    disclaimerVi:
      'Không suy đoán yêu cầu từ tên doanh nghiệp khi chưa có JD trực tiếp. Các tiêu chí được chuẩn hóa minh bạch (INFERRED_PREPARATION) từ tài liệu Microsoft Power BI Star Schema, SQLite Window Functions, pandas và SciPy Statistics.',
  },
  'career-qualcomm-residency': {
    targetLabelVi: 'Mục tiêu C',
    roleTitleVi: 'Chương trình Qualcomm AI Research Residency (Việt Nam / Toàn cầu)',
    horizonVi: 'Dài hạn (Năm cuối đại học / Sau tốt nghiệp; phụ thuộc công bố nghiên cứu và kỳ tuyển mở)',
    disclaimerVi:
      'Trang Qualcomm AI Residency là ứng dụng SPA (HTTP 200). Tiêu chí nền tảng kết hợp thông tin chính thức trên qualcomm.com (GPA tối thiểu 3.2/4.0, sinh viên năm cuối hoặc tốt nghiệp dưới 2 năm), đồng thời gắn nhãn UNKNOWN_UNVERIFIED cho lịch tuyển và chỉ tiêu từng năm tiếp theo.',
  },
};

export const CAREER_REQUIREMENT_VI: Record<
  string,
  { titleVi: string; whyVi: string }
> = {
  'req-da-python-pandas-clean': {
    titleVi: 'Làm sạch dữ liệu Excel/Power Query -> Python/Pandas & Đối soát tái lập',
    whyVi:
      'Xử lý dữ liệu bảng tính doanh nghiệp (mất số 0 đầu, tiền tệ kiểu Việt Nam, bảng ngang cần Unpivot) kèm kiểm thử đối soát tổng.',
  },
  'req-da-sql-cte-window': {
    titleVi: 'SQL Phân tích: Kiểm soát Grain, Chống JOIN 1-N Fan-out, CTE & Window Functions',
    whyVi:
      'Trọng tâm bài test đầu vào DA Intern: tiền tổng hợp CTE đúng grain, khử trùng ROW_NUMBER và tính chỉ số trượt LAG/Moving Average.',
  },
  'req-da-bi-star-kpi': {
    titleVi: 'Hệ thống KPI Kinh doanh, Mô hình Star Schema (Fact/Dim) & Tư duy Power BI/DAX',
    whyVi:
      'Tổ chức bảng Fact/Dimension rõ ràng và viết Measure theo ngữ cảnh lọc động thay vì lấy trung bình cộng sai lệch của các tỷ lệ.',
  },
  'req-da-cohort-ab-memo': {
    titleVi: 'Phễu chuyển đổi, Cohort Retention, Kiểm định A/B (SRM/Peeking) & Decision Memo',
    whyVi:
      'Bóc tách giữ chân thật khỏi tăng trưởng ảo, thẩm định A/B test có guardrail và trình bày đề xuất hành động kèm giới hạn dữ liệu.',
  },
  'req-fpt-python-oop': {
    titleVi: 'Lập trình Python, Gỡ lỗi, Kiểm thử & Nền tảng Dữ liệu',
    whyVi:
      'Vai trò AI tại FPT đòi hỏi tự viết pipeline Python sạch (không copy-paste mù từ AI), đọc sửa lỗi runtime và dùng thành thạo Git/.venv/NumPy/Pandas.',
  },
  'req-fpt-dsa': {
    titleVi: 'Cấu trúc dữ liệu, Giải thuật & Phân tích độ phức tạp Big-O',
    whyVi:
      'Vòng phỏng vấn kỹ thuật thực tập sinh AI kiểm tra khả năng giải quyết bài toán mảng/chuỗi/bảng băm/cây/đồ thị và phân tích độ phức tạp bằng Python.',
  },
  'req-fpt-ml-dl-cv': {
    titleVi: 'Machine Learning, Deep Learning (PyTorch) & Thị giác máy tính cốt lõi',
    whyVi:
      'Pipeline thị giác máy tính bắt buộc chia tập dữ liệu không rò rỉ, tự viết vòng lặp train/eval PyTorch, transfer learning CNN và đánh giá chuẩn xác.',
  },
  'req-fpt-visual-retrieval-faiss-milvus': {
    titleVi: 'Embeddings, Truy xuất ảnh, Tìm kiếm Vector với FAISS & Milvus',
    whyVi:
      'Nhóm Visual Search và Enterprise Search cần không gian cosine/L2, baseline kNN chính xác, chỉ mục ANN (FAISS), vector DB (Milvus) và đo Recall@K/mAP.',
  },
  'req-fpt-rag-systems': {
    titleVi: 'Pipeline RAG có trích dẫn, FastAPI, Docker & An toàn hệ thống',
    whyVi:
      'Kỹ sư AI ứng dụng cần triển khai API suy luận kiểm thử được, truy xuất lai ghép có trích dẫn nguồn, đóng gói Docker, logging và phòng chống prompt injection.',
  },
  'req-fpt-english': {
    titleVi: 'Đọc hiểu tài liệu kỹ thuật & Thông báo lỗi bằng tiếng Anh',
    whyVi:
      'Đọc trực tiếp tài liệu gốc, traceback và README giúp loại bỏ lệ thuộc vào bản dịch máy sai lệch.',
  },
  'req-nvidia-cs-pytorch': {
    titleVi: 'Sinh viên ngành CNTT/KHMT + Thành thạo Python & PyTorch',
    whyVi:
      'Điều kiện nền của NVIDIA Research Intern: tự xây dựng vòng lặp huấn luyện PyTorch, gỡ lỗi shape tensor và thí nghiệm tái lập được.',
  },
  'req-nvidia-transformers-vlm': {
    titleVi: 'Transformers, Mô hình Thị giác-Ngôn ngữ (VLM) & Tinh chỉnh LoRA',
    whyVi:
      'Trọng tâm của nhóm NVIDIA TAO Multi-Modal: thiết kế, kết hợp đa phương thức và fine-tune VLM hiệu quả trong giới hạn VRAM (LoRA 8GB).',
  },
  'req-nvidia-segmentation-tao': {
    titleVi: 'Phân vùng ảnh (Semantic/Instance/Panoptic) & NVIDIA TAO Toolkit',
    whyVi:
      'Vị trí đóng góp vào hệ thống phân vùng ảnh phổ quát (universal segmentation), SAM và quy trình hậu huấn luyện mô hình qua TAO.',
  },
  'req-nvidia-benchmarking-research': {
    titleVi: 'Đo chuẩn có kiểm soát, Độ bền vững, Mở rộng & Tài liệu nghiên cứu',
    whyVi:
      'Thực tập sinh nghiên cứu cần chạy ablation study chặt chẽ, đánh giá độ chính xác/bền vững/tải và viết tài liệu kỹ thuật tiếng Anh rõ ràng.',
  },
  'req-qualcomm-gpa-degree': {
    titleVi: 'Lộ trình tốt nghiệp & GPA tối thiểu >= 3.2/4.0 (hoặc >= 8.0/10)',
    whyVi:
      'Đáp ứng ngưỡng GPA tối thiểu 3.2/4.0 của chương trình Residency, duy trì kết quả học tập tốt tới năm cuối và hoàn thiện hồ sơ nghiên cứu.',
  },
  'req-qualcomm-math-dl-english': {
    titleVi: 'Toán học vững, PyTorch chuyên sâu & Giao tiếp nghiên cứu tiếng Anh',
    whyVi:
      'Vòng xét tuyển Residency kiểm tra độ chín toán học, tự cài đặt mô hình DL, đọc paper và phỏng vấn đọc-viết-nói tiếng Anh kỹ thuật.',
  },
  'req-qualcomm-cohort-availability': {
    titleVi: 'Lịch mở tuyển & Chỉ tiêu từng kỳ tại Việt Nam / Toàn cầu (Chưa công bố trước)',
    whyVi:
      'Đợt tuyển dụng thay đổi theo từng năm; cần tự kiểm tra lại trực tiếp trên cổng tuyển dụng Qualcomm trước khi tốt nghiệp 6 tháng.',
  },
};
