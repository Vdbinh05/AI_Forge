# MILESTONE 2 TEST PLAN — CORE LEARNING IDE & 19-STEP VERTICAL SLICE

- **Owner**: `TESTER` (Independent Technical Verifier)
- **Target Milestone**: Milestone 2 (`M2-1-APP-SCAFFOLD`, `M2-2-CORE-ENGINES`, `M2-3-PYODIDE-RUNNER`, `M2-4-ROUTES-UI`, `M2-5-VERTICAL-SLICE`)
- **Workspace**: `d:\Code Web\StudyAI`
- **Target Evidence Report**: `docs/overnight/evidence/M2_VERIFICATION.md` / `docs/overnight/evidence/M2_VERTICAL_SLICE.md`
- **Test Directories Owned by TESTER**: `tests/unit/`, `tests/integration/`, `tests/e2e/`
- **Non-Negotiable Rules**:
  1. Never modify `src/`, `content/`, or `scripts/` to mask test failures; report bugs to `@builder` with exact reproduction steps.
  2. Never weaken assertions or stub out real browser Pyodide/IndexedDB persistence in E2E vertical slice checks.
  3. Execute Playwright E2E against a real built production server (`http://127.0.0.1:3000` via `npm run build` + `npm run start`), using PowerShell `;` command chaining.

---

## 1. Milestone 2 Exit Gates Overview

| Gate ID | Verification Layer | Tooling / Command | Blocking Pass Criterion |
|---|---|---|---|
| `M2-G1` | Build, Typecheck, Lint & Bundle Hygiene | `npm run typecheck; npm run lint; npm run build; npm run validate:content` | `0` TS/lint/build errors; `content/imported/` (~29 MB) NOT bundled in `.next` client JS; Pyodide NOT eager-loaded on `/` or `/dashboard` |
| `M2-G2` | Unit & Integration Tests (Core Engines + Schemas + Security) | `npm run test:unit` (Vitest + `fake-indexeddb` + Testing Library) | 100% pass across Zod 24-entity schemas, Dexie migrations, JSON export/import guards, Diagnostic non-bypass, 420m/wk Planner (+ multi-domain `EXTRA_PRACTICE`), 6-state Mastery anti-gaming, 6-level Hints, SRS, XSS sanitizer, and Pyodide worker contract |
| `M2-G3` | Real-Browser 14-Route Sweep & 19-Step Vertical Slice | `npm run test:e2e` (Playwright Chromium headless against `127.0.0.1:3000`) | All 14 routes HTTP `200`, zero console/page errors, all 19 Section 2.15 steps pass end-to-end, F5 reload persistence, valid + invalid JSON import guards, `<dialog>` reset confirm, infinite-loop `Stop` + respawn recovery, XSS probe clean, Light/Dark + mobile drawer verified |

---

## 2. Unit & Integration Test Scaffolding Plan (`tests/unit/`, `tests/integration/`)

Once `@builder` completes `M2-1..M2-4`, `TESTER` will inspect `package.json`, `vitest.config.*`, `src/types/`, `src/lib/`, `src/workers/pyodide.worker.ts`, and `src/components/`, execute Builder's existing unit suite, and expand independent adversarial/edge-case coverage under `tests/unit/` and `tests/integration/`:

### 2.1 `tests/unit/domain-schemas.test.ts` — All 24 Zod Entities (`src/types/domain.ts`)
- Validate valid fixtures for all 24 domain models (`Course`, `Track`, `Phase`, `Module`, `Skill`, `Lesson`, `Prerequisite`, `Exercise`, `TestCase`, `Assessment`, `Project`, `ProjectMilestone`, `Resource`, `GlossaryEntry`, `VocabularyEntry`, `UserProfile`, `LessonProgress`, `CodingAttempt`, `AssessmentResult`, `SkillEvidence`, `StudySession`, `ReviewSchedule`, `CareerRequirement`, `CurriculumVersion`) + `SCHEMA_VERSION = 1`.
- Negative tests: reject unknown `masteryState`, invalid `executionRuntime`, negative `estMinutes`, out-of-range hint levels (`0` or `7`), missing `translationStatus`, and malformed backup bundles.

