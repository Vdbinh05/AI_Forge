# GATE 2 CHALLENGER REPORT — MILESTONE 10 ADVERSARIAL AUDIT

- **Role**: Independent Gate 2 Challenger (`teamwork_challenger`)
- **Workspace**: `e:\AI_Forge` (`codex/ai-forge-workspace-ux` @ `185ee89a8b08ab7ff90cf210303f3a865172f3df` + uncommitted V3 campaign edits)
- **Integrity**: Read-only probes only (`src/**`, `content/**`, `projects/**`, `scripts/**`, existing `tests/**` untouched; live server on port `3000` untouched).
- **Verdict**: **CONCERNS / CONDITIONAL PASS WITH REPRODUCIBLE DEFECTS**
  - **1 new high-signal functional regression** in `NEGATED_MISCONCEPTION_PATTERNS` (`mastery.ts:71-83`: false-negative rejections of valid Vietnamese negative advice on `p02-q4`, `p04-q6`, `p06-q6`), plus **1 `eng-q5` regex/heuristic boundary flaw**, **1 Mermaid subgraph-direction layout defect** (`82/736` imported diagrams), **1 `COMPLETION_MATRIX.json` Gate E status contradiction**, and several documented residual edge cases/test blind spots.
  - None of the probed components break the Gate 1 happy-path checks (`GATE_RESULT.md`), and the critical `_aiforge_user_code` direct-overwrite bug, XSS escaping in `MermaidDiagram`, Mode 2/3 fallbacks, and core/variant UI counters (`<= 3/3`) hold up under direct probing.

---

## 1. Boundary & Adversarial Probe Findings

