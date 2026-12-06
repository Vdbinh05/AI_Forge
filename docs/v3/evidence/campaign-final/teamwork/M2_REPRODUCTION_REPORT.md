# Milestone 2 Step 1 — Adversarial QA Reproduction & Systemic Probe Report

- **Target**: Live AI Forge V3 app (`http://127.0.0.1:3000`, read-only Playwright Chromium)
- **Viewports**: Desktop (`1440x900`) and Mobile (`390x844`)
- **Agent**: Adversarial QA Tester (`Tester`, `c76144e1-8eea-4ea9-8023-935358d1f432`)
- **Workspace Integrity**: Read-only against `e:\AI_Forge` (no edits to `src/`, `content/`, `projects/`, or `tests/`; no `npm run build`; live server left running).
- **Artifacts Directory**: `%USERPROFILE%\.gemini\antigravity\brain\6f79e726-7e00-4ea6-93db-e1e56f23d610\scratch\tmp_repro\`

---

## Executive Summary

All four reported user-friction bugs (**`USR-P5-01`** through **`USR-P5-04`**) are **100% REPRODUCED** on the live server across both Desktop (`1440x900`) and Mobile (`390x844`).
Additionally, systemic probing across all 125 core lessons, 542 imported reference articles, and 19 application routes uncovered **4 related systemic extensions/bugs** (`M2-SYS-01` through `M2-SYS-04`), while confirming **0 console errors, 0 page errors, 0 HTTP >= 400 responses, and 0 px horizontal overflow** across all 19 tested routes on Desktop and Mobile.

| Bug ID | Status | Scope / Blast Radius |
|---|---|---|
| `USR-P5-01` (`V3-BUG-014`) | **REPRODUCED** | `/learn/lesson-p07-08` Section 1 table (broken on both Desktop & Mobile) |
| `M2-SYS-01` (**NEW**) | **CONFIRMED** | `/learn/lesson-eng-05` Section 1 table (`|` inside `` `|` `` truncates Cell 3 to `` (` ``) |
| `USR-P5-02` (`V3-BUG-015`) | **REPRODUCED** | `/learn/lesson-p01-04` Mode 2 hides `COLD_START`; Mode 3 hides `FILL_BLANK`, leaves `LEARNING · 2/3` after all visible core solved, and variant increments numerator (`Độc lập: 3/3` with 2/3 core; `4/3` with 3/3 core) |
| `M2-SYS-02` (**NEW**) | **CONFIRMED** | Mode 2/3 hides core exercises in **122/125** (Mode 2) and **121/125** (Mode 3) lessons; **12** lessons have variants that can push `Độc lập` numerator above denominator |
| `USR-P5-03` (`V3-BUG-016`) | **REPRODUCED** | Raw Mermaid DSL (`flowchart LR/TD ...`) rendered in `<figure aria-label="Sơ đồ luồng Mermaid"><code>` on `lesson-p09-01`, `p09-03`, `p10-03`, `p11-02`, and `/resources?tab=reference&q=transformer` (vs plain arrow text in Phases 0–8) |
| `M2-SYS-03` (**NEW**) | **CONFIRMED** | Affects **42/125** core lessons (all of `phase-09`, `phase-10`, `phase-11`, `track-a`, `track-b`) AND **213/542** imported reference articles |
| `USR-P5-04` (`V3-BUG-017`) | **REPRODUCED** | `/career` subtitle displays `AI Forge V2`; `Còn thiếu:` links have no text/space separator (DOM `innerText`/`textContent` concatenates e.g. `assess-diag-00assess-p01-mastery...`) and only `6px` (`mr-1.5`) gap with mid-hyphen wrapping |
| `M2-SYS-04` (**NEW**) | **CONFIRMED** | `AI Forge V2` string also leaks visibly on `/learn/lesson-p00-01` (3 times), `/learn/lesson-dsa-09` (1 time), `pyodideHarness.ts` runtime error messages (3 places), `settings/page.tsx` backup filename (`ai-forge-v2-backup-...`), and `curriculum.ts` course title (`AI Forge V2`) |

---

## 1. Detailed Reproduction Findings

### 1.1 `USR-P5-01` — Broken Markdown Table via Unescaped `|` in LaTeX (`/learn/lesson-p07-08`)

