# BUGS & DEFECTS TRACKER

## Milestone 2 Defects (Discovered by `TESTER`, Fixed by `BUILDER`, Re-Verified by `TESTER`)

| Bug ID | Severity | Status | Component / File | Summary | Evidence / Fix Verification |
|---|---|---|---|---|---|
| `BUG-M2-01` | HIGH | `VERIFIED_FIXED` | `src/app/onboarding/page.tsx` | Missing UI & Pyodide runner for `CODE_DEBUG` diagnostic question `diag-d3-2` (`count_positive`) | Fixed with live Pyodide runner & `passedCodeQuestionIds`; verified PASS in `npm run test:e2e` (`3/3` Playwright Chromium, `M2_VERTICAL_SLICE.md`) |
| `BUG-M2-02` | HIGH | `VERIFIED_FIXED` | `src/lib/scheduling/planner.ts` | `weeklyBudgetMinutes < 420` causes shifted extensions (W13-22) and `240m` items + `25m` review to exceed weekly ceiling | Fixed with `packSegmentWeeks` + `splitOversizedActivities`; verified PASS in `tests/unit/engines-adversarial.test.ts` (`19/19` unit tests) |
| `BUG-M2-03` | HIGH | `VERIFIED_FIXED` | `src/lib/scheduling/planner.ts` | Multi-domain `EXTRA_PRACTICE` injects Phase 2/3/4 drills into Week 1 before prerequisites | Fixed with `inferActivityPhaseId`; verified PASS in `tests/unit/engines-adversarial.test.ts` |
| `BUG-M2-04` | MEDIUM | `VERIFIED_FIXED` | `src/lib/assessments/mastery.ts`, `src/app/assessments/[assessmentId]/page.tsx` | `aggregateSkillEvidence` matches all exercises globally when `linkedExerciseIds=[]`, causing cross-skill mastery inflation | Fixed strict linked exercise matching & per-skill linking; verified PASS in `tests/unit/engines-adversarial.test.ts` |

## Milestone 2 UX Polish Items (Discovered by `USER` in `USER_M2_CHECK.md` -> Assigned to `BUILDER` in M3)

| Bug ID | Severity | Status | Component / File | Summary | Planned Fix Target |
|---|---|---|---|---|---|
| `UX-M2-01` | MEDIUM | `OPEN` | `src/components/MarkdownLesson.tsx`, `src/app/onboarding/page.tsx`, `src/app/assessments/[assessmentId]/page.tsx`, `src/app/learn/[lessonId]/page.tsx`, `src/app/practice/[exerciseId]/page.tsx` | Raw `$...$` and `` `...` `` rendered as plain text in `optionsVi`, lesson summary fields, glossary cards, and error hints | Render inline Markdown/KaTeX cleanly |
| `UX-M2-02` | MEDIUM | `OPEN` | `src/app/roadmap/page.tsx`, `src/app/career/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/projects/page.tsx`, `content/career/CAREER_SKILL_MATRIX.json` | Remaining English paragraphs/labels on `/roadmap`, `/career`, `/dashboard`, `/projects` | Full Vietnamese UI copy + env badge labels |
| `UX-M2-03` | LOW | `OPEN` | `src/app/globals.css`, `src/components/AppShell.tsx` | `.btn-secondary` unlayered `display: inline-flex` overrides Tailwind `.lg:hidden` on desktop `1440px` | Wrap `.btn-*` / `.surface-card` in `@layer components` |
| `UX-M2-04` | LOW | `OPEN` | `src/app/globals.css` | 140ms dark-mode flash on `.btn-secondary` during theme toggle | Remove `background-color` transition flash on theme change |
| `UX-M2-05` | LOW | `OPEN` | `src/app/onboarding/page.tsx` | Viewport does not scroll up to saved diagnostic summary after submission | `scrollIntoView` / focus result heading |
| `UX-M2-06` | LOW | `OPEN` | `src/lib/code-runner/errorHints.ts` | Generic `AssertionError` hint on list aliasing failure (`ex-p01-01-debug-alias`) | Add aliasing/test-mismatch hint awareness |