### 2.2 `tests/integration/storage-backup.test.ts` — Dexie IndexedDB & Backup Guards (`src/lib/storage/`)
- Using `fake-indexeddb`, verify Dexie initialization, schema version persistence, CRUD across learner tables (`userProfile`, `lessonProgress`, `codingAttempts`, `assessmentResults`, `skillEvidence`, `studySessions`, `reviewSchedules`, `notes`/`bookmarks`), and reload re-hydration.
- **Export**: Verify deterministic JSON envelope (`schemaVersion`, `exportedAt`, `curriculumVersion`, non-empty table arrays) and zero external API keys/secrets exported.
- **Import Negative Guards**:
  - Malformed JSON string (`"{broken"`) -> throws/returns clear Vietnamese error without wiping existing DB.
  - Valid JSON failing Zod schema (wrong `schemaVersion` or corrupted records) -> rejected atomically.
  - Oversized payload (`> 10 MB` byte limit) -> rejected before transaction commit.
- **Import Positive Roundtrip & Reset**: Export populated DB -> reset DB -> confirm empty state -> import exported bundle -> verify exact record restoration.

### 2.3 `tests/unit/diagnostic.test.ts` — 7-Domain Diagnostic & Anti-Bypass (`src/lib/diagnostic/`)
- Verify scoring across all 7 domains (`D1_CPP_LOGIC`..`D7_TECH_ENGLISH`) and deterministic `aiDependencyRisk` (`LOW | MEDIUM | HIGH`).
- **Critical C++ Non-Bypass Invariant**: `D1_CPP_LOGIC = 1.0` combined with `D2_PY_SYNTAX < 0.85` (or `D3_CODE_REPAIR < 0.85`) **MUST NOT** yield `SKIP` for `phase-01`.
- **AI-Dependency Guardrail**: High AI-dependency risk (`"always_generate_first"` or failed closed-book trace) blocks `SKIP` on `phase-01` and flags Predict-Output enforcement.
- **Math Gate Integrity**: `D5_MATH_AI < 0.50` routes `phase-03` to `EXTRA_PRACTICE` (never `SKIP`/`QUICK_REVIEW`).
- Verify placement outputs cover `phase-01`..`phase-06`, `track-a`, and `track-b` cleanly (`SKIP | QUICK_REVIEW | FULL_STUDY | EXTRA_PRACTICE`).

### 2.4 `tests/unit/planner.test.ts` — Adaptive `<= 420m/wk` Planner (`src/lib/scheduling/`)
- Verify baseline plan honors `WEEKLY_PLAN.json` (`<= 420 min/wk` and `reviewMinutes >= 25m` across every week).
- **Professor Review 01 Advisory #1 Check (Multi-Domain `EXTRA_PRACTICE`)**:
  - Simulate a profile triggering `EXTRA_PRACTICE` simultaneously on `phase-01`, `phase-03`, `phase-04`, and `track-b`.
  - Assert **every resulting week remains `<= 420 min`** AND **retains `reviewMinutes >= 25m`**, expanding the Core Path smoothly (~13–14 weeks) rather than breaching `420 min` or stripping review buffers.
- Verify `SKIP`/`QUICK_REVIEW` adjustments re-balance cleanly without violating `CURRICULUM_GRAPH.json` prerequisite ordering.

### 2.5 `tests/unit/mastery-mentor-srs.test.ts` — 6-State Mastery, 6-Level Hints & SRS
- **Mastery Anti-Gaming (`src/lib/assessments/`)**:
  - Reading/completing lesson scroll transitions `NOT_STARTED -> LEARNING` only (never `PRACTICED`, `ASSESSMENT_PASSED`, or `MASTERED`).
  - Guided exercise pass moves `LEARNING -> PRACTICED`.
  - Passing assessment in Exam Mode (`>= 80%`) transitions to `ASSESSMENT_PASSED`.
  - Passing an independent coding/debug exercise **with `usedSolutionReveal === false`** promotes `ASSESSMENT_PASSED -> MASTERED`; passing with `usedSolutionReveal === true` **MUST NOT** promote to `MASTERED`.
  - Due/failed spaced review transitions `MASTERED -> REVIEW_NEEDED`.
