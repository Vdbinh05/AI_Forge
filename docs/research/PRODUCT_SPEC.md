# AI Forge V2 — Product & Technical Architecture Specification

- **Version**: `1.0.0`
- **Target Learner**: 3rd-year Vietnamese IT student (GPA `3.36/4.0`, C++ basics, basic Git, rusty Python syntax, AI-code-dependent, weak-to-mid English, strictly `7h/week = 420 min/week`, Windows 11, Intel i9, RTX 4060 8GB VRAM, 16GB RAM, Python 3.13.2, VS Code).
- **Language Policy**: 100% clear Vietnamese for learner-facing UI, explanations, quiz questions, error guidance, and feedback; English technical terms preserved with first-occurrence Vietnamese definitions and glossary tooltips.

---

## 1. Direct Resolutions to Old Platform Pain Points

Cross-referencing `docs/research/OLD_PLATFORM_AUDIT.md` and `docs/overnight/reviews/USER_EXPECTATIONS.md`:

| Old Platform Failure | AI Forge V2 Resolution |
|---|---|
| `/login` & `/register` HTTP 503 (requires Docker + PostgreSQL) | **100% Local-First**: Zero login, zero external DB. All progress, attempts, mastery, notes, and review schedules persist locally in browser **IndexedDB (Dexie)** with versioned migrations and **JSON Export/Import**. |
| Zero client JS (`Scripts: []`), no Python execution | **Lazy Pyodide Web Worker** with Run, Stop (worker `terminate()` + clean respawn for infinite loops), Reset, `input()`, bounded output, `5s` timeout, and visible + hidden test harness. |
| Raw Mermaid text, no KaTeX, raw markdown leaks | Full **Markdown + GFM + KaTeX** pipeline (`react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`), XSS-safe sanitization, rendered SVG/diagram components, zero internal dev/pipeline warnings exposed. |
| Untranslated lessons render empty `#lesson-content` | All 125 core lessons, quizzes, and exercises are authored cleanly in Vietnamese; imported 542-lesson archive renders transparent `ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT` fallback banner and full text—never an empty body. |
| Title-only `/search` missing concepts inside lessons | **Client-side full-text search** over lazy-loaded `content/imported/index.json` + core lessons + glossary terms (titles, headings, keywords, descriptions, tags). |
| Assumes WSL2/Julia/Rust on Day 1 | **Native Windows 11 PowerShell** + `.venv` Python 3.13.2 onboarding, paired with Phase 1 **C++ -> Python** syntax recovery; honest runtime labeling (`pyodide` vs `local-python` vs `local-gpu` RTX 4060 8GB vs `local-guide`). |

---

## 2. Technology Stack & Browser Baseline

- **Framework**: Next.js (App Router) with strict TypeScript (`strict: true`).
- **Styling**: Tailwind CSS + Baseline Widely Available CSS features (custom properties, CSS Grid/Flexbox, `color-scheme` light & dark themes, focus-visible rings, reduced-motion media queries) with clean fallbacks for any newer selectors.
- **Validation**: `zod` schemas validating all persisted IndexedDB records, imported JSON backups (with size/malformed payload guards), and curriculum content bundles.
- **Persistence**: `dexie` (IndexedDB) with explicit schema versioning and migration path.
- **Rendering**: `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex` CSS; sanitized markdown-only rendering (never raw unguarded `dangerouslySetInnerHTML`).
- **Code Editor & Python Runtime**:
  - Lazy-loaded `@monaco-editor/react` (with clean textarea fallback if Monaco fails to load or in constrained tests).
  - Lazy-loaded Pyodide inside a dedicated **Web Worker** (`src/workers/pyodide.worker.ts`) initialized only on `/learn` practice panes, `/practice`, or `/playground`.
- **Testing Tooling**: Vitest (unit/integration) + Playwright Chromium headless (E2E browser verification).

---

## 3. All 24 Domain Entities & IndexedDB Persistence

All 24 required domain models (`Section 2.3`) are strictly typed in `src/types/` and validated via Zod in `src/lib/schemas/`:

