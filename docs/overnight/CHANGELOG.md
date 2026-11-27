# CHANGELOG

## [2026-11-28] Milestone 1 Complete (`APPROVED`)
- Audited old Vietnamese platform (`ai-engineering-from-scratch-plum.vercel.app`) read-only (`OLD_PLATFORM_AUDIT.md`, `USER_EXPECTATIONS.md`).
- Cloned upstream `rohitg00/ai-engineering-from-scratch` at pinned commit `f5c9b4ac005ef93cc2200b565387f658660859e9` into gitignored `reference/upstream-aifs/` and audited MIT/third-party notices (`SOURCE_LICENSE_REPORT.md`) with zero upstream script execution.
- Built deterministic idempotent importer (`scripts/import-content/import-upstream.mjs`) importing 542 upstream lessons into `content/imported/` (`23/23` SHA-256 identical across runs).
- Verified `36/36` external academic URLs (`SOURCE_CATALOG.json`) and `7/7` career URLs (`CAREER_SKILL_MATRIX.json`) with honest epistemic provenance.
- Designed 3-layer curriculum (`CURRICULUM_GRAPH.json`: 25 skills, 25 modules, 125 core lessons, 14 assessments, 9 projects, 0 cycles), 22-week `<= 420m/wk` schedule (`WEEKLY_PLAN.json`, W1–12 = 4,760m), `PRODUCT_SPEC.md`, `CURRICULUM_SPEC.md`, and `DIAGNOSTIC_SPEC.md`.
- Resolved all 4 `PROFESSOR_REVIEW_01.md` VETO items, passed `tests/m1/verify-m1.mjs --scope all` (`0` failures), and received `APPROVED` verdict from Independent Professor.

## [2026-11-28] Initialization
- Initialized Git repository on `main`, persistent project memory (`AGENTS.md`, `docs/overnight/*`), and Step 0 UI/UX skills into `.agents/skills/`.
