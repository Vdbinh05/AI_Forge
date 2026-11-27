# MILESTONE 1 VERIFICATION EVIDENCE — AI FORGE V2

- **Verifier**: `TESTER` (Independent Technical Verifier)
- **Verification Runner**: [`tests/m1/verify-m1.mjs`](file:///d:/Code%20Web/StudyAI/tests/m1/verify-m1.mjs)
- **Command Executed**: `node tests/m1/verify-m1.mjs --scope all` (re-run after Professor Review 01 Fixes 1–4)
- **Final Run Timestamp (UTC)**: `2026-11-27T19:49:27.343Z` (exit code `0`, `0` failures, `0` warnings)
- **Overall Milestone 1 Technical Verdict**: **PASS (`M1-T1`..`M1-T8` ALL PASS, Professor Fixes 1–4 Verified)** — Ready for `@professor` re-review (`M1-7-EXIT-GATE`).

---

## 1. Gate Summary (Post-Remediation)

| Gate ID | Scope | Status | Key Observed Result |
|---|---|---|---|
| `M1-T1` | `M1-1-OLD-AUDIT` (`OLD_PLATFORM_AUDIT.md` + live Vercel checks) | **PASS** | All 8 domains + `b127165ab025` documented; `/`, `/course`, `lesson.01.01`, `lesson.19.01` HTTP `200`; `lesson.19.01` blank `#lesson-content` confirmed; `/login` HTTP `503` |
| `M1-T2` | `M1-2-UPSTREAM-CLONE` (`reference/upstream-aifs/` + `SOURCE_LICENSE_REPORT.md`) | **PASS** | `HEAD === f5c9b4ac005ef93cc2200b565387f658660859e9`; full clone (`4148` commits); clean tree; `b127165ab025` confirmed absent; MIT + nested notices verified; zero upstream execution |
| `M1-T3` | `M1-3-IMPORT-PIPELINE` (2-run idempotency, SHA-256 & non-overwrite) | **PASS** | `23/23` output files (`content/imported/` + `IMPORT_SUMMARY.json`) byte-for-byte identical across Run 1, Run 2, and baseline; `0` changes to protected `content/` dirs; `542` unique lessons |
| `M1-T4` | `M1-3-IMPORT-PIPELINE` (provenance & content completeness) | **PASS** | `542/542` lessons verified: valid `sourceRepo`, pinned `sourceCommit`, existing `originalPath` (incl. `717` `.py` files & `298` assets), `MIT` license, `ORIGINAL_ENGLISH`, `UNREVIEWED_IMPORT`, non-empty sections, bounded quiz indices |
| `M1-T5` | `M1-4-SOURCES` (`SOURCE_CATALOG.json` schema + live HTTP) | **PASS** | `36/36` sources (35 Section 1.4 URLs + `src-tfm-vit-paper` `2010.11929`) with subsection time scope notes; `0` schema errors; `36/36` live HTTP `200` |
| `M1-T6` | `M1-5-CAREER-MATRIX` (`CAREER_SKILL_MATRIX.json` + live HTTP) | **PASS** | Targets A/B/C (`13` requirements): expired `fptjobs.com` items honestly tagged `HISTORICAL`, `assess-eng-mastery` linked, `7/7` unique URLs (incl. `daihoc.fpt.edu.vn` FPT AI Residency) live HTTP `200` |
| `M1-T7` | `M1-6-CURRICULUM-DESIGN` (`CURRICULUM_GRAPH.json` DAG, Modules, Runtimes & Specs) | **PASS** | `148/148` unified entities (`125` lessons + `14` assessments + `9` projects), `25` modules (all `moduleId` valid), `25` skills, `14` phases/tracks; `0` cycles, `0` sink mastery gates (`assess-diag-00`, `assess-p01..10-mastery` all gate downstream), `assess-p03-mastery` gates `p04-01` & `p05-01`, `proj-research-ext` requires `assess-p11-mastery` + `lesson-p09-08` + `lesson-p10-06`; Phase 4/6/10 ordering fixed; unified `executionRuntime` enum (`PYODIDE_BROWSER: 68`, `LOCAL_PYTHON_CPU: 25`, `LOCAL_RTX4060_GPU: 29`, `LOCAL_WSL2_DOCKER: 3`) matching `PRODUCT_SPEC.md`; `DIAGNOSTIC_SPEC.md` rules complete |
| `M1-T8` | `M1-6-CURRICULUM-DESIGN` (`WEEKLY_PLAN.json <= 420m/wk` & Rebalanced Pacing) | **PASS** | `22/22` weeks `<= 420` min/wk (`min=350`, `max=415`); **22/22 weeks have `reviewMinutes >= 25`** (`25..100m`); Week 2 decompressed (`7` lessons, `350m`); `proj-1-image-classifier = 240m` (Week 12); `assess-eng-mastery` in Week 13; Weeks 1–12 sum `= 4760 <= 5040` min (`79.33h / 84h`); Weeks 1–22 sum `= 8595` min; `148/148` entities scheduled with `0` duration mismatches & `0` chronological/intra-week prereq violations |

---

## 2. Detailed Remediation Verification (`Fixes 1–4`)

### Fix 1 — Mastery Gates & Research Extension Wiring (`CURRICULUM_GRAPH.json`)
- Verified `sinkAssessmentsCount: 0` across `assess-diag-00` and `assess-p01-mastery`..`assess-p10-mastery`.
- Verified `mini-p01..05` -> `assess-p01..05-mastery` and `proj-1..3` -> `assess-p06..08-mastery`.
- Verified `assess-p03-mastery` gates **both** `lesson-p04-01` and `lesson-p05-01`.
- Verified `proj-research-ext` prerequisites include `assess-p11-mastery`, `lesson-p09-08`, and `lesson-p10-06`.
- Full unified graph (`148` nodes/assessments/projects): Kahn topological sort `148/148`, 3-color DFS cycles `0`, unreachable nodes from `lesson-p00-01` `0`, core phase inversions `0`.

### Fix 2 — Phase 4, Phase 6 & Phase 10 Pedagogical Ordering
Inspected `CURRICULUM_GRAPH.json` directly:
- **Phase 4**: `lesson-p04-01` (*Train/Val/Test Split, Cross-Validation & Chống Data Leakage*, prereq `assess-p03-mastery`) now precedes `lesson-p04-02` (*Hồi quy tuyến tính*), `lesson-p04-03` (*Hồi quy Logistic*), `lesson-p04-04` (*Feature Engineering & Scikit-learn Pipeline không rò rỉ*), and `lesson-p04-05` (*K-Means & PCA*).
- **Phase 6**: `lesson-p06-05` (*Xây dựng CNN nhỏ từ đầu & Kiểm chứng shape từng tầng*) precedes `lesson-p06-06` (*Kiến trúc CNN hiện đại: ResNet, MobileNet & ConvNeXt-Tiny*).
- **Phase 10**: `lesson-p10-01` (*Phát hiện vật thể, Bounding Boxes, Box IoU & NMS*) covers Box IoU before NMS, and `lesson-p10-03` covers *Thước đo phân vùng: Mask IoU, Dice Coefficient & Boundary mAP*.

### Fix 3 — Rebalanced Workload, Review Buffers & Project 1 Allocation (`WEEKLY_PLAN.json`)
- Week 2 decompressed from `10` lessons (`410m`) to **`7` lessons** (`350m`, `75m` spaced review).
- Every week `1..22` now includes an explicit `review` slot (`25m`–`100m`; Week 4 = `45m`, Week 12 = `30m`).
- `proj-1-image-classifier` expanded from `195m` to **`240m`** (Week 12).
- `assess-eng-mastery` moved from Week 16 to **Week 13** (`30m`), aligned directly after `lesson-eng-12`.
- Weeks 1–12 total: **`4,760` min** (`<= 5,040` min); Weeks 1–22 total: **`8,595` min**; `148/148` graph entities scheduled with `0` duration mismatches and `0` chronological/intra-week prerequisite violations.

#### Recomputed Per-Week Breakdown (Post-Remediation)

| Week | Segment | Lessons | Review (min) | Leaf Sum (min) | Declared (min) | Margin vs 420m |
|---:|---|---:|---:|---:|---:|---:|
| 1 | `core-12w` | 7 | 60 | 350 | 350 | +70 |
| 2 | `core-12w` | 7 | 75 | 350 | 350 | +70 |
| 3 | `core-12w` | 7 | 50 | 410 | 410 | +10 |
| 4 | `core-12w` | 9 | 45 | 370 | 370 | +50 |
| 5 | `core-12w` | 6 | 70 | 400 | 400 | +20 |
| 6 | `core-12w` | 9 | 45 | 410 | 410 | +10 |
| 7 | `core-12w` | 6 | 65 | 410 | 410 | +10 |
| 8 | `core-12w` | 8 | 30 | 410 | 410 | +10 |
| 9 | `core-12w` | 8 | 55 | 410 | 410 | +10 |
| 10 | `core-12w` | 6 | 60 | 410 | 410 | +10 |
| 11 | `core-12w` | 9 | 55 | 415 | 415 | +5 |
| 12 | `core-12w` | 3 | 30 | 415 | 415 | +5 |
| 13 | `extension-post-w12` | 7 | 45 | 395 | 395 | +25 |
| 14 | `extension-post-w12` | 4 | 55 | 400 | 400 | +20 |
| 15 | `extension-post-w12` | 3 | 25 | 400 | 400 | +20 |
| 16 | `extension-post-w12` | 6 | 75 | 365 | 365 | +55 |
| 17 | `extension-post-w12` | 0 | 50 | 395 | 395 | +25 |
| 18 | `extension-post-w12` | 5 | 100 | 355 | 355 | +65 |
| 19 | `extension-post-w12` | 6 | 50 | 400 | 400 | +20 |
| 20 | `extension-post-w12` | 5 | 85 | 395 | 395 | +25 |
| 21 | `extension-post-w12` | 4 | 95 | 350 | 350 | +70 |
| 22 | `extension-post-w12` | 0 | 60 | 380 | 380 | +40 |

### Fix 4 — Modules, Runtime Enums, Diagnostic Spec, Source Catalog & Career Matrix
- **`CURRICULUM_GRAPH.json` Modules & Runtimes**: `25` canonical `modules` added; `125/125` lessons carry valid `moduleId` and canonical `executionRuntime` (`PYODIDE_BROWSER: 68`, `LOCAL_PYTHON_CPU: 25`, `LOCAL_RTX4060_GPU: 29`, `LOCAL_WSL2_DOCKER: 3` on `lesson-p07-06`, `lesson-p08-07`, and `lesson-p10-06`), matching `PRODUCT_SPEC.md`.
- **`DIAGNOSTIC_SPEC.md`**: Verified presence of explicit `phase-05`, `phase-06`, `track-a`, and deterministic `aiDependencyRisk` (`LOW | MEDIUM | HIGH`) thresholds.
- **`SOURCE_CATALOG.json`**: Verified `36/36` sources live HTTP `200` (including newly added `src-tfm-vit-paper`: `https://arxiv.org/abs/2010.11929` — `[2010.11929] An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale`).
- **`CAREER_SKILL_MATRIX.json`**: Verified `0` expired `fptjobs.com` rows mislabeled `VERIFIED_*`, `assess-eng-mastery` linked, and `7/7` unique URLs (including `https://daihoc.fpt.edu.vn/hcm/fpt-software-fpt-ai-residency-opens-limited-research-positions-for-a-top-ranked-ai-project/`) live HTTP `200`.

---

## 3. Baseline Evidence (`M1-T1` .. `M1-T4` Unchanged Core Checks)
- `M1-T1` Old Platform Live HTTP: `/`, `/course`, `lesson.01.01`, `lesson.19.01` (`blankContentDivObserved: true`) HTTP `200`; `/login` HTTP `503`.
- `M1-T2` Upstream Pin & License: `HEAD === f5c9b4ac005ef93cc2200b565387f658660859e9`, `4148` commits, clean tree, `b127165ab025` absent, MIT + nested notices audited, zero upstream runtime execution.
- `M1-T3` & `M1-T4` Import Pipeline: `23/23` files 2x SHA-256 identical + baseline parity; protected `content/` dirs untouched; `542/542` imported lessons (`717` `.py`, `2362` quiz, `2175` exercises, `298` assets) passed full provenance, existing `originalPath`, `ORIGINAL_ENGLISH`, `UNREVIEWED_IMPORT`, non-empty sections, and bounded quiz checks.