### A. `normalizeMarkdownTablesWithMath` (`src/lib/markdown/normalizeTables.ts`) & `validate.mjs`
| Probe | Result | Evidence |
|---|---|---|
| Escaped `\$10` before math (`| \$10 | $a | b$ |`) & `\\$a | b$` | **PASS** | `\$10` preserved; `$a | b$` normalized to `$a \vert  b$`. |
| Inline code with `$` (`| `$` | $a | b$ |`) & double backticks | **PASS** | Inline code span consumed before `$` scan; `$a | b$` normalized cleanly. |
| Currency without space (`| $10|$20 | ok |`) | **PASS** | `changed=false`; untouched. |
| **Two unclosed `$$` across cells** (`| $$x | $$y |`) or **unclosed `$x` + `$y$` at pipe** (`| $x|$y$ | z |`) | **CORRUPTED** | Pairs across the column separator `|`, emitting `| $$x \vert  $$y |` and `| $x\vert $y$ | z |` (breaks table columns). |
| **GFM tables without outer pipes** (`Metric | Formula\n---|---\nNorm | $|x|$`) | **SKIPPED (`changed=false`)** | Line 196 regex `/^\s*\|.*\|\s*$/` skips outer-pipe-less GFM tables; `<MarkdownLesson />` renders `<td>Norm</td><td>$</td><td>x</td>` (broken cell split). `validate.mjs:209` has the same blind spot. *(Content scan across all `125` lessons found `0` outer-pipe-less tables with `$` or `` ` ``.)* |
| **Multi-line `$$...$$` containing outer-pipe `$` row** (`$$\n| $x | y$ |\n$$`) | **FALSE REWRITE** | `normalizeTables.ts` tracks `` ``` `` / `~~~` fences but not multi-line `$$` blocks, rewriting `|` inside `$$`. |

### B. `parseMermaidFlowchart` / `layoutMermaidFlowchart` / `MermaidDiagram.tsx`
| Probe | Result | Evidence |
|---|---|---|
| Cyclic graphs (`A --> A`, `A --> B --> A`, `A --> B --> C --> A`), disconnected nodes, empty/multiline-`%%{init}%%` | **PASS** | DFS back-edge breaking produces finite non-NaN layouts (`240x205`, `240x198`, `536x195`, `460x120`); degenerate inputs return `null` and fall back to DSL `<pre><code>`. `42/42` lesson Mermaid blocks and `736/790` imported blocks parse (`54` non-flowcharts: `42` `sequenceDiagram`, `8` `stateDiagram-v2`, `2` `classDiagram`, `2` `timeline`). |
| XSS payload in node & edge labels (`<script>alert(1)</script><br/><img src=x onerror=alert(2)>`) | **SAFE (PASS)** | `renderToStaticMarkup(<MermaidDiagram />)` emits `&lt;script&gt;alert(1)&lt;/script&gt;` and zero raw `<script>` or `<img>` elements. |
| **Subgraph `direction TB` inside `flowchart LR`** (`mermaidFlowchart.ts:395-400, 493-835`) | **DEFECT (IGNORED)** | `parseMermaidFlowchart` records `sg.direction = 'TB'`, **but `layoutMermaidFlowchart` never reads `sg.direction`** — nodes stay horizontal (`A: {x:32, y:85}`, `B: {x:212, y:85}`). Affects **`0/42` core lessons**, but **`82/736` (`11.1%`) parsed imported reference diagrams** (`content/imported/phases/*.json`). |
| **Circle `((...))` with inner parens** (`A((f(x)))`) & **nested subgraphs** | **DEFECT** | `findMatchingDelim` (`mermaidFlowchart.ts:159-170`) terminates `((` on the first `))` inside `)))`, truncating label to `"f(x"`; nested subgraphs drop outer subgraphs lacking direct nodes (`line 461`). |

### C. `LessonDetailClient.tsx` / `mastery.ts` (`Mode 2/3`, `variantOfExerciseId`, `eng-q5`, `NEGATED_MISCONCEPTION_PATTERNS`)
| Probe | Result | Evidence |
|---|---|---|
| **NEW BUG: `NEGATED_MISCONCEPTION_PATTERNS` false-negative rejections** (`mastery.ts:71-83`) | **FAIL (REPRODUCIBLE)** | Added regexes lack negative-prefix lookbehinds (`không nên`, `tránh`), causing `validateRubricSelfReview` to **reject valid Vietnamese answers (`false`)**:<br>- `p02-q4`: `"Vì không nên tính mean/std trên toàn bộ dữ liệu rồi mới split, phải chia train/val/test trước để tránh data leakage và kết quả lạc quan giả tạo."` -> `false`<br>- `p04-q6`: `"Vì cần tránh lỗi fit StandardScaler trên toàn bộ X rồi mới chia train_test_split gây data leakage, kết hợp Precision/Recall khi lớp lệch."` -> `false`<br>- `p06-q6`: `"Vì khi suy luận không nên gọi model.train() và không nên bật augmentation trên tập val, mà phải bật model.eval() với torch.inference_mode()."` -> `false`<br>- `p06-q6`: `"Vì khi eval không nên bật augmentation cho tập validation và phải dùng model.eval() cùng torch.inference_mode()."` -> `false` |
| **`eng-q5` boundary defects** (`mastery.ts:182-209`) | **MIXED (EDGE BUGS)** | - `"92.1% overall"` and `"8GB VRAM ... accuracy: 0.91"` now pass.<br>- **False negatives** (when constraint lacks a number+unit): `"Because memory bottleneck caused OOM, quantized model achieved F1: 0.88 on test."` -> **`false`** (`:` missing from `(?:of|=|to|by|at|under|below)?`); `"2.5×"` (Unicode `×`) -> **`false`**.<br>- **False positive**: `"Because our laptop had an 8 GB VRAM constraint, we switched to fp16 mixed precision."` (zero quantified result) -> **`true`** (`8 GB` in constraint satisfies `hasQuantifiedResult`). Keyword-stuffed nonsense (`"Because alpha beta gamma delta epsilon vram memory bottleneck achieved 5.4 gb."`) still returns **`true`**. |
| **`variantOfExerciseId` solved BEFORE core attempted** (`mastery.ts:389-403`) | **LOOPHOLE** | Solving only `ex-p01-04-variant-predict-zip` with **0 attempts** on `ex-p01-04-predict-range` marks `ex-p01-04-predict-range` as `passed` AND `independentPassed` (`corePassedCount: 1, coreIndependentCount: 1, variantIndependentCount: 1`), letting a learner bypass the unattempted core exercise via its variant. |
| Mode 2/3 fallbacks & core/variant counters | **PASS** | `mode2Fallback=0`, `mode3Fallback=0` across all `125` lessons; `summarizeLessonExerciseCounts` keeps `coreIndependentCount <= coreTotal`. |

### D. `pyodideHarness.ts` / `verify.mjs` & `projects/research-extension`
| Probe | Result | Evidence |
|---|---|---|
| Direct `_aiforge_user_code = ...` overwrite (`pyodideHarness.ts:248-250`, `verify.mjs:79-82`) | **FIXED (BLOCKED)** | Reassigning `_aiforge_user_code` in `user_code` fails (`ex-p05-05` fails `tc-2`/`tc-3`; `verify.mjs` on `ex-p01-02-stdin-summary` exits `2`: `AssertionError: Hardcode thất bại với stdin mới`). |
| Python 3.13 `sys._getframe(1).f_locals` escape & `ast.parse` / Chameleon `__eq__=True` | **RESIDUAL SANDBOX LIMIT** | Under Python 3.13 PEP 667, `sys._getframe(1).f_locals["_aiforge_immutable_user_code"] = ...` in `cheat_frame.py` still passed `verify.mjs` for `ex-p01-02-stdin-summary` (`EXIT=0`, minted `AIFORGE-RECEIPT-V1:...`). Chameleon `__eq__=True` (`71/219`) and `18` 2-test guard-only exercises remain open as documented in `FINAL_ACADEMIC_VERDICT.md`. |
| `run_ablation.py` boundaries (`[]`, `[0,0,0]`, `[1e-13,-1e-13]`, `seeds=[7,21]`) | **PASS (WITH ZERO-VAR LIMIT)** | `seeds < 3` raises `ValueError`; empty/zero/sub-epsilon inputs return safe defaults (`scale=1.0`); 4 arms + `2.4`/`2.0` compression + `methodology_note` emit cleanly, while `std=0.0` and `quantization_effect=0.0` persist on default `3x8x8` data. |

---

## 2. Test Suite Weaknesses & Docs Contradictions

1. **`tests/unit/usr-p5-regressions.test.ts`**:
   - Line 121 asserts `gLR!.subgraphs[0]!.direction === 'TB'` on the parsed graph **without asserting that `layoutLR` arranges `SG1` top-to-bottom** — masking the `sg.direction` layout bug.
   - Lacks `<MermaidDiagram />` React/XSS rendering tests, outer-pipe-less GFM table / unclosed `$$` tests, and `LessonDetailClient` / `ExerciseCard` Mode 2/3 state-transition unit tests.
2. **`tests/e2e/usr-p5-ui.spec.ts`**:
   - `USR-P5-02` checks mobile `390x844` overflow only at the end (`lines 285-289`), without testing Mode 2/3 button/banner interactions on mobile or testing the `hasVariantExercise === false` message on any of the `113` variant-less lessons.
   - `USR-P5-03` tests only `3/42` lesson Mermaid blocks (`p09-01`, `p10-03`, `p11-02`).
3. **`projects/research-extension/tests/test_research_tools.py`**:
   - Passes `4/4` on `reference` (`0.257s`) and fails `3/4` on `starter`, **but never tests** `len(seeds) < 3` (`ValueError`), `quantize_symmetric_int8([])` / `[0.0]`, `effective_compression_with_scale_x`, `effective_compression_with_scale_and_bias_x`, or `methodology_note`.
4. **`scripts/validate-content/audit-71-minor-fixes.mjs`**:
   - Filters `verdict === 'APPROVED_WITH_MINOR_FIXES'` (`65` lessons) rather than the original `71` (excluding the `6` upgraded `APPROVED` lessons from ongoing discrepancy checks despite the filename/header claiming `all 71`).
5. **Contradiction in `docs/v3/COMPLETION_MATRIX.json` vs `FINAL_ACADEMIC_VERDICT.md` / `PROFESSOR_FINAL_EXAM.md`**:
   - `COMPLETION_MATRIX.json:44` already marks `"Gate E: Handoff Integrity & Git Safety"` as `"VERIFIED"`, whereas `COMPLETION_MATRIX.json:74` of the same file marks `docs/v3/FINAL_REPORT.md` as `"PENDING_M10_SYNC"`, and both `FINAL_ACADEMIC_VERDICT.md:53` and `PROFESSOR_FINAL_EXAM.md:435` classify **Gate E = `PARTIAL`** pending M10 `FINAL_INDEPENDENT_AUDIT.md` and final document sync.
   - Minor factual precision note: `PROFESSOR_FINAL_EXAM.md:442` summarizes Mermaid coverage as `"42+213 sơ đồ SVG Mermaid"`, whereas `content/imported/phases/*.json` actually contains **`790` Mermaid blocks (`736` SVG flowcharts + `54` DSL fallbacks)** across imported items (`42` in core lessons).