- **Tested Viewports**: Desktop (`1440x900`) and Mobile (`390x844`)
- **Screenshot Evidence**: `p5_01_p07_08_desktop.png`, `p5_01_p07_08_mobile.png`
- **Observed DOM (`<table>` in Section 1)**:
  - Header columns (`4`): `["Chỉ số", "Công thức cho 1 truy vấn q", "Ý nghĩa thực tế", "Bẫy triển khai phổ biến"]`
  - Row 1 (`4` cells rendered, shifted & truncated):
    - Cell 0: `HitRate@K`
    - Cell 1: `$\mathbb{I}(` (raw unrendered LaTeX!)
    - Cell 2: `\text{TopK} \cap G_q` (raw unrendered LaTeX!)
    - Cell 3: `> 0)$` (raw unrendered LaTeX!)
    - *Vietnamese text in columns 3 and 4 is completely dropped by `remark-gfm` because the row exceeded 4 pipe-delimited cells.*
  - Row 2 (`4` cells rendered):
    - Cell 0: `Recall@K`
    - Cell 1: `$\frac{`
    - Cell 2: `\text{TopK} \cap G_q`
    - Cell 3: `}{`
  - Row 3 (`4` cells rendered):
    - Cell 0: `AP@K / mAP@K`
    - Cell 1: `$\frac{1}{\min(`
    - Cell 2: `G_q`
    - Cell 3: `, K)} \sum_{i=1}^K P@i \cdot \text{rel}_i$`
- **Root Cause**: In `content/lessons/phase-07/lesson-p07-08.json` (`stepByStepExplanationMarkdownVi`), set-cardinality delimiters `|\text{TopK} \cap G_q|` and `|G_q|` use raw `|` inside a GFM Markdown table. `remark-gfm` splits table cells on unescaped `|` before `remark-math` parses `$...$`. (Using `\lvert ... \rvert` or `\|` inside LaTeX avoids GFM pipe splitting.)

#### Systemic Probe (`M2-SYS-01` — New Finding)
- Scanned all 125 core lessons + 542 imported reference articles for unescaped `|` inside `$...$` or `` `...` `` in Markdown table rows.
- **Core Lessons**: Found **`lesson-eng-05`** (`content/lessons/track-b/lesson-eng-05.json`, `stepByStepExplanationMarkdownVi` line 7):
  - Source row: ``| `probability / likelihood of A **given** B` | $P(A \mid B)$ | Biến cố đứng sau `of` nằm bên trái dấu gạch đứng; điều kiện đã biết đứng sau **`given`** nằm bên phải (`|`). |``
  - **Live DOM on `/learn/lesson-eng-05`** (`p5_01_eng_05_desktop.png`): Cell 3 renders truncated as **`Biến cố đứng sau of nằm bên trái dấu gạch đứng; điều kiện đã biết đứng sau given nằm bên phải (`**` — the `|` inside ``(`|`)`` split the row and dropped the closing `` )` ``!
- **Imported Reference Articles** (`/resources`): Checked `aifs-p11-10-evaluation` and `aifs-p11-11-caching-cost` on live `/resources` — tables with currency `$2` across columns rendered cleanly (0 KaTeX errors) because GFM splits cells before `remark-math` runs.

---

### 1.2 `USR-P5-02` — Mode 2/3 Filtering vs Mastery Denominator & Variant Counter (`lesson-p01-04`)

