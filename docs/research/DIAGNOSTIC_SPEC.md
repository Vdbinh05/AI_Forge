# AI Forge V2 — Diagnostic Assessment & Adaptive Routing Specification

- **Assessment ID**: `assess-diag-00` (`phase-00`, `35 minutes`, scheduled in Week 1)
- **Target Learner Profile**: Vietnamese IT student with C++ basics + Git basics, forgotten Python syntax, high AI-code dependency risk, weak-to-mid English, strictly `420 min/week` budget.
- **Routing Outputs**: `SKIP | QUICK_REVIEW | FULL_STUDY | EXTRA_PRACTICE`

---

## 1. Diagnostic Purpose & Core Principle

A standard single-score placement quiz fails our learner profile because:
1. Strong C++ algorithmic reasoning can mask **forgotten Python syntax, aliasing bugs, and traceback confusion**.
2. High confidence from using AI coding tools can mask **inability to trace code or debug without autocomplete**.
3. Weak-to-mid English slows reading of official docs even when underlying logic is solid.

Therefore, `assess-diag-00` computes **7 independent domain subscores + an AI-dependency behavioral indicator**, applying strict **non-bypass routing rules**.

---

## 2. Seven Probed Domains (`21` Questions / Tasks, `~35 min`)

| Domain Code | Domain Name (VI / EN) | Items | Probe Design |
|---|---|---|---|
| `D1_CPP_LOGIC` | Tư duy thuật toán & vòng lặp (C++ Baseline) | 3 | Pseudocode/C++-neutral loop invariants, conditionals, array indexing, complexity intuition |
| `D2_PY_SYNTAX` | Cú pháp & Ngữ nghĩa Python (Python Recall) | 4 | Closed-book predict-output on `list` aliasing (`a = b`), slicing `s[::-1]`, mutable default args, `dict.get()`, `is` vs `==` |
| `D3_CODE_REPAIR` | Viết & Sửa lỗi Python không có AI (Code & Debug) | 3 | Convert a short C++ frequency/max-subarray loop into Python + locate and fix 2 seeded traceback/logic bugs |
| `D4_GIT_CLI` | Git & PowerShell Windows 11 | 2 | `git status`/`branch`/`merge` conflict behavior, `.gitignore` for `.venv`/checkpoints, PowerShell `;` vs `.venv` activation |
| `D5_MATH_AI` | Toán cho AI (Linear Algebra, Calculus, Probability) | 4 | Vector dot product sign & normalization, `(m×k)(k×n)` matrix shape, chain rule gradient sign, conditional Bayes check |
| `D6_ML_HYGIENE` | Tư duy Dữ liệu & ML (Splits, Leakage, Metrics) | 3 | Train/test scaling leakage trap, 99%-negative imbalanced accuracy trap, overfitting vs underfitting gap |
| `D7_TECH_ENGLISH` | Đọc hiểu Tiếng Anh kỹ thuật & Traceback | 2 | Read a concise PyTorch/NumPy doc snippet + a Python `ValueError: shapes not aligned` traceback and answer Vietnamese comprehension questions |

Additionally, the onboarding intake logs **2 behavioral calibration items**:
- Self-reported AI dependency habit (`never | occasional | frequent | always_generate_first`).
- Observed closed-book `D2_PY_SYNTAX` + `D3_CODE_REPAIR` accuracy without hints.

---

## 3. Scoring & Strict Routing Rules (`SKIP | QUICK_REVIEW | FULL_STUDY | EXTRA_PRACTICE`)

Each phase/track receives a deterministic placement status computed in `src/lib/diagnostic/`:

| Target Phase / Track | Trigger Condition | Placement Output | Schedule & Pedagogy Effect |
|---|---|---|---|
| **Phase 1: Python Recovery** | `D2_PY_SYNTAX >= 85%` AND `D3_CODE_REPAIR >= 85%` | `SKIP` *(rare; blocked if AI-dependency flag is high)* | Unlocks fast-track into Phase 2 while retaining `mini-p01-cli-tracker` verification |
| **Phase 1: Python Recovery** | `65% <= D2_PY_SYNTAX < 85%` AND `D1_CPP_LOGIC >= 70%` | `QUICK_REVIEW` | Keeps all 16 lessons visible, prioritizes C++->Python diff summaries + targeted debug labs |
| **Phase 1: Python Recovery** | `D2_PY_SYNTAX < 65%` OR `D3_CODE_REPAIR < 60%` | `FULL_STUDY` | Standard Weeks 1–3 Phase 1 sequence with C++ analogies |
| **Phase 1: Python Recovery** | `D2_PY_SYNTAX < 40%` OR high AI-dependency + `D3_CODE_REPAIR < 50%` | `EXTRA_PRACTICE` | Adds mandatory closed-book Predict-Output & Debug drills inside weekly `review-*` buffers |
| **Phase 2: Eng & Data** | `D4_GIT_CLI == 100%` (for Git/CLI lessons `01–02` only) | `QUICK_REVIEW` (`lesson-p02-01..02` only) | NumPy/Pandas/Data Cleaning/SQL/API (`05–10`) remain `FULL_STUDY` |
| **Phase 3: Math for AI** | `D5_MATH_AI >= 90%` -> `QUICK_REVIEW`; `50–89%` -> `FULL_STUDY`; `< 50%` -> `EXTRA_PRACTICE` | `QUICK_REVIEW \| FULL_STUDY \| EXTRA_PRACTICE` | Low math subscore locks Phase 5 backprop until `assess-p03-mastery` passes; pairs weak math with AI Labs `01–04` |
| **Phase 4: Classical ML** | `D6_ML_HYGIENE >= 85%` -> `QUICK_REVIEW`; `40–84%` -> `FULL_STUDY`; `< 40%` -> `EXTRA_PRACTICE` | `QUICK_REVIEW \| FULL_STUDY \| EXTRA_PRACTICE` | Explicitly reinforces `lesson-p04-01` train/val/test leakage & precision/recall traps |
| **Phase 5: Deep Learning (PyTorch)** | Always `FULL_STUDY` at initial onboarding (or `EXTRA_PRACTICE` if `D5_MATH_AI < 50%` OR `D3_CODE_REPAIR < 50%`); strictly gated by `assess-p03-mastery` + `assess-p04-mastery` | `FULL_STUDY \| EXTRA_PRACTICE` | Ensures neural network training loops & backprop are never bypassed via diagnostic alone |
| **Phase 6: Computer Vision Core** | Always `FULL_STUDY` at initial onboarding (or `EXTRA_PRACTICE` if `D5_MATH_AI < 50%`); strictly gated by `assess-p05-mastery` | `FULL_STUDY \| EXTRA_PRACTICE` | Core career track for CV/VLM goals; requires verified Phase 5 PyTorch mastery |
| **Track A: DSA** | `D1_CPP_LOGIC >= 90%` AND `D2_PY_SYNTAX >= 75%` -> `QUICK_REVIEW` (`lesson-dsa-01..03` only); `70–89%` -> `FULL_STUDY`; `D1_CPP_LOGIC < 70%` -> `EXTRA_PRACTICE` | `QUICK_REVIEW \| FULL_STUDY \| EXTRA_PRACTICE` | Preserves C++ algorithmic foundations while rebuilding Python container fluency (`list`, `dict`, `heapq`, `deque`) |
| **Track B: Technical English** | `D7_TECH_ENGLISH < 60%` -> `EXTRA_PRACTICE`; `>= 60%` -> `FULL_STUDY` | `FULL_STUDY \| EXTRA_PRACTICE` | Enables automatic glossary tooltip expansion and bilingual sentence scaffolds |

