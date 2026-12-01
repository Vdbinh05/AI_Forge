# AI Forge V2

A **local-first Vietnamese AI/ML Learning IDE** built specifically for a 3rd-year Vietnamese IT student (GPA 3.36/4.0, basic C++ background, rusty Python syntax, habit of AI over-reliance, intermediate-to-weak technical English, fixed **7 hours/week = 420 min/week** budget, Windows 11 + RTX 4060 8GB VRAM / 16GB RAM).

> **Honesty & Provenance Notice:**
> - **Translation / Review Status:** `0 HUMAN_REVIEWED` across all authored curriculum files (`125` lessons, `258` exercises, `14` assessments, `153` glossary terms, `14` English readings are tagged `VIETNAMESE_AUTHORED` or `AI_TECHNICALLY_REVIEWED`). The `542` archived reference lessons under `content/imported/` retain `ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT`.
> - **No External Database or Login Required:** All progress, code attempts, spaced-repetition schedules, notes, and project verification milestones are stored locally in browser IndexedDB (Dexie v2) with JSON backup/restore.

---

## Core Capabilities

- **Anti-C++-Bypass Diagnostic & Adaptive 420m/wk Planner** (`/onboarding`, `/roadmap`): 21-item diagnostic across 7 domains; strong C++ logic never skips Python syntax recovery unless D2 & D3 scores pass >= 85% (and `QUICK_REVIEW` starts at `lesson-p01-09` instead of skipping Phase 1). Supports `60..420` min/week ceiling.
- **125 Authored Core Lessons + 258 Scaffolded Exercises** (`/learn`, `/practice`, `/playground`):
  - **Pyodide 0.29.5 Web Worker Sandbox**: Hardened Python 3.13 execution blocking `js`, `pyodide`, `pyodide_js`, `urllib`, `http`, `socket`, and browser `fetch`/`XHR`/`WebSocket`/`indexedDB` while running stdlib, `sqlite3`, and `numpy`.
  - **Local GPU/Python Receipt Verification**: Non-Pyodide PyTorch/CUDA exercises keep browser execution disabled for hardware honesty and verify via `npm run verify:exercise -- <exerciseId> <filePath>`, producing a deterministic `AIFORGE-RECEIPT-V1` receipt.
  - **L1–L6 Anti-AI-Dependency Hint Ladder**: Conceptual pseudocode (`L4`), `___` skeletons (`L5`), and gated full solutions (`L6` / post-wrong MCQ explanation lock) that track `usedSolutionReveal` against `MASTERED`.
- **6-State Mastery Engine & Hard-Gated Assessments** (`/assessments`): `NOT_STARTED -> LEARNING -> PRACTICED -> ASSESSMENT_PASSED -> MASTERED <-> REVIEW_NEEDED`. `MASTERY_GATE` assessments require passing **all** `CODE_DEBUG` coding tasks plus `>= 80%` score and validated non-trivial `RUBRIC_SELF_REVIEW` explanations.
- **15 Interactive AI Math/ML/CV/RAG/Segmentation Labs** (`/labs`): Pure-TS browser math visualizers (vectors, matrix mult, regression, diverging GD, polynomial overfitting ridge fit, Conv2D padding/stride, pooling, IoU/Dice, scaled attention, RAG chunking) clearly labeled as browser math simulations.
- **Project Studio (5 Mini-Projects + 3 Portfolio Projects + Research Extension)** (`/projects`): Genuine `starter/` (TODOs failing tests) vs `reference/` (passing tests) Python projects under `projects/`, gated by `doneCount === milestones.length` and verified `unittest` output (`Ran ... OK`).
- **Career Center & Technical English (Track B)** (`/career`, `/english`, `/notes`): Live gap analysis against FPT AI, NVIDIA TAO Research, and Qualcomm AI Residency (`HISTORICAL`, `VERIFIED_MANDATORY`, `INFERRED_PREPARATION`, `UNKNOWN_UNVERIFIED`), SM-2 flashcards, and `153` bilingual C++ -> AI glossary cards.

