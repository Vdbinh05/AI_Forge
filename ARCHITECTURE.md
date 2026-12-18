# AI Forge V3 Architecture

AI Forge V3 is a **local-first, zero-backend Next.js App Router IDE** for Python, AI Engineering, Computer Vision, and Practical Data Analytics on Windows 11. All curriculum metadata lives as validated static JSON under `content/`, while learner state lives locally in IndexedDB (`AIForgeV2DB`).

---

## 1. System Topology & Route Surface (`src/app/`)

`next.config.ts` enables `reactStrictMode: true`, disables `poweredByHeader`, and configures `images: { unoptimized: true }` for local serving on `http://127.0.0.1:3000` with zero external database or mandatory API dependencies.

| Route | Client / Server Responsibility |
|---|---|
| `/`, `/dashboard` | Learner overview (`src/app/dashboard/page.tsx`) dynamically wiring the primary CTA from `buildAdaptiveSchedule().nextRecommendedRefId` and surfacing overdue SM-2 reviews. |
| `/onboarding` | 7-domain non-bypass entry diagnostic (`assess-diag-00`) calling `scoreDiagnosticAssessment()` (`src/lib/diagnostic/scorer.ts`), complemented by stage-specific Math micro-checks (`src/lib/diagnostic/mathReadiness.ts`). |
| `/roadmap` | Dual-path adaptive pacing (`buildAdaptiveSchedule` in `src/lib/scheduling/planner.ts`, `60..420 min/week`) supporting `AI_ENGINEER` (22 baseline weeks) and `DATA_ANALYST` (6 specialized weeks after Phase 0–2) with monotonic `__partN` multi-week activity splitting. |
| `/learn`, `/learn/[lessonId]` | 135 active theory lessons rendered via `MarkdownLesson.tsx` (`react-markdown`, `remark-math`, `rehype-katex`), linked core & independent variant exercises (`ExerciseCard.tsx`), and Pyodide/local verification (`CodePlaygroundPanel.tsx`). |
| `/practice`, `/practice/[exerciseId]`, `/playground` | 460 active exercises (`352` coding + `108` choice), L1–L6 hint ladder (`src/lib/mentor/hints.ts`), `135/135` independent variant redemption exercises, and interactive Python/NumPy/SQLite scratchpad. |
| `/assessments`, `/assessments/[assessmentId]` | Diagnostic & 14 `MASTERY_GATE` exam runner (`AssessmentRunnerClient.tsx`) enforcing `gradeAssessmentSubmission()` (`src/lib/assessments/mastery.ts`). |
| `/labs`, `/labs/[labId]` | 15 pure-TypeScript interactive math/ML/CV/RAG/segmentation visualizers (`src/lib/labs/engines.ts`, `LabVisualizerSvg.tsx`), explicitly framed as browser math simulations. |
| `/projects`, `/projects/[projectId]` | Project Studio (`ProjectStudioClient.tsx`) managing milestones and `unittest` completion gating across 10 Python projects (`mini-01..05`, `project-1..3`, `project-4-da-ecommerce`, `research-extension`). |
| `/career` | Gap analysis (`CareerCenterClient.tsx`) against `CAREER_SKILL_MATRIX.json` across 4 career targets (`FPT AI`, `NVIDIA TAO`, `Qualcomm Residency`, `Data Analyst Intern`) and 9 interview banks. |
| `/english`, `/notes` | Track B technical readings (`14`), `165` deduplicated bilingual glossary cards, and Vietnam-timezone (`UTC+07:00`) SM-2 spaced repetition queue (`updateSm2ReviewSchedule`, `prioritizeSm2Backlog`). |
| `/resources` | Two-tab resource explorer: `50` HTTP-200 verified official sources (`SOURCE_CATALOG.json`) plus inert read-only `content/imported/` metadata (`542` archived lessons). |
| `/settings` | `60..420` min/week budget adjustment, theme selection, and Zod-validated atomic JSON backup export/import (`exportBackupBundle` / `importBackupBundle`, max `10 MB`). |

---

## 2. Local Persistence & Schema Validation (`src/lib/storage/`, `src/types/domain.ts`)

- **Dexie Database (`AIForgeV2DB`, schema v3 in `src/lib/storage/db.ts`)**:
  - `userProfile` (with optional backward-compatible `learningPath` & `activeCareerTargetId`), `lessonProgress`, `codingAttempts`, `assessmentResults`, `skillEvidence`, `studySessions`, `reviewSchedules`, `completedProjects`, `projectMilestones`, `curriculumVersion`, `exerciseStates`, `projectReveals`.
