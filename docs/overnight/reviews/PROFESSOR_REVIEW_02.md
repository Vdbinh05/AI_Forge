# PROFESSOR REVIEW 02 — MILESTONE 3 CURRICULUM, EXERCISES & ASSESSMENTS AUDIT

- **Reviewer**: Independent Professor (Academic VETO Authority)
- **Initial Audit Date**: 2026-11-28 (`VETOED` — Board `#51`)
- **Remediation Re-Review Date**: 2026-11-28 (Post `#57` & `#60`)
- **Scope**: Milestone 3 Content Factory (`125` Core Lessons, `258` Exercises, `14` Assessments, `153` Glossary Terms, `14` English Readings, `scripts/validate-content/validate.mjs`, `scripts/check-examples/verify.py`, `src/components/LessonDetailClient.tsx`, and `tests/unit/m3-veto-integrity.test.ts`)
- **Verdict**: **`APPROVED`** *(All 4 blocking `M3-VETO-01..04` defects independently verified fixed; Milestone 3 Exit `M3-5-VALIDATE-PROFESSOR` cleared with 2 non-blocking M4/M5 polish errata)*

---

## 1. Independent Remediation Verdict Summary

| Defect ID | Severity (Initial) | Remediation Status | Independent Verification Evidence |
| --- | --- | --- | --- |
| **`M3-VETO-01`** | **CRITICAL** | **FIXED** | All 4 MCQ/choice banks re-balanced (`<= 27.3%` max index share); longest-option bias slashed across all 4 banks (`14.3%–29.5%` strictly longest); `0` joke distractors found (verified `ex-p11-02-mcq-research-q` and `lesson-p11-02:qc-p11-02-1`). |
| **`M3-VETO-02`** | **HIGH** | **FIXED** | All `258` exercises have 6 distinct hint levels (`[1..6]`), `0` duplicate hints, `0` verbatim solution-line (>=16 chars) or fenced code blocks in L1–L2, and `0` choice-index/verbatim spoilers in L1–L5. |
| **`M3-VETO-03`** | **HIGH** | **FIXED** | `ex-p01-02-stdin-summary` enforces `HIDDEN` `tc-2` via `_aiforge_user_code` + fresh `input()` (`['4', '15.0']`) plus `2` `negativeMutants`. Total `118` `negativeMutants` across `109` exercises and `15/15` `CODE_DEBUG` starter-fail + ref-pass verified in `verify.py`. |
| **`M3-VETO-04`** | **MEDIUM** | **FIXED (1 non-blocking residual erratum)** | `LessonDetailClient.tsx` (lines 151–170) renders honest `translationStatus` provenance badge stating `0 HUMAN_REVIEWED`; `0` `HUMAN_REVIEWED` across all `content/*.json`; `0` KaTeX non-ASCII `\text{...}` in all `125` lessons, `258` exercises, and `14` readings. **Residual erratum**: `content/assessments/ASSESSMENTS.json` `diag-d5-4.explanationVi` still contains `$P(\text{bệnh}|+) \approx 16.7\%$`. |

---

## 2. Detailed Post-Remediation Findings

### 2.1 `M3-VETO-01`: Choice Answer-Index Balance, Length Bias & Plausible Distractors
Independent Node scan over all single-choice items after remediation:

| Bank | Items | Index Distribution (`0 / 1 / 2 / 3`) | Max Index Share | Strictly Longest Correct | Longest or Tied |
| --- | ---: | --- | ---: | ---: | ---: |
| `content/exercises/*.json` (`MCQ` + `PREDICT_OUTPUT`) | `94` | `23 / 23 / 23 / 25` | `26.6%` (was `91.5%`) | `18/94` (`19.1%`) | `29/94` (`30.9%`, was `60.6%`) |
| `content/lessons/*/*.json` (`quizChecks`) | `126` | `31 / 33 / 32 / 30` | `26.2%` (was `83.3%`) | `36/126` (`28.6%`) | `44/126` (`34.9%`, was `53.2%`) |
| `content/assessments/*.json` (`SINGLE_CHOICE`) | `44` | `10 / 11 / 12 / 11` | `27.3%` (was `65.9%`) | `13/44` (`29.5%`) | `16/44` (`36.4%`, was `47.7%`) |
| `content/english/readings.json` (`comprehensionQuestions`) | `28` | `7 / 7 / 7 / 7` | `25.0%` (was `78.6%`) | `4/28` (`14.3%`) | `5/28` (`17.9%`, was `64.3%`) |

