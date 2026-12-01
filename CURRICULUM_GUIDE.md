# AI Forge V2 — Curriculum & Career Track Guide

AI Forge V2 delivers a **125-lesson authored Vietnamese curriculum** (isolated from the **542-lesson read-only upstream reference archive** under `content/imported/`) designed around a **fixed 7 hours/week (`420 min/week`)** study budget across **22 scheduled weeks** (see [CURRICULUM_SPEC.md](docs/research/CURRICULUM_SPEC.md) for the activity totals and the Week 13 Computer Vision gate).

> **Review & Provenance Transparency:** `0 HUMAN_REVIEWED` across all `125` authored lessons (`VIETNAMESE_AUTHORED` / `AI_TECHNICALLY_REVIEWED`), `258` exercises, `153` glossary items, and `14` English readings. Upstream imported metadata in `content/imported/` carries `ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT`.

---

## 1. Curriculum Structure (14 Phases & Parallel Tracks)

### Core 12-Week Path (`phase-00` through `phase-06`, Weeks 1–12)
1. **Phase 0 (`phase-00`, 1 lesson + Diagnostic `assess-diag-00`)**: Learning IDE discipline, 420m/wk pacing, and 7-domain non-bypass diagnostic.
2. **Phase 1 — Python Recovery for C++ Learners (`phase-01`, 16 lessons + Mini-Project 1 + `assess-p01-mastery`)**:
   - Reference aliasing vs value copy (`is` vs `==`, `.copy()`, `deepcopy`), negative floor division, mutable default traps, comprehensions, OOP, exceptions, JSON/CSV, and `mini-01-cli-tracker`.
   - *QUICK_REVIEW placement*: Learners scoring >= 85% in Python Syntax (`D2`) & Code Repair (`D3`) skip basic syntax (`lesson-p01-01..08`) and start at `lesson-p01-09` (`QUICK_REVIEW` still keeps `p01-09..16`, Mini-Project 1, and `assess-p01-mastery`).
3. **Phase 2 — Developer Tooling, NumPy, pandas & SQLite (`phase-02`, 10 lessons + Mini-Project 2 + `assess-p02-mastery`)**:
   - PowerShell `;`, `.venv`, Git hygiene, NumPy broadcasting, pandas groupby, SQLite parameterized queries, and `mini-02-data-cleaner`.
4. **Phase 3 — Linear Algebra, Calculus, Probability & Optimization (`phase-03`, 10 lessons + Mini-Project 3 + `assess-p03-mastery`)**:
   - Vectors/cosine, matrix shapes, eigendecomposition, chain rule, Bayes, variance, gradient descent, and `mini-03-linalg-numpy-engine`.
5. **Phase 4 — Classical ML Hygiene & Evaluation (`phase-04`, 10 lessons + Mini-Project 4 + `assess-p04-mastery`)**:
   - Leakage-free splitting, linear/logistic regression, preprocessing pipelines, bias-variance, Precision/Recall/F1/PR-AUC, and `mini-04-sklearn-exp`.
6. **Phase 5 — PyTorch & Deep Learning Core (`phase-05`, 10 lessons + Mini-Project 5 + `assess-p05-mastery`)**:
   - Autograd (`zero_grad()`), `nn.Module`, CrossEntropy vs logits, AdamW/schedulers, `Dataset`/`DataLoader`, `eval()`/`no_grad()`, VRAM gradient accumulation, and `mini-05-pytorch-loop`.
7. **Phase 6 — Computer Vision Core & Portfolio Project 1 (`phase-06`, 10 lessons + `proj-1-image-classifier` + `assess-p06-mastery`)**:
   - HWC vs CHW tensors, augmentation (`color_jitter` + flip on `train` only), Conv2D/Pooling, SmallCNN, ResBlocks, transfer learning/fine-tuning, confusion/ECE/saliency error analysis.
   - `proj-1-image-classifier` runs smoothly across Week 12 (split + baseline/transfer, `180m`) and Week 13 (polish, error analysis, `100m`).

### Post-Week-12 Career & Research Extension (`phase-07` through `phase-11`, Weeks 13–22)
8. **Phase 7 — Embeddings, Visual Search, FAISS & Milvus (`phase-07`, 8 lessons + `proj-2-visual-search` + `assess-p07-mastery`)**:
   - Cosine vs L2 equivalence, Exact kNN, ANN (IVF/PQ/HNSW), `faiss-cpu`, Milvus Lite/Standalone, OpenCLIP & Attention/InfoNCE intuition bridge.
9. **Phase 8 — RAG Systems, Citations, FastAPI & AI Security (`phase-08`, 8 lessons + `proj-3-rag-system` + `assess-p08-mastery`)**:
   - Markdown chunking, sparse BM25/TF-IDF + dense vector + RRF hybrid retrieval, strict `[chunk_id]` citation verification, insufficient-evidence refusal, English/Vietnamese prompt-injection defense, PII redaction.
10. **Phase 9 — Transformers, ViT, VLMs & LoRA/QLoRA (`phase-09`, 8 lessons + `assess-p09-mastery`)**:
    - Causal attention masks, positional embeddings, ViT patch tokens, CLIP contrastive pretraining, cross-attention resamplers, LoRA rank freezing & 8GB VRAM QLoRA memory math.
11. **Phase 10 — Detection, Segmentation, SAM & NVIDIA TAO (`phase-10`, 6 lessons + `assess-p10-mastery`)**:
    - Box NMS, IoU/Dice, UNet skip concatenation, Panoptic fusion, SAM prompt-cache embeddings, WSL2/Docker NVIDIA TAO workflows.
12. **Phase 11 — Research Methods & University Research Extension (`phase-11`, 6 lessons + `proj-research-ext` + `assess-p11-mastery`)**:
    - Falsifiable RQs, controlled single-variable ablations, multi-seed uncertainty (`mean ± std`, Bootstrap 95% CI, Worst-Group / Slice Bias Gap), reproducible multi-seed `run_ablation.py`.

### Parallel Tracks (`track-a`, `track-b`)
- **Track A (`track-a`, 10 DSA lessons + `assess-dsa-mastery`)**: Big-O, Sliding Window, HashMap, Stack, Recursion/Backtracking, Heaps, Trees/BST, BFS/Bipartite, Kahn/Dijkstra, 2D DP + 15–20 timed 25-minute interview drills.
- **Track B (`track-b`, 12 lessons + 14 weekly English readings + `assess-eng-mastery`)**: Python tracebacks, PyTorch runtime errors, Git/SemVer docs, `153` bilingual C++ -> AI glossary cards, and SM-2 spaced repetition.

---

## 2. Career Alignment & Epistemic Labels (`/career`)

Requirements in `CAREER_SKILL_MATRIX.json` explicitly tag source evidence without fabricating hiring probabilities:
- **FPT AI Engineer Intern** (`VERIFIED_MANDATORY`, `HISTORICAL`, `INFERRED_PREPARATION`)
- **NVIDIA AI Research Intern — TAO Multi-Modal** (`VERIFIED_MANDATORY`, `VERIFIED_PREFERRED`)
- **Qualcomm AI Research Residency** (`VERIFIED_MANDATORY` GPA `>= 3.2/4.0`, `UNKNOWN_UNVERIFIED` future cohort dates/quotas)
