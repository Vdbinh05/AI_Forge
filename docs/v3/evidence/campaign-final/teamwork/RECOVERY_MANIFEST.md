# AI FORGE V3 — MILESTONE 1 RECOVERY MANIFEST & GOVERNANCE PLAN

- **Timestamp**: `2026-12-06T15:25:00+07:00`
- **Orchestrator**: `teamwork_orchestrator` (`0a16b08d-afff-47bc-b9a9-549bee6ab444`)
- **Sentinel**: `6f79e726-7e00-4ea6-93db-e1e56f23d610`
- **Workspace**: `e:\AI_Forge`
- **Integrity Mode**: `development`

---

## 1. Verified Git, Process & Environment State vs. Reported Checkpoint

| Dimension | Reported (`HANDOFF.md` / Protocol) | Observed Reality (`2026-12-06T15:21+07:00`) | Status |
|---|---|---|---|
| **Repository Path** | `D:\Code Web\StudyAI` | `E:\AI_Forge` (migrated Windows machine `Laptop`) | `VERIFIED` (migrated) |
| **Git Branch** | `codex/ai-forge-workspace-ux` | `codex/ai-forge-workspace-ux` | `VERIFIED` |
| **Git HEAD** | `c90ef48c99d9932a92ecefe3d3be330279a80b2e` (`chore(ai-forge-v3): checkpoint for Codex handoff`) | `185ee89a8b08ab7ff90cf210303f3a865172f3df` (`docs(ai-forge-v3): update Windows migration README and harden .gitignore`, 1 commit ahead of `c90ef48`) | `VERIFIED` (updated) |
| **Working Tree / Stash / Worktrees** | Clean working tree | `nothing to commit, working tree clean`; 0 stashes; single worktree `E:/AI_Forge` | `VERIFIED` |
| **Git Remote** | "Git remote chưa được cấu hình" | `origin https://github.com/Vdbinh05/AI_Forge.git` (up to date with `origin/codex/ai-forge-workspace-ux`) | `VERIFIED` (differs from report) |
| **Node / npm / Git / Playwright** | Node/npm/Playwright present | Node `v22.23.5`, npm `10.9.9`, Git `2.56.1.windows.1`, Playwright `1.65.1` (`%LOCALAPPDATA%\Programs\{nodejs,Git\cmd}` must be prepended to `PATH` in PowerShell subshells) | `VERIFIED` |
| **Python `.venv`** | `.venv\stabilization-projects` (`torch 2.14.0+cpu`, `sklearn 1.9.1`, `faiss-cpu 1.16.0`) | `.venv\stabilization-projects` **does NOT exist**; `.venv\Scripts\python.exe` **EXISTS** with `numpy 2.5.5`, `pandas 3.1.2`, `scikit-learn 1.9.1`, `torch 2.15.0+cpu`, `torchvision 0.29.2+cpu`, `faiss-cpu 1.16.1`, `fastapi 0.165.2`, `matplotlib 3.11.2`, `pillow 13.0.0`, `scipy 1.18.1` (`torch` is CPU build; RTX 4060 CUDA unverified) | `VERIFIED` (migrated `.venv`) |
| **Local Dev/Prod Server** | `http://127.0.0.1:3000` live | PID `29188` (`npm run start`) + PID `9308` (`next start -H 127.0.0.1 -p 3000`) active; `GET http://127.0.0.1:3000/dashboard` returns `HTTP 200` (`37,394` bytes). Must be stopped before `next build` or `CI=1` Playwright E2E and restarted cleanly afterward. | `VERIFIED` |
| **Prior Raw Logs & Screenshots** | `docs/v3/evidence/logs/*.log` & `C:/Users/Admin/.gemini/antigravity/brain/.../p5_*.png` | Missing on `E:\AI_Forge` (`*.log` is in `.gitignore`; screenshots were stored on previous `Admin` user machine) | `STALE` / `MISSING_ON_DISK` |

---

## 2. Recovery Manifest — Classification of Existing Claims

