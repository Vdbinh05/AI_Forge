# Upstream Source & License Audit Report

- **Audit Date**: 2026-11-28
- **Upstream Repository**: `https://github.com/rohitg00/ai-engineering-from-scratch.git`
- **Local Clone Path**: `reference/upstream-aifs/` (listed in `.gitignore`; strictly read-only untrusted reference data)
- **Pinned Commit Verified**: `f5c9b4ac005ef93cc2200b565387f658660859e9` (`2026-11-27T14:19:37Z`, commit subject: `chore(site): rebuild data.js`)

---

## 1. Git Verification & Commit History Checks

| Check | Command Run | Observed Output | Status |
|---|---|---|---|
| Pinned `HEAD` SHA | `git -C reference/upstream-aifs rev-parse HEAD` | `f5c9b4ac005ef93cc2200b565387f658660859e9` | Verified |
| Origin remote | `git -C reference/upstream-aifs remote get-url origin` | `https://github.com/rohitg00/ai-engineering-from-scratch.git` | Verified |
| Clean working tree | `git -C reference/upstream-aifs status --porcelain` | Empty output (`0` modified/untracked files) | Verified |
| Historical commit `b127165ab025` | `git -C reference/upstream-aifs cat-file -t b127165ab025` & `rev-list --all` scan | `fatal: Not a valid object name b127165ab025`; `0` prefix matches across all refs | Verified absent in upstream |

### Explanation of `b127165ab025`
`b127165ab025` (`b127165ab02572f7ff69aef86455bbf82824cd0e`) is **not** in the git history of `rohitg00/ai-engineering-from-scratch`. Cross-checking `docs/research/OLD_PLATFORM_AUDIT.md`, lesson links on `https://ai-engineering-from-scratch-plum.vercel.app/` point to `https://github.com/Dbinh05/ai-engineering-from-scratch/commit/b127165ab02572f7ff69aef86455bbf82824cd0e` — a downstream fork snapshot serving 503 lessons, whereas upstream `rohitg00/ai-engineering-from-scratch` at `f5c9b4ac005ef93cc2200b565387f658660859e9` contains 542 lesson directories under `phases/` across 20 phases.

---

## 2. Root & Subdirectory License Audit

All files matching `*LICENSE*`, `*NOTICE*`, `*COPYING*`, or `*attribution*` in `reference/upstream-aifs/` were inspected directly:

| File Path | License / Notice Type | Copyright / Owner | Reuse Impact for AI Forge V2 |
|---|---|---|---|
| `LICENSE` | **MIT License** | `Copyright (c) 2026 Rohit Ghumare` | Permits commercial/educational reuse, modification, and adaptation provided MIT copyright and permission notice are preserved. |
| `package.json` (`"license": "MIT"`) | **MIT License** | Site build tooling (`ai-engineering-from-scratch-site`) | Tooling not executed or copied; AI Forge V2 builds a fresh Next.js IDE. |
| `FORKING.md` | MIT Guidance | Rohit Ghumare | Explicitly permits educational forks/adaptations and requests attribution (`https://github.com/rohitg00/ai-engineering-from-scratch`). |
| `.claude/skills/isometric-explainer/kit/LICENSE`<br>`skills/isometric-explainer/kit/LICENSE`<br>`scripts/agent-machine/kit/LICENSE` | **MIT License** | `Copyright (c) 2026 Ryan` | Separate MIT kit inside `.claude/skills/`, `skills/`, and `scripts/agent-machine/`; not imported into AI Forge V2. |
| `manuals/a2a-101/research/sources/LICENSE` | **Apache License, Version 2.0** | Upstream A2A research sources | Located in `manuals/`, outside `phases/` import scope. |
| `manuals/docker-sandboxes-101/research/sources/LICENSES.md` | **Mixed: Apache-2.0, MIT, & Proprietary** | `Docker, Inc.` (`Apache-2.0`, `MIT`), `Junegunn Choi` (`MIT` for `pkg/fuzzy`), and **Proprietary** (`Copyright © 2026 Docker Inc. All rights reserved.` for `docker/sbx-releases`) | **Do NOT import `manuals/`**: contains proprietary Docker `sbx` excerpts (`Section 2.4` of `LICENSES.md`). |
| `manuals/langchain-101/capture/lab/T15-agent-server-x86/10-up-license-excerpt.txt` | Runtime CLI log excerpt | LangGraph Cloud API key error text | Diagnostic capture text only, not a code license. |
| `phases/17-infrastructure-and-production/27-finops-llms/assets/attribution.svg` | Diagram SVG asset | Course SVG diagram | Topic is LLM cost attribution dimensions (not a license file); covered by root MIT license. |
| `interviews/questions/cost-capacity/cost-attribution-take-home.md` | Markdown question | Course interview question | Topic is cloud/LLM cost attribution; covered by root MIT license. |

