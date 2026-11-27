# PROFESSOR RUBRIC — MILESTONE 1 (M1 REVIEW GATE)

- **Reviewer Role**: Independent Professor (Academic VETO Authority)
- **Scope**: Milestone 1 Deliverables (`M1-1` through `M1-6`) prior to `M1-7-EXIT-GATE` sign-off (`PROFESSOR_REVIEW_01.md`)
- **Evidence Policy**: Zero reliance on Builder or Leader self-evaluations. Every verdict item must cite direct inspection of actual files on disk (`docs/research/*`, `content/*`, `scripts/import-content/*`) and reproducible verification checks.

---

## 1. Non-Negotiable Learner & Environment Constraints

Every Milestone 1 specification, graph, schedule, diagnostic, and source catalog MUST be engineered for this exact profile:

| Constraint | Fixed Reality | Academic Gate Implication |
|---|---|---|
| **Academic Background** | 3rd-year IT student in Vietnam, GPA `3.36/4.0`, interested in CV & university ML research | Can handle rigorous CS/math abstractions if scaffolded clearly; ready for structured research habits by later phases, not hand-waved theory |
| **Coding Baseline** | Knows C++ basics (variables, conditionals, loops, functions, arrays, basic logic, pseudocode) + basic Git; **forgotten Python syntax** | Do NOT waste weeks re-teaching basic loop/branch logic as if zero coding background; DO explicitly rebuild Python syntax, dynamic typing, object/reference semantics, slicing, list/dict comprehensions, OOP, and debugging from C++ analogies |
| **Learning Risk** | **Overly dependent on AI-generated code** | Curriculum & IDE specs MUST enforce active friction: closed-book tracing, bug localization, cold-start implementation without AI autocomplete, Vietnamese self-explanation before coding |
| **Language Profile** | Native Vietnamese, **weak-to-mid English** | All learner-facing specs/curriculum explanations must be clear Vietnamese keeping English technical terms explained on first appearance; reading times for English docs/papers must account for translation friction; Track B Technical English must be progressively integrated |
| **Time Budget** | **Strictly 7 hours/week = 420 minutes/week** (**84 hours max** across initial 12 weeks) | Hard mathematical ceiling: **every single week <= 420 min**. Initial 12 weeks MUST fit realistic mastery of Foundations -> Python -> Math -> Classical ML -> DL -> CV (not fake-compressing 250 hours of LLMs/VLMs/TAO into 84 hours) |
| **Hardware & OS** | Windows 11 laptop, Intel Core i9, **NVIDIA RTX 4060 Laptop GPU (8GB VRAM)**, **16GB RAM**, Python 3.13.2, VS Code | Browser Pyodide (lightweight pure-Python/NumPy) vs local GPU scripts must be strictly separated; 8GB VRAM / 16GB RAM limits batch sizes/models (require fp16/bf16, tiny/small backbones, quantization); Windows 11 limitations (e.g., WSL2/Docker needs for NVIDIA TAO Toolkit or Milvus standalone, `faiss-cpu` vs `faiss-gpu`) MUST be flagged honestly |
| **Career Targets** | **A (Near-term)**: FPT AI Engineer Intern (Hanoi)<br>**B (Advanced)**: NVIDIA AI Research Intern (TAO Multi-Modal VLM/Segmentation)<br>**C (Long-term)**: Qualcomm Research Residency | Every target skill must trace honestly to verified/inferred source data, curriculum lessons, assessments, and projects; Qualcomm GPA >= 3.2/4.0 compatibility checked honestly against official criteria |

---

## 2. Direct Inspection Protocol (No Trust-Based Sign-Off)

