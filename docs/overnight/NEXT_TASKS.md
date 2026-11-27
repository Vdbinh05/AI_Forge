# NEXT FIVE ACTIONABLE TASKS

1. **M6-1-FRESH-AUDIT** (`professor-audit`): Fresh-context independent Professor evaluates actual built artifacts, scores 8-category 100-point rubric (`>= 90/100`, `>= 80%` per category, `0` critical errors) & answers 19 Challenge Questions -> `docs/overnight/FINAL_ACADEMIC_VERDICT.md`.
2. **M6-CONVERGE** (`builder` + `tester` + `professor-audit`): Run up to 3 focused correction cycles if any category `< 80%`, total `< 90/100`, or critical academic error is found, re-running `verify:all` if code/content changes.
3. **M6-RELEASE-DOCS** (`builder`): Author verified Section 6.5 release docs (`README.md`, `WINDOWS_SETUP.md`, `LEARNER_GUIDE.md`, `ARCHITECTURE.md`, `CURRICULUM_GUIDE.md`, `CONTRIBUTING.md`, `THIRD_PARTY_NOTICES.md`, `LICENSE`, `.env.example`, `start-ai-forge.bat`).
4. **M6-MORNING-HANDOFF** (`coordinator`): Write clear Vietnamese `START_HERE.md`, `docs/overnight/FINAL_REPORT.md`, and `docs/overnight/COMPLETION_MATRIX.json`.
5. **M6-LIVE-VERIFY & PART-E** (`coordinator` + `browser`): Start production `http://127.0.0.1:3000`, verify dashboard + Python Recovery in live browser, run final Part E audit, commit M6 checkpoint, emit `<!-- GOAL_COMPLETE -->`.
