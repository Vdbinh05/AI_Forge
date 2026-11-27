# AGENT ROSTER — AI FORGE V2

## Orchestration Method
- **Mechanism**: Native Swarm (`/swarm`) operating under `/goal` long-running control, coordinated by the main conversation agent as **LEADER**.
- **Rationale**: Section A2 specifies using native Swarm orchestration when available while maintaining the exact 5 logical roles (`LEADER`, `BUILDER`, `TESTER`, `USER`, `INDEPENDENT PROFESSOR`). `teamwork` was intentionally not invoked as primary driver because `/teamwork` includes interactive user interviews while the user is asleep; instead, native Swarm runs non-interactively against `MASTER_GOAL.md`.
- **Model Pinning**: Coordinator and all primary Swarm workers run on the user's selected model (`Gemini 4 Neon (XHigh)`) per `native_swarm` rules unless capacity/quota requires switching.
- **UI Verification Mechanism**: `USER` and `TESTER` use the built-in `browser` subagent and/or Playwright Chromium headless automation to verify live UI flows.
- **Delegation Limitations**:
  - Swarm workers run in isolated conversation contexts and communicate asynchronously via the Swarm board; workers cannot modify the Coordinator's hidden system state directly.
  - Up to 2–3 concurrent heavy tasks are permitted on the host laptop (16GB RAM).
  - For Milestone 6 (`M6-1-FRESH-AUDIT`), a brand-new `professor-audit` worker with a fresh conversation context will be spawned so the final academic review has zero bias from earlier Builder claims.

## Role Roster

| Logical Role | Swarm Member | Execution Mechanism | Assigned Responsibilities | Owned Files / Scope | Current Task | Status | Verified Outputs |
|---|---|---|---|---|---|---|---|
| LEADER | `coordinator` | Main Goal Coordinator | Plan ownership, career research, task dispatch, conflict prevention, verification gating, Git checkpoints | `AGENTS.md`, `docs/overnight/*`, `content/career/CAREER_SKILL_MATRIX.json` | `M0-INIT` | `IN_PROGRESS` | Environment probe |
| BUILDER | `builder` | Native Swarm Worker (may add scoped `builder-*` helpers with disjoint paths) | App architecture, import scripts, core curriculum, exercises, assessments, Pyodide runner, 15 Labs, Project Studio, Career UI, docs, bug fixes | `src/`, `scripts/`, `content/`, `projects/`, `docs/research/`, release docs | Queued for M1 | `PENDING` | — |
| TESTER | `tester` | Native Swarm Worker | Independent verification: build, typecheck, lint, unit/integration/E2E tests, Python code execution, security/a11y/source/content checks. Never alters prod code | `tests/`, `docs/overnight/evidence/*`, `docs/overnight/FINAL_TEST_REPORT.md` | Queued for M1 | `PENDING` | — |
| USER | `user-learner` | Native Swarm Worker (simulated 3rd-yr VN IT student) | End-to-end learning walkthroughs via live UI/`browser`, reporting beginner confusion and friction | `docs/overnight/reviews/USER_REVIEW_*.md` | Queued for M2/M5 | `PENDING` | — |
| INDEPENDENT PROFESSOR | `professor` (+ fresh `professor-audit` in M6) | Native Swarm Worker (veto authority) | Academic rigor, DAG prerequisites, math/ML/CV correctness, 84h feasibility, assessment validity, 100-pt rubric audit | `docs/overnight/reviews/PROFESSOR_REVIEW_*.md`, `docs/overnight/FINAL_ACADEMIC_VERDICT.md` | Queued for M1 | `PENDING` | — |
| STALL MONITOR | `monitor` | Native Swarm Worker (`swarm_monitor` skill) | Detect swarm stalls and wake responsible agent | None (read-only board monitor) | Standby | `PENDING` | — |
