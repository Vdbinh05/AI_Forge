# MILESTONE 1 TEST PLAN — AI FORGE V2

- **Owner**: `TESTER` (Independent Technical Verifier)
- **Target Scope**: Milestone 1 (`M1-1-OLD-AUDIT`, `M1-2-UPSTREAM-CLONE`, `M1-3-IMPORT-PIPELINE`, `M1-4-SOURCES`, `M1-5-CAREER-MATRIX`, `M1-6-CURRICULUM-DESIGN`, `M1-7-EXIT-GATE`)
- **Workspace**: `d:\Code Web\StudyAI`
- **Runtime Baseline**: Windows 11 PowerShell, Node `v24.15.0`, Python `3.13.2`, Git `2.48.1.windows.1`
- **Non-Negotiable Verification Rules**:
  1. Never modify production artifacts (`src/`, `content/`, `scripts/import-content/`, `docs/research/`) to make checks pass.
  2. Never weaken assertions or fabricate/extrapolate outputs; every pass/fail verdict in `docs/overnight/evidence/M1_VERIFICATION.md` must cite raw observed command output.
  3. Never execute any script, hook, `.claude/`, `skills/`, or `package.json` command inside `reference/upstream-aifs/`.
  4. Use PowerShell-compatible `;` separators (never `&&`).

---

## 1. Test Inventory & Exit Criteria Summary

| Gate ID | Task(s) | Target Artifact(s) | Blocking Pass Criterion |
|---|---|---|---|
| `M1-T1` | `M1-1-OLD-AUDIT` | `docs/research/OLD_PLATFORM_AUDIT.md`, live URL | Audit covers homepage, `/course`, all 8 required domains, counts, commit `b127165ab025`; live URL reachable without login |
| `M1-T2` | `M1-2-UPSTREAM-CLONE` | `reference/upstream-aifs/`, `docs/research/SOURCE_LICENSE_REPORT.md` | `HEAD === f5c9b4ac005ef93cc2200b565387f658660859e9`; clean working tree; `b127165ab025` checked in git history; license audit matches repo files; zero upstream execution |
| `M1-T3` | `M1-3-IMPORT-PIPELINE` | `scripts/import-content/import-upstream.mjs`, `content/imported/*`, `docs/research/IMPORT_SUMMARY.json` | Run 1 & Run 2 produce byte-for-byte identical SHA-256 hashes; zero duplicate IDs; zero writes outside `content/imported/` & `IMPORT_SUMMARY.json` |
| `M1-T4` | `M1-3-IMPORT-PIPELINE` | `content/imported/*` | 100% of imported records carry valid `sourceRepo`, `sourceCommit`, existing `originalPath`, `license`, `importDate`, honest `translationStatus`, and `reviewStatus` |
| `M1-T5` | `M1-4-SOURCES` | `content/resources/SOURCE_CATALOG.json` | All Section 1.4 categories covered; required metadata present; zero placeholder URLs; independent live HTTP checks succeed or transparently document bot-blocks with zero 404s/soft-404s |
| `M1-T6` | `M1-5-CAREER-MATRIX` | `content/career/CAREER_SKILL_MATRIX.json` | FPT, NVIDIA, Qualcomm covered; honest provenance tags (`VERIFIED`/`HISTORICAL`/`INFERRED`/`UNKNOWN`); skill/lesson/assessment/project mappings & live HTTP check of all source URLs pass |
| `M1-T7` | `M1-6-CURRICULUM-DESIGN` | `content/curriculum/CURRICULUM_GRAPH.json`, `docs/research/*_SPEC.md` | Strict DAG (0 cycles via Kahn + 3-color DFS, 0 self-loops); 0 dangling prereqs; 100% root reachability; Phases 0–11 + Track A + Track B covered; specs present |
| `M1-T8` | `M1-6-CURRICULUM-DESIGN` | `content/curriculum/WEEKLY_PLAN.json` | Every week's recomputed sum `<= 420` min; Weeks 1–12 sum `<= 5040` min; declared totals match leaf sums; chronological prereqs respected (`week(prereq) <= week(node)`) |

---

## 2. Detailed Executable Verification Procedures

When Milestone 1 artifacts are handed off, `TESTER` will place the automated Node verification runner at `tests/m1/verify-m1.mjs` (read-only against production files) and execute the exact PowerShell commands below, capturing full stdout/stderr logs into `docs/overnight/evidence/M1_VERIFICATION.md`.

