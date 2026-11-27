# CHANGELOG

## [2026-11-28] Milestone 3 Complete (`APPROVED`)
- Authored and technically reviewed all **125 Vietnamese core lessons** (Phases 0–11 + Track A DSA + Track B Technical English; `VIETNAMESE_AUTHORED: 4`, `AI_TECHNICALLY_REVIEWED: 121`, `0 HUMAN_REVIEWED`), **258 exercises** across L1–L5 with 6-level hints and 118 `negativeMutants`, **14 assessments** (`102` questions incl. 21-item diagnostic & `15/15` verified `CODE_DEBUG`), **153 glossary terms**, and **14 Technical English readings**.
- Resolved all 6 Milestone 2 UX polish items (`UX-M2-01..06`) and all 4 Professor Review 02 VETO items (`M3-VETO-01..04`: balanced option indices to 25.0%–27.3%, eliminated hint leaks/spoilers, hardened dynamic stdin & mutant checks, added `translationStatus` provenance badge).
- Verified `npm run validate:content`, `.venv` & system `verify.py`, `22/22` Vitest tests, `5/5` Playwright E2E specs (`CONTENT_VALIDATION_REPORT.md`), and received `APPROVED` in `PROFESSOR_REVIEW_02.md`.
- Killed temporary M3 helpers (`builder-content-a`, `builder-content-b`).

## [2026-11-28] Milestone 2 Complete (`VERIFIED`)
- Built full Next.js 16.4.6 + TS + Tailwind v4 + Dexie + Zod + Markdown/KaTeX + lazy Monaco + local Pyodide Web Worker Learning IDE (`3931774`).

## [2026-11-28] Milestone 1 Complete (`APPROVED`)
- Audited old platform & pinned upstream repo (`f5c9b4ac005ef93cc2200b565387f658660859e9`), built deterministic importer (542 lessons), verified 36 external & 7 career URLs, and passed `PROFESSOR_REVIEW_01.md` (`4eeedb8`).
