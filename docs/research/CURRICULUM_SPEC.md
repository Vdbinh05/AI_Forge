# AI Forge V2 — Curriculum Architecture & Pedagogical Specification

- **Version**: `1.0.0`
- **Graph Source of Truth**: `content/curriculum/CURRICULUM_GRAPH.json`
- **Schedule Source of Truth**: `content/curriculum/WEEKLY_PLAN.json`
- **Career Mapping**: `content/career/CAREER_SKILL_MATRIX.json`
- **External Catalog**: `content/resources/SOURCE_CATALOG.json`

---

## 1. Three-Layer Curriculum Architecture

AI Forge V2 strictly separates competency definitions from instructional modules/units and mastery verification:

1. **Layer 1 — Competency / Skill Layer (`25` Skills)**:
   - Covers `skill-diagnostic-baseline`, Python recovery (`skill-py-*`), Engineering/Data (`skill-git-cli`, `skill-data-numpy-pandas`, `skill-sql-api`), Math (`skill-math-*`), Classical ML (`skill-ml-*`), Deep Learning (`skill-dl-pytorch`), Computer Vision & Visual Search (`skill-cv-*`), RAG & Production (`skill-rag-engineering`, `skill-fastapi-docker`), Transformers/VLM (`skill-transformers-vlm`), Research (`skill-research-methods`), Track A DSA (`skill-dsa-*`), and Track B English (`skill-eng-technical`).
   - Every skill links directly to target roles in `CAREER_SKILL_MATRIX.json`.
2. **Layer 2 — Module, Lesson & Practice Layer (`25` Modules, `125` Core Lessons)**:
   - `25` canonical `Module` groups (`mod-*`) organize Phase 0 (`1`), Phase 1 (`16`), Phase 2 (`10`), Phase 3 (`10`), Phase 4 (`10`), Phase 5 (`10`), Phase 6 (`10`), Phase 7 (`8`), Phase 8 (`8`), Phase 9 (`8`), Phase 10 (`6`), Phase 11 (`6`), Track A DSA (`10`), and Track B Technical English (`12`).
   - Total = **125 focused core lessons** organized as a strict Directed Acyclic Graph (`0` cycles, `0` dangling prerequisites, `100%` root reachability, strict phase monotonicity).
   - **Canonical Pedagogical Ordering Verified**:
     - Phase 4 starts with `lesson-p04-01` (*Train/Val/Test Split, Cross-Validation & Data Leakage*) *before* Linear Regression (`02`), Logistic Regression (`03`), K-Means/PCA (`05`), and Ensembles (`09`). Phase 2 `lesson-p02-08` (*Data Cleaning & Scaling*) teaches scaling mechanics with an explicit anti-leakage boundary warning deferring fit-on-train discipline to `lesson-p04-01`.
     - Phase 6 builds and shape-tests a small CNN from scratch (`lesson-p06-05`) *before* introducing modern architectures (`lesson-p06-06`: ResNet, MobileNet, ConvNeXt-Tiny).
     - Phase 10 teaches Bounding-Box IoU inside `lesson-p10-01` (*Object Detection, Bounding Boxes, Box IoU & NMS*) prior to NMS, and focuses `lesson-p10-03` on Mask IoU, Dice Coefficient & Boundary mAP.
3. **Layer 3 — Assessment & Project Mastery Layer (`14` Structural Gate Assessments + `9` Projects)**:
   - `assess-diag-00` + `13` Exam-Mode Mastery Gates (`assess-p01-mastery`..`assess-p11-mastery`, `assess-dsa-mastery`, `assess-eng-mastery`) are **wired as non-sink structural DAG gates** (e.g., `assess-diag-00` gates Phase 1 & Track B; `assess-p03-mastery` gates both Phase 4 and Phase 5; `assess-p10-mastery` + `assess-eng-mastery` gate Phase 11; `assess-p11-mastery` + `lesson-p09-08` + `lesson-p10-06` + `proj-2-visual-search` gate `proj-research-ext`).
   - `5` Phase Mini-Projects (`mini-p01-cli-tracker`, `mini-p02-data-cleaner`, `mini-p03-linalg-numpy-engine`, `mini-p04-sklearn-exp`, `mini-p05-pytorch-loop`) gate their phase mastery assessments.
   - `3` Complete Portfolio Projects (`proj-1-image-classifier`, `proj-2-visual-search`, `proj-3-rag-system`) gate `assess-p06..08-mastery`.
   - `1` University Research Extension (`proj-research-ext`).

