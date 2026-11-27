# AI Forge V2 — Milestone 5 Final Consolidated Test Report

- **Verification Timestamp:** `2026-11-28T06:49:14+07:00`
- **Git Baseline Commit:** `07b0dda5d52c2142fd864c87d19d8ed315f983cb` *(plus verified Milestone 5 hardening & `UX-M5-01..04` workspace edits awaiting final M5 commit checkpoint)*
- **Independent Verifier:** `tester` (`tests/`, `docs/overnight/evidence/`, `docs/overnight/FINAL_TEST_REPORT.md`)
- **Overall Milestone 5 Verdict:** **PASS (`0` Critical/High defects, `0` failed automated tests across `35` Vitest unit/integration tests, `9` Playwright Chromium E2E specs, `9/9` Python projects, `125` lessons, `258` exercises, `14` assessments, and `36` live sources)**

---

## 1. Consolidated `verify:all` & Post-Final-Edit Command Results

All commands below were executed **after** `@builder` completed M5 security hardening (`pyodideHarness.ts`, `urls.ts`, `EnglishHubClient.tsx`, `verify-all.mjs`) and `UX-M5-01..04` fixes (`#88`), and **after** `tester` added `UX-M5-01..04` and 28-flow assertions (`tests/e2e/m5-28-flows.spec.ts`):

| Command | Exit Code | Duration | Exact Observed Outcome (Passes / Failures / Skips) |
|---|---:|---:|---|
| `npm run verify:all` → `typecheck` | `0` | `4.2s` | `tsc --noEmit`: `0` TypeScript errors across `src/` and `tests/` |
| `npm run verify:all` → `lint` | `0` | `13.6s` | `eslint src`: `0` ESLint errors |
| `npm run verify:all` → `validate:content` | `0` | `0.8s` | `125/125` lessons, `258` exercises, `14/14` assessments (`102` questions), `153` glossary entries, `14` English readings, `9/9` studio projects, `36` sources, `22` weeks (`0` errors) |
| `npm run verify:all` → `verify:examples` (System Python `3.13.2`) | `0` | `13.5s` | Lessons: `cpu_pyodide=89`, `torch_cpu=29`, `syntax_only=7` (`4` `scikit-learn` + `3` `LOCAL_WSL2_DOCKER`), `non_py=0`; Exercises (`164` coding): `cpu_pyodide=137`, `torch_cpu=27`, `syntax_only=0`; Negative checks: `starter=164`, `mutants=118`, `assess_starter_fail=15`, `assess_ref_pass=15`, `assess_syntax=0` (`0` failures) |
| `npm run verify:all` → `verify:projects` (`projects/*/`) | `0` | `26.3s` | **`9/9` `reference` PASS** (`53` unit tests total; `4` optional-dependency skips disclosed below), **`9/9` `starter` FAIL** as expected (`0` unexpected starter passes) |
| `npm run verify:all` → `test:unit` (Vitest) | `0` | `8.3s` (`6.89s` runner) | **`7` test files, `35/35` tests passed, `0` failed, `0` skipped** |
| `npm run verify:all` → `build` (Next.js `16.4.6`) | `0` | `19.2s` | `11/11` static/dynamic route build groups compiled cleanly; max static JS chunk = `1eqdgvdclsx_9.js` at **`431,017` bytes (`420.9 KB` `< 500 KB`)** |
| `npm run verify:all` → `test:e2e` (Playwright Chromium) | `0` | `114.9s` (`1.9m`) | **`9/9` E2E specs passed** across `4` spec files against `next start` (`0` console errors, `0` page errors, `0` KaTeX SSR warnings) |
| `npm run verify:sources` | `0` | — | **`36/36` external URLs HTTP `200` (`failures=0`)** |
| `.venv\Scripts\python.exe scripts/check-examples/verify.py` (isolated stdlib `.venv`) | `0` | — | Lessons: `cpu_pyodide=56`, `torch_cpu=1`, `syntax_only=68`, `non_py=0`; Exercises: `cpu_pyodide=98`, `torch_cpu=0`, `syntax_only=66`; Negative checks: `starter=98`, `mutants=52`, `assess_starter_fail=15`, `assess_ref_pass=15`, `assess_syntax=0` |