### Deterministic `aiDependencyRisk` Classification (`LOW | MEDIUM | HIGH`)
Let `aiHabitScore` be from the onboarding self-report (`never = 0`, `occasional = 1`, `frequent = 2`, `always_generate_first = 3`), and let `closedBookTraceAccuracy` be the combined score across closed-book `D2_PY_SYNTAX` + `D3_CODE_REPAIR` (`0.0` to `1.0`):
- **`HIGH`**: `aiHabitScore >= 3` (`always_generate_first`), **OR** `closedBookTraceAccuracy < 0.50`, **OR** (`aiHabitScore >= 2` AND `closedBookTraceAccuracy < 0.70`).
- **`MEDIUM`**: Not `HIGH`, and (`aiHabitScore >= 1` OR `closedBookTraceAccuracy < 0.85`).
- **`LOW`**: `aiHabitScore == 0` AND `closedBookTraceAccuracy >= 0.85`.

### Non-Negotiable Safety Invariants (Anti-Bypass Rules)
1. **C++ Logic Cannot Bypass Python Syntax**: Scoring `100%` on `D1_CPP_LOGIC` **NEVER** grants `SKIP` on Phase 1 when `D2_PY_SYNTAX < 85%` or `D3_CODE_REPAIR < 85%`.
2. **AI-Dependency Guardrail**: Whenever `aiDependencyRisk === "HIGH"`, `Phase 1` cannot be `SKIP`ped; the planner enables mandatory **Predict-Output-Before-Run** gates and logs hint usage strictly.
3. **Math Gate Integrity**: `D5_MATH_AI < 50%` never allows silent pass-through to Deep Learning (`Phase 5`); `assess-p03-mastery` strictly gates `lesson-p04-01` and `lesson-p05-01` in `CURRICULUM_GRAPH.json`.
4. **420-Minute Weekly Ceiling & Smooth Multi-Domain Extension**: Every week maintains `totalMinutes <= 420` and `reviewMinutes >= 25`. If `EXTRA_PRACTICE` triggers on only 1–2 domains, extra drills absorb cleanly into existing `review-w*` consolidation slots (`30–75 min/week`). If `EXTRA_PRACTICE` triggers across **multiple core domains simultaneously**, the adaptive planner preserves both `<= 420 min/week` and `reviewMinutes >= 25` by **smoothly extending the baseline schedule when extra drills require more time (see [CURRICULUM_SPEC.md](CURRICULUM_SPEC.md))**, shifting downstream weeks forward cleanly rather than compressing lessons or dropping spaced review.

---

## 4. Diagnostic Result JSON Contract (Persisted to IndexedDB)

```json
{
  "assessmentId": "assess-diag-00",
  "completedAt": "2026-11-28T03:00:00.000Z",
  "durationMinutes": 32,
  "domainScores": {
    "D1_CPP_LOGIC": 1.0,
    "D2_PY_SYNTAX": 0.25,
    "D3_CODE_REPAIR": 0.33,
    "D4_GIT_CLI": 0.5,
    "D5_MATH_AI": 0.5,
    "D6_ML_HYGIENE": 0.33,
    "D7_TECH_ENGLISH": 0.5
  },
  "aiDependencyRisk": "HIGH",
  "placements": {
    "phase-01": "EXTRA_PRACTICE",
    "phase-02": "FULL_STUDY",
    "phase-03": "FULL_STUDY",
    "phase-04": "EXTRA_PRACTICE",
    "phase-05": "FULL_STUDY",
    "phase-06": "FULL_STUDY",
    "track-a": "FULL_STUDY",
    "track-b": "EXTRA_PRACTICE"
  },
  "recommendedStartingLessonId": "lesson-p01-01",
  "weeklyBudgetMinutes": 420
}
```
