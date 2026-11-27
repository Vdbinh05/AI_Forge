# AI Forge V2 — Milestone 4 Independent Verification Report

> **Role & Independence:** Authored by `tester` (independent technical verifier) in `d:\Code Web\StudyAI`. Production directories (`src/`, `content/`, `projects/`, `scripts/`) were not modified by `tester`. All Vitest, TypeScript, ESLint, Next.js build, and Playwright Chromium suites were executed **after** `@builder` fixed `BUG-M4-01` and `BUG-M4-02` and after final `tester` test edits.
> **Overall Verdict:** **PASS (`0` defects remaining; `2` defects caught during verification and resolved cleanly by `@builder`)**

---

## 1. Python Project Verification (`5` Mini-Projects + `3` Portfolio Projects + `research-extension`)

Executed `python -m unittest discover` across every `starter` vs `reference` implementation under **both** isolated `.venv` (Python `3.13.2`, stdlib-only) and System Python (`3.13.2` with `numpy 2.5.0`, `pandas 3.0.3`, `torch 2.14.0`, without installing any missing global packages).

### Starter Failure vs Reference Pass Matrix

| Project Directory | Isolated `.venv` (`starter` -> `reference`) | System Python 3.13.2 (`starter` -> `reference`) | Optional Dependency Skips (Honest Disclosure) |
|---|---|---|---|
| `projects/mini-01-cli-tracker` | `rc=1` (`5` errors / `5`) -> `rc=0` (`5/5` `OK`) | `rc=1` (`5` errors / `5`) -> `rc=0` (`5/5` `OK`) | Pure Python stdlib (`0` skips) |
| `projects/mini-02-data-cleaner` | `rc=1` (`3` err, `1` skip) -> `rc=0` (`4` ran, `1` skip) | `rc=1` (`4` errors / `4`) -> `rc=0` (`4/4` `OK`, `0.665s`) | `.venv` skips `pandas`; System Python executes all `4/4` |
| `projects/mini-03-linalg-numpy-engine` | `rc=1` (`2` err, `3` skip) -> `rc=0` (`5` ran, `3` skip) | `rc=1` (`5` errors / `5`) -> `rc=0` (`5/5` `OK`) | `.venv` skips `numpy`; System Python executes all `5/5` |
| `projects/mini-04-sklearn-exp` | `rc=1` (`2` err, `4` skip) -> `rc=0` (`6` ran, `4` skip) | `rc=1` (`4` err, `1` skip) -> `rc=0` (`6` ran, **`1` skip**) | System Python runs `5/6` pure/NumPy tests and skips `1` (`test_optional_sklearn_pipeline`: `scikit-learn chưa được cài đặt trong môi trường hiện tại`) |
| `projects/mini-05-pytorch-loop` | `rc=1` (`2` err, `2` skip) -> `rc=0` (`4` ran, `2` skip) | `rc=1` (`4` errors / `4`) -> `rc=0` (`4/4` `OK`, `1.683s`) | `.venv` skips `torch`; System Python executes full CPU PyTorch loop (`0` skips) |
| `projects/project-1-image-classifier` | `rc=1` (`4` err, `4` skip) -> `rc=0` (`8` ran, `4` skip) | `rc=1` (`8` errors / `8`) -> `rc=0` (`8/8` `OK`, `2.311s`) | `.venv` skips `torch`; System Python executes all `8/8` (`test_no_split_leakage`, metrics/ECE, CPU PyTorch smoke training) |
| `projects/project-2-visual-search` | `rc=1` (`4` err, `4` skip) -> `rc=0` (`9` ran, `4` skip) | `rc=1` (`5` err, `2` skip) -> `rc=0` (`9` ran, **`2` skip**) | System Python runs `7/9` NumPy/service-logic tests and skips `2` (`test_optional_faiss_matches_exact_knn` [`faiss-cpu`], `test_optional_fastapi_routes` [`fastapi`]) |
| `projects/project-3-rag-system` | `rc=1` (`7` err, `1` skip) -> `rc=0` (`9` ran, `1` skip) | `rc=1` (`7` err, `1` skip) -> `rc=0` (`9` ran, **`1` skip**) | Runs `8/9` TF-IDF/BM25/citation/refusal/prompt-injection tests and skips `1` (`test_optional_fastapi_endpoint` [`fastapi`]) |
| `projects/research-extension` | `rc=1` (`2` err, `3` ran) -> `rc=0` (`3/3` `OK`) | `rc=1` (`2` err, `3` ran) -> `rc=0` (`3/3` `OK`) | Pure Python stdlib (`0` skips; starter passes 1 static JSON blueprint test & fails 2 evaluation code TODOs) |

- **Benchmark & Hardware Honesty:** `project-1..3` starter/reference templates keep unmeasured GPU metrics `null` and explicitly distinguish hardware estimates on RTX 4060 8GB / Windows 11 from local CPU test runs.

---

## 2. M3 Errata, Analytical Lab Engines & Content Validation

