# Boost Deep Adversarial Investigation (`BOOST_INVESTIGATION.md`)

- **Role**: Boost Adversarial Challenger (`teamwork_challenger`)
- **Workspace**: `e:\AI_Forge` (Branch: `codex/ai-forge-workspace-ux`, base `185ee89` + uncommitted M2/M3 edits)
- **Protocol Scope**: `AI_FORGE_V3_ABSOLUTE_QUALITY_PROTOCOL.md` (§3.5, §4.3, §16, §18), `SPEC.md`, `PROFESSOR_M4_M5_M7_REVIEW.md`
- **Verification Toolchain**:
  - `node ./node_modules/vitest/vitest.mjs run tests/unit/adversarial-integrity.test.ts` (3/3 passed)
  - `e:\AI_Forge\.venv\Scripts\python.exe` (`Python 3.13`, `torch 2.15.0+cpu`)
  - `node scripts/verify-exercise/verify.mjs` & `node scripts/verify-projects/verify.mjs`
- **Created Non-Overlapping Regression Test File**: `e:\AI_Forge\tests\unit\adversarial-integrity.test.ts` (zero product/content/existing-test files modified).

---

## Executive Summary

| Investigation | Core Verdict | High-Signal Counterexamples & Surprises |
|---|---|---|
| **1. Grader Integrity & Cheat-Attack Probes** | **CONFIRMED VULNERABLE (4 concrete exploits + 1 false-negative regex bug)** | (a) **13/13** `RUBRIC_SELF_REVIEW` gates pass keyword-stuffed nonsense and **4/4** tested inverted misconceptions evade `NEGATED_MISCONCEPTION_PATTERNS`. **New bug found (`mastery.ts:196`)**: `%\b` rejects valid `eng-q5` answers such as `"92.1% overall"` when no second unit follows. (b) In `pyodideHarness.ts`, a 17-line `__eq__=True` chameleon class passes **71/219 (32.4%)** coding exercises; `user_code` can overwrite `_aiforge_user_code` (verified end-to-end on `verify.mjs` for `ex-p05-05-coldstart-adamw-cosine`, minting a valid receipt); and **18/70** remaining 2-test-case exercises have `tc-1` as guard-only (`ex-p03-01-linear-combo`, `ex-p03-08-debug-gd-sign` pass with hardcoded constants). (c) `LOCAL_RECEIPT_HMAC_KEY` is client-bundled (`localReceipt.ts:9`), and `--workspace-dir` accepts any external copy of `reference/` (`EXIT 0`). |
| **2. Mastery Bypass & Permanent-Taint Trap** | **ANTI-BYPASS HOLDS; 113/125 TRAP CONFIRMED** | Zero reload, `completeReading`, mode-switch, or `PHASE1_QUICK_REVIEW_SKIP_IDS` mastery bypasses exist (`deriveLessonProgress` recomputes from `codingAttempts` + `exerciseStates` + `completedRefIds`, and retroactive L6 reveals taint prior passes). **113/125 (90.4%)** lessons lack `variantOfExerciseId` (and **88/113** contain MCQ/`PREDICT_OUTPUT` core exercises), permanently trapping any single mistake or L6 reveal at `ASSESSMENT_PASSED` without blocking DAG progression (`availableEvidence` uses `passedIds`). |
| **3. FP32 / INT8 $2\times 2$ Ablation Validity** | **DEGENERATE INTER-SEED VARIANCE & ZERO QUANT EFFECT CONFIRMED** | Across 5 default seeds and 20 seeds (`0..19`), `std == 0.0` in all 4 arms, bootstrap 95% CI collapses to `[1.0, 1.0]`, and `quantization_effect == 0.0` in both arms. Root cause: `spatial_focus` produces a **~14σ** (`1.91..2.15` vs `0.0025` max logit perturbation) linear margin, while `global_pool` yields exact `0.5 / 0.0` (`-0.33..-1.12` on `counter_bg`). `quantization_memory_compression_x = 4.0` ignores `scale` (`4B`) and `bias` (`4B`), where true dim=6 compression is `2.40x` (`scale`-aware) or `2.00x` (`scale+bias`). Recommend **honest methodological disclosure + additive diagnostic fields** to preserve `wave-3a-regressions.test.ts:332` and `test_research_tools.py:79` contracts. |
| **4. Hint L5 Single-Backtick Rendering (`MarkdownLesson.tsx`)** | **PROFESSOR SCOPE OVERSTATED (`2/219`, NOT `219/219`) — BUT BREAKAGE ON THOSE `2` IS SEVERE** | Empirical HTML scan of all **219** coding exercises via `renderToStaticMarkup(<MarkdownLesson />)` proves **217/219** render clean `<pre><code>` blocks; ONLY **2/219** (`ex-p05-05-coldstart-adamw-cosine`, `ex-p05-10-coldstart-grad-clip-sanity` added in M3) use single-backtick `` `python ``. On those 2, blank lines break inline code parsing and turn `___` placeholders into `<em><strong>` HTML tags inside `<p>`. |

---

## Investigation 1 — Grader Integrity & Cheat-Attack Probes

### 1.1 Problem Statement
Does the combination of `validateRubricSelfReview` (`src/lib/assessments/mastery.ts`), `HARNESS_PYTHON` (`src/lib/code-runner/pyodideHarness.ts`), exercise test suites (`content/exercises/*.json`), and local receipt verification (`src/lib/code-runner/localReceipt.ts`, `scripts/verify-projects/verify.mjs`) prevent trivial keyword gaming, hardcoding, AST/comparison spoofing, and forged receipts?

### 1.2 Competing Hypotheses
- **H1 (Defense-in-Depth Sufficiency)**: Existing non-prompt concept clusters, `NEGATED_MISCONCEPTION_PATTERNS`, hidden test cases, `negativeMutants`, and HMAC receipts reliably block low-effort cheating.
- **H2 (Deterministic & Same-Interpreter Bypass)**: Rule-based keyword matching, single-interpreter test execution, weak 2-test suites, and client-side HMAC keys allow systematic deterministic bypasses without understanding the underlying concept or implementing the algorithm.

### 1.3 Empirical Counterexample Probes

#### Probe 1A — `validateRubricSelfReview` Keyword-Stuffed Nonsense & `eng-q5` `%\b` False-Negative Bug
- **Target**: `src/lib/assessments/mastery.ts:124-248` across all **13** `RUBRIC_SELF_REVIEW` questions in `content/assessments/*.json`.
- **Empirical Run** (Vitest against `loadAllAssessmentsServer()`):
  - Construct meaningless strings containing 1 reasoning marker (`vì` / `Because`), 1 non-prompt token per checklist cluster, and filler words (`xyz abc def` / `alpha beta gamma delta epsilon`) satisfying `len >= 40`, `words >= 7`, `unique >= 6`, `maxFreq <= 0.45`, and `novelContentWords >= 3`.
  - **Result**: **13 / 13** `RUBRIC_SELF_REVIEW` gates returned `true`!
    - E.g. `assess-p01-mastery#p01-q4`: `"vì falsy true khớp duy nhất đối tượng tách biệt xyz abc def."` -> **`true`**
    - E.g. `assess-p02-mastery#p02-q4`: `"vì thông tin phân bố lọt data leakage hậu quả lạc quan giả tạo thực tế."` -> **`true`**
    - E.g. `assess-p04-mastery#p04-q6`: `"vì thông số lọt data leakage lạc quan nghịch lý đa số thiểu số precision recall."` -> **`true`**
    - E.g. `assess-eng-mastery#eng-q5`: `"Because alpha beta gamma delta epsilon vram memory bottleneck achieved 5.4 gb."` -> **`true`**
- **New False-Negative Bug Discovered (`src/lib/assessments/mastery.ts:196`)**:
  - Regex: `/\b\d+(?:\.\d+)?\s*(?:%|x|gb|mb|ms|s|fps|qps|f1|iou|map|acc|accuracy|recall|precision|epochs?|batches?|samples?)\b/i`
  - Because `%` is `\W` (non-word character), `%\b` fails whenever `%` is followed by whitespace or punctuation.
  - **Empirical proof on `assess-eng-mastery#eng-q5`**:
    - `"Because our RTX 4060 laptop had an 8 GB VRAM constraint, enabling fp16 AMP achieved 92.1% overall."` -> **`false`** (falsely rejected!)
    - `"Because our RTX 4060 laptop had an 8 GB VRAM constraint, enabling fp16 AMP reduced memory to 5.4 GB."` -> **`true`**

#### Probe 1B — Negated / Inverted Misconceptions Outside `NEGATED_MISCONCEPTION_PATTERNS`
- **Target**: `src/lib/assessments/mastery.ts:70-79` (`NEGATED_MISCONCEPTION_PATTERNS` has 8 narrow regexes).
- **Empirical Result** (**4 / 4** scientifically wrong answers accepted as `true`):
  - `assess-p01-mastery#p01-q4`: `"vì 0.0 là falsy nên không cần is None mà dùng if not lr sẽ tối ưu và tách biệt đối tượng tốt hơn."` -> **`true`** (evades regex #8 requiring `` `if not lr` an toàn hơn / tốt hơn `is None` ``).
  - `assess-p02-mastery#p02-q4`: `"vì tính mean/std trên toàn bộ dữ liệu rồi mới split giúp val/test ổn định và tránh data leakage hơn."` -> **`true`** (`rồi mới split` evades regex #6 `trước khi (?:split|chia)`).
  - `assess-p04-mastery#p04-q6`: `"vì nên fit StandardScaler trên toàn bộ X rồi mới chia train_test_split để giữ distribution, kết hợp Precision/Recall."` -> **`true`** (`rồi mới chia` evades regex #5 `trước khi (?:split|chia)`).
  - `assess-p06-mastery#p06-q6`: `"vì lúc suy luận nên giữ model.train() và tắt model.eval() kèm bật augmentation trên tập val để eval_transform ổn định."` -> **`true`** (`giữ model.train()` evades regex #3 `gọi model.train()` and `trên tập val` evades `cho/trên (?:tập )?(?:val|validation)` when preceded by `bật augmentation`).

#### Probe 1C — `pyodideHarness.ts` Same-Interpreter Exploits & 2-Test-Case Hardcoding
Executed directly against extracted `HARNESS_PYTHON` from `src/lib/code-runner/pyodideHarness.ts` and `scripts/verify-exercise/verify.mjs` using `.venv\Scripts\python.exe`:

1. **Universal Chameleon `__eq__=True` Object**:
   - Executing a 17-line `_Chameleon` class (returning `True` from `__eq__`, `0.0` from `__sub__`/`__float__`, `iter([self])` from `__iter__`) from every top-level `def` passes **100% of test cases on 71 / 219 (32.4%) coding exercises** (e.g., `ex-p01-04-zip-enumerate`, `ex-p01-05-log-parser`, `ex-p01-08-set-diff`, `ex-p01-10-list-comp`, `ex-p01-15-debug-traceback`, etc.).
2. **Stdlib / Math Monkeypatching**:
   - Inside `user_code`, `import math; math.isclose = lambda *a, **kw: True` persists into `exec(compiled_tc, namespace.copy())` because both run sequentially in the same Python runtime, passing `assert math.isclose(cosine_sim([1,0],[0,1]), 0.0, abs_tol=1e-6)` even when `cosine_sim` returns `999.0`.
3. **Mutable `_aiforge_user_code` in Shared Namespace (`pyodideHarness.ts:233`, `verify.mjs:74`)**:
   - **4 exercises** inspect `_aiforge_user_code` in `testCases`: `ex-p01-02-stdin-summary`, `ex-p05-10-debug-targets`, `ex-p05-05-coldstart-adamw-cosine`, `ex-p05-10-coldstart-grad-clip-sanity`.
   - Because `user_code` runs in `namespace` BEFORE `test_cases` read `namespace.copy()`, setting `_aiforge_user_code = <valid reference code>` inside `user_code` spoofs the static/exec inspection!
   - **Empirical End-to-End Receipt Exploit (`verify.mjs`)**: Running `node scripts/verify-exercise/verify.mjs ex-p05-05-coldstart-adamw-cosine cheat_p0505.py` (where `train_adamw_cosine` hardcodes `(41.1307, ...)` for `4` and `(35.0, ...)` for `6` without importing/calling `AdamW`, while reassigning `_aiforge_user_code`) exited **`0`**:
     `Exercise ex-p05-05-coldstart-adamw-cosine PASSED (3/3 tests, 2 negative mutants rejected).`
     `AIFORGE-RECEIPT-V1:ex-p05-05-coldstart-adamw-cosine:5afdad7dc481f815:3:3:1:516ba5ecdef66ee73dea935a`
   - *(Note: `verify.mjs` checks `exercise.negativeMutants` from JSON, NOT learner code, so `negativeMutants` cannot detect hardcoding in learner code.)*
4. **Hardcoding on Remaining 2-Test-Case Exercises (`AUDIT_71_WORKFLOW_OUTPUT.json`)**:
   - `AUDIT_71_WORKFLOW_OUTPUT.json` records **47** remaining lessons (`70` coding exercises on disk) with `<= 2` `testCases`.
   - Of those `70` 2-test-case coding exercises, **18** use `tc-1` purely as a `try/except` exception guard — leaving **only 1 functional input-output assertion in `tc-0`**!
   - **Verified concrete counterexamples**:
     - `ex-p03-01-linear-combo`: `tc-0` checks only `combine_features(0.5, [2,4], 2.0, [1,-1]) == [3.0, 0.0]`, while `tc-1` checks only shape mismatch `ValueError`. Returning constant `np.array([3.0, 0.0])` after shape validation passes **2/2**.
     - `ex-p03-08-debug-gd-sign`: `tc-0` checks only `minimize_quadratic(0.0, 0.2, 50) == 3.0`, while `tc-1` checks `ValueError` for `lr=1.5`. Returning constant `3.0` when `lr < 1` passes **2/2**.
     - `ex-p02-07-loss-trend`: 2-branch `return 3 if len(losses) == 5 else 2` passes **2/2**.

#### Probe 1D — Local-First Receipt Architecture (`localReceipt.ts` & `verify.mjs`)
- **Exact Attack Surface**:
  1. **Client-bundled HMAC key**: `LOCAL_RECEIPT_HMAC_KEY = 'AIFORGE_V2_LOCAL_VERIFY_SECRET_V1'` is hardcoded in `src/lib/code-runner/localReceipt.ts:9` (shipped in client JS bundle), `scripts/verify-exercise/verify.mjs:15`, and `scripts/verify-projects/verify.mjs:8`. Any learner inspecting DevTools or source can mint `AIFORGE-RECEIPT-V1` / `AIFORGE-PROJECT-RECEIPT-V1` for arbitrary code (`verifyLocalExerciseReceipt` and `verifyLocalProjectReceipt` verified `true` on forged receipts).
  2. **`--workspace-dir` Reference Copy**: `scripts/verify-projects/verify.mjs:165` blocks paths inside `projects/<dir>/reference`, and `line 179` blocks unmodified `starter` hashes. However, copying `projects/mini-01-cli-tracker/reference` into an external temp folder and running `node scripts/verify-projects/verify.mjs --receipt mini-p01-cli-tracker --workspace-dir <tmp>` **exited `0`** and minted a valid receipt: `AIFORGE-PROJECT-RECEIPT-V1:mini-p01-cli-tracker:71ea767d222ecc54:5:0:1ce4b1ccd920abc905fe6e76`.

### 1.4 Findings & Recommended Fixes
1. **Quick, high-ROI code fixes (recommended)**:
   - Fix `src/lib/assessments/mastery.ts:196`: replace `(?:%|x|gb|...)\b` with `(?:%|(?:\b(?:x|gb|...)\b))` (or `(?=\W|$)` after `%`) so genuine English answers like `"92.1% F1"` are never falsely rejected.
   - Expand `NEGATED_MISCONCEPTION_PATTERNS` (`mastery.ts:70-79`) to cover `"rồi mới split/chia"`, `"không cần is None"`, and `"giữ/dùng model.train()"` during inference/eval.
   - Protect `_aiforge_user_code` in `pyodideHarness.ts:247` and `verify.mjs:79` by injecting `{"_aiforge_user_code": user_code}` fresh into `test_ns` (`exec(compiled_tc, {**namespace, "_aiforge_user_code": user_code})`) AFTER `user_code` runs, and consider validating `type(res)` on scalar/list checks or adding a 2nd/3rd distinct functional input to the 18 guard-only 2-test-case exercises.
2. **Honest architectural disclosure (do NOT overengineer)**:
   - In a 100% offline/local-first client app with zero backend server (`localhost-only`), `LOCAL_RECEIPT_HMAC_KEY`, `IndexedDB`, and `--workspace-dir` are **anti-accidental-bypass / self-discipline integrity checks**, NOT cryptographic DRM against an adversarial owner of the local machine (as already noted in `KNOWN_LIMITATIONS.md`). Keep `LOCAL_RECEIPT_HMAC_KEY` unchanged for backward compatibility (`SPEC.md §1.1`).

---

## Investigation 2 — Mastery Bypass & Permanent-Taint Trap

### 2.1 Problem Statement
1. Can any reload (`F5`), learning-mode switch (`all`/`learn`/`guided`/`independent`), `completeReading`, or `PHASE1_QUICK_REVIEW_SKIP_IDS` sequence bypass prerequisites or elevate a lesson to `MASTERED` after opening L6 or failing an exercise MCQ?
2. What is the exact empirical footprint and learner consequence of missing `variantOfExerciseId` across the 125-lesson curriculum?

### 2.2 Competing Hypotheses
- **H1**: State deserialization or mode switching leaks `MASTERED` or skips `taintedExerciseIds`.
- **H2**: Anti-bypass invariants hold strictly across reload/mode-switch, **but** the strict permanent-taint rule combined with sparse `variantOfExerciseId` coverage creates a structural dead-end (`ASSESSMENT_PASSED` forever) on ~90% of lessons.

### 2.3 Empirical Probes & Code Trace
1. **Reload / Mode-Switch / `completeReading` / Quick-Review Probes** (`tests/unit/adversarial-integrity.test.ts` + code trace):
   - **`applyReadingProgress` (`mastery.ts:534-556`)**: Only transitions `NOT_STARTED -> LEARNING`; `resolveCurriculumProgress` (`prerequisites.ts:235-250`) never adds a lesson to `availableEvidence` without all core `passedIds` (except the 8 explicit `PHASE1_QUICK_REVIEW_SKIP_IDS` when diagnostic `D2 & D3 >= 0.85`).
   - **`PHASE1_QUICK_REVIEW_SKIP_IDS` (`prerequisites.ts:261-269`)**: Adds `lesson-p01-01..08` to `availableEvidence` so `assess-p01-mastery` unlocks in the DAG, **but** `deriveLessonProgress` (`prerequisites.ts:340-353`) computes `lesson-p01-01`'s `masteryState` via `computeLessonMasteryState(...)` — empirically verified as `'LEARNING'` (NOT `'PRACTICED'` or `'MASTERED'`) until exercises are actually solved.
   - **Retroactive L6 Reveal (`prerequisites.ts:198-214`, `mastery.ts:355-375`)**: Even if a learner solves an exercise cleanly first and opens L6 afterward (`db.exerciseStates.usedSolutionReveal = true`), `buildTaintedExerciseSet` + `everTainted` retroactively strips `independentPassedIds` and downgrades `MASTERED -> ASSESSMENT_PASSED`.
   - **Mode Switch (`LessonDetailClient.tsx:151-166`)**: Only filters UI display (`visibleCoreExercises`); `recordCodingAttemptToDb` (`ExerciseCard.tsx:30-43`) always passes `getLessonCoreRequiredExerciseIds(attempt.lessonId)` (full core list from `EVIDENCE_INDEX.json`) and never lets hidden exercises be skipped.
   - **Note on `ExerciseCard.tsx:93-118` async race**: Before `db.exerciseStates.get()` resolves on mount, `hasRevealedExplanation` is temporarily `false`, so an instant click writes `attempt.usedSolutionReveal = false`. However, `buildTaintedExerciseSet` (`prerequisites.ts:203-207`) **independently reads `db.exerciseStates`**, closing this race completely!

2. **Empirical Verification of `113/125` Variant-Less Permanent-Taint Trap**:
   - **Disk scan of all 125 lessons & 317 exercises**:
     - Exactly **`12 / 125` lessons** (`p00-01`, `p01-01`, `p01-02`, `p01-03`, `p01-04`, `p01-05`, `p01-06`, `p01-08`, `p01-09`, `p01-10`, `p01-14`, `p01-16`) have `1` variant exercise each (`12` total variants).
     - Exactly **`113 / 125` lessons (90.4%)** have **zero** `variantOfExerciseId` exercises!
     - **88 / 113** variant-less lessons contain `MCQ` or `PREDICT_OUTPUT` core exercises (`93` total lessons have `MCQ`/`PREDICT_OUTPUT`).
   - **Exact User Consequence**:
     - On any of the **113** variant-less lessons, a single wrong MCQ/PREDICT_OUTPUT click (`ExerciseCard.tsx:141` sets `wrongChoiceAttempts += 1`) or one L6 solution reveal permanently puts `exerciseId` in `taintedExerciseIds`.
     - **Verified via `computeLessonMasteryState`**: Even after passing all core exercises and passing the Phase Mastery Gate, the lesson is **permanently locked at `ASSESSMENT_PASSED`** (`MASTERED` is unreachable without resetting all IndexedDB progress).
     - **DAG Progression Unaffected**: `resolveCurriculumProgress` (`prerequisites.ts:246`) checks `passedIds` (not `independentPassedIds`), so downstream lessons and Mastery Gates still unlock normally.
   - **Bonus nuance verified (`mastery.ts:399-426`, Pass 2)**: On the 12 lessons that have 1 variant, if a learner taints a *different* core exercise (not the one linked by `variantOfExerciseId`), solving the 1 spare clean (`<= L4`) variant in that lesson redeems the tainted core exercise (`independentPassedIds.add(nonVariantCore)` verified `true` on `lesson-p01-01`).
   - **UX Mismatch**: Both `ExerciseCard.tsx:246` and `CodePlaygroundPanel.tsx:586,664` tell learners on ALL 125 lessons *"hãy tự giải bài biến thể để khôi phục tính tự lực cho Mastery"*, even though 113/125 lessons render **zero** variant exercises!

### 2.4 Recommended Fix / Disclosure
- **Do NOT weaken `V3-ACAD-002/006/009` tainting.**
- **Recommended UX/Disclosure Fix**:
  1. In `ExerciseCard.tsx` / `CodePlaygroundPanel.tsx`, conditionally check whether the lesson actually has any variant exercise (`variantCount > 0`): if `0`, display an honest message (*"Bài học này chưa có bài tập biến thể khôi phục; bài vẫn đạt `PRACTICED`/`ASSESSMENT_PASSED` và mở khóa bài tiếp theo, nhưng trạng thái `MASTERED` bị khóa cho tới khi có biến thể hoặc đặt lại tiến độ."*).
  2. Document the `113/125` variant coverage gap explicitly in `KNOWN_LIMITATIONS.md` (scoping future V4/post-V3 variant authoring without blocking V3 acceptance).

---

## Investigation 3 — FP32 / INT8 $2 \times 2$ Ablation Scientific Validity (`run_ablation.py`)

### 3.1 Problem Statement
Why does `projects/research-extension/reference/run_ablation.py` produce `std == 0.0` across all seeds (collapsing `ablation_bootstrap_95ci` to `[1.0, 1.0]`), `quantization_effect == 0.0` in both arms, and `quantization_memory_compression_x == 4.0`? Should V3 modify the synthetic generator or issue an honest methodological disclosure?

### 3.2 Competing Hypotheses
- **H1 (Implementation Bug)**: `quantize_symmetric_int8` or `run_multi_seed_ablation` has a seeding or indexing bug causing identical outputs across seeds.
- **H2 (Over-Separable Synthetic Data + Toy Vector Dimension)**: Seeding works properly (`w_fp32` varies slightly per seed), but the synthetic $3 \times 8 \times 8$ signal-to-noise ratio (~14σ) saturates classification at exact `0.50 / 1.00` accuracy across every seed, masking both seed variance and INT8 quantization noise (`max_quant_abs_err ≈ 0.003`).

### 3.3 Empirical Probes & Mathematical Root Cause
Ran `run_ablation.py` across default 5 seeds `(7, 21, 42, 77, 99)` and 20 seeds `(0..19)` using `.venv\Scripts\python.exe`:

1. **Multi-Seed Results (both 5 seeds and 20 seeds)**:
   - `global_pool_fp32_shortcut_prone`: `acc = 0.5000 ± 0.0`, `worst_group_acc = 0.0000 ± 0.0`
   - `global_pool_int8_quant`: `acc = 0.5000 ± 0.0`, `worst_group_acc = 0.0000 ± 0.0`
   - `spatial_focus_l2norm_fp32`: `acc = 1.0000 ± 0.0`, `worst_group_acc = 1.0000 ± 0.0`
   - `spatial_focus_l2norm_int8_quant`: `acc = 1.0000 ± 0.0`, `worst_group_acc = 1.0000 ± 0.0`
   - `ablation_bootstrap_95ci`: `{'mean': 1.0, 'lo': 1.0, 'hi': 1.0}`
   - `quantization_effect_spatial_acc = 0.0 ± 0.0`; `quantization_effect_global_acc = 0.0 ± 0.0`.

2. **Exact Margin & SNR Proof (Seed `42`)**:
   - **`spatial_focus=True`**:
     - In `_synthesize_patch` (`run_ablation.py:72-77`), center bar pixels have mean `+1.05` vs `-0.55` (delta `= 1.60`) with `gauss(0, 0.28)` across `8 × 3 = 24` values per average -> per-average std `0.28 / sqrt(24) ≈ 0.057`, difference std `≈ 0.114` -> **~14σ separation** (`1.60 / 0.114`).
     - Learned weights: `w_fp32 = [-0.9861, 0.9647, -1.9508, 0.0004, 0.0009, 0.0001]`, `b_fp32 = -0.0003`.
     - Signed margins (`fp32`): `aligned_bg` in `[+1.9887, +2.1484]`, `counter_bg` in `[+1.9115, +2.1536]`.
     - Quantization (`q_int8 = [-64, 63, -127, 0, 0, 0]`, `scale = 0.015361`, `max_quant_abs_err = 0.002981`): `max |logit_fp32 - logit_int8| = 0.002484` — **770× smaller than the minimum margin (`1.9115`)**, causing **0/64** prediction flips!
   - **`spatial_focus=False`**:
     - Learned weights: `w_fp32 = [0.9432, -0.9305, 0.5107, -0.1471, 0.3367, -1.3673]`, `b_fp32 = 0.0913`.
     - `aligned_bg` signed margins `[+1.5746, +2.3689]` (32/32 right); `counter_bg` signed margins `[-1.1214, -0.3279]` (0/32 right).
     - `max |logit_fp32 - logit_int8| = 0.005026` — **65× smaller than the closest margin (`0.3279`)**, causing **0/64** flips!

3. **Memory Compression Accounting (`dim = 6`)**:
   - `run_ablation.py:156,161,244` computes `fp32_bytes / int8_bytes = 24 / 6 = 4.00x` (weights only).
   - Including the required FP32 dequantization `scale` (`4B`): `24B / (6B + 4B) = 2.40x`.
   - Including `scale` (`4B`) + unquantized `b_fp32` (`4B`): `(24B + 4B) / (6B + 4B + 4B) = 28B / 14B = 2.00x`.
   - *(Note: On realistic neural layers where $d \ge 4096$, 4B scale overhead is `< 0.1%`, converging to `~4.0x`; on a 6D toy vector, `4.0x` overstates actual footprint savings by `1.67x–2.0x`.)*

### 3.4 Recommended Decision (Preserve `wave-3a-regressions.test.ts` Contracts)
- **Contract Constraint**: Both `tests/unit/wave-3a-regressions.test.ts:332` (`expect(report.quantization_memory_compression_x).toBe(4)`) and `projects/research-extension/tests/test_research_tools.py:79` (`self.assertEqual(float(report["quantization_memory_compression_x"]), 4.0)`) hard-assert `4.0`!
- **Recommended Path**:
  1. **Primary (Safe for Gate 1)**: Keep `quantization_memory_compression_x = 4.0` (weights-only theoretical ratio) untouched, and add **honest methodological disclosures** (in `run_ablation.py` docstring/output metadata + `KNOWN_LIMITATIONS.md` + `research_blueprints.json`) explaining:
     - Why this 6D synthetic $3 \times 8 \times 8$ benchmark yields `std = 0.0` and `quantization_effect = 0.0` (~14σ margin vs `0.4%` INT8 step error);
     - Why real-tensor metadata (`scale` 4B + `bias` 4B) reduces dim=6 compression from `4.0x` (asymptotic weights-only) to `2.40x` / `2.00x`, and why Qualcomm/NVIDIA Research Readiness requires repeating the $2\times 2$ design on a realistic multi-layer CNN/ViT + Waterbirds/real image dataset where boundary variance and INT8 degradation are non-trivial.
  2. **Optional additive telemetry (zero contract breakage)**: Add additive keys `effective_compression_with_scale_x` (`2.4`) and `effective_compression_with_scale_and_bias_x` (`2.0`) to `run_ablation.py` without changing any existing keys or breaking `wave-3a-regressions.test.ts`.

---

## Check 4 — Hint L5 Single-Backtick Rendering in `src/components/MarkdownLesson.tsx`

- **Professor Claim (`PROFESSOR_M4_M5_M7_REVIEW.md:71`)**: Claimed *"219/219 bài tập code dùng single-backtick `` `python ... ` `` thay vì fenced block ```` ```python ... ``` ````"*.
- **Empirical Verification Across All 219 Coding Exercises**:
  - Rendered `ex.hints[4].contentVi` for every coding exercise (`219` total) through `<MarkdownLesson content={...} />` via `renderToStaticMarkup`:
    - **217 / 219** exercises emit valid `<pre tabindex="0"><code class="language-python">...</code></pre>` blocks!
    - **ONLY 2 / 219** exercises fail: `ex-p05-05-coldstart-adamw-cosine` and `ex-p05-10-coldstart-grad-clip-sanity` (both newly authored in M3 inside `content/exercises/phase-03-06.json:6359,6435`).
- **Actual Emitted HTML on `ex-p05-05-coldstart-adamw-cosine`**:
  ```html
  <div class="prose-lesson text-sm md:text-base leading-relaxed space-y-3"><p>Khung cấu trúc cần hoàn thiện:
  `python
  import torch
  import torch.nn as nn</p>
  <p>def train_adamw_cosine(steps: int = 4) -&gt; tuple[float, list[float]]:
  if steps &lt;= <em><strong>:
  raise ___
  torch.manual_seed(</strong></em>)
  ...
  model = nn.Linear(<em><strong>, <em><strong>)
  ```
- **Why it breaks so badly**: Because CommonMark prohibits single-backtick inline code across blank lines (`\n\n`), the single-backtick block is **not even rendered as `<code>`** — it collapses into `<p>` paragraphs (losing all Python indentation) AND converts pairs of `___` placeholders into **`<em><strong>`** italics/bold tags!
- **Recommended Fix**:
  1. Replace single-backtick `` `python `` / `` ` `` with triple-backtick ```` ```python ```` / ```` ``` ```` in `ex-p05-05-coldstart-adamw-cosine` and `ex-p05-10-coldstart-grad-clip-sanity` (`content/exercises/phase-03-06.json:6359,6435`).
  2. Fix `scripts/validate-content/validate.mjs` to reject single-backtick `` `python `` multiline snippets in `hints[].contentVi` so `hasBalancedDelimitersInCodeBlock` never silently passes `blocks.length === 0`.

---

## Summary of Files Touched / Checked
- **Created**:
  - `docs/v3/evidence/campaign-final/teamwork/BOOST_INVESTIGATION.md` (this report)
  - `e:\AI_Forge\tests\unit\adversarial-integrity.test.ts` (non-overlapping Vitest regression suite; **3/3 passed**)
- **Untouched (Read-Only Verified)**: `src/**`, `content/**`, `projects/research-extension/{reference,starter}/**`, and all existing test files.