- **Hint Ladder (`src/lib/mentor/`)**:
  - L1..L5 progressive steps unlock sequentially; L6 reference solution requires explicit confirmation action and records `usedSolutionReveal = true`.
  - Optional AI adapter defaults to disabled (`enabled: false`) and returns honest local fallback when disabled.
- **Spaced Repetition**: Interval growth on recall pass, interval reset + `REVIEW_NEEDED` flag on recall lapse.

### 2.6 `tests/unit/security-pyodide-contract.test.ts` — XSS Sanitization & Worker Contract
- Test Markdown + KaTeX renderer sanitizer against `<script>`, `<img onerror=...>`, `<svg onload=...>`, and `javascript:` links -> zero executable handlers in output DOM.
- Test Pyodide runner controller/worker wrapper: timeout (`5,000 ms`) enforcement, output truncation (`64 KB` / `500 lines`), `Stop` (`worker.terminate()` + clean respawn), stdin `input()` injection, and learner scope sanitization (network/storage globals blocked).

---

## 3. Playwright Real-Browser E2E & 19-Step Vertical Slice Plan (`tests/e2e/`)

After building the production bundle (`npm run build`) and launching `npx next start -H 127.0.0.1 -p 3000`, `TESTER` will execute an independent Playwright suite (`tests/e2e/m2-vertical-slice.spec.ts`) covering:

### 3.1 Lazy Loading, Bundle Audit & 14-Route Smoke Sweep
1. Verify client JS chunks under `.next/static/` do **not** include the 29 MB `content/imported/` dataset.
2. Load `/dashboard` cleanly (fresh context): assert `0` network requests to Pyodide WASM (`pyodide.wasm` / `pyodide.js`) or `public/data/reference/` until the user opens `/learn` practice/playground or `/resources`.
3. Visit all 14 routes (`/dashboard`, `/onboarding`, `/roadmap`, `/learn`, `/practice`, `/playground`, `/labs`, `/projects`, `/assessments`, `/resources`, `/english`, `/career`, `/notes`, `/settings`):
   - Assert HTTP `200`, Vietnamese UI visible, zero HTTP `503` / login walls, zero uncaught `pageerror`, zero fatal console errors.
   - Toggle Light/Dark theme (`color-scheme`) and verify DOM state + contrast class updates.
   - Test mobile viewport (`390x844`): verify zero horizontal overflow (`scrollWidth <= clientWidth`) and accessible navigation drawer open/close.
   - On `/resources`, confirm lazy fetch of reference catalog/archive works cleanly and displays honest `ORIGINAL_ENGLISH` / `UNREVIEWED_IMPORT` tags.