- **`M3-ERRATA-01` & `M3-ERRATA-02` Verified:**
  - Expanded [`tests/unit/m3-veto-integrity.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/m3-veto-integrity.test.ts) to recursively scan **all** JSON files under `content/` (`content/**/*.json`) for non-ASCII characters inside KaTeX `\text{...}` (`diag-d5-4` fixed from `\text{bệnh}` -> `\text{disease}`) -> `0` failures.
  - Verified `ASSESSMENTS.json` `SINGLE_CHOICE` strict-longest-option rate reduced to **`2/19` (`10.5%`)**.
- **`npm run validate:content`:** Exit `0` -> `Content validation PASSED (full-M3): 125/125 lessons, 258 exercises, 14/14 assessments, 153 glossary terms, 14 English readings, 9/9 studio projects, 36 verified sources, 22 weeks.`
- **`tests/unit/labs-engines.test.ts` (New, `5/5` tests passed):** Analytically verified all 15 lab math engines in [`src/lib/labs/engines.ts`](file:///d:/Code%20Web/StudyAI/src/lib/labs/engines.ts):
  - `LAB_CATALOG` completeness (`15` labs, `disclosureVi === LAB_HONEST_DISCLOSURE`, `objectiveVi`/`parameterGuideVi`/`guidedExperimentVi`, linked lessons, balanced `followUpQuestion` indices `max <= 40%`).
  - Labs 1–5 (vector norms/cosine/orthogonal/zero-vector, matrix multiplication shape guards, MSE exact & shifted regression, GD convergence vs `lr=1.2` divergence, sigmoid boundary `p=0.5`).
  - **Lab 6 (`evaluatePolynomialFit`)**: Real Normal-Equation Ridge least-squares fit (degree `1..8`, `lambda >= 0`), confirming Degree `7` & `8` overfit (`Overfitting (Variance cao)`, `trainMse = 0`) and Ridge `lambda = 0.25` shrinks non-bias `||w||^2` and reduces `valMse` cleanly.
  - **Labs 7–15**: 2-layer NN ReLU/BCE, ImageNet RGB Z-score normalization, **Lab 9** `convolve2DValid` padding (`0`/`1`) and stride (`1`/`2`) spatial shapes, `pool2D` max/avg, CM precision/recall/F1, Top-K vector search, SDPA `sqrt(dk)` softmax weights summing to `1`, RAG chunking overlap, and **Lab 15** `buildBoxMask` + `computeSegmentationOverlap` (`IoU`, `Dice`, and analytical `Dice = 2*IoU/(1+IoU)`).

---

## 3. Defects Caught & Fixed During M4 Verification

1. **`BUG-M4-01` (Fixed by `@builder` in `#70`) — Lab 6 Degree `7` vs Dataset Overfitting Mismatch (`src/lib/labs/engines.ts`):**
   - *Initial failure:* `tests/unit/labs-engines.test.ts` caught that `evaluatePolynomialFit(7, 0)` with 9 training points returned `trainMse = 0.0183, valMse = 0.0195` (`Tổng quát hóa tốt (Cân bằng)`) instead of the `Overfitting` and near-zero `Train MSE` promised verbatim in Lab 6's `guidedExperimentVi` and `followUpQuestion.promptVi`.
   - *Verified fix:* `@builder` adjusted `POLY_TRAIN_DATA` (`8` points) and `POLY_VAL_DATA` (`6` points) so Degree `7` (`trainMse=0`, `valMse=0.5176`, `Overfitting (Variance cao)`) and Degree `8` (`trainMse=0`, `valMse=0.5177`, `Overfitting (Variance cao)`) genuinely overfit while Ridge `λ=0.25` reduces `valMse` to `0.0043`. Verified by both unit test and Chromium E2E slider at Degree `7`.
2. **`BUG-M4-02` (Fixed by `@builder` in `#70`) — Async Controlled Checkbox Lag on Project Milestones (`src/components/ProjectStudioClient.tsx`):**
   - *Initial failure:* Playwright `locator.check()` threw `Clicking the checkbox did not change its state` because `handleToggleMilestone` updated React state *after* `await db.projectMilestones.put(record)`.
   - *Verified fix:* `@builder` moved `setMilestoneMap` and `setCompleted` updates optimistically before awaiting IndexedDB writes (with catch rollback). Verified in Chromium across `F5` reload.

---

## 4. Post-Final-Edit Build, Unit & Playwright Chromium E2E Runs

| Check | Command | Observed Result | Status |
|---|---|---|---|
| **Content & Schema Gate** | `npm run validate:content` | `125/125` lessons, `258` exercises, `14/14` assessments, `153` glossary, `14` readings, **`9/9` studio projects**, `36` sources, `22` weeks | **PASS** |
| **TypeScript & ESLint** | `npm run typecheck` ; `npm run lint` | `0` TS errors, `0` ESLint errors | **PASS** |
| **Unit & Integration Tests** | `npm run test:unit` | **`6` test files, `27/27` tests passed** (`3.38s`: `labs-engines` `5`, `m3-veto-integrity` `3`, `engines-adversarial` `5`, `domain-and-security` `5`, `storage-backup` `1`, `src/__tests__/engines` `8`) | **PASS** |
| **Production Build & Bundle** | `npm run build` | Next.js `16.4.6` Turbopack (`11/11` pages); largest `.next/static/chunks/*.js` = `11s39ggyf4ku6.js` at **`431,030` bytes** (`< 500 KB`) | **PASS** |
| **Playwright Chromium E2E (`M2` + `M3` + `M4`)** | `npm run test:e2e` | **`8/8` specs passed (`1.0m`)** against `next start`, `0` console errors, `0` page errors, `0` KaTeX SSR warnings:<br>- [`m2-vertical-slice.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m2-vertical-slice.spec.ts): `3/3`<br>- [`m3-integration.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m3-integration.spec.ts): `2/2` (incl. `M3-VETO-04` `0 HUMAN_REVIEWED` badge & `M3-VETO-03` Pyodide anti-hardcode check)<br>- [`m4-studio-labs-career.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m4-studio-labs-career.spec.ts): `3/3` verifying all `9` `/projects/*` routes, Section 4.1 tabs, milestone persistence across `F5`, `<dialog>` reference reveal gate, 4 research blueprints, all `15` `/labs/lab-*` SVGs & live updates (Lab 6 Degree `7` -> Ridge `0.25`, Lab 9 padding/stride, Lab 15 box IoU/Dice), and `/career` live gaps + target persistence + CV/GitHub/Anti-AI + 8 rubric-graded interview questions. | **PASS** |
