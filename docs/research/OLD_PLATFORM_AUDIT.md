# Old Platform Audit — `ai-engineering-from-scratch-plum.vercel.app`

- **Audit Date**: 2026-11-28 (verified via read-only HTTP `fetch` requests; **zero login or account creation performed**)
- **Target URLs**:
  - Homepage: `https://ai-engineering-from-scratch-plum.vercel.app/` (`HTTP 200`, `13,705` bytes)
  - Course Catalog: `https://ai-engineering-from-scratch-plum.vercel.app/course` (`HTTP 200`, `21,525` bytes)
  - All 20 phase pages: `/course/phases/phase.00` through `/course/phases/phase.19` (`HTTP 200` on all 20)
  - Search route: `/search`, `/search?q=attention`, `/search?q=python`, `/search?q=rag`, `/search?q=matrix` (`HTTP 200`)
  - Auth routes (read-only GET only): `/login`, `/register` (`HTTP 503`)
  - Assessment preview routes (read-only GET only): `/course/lessons/lesson.01.01/assessment`, `/course/lessons/lesson.19.01/assessment` (`HTTP 200` preview-only with DB-unavailable alert)

---

## 1. Platform Architecture & Release Provenance

1. **Rendering & Client Capabilities**:
   - Server-rendered HTML with inline `<style>` and **zero client-side `<script>` tags** (`Scripts: []` on `/` and `/course`, `script=0` on sampled lessons).
   - No client-side interactivity, no interactive Python sandbox, no interactive math/visualization labs, no dark mode toggle (`color-scheme: light` only), and no offline/IndexedDB state.
2. **Release & Commit Provenance**:
   - Footer on all pages: `Bản nội dung release.aifs.v1.b127165ab025.d72200dacc38 · commit b127165ab025`.
   - External source links inside lesson pages point to `https://github.com/Dbinh05/ai-engineering-from-scratch/commit/b127165ab02572f7ff69aef86455bbf82824cd0e` (a downstream fork snapshot of `rohitg00/ai-engineering-from-scratch`, distinct from upstream `f5c9b4ac005ef93cc2200b565387f658660859e9` which has 542 phase lessons).
3. **Database & Auth Dependency Failure**:
   - `/login` and `/register` both return **HTTP 503** with message: `"Cơ sở dữ liệu local chưa sẵn sàng — Hãy mở Docker Desktop, khởi động PostgreSQL local rồi thử lại."`
   - Progress saving, mastery tracking, spaced review scheduling, and quiz submissions are completely blocked because they depend on an unconfigured PostgreSQL backend that is offline in the Vercel deployment.

---

## 2. Verified Course Counts & Translation Coverage

Independently aggregated across `/` and all 20 `/course/phases/phase.00`..`phase.19` HTML responses:

| Metric | Homepage Declared | Independently Counted Across 20 Phases | Notes |
|---|---|---|---|
| Total Phases | `20` | `20` (`phase.00`–`phase.19`) | Matches |
| Total Lessons | `503` | `503` | Matches (`501` tagged `Có code`, `338` tagged `Có quiz`, `422` tagged `Không có test`) |
| Structural Mapping | `100.0%` | `503/503` reachable (`HTTP 200`) | Matches |
| Vietnamese Machine Drafts | `316` (`62.8%`) | `316` | Phases `00`–`14` = `313/313`; Phase `15` = `3/22`; Phases `16`–`19` = `0/168` |
| Human-Reviewed / Approved | `0` / `0` | `0` (`Bản dịch máy, chưa được người duyệt`, source `OpenAI Codex · AI`) | Zero human review |
| Untranslated (English-only) | `187` (`37.2%`) | `187` | Phase `15` (`19`) + Phases `16`–`19` (`168`) |

### Per-Phase Breakdown Observed on `/course` & Phase Pages

