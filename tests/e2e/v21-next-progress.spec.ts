import { expect, test, type Page } from '@playwright/test';
import assessments from '../../content/assessments/ASSESSMENTS.json';
import { seedPriorCurriculumProgress } from './curriculumFixture';

const nextLesson = (page: Page) => page.getByRole('link', { name: /Học tiếp:/i });
const savedIndependently = 'Chính xác! Đã ghi nhận thực hành độc lập.';

test('Học tiếp persists an attempt atomically after IndexedDB abort and retry', async ({ page }) => {
  await page.addInitScript(() => {
    const originalPut = IDBObjectStore.prototype.put;
    let failOnce = true;
    IDBObjectStore.prototype.put = function (value, key) {
      const request = originalPut.call(this, value, key);
      if (failOnce && this.name === 'lessonProgress' && value.masteryState === 'PRACTICED') {
        failOnce = false;
        this.transaction.abort();
      }
      return request;
    };
  });

  // Solve 1/2 core exercises of lesson-p00-01 first -> stays LEARNING
  await page.goto('/practice/ex-p00-01-hello-budget');
  await page
    .locator('#code-editor-ex-p00-01-hello-budget')
    .fill('def remaining_budget(spent_minutes):\n    return max(0, 420 - spent_minutes)\n');
  await page.getByRole('button', { name: 'Chạy code', exact: true }).click();
  await expect(page.getByText(/test case đạt/i)).toBeVisible({ timeout: 30_000 });

  // Solve 2/2 core exercise -> first put(PRACTICED) aborts atomically, retry commits cleanly
  await page.goto('/practice/ex-p00-01-predict-budget');
  await page.getByRole('radiogroup').getByRole('radio').nth(1).check();
  const check = page.getByRole('button', { name: 'Kiểm tra dự đoán' });
  await check.click();
  await expect(page.getByRole('alert').filter({ hasText: 'Chưa lưu được lần làm bài' })).toBeVisible();
  await expect(page.getByText(savedIndependently)).toHaveCount(0);

  await check.click();
  await expect(page.getByText(savedIndependently)).toBeVisible();
  await page.goto('/dashboard');
  await expect(nextLesson(page)).toHaveAttribute('href', '/onboarding');
  const attempts = await page.evaluate(async () => {
    const open = indexedDB.open('AIForgeV2DB');
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const store = database.transaction('codingAttempts').objectStore('codingAttempts');
      const count = store.index('exerciseId').count('ex-p00-01-predict-budget');
      return await new Promise<number>((resolve, reject) => {
        count.onsuccess = () => resolve(count.result);
        count.onerror = () => reject(count.error);
      });
    } finally {
      database.close();
    }
  });
  expect(attempts).toBe(1);
});

