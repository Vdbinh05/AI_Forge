# AI Forge V2 Architecture

AI Forge V2 is a **local-first, zero-backend Next.js App Router IDE** for Python/AI/CV learning on Windows 11. All curriculum metadata lives as validated static JSON under `content/`, while learner state lives locally in IndexedDB (`AIForgeV2DB`).

---

## 1. System Topology & Route Surface (`src/app/`)

`next.config.ts` enables `reactStrictMode: true`, disables `poweredByHeader`, and configures `images: { unoptimized: true }` for local serving on `http://127.0.0.1:3000` with zero external database dependencies.

| Route | Client / Server Responsibility |
|---|---|
| `/`, `/dashboard` | Learner overview (`src/app/dashboard/page.tsx`) dynamically wiring the primary CTA from `buildAdaptiveSchedule().nextRecommendedRefId` and surfacing overdue SM-2 reviews. |
| `/onboarding` | 7-domain non-bypass entry diagnostic (`assess-diag-00`) calling `scoreDiagnosticAssessment()` (`src/lib/diagnostic/scorer.ts`). |
| `/roadmap` | 22-week adaptive pacing (`buildAdaptiveSchedule` in `src/lib/scheduling/planner.ts`, `60..420 min/week`) with `QUICK_REVIEW` Phase 1 basic skip (`lesson-p01-01..08`). |
| `/learn`, `/learn/[lessonId]` | Theory lessons rendered via `MarkdownLesson.tsx` (`react-markdown`, `remark-math`, `rehype-katex`), linked practice exercises (`ExerciseCard.tsx`), and Pyodide/local verification (`CodePlaygroundPanel.tsx`). |
| `/practice`, `/practice/[exerciseId]`, `/playground` | Standalone coding exercise catalog, L1–L6 hint ladder (`src/lib/mentor/hints.ts`), and interactive Python scratchpad. |
| `/assessments`, `/assessments/[assessmentId]` | Diagnostic & `MASTERY_GATE` exam runner (`AssessmentRunnerClient.tsx`) enforcing `gradeAssessmentSubmission()` (`src/lib/assessments/mastery.ts`). |
| `/labs`, `/labs/[labId]` | 15 pure-TypeScript interactive math/ML/CV/RAG/segmentation visualizers (`src/lib/labs/engines.ts`, `LabVisualizerSvg.tsx`), explicitly framed as browser math simulations. |
| `/projects`, `/projects/[projectId]` | Project Studio (`ProjectStudioClient.tsx`) managing milestones and `unittest` completion gating across `projects/` (`mini-01..05`, `project-1..3`, `research-extension`). |
| `/career` | Gap analysis (`CareerCenterClient.tsx`) against `CAREER_SKILL_MATRIX.json` with epistemic labels (`VERIFIED_MANDATORY`, `HISTORICAL`, `INFERRED_PREPARATION`, `UNKNOWN_UNVERIFIED`). |
| `/english`, `/notes` | Track B technical readings, 153 bilingual glossary cards, and SM-2 spaced repetition review queue (`updateSm2ReviewSchedule`). |
| `/resources` | Two-tab resource explorer: 36 verified external sources (`SOURCE_CATALOG.json`) plus inert read-only `content/imported/` metadata (`542` archived lessons). |
| `/settings` | `60..420` min/week budget adjustment, theme selection, and Zod-validated JSON backup export/import (`exportBackupBundle` / `importBackupBundle`, max `10 MB`). |

---

## 2. Local Persistence & Schema Validation (`src/lib/storage/`, `src/types/domain.ts`)

- **Dexie Database (`AIForgeV2DB`, schema v2 in `src/lib/storage/db.ts`)**:
  - `userProfile`, `lessonProgress`, `codingAttempts`, `assessmentResults`, `skillEvidence`, `studySessions`, `reviewSchedules`, `completedProjects`, `projectMilestones`, `curriculumVersion`.
- **Backup Integrity (`src/lib/storage/backup.ts`)**:
  - `BackupExportBundleSchema` (`SCHEMA_VERSION = 1`) validates imports with Zod (`z`), keeps `projectMilestones` backwards-compatible if omitted from older v1 exports, and enforces `MAX_BACKUP_BYTES` (`10 MB`) atomically before modifying Dexie tables.

---

## 3. Execution Runtime & Verification Security