### 3.2 Complete 19-Step End-to-End Vertical Slice (`Section 2.15`) + Safety Edge Cases
1. **Step 1 (`/onboarding`)**: Open onboarding without login; confirm learner profile (`3.36 GPA`, C++ basics, Windows 11 / RTX 4060 / 420m/wk).
2. **Step 2 (`/onboarding` -> Diagnostic)**: Complete `assess-diag-00` simulating high C++ logic (`D1`) + weak Python syntax/debug (`D2/D3`) -> assert routing assigns `FULL_STUDY` or `EXTRA_PRACTICE` (never `SKIP`) for Phase 1, and updates weekly plan (`<= 420m/wk`).
3. **Step 3 (`/roadmap`)**: Verify roadmap reflects Diagnostic completion and allows clicking into Phase 1 (`lesson-p01-01`).
4. **Step 4 (`/learn/lesson-p01-01`)**: Verify 3-pane IDE renders Vietnamese 27-point content, C++->Python comparison, KaTeX math formulas (rendered `.katex` nodes, not raw `$$` leaks), interactive glossary tooltip, note creation, bookmark toggle, and zero raw Mermaid/dev warnings. Confirm opening/reading leaves mastery at `LEARNING` (not `MASTERED`).
5. **Step 5 (Run Python in Browser)**: Run valid Python code in the integrated Pyodide runner -> assert expected `stdout` renders from real Web Worker execution (and verify `input()` stdin support on `/playground`).
6. **Step 6 (Wrong Code Error)**: Submit intentionally buggy Python code (e.g., mutating aliased list or wrong return) -> assert visible test failure + Vietnamese traceback/debugging guidance appears.
7. **Step 7 (Progressive Hint Ladder)**: Step through Hints L1 -> L2 -> L3 without unlocking L6 solution reveal (also verify in a separate check or dialog check that L6 displays explicit mastery confirmation warning).
8. **Step 8 (Fix & Pass)**: Fix the Python solution cleanly and re-run -> assert all visible + hidden tests pass (`PRACTICED` recorded without `usedSolutionReveal`).
9. **Step 9 (`/assessments` Exam Mode)**: Start Phase 1 / lesson mastery assessment in **Exam Mode** -> verify hints are disabled/locked; answer questions (including multi-type checks: MCQ, numeric/trace, code/debug) and submit passing score (`>= 80%`).
10. **Step 10 (Mastery & SRS Update)**: Assert mastery transitions to `ASSESSMENT_PASSED` / `MASTERED`, `SkillEvidence` updates, and a `ReviewSchedule` entry is created in IndexedDB.
11. **Step 11 (`/dashboard`)**: Navigate to `/dashboard` -> assert updated completion counts, mastered skill/lesson status, active weekly minutes `<= 420m`, and review queue state match real IndexedDB data.
12. **Step 12 (Reload Persistence)**: Execute `await page.reload()` (`F5`) on `/dashboard` and `/learn/lesson-p01-01` -> assert diagnostic routing, mastery badge, saved note, bookmark, and coding pass all persist identically.
13. **Step 13 (`/settings` Export JSON)**: Click Export JSON backup -> capture downloaded `.json` file, validate JSON schema (`schemaVersion`, Dexie tables, zero secrets), and verify backup records match live state.
14. **Step 14 (`/settings` Negative Import Guards, Reset `<dialog>`, Valid Import Restore)**:
    - Attempt importing malformed JSON (`"{bad-json"`) -> assert clear Vietnamese error alert and existing progress remains intact.
    - Attempt importing valid JSON with invalid schema -> assert rejection and intact DB.
    - Trigger Data Reset -> assert accessible `<dialog>` confirmation modal appears and requires explicit confirmation; confirm reset -> verify IndexedDB state resets to clean baseline.
    - Import the previously exported valid JSON backup -> reload page -> verify full restoration of profile, diagnostic placement, mastery states, notes, and coding attempts!
15. **Step 15–19 (Additional Section 2.15 & Resilience Checks)**:
    - **Infinite-Loop `Stop` & Respawn (`/playground`)**: Execute `while True:\n    pass`, verify UI remains responsive, click **Stop** -> assert worker terminates immediately, then run `print("worker-alive")` -> assert fresh respawned worker prints `worker-alive`.
    - **Full-Text Search (`/learn` or `/resources`)**: Search for `"aliasing"` / `"dot product"` / `"C++"` -> assert relevant core + imported index hits appear cleanly.
    - **XSS Probe (`/notes` & `/learn`)**: Save a note containing `<img src=x onerror="window.__xss=1"><script>window.__xss=1</script>` -> assert `window.__xss === undefined`.
    - **Independent Re-run after Any Fixes**: Re-run full `typecheck`, `lint`, `build`, `test:unit`, and `test:e2e` after Builder's final edit before reporting PASS.

---

## 4. Execution & Handoff Protocol

1. Stand by until `@builder` posts `@tester M2 app & vertical slice ready for verification`.
2. Run Builder's `typecheck`, `lint`, `build`, and `test:unit` baseline checks first; inspect gaps in `src/` and write/run comprehensive `tests/unit/`, `tests/integration/`, and `tests/e2e/` specs.
3. Log any discovered `CRITICAL`/`HIGH`/`MEDIUM`/`LOW` bugs directly to `@builder` with exact reproduction steps and failing assertions (never weakening assertions or modifying `src/`).
4. Once all checks pass cleanly after final fixes, record raw command logs and step-by-step verification evidence in `docs/overnight/evidence/M2_VERTICAL_SLICE.md`, then post `@coordinator [done] M2-5 vertical slice & unit/integration/E2E tests PASS`.