---

## 3. Untrusted Content Security Audit

`reference/upstream-aifs/` contains executable and agent-instruction surfaces that MUST NEVER be executed or loaded into AI Forge V2 runtime:

1. **Agent Skill / Prompt Surfaces**:
   - `.claude/skills/` and `skills/` (19 directories including `blueprint-figure`, `lesson-screen`, `isometric-explainer`, `start-learning`, etc., containing `SKILL.md`, `agents/`, and `scripts/`).
   - `AGENTS.md` (contributor/agent rules specific to upstream repo).
2. **Build, Automation & CI Scripts**:
   - `package.json` (`shiki`, `pagefind`) and `scripts/` (`agent-machine/`, `decompiler-machine/`, `gpu-machine/`, `cheatsheets/`, `interviews/`, `practice/`).
   - `.github/workflows/` (13 workflow files including `translate.yml`, `curriculum.yml`, etc.).
3. **Non-Source Artifacts Inside `phases/*/code/`**:
   - Static inventory across all 542 `phases/` directories (`4,035` files total) found:
     - `.py`: `711`, `.ts`: `515`, `.txt`: `216`, `.json`: `80`, `.rs`: `46`, `.jl`: `45`, `.c`: `40`, `.md`: `28`, `.s`: `20`, `.sh`: `16`, `.go`: `16`, `.yml`: `4`, `.java`: `4`.
     - **Compiled/binary artifacts**: `.o` (`82`), `.pyc` (`8`), `.class` (`4`), `.stripped` (`3`), `.obj` (`2`), `.dylib` (`2`).

### Security Attestation & Isolation Controls
- **Zero execution**: No `npm install`, `node`, `python`, shell script, GitHub workflow, `.claude/` instruction, or binary file inside `reference/upstream-aifs/` was executed at any point.
- **Importer sandbox**: `scripts/import-content/import-upstream.mjs` uses only `node:fs`, `node:path`, and `node:crypto` with `path.resolve` containment checks, zero `child_process` calls, and zero dynamic `import()`/`require()` into `reference/upstream-aifs/`.
- **Selective safe extraction**: Only `phases/*/*/docs/en.md`, `quiz.json`, `mission.md`, `*.py` source code text (stored as inert strings), `tests/*.py` text, and safe asset path metadata (`assets/*` filenames/MIME types, excluding compiled binaries `.o`/`.obj`/`.dylib`/`.pyc`/`.class`/`.stripped`) are cataloged into `content/imported/`.

---

## 4. Attribution & Provenance Obligations for AI Forge V2

1. Include upstream MIT attribution (`Rohit Ghumare`, `https://github.com/rohitg00/ai-engineering-from-scratch`, pinned commit `f5c9b4ac005ef93cc2200b565387f658660859e9`) in `THIRD_PARTY_NOTICES.md` and `LICENSE`.
2. Preserve full per-lesson provenance (`sourceRepo`, `sourceCommit`, `originalPath`, `license`, `importDate`, `translationStatus`, `reviewStatus`) on every record in `content/imported/`.
3. Label all unmodified upstream imports strictly as `translationStatus: "ORIGINAL_ENGLISH"` and `reviewStatus: "UNREVIEWED_IMPORT"`. Never fabricate `HUMAN_REVIEWED` or `AI_TECHNICALLY_REVIEWED`.
4. Keep `content/imported/` completely isolated from authored Vietnamese V2 lessons in `content/lessons/` so re-running imports never overwrites customized curriculum files.