- **Tested Viewports**: Desktop (`1440x900`) and Mobile (`390x844`)
- **Screenshot Evidence**: `p5_02_p01_04_mode2_guided.png`, `p5_02_p01_04_mode3_stuck_learning_2_of_3.png`, `p5_02_p01_04_mode3_variant_4_of_3.png`
- **Observed Step-by-Step Behavior on `/learn/lesson-p01-04`**:
  1. **`Đầy đủ (Mặc định)`**: Shows 3 core exercises (`L3 · FILL_BLANK`, `L2 · PREDICT_OUTPUT`, `L5 · COLD_START`) + 1 variant (`L2 · PREDICT_OUTPUT`). Sidebar: `Hiện tại: LEARNING · Bài bắt buộc đạt: 0/3 · Độc lập: 0/3`.
  2. **`2. Thực hành có hướng dẫn (L1–L4)`**: Hides `L5 · COLD_START` (`ex-p01-04-coldstart-early-stop`) and hides the variant; only 2 core exercises are visible (`FILL_BLANK`, `PREDICT_OUTPUT`), yet sidebar and mastery rule still demand `0/3` (`Cần giải đạt toàn bộ 3 bài tập bắt buộc`).
  3. **`3. Tự luyện độc lập (Khóa gợi ý đầu)`** (Desktop & Mobile): Hides `L3 · FILL_BLANK` (`ex-p01-04-zip-enumerate`); shows only 2 core exercises (`PREDICT_OUTPUT` + `COLD_START` with hint shield) + 1 variant (`ex-p01-04-variant-predict-zip`).
  4. **Interactive Solve in Mode 3**:
     - Solved `ex-p01-04-predict-range` (`[6, 4, 2] 2`) -> Sidebar: `Hiện tại: LEARNING · Bài bắt buộc đạt: 1/3 · Độc lập: 1/3`.
     - Solved `ex-p01-04-coldstart-early-stop` via Pyodide (`3/3 test case đạt`, `1150 ms`) -> **100% of visible core exercises in Mode 3 are now passed**, yet sidebar remains stuck at **`Hiện tại: LEARNING · Bài bắt buộc đạt: 2/3 · Độc lập: 2/3`** with no visual hint that a 3rd core exercise (`FILL_BLANK`) is hidden by the active mode filter!
     - Solved the visible variant `ex-p01-04-variant-predict-zip` (`1:10|3:20`) -> Sidebar jumps to **`Hiện tại: LEARNING · Bài bắt buộc đạt: 2/3 · Độc lập: 3/3`** (`Độc lập: 3/3` despite `2/3` core passed! And if the user switches back to `Đầy đủ` and solves the remaining `FILL_BLANK` core exercise, `independentSolveExerciseIds` holds 4 IDs over `coreExercises.length = 3`, displaying **`Độc lập: 4/3`**).
- **Root Cause**:
  1. `LessonDetailClient.tsx` (lines 132–151) filters `guidedExercises` and `independentCoreExercises` to subsets of `coreExercises`, hiding required core exercises without informing the user or allowing mode-scoped completion guidance.
  2. `LessonDetailClient.tsx` (line 780) displays `progress?.independentSolveExerciseIds.length ?? 0` over `coreExercises.length`, whereas `mastery.ts` (`computeEffectiveLessonExerciseSets`) stores passed variant IDs inside `independentSolveExerciseIds` too (`corePassedCount` at line 156 filters to `coreExerciseIds`, but `independentSolveExerciseIds` at line 780 does not).

#### Systemic Probe (`M2-SYS-02`)
- Verified live on `lesson-p03-03` and `lesson-p09-01` (both show 2 exercises in `Đầy đủ`, 1 in Mode 2, 1 in Mode 3) and scanned all 125 lessons with exercises:
  - **122 / 125** lessons hide at least 1 required core exercise in **Mode 2 (`guided`)**.
  - **121 / 125** lessons hide at least 1 required core exercise in **Mode 3 (`independent`)**.
  - **12** lessons have variant exercises, all susceptible to `Độc lập` numerator > denominator (`N+1/N` or inflated count before all core exercises are solved).

---

### 1.3 `USR-P5-03` — Raw Mermaid DSL Displayed in Phases 9–11 & `/resources`

- **Screenshot Evidence**: `p5_03_p09_01_mermaid.png`, `p5_03_resources_mermaid.png`
- **Observed DOM**:
  - **Phase 0–8 Comparison**: `lesson-p01-04`, `lesson-p03-03`, and `lesson-p07-08` have `mermaidFigureCount: 0` and `hasFlowchartText: false`. They use readable Unicode arrow notes (`──►`) inside `Sơ đồ tư duy & luồng bộ nhớ / dữ liệu`.
  - **Phases 9–11**: `lesson-p09-01`, `lesson-p09-03`, `lesson-p10-03`, and `lesson-p11-02` all render `1` `<figure aria-label="Sơ đồ luồng Mermaid">` with `<figcaption>Sơ đồ luồng kiến trúc (Mermaid Flow Specification)</figcaption>` and raw `<code>flowchart LR ...</code>` / `<code>flowchart TD ...</code>` text (`hasSvgMermaid: false`).
  - **`/resources?tab=reference&q=transformer`**: Opening `Vision Transformers (ViT)` (and other imported articles) renders the exact same raw `<code>flowchart LR ...</code>` block inside `<figure aria-label="Sơ đồ luồng Mermaid">`.
- **Root Cause**: `src/components/MarkdownLesson.tsx` (lines 112–134) explicitly intercepts `language-mermaid` code blocks and renders raw `<code className="block font-mono text-xs whitespace-pre ...">{children}</code>` with no Mermaid SVG renderer or clean text-flow transformer.