When reviewing Milestone 1 (`M1-7-EXIT-GATE`), Professor will directly inspect:
1. `docs/research/OLD_PLATFORM_AUDIT.md`
2. `docs/research/SOURCE_LICENSE_REPORT.md`
3. `scripts/import-content/import-upstream.mjs`, `content/imported/manifest.json`, `content/imported/index.json`, sample phase chunks in `content/imported/`, and `docs/research/IMPORT_SUMMARY.json`
4. `content/resources/SOURCE_CATALOG.json`
5. `content/career/CAREER_SKILL_MATRIX.json`
6. `docs/research/PRODUCT_SPEC.md`, `docs/research/CURRICULUM_SPEC.md`, `docs/research/DIAGNOSTIC_SPEC.md`
7. `content/curriculum/CURRICULUM_GRAPH.json` and `content/curriculum/WEEKLY_PLAN.json`
8. Cross-check against `docs/overnight/evidence/` test outputs produced by `@tester`, running independent Python/Node read-only sanity checks on JSON structures where needed.

---

## 3. Artifact-by-Artifact Gate Criteria (`M1-1` to `M1-5`)

### Gate 1 — Old Platform Audit (`M1-1`: `docs/research/OLD_PLATFORM_AUDIT.md`)
- **Required Evidence**:
  - Concrete findings from homepage, `/course`, and representative lessons across Math, ML, DL, CV, Transformers, LLM, RAG, and Research/Capstone.
  - Observed lesson counts, translation status/counts, release commit (`b127165ab025`) check, navigation/search/diagram assessment, and explicit access boundaries (no login/account creation).
  - Pedagogical diagnosis tailored to our learner profile (why passive reading + English/syntax/AI-dependency gaps break this specific student on the old platform).
- **Immediate VETO Triggers**:
  - Unverified or fabricated lesson counts, URLs, or claims not observed in read-only inspection.
  - Superficial UI-only review missing pedagogical flaws (e.g., missing active Python retrieval practice, missing C++->Python bridge, missing spaced repetition, hardware/VRAM mismatch).

### Gate 2 — Upstream Clone & License Audit (`M1-2`: `docs/research/SOURCE_LICENSE_REPORT.md`)
- **Required Evidence**:
  - `reference/upstream-aifs/` verified at exact pinned commit `f5c9b4ac005ef93cc2200b565387f658660859e9`.
  - Honest verification of whether historical commit `b127165ab025` exists in the repo's git history.
  - Root `LICENSE` + all third-party/subdirectory license notices inspected and documented with attribution and reuse boundaries.
  - Security attestation: zero scripts, hooks, `.claude/`, `skills/`, or `package.json` commands executed from `reference/upstream-aifs/`.
- **Immediate VETO Triggers**:
  - Wrong commit SHA, guessed license terms, ignored subdirectory notices, or evidence of executing untrusted upstream files.

### Gate 3 — Deterministic Idempotent Import Pipeline (`M1-3`: `scripts/import-content/import-upstream.mjs`, `content/imported/`, `docs/research/IMPORT_SUMMARY.json`)
- **Required Evidence**:
  - Stable, deterministic IDs across runs; non-destructive isolation from custom V2 lessons.
  - Every imported lesson record carries complete provenance: `sourceRepo`, `sourceCommit`, `originalPath`, `license`, `importDate`, `translationStatus`, `reviewStatus`.
  - Honest `translationStatus` (`ORIGINAL_ENGLISH` or `MACHINE_TRANSLATED`, never inflated to `HUMAN_REVIEWED`) and `reviewStatus`.
  - Markdown/LaTeX math blocks, Python code fences, exercises, and asset references preserved without silent corruption.
  - Confirmed idempotency: two consecutive runs yield identical hashes and zero duplicates.
- **Immediate VETO Triggers**:
  - Non-deterministic IDs, missing provenance fields, dishonest translation/review labels, or parser stripping/corrupting formulas/code.