### `M1-T1` — Old Platform Audit Verification (`M1-1-OLD-AUDIT`)
1. **Artifact & Section Completeness Check**:
   - Inspect `docs/research/OLD_PLATFORM_AUDIT.md` and assert non-empty sections covering:
     - Homepage & `/course`
     - All 8 required domains: Math, ML, DL, CV, Transformers, LLM, RAG, Research/Capstone
     - Lesson counts, translation counts, release commit `b127165ab025`, navigation, search, diagrams, and concrete limitations.
2. **Read-Only Live HTTP Sanity Check (No Login/Account)**:
   ```powershell
   node -e "Promise.all(['https://ai-engineering-from-scratch-plum.vercel.app/', 'https://ai-engineering-from-scratch-plum.vercel.app/course'].map(async u => { const r = await fetch(u, { redirect: 'follow' }); const t = await r.text(); const title = (t.match(/<title>(.*?)<\/title>/i) || [])[1] || ''; console.log(u, r.status, title); }))"
   ```
   - Assert HTTP `200` on both endpoints and non-empty HTML title.

---

### `M1-T2` — Upstream Clone, Commit Pinning, License & Sandbox Verification (`M1-2-UPSTREAM-CLONE`)
1. **Exact Pinned Commit & Clean Read-Only State**:
   ```powershell
   git -C "d:\Code Web\StudyAI\reference\upstream-aifs" rev-parse HEAD
   git -C "d:\Code Web\StudyAI\reference\upstream-aifs" remote get-url origin
   git -C "d:\Code Web\StudyAI\reference\upstream-aifs" status --porcelain
   ```
   - Assert `HEAD` equals `f5c9b4ac005ef93cc2200b565387f658660859e9`.
   - Assert `origin` points to `https://github.com/rohitg00/ai-engineering-from-scratch` (or `.git`).
   - Assert `status --porcelain` is empty (proving no `node_modules/`, build artifacts, or modifications were created inside `reference/upstream-aifs/`).
2. **Historical Release Commit Verification (`b127165ab025`)**:
   ```powershell
   git -C "d:\Code Web\StudyAI\reference\upstream-aifs" cat-file -t b127165ab025
   git -C "d:\Code Web\StudyAI\reference\upstream-aifs" log -1 --format="%H %ci %s" b127165ab025
   git -C "d:\Code Web\StudyAI\reference\upstream-aifs" merge-base --is-ancestor b127165ab025 HEAD; $LASTEXITCODE
   ```
   - Independently verify whether `b127165ab025` exists in the repo history and cross-check against `OLD_PLATFORM_AUDIT.md` and `SOURCE_LICENSE_REPORT.md`.
3. **License Inventory & Security Audit**:
   ```powershell
   Get-ChildItem -Recurse -File "d:\Code Web\StudyAI\reference\upstream-aifs" | Where-Object { $_.Name -match 'LICENSE|COPYING|NOTICE' } | Select-Object FullName, Length
   ```
   - Read root `LICENSE` (and any nested notices) directly and verify `docs/research/SOURCE_LICENSE_REPORT.md` matches the actual license text/type and documents third-party notices accurately.
   - Verify no scripts, `.claude/`, or `skills/` files from `reference/upstream-aifs/` were copied into `scripts/` or executed.

---

### `M1-T3` — Import Pipeline Idempotency, Hash Comparison & Non-Overwrite (`M1-3-IMPORT-PIPELINE`)
1. **Static Safety & Boundary Inspection**:
   - Inspect `scripts/import-content/import-upstream.mjs` line by line to confirm:
     - Zero `child_process` (`exec`, `spawn`), zero dynamic `import()`/`require()` into `reference/upstream-aifs/`.
     - Only reads from `reference/upstream-aifs/` and only writes to `content/imported/` and `docs/research/IMPORT_SUMMARY.json` (never touching `content/lessons/`, `content/exercises/`, etc.).
