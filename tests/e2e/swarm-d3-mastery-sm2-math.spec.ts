import { test, expect, chromium } from '@playwright/test';
import { seedPriorCurriculumProgress } from './curriculumFixture';
import {
  prepareIsolatedProfileDir,
  readAllReviewSchedules,
  resetIndexedDbViaUi,
  seedSm2BacklogFixture,
} from './swarmTestHelpers';

const ORIGIN = process.env.BASE_URL ?? 'http://127.0.0.1:3000';

test.describe('Section D3 — L6 Variant Redemption Outside Phase 0-1, SM-2 Backlog Batching, Math Micro-Checks & 420->60->420 Budget', () => {
  test('D3.1: Lesson outside Phase 0-1 (lesson-p03-01) -> open L6 -> reload -> complete eligible gate & independent variant -> real MASTERED state', async () => {
    test.setTimeout(180_000);
    const profileDir = prepareIsolatedProfileDir('d3_l6_variant_p03', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await resetIndexedDbViaUi(page);
      // Seed prerequisites for assess-p03-mastery, then clear lesson-p03-01's own attempts so we test live L6 taint + variant redemption on Phase 3
      await seedPriorCurriculumProgress(page, 'assess-p03-mastery');
      await page.evaluate(
        () =>
          new Promise<void>((resolve, reject) => {
            const opening = indexedDB.open('AIForgeV2DB');
            opening.onerror = () => reject(opening.error);
            opening.onsuccess = () => {
              const database = opening.result;
              const tx = database.transaction(
                ['codingAttempts', 'lessonProgress', 'exerciseStates'],
                'readwrite',
              );
              const attemptsStore = tx.objectStore('codingAttempts');
              const allReq = attemptsStore.getAll();
              allReq.onsuccess = () => {
                for (const item of allReq.result as { id: string; lessonId: string }[]) {
                  if (item.lessonId === 'lesson-p03-01') {
                    attemptsStore.delete(item.id);
                  }
                }
              };
              tx.objectStore('lessonProgress').delete('lesson-p03-01');
              tx.objectStore('exerciseStates').clear();
              tx.oncomplete = () => {
                database.close();
                resolve();
              };
              tx.onabort = () => {
                database.close();
                reject(tx.error);
              };
            };
          }),
      );

      // Open /learn/lesson-p03-01 (Phase 3 Linear Algebra) -> reveal L1..L5 -> open L6 solution reveal
      await page.goto('/learn/lesson-p03-01', { waitUntil: 'networkidle' });
      const comboEditor = page.locator('#code-editor-ex-p03-01-linear-combo');
      const comboCard = page.locator('article', { has: comboEditor });
      for (const lvl of [1, 2, 3, 4, 5]) {
        await comboCard
          .getByRole('button', { name: new RegExp(`Mở gợi ý cấp L${lvl}`) })
          .click();
      }
      await comboCard.getByRole('button', { name: /Xem lời giải đối chiếu \(L6\)/i }).click();
      await comboCard.getByRole('button', { name: 'Xác nhận mở L6' }).click();
      await expect(comboCard.getByText(/Đã mở(?: lời giải)? L6 — lưu vết lâu dài/i)).toBeVisible();

      // Reload (F5): L6 taint MUST persist
      await page.reload({ waitUntil: 'networkidle' });
      await expect(comboCard.getByText(/Đã mở(?: lời giải)? L6 — lưu vết lâu dài/i)).toBeVisible();

      // Complete both core exercises on lesson-p03-01
      const shapeCard = page.locator('article', {
        has: page.locator('input[name="ex-ex-p03-01-predict-shape"]'),
      });
      await shapeCard.getByRole('radio').nth(3).check();
      await shapeCard.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();
      await expect(shapeCard).toContainText('Chính xác! Đã ghi nhận thực hành độc lập.');

      await comboEditor.fill(
        [
          'import numpy as np',
          '',
          'def combine_features(w1: float, v1: np.ndarray, w2: float, v2: np.ndarray) -> np.ndarray:',
          '    a = np.asarray(v1, dtype=float)',
          '    b = np.asarray(v2, dtype=float)',
          '    if a.ndim != 1 or b.ndim != 1 or a.shape != b.shape:',
          "        raise ValueError('Hai vector phải là mảng 1D cùng chiều.')",
          '    return w1 * a + w2 * b',
        ].join('\n'),
      );
      await comboCard.getByRole('button', { name: 'Chạy code', exact: true }).click();
      await expect(comboCard.getByText('3/3 test case đạt')).toBeVisible({ timeout: 60_000 });
      await expect(page.getByText(/Trạng thái: PRACTICED/i)).toBeVisible();

      // Pass eligible gate /assessments/assess-p03-mastery in Exam Mode
      await page.goto('/assessments/assess-p03-mastery', { waitUntil: 'networkidle' });
      await expect(page.getByRole('button', { name: /Nộp bài kiểm tra/i })).toBeEnabled();

      await page.locator('fieldset', { hasText: 'Câu 1/8' }).getByRole('radio').nth(2).check();
      const q2 = page.locator('fieldset', { hasText: 'Câu 2/8' });
      await q2.getByRole('checkbox').nth(0).check();
      await q2.getByRole('checkbox').nth(2).check();
      await q2.getByRole('checkbox').nth(3).check();
      await page.getByLabel('Đáp án số cho câu 3').fill('-5');
      await page.getByLabel('Đáp án số cho câu 4').fill('-4');
      await page.locator('fieldset', { hasText: 'Câu 5/8' }).getByRole('radio').nth(0).check();
      await page
        .getByLabel('Giải thích tự viết câu 6')
        .fill(
          'Trừ max(logits) trước khi mũ hóa đảm bảo số mũ lớn nhất bằng e^0 = 1 để không tràn số float64 thành inf/NaN mà tỷ số softmax không đổi; đồng thời khi chuẩn L2 của vector bằng 0 phải kiểm tra biên tránh chia 0 / 0 gây NaN làm hỏng bảng xếp hạng tìm kiếm.',
        );

      const q7Fieldset = page.locator('fieldset', { hasText: 'safe_cosine' });
      await q7Fieldset.locator('textarea').fill(
        [
          'import math',
          '',
          'def safe_cosine(a: list[float], b: list[float]) -> float:',
          '    dot = sum(x * y for x, y in zip(a, b))',
          '    na = math.sqrt(sum(x * x for x in a))',
          '    nb = math.sqrt(sum(y * y for y in b))',
          '    if na == 0.0 or nb == 0.0:',
          '        return 0.0',
          '    return dot / (na * nb)',
        ].join('\n'),
      );
      await q7Fieldset.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i }).click();
      await expect(q7Fieldset.getByText(/Đạt \d+\/\d+ test cases/i)).toBeVisible({
        timeout: 30_000,
      });
      await page.locator('fieldset', { hasText: 'Câu 8/8' }).getByRole('radio').nth(0).check();
      await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
      await expect(page.locator('main')).toContainText(/100% — ĐẠT CỔNG MASTERY/i);

      // Return to lesson-p03-01: L6 taint caps at ASSESSMENT_PASSED until independent variant is solved!
      await page.goto('/learn/lesson-p03-01', { waitUntil: 'networkidle' });
      await expect(page.getByText(/Trạng thái: ASSESSMENT_PASSED/i)).toBeVisible();

      // Solve independent variant ex-p03-01-variant-convex-interp cleanly -> upgrades to MASTERED!
      const variantEditor = page.locator('#code-editor-ex-p03-01-variant-convex-interp');
      const variantCard = page.locator('article', { has: variantEditor });
      await variantEditor.fill(
        [
          'import numpy as np',
          '',
          'def mixup_vectors(v1: np.ndarray, v2: np.ndarray, alpha: float) -> np.ndarray:',
          '    a = np.asarray(v1, dtype=np.float64)',
          '    b = np.asarray(v2, dtype=np.float64)',
          '    if a.shape != b.shape or not (0.0 <= float(alpha) <= 1.0):',
          "        raise ValueError('Shape mismatch or alpha out of [0, 1]')",
          '    return float(alpha) * a + (1.0 - float(alpha)) * b',
        ].join('\n'),
      );
      await variantCard.getByRole('button', { name: 'Chạy code', exact: true }).click();
      await expect(variantCard.getByText('3/3 test case đạt')).toBeVisible({ timeout: 45_000 });
      await expect(page.getByText(/Trạng thái: MASTERED/i)).toBeVisible();

      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.getByText(/Trạng thái: MASTERED/i)).toBeVisible();

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test('D3.2: SM-2 backlog (>15 due cards + future cards), batching consistency across /dashboard & /notes, duplicate same-day guard, and unstudied dueAt integrity', async () => {
    const profileDir = prepareIsolatedProfileDir('d3_sm2_backlog', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await resetIndexedDbViaUi(page);
      const { futureIdsAndDueAt } = await seedSm2BacklogFixture(page, 18, 4);

      // Verify /dashboard and /notes both agree on prioritizeSm2Backlog(schedules, Date, 15): 15 in today's batch, 18 total overdue (3 deferred)
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      const dashReviewText = await page
        .locator('.study-side-section', { hasText: /Ôn tập hôm nay/i })
        .innerText();
      expect(dashReviewText).toMatch(/15/);
      expect(dashReviewText).toMatch(/18|3/);

      await page.goto('/notes', { waitUntil: 'networkidle' });
      const notesMainText = await page.locator('main').innerText();
      expect(notesMainText).toMatch(/15/);
      expect(notesMainText).toMatch(/18|3/);

      // Review 1 due card on /notes ("Nhớ tốt") -> wait for liveQuery commit -> reload -> total overdue drops 18 -> 17 (batch remains 15, deferred 2)
      const firstGoodBtn = page.getByRole('button', { name: /^Nhớ tốt$/i }).first();
      await expect(firstGoodBtn).toBeVisible();
      await firstGoodBtn.click();
      await expect(page.locator('main')).toContainText(/Tổng đến hạn:\s*17\s*thẻ|15\/17\s*thẻ/i);

      await page.reload({ waitUntil: 'networkidle' });
      const schedulesAfterFirst = await readAllReviewSchedules(page);
      const nowIso = new Date().toISOString();
      const overdueAfterFirst = schedulesAfterFirst.filter((s) => s.dueAt <= nowIso);
      expect(overdueAfterFirst).toHaveLength(17);

      // Find the card that was just graded today and verify duplicate same-day grading does NOT double-increment repetitions/intervalDays
      const gradedCard = schedulesAfterFirst.find(
        (s) => s.id.startsWith('sm2-overdue-') && s.dueAt > nowIso,
      )!;
      expect(gradedCard).toBeTruthy();
      expect(gradedCard.repetitions).toBe(2);
      expect(gradedCard.intervalDays).toBe(6);

      // Click "Nhớ tốt" a SECOND time on that exact already-reviewed card on the same Vietnam study day -> verify no double-increment!
      const prevReviewedAt = gradedCard.lastReviewedAt;
      await page.waitForTimeout(30);
      const gradedRow = page
        .locator('.surface-subtle')
        .filter({ has: page.getByText(gradedCard.titleVi, { exact: true }) })
        .first();
      await expect(gradedRow).toBeVisible();
      await gradedRow.getByRole('button', { name: /^Nhớ tốt$/i }).click();
      await expect
        .poll(async () => {
          const list = await readAllReviewSchedules(page);
          return list.find((s) => s.id === gradedCard.id)?.lastReviewedAt;
        })
        .not.toBe(prevReviewedAt);

      await page.reload({ waitUntil: 'networkidle' });
      const schedulesAfterDuplicate = await readAllReviewSchedules(page);
      const sameCard = schedulesAfterDuplicate.find((s) => s.id === gradedCard.id)!;
      expect(sameCard.repetitions).toBe(2);
      expect(sameCard.intervalDays).toBe(6);

      const finalSchedules = await readAllReviewSchedules(page);
      for (const [futureId, originalDueAt] of Object.entries(futureIdsAndDueAt)) {
        const found = finalSchedules.find((s) => s.id === futureId);
        expect(found?.dueAt, `Unstudied card ${futureId} dueAt must never be mutated`).toBe(
          originalDueAt,
        );
      }

      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      const dashAfterText = await page
        .locator('.study-side-section', { hasText: /Ôn tập hôm nay/i })
        .innerText();
      expect(dashAfterText).toMatch(/15/);
      expect(dashAfterText).toMatch(/17|2/);

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test('D3.3 & D3.4: 6-question Math micro-checks (no leaked keys, skip, retake, remedial drill destination) & weekly budget 420 -> 60 -> 420', async () => {
    test.setTimeout(180_000);
    const profileDir = prepareIsolatedProfileDir('d3_math_and_budget', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await resetIndexedDbViaUi(page);

      // 1. Open /onboarding and locate the 6-question Math Stage Micro-Check section (#math-micro-check)
      await page.goto('/onboarding', { waitUntil: 'networkidle' });
      const mathSection = page.locator('#math-micro-check');
      await expect(mathSection).toBeVisible();

      // Verify 6 questions exist (numeric + single-choice) and NO answer key / explanation is leaked before submit!
      await expect(mathSection).toContainText(/Batch đặc trưng/i);
      await expect(mathSection).toContainText(/peeking/i);
      const preSubmitHtml = await mathSection.innerText();
      expect(preSubmitHtml).not.toContain('Khai triển Taylor hai phía triệt tiêu');
      expect(preSubmitHtml).not.toContain('50 / (5 × 10)');
      expect(preSubmitHtml).not.toContain('985/1000');

      // Verify skipping / leaving unanswered does NOT falsely inject math remedial drills on /roadmap
      await mathSection.getByRole('button', { name: 'Bỏ qua bước kiểm tra Toán' }).click();
      await expect(mathSection.getByRole('status')).toContainText(/Đã bỏ qua/i);
      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      await expect(page.locator('main')).not.toContainText('Bài bù Toán ngắn (30p)');

      // Return to /onboarding, answer MATH_LINALG & MATH_CALCULUS right, and MATH_PROB_STATS wrong -> triggers drill-math-prob-stats-metrics!
      await page.goto('/onboarding', { waitUntil: 'networkidle' });
      await fillMathMicroCheckItem(page, 'math-mc-linalg-1', 'choice', 0, /Batch đặc trưng/i);
      await fillMathMicroCheckItem(page, 'math-mc-linalg-2', 'numeric', '1.0', /độ tương đồng Cosine/i);
      await fillMathMicroCheckItem(page, 'math-mc-calc-1', 'numeric', '8', /\(2w - 6\)\^2|2w - 6/i);
      await fillMathMicroCheckItem(page, 'math-mc-calc-2', 'choice', 0, /sai phân hữu hạn hai phía/i);
      // Wrong answers on MATH_PROB_STATS
      await fillMathMicroCheckItem(page, 'math-mc-stats-1', 'numeric', '0.10', /1\.000 đơn hàng gian lận/i);
      await fillMathMicroCheckItem(page, 'math-mc-stats-2', 'choice', 1, /10\.000 người\/nhóm/i);

      await mathSection
        .getByRole('button', { name: /Chấm điểm Kiểm tra Toán & Cập nhật lịch/i })
        .click();
      await expect(mathSection.getByRole('status')).toContainText(
        /Kết quả độ sẵn sàng Toán 3 chặng/i,
      );

      // Reload & confirm persistence + remedial drill injected on /roadmap with a real working destination!
      await page.reload({ waitUntil: 'networkidle' });
      await expect(mathSection.getByRole('status')).toContainText(
        /Kết quả độ sẵn sàng Toán 3 chặng/i,
      );
      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      const remedialLink = page
        .locator('main a')
        .filter({ hasText: /Bài bù Toán ngắn \(30p\).*Xác suất/i })
        .first();
      await expect(remedialLink).toBeVisible();
      const remedialHref = await remedialLink.getAttribute('href');
      expect(remedialHref).toBe('/practice/drill-math-prob-stats-metrics');

      // Navigate to the remedial drill destination -> verify real worked summary & self-check question render!
      await remedialLink.click();
      await expect(page).toHaveURL(/\/practice\/drill-math-prob-stats-metrics$/);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('main')).toContainText(/Precision|Recall|98:2|bảng nhầm lẫn/i);
      await expect(page.locator('main')).toContainText(/1\.000 đơn hàng gian lận|Kiểm tra lại|Tự kiểm/i);

      // Retake Math micro-checks with all 6 right -> remedial drill disappears from /roadmap!
      await page.goto('/onboarding', { waitUntil: 'networkidle' });
      await mathSection.getByRole('button', { name: /Làm lại kiểm tra Toán/i }).click();
      await fillMathMicroCheckItem(page, 'math-mc-linalg-1', 'choice', 0, /Batch đặc trưng/i);
      await fillMathMicroCheckItem(page, 'math-mc-linalg-2', 'numeric', '1.0', /độ tương đồng Cosine/i);
      await fillMathMicroCheckItem(page, 'math-mc-calc-1', 'numeric', '8', /\(2w - 6\)\^2|2w - 6/i);
      await fillMathMicroCheckItem(page, 'math-mc-calc-2', 'choice', 0, /sai phân hữu hạn hai phía/i);
      await fillMathMicroCheckItem(page, 'math-mc-stats-1', 'numeric', '0.75', /1\.000 đơn hàng gian lận/i);
      await fillMathMicroCheckItem(page, 'math-mc-stats-2', 'choice', 0, /10\.000 người\/nhóm/i);
      await mathSection
        .getByRole('button', { name: /Chấm điểm Kiểm tra Toán & Cập nhật lịch/i })
        .click();
      await expect(mathSection.getByRole('status')).toContainText(
        /Kết quả độ sẵn sàng Toán 3 chặng/i,
      );

      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      await expect(
        page.locator('main a').filter({ hasText: /Bài bù Toán ngắn \(30p\).*Xác suất/i }),
      ).toHaveCount(0);

      // 2. Weekly budget 420 -> 60 -> 420: verify split parts, zero raw __partN hrefs, zero locked [XONG], and every scheduled link works!
      await page.goto('/settings', { waitUntil: 'networkidle' });
      await page.locator('#profile-budget').fill('60');
      await page.getByRole('button', { name: /Lưu cài đặt/i }).click();
      await expect(page.getByRole('status')).toContainText(/Đã lưu/i);

      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toContainText(/\/ 60 phút/);
      await expect(page.locator('main')).toContainText(/Phần 1\/\d+/);

      const roadmapAudit60 = await page.evaluate(() => {
        const anchors = Array.from(document.querySelectorAll<HTMLAnchorElement>('main .roadmap-timeline a'));
        const hrefs = anchors.map((a) => a.getAttribute('href') ?? '');
        const brokenPartHrefs = hrefs.filter((h) => h.includes('__part'));
        const genericPracticeHrefs = hrefs.filter((h) => h === '/practice');
        const doneBadges = Array.from(document.querySelectorAll('main .roadmap-timeline span'))
          .filter((s) => (s.textContent ?? '').includes('[XONG]'))
          .length;
        return {
          totalLinks: hrefs.length,
          distinctHrefs: Array.from(new Set(hrefs)),
          brokenPartHrefs,
          genericPracticeHrefs,
          doneBadges,
        };
      });

      expect(roadmapAudit60.totalLinks).toBeGreaterThan(50);
      expect(roadmapAudit60.brokenPartHrefs).toEqual([]);
      expect(roadmapAudit60.genericPracticeHrefs).toEqual([]);
      expect(roadmapAudit60.doneBadges).toBe(0);

      // Spot-check distinct route prefixes scheduled at 60 min/wk to guarantee every activity destination renders HTTP 200
      const sampleTargets = [
        roadmapAudit60.distinctHrefs.find((h) => h.startsWith('/learn/')),
        roadmapAudit60.distinctHrefs.find((h) => h.startsWith('/assessments/')),
        roadmapAudit60.distinctHrefs.find((h) => h.startsWith('/projects/')),
        roadmapAudit60.distinctHrefs.find((h) => h.includes('drill') || h.startsWith('/onboarding')),
      ].filter((x): x is string => Boolean(x));

      for (const href of sampleTargets) {
        const res = await page.goto(href, { waitUntil: 'domcontentloaded' });
        expect(res?.status(), `Scheduled destination ${href} must return HTTP 200`).toBe(200);
        await expect(page.locator('main h1')).toBeVisible();
      }

      // Restore weekly budget 60 -> 420 and confirm clean un-split restoration without auto-completing missing parts
      await page.goto('/settings', { waitUntil: 'networkidle' });
      await page.locator('#profile-budget').fill('420');
      await page.getByRole('button', { name: /Lưu cài đặt/i }).click();
      await expect(page.getByRole('status')).toContainText(/Đã lưu/i);

      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toContainText(/\/ 420 phút/);
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toContainText('0 đạt Mastered');

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

async function fillMathMicroCheckItem(
  page: import('@playwright/test').Page,
  itemId: string,
  kind: 'choice' | 'numeric',
  value: number | string,
  promptPattern: RegExp,
): Promise<void> {
  if (kind === 'choice') {
    const byName = page.locator(`input[type="radio"][name*="${itemId}"]`);
    if ((await byName.count()) > 0) {
      await byName.nth(Number(value)).check();
      return;
    }
    const container = page.locator('fieldset, article, div').filter({ hasText: promptPattern }).last();
    await container.getByRole('radio').nth(Number(value)).check();
  } else {
    const byId = page.locator(`input[id*="${itemId}"], input[name*="${itemId}"]`).first();
    if ((await byId.count()) > 0) {
      await byId.fill(String(value));
      return;
    }
    const container = page.locator('fieldset, article, div').filter({ hasText: promptPattern }).last();
    await container.locator('input[type="number"], input[type="text"]').first().fill(String(value));
  }
}
