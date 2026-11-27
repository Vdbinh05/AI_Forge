# CHANGELOG

## [2026-11-28] Milestone 5 Complete (`VERIFIED`)
- Hardened browser Pyodide Web Worker (`src/lib/code-runner/pyodideHarness.ts`, `src/workers/pyodide.worker.ts`) to block `js`, `pyodide_js`, `pyodide.http`, `urllib`, `http`, `socket`, and `ssl` imports, added `safeExternalUrl`/`safeMarkdownHref` (`src/lib/security/urls.ts`), and consolidated `scripts/verify-all.mjs`.
- Completed independent testing & audits (`FINAL_TEST_REPORT.md`, `SECURITY_AUDIT.md`, `A11Y_PERF_AUDIT.md`): 35/35 Vitest unit & integration checks across 16 domains and 10 boundaries, 9/9 Playwright Chromium E2E specs across 28 flows, 9/9 Python project suites (`4` optional-dependency skips honestly disclosed), 36/36 live sources HTTP `200`, max static chunk `420.9 KB < 500 KB`.
- Completed live learner study session (`USER_REVIEW_01.md`: `0` Critical, `0` High) and resolved all 4 logged polish items (`UX-M5-01..04`) with E2E regression tests passing post-final-edit.

## [2026-11-28] Milestone 4 Complete (`VERIFIED`)
- Built 5 phase mini-projects (`mini-01..05`), 3 complete Portfolio Projects (`project-1-image-classifier`, `project-2-visual-search`, `project-3-rag-system`), and 4 university Research Extension blueprints + `research_eval.py`.
- Upgraded Project Studio UI (`PROJECTS_STUDIO.json`, Dexie v2 `projectMilestones` persistence, `<dialog>` reference reveal gate), Career Center (`CAREER_PREP.json`), and all 15 Interactive AI Labs (`LabVisualizerSvg`, Ridge Lab 6, pad/stride Lab 9, box IoU/Dice Lab 15).
- Resolved `M3-ERRATA-01..02`, `BUG-M4-01`, `BUG-M4-02`; verified in `M4_VERIFICATION.md` (`07b0dda`).

## [2026-11-28] Milestone 3 Complete (`APPROVED`)
- Authored 125 core lessons, 258 exercises, 14 assessments, 153 glossary terms, 14 English readings; passed `PROFESSOR_REVIEW_02.md` (`51333fd`).

## [2026-11-28] Milestones 0–2 Complete
- Repository initialized (`eceb48f`), Milestone 1 approved (`4eeedb8`), Milestone 2 Learning IDE & 19-step vertical slice verified (`3931774`).