Per-file breakdown inside `content/assessments/*.json`:
- `ASSESSMENTS.json` (`19` items): `4 / 5 / 6 / 4`; strictly longest `7/19` (`36.8%`), longest-or-tied `9/19` (`47.4%`). *(Watch item — see Section 4.)*
- `phase-03-06.json` (`11` items): `3 / 2 / 3 / 3`; strictly longest `1/11` (`9.1%`), longest-or-tied `1/11` (`9.1%`).
- `phase-07-11-tracks.json` (`14` items): `3 / 4 / 3 / 4`; strictly longest `5/14` (`35.7%`), longest-or-tied `6/14` (`42.9%`).

Direct spot-check confirmation:
- `ex-p11-02-mcq-research-q` (`correctOptionIndex: 3`) and `lesson-p11-02:qc-p11-02-1` (`correctIndex: 3`) now contain four technically coherent research-methods options with zero absurd joke distractors.
- Word-boundary corpus scan for silly/non-technical distractors across all four banks returned `0` joke distractors.

### 2.2 `M3-VETO-02`: 6-Level Hint Scaffold Integrity (`258` Exercises)
Independent Node audit across all `258` exercises confirmed:
- **Structure & Uniqueness**: `258/258` exercises have exact hint levels `[1, 2, 3, 4, 5, 6]` with `0` duplicate `contentVi` texts (`dupHintsCount = 0`).
- **No Early Code Leaks (L1–L2)**: `0` exercises leak `>= 16`-char `referenceSolution` lines or fenced code blocks in Level 1 or Level 2 hints (`earlyCodeLeaksCount = 0`).
- **No L1–L5 Choice/Answer Spoilers**: `0` L1–L5 hints contain `"đáp án đúng là..."`, `"chọn phương án..."`, `"index 0..3"`, or verbatim answer strings `>= 12` chars.
- **Direct Re-Inspection of Flagged Exercises**:
  - `ex-p05-04-fill-backprop`, `ex-p06-03-conv2d-pad`, `ex-p06-08-cm-ece`, `ex-p09-01-coldstart-sdpa`, `ex-p09-07-debug-lora-freeze`: L1–L4 provide conceptual, mathematical, and prose step guidance; L5 gives a fill-in skeleton (`___` or `# comment` outline) requiring learner completion; L6 holds the full reference solution.
  - `ex-p05-06-mcq-windows`, `ex-p06-03-numeric-shape`, `ex-p06-05-predict-cnn`, `ex-p11-02-mcq-research-q`: progressive Socratic hints without option-index leakage (`ex-p06-03-numeric-shape` L5 shows `31 + 1`, stopping one arithmetic step short of L6 `"32 x 32"`).

### 2.3 `M3-VETO-03`: Verification Harness & Anti-Hardcoding Coverage
- **`ex-p01-02-stdin-summary`** (`content/exercises/phase-01-vertical.json`): Now includes `tc-2` (`visibility: "HIDDEN"`) reading `globals().get('_aiforge_user_code', '')`, mocking `builtins.input` with `iter(['4', '15.0'])`, and asserting `'Total: 60.0 min (1.0h)' in fresh`, backed by `2` `negativeMutants` (hardcoded `Total: 355.0 min (5.9h)` and integer floor division `total // 60`).
- **`negativeMutants` Coverage**: `118` mutants across `109/258` exercises:
  - `phase-00-02.json`: `17` mutants across `15/47` exercises
  - `phase-01-vertical.json`: `6` mutants across `4/9` exercises
  - `phase-03-06.json`: `47` mutants across `47/81` exercises
  - `phase-07-11-tracks.json`: `48` mutants across `43/121` exercises
- **`scripts/check-examples/verify.py`** (lines 1–299 directly inspected):
  - Executes code examples and checks normalized stdout when `expectedOutput` is defined (lines 147–156).
  - Executes `LOCAL_RTX4060_GPU` on CPU whenever `torch` is installed (only skipping `LOCAL_WSL2_DOCKER`, lines 58–62).
  - Injects `_aiforge_user_code` into execution namespace (line 80).
  - Verifies all `15/15` `CODE_DEBUG` assessment items fail on `starterCode` and pass on `referenceSolution` (lines 241–286).

