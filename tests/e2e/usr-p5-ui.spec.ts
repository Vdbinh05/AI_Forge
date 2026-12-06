import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

test.describe('USR-P5 UI Regression Suite (Desktop 1440x900 & Mobile 390x844)', () => {
  for (const vp of VIEWPORTS) {
    test(`[${vp.name}] USR-P5-01 & M2-SYS-01: lesson-p07-08 & lesson-eng-05 tables render intact without raw LaTeX/truncated pipe cells`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });

      // 1. lesson-p07-08 Section 1 table
      await page.goto('/learn/lesson-p07-08', { waitUntil: 'networkidle' });
      const p07Table = page.locator('#lesson-section-explanation table').first();
      await expect(p07Table).toBeVisible();

      const p07Metrics = await p07Table.evaluate((table) => {
        const headers = Array.from(table.querySelectorAll('thead th')).map((th) =>
          (th.textContent ?? '').trim(),
        );
        const rows = Array.from(table.querySelectorAll('tbody tr')).map((tr) =>
          Array.from(tr.querySelectorAll('td')).map((td) => (td.textContent ?? '').trim()),
        );
        return {
          headers,
          rows,
          katexErrors: table.querySelectorAll('.katex-error').length,
          overflowPx: document.documentElement.scrollWidth - window.innerWidth,
        };
      });

      expect(p07Metrics.headers).toHaveLength(4);
      expect(p07Metrics.rows).toHaveLength(3);
      expect(p07Metrics.katexErrors).toBe(0);
      expect(p07Metrics.overflowPx).toBe(0);
      for (const row of p07Metrics.rows) {
        expect(row).toHaveLength(4);
        // Must preserve Vietnamese explanatory columns 3 & 4 and never leak raw $\mathbb{I}( or $\frac{
        expect(row[1]).not.toContain('$\\mathbb{I}(');
        expect(row[1]).not.toContain('$\\frac{');
        expect(row[2].length).toBeGreaterThan(15);
        expect(row[3].length).toBeGreaterThan(15);
      }
      expect(p07Metrics.rows[0]![2]).toContain('Tỷ lệ câu hỏi');
      expect(p07Metrics.rows[1]![2]).toContain('Tỷ lệ phần tử đúng');
      expect(p07Metrics.rows[2]![2]).toContain('Nhạy thứ hạng');

      // 2. lesson-eng-05 Section 1 table (inline-code `|` pipe)
      await page.goto('/learn/lesson-eng-05', { waitUntil: 'networkidle' });
      const engTable = page.locator('#lesson-section-explanation table').first();
      await expect(engTable).toBeVisible();

      const engMetrics = await engTable.evaluate((table) => {
        const headers = Array.from(table.querySelectorAll('thead th')).map((th) =>
          (th.textContent ?? '').trim(),
        );
        const rows = Array.from(table.querySelectorAll('tbody tr')).map((tr) =>
          Array.from(tr.querySelectorAll('td')).map((td) => (td.textContent ?? '').trim()),
        );
        return {
          headers,
          rows,
          overflowPx: document.documentElement.scrollWidth - window.innerWidth,
        };
      });

      expect(engMetrics.headers).toHaveLength(3);
      expect(engMetrics.rows.length).toBeGreaterThanOrEqual(5);
      expect(engMetrics.overflowPx).toBe(0);
      expect(engMetrics.rows[0]).toHaveLength(3);
      expect(engMetrics.rows[0]![2]).toContain('nằm bên phải (|)');
      expect(engMetrics.rows[0]![2]).not.toMatch(/\(`$/);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test(`[${vp.name}] USR-P5-03: Phases 9-11 & /resources render SVG flowcharts with raw DSL inside <details> and 0 mobile overflow`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ['/learn/lesson-p09-01', '/learn/lesson-p10-03', '/learn/lesson-p11-02']) {
        await page.goto(route, { waitUntil: 'networkidle' });
        const figure = page.locator('figure[aria-label="Sơ đồ luồng kiến trúc"]').first();
        await expect(figure).toBeVisible();
        await expect(figure.locator('svg[role="img"]')).toBeVisible();
        const details = figure.locator('details');
        await expect(details).toBeVisible();
        await expect(details).not.toHaveAttribute('open', '');
        await expect(details.locator('code')).toContainText(/flowchart\s+(LR|TD)/);

        const overflowPx = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflowPx, `Overflow on ${route} (${vp.name})`).toBe(0);
      }

      // /resources?tab=reference&q=transformer
      await page.goto('/resources?tab=reference&q=transformer', { waitUntil: 'networkidle' });
      const vitMatch = page.locator('button', { hasText: 'Vision Transformers (ViT)' }).first();
      await expect(vitMatch).toBeVisible({ timeout: 20_000 });
      await vitMatch.click();

      const refFigure = page.locator('figure[aria-label="Sơ đồ luồng kiến trúc"]').first();
      await expect(refFigure).toBeVisible();
      await expect(refFigure.locator('svg[role="img"]')).toBeVisible();
      const refDetails = refFigure.locator('details');
      await expect(refDetails).toBeVisible();
      await expect(refDetails).not.toHaveAttribute('open', '');
      await expect(refDetails.locator('code')).toContainText(/flowchart\s+LR/);

      const refOverflowPx = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(refOverflowPx).toBe(0);

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });

    test(`[${vp.name}] USR-P5-04: /career renders separated pill badges and AI Forge V3 branding`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/career', { waitUntil: 'networkidle' });

      const mainText = await page.locator('main').innerText();
      expect(mainText).toContain('AI Forge V3');
      expect(mainText).not.toContain('AI Forge V2');

      const badgeAudit = await page.evaluate(() => {
        const blocks = Array.from(document.querySelectorAll('td div')).filter((div) =>
          (div.textContent ?? '').includes('Còn thiếu:'),
        );
        const sameLineGaps: number[] = [];
        let maxLinksInBlock = 0;

        for (const block of blocks) {
          const links = Array.from(block.querySelectorAll('a'));
          maxLinksInBlock = Math.max(maxLinksInBlock, links.length);
          const rects = links.map((a) => a.getBoundingClientRect());
          for (let i = 1; i < rects.length; i += 1) {
            const prev = rects[i - 1]!;
            const curr = rects[i]!;
            if (Math.abs(curr.top - prev.top) < 6) {
              sameLineGaps.push(curr.left - prev.right);
            }
          }
        }

        return {
          blockCount: blocks.length,
          maxLinksInBlock,
          sameLineGaps,
          overflowPx: document.documentElement.scrollWidth - window.innerWidth,
        };
      });

      expect(badgeAudit.blockCount).toBeGreaterThan(0);
      expect(badgeAudit.maxLinksInBlock).toBeGreaterThanOrEqual(2);
      expect(badgeAudit.overflowPx).toBe(0);
      for (const gap of badgeAudit.sameLineGaps) {
        expect(gap).toBeGreaterThan(0);
      }

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  }

  test('USR-P5-02: /learn/lesson-p01-04 Mode 2/3 hidden-exercise banner, reveal toggle, hint shield & variant counter never > 3/3', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/learn/lesson-p01-04', { waitUntil: 'networkidle' });

    const practiceSection = page.locator('#lesson-section-practice');
    const aside = page.locator('aside[aria-label="Trợ lý tra cứu bài học"]');

    // Mode 2 (Guided): hides COLD_START & shows status banner
    await page.getByRole('button', { name: /2\. Thực hành có hướng dẫn/ }).first().click();
    const mode2Banner = practiceSection.locator('[role="status"]').first();
    await expect(mode2Banner).toBeVisible();
    await expect(mode2Banner).toContainText(/đang ẩn 1 bài bắt buộc/i);

    // Mode 3 (Independent): hides FILL_BLANK, shows status banner, keeps COLD_START hint shield
    await page.getByRole('button', { name: /3\. Tự luyện độc lập \(Khóa/ }).click();
    const mode3Banner = practiceSection.locator('[role="status"]').first();
    await expect(mode3Banner).toBeVisible();
    await expect(mode3Banner).toContainText(/đang ẩn 1 bài bắt buộc/i);

    const coldCard = practiceSection.locator('article').filter({ hasText: 'COLD_START' }).first();
    await expect(coldCard).toContainText('Gợi ý L1–L4 tạm khóa');

    // Reveal hidden FILL_BLANK inside Mode 3 while keeping Mode 3 hint shield intact
    await mode3Banner.getByRole('button', { name: /Hiện thêm 1 bài bắt buộc đang ẩn/ }).click();
    const fillBlankCard = practiceSection.locator('article').filter({ hasText: 'FILL_BLANK' }).first();
    await expect(fillBlankCard).toBeVisible();
    await expect(coldCard).toContainText('Gợi ý L1–L4 tạm khóa');

    // Solve all 3 core exercises + 1 variant cleanly
    const corePredictCard = practiceSection
      .locator('article')
      .filter({ hasText: 'PREDICT_OUTPUT' })
      .filter({ hasNotText: 'Bài tập biến thể' })
      .first();
    await corePredictCard.locator('[role="radiogroup"] label').filter({ hasText: '[6, 4, 2] 2' }).first().click();
    await corePredictCard.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();
    await expect(aside).toContainText('Bài bắt buộc đạt: 1/3');

    await fillBlankCard.locator('textarea').first().fill(
      [
        'def format_ranked(names: list[str], scores: list[float]) -> list[str]:',
        '    out = []',
        '    for idx, (name, sc) in enumerate(zip(names, scores), start=1):',
        '        out.append(f"{idx}. {name}: {sc:.2f}")',
        '    return out',
        '',
      ].join('\n'),
    );
    await fillBlankCard.getByRole('button', { name: /Chạy code/i }).click();
    await expect(aside).toContainText('Bài bắt buộc đạt: 2/3', { timeout: 45_000 });

    await coldCard.locator('textarea').first().fill(
      [
        'def find_convergence_epoch(val_losses: list[float], target_loss: float) -> int:',
        '    for idx, loss in enumerate(val_losses, start=1):',
        '        if loss < 0:',
        '            continue',
        '        if loss <= target_loss:',
        '            return idx',
        '    return -1',
        '',
      ].join('\n'),
    );
    await coldCard.getByRole('button', { name: /Chạy code/i }).click();
    await expect(aside).toContainText('Bài bắt buộc đạt: 3/3', { timeout: 45_000 });
    await expect(aside).toContainText('Hiện tại: PRACTICED');

    // Solve variant in Mode 3 and assert counter shows 3/3 + Biến thể tự luyện: +1 (never 4/3)
    const variantCard = practiceSection
      .locator('article')
      .filter({ hasText: 'Khôi phục tính tự lực cho Mastery' })
      .first();
    await variantCard.locator('[role="radiogroup"] label').filter({ hasText: '1:10|3:20' }).first().click();
    await variantCard.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();

    await expect(aside).toContainText('Độc lập: 3/3');
    await expect(aside).toContainText('Biến thể tự luyện: +1');
    await expect(aside).not.toContainText('4/3');

    // Also verify Mobile 390x844 Mode 3 banner & 0 overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(mobileOverflow).toBe(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
