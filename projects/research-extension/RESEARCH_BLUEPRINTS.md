# 4 Đề Tài Nghiên Cứu Đại Học (University ML/CV Research Blueprints)

Tài liệu này trình bày 4 đề cương nghiên cứu thực tế, khả thi trên phần cứng laptop **RTX 4060 8GB VRAM / 16GB RAM** (hoặc Google Colab T4), xuất phát trực tiếp từ 3 Portfolio Projects của lộ trình AI Forge V2.

---

## Đề tài 1: Truy xuất Ảnh Văn bản Song ngữ Việt–Anh trong Giới hạn 8GB VRAM (`bp-vi-clip-retrieval`)
- **Câu hỏi nghiên cứu (RQ)**: Trong giới hạn 8GB VRAM, việc tinh chỉnh adapter **LoRA** hạng thấp (`rank=8..16`) trên bộ mã hóa văn bản nhẹ (hoặc chiếu không gian đa ngôn ngữ) có đạt **Recall@5** và **mAP** vượt trội một cách có ý nghĩa thống kê so với pipeline **dịch máy Việt->Anh + OpenCLIP Zero-Shot** trên truy vấn chứa thuật ngữ/văn hóa Việt Nam hay không?
- **Nền tảng tài liệu (Literature Background)**: Radford et al. (*Learning Transferable Visual Models From Natural Language Supervision*, CLIP, 2021); Hu et al. (*LoRA: Low-Rank Adaptation of Large Language Models*, 2021); tài liệu OpenCLIP & Sentence-Transformers đa ngôn ngữ.
- **Giả thuyết (Hypothesis)**: Với các truy vấn chứa danh từ riêng/khái niệm địa phương hoặc từ ghép tiếng Việt dễ dịch sai nghĩa (ví dụ *"áo dài"*, *"bánh mì"*, *"chợ nổi"*), tinh chỉnh LoRA nhẹ sẽ vượt phương pháp dịch máy + CLIP Zero-Shot về Recall@5; ngược lại với danh từ phổ quát (*"con chó"*, *"xe ô tô đỏ"*), mức chênh lệch sẽ nhỏ hơn sai số tin cậy.
- **Dữ liệu & Bản quyền**: Tập con ảnh có chú thích song ngữ/mô tả tự tạo hoặc tập công khai giấy phép mở (như Flickr30k/COCO captions kèm bản dịch kiểm định thủ công 300–500 cặp câu Việt–Anh sạch cho tập `val/test`), kiểm tra rò rỉ trùng ảnh giữa `train/val/test`.
- **Baselines đối chứng**: (B0) BM25 trên thẻ metadata; (B1) Dịch Việt->Anh + OpenCLIP ViT-B/32 Zero-Shot; (B2) Linear Projection trên embedding đóng băng.
- **Thiết kế Thực nghiệm & Ablation**: Khóa ảnh và kiến trúc backbone ViT-B/32; thay đổi từng biến: (1) phương pháp (Zero-Shot Translate vs Linear Probe vs LoRA `r=4, 8, 16`), (2) tỷ lệ dữ liệu huấn luyện (25%, 50%, 100%). Chạy ít nhất 3 seeds `[42, 43, 44]`.
- **Thước đo & Độ bất định**: `Recall@1`, `Recall@5`, `mAP@10` (Mean ± Std trên 3 seeds + Bootstrap 95% CI), và tách 2 slice: `universal_nouns` vs `culture_specific_terms`.
- **Ước lượng tài nguyên**: Đóng băng vision encoder và cache sẵn image embeddings giúp LoRA chỉ tốn ~2.5–4.5 GB VRAM (ước tính) trên RTX 4060 8GB, hoàn thành trong vài chục phút mỗi seed.
- **Biến nhiễu (Confounders)**: Chất lượng công cụ dịch máy đầu vào, độ dài khác nhau giữa câu tiếng Việt và tiếng Anh, rò rỉ câu chú thích tương đồng giữa các ảnh cùng cảnh.
- **Tái lập (Reproducibility)**: Lưu `seed`, hash tập chia, config JSON, và script đánh giá Bootstrap CI cố định.
- **Giới hạn & Vì sao đây là nghiên cứu thật (không chỉ chạy LoRA)**: Không khẳng định "VLM mới tốt nhất"; công nhận tập mẫu tiếng Việt nhỏ có phương sai cao. Điểm nghiên cứu nằm ở **so sánh có kiểm soát với baseline dịch máy**, **tách slice theo ngữ nghĩa văn hóa**, và **kiểm tra trường hợp LoRA làm mất khả năng zero-shot tổng quát (catastrophic forgetting)**.

---

