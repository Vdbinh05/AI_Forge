import { expect, test, type Page } from '@playwright/test';
import assessments from '../../content/assessments/ASSESSMENTS.json';

const nextLesson = (page: Page) => page.getByRole('link', { name: /Học tiếp:/i });
const savedIndependently = 'Chính xác! Đã ghi nhận thực hành độc lập.';

async function readCurrentLesson(page: Page, id: string) {
  await expect(nextLesson(page)).toHaveAttribute('href', `/learn/${id}`);
  await nextLesson(page).click();
  await expect(page).toHaveURL(new RegExp(`/learn/${id}$`));
  await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).click();
  await expect(page.getByRole('button', { name: 'Đã đọc (LEARNING)' })).toBeVisible();
}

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

test('Học tiếp survives diagnostic, sequential lessons, reload, reopen and JSON restore', async ({ page, browser, context }, testInfo) => {
  await page.goto('/dashboard');
  await readCurrentLesson(page, 'lesson-p00-01');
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
      await expect(fieldset.getByText(/Đạt 2\/2 test cases/i)).toBeVisible();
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
  await expect(codeFieldset.getByText(/Đạt 2\/2 test cases/i)).toBeVisible();
  await diagnosticSubmit.click();
  await expect(diagnosticResult).toContainText('lesson-p01-09');

  await page.goto('/dashboard');
  await readCurrentLesson(page, 'lesson-eng-01');
  await page.goto('/dashboard');
  await readCurrentLesson(page, 'lesson-p01-09');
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
  const path = testInfo.outputPath('progress-backup.json');
  await download.saveAs(path);

  const restoreContext = await browser.newContext({ baseURL: testInfo.project.use.baseURL });
  try {
    const restored = await restoreContext.newPage();
    await restored.goto('/settings');
    await restored.locator('input[type="file"]').setInputFiles(path);
    await expect(restored.getByRole('status')).toContainText('Đã khôi phục toàn bộ tiến độ');
    await restored.goto('/dashboard');
    await expect(nextLesson(restored)).toHaveAttribute('href', '/learn/lesson-p01-10');
    await nextLesson(restored).click();
    await expect(restored).toHaveURL(/\/learn\/lesson-p01-10$/);
  } finally {
    await restoreContext.close();
  }
});