| Phase | Title | Lessons | Declared Hours | Machine-Translated VI | Untranslated EN |
|---|---|---:|---:|---:|---:|
| `phase.00` | Setup & Tooling | 12 | 14h | 12 | 0 |
| `phase.01` | Math Foundations | 22 | 23h | 22 | 0 |
| `phase.02` | ML Fundamentals | 18 | 21h | 18 | 0 |
| `phase.03` | Deep Learning Core | 13 | 15h | 13 | 0 |
| `phase.04` | Computer Vision | 28 | 27h | 28 | 0 |
| `phase.05` | NLP — Foundations to Advanced | 29 | 30h | 29 | 0 |
| `phase.06` | Speech & Audio | 17 | 18h | 17 | 0 |
| `phase.07` | Transformers Deep Dive | 16 | 14h | 16 | 0 |
| `phase.08` | Generative AI | 15 | 14h | 15 | 0 |
| `phase.09` | Reinforcement Learning | 12 | 13h | 12 | 0 |
| `phase.10` | LLMs from Scratch | 24 | 26h | 24 | 0 |
| `phase.11` | LLM Engineering | 17 | 17h | 17 | 0 |
| `phase.12` | Multimodal AI | 25 | 65h | 25 | 0 |
| `phase.13` | Tools & Protocols | 23 | 24.5h | 23 | 0 |
| `phase.14` | Agent Engineering | 42 | 42h | 42 | 0 |
| `phase.15` | Autonomous Systems | 22 | 20h | 3 | 19 |
| `phase.16` | Multi-Agent & Swarms | 25 | 28h | 0 | 25 |
| `phase.17` | Infrastructure & Production | 28 | 32h | 0 | 28 |
| `phase.18` | Ethics, Safety & Alignment | 30 | 31h | 0 | 30 |
| `phase.19` | Capstone Projects | 85 | 620h | 0 | 85 |
| **Total** | **20 Phases** | **503** | **~1,054.5h** | **316** | **187** |

---

## 3. Domain-by-Domain Representative Lesson Inspection (8 Domains)

| Domain | Inspected Lesson(s) | Status & Format Observations |
|---|---|---|
| **Math** | `lesson.01.01` (*Linear Algebra Intuition* / *Trực giác đại số tuyến tính*) | HTTP 200; 18 `<pre>` blocks; Python + **Julia** code (`vectors.jl`); 5-question quiz in English only; no KaTeX/MathML (uses plain Unicode `a₁×b₁` inside `<pre>`). |
| **ML** | `lesson.02.01` (*What Is Machine Learning* / *Học máy là gì*) | HTTP 200; 12 `<pre>` blocks; machine-translated prose; no interactive visualization or split/leakage lab. |
| **DL** | `lesson.03.01` (*The Perceptron* / *Perceptron*) | HTTP 200; 18 `<pre>` blocks; Learn/Build structure; no live browser execution or gradient step slider. |
| **CV** | `lesson.04.01` (*Image Fundamentals*), `lesson.04.02` (*Convolutions from Scratch*), `lesson.04.20` (*Image Retrieval & Metric Learning*) | HTTP 200; 10–20 `<pre>` blocks each; ASCII-art kernel/pipeline diagrams inside `<pre>`; `lesson.04.20` introduces FAISS/Triplet Loss but lacks interactive similarity/convolution widgets or RTX 4060 8GB/Windows notes (`faiss-cpu` vs `faiss-gpu`). |
| **Transformers** | `lesson.07.01` (*Why Transformers*), `lesson.07.02` (*Self-Attention from Scratch*), `lesson.12.01` (*Vision Transformers*) | HTTP 200; `lesson.07.01` loads 1 static SVG (`/content/assets/lesson.07.01.asset.rnn-vs-transformer.a674f6aa46`, HTTP 200 `image/svg+xml`); `lesson.07.02` explains `Q/K/V` and `sqrt(d_k)` with static code and zero attention-heatmap lab; `lesson.12.01` leaves `"primitive patch-token"` awkwardly untranslated. |
| **LLM** | `lesson.10.01` (*Tokenizers*), `lesson.11.01` (*Prompt Engineering*) | HTTP 200; very long HTML (`80KB`–`141KB`, 21–31 `<pre>` blocks) dense walls of text with no progressive checkpoints or token visualizer. |
| **RAG** | `lesson.11.05` (*Context Engineering*), `lesson.11.06` (*RAG*), `lesson.12.23` (*ColPali Vision-Native RAG*) | HTTP 200; `lesson.11.06` uses 3 ASCII diagrams and links Python/TS scaffolds (`code/main.py`, `code/main.ts`); no interactive chunking/retrieval-eval playground; `lesson.12.23` assumes heavy multimodal setups without local hardware scoping. |
| **Research / Capstone** | `lesson.19.01` (*Terminal-Native Coding Agent*), `lesson.19.02` (*RAG over Codebase*), `lesson.19.05` (*Autonomous Research Agent*) | **Critical UX bug**: Default `?lang=vi` view renders empty `<div id="lesson-content"></div>` (`0` bytes of lesson body), forcing learners to manually switch to `?lang=en` (`11,782` bytes of body HTML) despite homepage claiming automatic English fallback. Quizzes and code scaffolds exist, but zero automated tests or local setup runbooks. |

---

## 4. Navigation, Search, Diagrams & UX Audit

