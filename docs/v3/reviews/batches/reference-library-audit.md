# Báo Cáo Kiểm Toán Độc Lập: Thư Viện Tham Khảo Mở (`542` Bài Imported) & Danh Mục Nguồn Học Thuật (`SOURCE_CATALOG.json`)

- **Hội đồng kiểm định**: `professor` (Agent 5 — Independent Academic Accreditation Board)
- **Thời điểm kiểm toán**: `2026-12-05T20:38:00+07:00`
- **Phạm vi tệp đã kiểm tra**:
  - `content/imported/manifest.json`, `content/imported/index.json`, toàn bộ `20` tệp phân mảnh `content/imported/phases/phase-00.json`..`phase-19.json` (`27.20 MB`)
  - `content/resources/SOURCE_CATALOG.json` (`36` nguồn), `content/english/readings.json`
  - `THIRD_PARTY_NOTICES.md`, `docs/research/SOURCE_LICENSE_REPORT.md`
  - `src/app/resources/page.tsx`, `src/components/MarkdownLesson.tsx`

---

## 1. Tuyên Bố Minh Bạch Phạm Vi Kiểm Chứng (Checked 100% vs Risk-Sampled vs Unreviewed)

Tuân thủ nguyên tắc trung thực học thuật tuyệt đối (`Non-Negotiable Rule #1 & #2`):

1. **Đã kiểm chứng tự động + đối chiếu 100% (`542/542` bản ghi imported & `36/36` nguồn `SOURCE_CATALOG.json`)**:
   - Tính toàn vẹn số lượng, khóa định danh, mã băm `contentSha256`, `sourceRepo`, `sourceCommit` (`f5c9b4ac005ef93cc2200b565387f658660859e9`), `license` (`MIT`), `translationStatus`, `reviewStatus`.
   - Kiểm tra ranh giới an toàn bản quyền & bảo mật: loại trừ `manuals/` (chứa đoạn trích độc quyền Docker `sbx`), `.claude/`, `skills/`, `scripts/`, tệp nhị phân biên dịch (`.o`, `.pyc`, `.class`, `.dylib`, `.obj`, `.stripped`), và kiểm tra cơ chế lọc XSS (`skipHtml`, `safeMarkdownHref`) trên giao diện hiển thị.
   - Kiểm tra hiển thị thực tế trên `src/app/resources/page.tsx` (số mục bị cắt ngầm, ảnh tương đối bị gãy, khối `mermaid` thô, nhãn trạng thái).
   - Đối chiếu chéo 100% `sourceIds` của `125` bài học cốt lõi với `36` mục trong `SOURCE_CATALOG.json` và `THIRD_PARTY_NOTICES.md`.
2. **Đã đọc kiểm tra nội dung chọn mẫu theo rủi ro (Risk-Based Content Sampling — `11` bài đại diện trải rộng 8 pha)**:
   - `aifs-p00-01-dev-environment`, `aifs-p00-03-gpu-setup-and-cloud`, `aifs-p01-02-vectors-matrices-operations`, `aifs-p01-05-chain-rule-and-autodiff`, `aifs-p02-01-what-is-machine-learning`, `aifs-p04-01-image-fundamentals`, `aifs-p07-01-why-transformers`, `aifs-p11-03-structured-outputs`, `aifs-p12-01-vision-transformer-patch-tokens`, `aifs-p19-01-terminal-native-coding-agent`, `aifs-p19-85-content-classifier-integration`.
3. **KHÔNG thẩm định chuyên môn từng dòng (Explicitly Unreviewed Scope)**:
   - Hội đồng Giáo sư **không** đọc duyệt từng dòng nội dung tiếng Anh của toàn bộ `542` bài imported (`9,350` phân mục văn bản, `717` tệp Python, `2,362` câu quiz, `2,175` bài tập; tổng thời lượng ước tính `72,600` phút = `1,210` giờ).
   - Toàn bộ `542` bài này bắt buộc giữ nguyên nhãn `translationStatus: "ORIGINAL_ENGLISH"` và `reviewStatus: "UNREVIEWED_IMPORT"`, **không được phép** tính điểm vào Cổng Mastery hay lộ trình cốt lõi 125 bài Việt hóa.

---

## 2. Kết Quả Kiểm Toán Kho Tham Khảo Imported (`content/imported/**`)

