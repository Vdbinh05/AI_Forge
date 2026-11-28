# AI Forge V2 — Milestone 5 Security Audit Report (Section 5.8)

- **Auditor:** `tester` (Independent Verifier)
- **Baseline Commit:** `ca57deeea295cfc28de79c73d4ec8e5011d73471` (+ verified Milestone 6 Cycle 1 workspace state)
- **Overall Security Verdict:** **PASS (`0` Critical/High vulnerabilities; sandbox lockdown, XSS/URL allowlisting, atomic backup guards, and deterministic local CLI receipts verified by unit + browser execution)**

---

## 1. Pyodide Browser Sandbox Lockdown (`src/workers/pyodide.worker.ts` & `src/lib/code-runner/pyodideHarness.ts`)

| Defense Layer | Implementation Observed in Code | Verification Evidence |
|---|---|---|
| **Python Module Import Blocklist** (`BLOCKED_PYODIDE_ROOT_MODULES`) | `_AiForgeBlockedFinder` (`sys.meta_path.insert(0, ...)`), `builtins.__import__` wrapper, and temporary removal of blocked roots from `sys.modules` (restored in `finally:`) block `js`, `pyodide_js`, `pyodide`, `urllib`, `http`, `socket`, `ftplib`, `poplib`, `imaplib`, `smtplib`, `telnetlib`, `xmlrpc`, `ssl`, `_socket`, `_ssl`. | Unit test (`src/__tests__/engines.test.ts` lines 380–430) confirms `ImportError` on `import js`, `from js import fetch`, `import pyodide_js`, `import pyodide.http`, `import urllib.request`, `import http.client`, `import socket`, and `importlib.import_module('js')`, while preserving `math`, `json`, `sqlite3`, and `sys.modules` cleanup.<br>Real Chromium Pyodide E2E (`tests/e2e/m5-28-flows.spec.ts` Flow 24) confirms `import js` and `import urllib.request` are rejected in-browser on `/playground`. |
| **Worker JS Global Lockdown** (`lockDownLearnerEnvironment`) | `Object.defineProperty(globalThis, 'fetch', ...)` throws outside `allowTrustedPackageLoad` (scoped strictly around `pyodide.loadPackage(['numpy' | 'sqlite3'])`); `XMLHttpRequest`, `WebSocket`, `EventSource`, `indexedDB` overridden to `undefined`. | Inspected `src/workers/pyodide.worker.ts` lines 40–72 & 116–126. |
| **Global Variable Hygiene** | `pyodide.globals` keys `_af_user_code`, `_af_stdin`, `_af_tests` deleted in `finally:` (`pyodide.worker.ts` lines 138–142); `_aiforge_user_code` exposed only inside ephemeral `namespace` for `HIDDEN` dynamic stdin test assertions. | Inspected `pyodide.worker.ts:129-142` and verified `ex-p01-02-stdin-summary` dynamic stdin test (`tests/e2e/m3-integration.spec.ts`). |
| **Execution Resource Bounds** | Watchdog timeout (`5000ms` default) + manual **Dừng** (`worker.terminate()` + fresh respawn); stdout/stderr capped at `64 KB / 500 lines` (`capOutputText`). | `tests/integration/m5-integration.test.ts` (fake timer timeout + terminate), `tests/unit/domain-and-security.test.ts` (70KB truncation + `SandboxImportError` translation), and `tests/e2e/m2-vertical-slice.spec.ts` (`while True: pass` Dừng + respawn). |

---

## 2. XSS, Markdown & External Link Sanitization (`src/lib/security/urls.ts`, `src/components/MarkdownLesson.tsx`)