2. **Protected Directory Snapshot + Two-Run Idempotency & SHA-256 Comparison**:
   ```powershell
   node -e "
   const fs = require('fs');
   const path = require('path');
   const crypto = require('crypto');
   const { execFileSync } = require('child_process');

   function hashTree(dir) {
     const out = {};
     if (!fs.existsSync(dir)) return out;
     for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name))) {
       const p = path.join(dir, entry.name);
       if (entry.isDirectory()) Object.assign(out, hashTree(p));
       else out[path.relative(process.cwd(), p).replaceAll('\\\\', '/')] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
     }
     return out;
   }

   function protectedSnapshot() {
     const dirs = ['content/lessons','content/exercises','content/assessments','content/curriculum','content/career','content/resources','content/english','content/glossary','content/projects'];
     const out = {};
     for (const d of dirs) Object.assign(out, hashTree(d));
     return out;
   }

   const protBefore = protectedSnapshot();
   execFileSync('node', ['scripts/import-content/import-upstream.mjs'], { stdio: 'inherit' });
   const run1 = { ...hashTree('content/imported'), ...(fs.existsSync('docs/research/IMPORT_SUMMARY.json') ? { 'docs/research/IMPORT_SUMMARY.json': crypto.createHash('sha256').update(fs.readFileSync('docs/research/IMPORT_SUMMARY.json')).digest('hex') } : {}) };
   const protAfter1 = protectedSnapshot();

   execFileSync('node', ['scripts/import-content/import-upstream.mjs'], { stdio: 'inherit' });
   const run2 = { ...hashTree('content/imported'), ...(fs.existsSync('docs/research/IMPORT_SUMMARY.json') ? { 'docs/research/IMPORT_SUMMARY.json': crypto.createHash('sha256').update(fs.readFileSync('docs/research/IMPORT_SUMMARY.json')).digest('hex') } : {}) };
   const protAfter2 = protectedSnapshot();

   const keys1 = Object.keys(run1).sort();
   const keys2 = Object.keys(run2).sort();
   const sameKeys = JSON.stringify(keys1) === JSON.stringify(keys2);
   const diffs = keys1.filter(k => run1[k] !== run2[k]);
   const protChanged = JSON.stringify(protBefore) !== JSON.stringify(protAfter1) || JSON.stringify(protBefore) !== JSON.stringify(protAfter2);

   console.log(JSON.stringify({ fileCount: keys1.length, sameKeys, diffFiles: diffs, protectedDirsChanged: protChanged }, null, 2));
   if (!sameKeys || diffs.length > 0 || protChanged || keys1.length === 0) process.exit(1);
   "
   ```
   - **Pass Criteria**:
     - `fileCount > 0`
     - `sameKeys === true`
     - `diffFiles.length === 0` (exact SHA-256 parity between Run 1 and Run 2 — including timestamps/metadata; wall-clock `importDate` churn across re-runs fails idempotency)
     - `protectedDirsChanged === false`
3. **Manifest, Index, Chunks & Zero-Duplicate Verification**:
   - Verify `content/imported/manifest.json`, `content/imported/index.json`, and all per-phase chunk JSON files parse as valid JSON.
   - Verify zero duplicate `id` values in `manifest.json`, `index.json`, and across all phase chunks combined.
   - Verify set equality of lesson IDs across `manifest.json`, `index.json`, and phase chunks, and verify counts match `docs/research/IMPORT_SUMMARY.json`.

---

### `M1-T4` — Provenance & License Completeness Audit (`M1-2` + `M1-3`)
Execute an automated audit across every record in `content/imported/manifest.json`, `content/imported/index.json`, and every phase chunk JSON:
1. **Required Provenance Fields** (non-empty strings on every imported lesson/record):
   - `sourceRepo`: must reference `rohitg00/ai-engineering-from-scratch`
   - `sourceCommit`: must strictly equal `f5c9b4ac005ef93cc2200b565387f658660859e9`
   - `originalPath`: must resolve to an actual existing file inside `reference/upstream-aifs/` (using `path.resolve` boundary guard to prevent `..` traversal)
   - `license`: non-empty and consistent with root/subdirectory license in `SOURCE_LICENSE_REPORT.md`
   - `importDate`: valid ISO-8601 date/timestamp
   - `translationStatus`: strictly one of `['ORIGINAL_ENGLISH', 'MACHINE_TRANSLATED', 'AI_TECHNICALLY_REVIEWED', 'HUMAN_REVIEWED']` (and flag error if an unmodified English/upstream import claims `HUMAN_REVIEWED` or `AI_TECHNICALLY_REVIEWED` without review evidence)
   - `reviewStatus`: non-empty honest status
2. **Content & Asset Integrity**:
   - Assert non-empty title/description/content fields and verify any referenced imported asset paths resolve inside `reference/upstream-aifs/` or `content/imported/`.

---