### 2.1. Các tiêu chuẩn ĐẠT (Provenance, Bản quyền & Cô lập Bảo mật)
- **Khớp số liệu tuyệt đối**: `manifest.json`, `index.json` và tổng `20` tệp `phase-00.json`..`phase-19.json` khớp chính xác `542` bài học, `717` tệp mã Python lưu dạng chuỗi tĩnh, `2,362` câu hỏi quiz, `2,175` bài tập và `298` mục metadata tài nguyên.
- **Trung thực nhãn dịch thuật & duyệt bài**: `542/542` (`100%`) bản ghi mang `translationStatus: "ORIGINAL_ENGLISH"`, `reviewStatus: "UNREVIEWED_IMPORT"`, `license: "MIT"`. Không có bất kỳ bản ghi nào bị gắn sai thành `AI_TECHNICALLY_REVIEWED` hay `HUMAN_REVIEWED`.
- **Ranh giới bản quyền & an toàn mã nguồn không tin cậy**:
  - `0/542` bản ghi lấy từ `manuals/` (ngăn chặn hoàn toàn nguy cơ lọt nội dung độc quyền `Copyright © 2026 Docker Inc. All rights reserved.` tại `manuals/docker-sandboxes-101/research/sources/LICENSES.md`).
  - `0` tệp thực thi/nhị phân (`.o`, `.pyc`, `.class`, `.dylib`, `.obj`, `.stripped`) hoặc cấu hình agent (`.claude/`, `skills/`) lọt vào `content/imported/`.
  - `src/components/MarkdownLesson.tsx:45,64` bật cờ `skipHtml` của `react-markdown` và kiểm tra liên kết qua `safeMarkdownHref` (`rel="noopener noreferrer"`). Kiểm tra duy nhất 1 trường hợp xuất hiện chuỗi `<script` trong `9,350` mục (`aifs-p19-85-content-classifier-integration`) xác nhận đây là inline code `` `<script>` `` trong đề bài phân loại tấn công code injection và được escape an toàn.

### 2.2. Các lỗi & Rủi ro Học thuật / Hiển thị phát hiện mới (Cần sửa ở Phase 3)

1. **[HIGH] Cắt cụt âm thầm `532 / 542` (`98.2%`) bài đọc tham khảo trên giao diện (`src/app/resources/page.tsx:269`)**:
   - Dòng `269` viết cứng `(selectedRefLesson.sections ?? []).slice(0, 8)` mà **không có thông báo cắt bớt hay nút "Xem toàn bộ bài đọc"**.
   - Thực tế `542` bài có tổng cộng `9,350` mục (trung bình `17.25` mục/bài); `532/542` bài có nhiều hơn 8 mục nên toàn bộ phần thực hành nửa sau (`Step 5+`, `Use It`, `Ship It`, `Exercises`, `Hints`, `Key Terms`) biến mất hoàn toàn trên UI!
   - Ngoài ra, mỗi lần mở một phân mảnh `phase-XX.json` (tổng dung lượng kho `27.20 MB`), trình duyệt tải về cả `pythonFiles`, `quiz`, `exercises` nhưng `page.tsx` bỏ qua hoàn toàn không hiển thị.
2. **[MEDIUM] Gãy ảnh tương đối ở `80 / 542` bài và không render sơ đồ Mermaid ở `213 / 542` bài**:
   - `80` bài chứa cú pháp ảnh Markdown tương đối như `![RNN sequential compute vs Transformer parallel attention](../assets/rnn-vs-transformer.svg)` (ví dụ `aifs-p07-01-why-transformers`), gây lỗi `404` biểu tượng ảnh vỡ trên trình duyệt vì các tệp SVG gốc không được xuất ra `public/`.
   - `213` bài chứa khối ```` ```mermaid ```` (ví dụ `aifs-p00-01-dev-environment`) hiện chỉ hiển thị dưới dạng mã nguồn thô thay vì sơ đồ hoặc hộp ghi chú sơ đồ.
   - Nhiều bài (như `aifs-p01-02`, `aifs-p01-05`, `aifs-p02-01`, `aifs-p04-01`) có mục cha `The Concept` mang `body: ""` (do các tiểu mục `###` tách riêng ngay bên dưới), làm `page.tsx:271` in ra tiêu đề `<h3>The Concept</h3>` trống trơn.
3. **[MEDIUM] Xung đột đánh số Phase với lộ trình cốt lõi, thiếu ô tìm kiếm và thiếu nhãn `UNREVIEWED_IMPORT` cấp bài đọc (`src/app/resources/page.tsx:135, 215-266`)**:
   - Dropdown chọn phân mảnh chỉ hiện tên tệp `phase-00.json`..`phase-19.json` mà không hiện `phaseTitle` tiếng Anh. Do upstream `phase-01` là *Math Foundations* còn Core AI Forge `Phase 1` là *Phục hồi Python*, sinh viên rất dễ chọn nhầm!
   - Ô tìm kiếm (`query`, dòng `135`) chỉ hoạt động ở tab *Nguồn chính thức (36 mục)*; tab *Thư viện tham khảo (542 bài)* không có thanh tìm kiếm dù `content/imported/index.json` (`39,059` dòng) đã tạo sẵn `keywords` và `headings`.
   - Thẻ bài học (`line 252`) và tiêu đề chi tiết bài (`lines 264-265`) chỉ hiện `ORIGINAL_ENGLISH · MIT`, bỏ sót nhãn `UNREVIEWED_IMPORT` trên từng bài.
4. **[LOW] Lệch giả định môi trường & phần cứng trong nội dung tiếng Anh gốc**:
   - Qua kiểm tra mẫu (`aifs-p00-01`, `aifs-p11-03`, `aifs-p19-01`), bài gốc yêu cầu cài `Rust`, `Julia`, `Bun`, chạy `curl ... | sh` (Linux/macOS, `5` bài), gọi API trả phí OpenAI/Anthropic và các dự án quy mô `2,100` phút/bài. Banner cảnh báo tại `page.tsx:199-202` cần nhắc rõ người học **không chạy lệnh cài đặt hệ thống từ bài tham khảo gốc trên Windows 11**.