1. **Navigation**: Top bar links only `/course`, `/search`, `/login`, `/register`. Lessons offer a 3-way language switcher (`?lang=vi`, `?lang=en`, `?lang=bilingual`) and an `<aside>` metadata panel (`Thời lượng`, `Loại`, `Ngôn ngữ code`, `Dịch thuật`, `Code`, `Quiz`, `Test`, `Kiểm định`), plus external GitHub links. There is **no persistent left curriculum tree**, **no next/previous lesson stepper**, **no bookmark/notes panel**, and **no weekly schedule view**.
2. **Search (`/search`)**: Server-side GET query (`q` + `phase` select). Matches titles/stable IDs and returns flat result cards (e.g., `attention` -> 13 results, `rag` -> 10 results, `matrix` -> 1 result). Because it matches only title/ID summary metadata, searching for `"matrix"` misses `lesson.01.01` (*Linear Algebra Intuition*) and searching `"rag"` misses Vision-Native RAG unless `"RAG"` is in the title!
3. **Diagrams & Math**:
   - `hasKaTeX = false`, `hasMathML = false` across audited lessons. Formulas appear as plain Unicode text inside `<pre>` blocks or raw prose.
   - Diagrams are primarily ASCII boxes inside `<pre>` (e.g., 2–3 per lesson in `lesson.04.01`, `lesson.11.06`, `lesson.19.01`) with occasional static `<img src="/content/assets/...">` SVGs (`lesson.07.01`). None are interactive.
4. **Assessments**: Preview-only (`Xem trước không tạo lượt làm bài`) when DB is down; all inspected quiz questions in `lesson.01.01` and `lesson.19.01` are English-only MCQs (`"Nội dung câu hỏi hiện bằng tiếng Anh vì chưa có bản dịch quiz tiếng Việt"`), with zero code-tracing, debugging, or practical implementation grading.

---

## 5. Pedagogical Critique for AI Forge V2 Target Learner

Profile: *3rd-year Vietnamese IT student, GPA 3.36/4.0, C++ basics + basic Git, rusty Python syntax, overly dependent on AI-generated code, weak-to-mid English, strictly 7h/week (420 min/week), Windows 11 laptop (i9, RTX 4060 8GB VRAM, 16GB RAM, Python 3.13.2).*

1. **Zero C++ -> Python Syntax Recovery**: Assumes fluent Python (and even includes Julia in `lesson.01.01`). A rusty-Python learner gets stuck immediately on slicing, mutability, comprehensions, OOP, and Python tracebacks.
2. **Impossible Volume & Zero Time Pacing**: 503 lessons (~1,054+ estimated hours, 620h in Phase 19 alone) with no diagnostic placement, no 420 min/week cap, and no prioritized path to FPT AI Intern / NVIDIA TAO / Qualcomm Research.
3. **Zero Anti-AI-Dependency Friction**: Pure passive reading + static code blocks encourages copy-pasting solutions into ChatGPT/Copilot rather than forcing closed-book code tracing, debugging broken code, cold-start implementation, and 6-level progressive hints.
4. **Unreviewed Machine Translation & Missing English Bridge**: Machine-translated prose (*"đội một chiếc mũ cầu kỳ"*, untranslated `"primitive patch-token"`), English-only quizzes, and zero bilingual glossary tooltips or structured Technical English progression confuse weak-to-mid English readers.
5. **Broken Persistence & No Browser Python Playground**: Auth/DB returns HTTP 503, leaving learners unable to save progress or mastery, and zero client-side Python execution (Pyodide) exists for instant experimentation.
6. **No DSA Interview Track or Windows/RTX 4060 8GB Reality Check**: Lacks a dedicated DSA track for FPT screening and omits Windows 11 / 8GB VRAM constraints (`faiss-cpu` vs `faiss-gpu`, WSL2/Docker for NVIDIA TAO, fp16/LoRA memory ceilings).
7. **Empty Content Bug on 187 Untranslated Lessons**: Default `?lang=vi` leaves `#lesson-content` completely blank instead of displaying English fallback automatically.

---

## 6. Key Design Mandates for AI Forge V2

AI Forge V2 must replace this passive, DB-blocked 503-lesson reader with a **local-first (IndexedDB/Dexie) Vietnamese Learning IDE** featuring:
- Phase 0 Diagnostic + C++->Python recovery before AI math/ML.
- Strict `<= 420 min/week` adaptive planner (realistic 12-week / 84h Core Path covering Phases 0–6, with Phases 7–11 scoped honestly as long-horizon extension).
- Lazy in-browser Pyodide Web Worker playground + anti-AI-dependency mechanics (predict-output, debug-broken, cold-start editor, 6-level authored hint ladder).
- KaTeX math + 15 genuinely interactive mathematical AI Labs + 3 portfolio projects (Image Classifier, Visual Search Engine, Grounded RAG) + 5 mini-projects + Research Extension.
- Track A (DSA) + Track B (Technical English) + Bilingual Glossary + verified Career Center (FPT, NVIDIA, Qualcomm) + honest translation/fallback rendering that never leaves `#lesson-content` blank.
