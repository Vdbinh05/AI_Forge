# Grounded RAG System (Zero-API BM25/TF-IDF Baseline + Strict Citations + Security)

> **Lưu ý trung thực**: Các ô số liệu hiệu năng dưới đây là mẫu rỗng (`null`), chỉ điền sau khi tự chạy đánh giá trên tập tài liệu và bộ câu hỏi kiểm thử của bạn.

## 1. Phân biệt chế độ chạy
- **Retrieval-Only / Extractive Baseline** (Mặc định): Không dùng API LLM trả phí; chạy hoàn toàn cục bộ bằng BM25 + TF-IDF + trích xuất câu có mã `[chunk_id]`.
- **Optional Generative Adapter**: Tùy chọn kết nối Ollama/LLM cục bộ, luôn đi qua lớp hậu kiểm trích dẫn và từ chối thiếu bằng chứng.

## 2. Kết quả Đánh giá 2 Trục (Điền từ `benchmark_template.json`)
| Chế độ | Chunk Size / Overlap | Recall@3 | MRR | Citation Precision | Faithfulness | Refusal Accuracy |
|---|---|---|---|---|---|---|
| BM25 + TF-IDF (Extractive) | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` |
| Generative Adapter (Tùy chọn) | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` | `<null>` |

## 3. Phòng thủ Bảo mật đã kiểm thử
- Indirect Prompt Injection trong tài liệu HTML/Markdown (strip comments/scripts + bọc `<retrieved_context untrusted="true">`).
- Redact PII (`email`, `sk-...`, `Bearer ...`) trước khi ghi structured JSON log.
- Rate Limit theo `client_ip` trả về `429 Too Many Requests`.
