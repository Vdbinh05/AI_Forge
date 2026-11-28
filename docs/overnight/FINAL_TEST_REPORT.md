# AI Forge V2 — Consolidated Verification & Milestone 6 Cycle 1 Test Report

- **Verification Timestamp:** `2026-11-28T08:45:20+07:00`
- **Git Baseline Commit:** `ca57deeea295cfc28de79c73d4ec8e5011d73471` *(plus verified Milestone 6 Correction Cycle 1 changes `AUD-01..AUD-10`, Section 6.5 root release docs, and updated `tests/`)*
- **Independent Verifier:** `tester` (`tests/`, `docs/overnight/evidence/`, `docs/overnight/FINAL_TEST_REPORT.md`)
- **Overall Verdict:** **PASS (`0` failed automated checks across `43` Vitest unit/integration tests, `10` Playwright Chromium E2E specs, `9/9` Python projects [`57` tests], `125` lessons, `258` exercises, `14` assessments, `36` live sources, and `10/10` Section 6.5 root deliverables)**

---

## 1. Post-Final-Edit Suite Results (`verify:all`, `verify:sources`, `.venv verify.py`)

All commands below were executed sequentially **after** `@builder` completed `AUD-01..AUD-10`, Section 6.5 root docs (`#93`), and deduplicated `content/lessons/phase-07/lesson-p07-07.json` (`#97`), and **after** `tester` completed all `tests/` updates and regression additions (`m6-aud-remediation.test.ts`, `m6-aud-remediation.spec.ts`, updated `m5-28-flows.spec.ts`, `m3-veto-integrity.test.ts`, `engines-adversarial.test.ts`):

| Command | Exit Code | Duration | Exact Observed Outcome (Passes / Failures / Skips) |
|---|---:|---:|---|
| `npm run verify:all` → `typecheck` | `0` | `1.8s` | `tsc --noEmit`: `0` TypeScript errors across `src/` and `tests/` |
| `npm run verify:all` → `lint` | `0` | `6.3s` | `eslint src`: `0` ESLint errors |
| `npm run verify:all` → `validate:content` | `0` | `0.4s` | `125/125` lessons, `258` exercises (`164/164` coding with `negativeMutants`, `0` L4/L5 leaks), `14/14` assessments, `153` glossary terms, `14` English readings, `9/9` studio projects, `36` sources, `22` weeks, `15` lab links (`0` errors) |
| `npm run verify:all` → `verify:examples` (System Python `3.13.2`) | `0` | `6.7s` | Lessons: `cpu_pyodide=89`, `torch_cpu=29`, `syntax_only=7`, `non_py=0`; Exercises (`164` coding): `cpu_pyodide=138`, `torch_cpu=26`, `syntax_only=0`; Negative checks: `starter=164`, `mutants=173`, `assess_starter_fail=15`, `assess_ref_pass=15`, `assess_syntax=0` (`0` failures) |
| `npm run verify:all` → `verify:projects` (`projects/*/`) | `0` | `15.1s` | **`9/9` `reference` PASS** (`57` unit tests total; `4` optional-dependency skips disclosed below), **`9/9` `starter` FAIL** as expected (`0` unexpected starter passes) |
| `npm run verify:all` → `test:unit` (Vitest) | `0` | `10.7s` (`9.92s` runner) | **`8` test files, `43/43` tests passed, `0` failed, `0` skipped** |
| `npm run verify:all` → `build` (Next.js `16.4.6`) | `0` | `11.4s` | `11/11` static/dynamic route build groups compiled cleanly; max static JS chunk = `1eqdgvdclsx_9.js` at **`431,017` bytes (`420.9 KB` `< 500 KB`)** |
| `npm run verify:all` → `test:e2e` (Playwright Chromium) | `0` | `92.0s` (`1.5m`) | **`10/10` E2E specs passed** across `5` spec files against `next start` (`0` console errors, `0` page errors) |
| `npm run verify:sources` | `0` | — | **`36/36` external URLs HTTP `200` (`failures=0`)** |
| `.venv\Scripts\python.exe scripts/check-examples/verify.py` (isolated stdlib `.venv`) | `0` | — | Lessons: `cpu_pyodide=56`, `torch_cpu=1`, `syntax_only=68`, `non_py=0`; Exercises: `cpu_pyodide=98`, `torch_cpu=0`, `syntax_only=66`; Negative checks: `starter=98`, `mutants=102`, `assess_starter_fail=15`, `assess_ref_pass=15`, `assess_syntax=0` |
| Port `3000` Cleanup Check | `0` | — | `PORT_3000_LISTEN=False` (cleanly closed after Playwright teardown) |

