# [Tên Đề Tài Nghiên Cứu] — Báo Cáo Thực Nghiệm IMRaD

> **Lưu ý trung thực**: Không điền các từ ngữ phóng đại (*"chứng minh tuyệt đối"*, *"đột phá 100%"*). Mọi kết luận phải gắn với phạm vi tập dữ liệu và ràng buộc phần cứng thực đo.

## 1. Abstract & Introduction
- **Bối cảnh & Khoảng trống (Research Gap)**: `<Tóm tắt vấn đề và giới hạn của các phương pháp hiện tại>`
- **Câu hỏi nghiên cứu (RQ)** & **Giả thuyết có thể bác bỏ (Hypothesis)**: `<Phát biểu RQ và H1 vs H0>`

## 2. Related Work (Tổng quan tài liệu)
- `<Tổng hợp 4–6 bài báo gốc liên quan, nêu rõ điểm mạnh/yếu tương đối>`

## 3. Method & Experimental Setup
- **Dataset & License**: `<Tên dataset, số mẫu train/val/test, kiểm tra group split không rò rỉ>`
- **Baselines**: `<Baseline 0 (đơn giản) và Baseline 1 (chuẩn)>`
- **Ablation Matrix**: `<Bảng liệt kê các biến thay đổi từng yếu tố một>`
- **Hardware & Reproducibility**: `<Seeds [42, 43, 44], RTX 4060 8GB / Colab, thời lượng thực đo>`

## 4. Results & Statistical Uncertainty
| Cấu hình | Metric chính (Mean ± Std, 3 seeds) | Bootstrap 95% CI | Worst-Group Slice | VRAM Peak (MB) |
|---|---|---|---|---|
| Baseline | `<null>` | `<null>` | `<null>` | `<null>` |
| Phương pháp đề xuất | `<null>` | `<null>` | `<null>` | `<null>` |

## 5. Error Analysis, Confounders & Limitations
- **Phân tích lỗi**: `<Phân tích các mẫu thất bại nặng nhất>`
- **Biến nhiễu (Confounders)**: `<Ví dụ: độ dài text, ánh sáng nền, kích thước vật thể>`
- **Giới hạn & Đạo đức (Limitations & Ethics)**: `<Nêu rõ điều kiện mô hình chưa khái quát được>`
