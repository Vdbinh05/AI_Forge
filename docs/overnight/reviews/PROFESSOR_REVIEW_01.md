# PROFESSOR REVIEW 01 — MILESTONE 1 ACADEMIC & FEASIBILITY AUDIT

- **Reviewer**: Independent Professor (Academic VETO Authority)
- **Initial Audit Timestamp**: 2026-11-28 (Verdict: `VETOED` — 4 High/Critical Issues)
- **Re-Review Timestamp**: 2026-11-28 (Post-Remediation Verification of Fixes 1–4)
- **Rubric Applied**: `docs/overnight/reviews/PROFESSOR_RUBRIC_M1.md`
- **Verification Cross-Check**: `docs/overnight/evidence/M1_VERIFICATION.md` + direct file inspection + independent read-only Node invariant & live URL checks run by Professor
- **Final Verdict**: **`APPROVED`** *(All 4 VETO objections verified resolved; Milestone 1 cleared for `M1-7-EXIT-GATE` sign-off)*

---

## 1. Executive Summary

During the initial Milestone 1 academic review (`2026-11-28`), Professor issued a **`VETOED`** verdict after direct file inspection identified 4 material defects: (1) all 14 `assess-*` assessments were dead-end DAG leaf sinks (`assess-p03-mastery` did not gate Phase 5; `proj-research-ext` bypassed Phase 10 & VLMs/LoRA), (2) pedagogical prerequisite inversions in Phases 4, 6, and 10, (3) Week 2 over-compression (10 lessons), `0 min` spaced review in Weeks 4 and 12, and under-allocated `proj-1-image-classifier` (`195m`), and (4) missing `Module` entity layer, `executionRuntime` enum mismatch, incomplete `DIAGNOSTIC_SPEC` routing thresholds, and inconsistent `VERIFIED_MANDATORY` vs `HISTORICAL` tags on expired `fptjobs.com/25885`.

Following Coordinator and Builder remediation, Professor directly inspected all modified artifacts (`CURRICULUM_GRAPH.json`, `WEEKLY_PLAN.json`, `CAREER_SKILL_MATRIX.json`, `SOURCE_CATALOG.json`, `PRODUCT_SPEC.md`, `CURRICULUM_SPEC.md`, `DIAGNOSTIC_SPEC.md`, and `M1_VERIFICATION.md`) and executed an independent read-only invariant & HTTP verification check. **Every critical objection is resolved. Milestone 1 is `APPROVED`.**

---

## 2. Gate 1–5 Audit (`M1-1` to `M1-5`) — Post-Remediation Status

| Gate | Artifact(s) Inspected | Final Status | Direct Verification Evidence |
|---|---|---|---|
| **Gate 1 (`M1-1`)** | `docs/research/OLD_PLATFORM_AUDIT.md` | **PASS** | Verified directly against `https://ai-engineering-from-scratch-plum.vercel.app/`. Accurately captures 20 phases, 503 lessons (`316` machine-translated, `187` untranslated, `0` human-reviewed), fork release `b127165ab025`, zero `<script>` tags, HTTP 503 auth/DB blocker, blank `#lesson-content` on `lesson.19.01`, title-only `/search`, missing KaTeX, and learner-profile pedagogical critique. |
| **Gate 2 (`M1-2`)** | `docs/research/SOURCE_LICENSE_REPORT.md`, `reference/upstream-aifs/LICENSE`, `manuals/docker-sandboxes-101/research/sources/LICENSES.md` | **PASS** | Pinned commit `f5c9b4ac005ef93cc2200b565387f658660859e9` verified; `b127165ab025` honestly verified absent in upstream history; root MIT (`Rohit Ghumare`) and subdirectory Apache-2.0/MIT/Proprietary notices properly audited (excluding `manuals/` due to Docker `sbx` proprietary clauses); zero execution confirmed. |
| **Gate 3 (`M1-3`)** | `scripts/import-content/import-upstream.mjs`, `docs/research/IMPORT_SUMMARY.json`, `content/imported/manifest.json`, `phase-00/04/19.json` | **PASS** | Clean Node ESM static reader using `assertInside()` path containment and zero `child_process` calls. Deterministic IDs (`aifs-pXX-*`), full provenance on all 542 lessons (`717` `.py` files, `2362` quiz items, `2175` exercises, `298` assets, `72600` min), honest `ORIGINAL_ENGLISH` + `UNREVIEWED_IMPORT` labels, and 23/23 SHA-256 idempotency. |
| **Gate 4 (`M1-4`)** | `content/resources/SOURCE_CATALOG.json` | **PASS** | `36` sources (35 Section 1.4/Track B URLs + `src-tfm-vit-paper` `https://arxiv.org/abs/2010.11929`, verified live HTTP 200). `verificationNote` clarifies that `estMinutes` applies strictly to listed targeted subsections/chapters and accounts for weak-to-mid English glossary lookup overhead. |
| **Gate 5 (`M1-5`)** | `content/career/CAREER_SKILL_MATRIX.json` | **PASS** | Expired `fptjobs.com` postings (`req-fpt-python-oop`, `req-fpt-english`, `req-fpt-ml-dl-cv`, `req-fpt-rag-systems`) are now consistently tagged `HISTORICAL`; active FPT AI Residency announcement (`daihoc.fpt.edu.vn`, live HTTP 200) is cited explicitly; `assess-eng-mastery` is linked in `req-fpt-english` and `req-qualcomm-math-dl-english`; NVIDIA `893396530651` quotes and Qualcomm SPA `UNKNOWN_UNVERIFIED` flags verified directly. *(Minor non-blocking note: `req-nvidia-benchmarking-research` may optionally also cite `assess-eng-mastery` in M4 Career UI.)* |