---

## 2. Thời lượng chuẩn và điều kiện tiên quyết

Lịch chuẩn lấy thời lượng từ từng hoạt động trong [WEEKLY_PLAN.json](../../content/curriculum/WEEKLY_PLAN.json). Mỗi tuần có tối đa 420 phút. Thời lượng bao gồm đọc bài, thực hành code, ôn tập, tiếng Anh kỹ thuật, thuật toán, bài đánh giá và dự án. Lịch thích ứng giữ trần thời gian đã chọn và kéo dài lộ trình khi cần học bổ sung.

| Chỉ số | Giá trị |
|---|---:|
| Tổng phút tuần 1–12 | 4680 |
| Tổng phút toàn lịch | 8515 |
| Tuần hoàn tất Image Classifier | 13 |
| Tuần đánh giá Computer Vision | 13 |

Tuần 1–3 phục hồi Python, tuần 4–5 học nền tảng kỹ thuật và dữ liệu, tuần 6–7 học toán cho AI và bắt đầu Machine Learning cổ điển. Tuần 8–11 tiếp tục Machine Learning, PyTorch và Computer Vision. Tuần 12 có 180 phút cho phần đầu dự án Image Classifier. Tuần 13 có 100 phút để hoàn tất dự án và 40 phút để làm cổng Computer Vision ngay sau đó. Tổng thời lượng dự án là 280 phút. Chặng hướng nghiệp và nghiên cứu tiếp tục đến tuần 22.

Người học có thể mở trước bài học hoặc xem thông tin của bài đánh giá. Đề đánh giá chính thức mở khi hồ sơ đã có các điều kiện tiên quyết trong [CURRICULUM_GRAPH.json](../../content/curriculum/CURRICULUM_GRAPH.json). Một bài học được tính vào lộ trình khi đánh dấu đã đọc hoặc có bài tập đạt độc lập. Dự án được tính khi có xác nhận hoàn thành và đủ mốc kiểm chứng. Nút **Học tiếp** xét từng điều kiện theo lộ trình. Bài chẩn đoán có thể làm ngay, còn bài định hướng vẫn là một bước bắt buộc trong lịch. Nhánh ôn nhanh tuần đầu thay thế tín chỉ cho tám bài Python cơ bản theo kết quả chẩn đoán.

Khi nhập bản sao lưu, ứng dụng giữ lịch sử, lời giải, ghi chú và mốc dự án rồi xác định lại trạng thái thông thạo dựa trên bằng chứng hiện có trên máy.

---

## 3. C++ -> Python Bridge Pedagogy (Phase 1)

Because the learner already understands C++ loops, functions, arrays, and conditionals, Phase 1 eliminates patronizing beginner fluff and directly targets the cognitive mismatch points between C++ and Python:

1. **Memory & Binding**: C++ typed value semantics (`int a = b;`) vs Python name binding (`a = b` aliasing the same mutable `list` object; `is` vs `==`; shallow vs `copy.deepcopy`).
2. **Containers**: C++ `std::vector` -> Python `list` + slicing `[start:stop:step]`; C++ `std::unordered_map` -> `dict` (hashability rules); C++ `std::pair`/`struct` -> `tuple` & `@dataclass`.
3. **Iteration & Expressions**: C++ index `for (int i=0; i<n; ++i)` -> `for x in items`, `enumerate()`, `zip()`, and list/dict comprehensions; avoiding `O(N^2)` string concatenation inside loops.
4. **Functions & Traps**: Mutable default arguments (`def f(x=[])` trap), LEGB scoping vs C++ block scope, `*args`/`**kwargs`.
5. **Errors & OOP**: Compile-time type errors vs runtime exceptions (`try/except/else/finally`), reading Python tracebacks bottom-up, `class` / `self` / dunder methods vs C++ `this`.
6. **Vectorization Mindset**: Replacing nested C++ pixel/matrix loops with NumPy broadcasting and vector operations (`Phase 2 -> Phase 3`).

---

## 4. 27-Point Core Lesson Pedagogical Template