| # | Entity | Storage Tier | Purpose |
|---|---|---|---|
| 1 | `Course` | Static Content JSON | Top-level AI Forge V2 course metadata & version link |
| 2 | `Track` | Static Content JSON | Core Track, Track A (DSA), Track B (Technical English) |
| 3 | `Phase` | Static Content JSON | Phases `0`–`11` + `track-a` + `track-b` metadata & scope (`core-12w` vs `extension-post-w12`) |
| 4 | `Module` | Static Content JSON | `25` canonical curriculum modules (`mod-*` in `CURRICULUM_GRAPH.json`) grouping related lessons inside each phase/track |
| 5 | `Skill` | Static Content JSON | 25 Competency/Skill nodes (`skill-*`) linking curriculum to career targets |
| 6 | `Lesson` | Static Content JSON | 125 core 27-point Vietnamese lessons + lazy-loaded 542 imported reference lessons |
| 7 | `Prerequisite` | Static Content JSON | Directed DAG edges (`prereqId -> targetId`) with monotonicity rules |
| 8 | `Exercise` | Static Content JSON | L1–L5 exercises (MCQ, predict-output, fill-blank, debug-broken, cold-start code) |
| 9 | `TestCase` | Static Content JSON | Visible & hidden deterministic test assertions for Python exercises |
| 10 | `Assessment` | Static Content JSON | Diagnostic (`assess-diag-00`) & 13 Mastery Gate assessments (Exam Mode) |
| 11 | `Project` | Static Content JSON | 5 mini-projects, 3 portfolio projects, 1 research extension |
| 12 | `ProjectMilestone` | Static Content JSON | Ordered implementation, test, and verification milestones per project |
| 13 | `Resource` | Static Content JSON | 35 verified authoritative sources (`content/resources/SOURCE_CATALOG.json`) |
| 14 | `GlossaryEntry` | Static Content JSON | 100+ bilingual AI/CS terms (`termEn`, `termVi`, `definitionVi`, `cppAnalogy`) |
| 15 | `VocabularyEntry` | Static Content JSON | Weekly Track B technical English terms, collocations & reading context |
| 16 | `UserProfile` | IndexedDB (`Dexie`) | Learner settings, active target track, theme, weekly ceiling (`<= 420` min), diagnostic state |
| 17 | `LessonProgress` | IndexedDB (`Dexie`) | Per-lesson status, mastery state (`6` states), reading checkpoints, bookmark flag |
| 18 | `CodingAttempt` | IndexedDB (`Dexie`) | Code snapshot, stdout/stderr summary, test pass count, hint level used, `usedSolutionReveal`, timestamp |
| 19 | `AssessmentResult` | IndexedDB (`Dexie`) | Assessment score, domain subscores, pass/fail, `examMode` flag, timestamp |
| 20 | `SkillEvidence` | IndexedDB (`Dexie`) | Aggregated verifiable evidence linking passed exercises/assessments/projects to `Skill` IDs |
| 21 | `StudySession` | IndexedDB (`Dexie`) | Logged minutes per week/activity ensuring honest adherence to `<= 420 min/week` |
| 22 | `ReviewSchedule` | IndexedDB (`Dexie`) | Spaced repetition queue (`dueAt`, `intervalDays`, `easeFactor`, `repetitions`, `lapses`) |
| 23 | `CareerRequirement` | Static + Computed | `CAREER_SKILL_MATRIX.json` entries merged live with IndexedDB `SkillEvidence` |
| 24 | `CurriculumVersion` | IndexedDB + JSON | Tracks active curriculum/graph version for non-destructive export/import migration |

### Export / Import & Reset Contract
- **Export**: Produces a single versioned JSON bundle (`schemaVersion`, `exportedAt`, `curriculumVersion`, all Dexie tables).
- **Import**: Validates JSON via Zod, rejects oversized files (`> 10 MB`) or malformed schemas with clear Vietnamese error messages, previews summary counts, and restores atomically inside a Dexie transaction.
- **Reset**: Always requires an explicit confirmation modal typing/confirming reset intent before clearing IndexedDB.

---

## 4. All 14 Learning IDE Routes

Every route renders cleanly with Vietnamese navigation (accessible desktop sidebar + responsive mobile drawer), theme switch (Light/Dark), and honest empty states:

