# AI Forge V3 — Curriculum & Dual Career Track Guide

AI Forge V3 delivers a **135-lesson authored Vietnamese active curriculum** across **15 phases & parallel tracks** (strictly isolated from the **542-lesson read-only upstream reference archive** under `content/imported/`), designed around an adaptive **`60..420 min/week`** study budget across two career paths:
- **AI Engineer Path (`AI_ENGINEER`)**: **22 scheduled baseline weeks** (`4,600` min in Core Weeks 1–12; `8,520` min across Weeks 1–22, plus optional modern AI Engineering modules `lesson-p08-09..10`; see [CURRICULUM_SPEC.md](docs/research/CURRICULUM_SPEC.md)).
- **Practical Data Analyst Path (`DATA_ANALYST`)**: **6 scheduled baseline weeks total** (`DA_WEEKLY_PLAN.json`, `2,370` min at `420 min/week`), reusing the shared Python/Data/SQL foundation (`phase-00..02`) and branching directly into `~2` specialized analytics weeks (`690` study minutes across `lesson-da-01..08`, `proj-4-da-ecommerce`, and `assess-da-mastery`) with zero Deep Learning or GPU prerequisite.

> **Review & Provenance Transparency:** `0 HUMAN_REVIEWED` across all `135` active lessons (`VIETNAMESE_AUTHORED` / `AI_TECHNICALLY_REVIEWED`), `460` exercises (`352` coding `>= 3` test cases + `108` choice, `660` negative mutants, `135/135 = 100%` lesson variant coverage), `15` assessments, `10` studio projects, `165` glossary items, `50` HTTP-200 verified sources, and `14` English readings. Upstream imported metadata in `content/imported/` carries `ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT`. Run `npm run audit:inventory` to verify live counts directly from the active loader.

---

## 1. Curriculum Structure (15 Phases & Parallel Tracks)

### Shared Foundation & Core 12-Week AI Path (`phase-00` through `phase-06`, Weeks 1–12)
1. **Phase 0 (`phase-00`, 1 lesson + Diagnostic `assess-diag-00`)**: Learning IDE discipline, `60..420m/wk` pacing, and 7-domain non-bypass diagnostic.
2. **Phase 1 — Python Recovery for C++ Learners (`phase-01`, 16 lessons + `mini-01-cli-tracker` + `assess-p01-mastery`)**:
   - Reference aliasing vs value copy (`is` vs `==`, `.copy()`, `deepcopy`), negative floor division, mutable default traps, comprehensions, OOP, exceptions, JSON/CSV.
   - *QUICK_REVIEW placement*: Learners scoring `>= 0.85` in both Python Syntax (`D2`) & Code Repair (`D3`) skip basic syntax (`lesson-p01-01..08`) and start at `lesson-p01-09`.
3. **Phase 2 — Developer Tooling, NumPy, pandas & SQLite (`phase-02`, 10 lessons + `mini-02-data-cleaner` + `assess-p02-mastery`)**:
   - PowerShell `;`, `.venv`, Git hygiene, NumPy broadcasting, pandas groupby, grain & JOIN fan-out checks, SQLite parameterized queries, and end-to-end dirty CSV cleaning.
4. **Phase 3 — Linear Algebra, Calculus, Probability & Optimization (`phase-03`, 10 lessons + `mini-03-linalg-numpy-engine` + `assess-p03-mastery`)**:
   - Stage-specific Math micro-checks (`MATH_LINALG`, `MATH_CALCULUS`, `MATH_PROB_STATS`) let learners with university math verify readiness or insert targeted 30-minute remedials.
5. **Phase 4 — Classical ML Hygiene & Evaluation (`phase-04`, 10 lessons + `mini-04-sklearn-exp` + `assess-p04-mastery`)**:
   - Group/temporal leakage-free splitting, dummy/heuristic baselines before tuning, linear/logistic/tree models, cost-sensitive metric selection (`Precision/Recall/F1/PR-AUC/MAE/RMSE`).
6. **Phase 5 — PyTorch & Deep Learning Core (`phase-05`, 10 lessons + `mini-05-pytorch-loop` + `assess-p05-mastery`)**:
   - Autograd (`zero_grad()`), `nn.Module`, logits numerical stability, AdamW/schedulers, `Dataset`/`DataLoader` (`num_workers=0` on Windows), `eval()`/`no_grad()`, 8GB VRAM gradient accumulation & AMP `fp16`.
7. **Phase 6 — Computer Vision Core & Portfolio Project 1 (`phase-06`, 10 lessons + `proj-1-image-classifier` + `assess-p06-mastery`)**:
   - HWC vs CHW tensors, train-only augmentation, Conv2D/Pooling spatial formulas, SmallCNN, ResBlocks, transfer learning, calibration/ECE & slice error analysis.