Every authored core lesson (`content/lessons/`) follows the complete 27-point structure:
1. Title (Vietnamese + English term)
2. Estimated total learning time
3. Skill IDs
4. Prerequisites (clickable DAG links)
5. Measurable learning objectives
6. Why it matters
7. Career relevance (FPT / NVIDIA / Qualcomm / Research)
8. Quick recall of prior knowledge (spaced micro-check)
9. Everyday analogy
10. Accurate technical definition (with first-time EN->VI terminology note)
11. Detailed step-by-step explanation (including KaTeX math & visual diagrams)
12. Worked example (hand-traceable on small numbers)
13. Runnable code example (browser Pyodide or labeled local `.venv`)
14. Important code explanations (line/block invariants)
15. Expected output (exact deterministic output)
16. Common misconceptions
17. Common errors (typical beginner & C++-transfer bugs)
18. Debugging instructions (how to isolate & fix without asking an AI)
19. Guided practice (scaffolded step)
20. Independent practice (cold-start / predict-output / bug-hunt)
21. Progressive hints (6 authored levels L1–L6)
22. Reference solution (gated behind L6 confirmation)
23. Quiz / knowledge checks
24. Mastery gate rule
25. Vocabulary (bilingual glossary entries)
26. Verified source references (`SOURCE_CATALOG.json` links)
27. Recommended review activity (spaced repetition prompt)

---

## 5. Exercise Diversity & Anti-AI-Dependency Standards

Every phase combines **5 exercise modalities** (`L1–L5`) so learners cannot survive by copying code:
- **L1 — Concept Check (MCQ / Multi-Select)**: Probes conceptual traps (e.g., data leakage, accuracy paradox, normalization before vs after split).
- **L2 — Predict-the-Output (Closed-Book Trace)**: Learner must predict exact output/shape/value of a 5–12 line snippet *before* running Pyodide (targets AI-dependency directly).
- **L3 — Fill-in-the-Blank / Invariant Completion**: Complete missing gradient update, slicing index, or PyTorch `eval()`/`no_grad()` lines.
- **L4 — Bug Hunt / Broken Code Repair**: Localize and fix seeded logic, shape, off-by-one, or leakage bugs verified against unit tests.
- **L5 — Cold-Start Implementation + Edge Tests**: Write functions/classes from specification in blank editor; validated against visible + hidden test suites (and verified during build via **negative mutant testing** so buggy solutions fail!).

---

## 6. Academic Rigor & Windows 11 / RTX 4060 8GB Hardware Discipline

1. **Math/ML/CV Integrity**:
   - Explicitly distinguish **Cosine Similarity** vs **L2 distance** (equivalence only holds strictly up to monotonic ranking on **L2-normalized** embeddings).
   - Enforce **zero data leakage**: scalers, imputers, PCA, and oversamplers fit ONLY on training folds inside scikit-learn `Pipeline`; data augmentation runs ONLY on train splits, never validation/test.
   - Distinguish **semantic** vs **instance** vs **panoptic segmentation**, **retrieval Recall@K/mAP** vs **RAG answer faithfulness**, and **Pyodide browser math toys** vs **real PyTorch training**.
2. **Windows 11 + Python 3.13.2 + RTX 4060 8GB VRAM + 16GB RAM**:
   - Local `.venv` setup uses PowerShell `;` separators, never global installs.
   - PyTorch scripts use small/tiny backbones (`ResNet-18`, `MobileNetV3-Small`, `ConvNeXt-Tiny`, `ViT-Small`, LoRA rank `8–16` on frozen CLIP/VLM backbones), `batch_size` `8–32`, `torch.amp.autocast('cuda')`, and Windows-safe `DataLoader(num_workers=0..2)` to prevent 16GB RAM / multiprocessing spawn OOMs.
   - **FAISS**: Explicitly uses `faiss-cpu` on Windows 11 (`faiss-gpu` is unavailable natively on Windows pip).
   - **Milvus**: Supports Milvus Lite / file-backed local prototyping and notes Docker Desktop / WSL2 for full standalone Milvus.
   - **NVIDIA TAO Toolkit**: Explicitly documents that NVIDIA TAO container workflows require **Linux or Windows 11 WSL2 + Docker + NVIDIA Container Toolkit**, not native PowerShell.

---

## 7. Upstream Reference Archive Policy

The 542 imported upstream lessons (`content/imported/` from `rohitg00/ai-engineering-from-scratch` commit `f5c9b4ac005ef93cc2200b565387f658660859e9`) are preserved as a **MIT-licensed, searchable, read-only reference library** labeled honestly as `ORIGINAL_ENGLISH` and `UNREVIEWED_IMPORT`. They complement—never replace or overwrite—the 125 authored Vietnamese core lessons in `content/lessons/`.