test('Học tiếp blocks reading-only bypass and survives diagnostic, sequential lessons, reload, reopen and JSON restore', async ({
  page,
  browser,
  context,
}, testInfo) => {
  await page.goto('/dashboard');
  await expect(nextLesson(page)).toHaveAttribute('href', '/learn/lesson-p00-01');
  await nextLesson(page).click();
  await expect(page).toHaveURL(/\/learn\/lesson-p00-01$/);

  // V3-ACAD-002: Marking lesson as read alone MUST NOT advance Học tiếp past lesson-p00-01
  await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).click();
  await expect(page.getByRole('button', { name: 'Đã đọc (LEARNING)' })).toBeVisible();
  await page.goto('/dashboard');
  await expect(nextLesson(page)).toHaveAttribute('href', '/learn/lesson-p00-01');

  // Complete both core exercises of lesson-p00-01 -> advances to /onboarding
  await page.goto('/learn/lesson-p00-01');
  const p00Code = page.locator('#code-editor-ex-p00-01-hello-budget');
  await p00Code.fill('def remaining_budget(spent_minutes):\n    return max(0, 420 - spent_minutes)\n');
  await page
    .locator('article', { has: p00Code })
    .getByRole('button', { name: 'Chạy code', exact: true })
    .click();
  await expect(page.locator('article', { has: p00Code }).getByText(/test case đạt/i)).toBeVisible({
    timeout: 30_000,
  });
  const p00Predict = page.locator('article', { has: page.locator('input[name="ex-ex-p00-01-predict-budget"]') });
  await p00Predict.getByRole('radio').nth(1).check();
  await p00Predict.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();
  await expect(p00Predict.getByText(savedIndependently)).toBeVisible();

  await page.goto('/dashboard');
  await expect(nextLesson(page)).toHaveAttribute('href', '/onboarding');
  await nextLesson(page).click();
  await expect(page).toHaveURL(/\/onboarding$/);

  const diagnostic = assessments.assessments.find((item) => item.id === 'assess-diag-00')!;
  for (const question of diagnostic.questions) {
    if (question.type === 'SINGLE_CHOICE') {
      await page.locator(`input[name="diag-${question.id}"]`).nth(question.correctIndex!).check();
    } else if (question.type === 'NUMERIC') {
      await page.locator(`#num-${question.id}`).fill(String(question.numericAnswer));
    } else if (question.type === 'CODE_DEBUG') {
      const fieldset = page.locator('fieldset', { hasText: 'count_positive' });
      await fieldset.locator('textarea').fill(question.referenceSolution!);
      await fieldset.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i }).click();
      await expect(fieldset.getByText(/Đạt 3\/3 test cases/i)).toBeVisible();
    }
  }
  const codeQuestion = diagnostic.questions.find((question) => question.type === 'CODE_DEBUG')!;
  const codeFieldset = page.locator('fieldset', { hasText: 'count_positive' });
  const diagnosticSubmit = page.getByRole('button', { name: /Nộp bài chẩn đoán/i });
  const diagnosticResult = page.getByLabel('Kết quả chẩn đoán đầu vào');
  await codeFieldset.locator('textarea').fill('def count_positive(nums): return 0');
  await diagnosticSubmit.click();
  await expect(diagnosticResult).toContainText('lesson-p01-01');

  await codeFieldset.locator('textarea').fill(codeQuestion.referenceSolution!);
  await codeFieldset.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i }).click();
  await expect(codeFieldset.getByText(/Đạt 3\/3 test cases/i)).toBeVisible();
  await diagnosticSubmit.click();
  await expect(diagnosticResult).toContainText('lesson-p01-09');

  // Complete lesson-eng-01 core exercises
  await page.goto('/dashboard');
  await expect(nextLesson(page)).toHaveAttribute('href', '/learn/lesson-eng-01');
  await nextLesson(page).click();
  const engMcq = page.locator('article', { has: page.locator('input[name="ex-ex-eng-01-mcq-err-meaning"]') });
  await engMcq.getByRole('radio').nth(3).check();
  await engMcq.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();
  await expect(engMcq.getByText(savedIndependently)).toBeVisible();
  const engCode = page.locator('#code-editor-ex-eng-01-coldstart-err-parser');
  await engCode.fill(
    "def classify_py_error(err_line: str) -> str:\n    exc = err_line.split(':', 1)[0].strip()\n    return {'TypeError': 'TYPE_MISMATCH', 'ValueError': 'VALUE_FORMAT', 'IndexError': 'INDEX_BOUNDS', 'NameError': 'MISSING_NAME'}.get(exc, 'OTHER')\n",
  );
  await page
    .locator('article', { has: engCode })
    .getByRole('button', { name: 'Chạy code', exact: true })
    .click();
  await expect(page.locator('article', { has: engCode }).getByText(/test case đạt/i)).toBeVisible();

  // Complete lesson-p01-09 core exercises
  await page.goto('/dashboard');
  await expect(nextLesson(page)).toHaveAttribute('href', '/learn/lesson-p01-09');
  await nextLesson(page).click();
  const p09Debug = page.locator('#code-editor-ex-p01-09-fix-mutable-default');
  await p09Debug.fill(
    'def log_step(loss: float, history: list[float] | None = None) -> list[float]:\n    if history is None:\n        history = []\n    history.append(loss)\n    return history\n',
  );
  await page
    .locator('article', { has: p09Debug })
    .getByRole('button', { name: 'Chạy code', exact: true })
    .click();
  await expect(page.locator('article', { has: p09Debug }).getByText(/test case đạt/i)).toBeVisible();

  const p09Predict = page.locator('article', {
    has: page.locator('input[name="ex-ex-p01-09-predict-default-trap"]'),
  });
  await p09Predict.getByRole('radio').nth(3).check();
  await p09Predict.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();
  await expect(p09Predict.getByText(savedIndependently)).toBeVisible();

  const p09Cold = page.locator('#code-editor-ex-p01-09-coldstart-typed-config');
  await p09Cold.fill(
    'def build_run_config(model_name: str, tags: list[str] | None = None, **hparams) -> dict:\n    safe_tags = ["baseline"] if tags is None else [*tags, "verified"]\n    return {"model": model_name, "tags": safe_tags, "hparams": dict(hparams)}\n',
  );
  await page
    .locator('article', { has: p09Cold })
    .getByRole('button', { name: 'Chạy code', exact: true })
    .click();
  await expect(page.locator('article', { has: p09Cold }).getByText(/test case đạt/i)).toBeVisible();

  await page.goto('/dashboard');
  await expect(nextLesson(page)).toHaveAttribute('href', '/learn/lesson-p01-10');
  await page.reload();
  await expect(nextLesson(page)).toHaveAttribute('href', '/learn/lesson-p01-10');
  await page.close();

  const reopened = await context.newPage();
  await reopened.goto('/dashboard');
  await expect(nextLesson(reopened)).toHaveAttribute('href', '/learn/lesson-p01-10');
  await reopened.goto('/settings');
  const [download] = await Promise.all([
    reopened.waitForEvent('download'),
    reopened.getByRole('button', { name: 'Xuất bản sao lưu JSON' }).click(),
  ]);
  const backupPath = testInfo.outputPath('progress-backup.json');
  await download.saveAs(backupPath);

  const restoreContext = await browser.newContext({ baseURL: testInfo.project.use.baseURL });
  try {
    const restored = await restoreContext.newPage();
    await restored.goto('/settings');
    await restored.locator('input[type="file"]').setInputFiles(backupPath);
    await expect(restored.getByRole('status')).toContainText('Đã khôi phục toàn bộ tiến độ');
    await restored.goto('/dashboard');
    await expect(nextLesson(restored)).toHaveAttribute('href', '/learn/lesson-p01-10');
    await nextLesson(restored).click();
    await expect(restored).toHaveURL(/\/learn\/lesson-p01-10$/);
  } finally {
    await restoreContext.close();
  }
});

