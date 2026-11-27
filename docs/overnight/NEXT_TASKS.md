# NEXT FIVE ACTIONABLE TASKS

1. **M5-HARDEN** (`builder`): Freeze features; harden `pyodide.worker.ts` `js`/`pyodide_js` bridge isolation & `verify:all` consolidated runner (`scripts/verify-all.mjs` covering `typecheck`, `lint`, `validate:content`, `verify:examples`, `test:unit`, `build`, `test:e2e`, plus Python project unit tests!).
2. **M5-1-VERIFICATION-SUITE** (`tester`): Expand test coverage to all 16 deterministic unit domains (5.3), 10 integration boundaries (5.4), and all 28 browser E2E flows (5.5); audit Security (`SECURITY_AUDIT.md`) and Accessibility/Performance (`A11Y_PERF_AUDIT.md`).
3. **M5-2-USER-REVIEW** (`user-learner`): Complete realistic full Vietnamese learner study session in live browser (`USER_REVIEW_01.md`).
4. **M5-2-BUGFIX & REGRESSION** (`builder` + `tester`): Fix all Critical/High defects (and worthwhile Medium items), re-run `npm run verify:all`, write `docs/overnight/FINAL_TEST_REPORT.md` with exact logs/exit codes/commit hash, commit M5.
5. **M6-1..M6-2** (`professor-audit` + `builder` + `leader`): Fresh-context 100-pt audit + 19 Challenge Questions, fix cycles, `START_HERE.md` + release docs + live `127.0.0.1:3000` launch.
