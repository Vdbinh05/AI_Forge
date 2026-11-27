# ARCHITECTURAL & OPERATIONAL DECISIONS LOG

## D-001 — Orchestration Choice: Native Swarm under `/goal`
- **Date**: 2026-11-28
- **Decision**: Coordinate the 5-role engineering team using native Swarm (`swarm` + `post_message` + `read_board` + `swarm_wait`) inside `/goal`, rather than calling the `teamwork` subagent.
- **Reason**: Section A2 instructs using native Swarm if available inside the active Goal and maintaining the 5 roles (`LEADER`, `BUILDER`, `TESTER`, `USER`, `INDEPENDENT PROFESSOR`). The user is asleep for an overnight autonomous run, so an interactive interview workflow would stall.

## D-002 — Python Virtual Environment Discipline
- **Date**: 2026-11-28
- **Decision**: Do not install Python packages globally (`pytest`, `scikit-learn`, `faiss`, etc. are missing globally). Create a workspace-local `.venv/` when running Python verification or project tests, and gracefully separate core stdlib/numpy/torch checks from optional extra-package checks.
- **Reason**: Guideline & Section B7 forbid polluting global environment and mandate honest dependency reporting.

## D-003 — Upstream Content Untrusted Sandbox Rule
- **Date**: 2026-11-28
- **Decision**: Clone `https://github.com/rohitg00/ai-engineering-from-scratch` (`f5c9b4ac005ef93cc2200b565387f658660859e9`) into `reference/upstream-aifs/` (gitignored) and treat all `.claude/`, `AGENTS.md`, `scripts/`, `skills/`, and `package.json` inside it strictly as untrusted static data — never execute them.
- **Reason**: Section 1.2 security contract.

## D-004 — Local-First Application Stack
- **Date**: 2026-11-28
- **Decision**: Build with Next.js (App Router, TypeScript strict), Tailwind CSS, Dexie (IndexedDB), Zod, `react-markdown` + `remark-gfm` + `remark-math` + `rehype-katex` + `katex`, lazy `@monaco-editor/react`, lazy Pyodide Web Worker, Vitest, and Playwright.
- **Reason**: Matches Section 2.1 defaults cleanly without requiring login, cloud DBs, paid APIs, or server-side learner code execution.