---

## 3. Seven-Dimension Rubric Evaluation (`M1-6`) — Post-Remediation Status

| Dimension | Initial | Final | Direct Post-Remediation Evidence |
|---|---|---|---|
| **D1: Learner Fit, Vietnamese & Anti-AI-Dependency** | PASS | **PASS** | C++->Python bridge (binding/aliasing, `std::vector` vs `list`/copy, `std::unordered_map` vs `dict`, mutable default trap, LEGB, tracebacks, NumPy vectorization), L1–L5 active modalities, and 6-level hint ladder gating L6 solutions. |
| **D2: Curriculum DAG Rigor (`CURRICULUM_GRAPH.json`)** | VETO | **PASS** | Independent Node verification confirmed `0` cycles across all `148` unified entities, `badMods: []`, `0` chronological errors, and only `assess-dsa-mastery` remaining as an expected terminal track-level sink. `assess-diag-00` gates `lesson-p01-01` & `lesson-eng-01`; `mini-p01..05` gate `assess-p01..05-mastery`; `proj-1..3` gate `assess-p06..08-mastery`; `assess-p03-mastery` gates **both** `lesson-p04-01` & `lesson-p05-01`; `assess-p10-mastery` & `assess-eng-mastery` gate `lesson-p11-01`; `proj-research-ext` requires `assess-p11-mastery`, `lesson-p09-08`, `lesson-p10-06`, & `proj-2-visual-search`. Phase 4 (`lesson-p04-01` Split/Leakage first), Phase 6 (`lesson-p06-05` build/shape-test small CNN before `lesson-p06-06` ResNet/MobileNet/ConvNeXt), and Phase 10 (`lesson-p10-01` Box IoU before NMS; `lesson-p10-03` Mask IoU/Dice/mAP) inversions all corrected. |
| **D3: Math, ML, DL & CV Academic Accuracy** | PASS | **PASS** | `CURRICULUM_SPEC.md` and Phase 4/6/10 DAG structure cleanly distinguish Cosine vs L2 ranking equivalence on L2-normalized vectors, fit-on-train pipeline hygiene (`lesson-p02-08` carries explicit anti-leakage boundary note deferring fit-on-train to `lesson-p04-01`), semantic/instance/panoptic segmentation, retrieval Recall@K vs RAG faithfulness, and browser simulation vs RTX 4060 training. |
| **D4: Workload Feasibility (`WEEKLY_PLAN.json` <= 420m/wk)** | VETO | **PASS** | Independent verification confirmed `22/22` weeks `<= 415 <= 420 min/wk` (`weekErrors: []`), Weeks 1–12 = `4,760 <= 5,040 min` (`79.33h / 84h`), Weeks 1–22 = `8,595 min`, **every week 1..22 has `reviewMinutes >= 25m`** (`30–75m` across W1–12; W4 = `45m`, W12 = `30m`), Phase 1 is cleanly decompressed across Weeks 1–3 (`7` lessons in W1 & W2 with `70m` headroom each), `proj-1-image-classifier` expanded to `240m`, and `assess-eng-mastery` aligned in Week 13 directly after Week 12. *(Forward M3 advisory: Weeks 6 and 11 sit at 410–415m across 9 compact units, so Milestone 3 lesson authoring must strictly respect those 35–45m scopes without bloating lesson length.)* |
| **D5: Diagnostic & Mastery Validity (`DIAGNOSTIC_SPEC.md`, `PRODUCT_SPEC.md`)** | NEEDS_REVISION | **PASS** | `DIAGNOSTIC_SPEC.md` Section 3 now explicitly specifies `phase-05`, `phase-06`, and `track-a` placement rules, deterministic `aiDependencyRisk` (`LOW | MEDIUM | HIGH`) thresholds, C++ non-bypass invariants, Math Gate Integrity (`assess-p03-mastery`), and smooth Core Path extension (~13–14 weeks) when multi-domain `EXTRA_PRACTICE` triggers so `<= 420 min/wk` and `reviewMinutes >= 25` are never violated. |
| **D6: Hardware & Windows 11 Feasibility** | NEEDS_REVISION | **PASS** | `CURRICULUM_GRAPH.json` now includes `25` canonical `modules` with valid `moduleId` on all `148` entities and unified `executionRuntime` enum (`PYODIDE_BROWSER`, `LOCAL_PYTHON_CPU`, `LOCAL_RTX4060_GPU`, `LOCAL_WSL2_DOCKER`) matching `PRODUCT_SPEC.md` 1:1 (`badRuntimes: []`; `lesson-p07-06`, `lesson-p08-07`, `lesson-p10-06` tagged `LOCAL_WSL2_DOCKER`). `PRODUCT_SPEC.md` Section 5 specifies lazy `pyodide.loadPackage(['numpy', 'sqlite3'])`. |
| **D7: Career Alignment Traceability** | NEEDS_REVISION | **PASS** | All `CAREER_SKILL_MATRIX.json` `skillIds`, `lessonIds`, `assessmentIds`, and `projectIds` resolve cleanly (`careerMissing: []`), expired `fptjobs.com` tags are corrected to `HISTORICAL` (`careerExpiredVerified: []`), and Research Extension requires completed Phase 9/10 VLM/TAO foundations. |