#### Systemic Probe (`M2-SYS-03`)
- Confirmed live on `lesson-dsa-01` (Track A) and `lesson-eng-01` (Track B) — both also render raw `flowchart LR` DSL!
- Full content scan shows raw ```` ```mermaid ```` blocks affect:
  - **42 / 125 core lessons**: `phase-09` (8/8), `phase-10` (6/6), `phase-11` (6/6), `track-a` (10/10), `track-b` (12/12).
  - **213 / 542 imported reference articles** across `content/imported/phases/*.json`.

---

### 1.4 `USR-P5-04` — `/career` `AI Forge V2` Copy & `Còn thiếu:` Badge Spacing

- **Tested Viewports**: Desktop (`1440x900`) and Mobile (`390x844`)
- **Screenshot Evidence**: `p5_04_career_desktop.png`, `p5_04_career_mobile.png`
- **Observed DOM on `/career`**:
  - `document.title`: `"AI Forge — Nền tảng học AI & Thị giác máy tính cá nhân hóa"` (same across all 19 routes from `src/app/layout.tsx`; does not contain `V2` or `V3`).
  - Subtitle `<p>`: `"Mức độ sẵn sàng nghề nghiệp phản ánh bằng chứng học tập và dự án đã xác minh bên trong AI Forge V2 — KHÔNG phải xác suất trúng tuyển hay bảo đảm nhận việc. ..."` (explicit **`AI Forge V2`** string from `src/lib/content/careerTranslations.ts`).
  - `Còn thiếu:` links (`13` requirement rows on Desktop & Mobile):
    - `CareerCenterClient.tsx` (lines 258–269) renders `[...missingAssess.map(<Link className="underline mr-1.5">), ...missingProj.map(<Link className="underline mr-1.5">)]` with **zero whitespace/separator nodes** between sibling `<a>` tags.
    - **DOM `innerText` & `textContent`**: Concatenated with no spaces, e.g. `"Còn thiếu: assess-diag-00assess-p01-masteryassess-p02-masterymini-p01-cli-trackermini-p02-data-cleaner"` (impacts screen readers, copy-paste, and text extraction).
    - **Visual Bounding Rects (`getBoundingClientRect()`)**: On Desktop, horizontal `gapPx` between same-line links is `6px` (`marginRight: 6px` from `mr-1.5`), and long IDs wrap mid-hyphen across lines (e.g. `assess-p02-` / `mastery`) as continuous underlined text rather than discrete pill/badge chips with flex `gap`.

#### Systemic Probe (`M2-SYS-04`)
- Swept all 19 routes and scanned `src/` + `content/` for `AI Forge V2` / `V2` leaks:
  - **Visible UI routes**:
    - `/career`: `AI Forge V2` (`src/lib/content/careerTranslations.ts:2`)
    - `/learn/lesson-p00-01`: **3 visible mentions** of `AI Forge V2` (`content/lessons/phase-00/lesson-p00-01.json`)
    - `/learn/lesson-dsa-09`: **1 visible mention** of `AI Forge V2` (`content/lessons/track-a/lesson-dsa-09.json`)
  - **Runtime / Export / Metadata**:
    - `src/lib/code-runner/pyodideHarness.ts` (lines 37, 217, 223): sandbox error messages say `"trong sandbox trình duyệt của AI Forge V2."`
    - `src/app/settings/page.tsx` (line 85): backup export filename is `ai-forge-v2-backup-YYYY-MM-DD.json`
    - `src/lib/content/curriculum.ts` (lines 190–192): `course-ai-forge-v2` / `titleVi: 'AI Forge V2 — ...'`

---

## 2. Route Sweep Summary (Desktop `1440x900` & Mobile `390x844`)

Checked 19 routes (`/`, `/dashboard`, `/learn`, `/learn/lesson-p01-04`, `/learn/lesson-p07-08`, `/learn/lesson-p09-01`, `/practice`, `/assessments`, `/labs`, `/labs/lab-13-attention`, `/projects`, `/roadmap`, `/career`, `/english`, `/notes`, `/onboarding`, `/playground`, `/resources`, `/settings`):
- **Console errors**: `0` (Desktop), `0` (Mobile)
- **Uncaught `pageerror`**: `0` (Desktop), `0` (Mobile)
- **HTTP >= 400 responses**: `0` (Desktop), `0` (Mobile)
- **Horizontal overflow (`scrollWidth > innerWidth`)**: `0 px` on all 19/19 routes on both `1440x900` and `390x844`.
