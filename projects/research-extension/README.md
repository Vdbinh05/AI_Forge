# University Research Extension: Dự án Nghiên cứu Đại học CV / VLM (`proj-research-ext`)

- **Phase**: Phase 11 — Phương pháp Nghiên cứu AI (`phase-11`)
- **Thời lượng ước tính**: `320 phút` (5.3 giờ — Tuần 21–22)
- **Môi trường thực thi**: `LOCAL_RTX4060_GPU` (RTX 4060 8GB VRAM / 16GB RAM, có phương án Colab T4 & WSL2 Docker cho NVIDIA TAO)
- **Kỹ năng rèn luyện**: `skill-research-methods`, `skill-transformers-vlm`, `skill-cv-seg-tao`

---

## 1. Phân biệt Cốt lõi: Nghiên cứu Khoa học Thật vs "Chỉ Chạy Script LoRA"

Nhiều sinh viên nhầm lẫn việc tải một notebook LoRA trên GitHub, đổi vài siêu tham số rồi thấy metric tăng nhẹ là "nghiên cứu AI". Thực tế, **chạy LoRA chỉ là một thao tác kỹ thuật (engineering tactic)** — KHÔNG phải nghiên cứu khoa học!

Một đề tài nghiên cứu đại học (NCKH / Khóa luận tốt nghiệp / chuẩn bị phỏng vấn NVIDIA & Qualcomm Research Residency) bắt buộc phải có:
1. **Câu hỏi nghiên cứu có thể kiểm chứng & bác bỏ (Falsifiable Research Question & Hypothesis)**: Phát biểu rõ giả thuyết có thể *sai* khi chạy thực nghiệm (ví dụ: *"LoRA rank r=8 trên lớp projection của CLIP có cải thiện Recall@5 cho truy vấn tiếng Việt so với dịch máy zero-shot khi giữ nguyên ngân sách tham số không?"*).
2. **Baseline công bằng & Ablation 1 biến (Controlled Baselines & One-Variable Ablations)**: So sánh trên cùng tập dữ liệu chia sạch, cùng tiền xử lý, chỉ thay đổi đúng 1 biến giữa các thí nghiệm.
3. **Đo độ bất định thống kê (Statistical Uncertainty)**: Không báo cáo kết quả từ 1 lần chạy seed `42` duy nhất! Phải báo cáo **mean ± std** qua nhiều seeds (ví dụ 3–5 seeds) và/hoặc **Bootstrap 95% Confidence Interval**, kèm phân tích **Worst-Group Accuracy / Failure Slices**.
4. **Kiểm soát biến nhiễu (Confounders & Threats to Validity)**: Phân tích xem cải thiện có phải do rò rỉ dữ liệu, độ dài câu, chênh lệch kích thước vật thể, hay tương quan giả (Spurious Shortcut) hay không.
5. **Thừa nhận Giới hạn trung thực (Honest Limitations)**: Nêu rõ phạm vi dữ liệu, giới hạn phần cứng 8GB VRAM và các điều kiện mà giả thuyết thất bại.

---

## 2. Cấu trúc thư mục

```text
research-extension/
├── README.md
├── README.template.md          # Mẫu báo cáo IMRaD (Introduction, Method, Results, Limitations)
├── RESEARCH_BLUEPRINTS.md      # Chi tiết 4 đề tài nghiên cứu ML/CV gợi ý cho sinh viên năm 3–4
├── research_blueprints.json    # Dữ liệu JSON có cấu trúc của 4 đề tài
├── benchmark_template.json     # Mẫu ghi bảng Ablation đa-seed (giá trị null)
├── hardware_profile.json       # Ước tính RTX 4060 8GB / 16GB RAM / WSL2 / Colab
├── starter/
│   ├── __init__.py
│   ├── research_eval.py        # Bộ tính mean±std, Bootstrap 95% CI, Paired Delta & Slice Bias Gap
│   └── run_ablation.py         # Khung chạy thí nghiệm đa seed CV (3x8x8 shortcut learning) + lượng tử hóa đối xứng INT8 (4x)
├── reference/
│   ├── __init__.py
│   ├── research_eval.py
│   └── run_ablation.py         # Script chạy thật >= 3 seeds và xuất ablation_results.json
└── tests/
    └── test_research_tools.py
```

---

## 3. Lệnh chạy kiểm thử công cụ thống kê nghiên cứu

```powershell
# Kiểm tra starter/ (FAIL tại các TODO)
node scripts/resolve-python.mjs -- -m unittest projects/research-extension/tests/test_research_tools.py -v

# Kiểm tra reference/ (100% PASS trong cả .venv lẫn Python hệ thống)
$env:AIFORGE_TARGET="reference"; node scripts/resolve-python.mjs -- -m unittest projects/research-extension/tests/test_research_tools.py -v; Remove-Item Env:\AIFORGE_TARGET
```