| Claim / Artifact | Classification | Evidence & Discrepancy Notes |
|---|---|---|
| Core curriculum structure (125 lessons, 315 exercises, 14 assessments, 9 projects, 15 labs, 542 reference articles, 22-week plan) | `REPORTED` (re-verified via `validate:content` in M8) | Present in `content/**` and `docs/v3/evidence/curriculum_inventory.json`. |
| `LESSON_AUDIT_MATRIX.json` (125 lessons: 54 `APPROVED`, 71 `APPROVED_WITH_MINOR_FIXES`, mean `96.26`, min `94.0`, max `99.0`) | `VERIFIED` (JSON totals) / `PARTIAL` (batch table mismatch) | Programmatic inspection confirms `125` entries (`54 APPROVED`, `71 APPROVED_WITH_MINOR_FIXES`, `mean=96.256`, `min=94.0`, `max=99.0`). However, per-batch counts in `WAVE_3BC_PROFESSOR_REVIEW.md` differ slightly from `batch_summaries` in `LESSON_AUDIT_MATRIX.json`. |
| `27/27` `ACADEMIC_ISSUES.json` resolved (`0 OPEN`) | `REPORTED` | Recorded on `c90ef48`; requires independent Professor verification in M4/M9. |
| `npm.cmd run verify:all` (`exit 0`, 60/60 Vitest, 19/19 E2E, 177/177 Pyodide, 57/57 projects, 45/45 sources) | `STALE` | Run on `c90ef48` before Windows migration (`185ee89`) and `.venv` rebuild; logs missing locally due to `.gitignore`. Must be re-executed on final tree. |
| User Learner Scenarios A–F (`USER_LEARNING_REPORT.md`, `USER_SCENARIOS_B_TO_F.md`) | `STALE` / `REPORTED` | Executed on `c90ef48`; note `COMPLETION_MATRIX.json` is out-of-sync (still claims Scenarios B–F `BLOCKED` from `00:53` before `01:54` update). |
| `USR-P5-01..04` bugs (`BUG_REGISTER.md`) | `REPORTED` (`OPEN`) | Awaiting Tester reproduction, Builder root-cause fix, Tester verification, User Learner browser check, and Reviewer verification. |
| 71 `APPROVED_WITH_MINOR_FIXES` items (incl. `p05-05`/`p05-10` `L5 COLD_START` & `run_ablation.py` 2x2 FP32 intermediate arm) | `PARTIAL` (untracked individually) | Must create individual tracking for all 71 lessons, audit actual content, fix substantive gaps, and re-verify. |
| Original V3 Mục 6.2 (100-pt Rubric), Mục 6.3 (30 adversarial questions), Mục 6.5 (acceptance rules) verbatim text | `BLOCKED` | Full search of `e:\AI_Forge` (`docs/**`, `*.md`, `*.json`, `*.ts`, `*.mjs`) and `%USERPROFILE%\Downloads` confirmed verbatim V3 Mục 6.2/6.3/6.5 spec is NOT stored in the repository. Only V2 Section 6.2 (8 categories, 100 pts) & 6.3 (19 questions) in `docs/overnight/FINAL_ACADEMIC_VERDICT.md`, V3 per-lesson Mục 6.1 in `LESSON_AUDIT_MATRIX.json`, and partial reference to Q29 in `USER_LEARNING_REPORT.md` exist. Will declare explicit blocker and never fabricate replacement criteria as original verbatim spec. |
| `PROFESSOR_FINAL_EXAM.md` & updated `FINAL_ACADEMIC_VERDICT.md` | `NOT_STARTED` | Previous `professor-final` hit 429 before writing; `FINAL_ACADEMIC_VERDICT.md` is stale (`00:52`, pre-Scenarios B-F). |
| Human learner / faculty validation (`HUMAN_REVIEWED`) | `PARTIAL` (`0 HUMAN_REVIEWED`) | All evaluations remain AI-assisted; Gate F must remain `PENDING_HUMAN_ACCEPTANCE`. |

---

## 3. Capability Discovery Matrix