### Honest Python Optional-Dependency Skip Disclosure (`verify:projects`)

Under System Python `3.13.2` (`C:\Program Files\Python313\python.exe`, with preinstalled `numpy 2.5.0`, `torch 2.14.0+cpu`, `torchvision 0.29.0+cpu`, without installing extra global packages):
- `mini-01-cli-tracker`: `5/5` pass (`0` skips)
- `mini-02-data-cleaner`: `4/4` pass (`0` skips)
- `mini-03-linalg-numpy-engine`: `5/5` pass (`0` skips)
- `mini-04-sklearn-exp`: `5/6` pass, **`1` skip** (`test_optional_sklearn_pipeline` — `scikit-learn` not installed)
- `mini-05-pytorch-loop`: `4/4` pass (`0` skips)
- `project-1-image-classifier`: `9/9` pass (`0` skips — includes local image-folder `color_jitter` + `training_explanation.json` guard)
- `project-2-visual-search`: `8/10` pass, **`2` skips** (`test_optional_faiss_matches_exact_knn` [`faiss-cpu`], `test_optional_fastapi_routes` [`fastapi`]; `OpenCLIPEncoder` adapter verified offline via mock modules)
- `project-3-rag-system`: `9/10` pass, **`1` skip** (`test_optional_fastapi_endpoint` [`fastapi`]; `DenseVectorRetriever` + `HybridRRFRetriever` + `ExtractiveGroundedGenerator` + `OptionalLocalLLMAdapter` verified passing)
- `research-extension`: `4/4` pass (`0` skips — includes `run_ablation.py` multi-seed differential ablation runner)

---

## 2. Milestone 6 Cycle 1 Remediation Coverage (`AUD-01..AUD-10` & Section 6.5)

- **`AUD-01` (Runtime Reclassification & Local CLI Receipt `AIFORGE-RECEIPT-V1`)**:
  - [`m6-aud-remediation.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/m6-aud-remediation.test.ts) verifies `ex-p11-04-fill-seed` uses `PYODIDE_BROWSER` + `numpy`, all `26` remaining `LOCAL_RTX4060_GPU` coding tasks genuinely require `torch`/`torchvision`, `scripts/verify-exercise/verify.mjs` rejects starter code (`exit != 0`) and issues valid HMAC-SHA256 `AIFORGE-RECEIPT-V1` receipts on passing stdlib (`ex-p01-01-debug-alias`) and PyTorch GPU (`ex-p05-01-debug-zero-grad`) solutions while rejecting tampered signatures, wrong exercise IDs, and unverified mutant receipts.
  - [`m6-aud-remediation.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m6-aud-remediation.spec.ts) verifies live on `/learn/lesson-p05-01` (`LOCAL_RTX4060_GPU`): Pyodide Run stays disabled, forged receipts keep status at `LEARNING`, genuine CLI receipts advance to `PRACTICED`, and passing `assess-p05-mastery` + `ex-p05-01-predict-grad` elevates to **`MASTERED`**.
- **`AUD-02` (Mandatory `CODE_DEBUG` Gate & Anti-Spam `RUBRIC_SELF_REVIEW`)**:
  - `m6-aud-remediation.test.ts` iterates over ALL `MASTERY_GATE` assessments with `CODE_DEBUG` (`assess-p01`, `p05`, `p06`, `p09`, `p10`, etc.), confirming `codeDebugGateFailed === true` and `passed === false` even with `100%` MCQ/Multi/Numeric/Rubric and attempted `answers[codeDebugId] = true` spoofing, and rejecting `"ok 1234567890123"`.
  - `m6-aud-remediation.spec.ts` verifies both `<details>` collapsible rubric UI, `"ok 1234567890123"` failure (`Câu 6: Sai`), and `>= 80%` score still blocked (`Chưa đạt điều kiện bắt buộc 0/1`) until `p05-q7` passes in Pyodide.