## Đề tài 2: Đánh đổi Recall–Latency–RAM của Chỉ mục ANN trên Phần cứng Tiêu dùng 16GB RAM (`bp-ann-8gb-benchmark`)
- **Câu hỏi nghiên cứu (RQ)**: Với kho vector ảnh đa phương thức cỡ `50k–500k` vector (512 chiều), cấu hình **IVF-Flat**, **IVF-PQ**, và **HNSW** đạt đường cong đánh đổi Pareto ra sao về `Recall@10`, `p95 Latency` và mức chiếm dụng `RAM` dưới giới hạn thực tế 16GB RAM trên Windows 11 (`faiss-cpu`)?
- **Nền tảng tài liệu**: Jégou et al. (*Product Quantization for Nearest Neighbor Search*, TPAMI 2011); Malkov & Yashunin (*Efficient and robust approximate nearest neighbor search using HNSW graphs*, TPAMI 2018); tài liệu FAISS chính thức.
- **Giả thuyết**: Khi bộ nhớ RAM cấp cho chỉ mục bị giới hạn chặt (`<= 512 MB`), `IVF-PQ` cho phép lưu kho lớn hơn mà không tràn RAM nhưng chịu suy giảm Recall mạnh ở truy vấn có phân bố gần nhau (hubness/anisotropy) so với `IVF-Flat` và `HNSW`.
- **Dữ liệu & Bản quyền**: Embeddings trích xuất từ bộ ảnh giấy phép mở (như CIFAR/OpenImages subset hoặc synthetic clustered embeddings có kiểm chứng độ khó góc Cosine).
- **Baselines**: `ExactNumpyIndex` / `faiss.IndexFlatIP` (Ground-Truth Recall = 1.0).
- **Thiết kế Thực nghiệm & Ablation**: Quét lưới có kiểm soát từng tham số: `nprobe ∈ {1, 2, 4, 8, 16}` cho IVF, số sub-quantizer `M ∈ {16, 32, 64}` cho PQ, và `efSearch ∈ {16, 32, 64, 128}` cho HNSW; cố định tập truy vấn kiểm thử và warmup cache trước khi đo latency.
- **Thước đo & Độ bất định**: `Recall@10` so với Exact Flat, `p50/p95 Query Latency (ms)` lặp nhiều lần, `Peak RSS RAM (MB)`, và biểu đồ đường biên Pareto.
- **Ước lượng tài nguyên**: Chạy hoàn toàn trên CPU + `faiss-cpu` Windows 11 (ước tính 0.5–4 GB RAM tùy cỡ N).
- **Biến nhiễu**: Cold-start OS page cache vs warm cache, luồng nền Windows làm nhiễu p95 latency, ảnh hưởng của chuẩn hóa L2 trước khi xây index.
- **Tái lập**: Ghim số luồng `omp_set_num_threads`, seed k-means training của IVF/PQ, và chạy 3 lần đo độc lập lấy trung vị + IQR latency.
- **Giới hạn & Khác biệt nghiên cứu**: Thực nghiệm trên máy đơn không phản ánh kiến trúc phân tán nhiều node; giá trị khoa học nằm ở **phân tích định lượng sự sụp đổ của lượng tử hóa PQ dưới phân bố vector không đồng nhất (anisotropic embeddings)** chứ không chỉ chạy `pip install faiss-cpu`.

---

## Đề tài 3: Thích nghi Miền, Đường tắt Ngữ cảnh & Hiệu chuẩn Độ tự tin dưới Domain Shift (`bp-domain-shift-calibration`)
- **Câu hỏi nghiên cứu (RQ)**: Khi chuyển bộ phân loại ảnh (ResNet-18 / ConvNeXt-Tiny) từ miền nguồn (`in-distribution`) sang miền bị dịch chuyển có nhiễu nền (`domain shift` / `spurious background`), **Temperature Scaling** kết hợp cân bằng nhóm có giảm được **ECE (Expected Calibration Error)** và cải thiện **Worst-Group Accuracy** tốt hơn chuẩn hóa ERM thông thường hay không?
- **Nền tảng tài liệu**: Guo et al. (*On Calibration of Modern Neural Networks*, ICML 2017); Sagawa et al. (*Distributionally Robust Neural Networks for Group Shifts*, ICLR 2020); tài liệu CS231n.
- **Giả thuyết**: ERM chuẩn đạt Accuracy tổng thể cao nhưng bị **overconfident** nặng (`ECE` tăng vọt) và sụp đổ `Worst-Group Accuracy` trên nhóm ảnh đảo ngược nền; hậu hiệu chuẩn Temperature Scaling sửa được ECE nhưng *không* tự cải thiện được thứ hạng dự đoán `Worst-Group` nếu không can thiệp vào dữ liệu/trọng số huấn luyện.
- **Dữ liệu & Bản quyền**: Tập ảnh có gắn metadata phân nhóm nền/ánh sáng (ví dụ Waterbirds/PACS benchmark hoặc bộ ảnh tự tạo có kiểm soát tỷ lệ tương quan nền 90% trên train và 10% trên test nghịch).
- **Baselines**: (B0) ERM chuẩn trên ResNet-18; (B1) ERM + Data Augmentation; (B2) ERM + Post-hoc Temperature Scaling; (B3) Group Reweighting / Upweighting nhóm thiểu số.
- **Thiết kế Thực nghiệm & Ablation**: So sánh công bằng cùng backbone ResNet-18, cùng số epoch và ngân sách LR qua 3 seeds; tách 1 tập validation sạch để fit duy nhất tham số nhiệt độ $T > 0$.
- **Thước đo & Độ bất định**: `Overall Accuracy`, `Worst-Group Accuracy`, `Bias Gap` (`max_group - min_group`), và `ECE` (Mean ± Std trên 3 seeds).
- **Ước lượng tài nguyên**: ResNet-18 ở `224x224` AMP `fp16` ước tính tốn ~1.5–2.5 GB VRAM trên RTX 4060 8GB.
- **Biến nhiễu**: Lỗi nhãn nhóm, kích thước nhóm thiểu số quá nhỏ làm phương sai Bootstrap lớn.
- **Tái lập**: Cố định split theo `group_id`, lưu riêng tập `val` dùng fit $T$ (không chạm tập `test`).
- **Giới hạn & Khác biệt nghiên cứu**: Phân biệt rạch ròi giữa **calibration (`ECE`)** và **robustness (`Worst-Group Accuracy`)** — chứng minh bằng thực nghiệm rằng tăng độ tự tin hợp lý khác hoàn toàn với chống học đường tắt!