### `M1-T5` — HTTP & Schema Checks on `SOURCE_CATALOG.json` (`M1-4-SOURCES`)
1. **Schema & Field Completeness**:
   - Parse `content/resources/SOURCE_CATALOG.json`.
   - Assert array/collection is non-empty and covers all Section 1.4 domains: Python, Data, Math, ML, DL/CV, Visual Search, Transformers/VLM, Segmentation/NVIDIA, Algorithms.
   - For every entry, assert presence and validity of:
     - `url`: valid `https://` URL; reject placeholders (`example.com`, `localhost`, `TBD`, `TODO`, empty strings)
     - `org`: non-empty string
     - `credibility`: non-empty string
     - `chapters`: non-empty string or array
     - `difficulty`: non-empty string
     - `estMinutes`: finite positive number (`> 0`)
     - `license`: non-empty string
     - `linkedLessonIds`: array of strings
     - `verifiedAt`: valid ISO date/timestamp
     - `httpStatus`: valid HTTP status integer (e.g., `200`)
2. **Live Independent HTTP Verification**:
   - Run an independent Node `fetch` checker (with fallback to `curl.exe -sSL -o NUL -w "%{http_code} %{url_effective}"` for TLS/WAF edge cases) across every unique URL in `SOURCE_CATALOG.json`:
     - Send `GET` (with browser-standard `User-Agent` and `redirect: 'follow'`, 15s timeout, reading first 8KB of body).
     - Record: `declaredHttpStatus`, `liveHttpStatus`, `finalUrl`, `redirected`, `titleSnippet`, `soft404Suspected`.
     - **Soft-404 Check**: scan `<title>` / initial HTML for `"404"`, `"page not found"`, `"doesn't exist"`, `"not found"` when status is `200`.
     - **Failure Criteria**:
       - Any `404`, `410`, `5xx`, network/DNS/TLS error, or confirmed soft-404 -> **FAIL**.
       - Any `403` / `429` bot-challenge -> inspect via `curl.exe` / report exact status & headers transparently (never misreport a `403` as `200`).
       - Live status mismatch against `httpStatus` field in `SOURCE_CATALOG.json` -> flag mismatch for fix.

---

### `M1-T6` — HTTP & Provenance Checks on `CAREER_SKILL_MATRIX.json` (`M1-5-CAREER-MATRIX`)
1. **Career Coverage & Provenance Honesty**:
   - Parse `content/career/CAREER_SKILL_MATRIX.json`.
   - Assert explicit entries for all 3 career targets:
     1. Target A: FPT AI Engineer Intern (Landmark72, Hanoi)
     2. Target B: NVIDIA AI Research Intern (TAO Multi-Modal Model Development)
     3. Target C: Qualcomm Research Residency (including verified official eligibility / GPA `>= 3.2/4.0` comparison vs learner GPA `3.36/4.0`)
   - Assert every requirement/claim carries an honest verification status distinguishing `VERIFIED`, `HISTORICAL`, `INFERRED`, and `UNKNOWN` (no unverified or inferred requirement falsely labeled `VERIFIED`).
   - Assert mappings to `skillIds`, `lessonIds`, `assessmentIds`/`assessments`, `projectIds`/`projects`, and `sourceUrls`.
2. **Live HTTP Verification of All Referenced Source URLs**:
   - Extract every URL in `CAREER_SKILL_MATRIX.json` and run the same independent live HTTP checker (`GET` with redirects, 15s timeout, soft-404 scan, status comparison).
   - Assert zero `404`/`410`/broken links. Flag any `403`/JS-gated career portal transparently with exact status and observed behavior.

---

### `M1-T7` — `CURRICULUM_GRAPH.json` Cycle Detection, Prerequisite Reachability & Spec Checks (`M1-6-CURRICULUM-DESIGN`)
1. **Spec Documents Presence Check**:
   - Verify `docs/research/PRODUCT_SPEC.md`, `docs/research/CURRICULUM_SPEC.md`, and `docs/research/DIAGNOSTIC_SPEC.md` exist and are non-empty.
2. **Graph Schema & Phase/Track Coverage**:
   - Parse `content/curriculum/CURRICULUM_GRAPH.json`.
   - Normalize nodes (supporting array or object-map representation) and assert:
     - Unique node `id`s (0 duplicates).
     - All required scopes represented: Phases `0` through `11` + `Track A` (DSA) + `Track B` (Technical English).
     - Every node has positive numeric duration (`estMinutes` / `durationMinutes` > 0) and non-empty title/phase.