- **Backup Integrity (`src/lib/storage/backup.ts`)**:
  - `BackupExportBundleSchema` (`SCHEMA_VERSION = 1`) preserves `notesVi` on `completedProjects`, keeps `exerciseStates`, `projectReveals`, `projectMilestones`, and `learningPath` backwards-compatible with older v1 exports, supports `protectNewerLocalProgress` across all user progress tables, and snapshots/restores existing state if a mid-transaction fault occurs.
- **Static Chunk Budget Guard (`src/lib/content/curriculum.ts` & `EVIDENCE_INDEX.json`)**:
  - Client curriculum helpers read lightweight exercise/gate metadata from `content/curriculum/EVIDENCE_INDEX.json` rather than statically bundling full exercise reference solutions into browser JS chunks, keeping `.next/static/chunks/*.js` strictly under `500 KB`.

---

## 3. Execution Runtime & Verification Security

### Browser Sandbox (`src/workers/pyodide.worker.ts`, `src/lib/code-runner/`)
- Pyodide `0.29.5` loads locally from `public/pyodide/` inside an isolated Web Worker managed by `PyodideRunnerClient` (`src/lib/code-runner/pyodideClient.ts`) with active `requestId` tracking that ignores late messages from terminated/timed-out workers.
- `HARNESS_PYTHON` (`src/lib/code-runner/pyodideHarness.ts`) blocks network/JS bridge modules, caps stdout, blocks `unittest.mock.ANY` / stateful chameleon spoofing, and isolates state between runs.

### Local GPU / CPU Receipt Verification (`scripts/verify-exercise/verify.mjs`, `src/lib/code-runner/localReceipt.ts`)
- Exercises tagged `LOCAL_RTX4060_GPU` (`55` coding / `62` total) or `LOCAL_PYTHON_CPU` (`8` coding / `19` total) verify locally via `npm run verify:exercise -- <exerciseId> <file.py>`, executing all `>= 3` `testCases` and `negativeMutants` and signing an `AIFORGE-RECEIPT-V1` token over LF-normalized source (`\r\n? -> \n`) so Windows CRLF saves never invalidate valid receipts.
- **Trust Boundary Disclosure**: Because both CLI and browser run on the learner's own machine without a remote server, local HMAC receipts prevent accidental mismatch, stale code edits, or incomplete starter submissions, rather than acting as third-party proctored anti-cheat certification.

---

## 4. Pedagogical Engines (`src/lib/`)

- **Anti-C++-Bypass Diagnostic & Math Micro-Checks (`src/lib/diagnostic/scorer.ts`, `mathReadiness.ts`)**: High `D1_CPP_LOGIC` never bypasses Python fundamentals; stage-specific Math micro-checks (`MATH_LINALG`, `MATH_CALCULUS`, `MATH_PROB_STATS`) verify university math in context and schedule targeted 30-minute remedials only for missed stages.
- **Dual-Path Adaptive Weekly Planner (`src/lib/scheduling/planner.ts`)**: Schedules `AI_ENGINEER` or `DATA_ANALYST` across any integer budget `60..420 min/week`, dynamically deducting actual overdue SM-2 review load from the weekly review reserve without double-counting, and numbering multi-week split activities monotonically (`__part1..__partK`).
- **6-State Mastery Engine (`src/lib/assessments/mastery.ts`, `src/lib/curriculum/prerequisites.ts`)**: `NOT_STARTED -> LEARNING -> PRACTICED -> ASSESSMENT_PASSED -> MASTERED <-> REVIEW_NEEDED`.
  - Every active lesson (`135/135 = 100%`) has an independent `variantOfExerciseId` coding exercise so solution reveals (`L6`) never permanently lock `MASTERED`.
  - Overdue SM-2 items transition `MASTERED -> REVIEW_NEEDED` live in `computeAllLessonMasteryStates()` until re-verified.
  - `validateRubricSelfReview()` checks minimum length, lexical diversity, concept group coverage, non-verbatim rubric phrasing, and domain misconception/negation traps (leakage, SQL fan-out, A/B peeking).

---

## 5. Content Boundary & Quality Gates (`scripts/`)

- `npm run audit:inventory` reconciles active loader counts against disk files (`0` orphans, `0` duplicate IDs, `542` archived lessons excluded from active counts, `0 HUMAN_REVIEWED`).
- `scripts/validate-content/validate.mjs`, `scripts/check-examples/verify.py`, `scripts/verify-projects/verify.mjs`, `tests/`, and `scripts/verify-all.mjs` enforce schema, DAG acyclicity, `352/352` coding solutions (`100% >= 3` test cases), `660/660` negative mutants, `16/16` `CODE_DEBUG` items, `10/10` projects (`63` `unittest`), `92/92` Vitest tests, static JS chunks `< 500 KB`, and target environment scripts under `scripts/verify-target-env/`.