test('Wave 3A: L6 solution reveal persists across reload, caps mastery at ASSESSMENT_PASSED, and variant exercise redeems MASTERED', async ({
  page,
}) => {
  await page.goto('/settings');
  await expect(page.locator('#profile-name')).toBeVisible();
  await seedPriorCurriculumProgress(page, 'lesson-p02-01');

  // Clear lesson-p01-01 attempts so we test live L6 taint + reload + variant redemption on lesson-p01-01
  await page.evaluate(async () => {
    const open = indexedDB.open('AIForgeV2DB');
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tx = database.transaction(['codingAttempts', 'lessonProgress', 'exerciseStates'], 'readwrite');
    const store = tx.objectStore('codingAttempts');
    const allReq = store.getAll();
    allReq.onsuccess = () => {
      for (const item of allReq.result as { id: string; lessonId: string }[]) {
        if (item.lessonId === 'lesson-p01-01') store.delete(item.id);
      }
    };
    tx.objectStore('lessonProgress').delete('lesson-p01-01');
    tx.objectStore('exerciseStates').clear();
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => {
        database.close();
        resolve();
      };
      tx.onabort = () => {
        database.close();
        reject(tx.error);
      };
    });
  });

  await page.goto('/learn/lesson-p01-01');
  const debugPanel = page.locator('section[aria-label*="Sửa lỗi Aliasing"]');
  for (const lvl of [1, 2, 3, 4, 5]) {
    await debugPanel.getByRole('button', { name: new RegExp(`Mở gợi ý cấp L${lvl}`) }).click();
  }
  await debugPanel.getByRole('button', { name: /Xem lời giải đối chiếu \(L6\)/i }).click();
  await debugPanel.getByRole('button', { name: 'Xác nhận mở L6' }).click();
  await expect(debugPanel.getByText(/Đã mở(?: lời giải)? L6 — lưu vết lâu dài/i)).toBeVisible();

  // Reload page (F5): L6 reveal state MUST persist from Dexie exerciseStates!
  await page.reload();
  await expect(debugPanel.getByText(/Đã mở(?: lời giải)? L6 — lưu vết lâu dài/i)).toBeVisible();

  // Solve all 3 core exercises (with debug-alias tainted by L6)
  const predictCard = page.locator('article', {
    has: page.locator('input[name="ex-ex-p01-01-predict-alias"]'),
  });
  await predictCard.getByRole('radio', { name: '256 True' }).check();
  await predictCard.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();
  await expect(predictCard.getByText(savedIndependently)).toBeVisible();

  await debugPanel
    .locator('#code-editor-ex-p01-01-debug-alias')
    .fill(
      'def add_tag_safely(tags, new_tag):\n    updated = tags.copy()\n    updated.append(new_tag)\n    return updated\n',
    );
  await debugPanel.getByRole('button', { name: 'Chạy code', exact: true }).click();
  await expect(debugPanel.getByText('3/3 test case đạt')).toBeVisible({ timeout: 30_000 });

  const coldPanel = page.locator('section[aria-label*="Tự viết hàm nhân bản danh sách"]');
  await coldPanel
    .locator('#code-editor-ex-p01-01-clone-and-tag')
    .fill(
      'def clone_and_audit(items, extra_item):\n    cloned = items.copy()\n    equal_before = cloned == items\n    same_obj = cloned is items\n    cloned.append(extra_item)\n    return [cloned, equal_before, same_obj]\n',
    );
  await coldPanel.getByRole('button', { name: 'Chạy code', exact: true }).click();
  await expect(coldPanel.getByText('3/3 test case đạt')).toBeVisible();

  // Even though assess-p01-mastery is passed, L6 taint caps lesson-p01-01 at ASSESSMENT_PASSED!
  await expect(page.getByText(/Trạng thái: ASSESSMENT_PASSED/i)).toBeVisible();

  // Solving linked variant cleanly (no L5/L6) redeems independent credit -> MASTERED!
  const variantCode = page.locator('#code-editor-ex-p01-01-variant-safe-replace');
  await variantCode.fill(
    'def with_first_lr(lrs, new_first):\n    out = lrs.copy()\n    out[0] = new_first\n    return out\n',
  );
  await page
    .locator('article', { has: variantCode })
    .getByRole('button', { name: 'Chạy code', exact: true })
    .click();
  await expect(page.locator('article', { has: variantCode }).getByText('3/3 test case đạt')).toBeVisible();
  await expect(page.getByText(/Trạng thái: MASTERED/i)).toBeVisible();
});