| Route | Core Role |
|---|---|
| `/dashboard` | Adaptive 420m/wk weekly plan widget, current mastery progress, due Spaced Repetition reviews, quick-resume CTA |
| `/onboarding` | Learner profile confirmation & Phase 0 Diagnostic (`assess-diag-00`) launch + routing output |
| `/roadmap` | Interactive 3-layer curriculum map (Phases 0–11, Track A DSA, Track B English) showing prerequisites, mastery states, and Core 12w vs Post-W12 scope |
| `/learn` | 3-pane Lesson Reader (Left: phase/lesson tree; Center: Vietnamese 27-point lesson + KaTeX + glossary tooltips + diagrams; Right: Pyodide mini-runner / 6-level Hints / Notes / Bookmarks) |
| `/practice` | Filtered L1–L5 drill queue (Predict-Output, Debug-Broken, Cold-Start Coding) + Spaced Repetition review queue |
| `/playground` | Standalone Pyodide Python sandbox with stdin `input()`, snippets, execution timer, and honest browser-vs-local RTX 4060 boundary indicator |
| `/labs` | 15 interactive mathematical & visual AI Labs with parameter controls, guided experiments, and follow-up questions |
| `/projects` | Project Studio for 5 mini-projects, 3 portfolio projects (`Image Classifier`, `Visual Search Engine`, `Grounded RAG System`), and Research Extension with milestone checklists & Windows 11/RTX 4060 runbooks |
| `/assessments` | Diagnostic + 13 Phase/Track Mastery Gates with **Exam Mode** (hints locked, timed option, anti-cheat independent grading) |
| `/resources` | Searchable Verified Source Catalog (35 URLs) + lazy-loaded 542-lesson MIT upstream reference archive (`ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT` labeled) |
| `/english` | Track B Weekly Technical English readings, bilingual vocabulary flashcards, error-message & paper-reading drills |
| `/career` | Live Career Center for Target A (FPT AI Intern), Target B (NVIDIA TAO Research Intern), Target C (Qualcomm Research Residency) driven by `SkillEvidence` + Portfolio CV/GitHub/Interview Prep |
| `/notes` | Centralized learner notes, bookmarks, and personal debugging logs tied to lessons/skills |
| `/settings` | Theme (Light/Dark), weekly minutes cap (`<= 420`), JSON Backup Export/Import, and guarded Data Reset |

*(Root `/` redirects or presents direct entry into `/dashboard` or `/onboarding` on first run—never a login wall.)*

---

## 5. Safe Pyodide Web Worker Execution Contract

1. **Lazy Loading & Package Policy**: Pyodide runtime loads only on demand inside `src/workers/pyodide.worker.ts`; initial `/` or `/dashboard` load does not download Pyodide WASM. Pure-Python stdlib lessons boot immediately; lessons requiring `numpy` or `sqlite3` (`lesson-p02-05`, `lesson-p02-09`, Phase 3–6 pure-NumPy math) lazily call `await pyodide.loadPackage(['numpy', 'sqlite3'])` on demand per lesson `requiredPackages` metadata, keeping initial worker memory lean.
2. **Lifecycle Controls**:
   - **Run**: Executes learner code against visible/hidden `TestCase` assertions or standalone script.
   - **Stop**: Immediately calls `worker.terminate()` to kill infinite loops (`while True: pass`) and respawns a fresh worker cleanly.
   - **Reset**: Restores starter code (after confirmation if edited) and clears worker stdout/stderr/globals.
3. **Safety & Sandboxing**:
   - Hard `5,000 ms` default execution timeout per run.
   - Bounded stdout/stderr buffer (`64 KB` max) to prevent DOM freeze on print floods.
   - Interactive `input()` backed by pre-filled stdin queue or structured prompt inputs before worker execution.
   - Disables/shadows `fetch`, `XMLHttpRequest`, `WebSocket`, and unrestricted JS DOM access inside learner Python scope.
