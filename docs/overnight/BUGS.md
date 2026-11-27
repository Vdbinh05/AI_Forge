# BUGS & DEFECTS TRACKER

## Milestone 2 Defects (Discovered by `TESTER`, Fixed by `BUILDER`, Re-Verified by `TESTER`)

| Bug ID | Severity | Status | Component / File | Summary | Evidence / Fix Verification |
|---|---|---|---|---|---|
| `BUG-M2-01` | HIGH | `VERIFIED_FIXED` | `src/app/onboarding/page.tsx` | Missing UI & Pyodide runner for `CODE_DEBUG` diagnostic question `diag-d3-2` (`count_positive`) | Fixed with live Pyodide runner & `passedCodeQuestionIds`; verified PASS in `npm run test:e2e` (`M2_VERTICAL_SLICE.md`) |
| `BUG-M2-02` | HIGH | `VERIFIED_FIXED` | `src/lib/scheduling/planner.ts` | `weeklyBudgetMinutes < 420` causes shifted extensions (W13-22) and `240m` items + `25m` review to exceed weekly ceiling | Fixed with `packSegmentWeeks` + `splitOversizedActivities`; verified PASS in `tests/unit/engines-adversarial.test.ts` (`19/19`) |
| `BUG-M2-03` | HIGH | `VERIFIED_FIXED` | `src/lib/scheduling/planner.ts` | Multi-domain `EXTRA_PRACTICE` injects Phase 2/3/4 drills into Week 1 before prerequisites | Fixed with `inferActivityPhaseId`; verified PASS in `tests/unit/engines-adversarial.test.ts` |
| `BUG-M2-04` | MEDIUM | `VERIFIED_FIXED` | `src/lib/assessments/mastery.ts`, `src/app/assessments/[assessmentId]/page.tsx` | `aggregateSkillEvidence` matches all exercises globally when `linkedExerciseIds=[]`, causing cross-skill mastery inflation | Fixed strict linked exercise matching & per-skill linking; verified PASS in `tests/unit/engines-adversarial.test.ts` |

## Milestone 2 UX Polish Items (Discovered by `USER` in `USER_M2_CHECK.md` -> Verified Fixed in M3)

| Bug ID | Severity | Status | Component / File | Summary | Evidence / Fix Verification |
|---|---|---|---|---|---|
| `UX-M2-01` | MEDIUM | `VERIFIED_FIXED` | `src/components/MarkdownLesson.tsx`, `ExerciseCard.tsx`, `CodePlaygroundPanel.tsx`, `onboarding/page.tsx`, `learn/[lessonId]/page.tsx`, `projects/page.tsx` | Raw `$...$` and `` `...` `` rendered as plain text in `optionsVi`, lesson summary fields, glossary cards, and error hints | Fixed with inline Markdown/KaTeX rendering; verified PASS in `tests/e2e/m3-integration.spec.ts` |
| `UX-M2-02` | MEDIUM | `VERIFIED_FIXED` | `src/app/roadmap/page.tsx`, `src/app/career/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/projects/page.tsx` | Remaining English paragraphs/labels on `/roadmap`, `/career`, `/dashboard`, `/projects` | Vietnamese copy & localized runtime badges verified PASS in `tests/e2e/m3-integration.spec.ts` |
| `UX-M2-03` | LOW | `VERIFIED_FIXED` | `src/app/globals.css`, `src/components/AppShell.tsx` | `.btn-secondary` unlayered `display: inline-flex` overrides Tailwind `.lg:hidden` on desktop `1440px` | Wrapped in `@layer components`; verified hidden at `1440px` in `m3-integration.spec.ts` |
| `UX-M2-04` | LOW | `VERIFIED_FIXED` | `src/app/globals.css` | 140ms dark-mode flash on `.btn-secondary` during theme toggle | Fixed in `globals.css`; verified in `m3-integration.spec.ts` |
| `UX-M2-05` | LOW | `VERIFIED_FIXED` | `src/app/onboarding/page.tsx` | Viewport does not scroll up to saved diagnostic summary after submission | `scrollIntoView` verified in `m3-integration.spec.ts` |
| `UX-M2-06` | LOW | `VERIFIED_FIXED` | `src/lib/code-runner/errorHints.ts` | Generic `AssertionError` hint on list aliasing failure (`ex-p01-01-debug-alias`) | Enhanced with aliasing-specific hint (`CONTENT_VALIDATION_REPORT.md`) |

## Milestone 3 Academic Audit Defects (Discovered by `PROFESSOR` in `PROFESSOR_REVIEW_02.md` -> Verified Fixed)