### Honest Python Optional-Dependency Skip Disclosure (`verify:projects`)

Under System Python `3.13.2` (with preinstalled `numpy 2.5.0`, `pandas 3.0.3`, `torch 2.14.0`, without installing extra global packages):
- `mini-01-cli-tracker`: `5/5` pass (`0` skips)
- `mini-02-data-cleaner`: `4/4` pass (`0` skips)
- `mini-03-linalg-numpy-engine`: `5/5` pass (`0` skips)
- `mini-04-sklearn-exp`: `5/6` pass, **`1` skip** (`test_optional_sklearn_pipeline` — `scikit-learn` not installed)
- `mini-05-pytorch-loop`: `4/4` pass (`0` skips — CPU PyTorch loop executed)
- `project-1-image-classifier`: `8/8` pass (`0` skips — leakage & CPU PyTorch smoke training executed)
- `project-2-visual-search`: `7/9` pass, **`2` skips** (`test_optional_faiss_matches_exact_knn` [`faiss-cpu`], `test_optional_fastapi_routes` [`fastapi`])
- `project-3-rag-system`: `8/9` pass, **`1` skip** (`test_optional_fastapi_endpoint` [`fastapi`])
- `research-extension`: `3/3` pass (`0` skips)

---

## 2. Verification Coverage Summary (Sections 5.3, 5.4, 5.5)