| Attack Surface | Mechanism & Code Verification | Verification Evidence |
|---|---|---|
| **Markdown XSS** | [`MarkdownLesson.tsx`](file:///d:/Code%20Web/StudyAI/src/components/MarkdownLesson.tsx) uses `react-markdown` with `skipHtml` enabled on both `inline` and block renderers, stripping raw `<script>`, `<img onerror>`, `<svg onload>`, and HTML injections. | `tests/unit/domain-and-security.test.ts` (blocks `<script>`, `<img>` raw tags) and `tests/e2e/m2-vertical-slice.spec.ts` (`<img src=x onerror="window.__xss=1"><script>window.__xss=1</script>` stored in notes -> `window.__xss === undefined`). |
| **External & Markdown URL Allowlist** | [`safeExternalUrl`](file:///d:/Code%20Web/StudyAI/src/lib/security/urls.ts#L5-L18) and `safeMarkdownHref` strictly permit `https:` / `http:` (plus single-slash `/path` for Markdown links) and return `null` for `javascript:`, `data:`, `vbscript:`, `file:`, protocol-relative `//`, and malformed URLs. | Applied uniformly in `MarkdownLesson.tsx`, [`src/app/resources/page.tsx`](file:///d:/Code%20Web/StudyAI/src/app/resources/page.tsx#L161-L166), [`src/components/CareerCenterClient.tsx`](file:///d:/Code%20Web/StudyAI/src/components/CareerCenterClient.tsx#L279-L290), and [`src/components/LessonDetailClient.tsx`](file:///d:/Code%20Web/StudyAI/src/components/LessonDetailClient.tsx#L445-L455). Every `target="_blank"` link uses `rel="noopener noreferrer"` (verified in `m5-28-flows.spec.ts`). |
| **DOM Sinks & Secrets Scan** | Python regex audit across `src/**/*.{ts,tsx,css,mjs}` found **`0` `.innerHTML` writes**, **`0` `eval` / `new Function` calls**, **`0` hardcoded secrets/API keys**, and **`1` `dangerouslySetInnerHTML`** (`FOUC_SCRIPT` static literal constant in [`src/app/layout.tsx`](file:///d:/Code%20Web/StudyAI/src/app/layout.tsx#L30-L54) with zero user-controlled interpolation). | Static scan executed against `src/` (`exit 0`). |

---

## 3. Local Storage, JSON Backup & AI Mentor Privacy (`src/lib/storage/backup.ts`, `src/lib/mentor/adapter.ts`)

- **Size & Schema Guardrails:** `importBackupBundle` rejects payloads `> 10 MB` (`MAX_BACKUP_BYTES`), empty strings, invalid JSON syntax, and non-matching Zod schemas (`BackupExportBundleSchema`, `SCHEMA_VERSION = 1`) **before** mutating IndexedDB (`db.transaction('rw', ...)`). Verified in [`storage-backup.test.ts`](file:///d:/Code%20Web/StudyAI/tests/integration/storage-backup.test.ts), [`m5-integration.test.ts`](file:///d:/Code%20Web/StudyAI/tests/integration/m5-integration.test.ts), and `m2-vertical-slice.spec.ts`.
- **Zero-Telemetry & Disabled AI Mentor:** `DEFAULT_AI_MENTOR_CONFIG.enabled === false` (`.env.example`: `AI_FORGE_AI_MENTOR_ENABLED=false`); `requestMentorHint` refuses silently in offline mode and blocks during `examMode: true`. Backup exports contain zero `apiKey`/`secret`/`password`/`token` fields.
- **Local CLI Execution Receipt Integrity (`src/lib/code-runner/localReceipt.ts`, `scripts/verify-exercise/verify.mjs`):** Verifies RFC 6234 SHA-256 code prefixes, matching `exerciseId`, full `testCases` pass counts, and `negativeMutants` verification via deterministic client/CLI HMAC-SHA256 (`AIFORGE-RECEIPT-V1:...`). *Honesty note:* Because AI Forge V2 is a zero-backend local-first web app with public source code, `LOCAL_RECEIPT_HMAC_KEY` acts as a local execution-verification & anti-typo integrity token rather than a remote-server cryptographic secret against source modification.
- **Untrusted Upstream Isolation (`AGENTS.md` Rule 3):** `reference/upstream-aifs/` is excluded from runtime imports and scripts; only parsed static JSON indexes (`public/data/reference/index.json`) are fetched lazily on `/resources`.