| Bug ID | Severity | Status | Component / File | Summary | Evidence / Fix Verification |
|---|---|---|---|---|---|
| `M3-VETO-01` | CRITICAL | `VERIFIED_FIXED` | `content/exercises/*.json`, `content/lessons/*/*.json`, `content/assessments/*.json`, `content/english/readings.json`, `scripts/validate-content/validate.mjs` | Option-index (`0`/`1`) & option-length bias + joke distractors (`ex-p11-02-mcq-research-q`, `qc-p11-02-1`) | Rebalanced to 25.0%–27.3% max index share & 14.3%–29.5% longest; 0 joke distractors (`PROFESSOR_REVIEW_02.md` APPROVED) |
| `M3-VETO-02` | CRITICAL | `VERIFIED_FIXED` | `content/exercises/*.json`, `scripts/validate-content/validate.mjs` | L1–L5 hint ladder spoiled option numbers & leaked code solutions + 4 duplicate hints | All 258 exercises have 6 unique hints, 0 L1–L2 code leaks, 0 L1–L5 spoilers (`PROFESSOR_REVIEW_02.md` APPROVED) |
| `M3-VETO-03` | HIGH | `VERIFIED_FIXED` | `content/exercises/*.json`, `content/assessments/*.json`, `lesson-p00-01/p01-04/p02-05.json`, `scripts/check-examples/verify.py` | Missing HIDDEN test on `ex-p01-02-stdin-summary`, missing `negativeMutants`, `expectedOutput` mismatches, `verify.py` gaps | Added dynamic HIDDEN `_aiforge_user_code` test, 118 mutants, 15/15 `CODE_DEBUG` fail/pass, stdout parity, CPU `torch` execution (`PROFESSOR_REVIEW_02.md`) |
| `M3-VETO-04` | MEDIUM | `VERIFIED_FIXED` | `src/components/LessonDetailClient.tsx`, `lesson-p07-04.json`, `lesson-p08-05.json` | Missing `translationStatus` pill on `/learn/[lessonId]` & accented Vietnamese inside KaTeX `\text{...}` | Provenance pill (`0 HUMAN_REVIEWED`) verified + 0 KaTeX SSR warnings (`PROFESSOR_REVIEW_02.md`) |

## Non-Blocking Polish Errata Queued for M4/M5

| Bug ID | Severity | Status | Component / File | Summary | Target Milestone |
|---|---|---|---|---|---|
| `M3-ERRATA-01` | LOW | `VERIFIED_FIXED` | `content/assessments/ASSESSMENTS.json`, `tests/unit/m3-veto-integrity.test.ts` | Replaced `\text{bệnh}` -> `\text{disease}` & expanded recursive KaTeX scan across ALL `content/**/*.json` | Verified 0 errors (`M4_VERIFICATION.md`) |
| `M3-ERRATA-02` | LOW | `VERIFIED_FIXED` | `content/assessments/ASSESSMENTS.json` | Tightened 6 diagnostic option lengths so longest-option rate `< 25%` (`10.5%` achieved) | Verified PASS (`M4_VERIFICATION.md`) |

## Milestone 4 Defects (Discovered by `TESTER` #67, Fixed by `BUILDER` #70, Verified in `M4_VERIFICATION.md`)

| Bug ID | Severity | Status | Component / File | Summary | Evidence / Fix Verification |
|---|---|---|---|---|---|
| `BUG-M4-01` | MEDIUM | `VERIFIED_FIXED` | `src/lib/labs/engines.ts` | Lab 6 prompt says Degree 7 (`λ=0`) spikes Val MSE, but Degree 7 yielded balanced `0.0195` on 9 points | Adjusted `POLY_TRAIN_DATA` (8 pts) & `POLY_VAL_DATA` (6 pts); Degree 7/8 overfit (`valMse=0.5176`) & Ridge cuts to `0.0043` (`labs-engines.test.ts` + E2E) |
| `BUG-M4-02` | HIGH | `VERIFIED_FIXED` | `src/components/ProjectStudioClient.tsx` | Controlled milestone checkbox awaited Dexie `put` before `setMilestoneMap`, breaking synchronous DOM check state | Optimistic `setMilestoneMap` + rollback on catch; verified across `F5` reload in `m4-studio-labs-career.spec.ts` |

## Milestone 5 Simulated Learner Findings (`USER` in `USER_REVIEW_01.md`)

| Bug ID | Severity | Status | Component / File | Summary | Target Fix |
|---|---|---|---|---|---|
| `UX-M5-01` | MEDIUM | `VERIFIED_FIXED` | `src/components/EnglishHubClient.tsx` | `/english` `<select>` overflows mobile `390x844` (`scrollWidth=537px`) & duplicates `"Tuần 1: Tuần 1:"` | Constrained width (`w-full max-w-full min-w-0`) & stripped duplicate `Tuần` prefix; verified PASS in `m5-28-flows.spec.ts` (`FINAL_TEST_REPORT.md`) |
| `UX-M5-02` | MEDIUM | `VERIFIED_FIXED` | `src/components/ProjectStudioClient.tsx` | Hardware & Dataset cards render raw JSON keys (`projectId`, `isEstimate`, `disclaimerVi`, `syntheticFallbackVi`) | Mapped keys to Vietnamese labels & omitted internal keys; verified PASS in `m5-28-flows.spec.ts` (`FINAL_TEST_REPORT.md`) |
| `UX-M5-03` | LOW | `VERIFIED_FIXED` | `src/app/onboarding/page.tsx`, `src/components/AssessmentRunnerClient.tsx` | Scroll result box into view on submit & add direct remediation links on failed assessment gate | Post-commit `scrollIntoView` + `/learn`/`/practice` links verified PASS in `m5-28-flows.spec.ts` (`FINAL_TEST_REPORT.md`) |
| `UX-M5-04` | LOW | `VERIFIED_FIXED` | `src/components/RuntimeNotice.tsx` | Raw `` `.venv` `` backticks in runtime notice text | Rendered inline Markdown (`<code>.venv</code>`); verified PASS in `m5-28-flows.spec.ts` (`FINAL_TEST_REPORT.md`) |