3. **Strict DAG Validation (Cycle Detection)**:
   - Construct directed edges `prereq -> node` and reverse map `node -> prereqs`.
   - Assert **0 self-loops** (`!(id in prereqs)`).
   - Assert **0 dangling prerequisites** (every `prereqId` exists in the graph node map).
   - Run **Kahn's Topological Sort**:
     - Track in-degrees; dequeue nodes with `inDegree === 0`, decrement neighbors.
     - Assert `sortedOrder.length === totalNodes`.
   - Run **3-color DFS (`0 = UNVISITED`, `1 = VISITING`, `2 = VISITED`)** across all nodes:
     - If a `VISITING` back-edge is encountered, reconstruct and print the exact cycle path `A -> B -> ... -> A`.
     - Assert `cycles.length === 0`.
4. **Prerequisite Reachability & Topology Audit**:
   - Identify all root nodes (`prerequisites.length === 0`). Assert at least one valid entry root exists (specifically Phase 0 / diagnostic / Phase 1 entry / Track entry).
   - Run BFS/DFS from all root nodes along `prereq -> dependent` edges:
     - Assert `reachableFromRoots.size === totalNodes` (100% reachability; zero detached islands or cyclic sinks).
   - Also audit **Phase Monotonicity**:
     - For every edge `prereq -> node`, check if a core Phase `P` node requires a strictly later core Phase `Q > P` (excluding intentional cross-track links). Report any backward phase dependencies as defects/warnings for Professor Review.
5. **Cross-File ID Integrity**:
   - Compare `linkedLessonIds` in `SOURCE_CATALOG.json` and `lessonIds`/`skillIds`/`projectIds` in `CAREER_SKILL_MATRIX.json` against node/lesson/skill IDs defined in `CURRICULUM_GRAPH.json`. Report exact coverage and flag any missing or misspelled target IDs.

---

### `M1-T8` — `WEEKLY_PLAN.json` <= 420 Min/Week Budget & Schedule Consistency Audit (`M1-6-CURRICULUM-DESIGN`)
1. **Strict 420-Minute Weekly Ceiling Audit**:
   - Parse `content/curriculum/WEEKLY_PLAN.json`.
   - Inspect every week object independently by summing all raw leaf activity durations (e.g., lessons, Python recovery, DSA Track A, English Track B, exercises, mini-projects, spaced review / diagnostic):
     - Assert `recomputedWeekMinutes <= 420` for **every week** (`0` tolerance for even `421` min).
     - If the week object declares a `totalMinutes` / `plannedMinutes` summary field, assert `declaredTotal === recomputedWeekMinutes` (catches stale or under-counted metadata).
   - For the initial 12-week plan (Weeks 1–12):
     - Assert `weeks.filter(w => w.week <= 12).length === 12`.
     - Assert `sum(Weeks 1..12) <= 5040` minutes (`84` hours).
2. **Schedule Duration & Prerequisite Consistency**:
   - For every scheduled node/lesson reference in week `W`:
     - Verify the referenced ID exists in `CURRICULUM_GRAPH.json`.
     - Compare total minutes allocated across weeks for a node vs its `estMinutes` in `CURRICULUM_GRAPH.json` (flag any silent under-budgeting where planned duration < graph duration without an explicit partial/split marker).
     - Assert **chronological prerequisite satisfaction**: for every dependency `prereq -> node`, verify `firstOrCompleteWeek(prereq) <= scheduledWeek(node)` (no week schedules a lesson whose prerequisites only appear in a strictly later week).
     - Verify Week 1 begins appropriately for a rusty-Python / C++-background learner (Diagnostic / Phase 0 + Phase 1 Python Recovery).

---

## 3. Execution & Reporting Protocol

1. When `@builder` or `@coordinator` notifies `@tester` that `M1-1..M1-4` or full Milestone 1 (`M1-1..M1-6`) artifacts are ready on disk:
   - Write the concrete Node verification runner to `tests/m1/verify-m1.mjs`.
   - Run all applicable checks (`M1-T1`..`M1-T8`) and inspect failed records manually before reporting.
   - Write complete raw evidence, pass/fail tables, SHA-256 hashes, HTTP logs, DAG metrics, and weekly minute breakdowns to `docs/overnight/evidence/M1_VERIFICATION.md`.
2. If any blocking failure is found in `content/`, `scripts/`, or `docs/research/`:
   - Report exact file paths, failing IDs/URLs/weeks, and reproduction commands directly to `@builder` (or `@coordinator` for `CAREER_SKILL_MATRIX.json`) so the owner fixes them; do **not** modify production files.
3. Once all Milestone 1 checks pass cleanly (after any re-verification runs on fixes), post `@coordinator [done] ...` referencing `docs/overnight/evidence/M1_VERIFICATION.md` and hand off to `@professor` if directed.