---

## Quick Start (Windows 11 / PowerShell)

**Prerequisites:**
- Node.js `>= 22` (verified on `v24.15`) & npm (`npm.cmd` in PowerShell)
- Python `3.13.x` (`python` or local `.venv\Scripts\python.exe`)

```powershell
# 1. Install Node dependencies
npm.cmd install

# 2. Sync public Pyodide & reference index assets (also runs on predev/prebuild)
npm.cmd run sync:assets

# 3. Development server (127.0.0.1:3000)
npm.cmd run dev

# OR Production build & start (recommended for smooth browsing)
npm.cmd run build; if ($LASTEXITCODE -eq 0) { npm.cmd run start }
```

Open `http://127.0.0.1:3000` in Chrome/Edge. On Windows, you can also double-click `start-ai-forge.bat` after running `npm.cmd run build`.

> PowerShell note: Use `;` instead of `&&` when chaining commands in older PowerShell profiles. See [`WINDOWS_SETUP.md`](WINDOWS_SETUP.md) for `.venv`, RTX 4060 CUDA, and 16GB RAM WSL2/Docker guidance.

---

## Verification & Quality Gates

| Command | Purpose |
|---|---|
| `npm.cmd run typecheck` | TypeScript strict type-checking (`tsc --noEmit`) |
| `npm.cmd run lint` | ESLint checks across `src/` |
| `npm.cmd run validate:content` | Validates 125 lessons, 258 exercises (L4/L5 anti-spoiler, 164/164 negativeMutants, translationStatus), 14 assessments, 153 glossary entries, 14 readings, 9 studio projects, 36 sources, 22 weeks, and 15 lab links |
| `npm.cmd run verify:examples` | Executes lesson examples, exercise `referenceSolution`s, starter failures, 173 negative mutants, and assessment `CODE_DEBUG` items in Python |
| `npm.cmd run verify:exercise -- <id> <file.py>` | Locally tests a `.py` solution against an exercise's `testCases` + `negativeMutants` and issues an `AIFORGE-RECEIPT-V1` token |
| `npm.cmd run verify:projects` | Runs all 9 Python `projects/` `unittest` suites (`starter` expected fail, `reference` expected pass) |
| `npm.cmd run test:unit` | Runs Vitest unit & integration suites (`src/__tests__/` and `tests/`) |
| `npm.cmd run build` | Builds Next.js production bundle (`max static chunk < 500 KB`) |
| `npm.cmd run test:e2e` | Runs Playwright Chromium E2E suite against `127.0.0.1:3000` |
| `npm.cmd run verify:sources` | HTTP-checks all 36 external resource URLs in `SOURCE_CATALOG.json` |
| `npm.cmd run verify:all` | Consolidated runner executing `typecheck`, `lint`, `validate:content`, `verify:examples`, all 9 Python `projects/` `unittest` checks, `test:unit`, `build` + `< 500 KB` chunk gate, and `test:e2e` |

---

## Backup, Troubleshooting & Known Limitations

- **JSON Export / Import (`/settings`):** Browser IndexedDB can be wiped if you clear site data. Export a JSON backup (`schemaVersion = 1`) regularly from `/settings` (max import size: `10 MB`).
- **Missing Optional Python Libraries (`torch`, `faiss-cpu`, `open-clip-torch`):** Minimal `.venv` environments safely skip optional GPU/vector-index tests; install optional requirements per `projects/<project>/requirements.txt` inside `.venv` when running locally.
- **Hardware Estimates:** All VRAM/RAM figures shown in Project Studio and Career Center (`isEstimate: true`) are reference estimates for RTX 4060 8GB / 16GB RAM, not live benchmarks measured on your machine.
- **Local browser runtime:** `npm.cmd run sync:assets` provisions Pyodide with manifest-verified wheels and copies the installed Monaco runtime. Installation and the first production build can access the network. `npm.cmd run start` verifies assets locally before serving the app. Non-Pyodide exercises use local `.venv` Python via `npm.cmd run verify:exercise`.