---

## 4. Remediation Audit Log (Fixes 1–4 Verified)

| Fix ID | Requirement | Direct Verification Result |
|---|---|---|
| **Fix 1** | Mastery gate wiring + Phase 9/10->`proj-research-ext` closure | **VERIFIED** (`assess-diag-00`, `assess-p01..11-mastery`, `mini-p01..05`, `proj-1..3`, `lesson-p09-08`, `lesson-p10-06` wired with `0` cycles & `0` chronological violations). |
| **Fix 2** | Phase 4, Phase 6 & Phase 10 pedagogical ordering | **VERIFIED** (`lesson-p04-01` split/leakage first; `lesson-p06-05` small CNN before `06` ResNet/MobileNet/ConvNeXt; `lesson-p10-01` Box IoU before NMS). |
| **Fix 3** | Week 1–3 Phase 1 decompression, W4/W12 review buffers, Project 1 `240m`, `assess-eng-mastery` alignment & multi-domain `EXTRA_PRACTICE` policy | **VERIFIED** (`sumW1_12 = 4760`, `sumAll = 8595`, `reviewMinutes >= 25` on all 22 weeks, `W1/W2 = 350m` & `7` lessons each, `proj-1-image-classifier = 240m`, `assess-eng-mastery` in W13). |
| **Fix 4** | Canonical `modules`, unified `executionRuntime` enum, Pyodide `numpy`/`sqlite3` clarity, `DIAGNOSTIC_SPEC` rules, `SOURCE_CATALOG` notes & ViT paper, `CAREER_SKILL_MATRIX` provenance | **VERIFIED** (`25` modules, `0` invalid `moduleId`s, `0` invalid runtimes, `36/36` HTTP 200 sources, `7/7` HTTP 200 career URLs, `0` expired `VERIFIED_*` labels). |

---

## 5. Final Sign-Off & Forward Advisories for Milestone 2 / Milestone 3

- **Milestone 1 Exit Gate (`M1-7-EXIT-GATE`) Verdict**: **`APPROVED`**
- **Advisories for Upcoming Milestones** *(non-blocking for M1)*:
  1. **M2 Adaptive Planner (`src/lib/`)**: Implement the multi-domain `EXTRA_PRACTICE` smooth extension (`~13–14 weeks`) explicitly so `<= 420 min/week` and `reviewMinutes >= 25` hold dynamically under realistic high-AI-dependency diagnostic profiles.
  2. **M3 Content Authoring**: Respect the tight `35–45 min` unit durations in denser weeks (e.g., Week 6 and Week 11) so lessons remain crisp, focused, and completable without exceeding weekly time budgets.
  3. **M4 Career Center**: Optionally surface `assess-eng-mastery` alongside `assess-p11-mastery` for `req-nvidia-benchmarking-research`.