### 2.4 `M3-VETO-04`: Provenance Honesty & KaTeX Unicode Hygiene
- **`src/components/LessonDetailClient.tsx`** (lines 151–170 directly inspected): Renders a clear provenance badge displaying `lesson.translationStatus` and explicitly notifying the learner `chưa có chuyên gia con người duyệt (0 HUMAN_REVIEWED)` when `translationStatus` is `MACHINE_TRANSLATED` or `AI_TECHNICALLY_REVIEWED`.
- **Zero `HUMAN_REVIEWED` Claims**: Confirmed `0` occurrences across all files under `content/`.
- **KaTeX `\text{...}` Hygiene**:
  - `lesson-p07-04.json` line 29 (`\text{centroid scan}`, `\text{cluster scan}`) and `lesson-p08-05.json` line 26 (`\text{supported claims}` / `\text{total claims}`) verified ASCII-clean.
  - Across all `125` lessons, `258` exercises, and `14` English readings: `0` non-ASCII `\text{...}` spans remain.
  - Across `content/assessments/*.json`: `1` residual non-ASCII span detected at `ASSESSMENTS.json` -> `diag-d5-4.explanationVi` (`$P(\text{bệnh}|+) \approx 16.7\%$`).

---

## 3. Independent Check Execution Results (Post-Remediation)

All verification commands were executed directly by the Independent Professor after `#60`:

1. **`node scripts/validate-content/validate.mjs`** — **EXIT `0`**:
   `Content validation PASSED (full-M3): 125/125 lessons, 258 exercises, 14/14 assessments, 153 glossary terms, 14 English readings, 36 verified sources, 22 weeks.` *(0 warnings, 0 errors.)*
2. **`.\.venv\Scripts\python.exe scripts\check-examples\verify.py`** (`.venv` stdlib Python 3.13.2) — **EXIT `0`**:
   `Python verification PASSED (full): lessons(cpu_pyodide=56, torch_cpu=1, syntax_only=68, non_py=0), exercises(cpu_pyodide=98, torch_cpu=0, syntax_only=66), negative_checks(starter=98, mutants=52, assess_starter_fail=15, assess_ref_pass=15, assess_syntax=0).`
3. **`python scripts\check-examples\verify.py`** (System Python 3.13.2 with `numpy`/`torch`) — **EXIT `0`**:
   `Python verification PASSED (full): lessons(cpu_pyodide=89, torch_cpu=29, syntax_only=7, non_py=0), exercises(cpu_pyodide=137, torch_cpu=27, syntax_only=0), negative_checks(starter=164, mutants=118, assess_starter_fail=15, assess_ref_pass=15, assess_syntax=0).`
4. **`npx vitest run tests/unit/m3-veto-integrity.test.ts`** — **EXIT `0`**:
   `1 passed (3 tests)` (`230ms` test time, `1.94s` total).

---

## 4. Non-Blocking Errata for M4/M5 Cleanup & Honest Coverage Boundaries

### Non-Blocking Polish Errata (Do Not Block Milestone 4 Start)
1. **Residual KaTeX Vietnamese `\text{}` in `ASSESSMENTS.json`**: Replace `\text{bệnh}` with ASCII `\text{benh}` or `\text{disease}` in `content/assessments/ASSESSMENTS.json` (`diag-d5-4.explanationVi`), and expand `tests/unit/m3-veto-integrity.test.ts` (lines 161–168) from `content/lessons` only to scan `content/` recursively so future assessment/exercise math stays KaTeX strict-clean.
2. **Watch `ASSESSMENTS.json` Option-Length Balance**: `ASSESSMENTS.json` still has `7/19` (`36.8%`) strictly longest / `9/19` (`47.4%`) longest-or-tied diagnostic choices; consider tightening distractor parity on those `7` items during Milestone 5 polish.

### Honest Coverage & Hardware Limitations
- **Translation / Academic Review Status**: `0` items are `HUMAN_REVIEWED`; all M3 learner content remains `AI_TECHNICALLY_REVIEWED` / `MACHINE_TRANSLATED` / `ORIGINAL_ENGLISH` and is honestly surfaced in the UI (`LessonDetailClient.tsx`).
- **Execution Scope**: `7` `LOCAL_WSL2_DOCKER` lessons were checked for Python syntax/schema integrity (`syntax_only=7`), not executed inside live Docker containers; `29` PyTorch lessons and `27` PyTorch exercises executed cleanly on CPU, not under live RTX 4060 CUDA kernel benchmarking.
