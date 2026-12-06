import { test, expect } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:3000';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

test.describe('Swarm Adversarial E2E Retest Suite (Desktop 1440x900 & Mobile 390x844)', () => {
  for (const vp of VIEWPORTS) {
    test(`[${vp.name}] 1. lesson-p07-08 table column readability & lesson-eng-05 clean inline code without raw '**'`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1A. /learn/lesson-p07-08 table readability, column widths & inner scroll
      await page.goto(`${BASE}/learn/lesson-p07-08`, { waitUntil: 'networkidle' });
      const p07ScrollWrap = page.locator('#lesson-section-explanation .table-scroll-container').first();
      const p07Table = p07ScrollWrap.locator('table').first();
      await expect(p07Table).toBeVisible();

      const p07Audit = await p07ScrollWrap.evaluate((wrap) => {
        const table = wrap.querySelector('table')!;
        const thRects = Array.from(table.querySelectorAll('thead th')).map((th) =>
          Math.round(th.getBoundingClientRect().width),
        );
        const firstRowTdRects = Array.from(
          table.querySelectorAll('tbody tr:first-child td'),
        ).map((td) => Math.round(td.getBoundingClientRect().width));

        const style = window.getComputedStyle(wrap);
        const initialOverflowPx = document.documentElement.scrollWidth - window.innerWidth;

        // Exercise inner horizontal scroll when table exceeds wrapper width
        wrap.scrollLeft = 140;
        const scrolledLeft = wrap.scrollLeft;
        const postScrollOverflowPx = document.documentElement.scrollWidth - window.innerWidth;
        wrap.scrollLeft = 0;

        return {
          thRects,
          firstRowTdRects,
          overflowX: style.overflowX,
          wrapClientWidth: wrap.clientWidth,
          wrapScrollWidth: wrap.scrollWidth,
          scrolledLeft,
          initialOverflowPx,
          postScrollOverflowPx,
          katexErrors: table.querySelectorAll('.katex-error').length,
        };
      });

      expect(p07Audit.thRects).toHaveLength(4);
      expect(p07Audit.firstRowTdRects).toHaveLength(4);
      expect(p07Audit.katexErrors).toBe(0);
      expect(p07Audit.initialOverflowPx).toBe(0);
      expect(p07Audit.postScrollOverflowPx).toBe(0);
      expect(p07Audit.overflowX).toBe('auto');

      // Column 1 >= 105px; explanatory columns 2, 3, 4 >= 145px (never crushed to 62px on mobile)
      expect(p07Audit.thRects[0]!).toBeGreaterThanOrEqual(105);
      expect(p07Audit.thRects[1]!).toBeGreaterThanOrEqual(145);
      expect(p07Audit.thRects[2]!).toBeGreaterThanOrEqual(145);
      expect(p07Audit.thRects[3]!).toBeGreaterThanOrEqual(145);
      expect(p07Audit.firstRowTdRects[2]!).toBeGreaterThanOrEqual(145);

      if (vp.name === 'mobile') {
        expect(p07Audit.wrapScrollWidth).toBeGreaterThan(p07Audit.wrapClientWidth);
        expect(p07Audit.scrolledLeft).toBeGreaterThan(0);
      }

      // 1B. /learn/lesson-eng-05 inline code without raw '**' + accented Mermaid node
      await page.goto(`${BASE}/learn/lesson-eng-05`, { waitUntil: 'networkidle' });
      const engTable = page.locator('#lesson-section-explanation table').first();
      await expect(engTable).toBeVisible();

      const engAudit = await engTable.evaluate((table) => {
        const codeSpans = Array.from(table.querySelectorAll('code')).map((c) => c.textContent ?? '');
        const col1Cells = Array.from(table.querySelectorAll('tbody tr')).map((tr) => {
          const td = tr.querySelectorAll('td')[0]!;
          return {
            text: (td.textContent ?? '').trim(),
            strongs: Array.from(td.querySelectorAll('strong')).map((s) => (s.textContent ?? '').trim()),
          };
        });
        return {
          codeSpans,
          col1Cells,
          overflowPx: document.documentElement.scrollWidth - window.innerWidth,
        };
      });

      expect(engAudit.overflowPx).toBe(0);
      expect(engAudit.codeSpans.length).toBeGreaterThanOrEqual(10);
      for (const codeText of engAudit.codeSpans) {
        expect(codeText).not.toContain('**');
      }
      expect(engAudit.col1Cells).toHaveLength(5);
      const expectedPreps = ['given', 'with respect to', 'onto', 'subject to', 'up to'];
      expectedPreps.forEach((prep, idx) => {
        expect(engAudit.col1Cells[idx]!.text).not.toContain('**');
        expect(engAudit.col1Cells[idx]!.strongs).toContain(prep);
      });

      const engDiagram = page.locator('figure[aria-label="Sơ đồ luồng kiến trúc"] svg[role="img"]').first();
      await expect(engDiagram).toBeVisible();
      await expect(engDiagram).toContainText('Mệnh đề Toán AI tiếng Anh');

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test(`[${vp.name}] 2. Mermaid SVG preserves Vietnamese diacritics without clipping or node-edge collisions`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });

      const lessonChecks: Array<{
        route: string;
        expectedSubstrings: string[];
        expectScrollHint: boolean;
      }> = [
        {
          route: '/learn/lesson-dsa-01',
          expectedSubstrings: [
            'Bài toán N >= 10^4 phần tử',
            '~10^8+ phép toán',
            'Hoàn thành trong vài mili-giây',
          ],
          expectScrollHint: true,
        },
        {
          route: '/learn/lesson-p09-01',
          expectedSubstrings: [
            'Query Q (T_q, d_k)',
            'swapaxes(-2, -1)',
            'Chia sqrt(d_k) -> Var = 1',
          ],
          expectScrollHint: true,
        },
        {
          route: '/learn/lesson-p10-03',
          expectedSubstrings: [
            'Đúng (cả 2 cùng rỗng)',
            'Sai (có ít nhất 1 pixel dương)',
            'Tách viền 1px',
          ],
          expectScrollHint: true,
        },
      ];

      for (const check of lessonChecks) {
        await page.goto(`${BASE}${check.route}`, { waitUntil: 'networkidle' });
        const figure = page.locator('figure[aria-label="Sơ đồ luồng kiến trúc"]').first();
        await expect(figure).toBeVisible();

        if (check.expectScrollHint) {
          await expect(figure).toContainText('↔ Kéo ngang để xem trọn sơ đồ →');
        }

        const svg = figure.locator('svg[role="img"]').first();
        await expect(svg).toBeVisible();

        const svgJoinedText = await svg.evaluate((svgEl) =>
          Array.from(svgEl.querySelectorAll('text'))
            .map((t) => {
              const tspans = Array.from(t.querySelectorAll('tspan'));
              return tspans.length > 0
                ? tspans.map((s) => (s.textContent ?? '').trim()).join(' ')
                : (t.textContent ?? '').trim();
            })
            .join(' | '),
        );
        for (const sub of check.expectedSubstrings) {
          expect(svgJoinedText).toContain(sub);
        }

        const svgGeometry = await svg.evaluate((svgEl) => {
          const viewBoxParts = (svgEl.getAttribute('viewBox') ?? '0 0 0 0')
            .split(/\s+/)
            .map(Number);
          const vbWidth = viewBoxParts[2] ?? 0;
          const vbHeight = viewBoxParts[3] ?? 0;

          const clippedTexts: string[] = [];
          const allTexts = Array.from(svgEl.querySelectorAll('text'));
          for (const t of allTexts) {
            const b = (t as SVGTextElement).getBBox();
            if (b.x < -2 || b.y < -2 || b.x + b.width > vbWidth + 2 || b.y + b.height > vbHeight + 2) {
              clippedTexts.push(t.textContent ?? '');
            }
          }

          // Collect node shapes vs edge-label background rects
          const topGroups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
          const nodeRects: Array<{ x: number; y: number; width: number; height: number }> = [];
          const edgeLabelRects: Array<{
            label: string;
            x: number;
            y: number;
            width: number;
            height: number;
          }> = [];

          for (const g of topGroups) {
            const hasPath = g.querySelector(':scope > path') !== null;
            if (hasPath) {
              const labelGroup = g.querySelector(':scope > g');
              const rect = labelGroup?.querySelector('rect');
              const txt = labelGroup?.querySelector('text');
              if (rect) {
                const b = (rect as SVGGraphicsElement).getBBox();
                edgeLabelRects.push({
                  label: txt?.textContent ?? '',
                  x: b.x,
                  y: b.y,
                  width: b.width,
                  height: b.height,
                });
              }
            } else {
              const shape = g.querySelector(':scope > rect, :scope > polygon, :scope > circle');
              if (shape && shape.getAttribute('stroke-dasharray') !== '5 3') {
                const b = (shape as SVGGraphicsElement).getBBox();
                nodeRects.push({ x: b.x, y: b.y, width: b.width, height: b.height });
              }
            }
          }

          const collisions: string[] = [];
          for (const elr of edgeLabelRects) {
            for (const nr of nodeRects) {
              const overlapX = elr.x < nr.x + nr.width - 0.5 && elr.x + elr.width > nr.x + 0.5;
              const overlapY = elr.y < nr.y + nr.height - 0.5 && elr.y + elr.height > nr.y + 0.5;
              if (overlapX && overlapY) {
                collisions.push(elr.label);
              }
            }
          }

          return {
            hasTitle: Boolean(svgEl.querySelector('title')?.textContent?.trim()),
            clippedTexts,
            collisions,
            overflowPx: document.documentElement.scrollWidth - window.innerWidth,
          };
        });

        expect(svgGeometry.hasTitle).toBe(true);
        expect(svgGeometry.clippedTexts, `Clipped SVG text on ${check.route}`).toEqual([]);
        expect(svgGeometry.collisions, `Edge-node collisions on ${check.route}`).toEqual([]);
        expect(svgGeometry.overflowPx, `Overflow on ${check.route}`).toBe(0);
      }

      // Also verify /resources English ViT diagram stays intact and uncorrupted
      await page.goto(`${BASE}/resources?tab=reference&q=transformer`, { waitUntil: 'networkidle' });
      const vitBtn = page.locator('button', { hasText: 'Vision Transformers (ViT)' }).first();
      await expect(vitBtn).toBeVisible({ timeout: 20_000 });
      await vitBtn.click();

      const refFigure = page.locator('figure[aria-label="Sơ đồ luồng kiến trúc"]').first();
      await expect(refFigure).toBeVisible();
      await expect(refFigure.locator('svg[role="img"]')).toBeVisible();
      const refOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(refOverflow).toBe(0);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test(`[${vp.name}] 3. L4/L5 hint headers without raw backticks & clear hasRevealedExplanation UX when hasVariantExercise === false`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE}/learn/lesson-p05-05`, { waitUntil: 'networkidle' });

      const practiceSection = page.locator('#lesson-section-practice');
      await expect(practiceSection).toBeVisible();

      // Verify L4 & L5 headings contain zero raw backticks while rendering <code> tags
      const headingAudit = await practiceSection.evaluate((sec) => {
        const headings = Array.from(sec.querySelectorAll('h2, h3')).map((h) => ({
          text: h.textContent ?? '',
          codeCount: h.querySelectorAll('code').length,
        }));
        const ariaLabels = Array.from(sec.querySelectorAll('[aria-label]')).map(
          (el) => el.getAttribute('aria-label') ?? '',
        );
        return { headings, ariaLabels };
      });

      for (const h of headingAudit.headings) {
        expect(h.text).not.toContain('`');
      }
      for (const aria of headingAudit.ariaLabels) {
        expect(aria).not.toContain('`');
      }
      expect(
        headingAudit.headings.some(
          (h) => h.text.includes('optimizer.step()') && h.codeCount >= 2,
        ),
      ).toBe(true);
      expect(
        headingAudit.headings.some(
          (h) => h.text.includes('AdamW') && h.text.includes('CosineAnnealingLR') && h.codeCount >= 2,
        ),
      ).toBe(true);

      // Mode 2 hidden-exercise banner must also render titleVi without raw backticks
      await page.getByRole('button', { name: /2\. Thực hành có hướng dẫn/ }).first().click();
      const hiddenBanner = practiceSection.locator('[role="status"]').first();
      await expect(hiddenBanner).toBeVisible();
      const bannerText = await hiddenBanner.innerText();
      expect(bannerText).not.toContain('`');
      expect(bannerText).toContain('AdamW');
      await hiddenBanner.getByRole('button', { name: 'Về Chế độ Đầy đủ' }).click();

      // Reveal L1 -> L5 hints on L5 COLD_START and verify clean headers & <pre><code> L5
      const l5Card = practiceSection.locator('article').filter({ hasText: 'COLD_START' }).first();
      for (let level = 1; level <= 5; level += 1) {
        await l5Card.getByRole('button', { name: new RegExp(`Mở gợi ý cấp L${level}`) }).click();
      }

      const l5HintAudit = await l5Card.evaluate((card) => {
        const hintBoxes = Array.from(card.querySelectorAll('.surface-subtle'));
        const headers = hintBoxes.map(
          (box) => box.querySelector('.font-semibold')?.textContent ?? '',
        );
        const l5PreCode = card.querySelectorAll('.surface-subtle pre code').length;
        const emInCode = card.querySelectorAll('.surface-subtle pre code em').length;
        return { headers, l5PreCode, emInCode };
      });
      expect(l5HintAudit.headers.length).toBeGreaterThanOrEqual(5);
      for (const hdr of l5HintAudit.headers) {
        expect(hdr).not.toContain('`');
      }
      expect(l5HintAudit.l5PreCode).toBeGreaterThanOrEqual(1);
      expect(l5HintAudit.emInCode).toBe(0);

      // Verify hasRevealedExplanation UX on variant-less lesson-p05-05 MCQ
      const mcqCard = practiceSection.locator('article').filter({ hasText: 'MCQ' }).first();
      await mcqCard
        .locator('[role="radiogroup"] label')
        .filter({ hasText: 'lr = 0.5' })
        .first()
        .click();
      await mcqCard.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();

      const revealBtn = mcqCard.getByRole('button', { name: /Xem giải thích & đáp án/i });
      await expect(revealBtn).toBeVisible();
      await expect(revealBtn).toContainText(
        'sẽ khóa điểm tự giải độc lập & MASTERED vì bài chưa có biến thể',
      );
      await revealBtn.click();

      await mcqCard
        .locator('[role="radiogroup"] label')
        .filter({ hasText: 'AdamW tách Weight Decay độc lập' })
        .first()
        .click();
      await mcqCard.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();

      const mcqStatus = mcqCard.locator('[role="status"]');
      await expect(mcqStatus).toContainText(
        'Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập',
      );
      await expect(mcqStatus).toContainText(
        'bài học này chưa có bài biến thể khôi phục nên trạng thái MASTERED sẽ bị khóa tới khi có biến thể hoặc đặt lại tiến độ',
      );

      const overflowPx = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflowPx).toBe(0);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test(`[${vp.name}] 4. /projects/proj-research-ext Tab 1 clean Vietnamese labels, 2x2 matrix & sanitized Tab 3 todos`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE}/projects/proj-research-ext`, { waitUntil: 'networkidle' });

      const tab1Text = await page.locator('main').innerText();
      const rawJsonKeys = [
        'titleEn:',
        'researchQuestionVi:',
        'literatureBackgroundVi:',
        'hypothesisVi:',
        'datasetVi:',
        'baselinesVi:',
        'experimentalDesignVi:',
        'metricsVi:',
        'resourceEstimateVi:',
        'confoundersVi:',
        'reproducibilityVi:',
        'limitationsVi:',
        'realResearchVsRunningLoraVi:',
      ];
      for (const key of rawJsonKeys) {
        expect(tab1Text).not.toContain(key);
      }

      const expectedLabels = [
        'Câu hỏi nghiên cứu (RQ):',
        'Cơ sở tài liệu & Bài báo nền tảng:',
        'Giả thuyết khoa học (có thể bác bỏ):',
        'Tập dữ liệu & Phân chia chống rò rỉ:',
        'Các mô hình đối chứng (Baselines):',
        'Thiết kế thực nghiệm & Ablation:',
        'Thước đo đánh giá & Độ bất định:',
        'Ước tính tài nguyên (RTX 4060 8GB / RAM):',
        'Biến nhiễu cần kiểm soát (Confounders):',
        'Quy trình tái lập kết quả:',
        'Giới hạn phạm vi nghiên cứu:',
        'Điểm khác biệt của nghiên cứu thật:',
      ];
      for (const label of expectedLabels) {
        expect(tab1Text).toContain(label);
      }

      const matrixRegion = page.getByRole('region', {
        name: 'Ma trận thực nghiệm giai thừa 2x2',
      });
      await expect(matrixRegion).toBeVisible();
      await expect(matrixRegion).toContainText('global_pool_fp32_shortcut_prone');
      await expect(matrixRegion).toContainText('global_pool_int8_quant');
      await expect(matrixRegion).toContainText('spatial_focus_l2norm_fp32');
      await expect(matrixRegion).toContainText('spatial_focus_l2norm_int8_quant');

      const tab1Overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(tab1Overflow).toBe(0);

      // Tab 3: Starter vs Reference — verify form-feed sanitized factorial_2x2
      await page.getByRole('tab', { name: /Starter vs Reference/i }).click();
      const tab3Text = await page.locator('main').innerText();
      expect(tab3Text).toContain('factorial_2x2');
      expect(tab3Text).not.toContain('\\factorial_2x2');
      expect(tab3Text).not.toMatch(/[^f]actorial_2x2/);

      const tab3Overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(tab3Overflow).toBe(0);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  }

  test('5A. Live Pyodide E2E: strengthened tc-3 catches boundary bypasses and passes reference code (p02-03, p03-01, p03-08)', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });

    const cases = [
      {
        route: '/learn/lesson-p02-03',
        cardFilter: 'Tự viết hàm trích xuất bảng phiên bản ghim cứng',
        bypassMutant: [
          'def parse_pinned_requirements(text: str) -> dict[str, str]:',
          '    for raw in text.splitlines():',
          '        clean = raw.split("#", 1)[0].strip()',
          '        if not clean:',
          '            continue',
          '        if "==" not in clean:',
          '            raise ValueError("unpinned")',
          '        pkg, ver = clean.split("==", 1)',
          '        if not pkg.strip() or not ver.strip() or "=" in ver:',
          '            raise ValueError("invalid")',
          '    return {"numpy": "2.1.3", "torch": "2.6.0"}',
        ].join('\n'),
        referenceCode: [
          'def parse_pinned_requirements(text: str) -> dict[str, str]:',
          '    pinned: dict[str, str] = {}',
          '    for raw in text.splitlines():',
          '        clean = raw.split("#", 1)[0].strip()',
          '        if not clean:',
          '            continue',
          '        if "==" not in clean:',
          '            raise ValueError(f"Gói chưa ghim cứng bằng ==: {clean}")',
          '        pkg, ver = clean.split("==", 1)',
          '        pkg_clean, ver_clean = pkg.strip().lower(), ver.strip()',
          '        if not pkg_clean or not ver_clean or "=" in ver_clean:',
          '            raise ValueError(f"Dòng khai báo không hợp lệ: {clean}")',
          '        pinned[pkg_clean] = ver_clean',
          '    return pinned',
        ].join('\n'),
      },
      {
        route: '/learn/lesson-p03-01',
        cardFilter: 'Tự viết hàm tổ hợp tuyến tính vector đặc trưng',
        bypassMutant: [
          'import numpy as np',
          'def combine_features(w1, v1, w2, v2):',
          '    a, b = np.asarray(v1, dtype=float), np.asarray(v2, dtype=float)',
          '    if a.ndim != 1 or b.ndim != 1 or a.shape != b.shape:',
          '        raise ValueError("shape")',
          '    return np.array([3.0, 0.0], dtype=float)',
        ].join('\n'),
        referenceCode: [
          'import numpy as np',
          'def combine_features(w1: float, v1: np.ndarray, w2: float, v2: np.ndarray) -> np.ndarray:',
          '    a = np.asarray(v1, dtype=float)',
          '    b = np.asarray(v2, dtype=float)',
          '    if a.ndim != 1 or b.ndim != 1 or a.shape != b.shape:',
          '        raise ValueError("Hai vector phải là mảng 1D cùng chiều.")',
          '    return w1 * a + w2 * b',
        ].join('\n'),
      },
      {
        route: '/learn/lesson-p03-08',
        cardFilter: 'Sửa lỗi Gradient Ascent và kiểm soát phân kỳ trong GD',
        bypassMutant: [
          'import math',
          'def minimize_quadratic(w0: float, lr: float, steps: int) -> float:',
          '    if not math.isfinite(lr) or lr >= 1.0 or lr < 0.0:',
          '        raise ValueError("diverged")',
          '    return 3.0',
        ].join('\n'),
        referenceCode: [
          'import math',
          'def minimize_quadratic(w0: float, lr: float, steps: int) -> float:',
          '    w = float(w0)',
          '    for _ in range(steps):',
          '        grad = 2.0 * (w - 3.0)',
          '        w = w - lr * grad',
          '        loss = (w - 3.0) ** 2',
          '        if not math.isfinite(loss) or loss > 1e6:',
          '            raise ValueError("Learning rate quá lớn gây phân kỳ.")',
          '    return w',
        ].join('\n'),
      },
    ];

    for (const item of cases) {
      await page.goto(`${BASE}${item.route}`, { waitUntil: 'networkidle' });
      const card = page
        .locator('#lesson-section-practice article')
        .filter({ hasText: item.cardFilter })
        .first();
      await expect(card).toBeVisible();

      const editor = card.locator('textarea').first();
      const runBtn = card.getByRole('button', { name: /Chạy code/i });
      const resultRegion = card.getByRole('region', { name: 'Kết quả thực thi Python' });

      await editor.fill(item.bypassMutant);
      await runBtn.click();
      await expect(resultRegion).toContainText('2/3 test case đạt', { timeout: 60_000 });
      await expect(resultRegion).toContainText('TRƯỢT');

      await editor.fill(item.referenceCode);
      await runBtn.click();
      await expect(resultRegion).toContainText('3/3 test case đạt', { timeout: 60_000 });
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('5B. Live Pyodide E2E: strengthened tc-3 catches omitted-b1 & array-reversal bugs and passes reference code (p03-02, p03-05)', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });

    const cases = [
      {
        route: '/learn/lesson-p03-02',
        cardFilter: 'Tự viết hàm ghép nối 2 phép biến đổi tuyến tính có kiểm tra khớp Shape',
        bypassMutant: [
          'import numpy as np',
          'def two_stage_affine(X, W1, b1, W2, b2):',
          '    X, W1, b1 = np.asarray(X, dtype=float), np.asarray(W1, dtype=float), np.asarray(b1, dtype=float)',
          '    W2, b2 = np.asarray(W2, dtype=float), np.asarray(b2, dtype=float)',
          '    if X.ndim != 2 or W1.ndim != 2 or W2.ndim != 2 or b1.ndim != 1 or b2.ndim != 1:',
          '        raise ValueError("ndim")',
          '    if X.shape[1] != W1.shape[1] or W1.shape[0] != b1.shape[0] or W1.shape[0] != W2.shape[1] or W2.shape[0] != b2.shape[0]:',
          '        raise ValueError("shape")',
          '    return (X @ W1.T) @ W2.T + b2',
        ].join('\n'),
        referenceCode: [
          'import numpy as np',
          'def two_stage_affine(X: np.ndarray, W1: np.ndarray, b1: np.ndarray, W2: np.ndarray, b2: np.ndarray) -> np.ndarray:',
          '    X, W1, b1 = np.asarray(X, dtype=float), np.asarray(W1, dtype=float), np.asarray(b1, dtype=float)',
          '    W2, b2 = np.asarray(W2, dtype=float), np.asarray(b2, dtype=float)',
          '    if X.ndim != 2 or W1.ndim != 2 or W2.ndim != 2 or b1.ndim != 1 or b2.ndim != 1:',
          '        raise ValueError("Sai số chiều tensor.")',
          '    if X.shape[1] != W1.shape[1] or W1.shape[0] != b1.shape[0] or W1.shape[0] != W2.shape[1] or W2.shape[0] != b2.shape[0]:',
          '        raise ValueError("Không khớp kích thước giữa các tầng.")',
          '    H = X @ W1.T + b1',
          '    return H @ W2.T + b2',
        ].join('\n'),
      },
      {
        route: '/learn/lesson-p03-05',
        cardFilter: 'Tự viết hàm tính hậu nghiệm Bayes đa lớp bằng NumPy',
        bypassMutant: [
          'import numpy as np',
          'def bayes_multiclass_posterior(priors, likelihoods):',
          '    p, lk = np.asarray(priors, dtype=float), np.asarray(likelihoods, dtype=float)',
          '    if p.ndim != 1 or lk.ndim != 1 or p.size == 0 or p.shape != lk.shape:',
          '        raise ValueError("shape")',
          '    if np.any(p < 0.0) or np.any(lk < 0.0) or not np.isclose(np.sum(p), 1.0, atol=1e-6):',
          '        raise ValueError("dist")',
          '    if float(np.sum(p * lk)) <= 0.0:',
          '        raise ValueError("zero")',
          '    return p[::-1].copy()',
        ].join('\n'),
        referenceCode: [
          'import numpy as np',
          'def bayes_multiclass_posterior(priors: np.ndarray, likelihoods: np.ndarray) -> np.ndarray:',
          '    p = np.asarray(priors, dtype=float)',
          '    lk = np.asarray(likelihoods, dtype=float)',
          '    if p.ndim != 1 or lk.ndim != 1 or p.size == 0 or p.shape != lk.shape:',
          '        raise ValueError("priors và likelihoods phải là mảng 1D cùng độ dài >= 1.")',
          '    if np.any(p < 0.0) or np.any(lk < 0.0) or not np.isclose(np.sum(p), 1.0, atol=1e-6):',
          '        raise ValueError("priors hoặc likelihoods không hợp lệ.")',
          '    unnorm = p * lk',
          '    evidence = float(np.sum(unnorm))',
          '    if evidence <= 0.0:',
          '        raise ValueError("Xác suất bằng chứng bằng 0.")',
          '    return unnorm / evidence',
        ].join('\n'),
      },
    ];

    for (const item of cases) {
      await page.goto(`${BASE}${item.route}`, { waitUntil: 'networkidle' });
      const card = page
        .locator('#lesson-section-practice article')
        .filter({ hasText: item.cardFilter })
        .first();
      await expect(card).toBeVisible();

      const editor = card.locator('textarea').first();
      const runBtn = card.getByRole('button', { name: /Chạy code/i });
      const resultRegion = card.getByRole('region', { name: 'Kết quả thực thi Python' });

      await editor.fill(item.bypassMutant);
      await runBtn.click();
      await expect(resultRegion).toContainText('2/3 test case đạt', { timeout: 60_000 });
      await expect(resultRegion).toContainText('TRƯỢT');

      await editor.fill(item.referenceCode);
      await runBtn.click();
      await expect(resultRegion).toContainText('3/3 test case đạt', { timeout: 60_000 });
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