- **`AUD-03` (Project Studio Completion Gate & Enhanced Python Projects)**:
  - [`m5-28-flows.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m5-28-flows.spec.ts) `Flow 27` updated for the stricter contract: verifies completion is blocked at `0/3` milestones, still blocked at `3/3` with empty or `FAILED` `unittest` output, and succeeds only after `3/3` milestones + valid `Ran 10 tests ... OK` receipt -> updates `/career`.
  - `m6-aud-remediation.test.ts` + `verify:projects` verify `color_jitter` & `explanation_output_path` (`project-1`), `OpenCLIPEncoder` (`project-2`), `DenseVectorRetriever`, `HybridRRFRetriever`, `ExtractiveGroundedGenerator`, `OptionalLocalLLMAdapter` (`project-3`), and `run_ablation.py` (`research-extension`).
- **`AUD-04`, `AUD-05`, `AUD-06`, `AUD-08`, `AUD-09`, `AUD-10`**:
  - [`m3-veto-integrity.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/m3-veto-integrity.test.ts) tightened to assert **`164/164` coding exercises have `negativeMutants`** (`>= 170` total, `173` executed), `0` L1–L5 choice spoilers or full code leaks, and `translationStatus` stamped across `258` exercises, `153` glossary items, and `14` English readings (`0 HUMAN_REVIEWED`).
  - `m6-aud-remediation.spec.ts` verifies wrong `PREDICT_OUTPUT` hides `explanationVi` behind `"Xem giải thích & đáp án"` (`usedSolutionReveal: true`).
  - `m6-aud-remediation.test.ts` verifies all `/labs/*` lesson links, all `15` lab `linkedLessonId`s (incl. `lab-02`, `lab-04`, `lab-09`, `lab-10`, `lab-15`), `lesson-p06-05` non-linear ReLU wording, deduplication across all `125` lessons (`lesson-p07-07` 5x duplicate paragraph caught in `#95`, fixed by `@builder` in `#97`), `W12`/`W13` smooth `proj-1` split (`core12WeekPlannedMinutes = 4720 <= 5040`), `60..420` min/week budgets (`engines-adversarial.test.ts`), and `QUICK_REVIEW` -> `lesson-p01-09` + dynamic `/dashboard` CTA (`m6-aud-remediation.spec.ts`).
- **`AUD-07` & Section 6.5 Root Release Docs**:
  - `m6-aud-remediation.test.ts` verifies all `10/10` root files (`LICENSE`, `THIRD_PARTY_NOTICES.md`, `README.md`, `WINDOWS_SETUP.md`, `LEARNER_GUIDE.md`, `ARCHITECTURE.md`, `CURRICULUM_GUIDE.md`, `CONTRIBUTING.md`, `.env.example`, `start-ai-forge.bat`) exist, are non-empty, keep `AI_FORGE_AI_MENTOR_ENABLED=false`, and disclose `0 HUMAN_REVIEWED`.

---

## 3. Earlier Milestones & Audits Carried Forward

- **Unit & Integration Tests (`8` files, `43/43` Vitest passed):** [`domain-and-security.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/domain-and-security.test.ts) (`5`), [`engines-adversarial.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/engines-adversarial.test.ts) (`5`), [`m3-veto-integrity.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/m3-veto-integrity.test.ts) (`3`), [`labs-engines.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/labs-engines.test.ts) (`5`), [`m6-aud-remediation.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/m6-aud-remediation.test.ts) (`5`), [`storage-backup.test.ts`](file:///d:/Code%20Web/StudyAI/tests/integration/storage-backup.test.ts) (`1`), [`m5-integration.test.ts`](file:///d:/Code%20Web/StudyAI/tests/integration/m5-integration.test.ts) (`6`), and [`src/__tests__/engines.test.ts`](file:///d:/Code%20Web/StudyAI/src/__tests__/engines.test.ts) (`13`).
- **Playwright E2E Suite (`5` files, `10/10` passed):** [`m2-vertical-slice.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m2-vertical-slice.spec.ts) (`3/3`), [`m3-integration.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m3-integration.spec.ts) (`2/2`), [`m4-studio-labs-career.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m4-studio-labs-career.spec.ts) (`3/3`), [`m5-28-flows.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m5-28-flows.spec.ts) (`1/1`), [`m6-aud-remediation.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m6-aud-remediation.spec.ts) (`1/1`).
- **Security Audit:** [`docs/overnight/evidence/SECURITY_AUDIT.md`](file:///d:/Code%20Web/StudyAI/docs/overnight/evidence/SECURITY_AUDIT.md) — **PASS** (`0` Critical/High findings).
- **Accessibility & Performance Audit:** [`docs/overnight/evidence/A11Y_PERF_AUDIT.md`](file:///d:/Code%20Web/StudyAI/docs/overnight/evidence/A11Y_PERF_AUDIT.md) — **PASS** (`420.9 KB` max static chunk `< 500 KB`, `0` eager Pyodide/reference loads on `/dashboard`, `0` clickable divs, `15/15` lab SVGs `role="img"`).
- **Content Provenance Honesty:** `4` `VIETNAMESE_AUTHORED` + `121` `AI_TECHNICALLY_REVIEWED` core lessons; `56` `VIETNAMESE_AUTHORED` + `202` `AI_TECHNICALLY_REVIEWED` exercises; `153` glossary items and `14` English readings stamped (`0 HUMAN_REVIEWED`); plus `542` `ORIGINAL_ENGLISH` lazy reference archive lessons.