---

## Đề tài 4: Đánh giá Độ nhạy Prompt & Phân vùng Biên Vật thể nhỏ của Mô hình Phân vùng Nhẹ (`bp-lightweight-sam-eval`)
- **Câu hỏi nghiên cứu (RQ)**: Trên các vật thể có kích thước nhỏ (`< 5%` diện tích ảnh) hoặc biên mờ, mô hình phân vùng nhẹ kiểu **SAM / MobileSAM** nhạy cảm đến mức nào với sai số vị trí prompt điểm/hộp (`point/box jitter`), và hiệu năng Mask IoU/Dice khác biệt ra sao so với mô hình chuyên biệt (như U-Net/Mask2Former hoặc pipeline **NVIDIA TAO** trong WSL2)?
- **Nền tảng tài liệu**: Kirillov et al. (*Segment Anything*, ICCV 2023); Zhang et al. (*Faster Segment Anything / MobileSAM*, 2023); tài liệu NVIDIA TAO Toolkit & Metrics IoU/Dice.
- **Giả thuyết**: Khi diện tích vật thể giảm xuống dưới 5% khung hình và prompt hộp bị lệch `±10%` kích thước, **Boundary IoU** và **Dice** của mô hình zero-shot nhẹ sẽ giảm nhanh hơn đáng kể so với vật thể lớn vì mất thông tin chi tiết ở bản đồ đặc trưng độ phân giải thấp (`1/16` kích thước gốc).
- **Dữ liệu & Bản quyền**: Tập con phân vùng công khai giấy phép mở (như Pascal VOC / COCO val subset hoặc bộ mặt nạ vật thể nhỏ có nhãn ground-truth mask).
- **Baselines**: (B0) Mô hình phân vùng nhẹ truyền thống không prompt (U-Net nhỏ); (B1) MobileSAM / SAM ViT-B với prompt tâm chuẩn; (B2) So sánh tham chiếu cấu hình phân vùng qua NVIDIA TAO Toolkit (chạy trên WSL2/Docker nếu có).
- **Thiết kế Thực nghiệm & Ablation**: Giữ nguyên trọng số đóng băng để đo **Prompt Sensitivity**: nhiễu hóa vị trí điểm click (`0px, 5px, 10px`) và co giãn bounding box (`0%, ±10%, ±20%`); phân tích theo 3 nhóm kích thước vật thể (`Small`, `Medium`, `Large`).
- **Thước đo & Độ bất định**: `Mask IoU`, `Dice Coefficient`, và `Boundary IoU` (Mean ± Bootstrap 95% CI trên từng nhóm kích thước).
- **Ước lượng tài nguyên**: Suy luận MobileSAM/SAM ViT-B `fp16` ước tính dùng ~2.5–5.5 GB VRAM trên RTX 4060 8GB (lưu ý: huấn luyện lại toàn bộ SAM ViT-H vượt quá 8GB VRAM và phải dùng Colab/A100 hoặc chỉ đánh giá suy luận/adapter nhẹ; NVIDIA TAO yêu cầu WSL2 + Docker + NVIDIA Container Toolkit).
- **Biến nhiễu**: Độ chính xác của chính ground-truth polygon (nhãn vẽ thô ở biên), tỷ lệ khía cạnh ảnh khi resize về `1024x1024`.
- **Tái lập**: Lưu seed nhiễu prompt và toàn bộ tọa độ prompt JSON để bất kỳ ai chạy lại đều khớp từng pixel.
- **Giới hạn & Khác biệt nghiên cứu**: Đây là nghiên cứu **đánh giá độ bền vững và phân tích lỗi hình học có kiểm soát (Controlled Robustness & Failure Analysis)** — đòi hỏi thiết kế phép thử nhiễu prompt hệ thống và phân tích giới hạn kiến trúc thay vì chỉ chạy inference mẫu của SAM.