### Post-Week-12 AI Engineer & Research Extensions (`phase-07` through `phase-11`, Weeks 13–22 + Optional Extensions)
8. **Phase 7 — Embeddings, Visual Search, FAISS & Milvus (`phase-07`, 8 lessons + `proj-2-visual-search` + `assess-p07-mastery`)**:
   - L2 normalization & zero-vector guards, Exact kNN vs ANN (IVF/PQ/HNSW), `faiss-cpu`, Milvus Lite/Standalone, OpenCLIP & InfoNCE retrieval evaluation (`Recall@K`, `MRR`).
9. **Phase 8 — RAG Systems, Citations, FastAPI, AI Security & Bounded Agents (`phase-08`, 10 lessons + `proj-3-rag-system` + `assess-p08-mastery`)**:
   - Core RAG (`p08-01..08`): Markdown chunking, BM25 + Dense + RRF hybrid retrieval, strict `[chunk_id]` citation verification, insufficient-evidence refusal, FastAPI timeout/schema/rollback hygiene, prompt-injection & PII defense.
   - Optional Modern AI Engineering (`p08-09..10`, no fine-tuning prerequisite): Eval-driven development & verifying coding-agent output (`p08-09`), plus bounded tool-calling agents, MCP schemas, GraphRAG vs Vector RAG trade-offs & LLMOps telemetry (`p08-10`).
10. **Phase 9 — Transformers, ViT, VLMs & LoRA/QLoRA (`phase-09`, 8 lessons + `assess-p09-mastery`)**:
    - Causal self-attention (`1/sqrt(d_k)` scaling & shape tracing), ViT patch tokens, CLIP contrastive alignment, VLM resamplers, LoRA/QLoRA 8GB VRAM budgeting.
11. **Phase 10 — Detection, Segmentation, SAM & NVIDIA TAO (`phase-10`, 6 lessons + `assess-p10-mastery`)**:
    - Box NMS, IoU/Dice, UNet skip concatenation, Panoptic fusion, SAM prompt-cache embeddings, WSL2/Docker NVIDIA TAO workflows.
12. **Phase 11 — Research Methods & University Research Extension (`phase-11`, 6 lessons + `proj-research-ext` + `assess-p11-mastery`)**:
    - Optional extension for research-oriented learners: falsifiable RQs, single-variable & `2x2` factorial ablations, multi-seed Bootstrap 95% CI, worst-group slice analysis.

### Parallel & Branching Tracks (`track-a`, `track-b`, `track-da`)
- **Track A (`track-a`, 10 DSA lessons + `assess-dsa-mastery`)**: Big-O, Sliding Window, HashMap, Stack, Recursion/Backtracking, Heaps, Trees/BST, BFS/Bipartite, Kahn/Dijkstra, 2D DP.
- **Track B (`track-b`, 12 Technical English lessons + 14 weekly readings + `assess-eng-mastery`)**: Python/PyTorch tracebacks, API/Git docs, paper reading, `165` bilingual glossary cards, and SM-2 spaced repetition.
- **Track DA — Practical Data Analyst (`track-da`, 8 lessons `lesson-da-01..08` + `proj-4-da-ecommerce` + `assess-da-mastery`)**:
  - Branches directly after `assess-p02-mastery`: data grain, quality auditing, NULLs, duplicates & refunds (`da-01`), analytical SQL 1-to-N JOIN fan-out traps & pre-aggregation CTEs (`da-02`), SQL window functions (`ROW_NUMBER`, `LAG/LEAD` & rolling KPIs, `da-03`), reproducible Excel/Power Query-to-Pandas cleaning & reconciliation (`da-04`), business KPI systems, Star Schema (Fact/Dim) & DAX filter context (`da-05`), conversion funnels, Cohort Retention & segmentation (`da-06`), applied statistics & A/B testing (`SRM`, 95% CI & peeking traps, `da-07`), and actionable Power BI dashboards, data limitations & executive decision memos (`da-08`).

---

## 2. Career Alignment & Epistemic Labels (`/career`)

Requirements in `CAREER_SKILL_MATRIX.json` explicitly tag source evidence without fabricating hiring probabilities across **4 targets**:
- **FPT AI Engineer Intern** (`career-fpt-ai-intern`)
- **NVIDIA AI Research Intern — TAO Multi-Modal** (`career-nvidia-tao-research`)
- **Qualcomm AI Research Residency** (`career-qualcomm-residency`)
- **Practical Data Analyst Intern (VN Product / E-Commerce / Fintech)** (`career-da-intern`)