### Gate 4 — Authoritative Source Catalog (`M1-4`: `content/resources/SOURCE_CATALOG.json`)
- **Required Evidence**:
  - Covers all Section 1.4 domains: Python, Engineering/Data, Math, ML, DL/CV, Visual Search/Vector DB, Transformers/VLM, Segmentation/NVIDIA TAO, Algorithms/DSA, Technical English.
  - Every entry records `org`, `credibility`, specific targeted `chapters` (not vague whole-book dumps), `difficulty`, realistic `estMinutes`, `license`, `linkedLessonIds`, `verifiedAt`, and verified `httpStatus`.
  - Zero fabricated URLs; official replacements documented if any historical link 404s.
- **Immediate VETO Triggers**:
  - Any unverified/broken/fabricated URL marked valid, missing licenses, unrealistic reading time estimates (e.g., 20 min for a dense English research paper or full chapter for a weak-to-mid English reader), or invalid `linkedLessonIds`.

### Gate 5 — Career Skill Matrix (`M1-5`: `content/career/CAREER_SKILL_MATRIX.json`)
- **Required Evidence**:
  - Explicit epistemic provenance tag on every requirement: `VERIFIED`, `HISTORICAL`, `INFERRED`, or `UNKNOWN`, with official `sourceUrls` and verification timestamps for `VERIFIED` claims.
  - Covers Target A (FPT AI Engineer Intern, Hanoi), Target B (NVIDIA AI Research Intern — TAO Multi-Modal VLM/Segmentation), and Target C (Qualcomm Research Residency, explicitly auditing current official eligibility & GPA threshold vs `3.36/4.0`).
  - Every requirement maps cleanly to `skillIds`, `lessonIds`, `assessmentIds`, and `projectIds` (or explicitly marks gaps scheduled post-Week 12).
- **Immediate VETO Triggers**:
  - Presenting inferred job expectations as `VERIFIED` official requirements.
  - Missing official source URLs or failing to flag unknowns/eligibility constraints honestly.
  - Disconnected skill IDs that do not exist in `CURRICULUM_GRAPH.json`.

---

## 4. Strict 7-Dimension Academic Rubric for `M1-6` (Specs, DAG & Weekly Plan)

Every dimension below is scored `PASS`, `NEEDS_REVISION`, or `VETO`. **Any single `VETO` blocks Milestone 1 exit (`M1-7-EXIT-GATE`).**

### Dimension 1 — Learner Fit, Vietnamese Clarity & Anti-AI-Dependency Design
1. **C++ -> Python Bridge**: Phase 1 explicitly leverages C++ mental models (types, pass-by-object-reference vs C++ values/pointers, mutability, `vector` vs `list`/NumPy `ndarray`, runtime exceptions, slicing, comprehensions, virtualenvs) rather than patronizingly re-teaching what an `if`/`for` loop is.
2. **Anti-AI-Dependency Guardrails**: `PRODUCT_SPEC.md` and `CURRICULUM_SPEC.md` enforce concrete active-learning mechanics from Week 1:
   - Predict-the-output / memory-trace exercises without running code first.
   - Bug-hunting / broken-code repair exercises.
   - Cold-start blank-editor recall before unlocking higher hint levels.
   - 6-level authored hint ladder where solution reveal (Level 6) is gated/logged and cannot silently masquerade as independent mastery.
3. **Language Accessibility**: Clear Vietnamese pedagogy specification with English technical glossary integration (`term_en`, Vietnamese explanation, pronunciation/context) and progressive Track B Technical English passages.

### Dimension 2 — Curriculum DAG Rigor & Prerequisite Soundness (`CURRICULUM_GRAPH.json`)
1. **Structural Integrity**:
   - Strict Directed Acyclic Graph (0 cycles across all phases, tracks, skills, and lessons).
   - 3-layer separation cleanly modeled (Competency/Skill layer <-> Lesson/Practice layer <-> Assessment/Project Mastery layer).
   - Covers Phases 0–11 + Track A (DSA) + Track B (Technical English); zero orphan or unreachable nodes.