| Mechanism / Capability | Status | Evidence & Operational Strategy |
|---|---|---|
| `/teamwork` (`teamwork_orchestrator`) | `EXECUTED` | Active primary orchestrator with native subagent spawning (`teamwork_spec_miner`, `teamwork_spec_reviewer`, `teamwork_implementer`, `teamwork_test_writer`, `teamwork_challenger`, `teamwork_reviewer`, `self`). |
| `/swarm` (Antigravity native Swarm Board) | `MANUAL_INVOCATION_REQUIRED` | No `swarm`/`post_message`/`read_board`/`swarm_wait` tools exist in `teamwork_orchestrator` runtime. Teamwork will mobilize dedicated `Professor`, `Builder`, `Tester`, and `User Learner` subagents with strict file ownership and `PEERS.md` coordination, and provide a saved checkpoint + exact `/swarm` command & prompt for optional manual user invocation. |
| `/run-workflow` (Antigravity workflow engine) | `MANUAL_INVOCATION_REQUIRED` | No native `/run-workflow` tool exposed. Teamwork will author and execute a repeatable checkpoint/resume Node/Python audit workflow script for the 71 minor-fix lessons, plus provide exact `/run-workflow` command & prompt. |
| `/boost` (Antigravity Boost engine) | `MANUAL_INVOCATION_REQUIRED` | No native `/boost` tool exposed. Teamwork will conduct substantive deep adversarial investigations via `teamwork_challenger` + `Professor` (grader integrity, mastery bypass, FP32/INT8 2x2 ablation validity), plus provide exact `/boost` command & prompt. |
| Browser Automation (Playwright Chromium `1.65.1`) | `AVAILABLE` | Standalone Antigravity `browser_subagent` tool is not declared in this runtime; Playwright Chromium (`1440x900` & `390x844`) is available via Terminal against `http://127.0.0.1:3000` for real-browser User Learner and Tester verification with screenshots and DOM/console/network checks. |
| Terminal, Git, Vitest, Python `.venv`, Structured Artifacts | `AVAILABLE` | Verified functional (with `nodejs` + `Git\cmd` prepended to `PATH`, and `.venv\Scripts\python.exe` auto-resolved). |

---

## 4. File Ownership Matrix (Strict Single-Writer Partitioning)

| Role / Subagent | Write Scope (Owned Files) | Read-Only / Forbidden Write Scope |
|---|---|---|
| **Orchestrator** (`teamwork_orchestrator`) | Teamwork state folder (`orchestrator_campaign/*.md`, `PEERS.md`, `GATE_RESULT.md`), and final handoff sync (`HANDOFF.md`, `START_HERE.md`, `AGENTS.md`, `docs/v3/STATUS.md`, `TASKS.json`, `NEXT_TASKS.md`, `BUG_REGISTER.md`, `COMPLETION_MATRIX.json`, `FINAL_REPORT.md`, `KNOWN_LIMITATIONS.md`) coordinated sequentially after gates | Never writes product/test code directly (`src/**`, `content/**`, `projects/**`, `tests/**`) |
| **Builder** (`teamwork_implementer`) | `src/**`, `content/**`, `projects/**`, `scripts/**` (for `USR-P5-01..04`, `p05-05`/`p05-10` `COLD_START`, `run_ablation.py` 2x2 FP32 arm, verified 71-minor-fix gaps, and workflow audit script), `docs/v3/CURRICULUM_CHANGES.md` | Never edits `tests/**` (owned by Tester/Challenger), `docs/v3/reviews/**`, `LESSON_AUDIT_MATRIX.json`, `FINAL_ACADEMIC_VERDICT.md` |
| **Tester** (`teamwork_test_writer`) | `tests/**` (regression unit & E2E tests for `USR-P5-01..04`, `p05-05`/`p05-10`, `research-extension`, etc.), `docs/v3/TECHNICAL_TEST_REPORT.md`, `GATE_RESULT.md`, verification logs in scratch/evidence | Never edits `src/**`, `content/**`, `projects/**` |
| **Challenger** (`teamwork_challenger`) | Adversarial probes & regression tests (`tests/unit/adversarial-*.test.ts` or similar non-overlapping test files), Boost-style investigation reports in state folder (`BOOST_INVESTIGATION.md`) | Never edits product code (`src/**`, `content/**`, `projects/**`) |
| **Professor / Professor Final** (`teamwork_reviewer` / fresh `self` persona) | `docs/v3/LESSON_AUDIT_MATRIX.json` (verified updates only), `docs/v3/reviews/MINOR_FIXES_71_TRACKING.md`, `docs/v3/reviews/PROFESSOR_FINAL_EXAM.md`, `docs/v3/FINAL_ACADEMIC_VERDICT.md` | Never edits `src/**`, `content/**`, `projects/**`, `tests/**` |
| **User Learner** (`self` / Playwright browser persona) | `docs/v3/USER_LEARNING_REPORT.md`, `docs/v3/reviews/USER_V3_RETEST_REPORT.md`, browser screenshots in `scratch` / `docs/v3/evidence/` | Never reads `solutionCode`/`correctIndex`/`projects/*/reference/` before solving; never edits `src/**`, `content/**`, `projects/**`, `tests/**` |
| **Independent Audit** (fresh `teamwork_reviewer` + `teamwork_challenger`) | `docs/v3/FINAL_INDEPENDENT_AUDIT.md`, Gate A–F evaluation in state folder | Never shares implementation transcripts; never edits product/test code |