- **16 Unit Domains (`35` total Vitest assertions across `tests/unit/` + `src/__tests__/engines.test.ts`):**
  - [`domain-and-security.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/domain-and-security.test.ts) (`5` tests): Zod 24-entity schemas, `MarkdownLesson` XSS strip, 6-level hint gating & L6 confirmation, disabled AI mentor/Exam lock, `PyodideRunnerClient` stop/respawn, 64KB cap, all 12 `errorHints.ts` rules incl. `SandboxImportError`.
  - [`engines-adversarial.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/engines-adversarial.test.ts) (`5` tests): 21-item diagnostic & C++ non-bypass rule, multi-budget (`240/300/360/420m/wk`) planner + `>= 25m` review buffer, phase-scoped `EXTRA_PRACTICE`, mastery anti-gaming (`usedSolutionReveal`), isolated skill aggregation, SM-2 lapse reset.
  - [`m3-veto-integrity.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/m3-veto-integrity.test.ts) (`3` tests): option-index balance (`maxShare <= 0.35`) across exercises/quizChecks/assessments/readings, zero joke distractors, 6 unique hints per exercise with zero L1–L5 spoilers, `0 HUMAN_REVIEWED`, `ex-p01-02` `HIDDEN` test, `118+` mutants, `15` `CODE_DEBUG` assessment solutions, recursive ASCII KaTeX `\text{}` check across `content/**/*.json`.
  - [`labs-engines.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/labs-engines.test.ts) (`5` tests): `15` lab catalog items, balanced follow-up Q&A (`max <= 40%`), analytical verification of Labs 1–15 (incl. real Ridge polynomial normal equations in Lab 6, padding/stride in Lab 9, box mask IoU/Dice in Lab 15).
  - [`src/__tests__/engines.test.ts`](file:///d:/Code%20Web/StudyAI/src/__tests__/engines.test.ts) (`10` tests): core engine contracts plus M5 Section 7 (`safeExternalUrl`/`safeMarkdownHref` protocol allowlisting & Python `HARNESS_PYTHON` import blocklist for `js`, `pyodide_js`, `pyodide.http`, `urllib`, `http`, `socket`, `importlib`).
- **10 Integration Boundaries (`tests/integration/`):**
  - [`storage-backup.test.ts`](file:///d:/Code%20Web/StudyAI/tests/integration/storage-backup.test.ts) (`1` test) + [`m5-integration.test.ts`](file:///d:/Code%20Web/StudyAI/tests/integration/m5-integration.test.ts) (`6` tests): Dexie v2 seed, `projectMilestones` + v1 backup backward compatibility, >10MB & malformed import rollback, diagnostic->420m/wk planner pipeline, 6-state lesson mastery lifecycle + failed gate retry + overdue review + SM-2 lapse, project completion + `SkillEvidence` career readiness, server loader parity (`125`/`258`/`14`/`153`/`14`/`9`/`8`), `PyodideRunnerClient` watchdog timeout termination, and graph/career/weekly parity.
- **28 Browser Flows (`9/9` Playwright Chromium E2E Specs):**
  - [`m2-vertical-slice.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m2-vertical-slice.spec.ts) (`3/3`): lazy `/dashboard` check, 14-route HTTP 200 sweep, mobile `390x844` drawer & theme toggle, `/resources` lazy reference tab, `diag-d3-2` Pyodide + 19-step vertical slice, XSS probe, Export/Invalid-Import/Reset/Import, `input()` stdin & infinite-loop **Dừng** respawn.
  - [`m3-integration.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m3-integration.spec.ts) (`2/2`): `UX-M2-01..06` desktop/mobile verification, 21-item diagnostic, `/learn` `125/125` + 8 phase/track lessons with `0 HUMAN_REVIEWED` badge, `ex-p01-02` browser Pyodide rejection of hardcoded stdout (`1/2` -> `2/2`), `/assessments` (`14` gates), `/english` (`14` readings, `153` glossary).
  - [`m4-studio-labs-career.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m4-studio-labs-career.spec.ts) (`3/3`): `/projects` all `9` routes + F5 milestone persistence + `<dialog>` reference reveal gate + 4 research blueprints, all `15` `/labs/lab-*` SVGs & live controls (Lab 6 Degree `7` -> Ridge `0.25`, Lab 9 pad/stride, Lab 15 box IoU/Dice), `/career` live gaps + target persistence + CV/GitHub/Anti-AI + 8 interview rubrics.
  - [`m5-28-flows.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m5-28-flows.spec.ts) (`1/1`): Failed mastery gate (`0%`) -> remediation links & scroll-into-view (`UX-M5-03`) -> retake (`100%`), `/english` mobile `390x844` `0` overflow & no duplicate `"Tuần 1:"` (`UX-M5-01`) + SM-2 flashcard rating, `/notes` SM-2 lapse/recall, global search navigation, keyboard skip link & `Escape` dialog dismissal, settings budget clamp (`500 -> 420`) & theme reload, Project Studio clean hardware/dataset labels & inline `.venv` code rendering (`UX-M5-02`, `UX-M5-04`) + project completion updating `/career`, `/resources` `https://` + `rel="noopener noreferrer"` links, offline L1–L6 hints on `/practice`, and live Chromium Pyodide Web Worker blocking `import js` and `import urllib.request`.

---

## 3. Audits & Simulated Learner Review Sign-Offs

- **Security Audit:** [`docs/overnight/evidence/SECURITY_AUDIT.md`](file:///d:/Code%20Web/StudyAI/docs/overnight/evidence/SECURITY_AUDIT.md) — **PASS** (`0` Critical/High findings).
- **Accessibility & Performance Audit:** [`docs/overnight/evidence/A11Y_PERF_AUDIT.md`](file:///d:/Code%20Web/StudyAI/docs/overnight/evidence/A11Y_PERF_AUDIT.md) — **PASS** (`420.9 KB` max static chunk `< 500 KB`, `0` eager Pyodide/reference loads on `/dashboard`, `0` clickable divs, all `15/15` lab SVGs `role="img"`).
- **Simulated Learner Session (`USER_REVIEW_01.md`):** [`docs/overnight/reviews/USER_REVIEW_01.md`](file:///d:/Code%20Web/StudyAI/docs/overnight/reviews/USER_REVIEW_01.md) reported `0 CRITICAL`, `0 HIGH`, `2 MEDIUM` (`UX-M5-01`, `UX-M5-02`), `2 LOW` (`UX-M5-03`, `UX-M5-04`). All 4 items were fixed by `@builder` (`#88`), added to [`tests/e2e/m5-28-flows.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m5-28-flows.spec.ts), and re-verified passing in `npm run verify:all`.
- **Content Provenance Honesty:** `4` `VIETNAMESE_AUTHORED` + `121` `AI_TECHNICALLY_REVIEWED` core lessons (`0 HUMAN_REVIEWED`), plus `542` `ORIGINAL_ENGLISH` lazy reference archive lessons.