2. **Pedagogical & Mathematical Ordering**:
   - Python syntax + debugging + NumPy/vectorization -> Classical ML & Data Hygiene.
   - Linear Algebra (vectors, matrices, dot products, norms, projections, eigenvalues/SVD) + Calculus (partial derivatives, gradients, chain rule, Jacobian intuition) + Probability/Info Theory (Bayes, distributions, expectation/variance, cross-entropy, KL) MUST unlock *before* gradient descent/backprop, regularization, PCA, SVM/loss derivations, attention (`QK^T / sqrt(d_k)`), and embedding metrics.
   - Train/val/test discipline, data leakage prevention, and task-appropriate metrics (accuracy traps on imbalanced data, Precision/Recall/F1, ROC-AUC/PR-AUC) precede Deep Learning & Computer Vision evaluation (IoU, Dice, mAP, Recall@K/MRR).
   - CNNs, transfer learning, and PyTorch training/eval loops precede Object Detection/Segmentation, Vision Transformers, Multimodal/VLMs, and NVIDIA TAO workflows.
   - Embeddings & metric spaces precede FAISS/Milvus Visual Search and Grounded RAG.
   - Controlled experimental baselines, ablations, error analysis, and paper reading precede Research Extension / Capstone.

### Dimension 3 — Math, ML, DL & CV Academic Accuracy
1. Zero conceptual errors or misleading simplifications in `CURRICULUM_SPEC.md`, `DIAGNOSTIC_SPEC.md`, or graph skill definitions (e.g., distinguishing L2 vs cosine similarity on unnormalized vs unit-normalized embeddings; semantic vs instance vs panoptic segmentation; cross-entropy vs BCE vs MSE; retrieval evaluation vs generation groundedness in RAG; train/val vs test set leakage during preprocessing/augmentation).
2. Honest separation between **mathematical toy/Pyodide browser labs** and **real PyTorch CPU/GPU training experiments**—never labeling a synthetic 2D gradient-descent simulation as real neural-network training.

### Dimension 4 — Workload Feasibility (`WEEKLY_PLAN.json` — Strictly <= 420 min/week)
1. **Hard Arithmetic Cap**: Every week `w` in `WEEKLY_PLAN.json` satisfies `sum(all scheduled activities in week w) <= 420` minutes (including lessons, Python coding exercises, Track A DSA, Track B Technical English, spaced repetition/review, mini-projects, and assessments).
2. **Time-Estimate Realism**:
   - Accounts for weak-to-mid English reading overhead and C++-to-Python syntax debugging friction.
   - Includes explicit buffer/consolidation/review time rather than packing 420/420 minutes with brand-new heavy topics every single week.
3. **12-Week Scope Honesty (84-Hour Ceiling)**:
   - The initial 12 weeks (`84 hours`) must realistically cover **Phase 0 Diagnostic + Phase 1 Python Recovery + Phase 2 Engineering/Data + Phase 3 Math for AI + Phase 4 Classical ML + Phase 5 PyTorch Deep Learning + Phase 6 Computer Vision** (plus integrated initial slices of Track A DSA & Track B English and phase mini-projects).
   - **VETO Trigger**: Claiming the learner will master Phases 7–11 (Visual Search/FAISS/Milvus, Grounded RAG, Transformers/VLMs, NVIDIA TAO Segmentation, Research Paper Reproduction, plus 3 major portfolio projects) *inside* the same initial 84 hours. Post-Week-12 roadmap/extension weeks (or explicit long-horizon pacing) must be documented honestly without compressing impossible topics into 84 hours.

### Dimension 5 — Diagnostic & Mastery Assessment Validity (`DIAGNOSTIC_SPEC.md`, `PRODUCT_SPEC.md`)
1. **Diagnostic Accuracy**: Independently probes (a) C++ algorithmic transfer vs Python syntax gaps, (b) Linear Algebra / Calculus / Probability readiness, (c) Technical English reading comprehension, and (d) AI-dependency behaviors (e.g., code-tracing without hints).
2. **Routing Rules**: Passing C++ algorithmic logic MUST NOT allow skipping Python syntax/mutability/NumPy fundamentals; failing math diagnostics routes directly to targeted Phase 3 remedial units rather than silent pass-through.
3. **6-State Mastery Engine**: Transition rules between states (e.g., unseen -> introduced -> practiced -> verified -> mastered -> needs_review/decayed) require verified evidence (timed/independent exercise or assessment pass + spaced recall), not merely clicking "Mark lesson as read."

