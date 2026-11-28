# AI Forge V2 — Milestone 5 Accessibility & Performance / Lazy-Loading Audit (Sections 5.9–5.10)

- **Auditor:** `tester` (Independent Verifier)
- **Target Build:** Production Turbopack build (`npm run build`, Next.js `16.4.6`)
- **Overall Verdict:** **PASS (`0` accessibility errors, max static client chunk `420.9 KB < 500 KB`, `0` eager Pyodide/reference fetches on `/dashboard`)**

---

## 1. Accessibility Audit (WCAG Semantics, Keyboard, Modals & Motion — Section 5.9)

| Audit Area | Observed Implementation & Static Checks | Runtime Chromium Evidence |
|---|---|---|
| **Document Language & Landmarks** | `<html lang="vi">` in [`layout.tsx`](file:///d:/Code%20Web/StudyAI/src/app/layout.tsx#L48); [`AppShell.tsx`](file:///d:/Code%20Web/StudyAI/src/components/AppShell.tsx#L144-L315) renders `<header>`, `<nav aria-label="Điều hướng chính">`, and `<main id="main-content" tabIndex={-1}>` across all routes. All 20 `page.tsx` routes either render inline `<h1>` (`10`), delegate to a client hub with `<h1>` (`9`), or redirect `/` -> `/dashboard`. | Verified `<main>` and `<h1>` visibility across all 14 routes + dynamic detail routes in Playwright (`m2`, `m3`, `m4`, `m5-28-flows`). |
| **Skip Link & Keyboard Navigation** | `.skip-link` (`"Bỏ qua thanh điều hướng"` -> `#main-content`) defined in `AppShell.tsx:144` & `globals.css:129-145`; `:focus-visible` draws `2px solid var(--accent)` outline (`globals.css:124-127`). Zero clickable `<div>`/`<span>` handlers across `src/**/*.tsx` (`0` hits). | `m5-28-flows.spec.ts` verifies `#main-content` skip link attribute, visibility, and `Escape` dismissal of `<dialog>`. |
| **Native `<dialog>` Modals & Labels** | All `6` modal overlays in `src/` (mobile nav drawer, L6 reveal warning, Project Studio reference reveal warning, settings reset confirm) use native `<dialog>` with `overscroll-behavior: contain` and `aria-label`/`aria-labelledby`. Summary textarea in `EnglishHubClient.tsx`, inputs, selects, and searchbox carry explicit `<label>` or `aria-label`. `0` `<img>` tags without `alt`. | Verified native `<dialog[open]>` lifecycle on mobile drawer (`390x844`), L6 confirm, Project Studio Reference reveal, and Settings reset (`m2`, `m4`, `m5-28-flows`). |
| **Accessible SVG Visuals & Typography** | All `15/15` interactive lab charts in [`LabVisualizerSvg.tsx`](file:///d:/Code%20Web/StudyAI/src/components/LabVisualizerSvg.tsx) declare `role="img"` and descriptive Vietnamese `aria-label`. Numeric telemetry (`420m`, percentages, MSE/IoU/Dice) consistently uses `.tabular-nums`. | Verified all 15 `/labs/lab-01..15` pages render `main svg[role="img"]` in `m4-studio-labs-career.spec.ts`. |
| **Themes, Reduced Motion & Contrast** | [`globals.css`](file:///d:/Code%20Web/StudyAI/src/app/globals.css#L4-L81) defines paired `light-dark()` tokens (`#0f172a`/`#f8fafc` primary text on `#ffffff`/`#111827` surface) with `@supports not` fallback and `FOUC_SCRIPT`; `@layer components` preserves `.lg:hidden` (`UX-M2-03`); `@media (prefers-reduced-motion: reduce)` (`lines 325-334`) and `@media (forced-colors: active)` (`lines 336-347`) present. | Light/Dark switching verified without transition flash or desktop hamburger regression (`m2`, `m3`); mobile `390x844` has `scrollWidth <= clientWidth` (`0` horizontal overflow on `/dashboard` and `/english` post `UX-M5-01`). |
| **Post-`USER_REVIEW_01` & M6 Cycle 1 A11y Polish (`UX-M5-01..04`, `AUD-02..04`)** | `EnglishHubClient.tsx` constrains Track B `<select>` (`w-full max-w-full min-w-0`) & strips duplicate `"Tuần X:"`; `ProjectStudioClient.tsx` maps hardware/dataset JSON keys, validates `#proj-verify-<id>` with `role="alert"` errors; `AssessmentRunnerClient.tsx` places `RUBRIC_SELF_REVIEW` checklist in collapsible `<details>` & renders `CODE_DEBUG` hard-gate `role="alert"`; `CodePlaygroundPanel.tsx` exposes `#local-receipt-<id>` with `role="status"` feedback; `RuntimeNotice.tsx` renders inline Markdown (`<code>.venv</code>`). | Regression-tested in [`m5-28-flows.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m5-28-flows.spec.ts) and [`m6-aud-remediation.spec.ts`](file:///d:/Code%20Web/StudyAI/tests/e2e/m6-aud-remediation.spec.ts) (`10/10` E2E PASS, `0` console/page errors). |

---

## 2. Performance & Lazy-Loading Audit (Section 5.10)

| Check / Asset | Measured Value / Behavior | Budget / Requirement | Status |
|---|---|---|---|
| **Largest Static Client JS Chunk** | `1eqdgvdclsx_9.js` = **`431,017` bytes (`420.9 KB`)** (next largest: `26rzkms-yfbc7.js` = `242,505` B, `0hztniv_ldvvz.js` = `229,288` B) measured inside `.next/static/chunks/` after `npm run build` | `< 500 KB` (`512,000` bytes); enforced automatically in [`scripts/verify-all.mjs`](file:///d:/Code%20Web/StudyAI/scripts/verify-all.mjs#L133-L207) | **PASS** |
| **Dashboard Eager-Load Guard (`/pyodide/`)** | `0` network requests to `/pyodide/*` when visiting `/dashboard` (`waitUntil: 'networkidle'`) | Pyodide WASM must stay lazy until coding practice/playground/CODE_DEBUG | **PASS** |
| **Dashboard Eager-Load Guard (`/data/reference/`)** | `0` network requests to `/data/reference/*` on `/dashboard`; fetched on demand only when opening *"Thư viện tham khảo gốc"* on `/resources` | 542-lesson English archive must not inflate initial bundle or eager requests | **PASS** |
| **Monaco Editor Split** | Loaded solely via `dynamic(() => import('@monaco-editor/react')..., { ssr: false })` in [`CodePlaygroundPanel.tsx`](file:///d:/Code%20Web/StudyAI/src/components/CodePlaygroundPanel.tsx#L21) | Lazy client-only load (not bundled on dashboard/roadmap/learn overview) | **PASS** |
| **Runtime Output & Timeout Safety** | Worker output capped at `64 KB / 500 lines`, infinite loops aborted at `5s` / manual Stop, `LOCAL_RTX4060_GPU` & `LOCAL_WSL2_DOCKER` workloads routed cleanly to local PowerShell `.venv` | Safe on Windows 11 laptop (`16 GB RAM`, `8 GB VRAM`) | **PASS** |
