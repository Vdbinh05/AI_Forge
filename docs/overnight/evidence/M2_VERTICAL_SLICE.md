# MILESTONE 2 VERIFICATION EVIDENCE — AI FORGE V2

- **Verifier**: `TESTER` (Independent Technical Verifier)
- **Final Post-Fix Verdict**: **PASS (`0` Failures across Static, Unit/Integration, Python Examples, Build & Real-Browser Playwright E2E)**
- **Test Suites Owned by TESTER**:
  - [`tests/unit/domain-and-security.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/domain-and-security.test.ts) (`5` tests)
  - [`tests/unit/engines-adversarial.test.ts`](file:///d:/Code%20Web/StudyAI/tests/unit/engines-adversarial.test.ts) (`5` tests)
  - [`tests/integration/storage-backup.test.ts`](file:///d:/Code%20Web/StudyAI/tests/integration/storage-backup.test.ts) (`1` test)
  - [`tests/e2e/playwright.config.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/playwright.config.ts) & [`tests/e2e/m2-vertical-slice.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m2-vertical-slice.spec.ts) (`3` Chromium E2E specs)
- **Builder Baseline Suite**: [`src/__tests__/engines.test.ts`](file:///d:/Code%20Web/StudyAI/src/__tests__/engines.test.ts) (`8` tests)

---

## 1. Command Execution Summary (Post-Remediation)

| Gate | Command Executed | Observed Output | Status |
|---|---|---|---|
| Content validation | `npm run validate:content` | `125 graph lessons, 22 weeks, 36 verified sources, 9 vertical-slice exercises` (exit `0`) | **PASS** |
| TypeScript | `npm run typecheck` | `tsc --noEmit` exit `0` | **PASS** |
| Linter | `npm run lint` | `eslint src` exit `0` (`0` errors / `0` warnings) | **PASS** |
| Unit & Integration | `npm run test:unit` | `4` test files passed, **`19/19` tests passed** (`3.93s`) | **PASS** |
| Python Examples | `npm run verify:examples` | `Python 3.13.2`: `4` lesson examples + `7` exercise reference solutions passed (exit `0`) | **PASS** |
| Production Build | `npm run build` | Next.js `16.4.6` Turbopack built `17/17` routes; largest client chunk `430,478` bytes (`29 MB` `content/imported/` excluded) | **PASS** |
| Real-Browser E2E | `npm run test:e2e` | `playwright test -c tests/e2e/playwright.config.ts` against `next start` on `127.0.0.1:3000`: **`3/3` passed (`33.7s`)** | **PASS** |

---

## 2. Defect Remediation Verification (`BUG-M2-01..04` & `ADV-M2-01..03`)

| ID | Original Finding | Post-Fix Verification Evidence | Status |
|---|---|---|---|
| **BUG-M2-01** | `src/app/onboarding/page.tsx` omitted `CODE_DEBUG` editor & runner for `diag-d3-2` | Playwright Test 2 (`m2-vertical-slice.spec.ts:85`) edited `diag-d3-2` (`if x > 0:`), executed real Pyodide runner -> `"Đạt 2/2 test cases"`, submitted diagnostic -> `D3_CODE_REPAIR` row displayed `100%`. | **VERIFIED FIXED** |
| **BUG-M2-02** | `planner.ts` exceeded ceiling on lowered budgets (`240/300/360`) and `shiftedExtensions` | `engines-adversarial.test.ts` checked `[240, 300, 360, 420]` budgets across all Core + Extension weeks: `0` weeks exceeded ceiling and `0` weeks dropped below `25m` review. | **VERIFIED FIXED** |
| **BUG-M2-03** | `planner.ts` dumped Phase 2/3/4 `EXTRA_PRACTICE` drills into Week 1 before `lesson-p01-02` | `engines-adversarial.test.ts` verified multi-domain `EXTRA_PRACTICE` places `drill-p03-vector-grad` and `drill-p04-leakage-audit` outside Week 1 inside their target phases. | **VERIFIED FIXED** |
| **BUG-M2-04** | `aggregateSkillEvidence` credited unrelated Phase 0 attempts when `linkedExerciseIds = []` | `engines-adversarial.test.ts` verified passing `ex-p00-01-hello-budget` no longer promotes `skill-py-structures` to `MASTERED` (`ASSESSMENT_PASSED` retained). | **VERIFIED FIXED** |
| **ADV-M2-01..03** | `npm run test:e2e` config, `/learn` 3-pane inspector + glossary disclosures, `AppShell` `aria-label` | `npm run test:e2e` ran directly (`exit=0`); Playwright Test 3 opened sticky `aside[aria-label="Trợ lý tra cứu bài học"]` & `<details>` glossary item on `/learn/lesson-p01-01`; `AppShell` theme buttons carry explicit `aria-label`. | **VERIFIED FIXED** |

---

## 3. Observed Browser Coverage (`tests/e2e/m2-vertical-slice.spec.ts`)

1. **Test 1 — 14 Routes, Lazy Assets, Interactive Lab, Theme & Mobile (`5.3s` PASS)**:
   - All `14` routes (`/dashboard`, `/onboarding`, `/roadmap`, `/learn`, `/practice`, `/playground`, `/labs`, `/projects`, `/assessments`, `/resources`, `/english`, `/career`, `/notes`, `/settings`) returned HTTP `200` with `0` `pageerror` and `0` `console.error`.
   - Initial `/dashboard` load issued `0` requests to `/pyodide/*` or `/data/reference/*`.
   - `/resources` lazy-fetched `/data/reference/index.json` only after clicking `"Thư viện tham khảo gốc"` and displayed `ORIGINAL_ENGLISH` honesty tags.
   - `/labs/lab-01-vector-cosine` rendered simulation disclosure and dot product math output.
   - Light/Dark switcher toggled `<html data-theme="dark|light">`; `390x844` mobile viewport had `0` horizontal overflow and accessible `<dialog>` navigation drawer open/close.
2. **Test 2 — Diagnostic `CODE_DEBUG` Pyodide Flow (`3.5s` PASS)**:
   - `/onboarding` rendered `diag-d3-2` (`count_positive`), ran real Pyodide test cases (`Đạt 2/2 test cases`), and reflected `100%` in `D3_CODE_REPAIR`.
3. **Test 3 — Complete 19-Step Vertical Slice & Safety Guards (`21.6s` PASS)**:
   - **Onboarding & C++ Non-Bypass**: High `D1` C++ + weak `D2/D3` Python + `always_generate_first` triggered the C++ non-bypass warning banner and `aiDependencyRisk: HIGH`.
   - **Roadmap & 3-Pane Lesson Reader**: Navigated `/roadmap` -> `/learn/lesson-p01-01`; verified KaTeX math (`.katex`), sticky right assistant pane (`Trợ lý tra cứu bài học`), interactive `<details>` glossary disclosure, bookmark toggle, mark-read (`LEARNING` only, not `MASTERED`), and note saving with `<img onerror=...><script>...` XSS probe (`window.__xss === undefined`).
   - **Pyodide Exercises & 6-Level Hint Ladder**: Solved L2 `PREDICT_OUTPUT`; ran buggy L4 `DEBUG_REPAIR` starter code (`1/3` pass), opened hints L1–L2, fixed with `tags.copy()` (`3/3` pass); stepped L1–L5 on L5 `COLD_START`, verified L6 solution reveal `<dialog>` warning (`usedSolutionReveal = true`) and canceled cleanly before solving independently (`3/3` pass -> `PRACTICED`).
   - **Exam Mode Assessment & Mastery Update**: On `/assessments/assess-p01-mastery`, verified Exam Mode locked hints (`0` hint buttons), answered all 5 question types (`SINGLE_CHOICE`, `MULTI_SELECT`, `NUMERIC`, `RUBRIC_SELF_REVIEW`, and live Pyodide `CODE_DEBUG` `3/3` pass) -> `100% — ĐẠT CỔNG MASTERY`.
   - **Dashboard, F5 Reload & SM-2 Notes**: `/dashboard` updated to `1 đạt Mastered` and persisted across `page.reload()`; `/notes` displayed `1` SM-2 review item and escaped note safely (`window.__xss === undefined`).
   - **JSON Export, Negative Import Guards, Reset `<dialog>` & Restore**: Exported `schemaVersion: 1` JSON backup, rejected malformed JSON (`"{ broken json"`) and schema mismatch (`{"schemaVersion": 999}`) with Vietnamese `role="alert"` messages, reset IndexedDB via `<dialog>` confirmation (`0 đạt Mastered`), and restored `1 đạt Mastered` via valid JSON import + `page.reload()`.
   - **Infinite-Loop `Stop` + Respawn, Stdin `input()` & Search**: On `/playground`, ran `input()` stdin demo (`Còn lại: 330 phút`), launched `while True: pass`, terminated cleanly via `"Dừng"` (`status: stopped`), respawned a fresh worker that ran preset 1 (`a is b: True`), and verified global search (`Aliasing`).