---

## 3. Kết Quả Kiểm Toán Danh Mục Nguồn Chính Thức (`SOURCE_CATALOG.json`)

### 3.1. Điểm mạnh đã xác minh
- **Độ tin cậy học thuật cao & không có URL bịa đặt**: Toàn bộ `36/36` nguồn đều là tài liệu chính thức (`Python.org`, `NumPy`, `pandas`, `scikit-learn`, `PyTorch`, `TorchVision`, `FAISS`, `Milvus`, `Hugging Face`, `NVIDIA TAO`), giáo trình đại học hàng đầu (`Harvard CS50P`, `MIT Missing Semester`, `MIT 18.06`, `Stanford CS229`, `Stanford CS231n`, `NUS VisuAlgo`), sách mở chuẩn mực (`Deisenroth MML`, `D2L.ai`, `Pro Git`, `Open Data Structures`) và bài báo gốc trên `arXiv`.
- **Liên kết tham chiếu toàn vẹn**: `0` mã `sourceIds` mồ côi từ `125` bài học cốt lõi; `0` mã `linkedLessonIds` sai trong `SOURCE_CATALOG.json`.
- **Tuân thủ ghi nhận giấy phép `CC BY-NC-SA`**: `THIRD_PARTY_NOTICES.md:18,24,25,32` cảnh báo rõ nghĩa vụ NonCommercial-ShareAlike đối với `Pro Git` (`CC BY-NC-SA 3.0`), `MIT Missing Semester` và `MIT OCW 18.06` (`CC BY-NC-SA 4.0`), chỉ liên kết ngoài (`target="_blank" rel="noopener noreferrer"`) chứ không sao chép lậu sách bản quyền.

### 3.2. Khoảng trống học thuật cần bổ sung vào `SOURCE_CATALOG.json`
1. **[MEDIUM] Thiếu trích dẫn bài báo gốc (Primary Seminal Papers) cho các mô hình trụ cột Phase 6–10**:
   - Danh mục hiện mới có 2 bài báo arXiv (`Attention Is All You Need` `1706.03762` và `ViT` `2010.11929`), nhưng lại **thiếu mục bài báo khoa học gốc** cho 6 kiến trúc cốt lõi của mục tiêu nghiên cứu NVIDIA/Qualcomm (dù mới chỉ liên kết tới GitHub repo hoặc docs thư viện):
     - **ResNet**: He et al. (CVPR 2016), *Deep Residual Learning for Image Recognition* (`https://arxiv.org/abs/1512.03385`) — cho `lesson-p06-06`.
     - **CLIP**: Radford et al. (ICML 2021), *Learning Transferable Visual Models From Natural Language Supervision* (`https://arxiv.org/abs/2103.00020`) — cho `lesson-p07-07`, `lesson-p09-05`.
     - **RAG**: Lewis et al. (NeurIPS 2020), *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks* (`https://arxiv.org/abs/2005.11401`) — cho `lesson-p08-05`.
     - **LoRA**: Hu et al. (ICLR 2022), *LoRA: Low-Rank Adaptation of Large Language Models* (`https://arxiv.org/abs/2106.09685`) — cho `lesson-p09-07`.
     - **U-Net**: Ronneberger et al. (MICCAI 2015), *U-Net: Convolutional Networks for Biomedical Image Segmentation* (`https://arxiv.org/abs/1505.04597`) — cho `lesson-p10-02`.
     - **Segment Anything (SAM)**: Kirillov et al. (ICCV 2023), *Segment Anything* (`https://arxiv.org/abs/2304.02643`) — cho `lesson-p10-04`, `lesson-p10-05`.
2. **[MEDIUM] Quỹ thời gian đọc tài liệu ngoài (`4,335` phút = `72.25` giờ) chưa được phân ranh giới Mandatory vs Optional trong `WEEKLY_PLAN.json` (`V3-ACAD-012`)**:
   - Tổng `estMinutes` của `36` nguồn là `4,335` phút (gần gấp đôi tổng thời gian 12 tuần `5,040` phút!). Giao diện `/resources` và từng bài học cần ghi rõ: thời gian đọc nguồn ngoài là **Tài liệu tra cứu tự chọn (Optional Deep-Dive)** ngoài trần `420 phút/tuần`, ngoại trừ các đoạn đọc tiếng Anh ngắn đã được tính giờ trực tiếp trong Track B (`lesson-eng-01..12`).
3. **[LOW] Bất đối xứng chiều ngược `linkedLessonIds`**:
   - Ví dụ `src-py-official-tutorial` được gắn trong `sourceIds` của cả `17` bài Phase 0–1, nhưng trường `linkedLessonIds` trong `SOURCE_CATALOG.json:28` chỉ liệt kê `5` bài (`p01-01`, `p01-05`, `p01-10`, `p01-14`, `p01-16`). Nên tự động đồng bộ hai chiều để người học tra cứu ngược từ trang `/resources` sang đầy đủ các bài học liên quan.