---

## 5. Working-Copy Strategy

- All active workers use `Workspace: "inherit"` in `e:\AI_Forge`, strictly partitioned by the File Ownership Matrix above.
- **No concurrent multi-orchestrator writes**: Only one Builder writes to `src/`/`content/`/`projects/` at a time (or disjoint file batches if parallelized).
- **Port `127.0.0.1:3000` & `.next/` discipline**: Stop PID `29188`/`9308` before any `npm.cmd run build` or `CI=1` `test:e2e`; restart `npm.cmd run start` cleanly only when Playwright browser walkthroughs (`User Learner`) require a live server. Limit heavy processes to `<= 2` concurrent tasks on 16GB RAM.
- **No destructive git commands**: Never reset, stash, commit, push, merge `main`, or deploy.

---

## 6. Milestone Dependency Graph & Acceptance Matrix

1. **M1 (Recovery & Governance)** → **Stage 1 Spec (`teamwork_spec_miner` → `teamwork_spec_reviewer`)**
2. **M2 (Reproduce & Fix `USR-P5-01..04`)**: `Tester reproduces` → `Builder fixes` → `Tester regression tests` → `User Learner verifies Desktop 1440x900 & Mobile 390x844` → `Reviewer checks`.
3. **M3 (Audit & Resolve 71 `APPROVED_WITH_MINOR_FIXES`)**: Repeatable workflow script tracks all 71 items + verifies `p05-05`/`p05-10` `L5 COLD_START` + `run_ablation.py` 2x2 FP32 intermediate arm → `Builder fixes verified gaps` → `Tester` + `Professor` verify.
4. **M4 & M5 (Academic Adversarial Review & Learning Science / Independent Coding)** + **Boost-style Deep Investigation** (`Challenger` + `Professor` on grader integrity, mastery bypass, FP32/INT8 ablation validity). (Can overlap read-only analysis after M2/M3 content settles.)
5. **M6 & M7 (Real-Browser User Learner Retest & Career/154h/Hardware Realism Review)** (after M2/M3 fixes and fresh build + server start).
6. **M8 (Full Technical Verification — Gate 1)**: Stop live server → `npm.cmd run verify:all` (`CI=1`) + targeted suites on final tree → `GATE_RESULT.md`.
7. **M9 (Fresh-Context Professor Final Examination)** → `PROFESSOR_FINAL_EXAM.md` & `FINAL_ACADEMIC_VERDICT.md`.
8. **M10 (Independent Teamwork Audit — Gate 2)**: Fresh `Critic` (`teamwork_reviewer`), `Challenger` (`teamwork_challenger`), `Auditor` & `Success Auditor` evaluate Gates A–F (leaving Gate F `PENDING_HUMAN_ACCEPTANCE`).
9. **Handoff Sync & Vietnamese Final Report**: Sync `HANDOFF.md`, `START_HERE.md`, `AGENTS.md`, `docs/v3/*`, save checkpoint, message Sentinel with full Vietnamese Final Report (Sections A–J), 15 Final Questions, and exact manual commands/prompts for `/swarm`, `/run-workflow`, `/boost` + Gate F owner check.
