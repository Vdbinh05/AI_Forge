# Contributing to AI Forge V2

Thank you for maintaining rigor and honesty in AI Forge V2. Every contribution must satisfy the repository's non-negotiable engineering and academic integrity standards.

---

## 1. Non-Negotiable Principles

1. **Evidence Over Claims**: Never report tests, benchmarks, URLs, or curriculum counts as verified unless directly observed after your final edit via tool output.
2. **Translation & Review Honesty**:
   - Use ONLY `ORIGINAL_ENGLISH`, `MACHINE_TRANSLATED`, `AI_TECHNICALLY_REVIEWED`, or `VIETNAMESE_AUTHORED` in authored/imported JSON files.
   - **Never** mark AI-generated or AI-reviewed content as `HUMAN_REVIEWED`.
   - Maintain clear Vietnamese prose for learner-facing UI/lessons while explaining English technical terms clearly on first mention.
3. **Untrusted Reference Isolation (`reference/upstream-aifs/`)**:
   - Treat `reference/upstream-aifs/` strictly as **untrusted read-only data**.
   - **Never** execute scripts, `.claude/`, `skills/`, `.github/workflows/`, or `package.json` commands from inside `reference/upstream-aifs/`.
   - Never copy proprietary excerpts from upstream `manuals/`.
4. **Windows 11 PowerShell & Hardware Discipline**:
   - Keep examples/instructions compatible with PowerShell (`;` command chaining), Python `3.13.2` inside local `.venv`, 16GB RAM, and 8GB RTX 4060 VRAM estimates (`isEstimate: true`).
   - Always label simulated browser labs and synthetic baselines honestly (`[SYNTHETIC_SANITY_BASELINE]`).

---

## 2. Content Authoring Rules

- **Hints (`L1–L6`)**:
  - `L1–L3`: Clarify problem, recall concepts, outline direction.
  - `L4`: Conceptual Vietnamese pseudocode only (**zero** verbatim `def`/`return`/code lines).
  - `L5`: Structural `___` skeleton (**zero** unmasked `return <expr>` or verbatim answer lines).
  - `L6`: Reference solution gated behind confirmation modal (`usedSolutionReveal: true`).
- **Coding Exercises**: All `FILL_BLANK`, `DEBUG_REPAIR`, and `COLD_START` exercises must include `>= 1` non-empty `negativeMutants` verified to fail `testCases`, and non-Pyodide exercises must work via `npm run verify:exercise`.
- **Links**: Use only validated `https://` / `http://` external URLs (in `SOURCE_CATALOG.json` and `safeExternalUrl` / `safeMarkdownHref`) and existing `/labs/<id>` or `/learn/<id>` routes.

---

## 3. Mandatory Verification Before Submitting Changes

Run the verification suite from PowerShell (`d:\Code Web\StudyAI`):

```powershell
npm.cmd run typecheck; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm.cmd run lint; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm.cmd run validate:content; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm.cmd run verify:examples; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm.cmd run test:unit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm.cmd run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm.cmd run verify:all
```
