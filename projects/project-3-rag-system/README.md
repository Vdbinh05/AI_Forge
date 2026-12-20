# Portfolio Project 3: Hệ thống RAG có Trích dẫn & Bảo mật (`proj-3-rag-system`)

- **Phase**: Phase 8 — RAG & Kỹ thuật AI ứng dụng (`phase-08`)
- **Thời lượng ước tính**: `300 phút` (5 giờ — Tuần 16–17)
- **Môi trường thực thi**: `LOCAL_PYTHON_CPU` (chạy 100% bằng Python 3.13 chuẩn + tùy chọn `fastapi`/`uvicorn`; **KHÔNG yêu cầu API LLM trả phí**)
- **Kỹ năng rèn luyện**: `skill-rag-engineering`, `skill-fastapi-docker`

---

## 1. Phân biệt Trung thực: Retrieval-Only Baseline vs Generative RAG

Rất nhiều đồ án sinh viên gắn mác "RAG" nhưng thực chất chỉ gửi prompt lên API trả phí mà không đo chất lượng truy xuất hay kiểm soát bịa đặt (**Hallucination**). Dự án này tách rõ 2 chế độ:
1. **`RETRIEVAL_ONLY_EXTRACTIVE` (Mặc định — 0 đồng API)**:
   - Tự cài đặt **BM25 + TF-IDF** (`HybridBM25Retriever`), **Dense Vector Cosine** (`DenseVectorRetriever`), và **Hybrid RRF** (`HybridRRFRetriever`) chạy offline thuần Python trên tài liệu cục bộ (`sample_docs/`).
   - Trả về các câu bằng chứng trích xuất trực tiếp từ top chunks kèm mã `[chunk_id]` hợp lệ, hoặc **từ chối trả lời (`refused=True`)** khi điểm bằng chứng dưới ngưỡng.
2. **`OptionalLocalLLMAdapter` (Tổng hợp offline & kết nối Ollama/OpenAI cục bộ qua `AI_FORGE_LOCAL_LLM_URL`)**:
   - Hỗ trợ gọi endpoint cục bộ qua `AI_FORGE_LOCAL_LLM_URL` (hoặc fallback tổng hợp trích dẫn an toàn khi offline), luôn đi qua **Citation Verifier** và **Prompt-Injection Guard** (cả tiếng Anh lẫn tiếng Việt) trước khi trả về cho người dùng.

---

## 2. Các lớp kỹ thuật bắt buộc

1. **Ingestion & Chunking (`ingestion.py`)**: đọc Markdown/Text, làm sạch thẻ HTML/comment ẩn, tách chunk theo `chunk_size` & `chunk_overlap` kèm `chunk_id` xác định (`{doc_id}#c{idx}`).
2. **Retrieval Baseline (`retriever.py`)**: kết hợp điểm **BM25** và **TF-IDF Cosine** mà không cần gọi API ngoài.
3. **Grounding & Refusal (`grounding.py`)**: kiểm chứng mọi trích dẫn `[chunk_id]` có thật sự nằm trong tập chunk vừa truy xuất hay không; từ chối dứt khoát khi câu hỏi ngoài phạm vi tài liệu.
4. **An toàn AI, Logging & FastAPI (`security.py`, `service_and_eval.py`)**:
   - Chống **Direct & Indirect Prompt Injection** (lọc/cô lập chỉ thị độc hại ẩn bên trong tài liệu RAG bằng thẻ `<retrieved_context untrusted="true">`).
   - Che dữ liệu nhạy cảm **PII** (email, số điện thoại, `sk-...`, `Bearer ...`) trước khi ghi log JSON.
   - Giới hạn tần suất (**Rate Limiting** trả HTTP `429`) và giao diện `FastAPI`.
5. **Đánh giá 2 trục (`service_and_eval.py`)**: tách riêng `Retrieval Recall@K / MRR` với `Citation Precision / Answer Faithfulness / Refusal Accuracy`.

---

## 3. Lệnh chạy kiểm thử trên Windows 11 PowerShell

```powershell
# 1. Chạy trên starter/ (FAIL tại các TODO)
node scripts/resolve-python.mjs -- -m unittest discover -s projects/project-3-rag-system/starter/tests -t projects/project-3-rag-system/starter -v

# 2. Chạy trên reference/ (100% PASS trong cả .venv tối giản lẫn Python hệ thống!)
node scripts/resolve-python.mjs -- -m unittest discover -s projects/project-3-rag-system/reference/tests -t projects/project-3-rag-system/reference -v
```