### Browser Sandbox (`src/workers/pyodide.worker.ts`, `src/lib/code-runner/`)
- Pyodide `0.29.5` loads locally from `public/pyodide/` (synced by `scripts/sync-public-assets.mjs`) inside an isolated Web Worker managed by `PyodideRunnerClient` (`src/lib/code-runner/pyodideClient.ts`) with timeout watchdog and Terminate/Reset recovery.
- `HARNESS_PYTHON` (`src/lib/code-runner/pyodideHarness.ts`) enforces an import blocker against `js`, `pyodide`, `pyodide_js`, `urllib`, `http`, `socket`, disables browser `fetch`/`XMLHttpRequest`/`WebSocket`/`indexedDB` in the worker scope, caps stdout (`capOutputText`), and translates common tracebacks via `errorHints.ts`.

### Local GPU / CPU Receipt Verification (`scripts/verify-exercise/verify.mjs`, `src/lib/code-runner/localReceipt.ts`)
- Exercises tagged `LOCAL_RTX4060_GPU` or `LOCAL_PYTHON_CPU` disable browser execution cleanly in `CodePlaygroundPanel.tsx`.
- Running `npm run verify:exercise -- <exerciseId> <file.py>` executes the exercise's `testCases` and `negativeMutants` locally in Python and signs an `AIFORGE-RECEIPT-V1` token using pure-TS/Node-matching RFC 6234 SHA-256 + RFC 2104 HMAC-SHA256 (`sha256Hex`, `hmacSha256Hex`, `createLocalExerciseReceipt`, `verifyLocalExerciseReceipt`).
- `CodePlaygroundPanel.tsx` validates the pasted receipt for the matching `exerciseId`, `passedTests === totalTests`, and `mutantsVerified === 1` before invoking `onAttemptRecorded`.

### URL Allowlist & AI Mentor Boundary
- `safeExternalUrl` and `safeMarkdownHref` (`src/lib/security/urls.ts`) restrict external URLs to `http:` / `https:` and safe internal routes, blocking `javascript:`, `data:`, and protocol-relative `//` URLs.
- `src/lib/mentor/adapter.ts` defaults to `DEFAULT_AI_MENTOR_CONFIG` (`enabled: false`), blocking AI mentor calls whenever `examMode` is enabled or no local endpoint is configured.

---

## 4. Pedagogical Engines (`src/lib/`)

- **Anti-C++-Bypass Diagnostic (`src/lib/diagnostic/scorer.ts`)**: `D1_CPP_LOGIC` alone never skips Python syntax recovery; both `D2_PY_SYNTAX` and `D3_CODE_REPAIR` must reach `>= 0.85` to qualify for `QUICK_REVIEW` (`recommendedStartingLessonId = 'lesson-p01-09'`).
- **Adaptive Weekly Planner (`src/lib/scheduling/planner.ts`)**: Packs 22 baseline weeks cleanly within `MIN_WEEKLY_BUDGET_MINUTES` (`60`) .. `MAX_WEEKLY_BUDGET_MINUTES` (`420`) with weekly review buffers (`>= 25m/wk` at standard budgets, `>= 15m/wk` below `120m`) and smooth multi-week extension under `EXTRA_PRACTICE`.
- **6-State Mastery Engine (`src/lib/assessments/mastery.ts`)**: `NOT_STARTED -> LEARNING -> PRACTICED -> ASSESSMENT_PASSED -> MASTERED <-> REVIEW_NEEDED`.
  - Reading alone stops at `LEARNING`.
  - Solution reveal (`L6` or viewing `explanationVi` after a wrong MCQ/PREDICT_OUTPUT attempt in `ExerciseCard.tsx`) records `usedSolutionReveal: true`, preventing `MASTERED` until an unassisted retry passes.
  - `MASTERY_GATE` assessments require passing **all** `CODE_DEBUG` coding tasks (`codeDebugPassedCount === codeDebugTotal`, `codeDebugGateFailed === false`) alongside `score >= passThreshold` and `validateRubricSelfReview` (`>= 40` chars, lexical diversity, domain/rubric term coverage).

---

## 5. Content Boundary & Quality Gates (`scripts/`)

- `content/imported/` holds inert read-only JSON metadata imported deterministically from `reference/upstream-aifs/` by `scripts/import-content/import-upstream.mjs`. `reference/upstream-aifs/` is strictly untrusted read-only data and never executed.
- `scripts/validate-content/validate.mjs`, `scripts/check-examples/verify.py`, `scripts/verify-projects/verify.mjs`, `src/__tests__/engines.test.ts`, `tests/`, and `scripts/verify-all.mjs` enforce schema, hint non-spoiler (`L4`/`L5`), `164/164` negative mutant coverage, lab link parity, project starter-fail/reference-pass invariants, unit tests, static chunk `< 500 KB`, and Playwright E2E flows.