### Dimension 6 — Hardware & Windows 11 Feasibility (RTX 4060 8GB / 16GB RAM / Python 3.13.2)
1. **VRAM & RAM Discipline**: All planned DL, CV, Segmentation, VLM, and embedding labs/projects specify memory-safe configurations (batch sizes, mixed precision `AMP`/`fp16`/`bf16`, `num_workers` tuned for 16GB RAM on Windows, lightweight backbones like ResNet-18/34, MobileNet, ConvNeXt-Tiny, ViT-Tiny/Small, quantized/LoRA small VLMs or frozen-backbone fine-tuning).
2. **Windows 11 Toolchain Honesty**: Explicitly flags OS caveats for Python 3.13.2 wheel compatibility (e.g., PyTorch CUDA version support, `faiss-cpu` vs Linux-only `faiss-gpu`, Milvus Lite vs Milvus Docker/WSL2, and **NVIDIA TAO Toolkit** requiring Linux/WSL2 + Docker/NVIDIA Container Toolkit rather than native Windows PowerShell).

### Dimension 7 — Career Alignment & Portfolio Traceability
1. Clear, non-fabricated mapping from curriculum milestones -> assessments -> 3 portfolio projects (Image Classifier, Visual Search Engine, Grounded RAG System) + 5 mini-projects + Research Extension -> FPT / NVIDIA / Qualcomm target skills.
2. Honest milestone readiness projections (e.g., after Week 12 / Phase 6 + Phase 7–8 extension, what concrete portfolio evidence supports FPT Intern applications vs what additional Phase 9–11 depth is needed before NVIDIA TAO VLM/Segmentation or Qualcomm Research Residency).

---

## 5. Verdict Thresholds for `PROFESSOR_REVIEW_01.md`

- **`APPROVED`**: Zero `VETO` items across all gates (`M1-1` to `M1-6`), all 7 dimensions `PASS`, all arithmetic/DAG/URL/provenance cross-checks independently confirmed.
- **`CONDITIONAL_PASS`**: Zero critical academic/feasibility errors, only minor clarity/documentation gaps with concrete targeted fixes (still requires verification before `M1-7-EXIT-GATE` closes unless explicitly minor).
- **`VETOED`**: One or more `VETO` triggers fired (e.g., cyclic DAG, any week > 420 min, unrealistic 84h compression of Phases 7–11, missing provenance or fabricated career/URL data, C++->Python or Windows/8GB VRAM mismatch, assessment/mastery gaming loopholes, unverified upstream execution). Builder/Coordinator MUST remediate and re-submit for Professor re-inspection before Milestone 2 begins.

---

## 6. Pre-Emptive Red Flags (Do Not Submit With These Defects)

1. Do NOT pack Weeks 1–12 with > 420 min/week or hide mini-project/assessment/Track A/Track B/review minutes outside the weekly total.
2. Do NOT claim 84 hours covers everything from forgotten Python all the way through VLMs, NVIDIA TAO, FAISS/Milvus, Grounded RAG, and Research Paper Reproduction; distinguish the **12-week (84h) Core Path (Phases 1–6)** from **Phase 7–11 Career & Research Extension** cleanly.
3. Do NOT treat `reference/upstream-aifs/` lesson counts or scripts as bug-free truth without auditing math/Python/PyTorch accuracy and Windows/Python 3.13.2 compatibility.
4. Do NOT mark inferred FPT/NVIDIA/Qualcomm expectations as `VERIFIED` official requirements.
5. Do NOT specify `faiss-gpu` or native Windows NVIDIA TAO execution without accurate WSL2/Docker notes.