4. **Canonical `executionRuntime` Enum (Aligned 1:1 with `CURRICULUM_GRAPH.json`)**:
   - `PYODIDE_BROWSER`: In-browser Python stdlib, `numpy`, and `sqlite3` math/logic exercises inside the Web Worker.
   - `LOCAL_PYTHON_CPU`: Native Windows 11 PowerShell `.venv` Python 3.13.2 CPU scripts (`Git`, `Pandas`, `Matplotlib`, `scikit-learn`, `faiss-cpu`, `SBERT`, `FastAPI`/`pytest`).
   - `LOCAL_RTX4060_GPU`: Native Windows 11 `.venv` PyTorch CUDA scripts tailored to RTX 4060 8GB VRAM (`AMP fp16`, tiny/small backbones, `num_workers=0..2`, LoRA/PEFT).
   - `LOCAL_WSL2_DOCKER`: Container/Linux-dependent workflows explicitly labeled as requiring Docker Desktop or Windows 11 WSL2 + NVIDIA Container Toolkit (`Milvus standalone` vs Milvus Lite, `Docker` deployment, `NVIDIA TAO Toolkit` + TensorRT).

---

## 6. 6-State Mastery Engine & 6-Level Hint Ladder (Anti-AI-Dependency)

### 6-State Mastery Lifecycle
- States: `NOT_STARTED` -> `LEARNING` -> `PRACTICED` -> `ASSESSMENT_PASSED` -> `MASTERED` <-> `REVIEW_NEEDED`.
- **Anti-Gaming Rules**:
  - Opening or scrolling a lesson only moves `NOT_STARTED` -> `LEARNING`.
  - Completing guided exercises moves `LEARNING` -> `PRACTICED`.
  - `ASSESSMENT_PASSED` requires passing the phase/skill gate (`>= 80%`) in **Exam Mode** (zero hints, zero solution reveal).
  - `MASTERED` requires `ASSESSMENT_PASSED` plus passing at least one independent coding/debug exercise without `usedSolutionReveal`.
  - Spaced repetition expiry or a failed recall probe transitions `MASTERED` -> `REVIEW_NEEDED`.

### 6-Level Authored Hint Ladder
- **L1**: Clarify the problem & input/output types in plain Vietnamese.
- **L2**: Recall the exact Python/math/ML concept (with C++ comparison where relevant).
- **L3**: Suggest high-level algorithm / approach without code.
- **L4**: Structured step-by-step pseudocode.
- **L5**: Partial implementation skeleton with key invariant blanks.
- **L6**: Complete reference solution — **locked behind explicit confirmation** (`"Xem lời giải mẫu sẽ đánh dấu bài này chưa đạt Mastery độc lập"`), logged as `usedSolutionReveal = true` in `CodingAttempt`.

---

## 7. 15 Interactive AI Labs Contract (Section 4.8)

Every lab runs a deterministic pure-TypeScript mathematical engine (unit-tested against known analytical outputs) paired with SVG/Canvas visuals, interactive sliders/inputs, 2–3 guided experiments, follow-up verification questions, and an explicit banner: *"Mô phỏng toán học trong trình duyệt — không phải huấn luyện GPU thật."*

1. Vectors & Cosine Similarity (`lab-01-vectors-cosine`)
2. Matrix Multiplication & Linear Transformations (`lab-02-matrix-transform`)
3. Linear Regression & Residual Geometry (`lab-03-linear-regression`)
4. Gradient Descent & Learning Rate / Momentum (`lab-04-gradient-descent`)
5. Classification Decision Boundaries (`lab-05-decision-boundary`)
6. Overfitting, Underfitting & Polynomial Regularization (`lab-06-overfitting`)
7. Neural Network Forward Propagation & Activations (`lab-07-nn-forward`)
8. Image Pixels, RGB Channels & Normalization (`lab-08-image-pixels`)
9. 2D Convolution, Kernels, Padding & Stride (`lab-09-convolution`)
10. Pooling & Output Feature Map Geometry (`lab-10-pooling`)
11. Confusion Matrix, Thresholds, Precision/Recall/F1 (`lab-11-confusion-matrix`)
12. Vector Similarity Search: Cosine vs L2 & Top-K (`lab-12-vector-search`)
13. Attention Mechanism: Q, K, V & Softmax Scaling (`lab-13-attention`)
14. RAG Chunking, Overlap & Retrieval Tradeoffs (`lab-14-rag-chunking`)
15. Segmentation Overlap Metrics: IoU & Dice Coefficient (`lab-15-segmentation-iou-dice`)
