import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test, expect, chromium } from '@playwright/test';
import assessments from '../../content/assessments/ASSESSMENTS.json';
import { seedPriorCurriculumProgress } from './curriculumFixture';
import {
  ARTIFACT_SCREENSHOT_DIR,
  prepareIsolatedProfileDir,
  readRawUserProfile,
  resetIndexedDbViaUi,
  seedLegacyCareerOnlyDaProfile,
  seedSharedAiDaFoundations,
  switchLearningPathInUi,
} from './swarmTestHelpers';

const ORIGIN = process.env.BASE_URL ?? 'http://127.0.0.1:3000';

test.describe('Section D1 & D2 — Student Onboarding, Pyodide Loop & Dual AI/DA Learning Paths', () => {
  test('D1: Fresh profile -> /dashboard -> /learn/lesson-p00-01 -> wrong & right Pyodide solutions -> F5 persistence -> Diagnostic Non-Bypass vs QUICK_REVIEW', async () => {
    test.setTimeout(150_000);
    const profileDir = prepareIsolatedProfileDir('d1_fresh_student', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      // 1. Fresh profile on /dashboard
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { name: 'Bàn học' })).toBeVisible();
      await expect(page.locator('main')).toContainText('0 đạt Mastered');
      const resumeLink = page.getByRole('link', { name: /Học tiếp:/i }).first();
      await expect(resumeLink).toHaveAttribute('href', '/learn/lesson-p00-01');
      await expect(page.getByRole('link', { name: /Bắt đầu bài đầu tiên/i })).toBeVisible();

      // 2. Navigate to /learn/lesson-p00-01 -> ex-p00-01-hello-budget
      await resumeLink.click();
      await expect(page).toHaveURL(/\/learn\/lesson-p00-01$/);

      const codeEditor = page.locator('#code-editor-ex-p00-01-hello-budget');
      await expect(codeEditor).toBeVisible();
      const helloCard = page.locator('article', { has: codeEditor });
      const runBtn = helloCard.getByRole('button', { name: 'Chạy code', exact: true });
      const resultRegion = helloCard.getByRole('region', { name: 'Kết quả thực thi Python' });

      // 2a. Submit 1 WRONG solution via real Pyodide (forgets clamping negative budget at 0)
      await codeEditor.fill(
        'def remaining_budget(spent_minutes):\n    return 420 - spent_minutes\n',
      );
      await runBtn.click();
      await expect(resultRegion).toContainText('2/3 test case đạt', { timeout: 60_000 });
      await expect(resultRegion).toContainText(/TRƯỢT|AssertionError/i);

      // 2b. Fix and submit 1 CORRECT solution via real Pyodide
      await codeEditor.fill(
        'def remaining_budget(spent_minutes):\n    return max(0, 420 - spent_minutes)\n',
      );
      await runBtn.click();
      await expect(resultRegion).toContainText('3/3 test case đạt', { timeout: 30_000 });

      // Also complete the second core exercise of lesson-p00-01 so lesson reaches PRACTICED
      const predictCard = page.locator('article', {
        has: page.locator('input[name="ex-ex-p00-01-predict-budget"]'),
      });
      await predictCard.getByRole('radio').nth(1).check();
      await predictCard.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();
      await expect(predictCard).toContainText('Chính xác! Đã ghi nhận thực hành độc lập.');
      await expect(page.locator('aside[aria-label="Trợ lý tra cứu bài học"]')).toContainText(
        /PRACTICED/,
      );

      // 2c. Reload (F5) and confirm progress persists in IndexedDB
      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.locator('aside[aria-label="Trợ lý tra cứu bài học"]')).toContainText(
        /PRACTICED/,
      );
      await expect(page.locator('aside[aria-label="Trợ lý tra cứu bài học"]')).toContainText(
        'Bài bắt buộc đạt: 2/2',
      );

      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByRole('link', { name: /Học tiếp:/i }).first()).toHaveAttribute(
        'href',
        '/onboarding',
      );

      // 3a. /onboarding assess-diag-00 fixture 1: High D1 (100% C++ logic) + weak D2/D3 -> MUST NOT skip ahead!
      await page.goto('/onboarding', { waitUntil: 'networkidle' });
      const diagSpec = assessments.assessments.find((a) => a.id === 'assess-diag-00')!;
      for (const q of diagSpec.questions) {
        if (q.domain === 'D1_CPP_LOGIC') {
          if (q.type === 'SINGLE_CHOICE') {
            await page.locator(`input[name="diag-${q.id}"]`).nth(q.correctIndex!).check();
          } else if (q.type === 'NUMERIC') {
            await page.locator(`#num-${q.id}`).fill(String(q.numericAnswer));
          }
        } else if (q.domain === 'D2_PY_SYNTAX' || q.domain === 'D3_CODE_REPAIR') {
          if (q.type === 'SINGLE_CHOICE') {
            const wrongIdx = ((q.correctIndex ?? 0) + 1) % (q.optionsVi?.length ?? 2);
            await page.locator(`input[name="diag-${q.id}"]`).nth(wrongIdx).check();
          }
        }
      }
      await page.getByRole('button', { name: /Nộp bài chẩn đoán/i }).click();

      const diagResultRegion = page.getByLabel('Kết quả chẩn đoán đầu vào');
      await expect(diagResultRegion).toBeVisible();
      await expect(page.getByText(/Quy tắc chống nhảy cóc từ nền C\+\+ được kích hoạt/i)).toBeVisible();
      await expect(diagResultRegion).toContainText('lesson-p01-01');
      await expect(diagResultRegion).not.toContainText('lesson-p01-09');

      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByRole('link', { name: /Học tiếp:/i }).first()).toHaveAttribute(
        'href',
        '/learn/lesson-p01-01',
      );

      // 3b. /onboarding assess-diag-00 fixture 2: Eligible QUICK_REVIEW -> routes to exact rule-governed step
      await page.goto('/onboarding', { waitUntil: 'networkidle' });
      await page.selectOption('#ai-habit-select', 'never');
      for (const q of diagSpec.questions) {
        if (q.type === 'SINGLE_CHOICE') {
          await page.locator(`input[name="diag-${q.id}"]`).nth(q.correctIndex!).check();
        } else if (q.type === 'NUMERIC') {
          await page.locator(`#num-${q.id}`).fill(String(q.numericAnswer));
        } else if (q.type === 'CODE_DEBUG') {
          const fieldset = page.locator('fieldset', { hasText: 'count_positive' });
          await fieldset.locator('textarea').fill(q.referenceSolution!);
          await fieldset.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i }).click();
          await expect(fieldset.getByText(/Đạt 3\/3 test cases/i)).toBeVisible({ timeout: 30_000 });
        }
      }
      await page.getByRole('button', { name: /Nộp bài chẩn đoán/i }).click();
      await expect(diagResultRegion).toContainText('lesson-p01-09');

      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      await expect(page.locator('main a[href="/learn/lesson-p01-09"]')).toBeVisible();
      await expect(page.locator('main a[href="/learn/lesson-p01-01"]')).toHaveCount(0);

      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      // With lesson-p00-01 + assess-diag-00 done and p01-01..08 skipped via QUICK_REVIEW, rule-governed Week 1 step is lesson-eng-01 (followed by lesson-p01-09)
      await expect(page.getByRole('link', { name: /Học tiếp:/i }).first()).toHaveAttribute(
        'href',
        '/learn/lesson-eng-01',
      );

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test('D2: AI vs DA divergence after shared foundations, switch via Settings/Roadmap/Career, DA SQLite & Project & Gate, return to AI, and legacy career-da-intern profile', async () => {
    test.setTimeout(210_000);
    const profileDir = prepareIsolatedProfileDir('d2_dual_path_student', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      // 1. Seed shared Phase 0–2 + Track B foundations -> confirm AI Engineer divergence point is lesson-p03-01
      await resetIndexedDbViaUi(page);
      await seedSharedAiDaFoundations(page);

      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByRole('link', { name: /Học tiếp:/i }).first()).toHaveAttribute(
        'href',
        '/learn/lesson-p03-01',
      );
      const baselineMasteredText = await page.locator('.study-mastery-value').innerText();
      expect(baselineMasteredText).toMatch(/[1-9]\d*\s+đạt Mastered/);

      // 2. Switch to DATA_ANALYST from /settings, verify across F5, /dashboard, /roadmap, /learn, and Next-lesson button
      await page.goto('/settings', { waitUntil: 'networkidle' });
      await switchLearningPathInUi(page, 'DATA_ANALYST', { submitSettingsForm: true });
      await page.reload({ waitUntil: 'networkidle' });

      const savedProfileAfterSettings = await readRawUserProfile(page);
      expect(
        savedProfileAfterSettings?.learningPath === 'DATA_ANALYST' ||
          savedProfileAfterSettings?.activeCareerTargetId === 'career-da-intern',
      ).toBe(true);

      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByRole('link', { name: /Học tiếp:/i }).first()).toHaveAttribute(
        'href',
        '/learn/lesson-da-01',
      );

      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      await expect(page.locator('main a[href="/learn/lesson-da-01"]')).toBeVisible();
      await expect(page.locator('main a[href="/projects/proj-4-da-ecommerce"]')).toBeVisible();
      await expect(page.locator('main a[href="/assessments/assess-da-mastery"]')).toBeVisible();
      // DA roadmap must NOT include unrelated Deep Learning / Computer Vision gates
      await expect(page.locator('main a[href="/assessments/assess-p06-mastery"]')).toHaveCount(0);

      await page.screenshot({
        path: path.join(ARTIFACT_SCREENSHOT_DIR, 'd2_da_roadmap_1366x768.png'),
        fullPage: false,
      });

      await page.goto('/learn', { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toContainText('lesson-da-01');
      await page.selectOption('#phase-filter', 'track-da');
      await expect(page.getByRole('status')).toContainText('8 bài');

      // 3. Open /learn/lesson-da-01 -> verify active-schedule Next-lesson points to lesson-da-02 (never CV!) & solve DA-01
      await page.goto('/learn/lesson-da-01', { waitUntil: 'networkidle' });
      const nextStepSection = page.getByRole('region', { name: /Bước học tiếp theo trong lộ trình/i });
      await expect(nextStepSection).toBeVisible();
      await expect(nextStepSection.getByRole('link').first()).toHaveAttribute(
        'href',
        '/learn/lesson-da-02',
      );

      // Verify locked lesson-da-08 shows prerequisite preview (no Week 1, no completion stamp!)
      await page.goto('/learn/lesson-da-08', { waitUntil: 'networkidle' });
      const da08LockedNav = page.getByRole('region', { name: /Bước học tiếp theo trong lộ trình/i });
      await expect(da08LockedNav).toContainText(/chờ mở khóa điều kiện tiên quyết/i);
      await expect(page.locator('img[src*="salamander-stamp"]')).toHaveCount(0);

      // Verify out-of-schedule lesson (CV lesson-p06-01 while on DATA_ANALYST) offers "Quay về lộ trình"
      await page.goto('/learn/lesson-p06-01', { waitUntil: 'networkidle' });
      await expect(page.getByRole('link', { name: /Quay về lộ trình/i }).first()).toBeVisible();

      await page.goto('/learn/lesson-da-01', { waitUntil: 'networkidle' });

      const da01Mcq = page.locator('article', {
        has: page.locator('input[name="ex-ex-da-01-mcq-grain-audit"]'),
      });
      await da01Mcq.getByRole('radio').nth(2).check();
      await da01Mcq.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();
      await expect(da01Mcq).toContainText('Chính xác! Đã ghi nhận thực hành độc lập.');

      const da01Code = page.locator('#code-editor-ex-da-01-coldstart-order-audit');
      await da01Code.fill(
        [
          'def reconcile_raw_orders(rows: list[dict]) -> dict[str, object]:',
          '    seen = set()',
          '    duplicates = 0',
          '    invalid = 0',
          '    valid_paid = 0',
          '    gross_paid = 0.0',
          '    net_rev = 0.0',
          '    for r in rows:',
          '        raw_id = r.get("order_id")',
          '        oid = str(raw_id).strip() if raw_id is not None else ""',
          '        if not oid:',
          '            invalid += 1',
          '            continue',
          '        if oid in seen:',
          '            duplicates += 1',
          '            continue',
          '        seen.add(oid)',
          '        g_raw = r.get("gross_amount")',
          '        if g_raw is None or float(g_raw) < 0:',
          '            invalid += 1',
          '            continue',
          '        if r.get("status") in {"PAID", "PARTIAL_REFUND", "REFUNDED"}:',
          '            g = float(g_raw)',
          '            disc = float(r.get("discount") or 0.0)',
          '            ref = float(r.get("refund_amount") or 0.0)',
          '            valid_paid += 1',
          '            gross_paid += g',
          '            net_rev += g - disc - ref',
          '    return {',
          '        "valid_paid_orders": valid_paid,',
          '        "duplicates_dropped": duplicates,',
          '        "invalid_rows": invalid,',
          '        "gross_paid": round(gross_paid, 2),',
          '        "net_revenue": round(net_rev, 2),',
          '    }',
        ].join('\n'),
      );
      await page
        .locator('article', { has: da01Code })
        .getByRole('button', { name: 'Chạy code', exact: true })
        .click();
      await expect(page.locator('article', { has: da01Code })).toContainText('3/3 test case đạt', {
        timeout: 45_000,
      });

      // 4. Execute a real SQL/SQLite exercise in DA branch (/learn/lesson-da-02 -> ex-da-02-debug-sql-fanout)
      await page.goto('/learn/lesson-da-02', { waitUntil: 'networkidle' });
      const sqlEditor = page.locator('#code-editor-ex-da-02-debug-sql-fanout');
      const sqlCard = page.locator('article', { has: sqlEditor });
      // Run buggy starter first -> fails due to 1-to-N JOIN fan-out & NULL refund
      await sqlCard.getByRole('button', { name: 'Chạy code', exact: true }).click();
      await expect(
        sqlCard.getByRole('region', { name: 'Kết quả thực thi Python' }),
      ).toContainText(/0\/3 test case đạt|TRƯỢT/i, { timeout: 45_000 });

      // Fix with 2 pre-aggregated CTEs in SQLite
      await sqlEditor.fill(
        [
          'import sqlite3',
          '',
          'def customer_net_spend(conn: sqlite3.Connection) -> list[tuple[str, float]]:',
          '    sql = """',
          '    WITH item_totals AS (',
          '        SELECT order_id, SUM(amount) AS items_gross',
          '        FROM order_items',
          '        GROUP BY order_id',
          '    ),',
          '    refund_totals AS (',
          '        SELECT order_id, SUM(refund_amount) AS refund_total',
          '        FROM refunds',
          '        GROUP BY order_id',
          '    )',
          '    SELECT',
          '        o.customer_id,',
          '        ROUND(SUM(COALESCE(i.items_gross, 0.0) + o.shipping_fee - COALESCE(r.refund_total, 0.0)), 2) AS net_spend',
          '    FROM orders o',
          '    LEFT JOIN item_totals i ON o.order_id = i.order_id',
          '    LEFT JOIN refund_totals r ON o.order_id = r.order_id',
          "    WHERE o.status = 'PAID'",
          '    GROUP BY o.customer_id',
          '    ORDER BY o.customer_id;',
          '    """',
          '    return conn.execute(sql).fetchall()',
        ].join('\n'),
      );
      await sqlCard.getByRole('button', { name: 'Chạy code', exact: true }).click();
      await expect(
        sqlCard.getByRole('region', { name: 'Kết quả thực thi Python' }),
      ).toContainText('3/3 test case đạt', { timeout: 45_000 });

      // 5. Verify prerequisites on assess-da-mastery BEFORE completing DA lessons/project
      await page.goto('/assessments/assess-da-mastery', { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { name: 'Xem trước bài kiểm tra' })).toBeVisible();
      await expect(page.getByRole('button', { name: /Nộp bài kiểm tra/i })).toHaveCount(0);

      // Seed DA lessons up to proj-4-da-ecommerce, verify unlocked lesson-da-08 links to /projects/proj-4-da-ecommerce (never CV!), and complete proj-4-da-ecommerce with real signed CLI receipt
      await seedPriorCurriculumProgress(page, 'proj-4-da-ecommerce');
      await page.goto('/learn/lesson-da-08', { waitUntil: 'networkidle' });
      await expect(
        page
          .getByRole('region', { name: /Bước học tiếp theo trong lộ trình/i })
          .getByRole('link', { name: /Tiếp tục lộ trình/i }),
      ).toHaveAttribute('href', '/projects/proj-4-da-ecommerce');

      await page.goto('/projects/proj-4-da-ecommerce', { waitUntil: 'networkidle' });
      await expect(page.locator('main h1')).toContainText(/E-Commerce/i);

      await page.getByRole('tab', { name: /Mốc & Rubric/i }).click();
      const daMilestones = page.locator('main input[type="checkbox"]');
      const daMilestoneCount = await daMilestones.count();
      expect(daMilestoneCount).toBe(3);
      for (let i = 0; i < daMilestoneCount; i++) {
        await daMilestones.nth(i).check();
      }

      const tmpDaProj = mkdtempSync(path.join(tmpdir(), 'aiforge-e2e-proj4-da-'));
      let daProjectReceipt = '';
      try {
        cpSync(
          path.join(process.cwd(), 'projects/project-4-da-ecommerce/reference'),
          tmpDaProj,
          { recursive: true },
        );
        const cli = spawnSync(
          'node',
          [
            'scripts/verify-projects/verify.mjs',
            '--receipt',
            'proj-4-da-ecommerce',
            '--workspace-dir',
            tmpDaProj,
          ],
          { cwd: process.cwd(), encoding: 'utf8' },
        );
        expect(cli.status, `proj-4-da-ecommerce verify failed: ${cli.stderr}\n${cli.stdout}`).toBe(0);
        daProjectReceipt =
          (cli.stdout ?? '')
            .split(/\r?\n/)
            .map((l) => l.trim())
            .find((l) => l.startsWith('AIFORGE-PROJECT-RECEIPT-V1:proj-4-da-ecommerce:')) ?? '';
        expect(daProjectReceipt).toBeTruthy();
      } finally {
        rmSync(tmpDaProj, { recursive: true, force: true });
      }

      await page.locator('#proj-verify-proj-4-da-ecommerce').fill(daProjectReceipt);
      await page.getByRole('button', { name: /Đánh dấu hoàn thành dự án/i }).click();
      await expect(page.getByRole('button', { name: /Đã nghiệm thu/i })).toBeVisible();

      // Now pass /assessments/assess-da-mastery with real SQLite CODE_DEBUG & Rubric
      await page.goto('/assessments/assess-da-mastery', { waitUntil: 'networkidle' });
      await expect(page.getByRole('button', { name: /Nộp bài kiểm tra/i })).toBeEnabled();

      await page.locator('fieldset', { hasText: 'Câu 1/6' }).getByRole('radio').nth(2).check();
      await page.locator('fieldset', { hasText: 'Câu 2/6' }).getByRole('radio').nth(1).check();
      const q3 = page.locator('fieldset', { hasText: 'Câu 3/6' });
      await q3.getByRole('checkbox').nth(0).check();
      await q3.getByRole('checkbox').nth(1).check();
      await q3.getByRole('checkbox').nth(2).check();
      await page.getByLabel('Đáp án số cho câu 4').fill('320');

      const q5Fieldset = page.locator('fieldset', { hasText: 'net_revenue_by_channel' });
      await q5Fieldset.locator('textarea').fill(
        [
          'import sqlite3',
          '',
          'def net_revenue_by_channel(conn: sqlite3.Connection) -> list[tuple[str, float]]:',
          '    sql = """',
          '    WITH item_agg AS (',
          '        SELECT order_id, SUM(qty * unit_price) AS gross_items',
          '        FROM order_items',
          '        GROUP BY order_id',
          '    ),',
          '    refund_agg AS (',
          '        SELECT order_id, SUM(refund_amount) AS total_refund',
          '        FROM refunds',
          '        GROUP BY order_id',
          '    )',
          '    SELECT',
          '        o.channel,',
          '        ROUND(SUM(COALESCE(i.gross_items, 0.0) + o.shipping_fee - COALESCE(r.total_refund, 0.0)), 2) AS net_rev',
          '    FROM orders o',
          '    LEFT JOIN item_agg i ON o.order_id = i.order_id',
          '    LEFT JOIN refund_agg r ON o.order_id = r.order_id',
          "    WHERE o.status IN ('PAID', 'PARTIAL_REFUND', 'REFUNDED')",
          '    GROUP BY o.channel',
          '    ORDER BY o.channel ASC;',
          '    """',
          '    return conn.execute(sql).fetchall()',
        ].join('\n'),
      );
      await q5Fieldset.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i }).click();
      await expect(q5Fieldset.getByText(/Đạt 3\/3 test cases/i)).toBeVisible({ timeout: 30_000 });

      await page
        .getByLabel('Giải thích tự viết câu 6')
        .fill(
          'Phép nối trực tiếp 1-to-N giữa orders và order_items gây hiện tượng JOIN fan-out làm nhân bản phí ship theo số lượng món hàng nên phải tiền tổng hợp bằng CTE theo grain order_id. Đồng thời việc kiểm tra p-value hằng ngày và dừng sớm A/B test khi chưa đủ cỡ mẫu thiết kế (peeking) làm phình mạnh tỷ lệ dương tính giả Type I error, và luôn cần kiểm tra SRM cùng guardrail metric.',
        );
      await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
      await expect(page.locator('main')).toContainText(/100% — ĐẠT CỔNG MASTERY/i);

      // 6. Switch back to AI_ENGINEER via /settings, confirm divergence returns to lesson-p03-01, then switch to DATA_ANALYST directly from /career!
      await page.goto('/settings', { waitUntil: 'networkidle' });
      await switchLearningPathInUi(page, 'AI_ENGINEER', { submitSettingsForm: true });
      await page.reload({ waitUntil: 'networkidle' });

      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByRole('link', { name: /Học tiếp:/i }).first()).toHaveAttribute(
        'href',
        '/learn/lesson-p03-01',
      );
      const afterReturnMasteredText = await page.locator('.study-mastery-value').innerText();
      const beforeNum = Number.parseInt(baselineMasteredText, 10);
      const afterNum = Number.parseInt(afterReturnMasteredText, 10);
      expect(afterNum).toBeGreaterThanOrEqual(beforeNum);

      // Now switch to DATA_ANALYST directly from /career (career-da-intern) and confirm /dashboard & /roadmap sync across F5!
      await page.goto('/career', { waitUntil: 'networkidle' });
      const daCareerSection = page
        .locator('section', { hasText: /Phân tích Dữ liệu|Data Analyst/i })
        .first();
      await expect(daCareerSection).toBeVisible();
      await daCareerSection.getByRole('button', { name: /Đặt làm mục tiêu chính/i }).click();
      await expect(daCareerSection).toContainText(/MỤC TIÊU ĐANG CHỌN/i);
      await page.reload({ waitUntil: 'networkidle' });
      await expect(daCareerSection).toContainText(/MỤC TIÊU ĐANG CHỌN/i);

      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      await expect(page.locator('main a[href="/projects/proj-4-da-ecommerce"]')).toBeVisible();
      await expect(page.locator('main a[href="/assessments/assess-p06-mastery"]')).toHaveCount(0);

      // Switch back via /career (FPT AI Intern) -> confirm AI_ENGINEER restored
      await page.goto('/career', { waitUntil: 'networkidle' });
      const aiCareerSection = page.locator('section', { hasText: /FPT/i }).first();
      await aiCareerSection.getByRole('button', { name: /Đặt làm mục tiêu chính/i }).click();
      await expect(aiCareerSection).toContainText(/MỤC TIÊU ĐANG CHỌN/i);
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByRole('link', { name: /Học tiếp:/i }).first()).toHaveAttribute(
        'href',
        '/learn/lesson-p03-01',
      );

      // 7. Legacy profile fixture: ONLY activeCareerTargetId = 'career-da-intern' and NO learningPath field
      await resetIndexedDbViaUi(page);
      await seedSharedAiDaFoundations(page);
      await seedLegacyCareerOnlyDaProfile(page);

      const rawBeforeMount = await readRawUserProfile(page);
      expect(rawBeforeMount?.activeCareerTargetId).toBe('career-da-intern');
      expect('learningPath' in (rawBeforeMount ?? {})).toBe(false);

      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByRole('link', { name: /Học tiếp:/i }).first()).toHaveAttribute(
        'href',
        '/learn/lesson-da-01',
      );

      // Toggle dark/light theme in header -> MUST NOT overwrite legacy DA path with AI_ENGINEER!
      await page.getByRole('button', { name: /^Tối$|Giao diện Tối/i }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.getByRole('link', { name: /Học tiếp:/i }).first()).toHaveAttribute(
        'href',
        '/learn/lesson-da-01',
      );

      const rawAfterThemeAndReload = await readRawUserProfile(page);
      expect(rawAfterThemeAndReload?.activeCareerTargetId).toBe('career-da-intern');
      expect(rawAfterThemeAndReload?.learningPath).not.toBe('AI_ENGINEER');

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
