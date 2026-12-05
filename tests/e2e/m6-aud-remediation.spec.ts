import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { seedPriorCurriculumProgress } from './curriculumFixture';

const EX05_REF_SOLUTION = `import torch

def gd_step_pytorch(w_init: float, lr: float = 0.2, steps: int = 30) -> float:
    w = torch.tensor([w_init], dtype=torch.float32, requires_grad=True)
    for _ in range(steps):
        loss = (w - 3.0) ** 2
        loss.backward()
        with torch.no_grad():
            w -= lr * w.grad
        w.grad.zero_()
    return float(w.item())
`;

const EX05_COLD_SOLUTION = `import torch

def autograd_quadratic_grad(A: torch.Tensor, x: torch.Tensor) -> torch.Tensor:
    w = x.detach().clone().float().requires_grad_(True)
    loss = 0.5 * torch.dot(w, A.detach().float() @ w)
    loss.backward()
    return w.grad.detach()
`;

const P05_Q7_REF_SOLUTION = `import math

def stable_log_softmax_nll(logits: list[float], target_idx: int) -> float:
    m = max(logits)
    exps = [math.exp(z - m) for z in logits]
    prob = exps[target_idx] / sum(exps)
    return -math.log(prob)
`;

test.describe('Milestone 6 Cycle 1 Browser Regressions (AUD-01, AUD-02, AUD-04, AUD-08)', () => {
  test('AUD-04, AUD-01, AUD-02 & AUD-08 end-to-end negative & positive flows', async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Clean IndexedDB state
    await page.goto('/settings', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Xóa toàn bộ tiến độ/i }).click();
    await page.getByRole('button', { name: /Đồng ý xóa toàn bộ/i }).click();
    await expect(page.getByRole('status')).toContainText(/đặt lại toàn bộ/i);

    // 1. AUD-04: Wrong MCQ/PREDICT_OUTPUT keeps explanationVi hidden until explicit reveal, locking independent credit
    await page.goto('/practice/ex-p00-01-predict-budget', { waitUntil: 'networkidle' });
    await page.getByRole('radiogroup').getByRole('radio').nth(0).check(); // wrong: "1 1"
    await page.getByRole('button', { name: /Kiểm tra dự đoán/i }).click();
    await expect(page.locator('main')).toContainText('Chưa đúng — hãy trace lại từng dòng code');
    await expect(page.locator('main')).not.toContainText('chia nguyên cho');
    const revealBtn = page.getByRole('button', { name: /Xem giải thích & đáp án/i });
    await expect(revealBtn).toBeVisible();

    await revealBtn.click();
    await expect(page.locator('main')).toContainText('chia nguyên cho');
    await page.getByRole('radiogroup').getByRole('radio').nth(1).check(); // right: "1.5 1" after reveal
    await page.getByRole('button', { name: /Kiểm tra dự đoán/i }).click();
    await expect(page.locator('main')).toContainText(
      'đã mở giải thích trước khi chọn lại — không tính tự giải độc lập',
    );

    // 2. AUD-01: LOCAL_RTX4060_GPU lesson rejects forged receipt & accepts real verify:exercise receipt -> PRACTICED
    const tmpDir = mkdtempSync(path.join(tmpdir(), 'aiforge-e2e-aud01-'));
    let realReceipt = '';
    let realColdReceipt = '';
    try {
      const refPath = path.join(tmpDir, 'solution.py');
      writeFileSync(refPath, EX05_REF_SOLUTION, 'utf8');
      const cliRes = spawnSync(
        'node',
        ['scripts/verify-exercise/verify.mjs', 'ex-p05-01-debug-zero-grad', refPath],
        { cwd: process.cwd(), encoding: 'utf8' },
      );
      expect(cliRes.status, `CLI error: ${cliRes.stderr}\n${cliRes.stdout}`).toBe(0);
      realReceipt =
        (cliRes.stdout ?? '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .find((l) => l.startsWith('AIFORGE-RECEIPT-V1:ex-p05-01-debug-zero-grad:')) ?? '';
      expect(realReceipt).toBeTruthy();

      const coldPath = path.join(tmpDir, 'cold.py');
      writeFileSync(coldPath, EX05_COLD_SOLUTION, 'utf8');
      const coldCli = spawnSync(
        'node',
        ['scripts/verify-exercise/verify.mjs', 'ex-p05-01-coldstart-autograd-quad', coldPath],
        { cwd: process.cwd(), encoding: 'utf8' },
      );
      expect(coldCli.status, `CLI error: ${coldCli.stderr}\n${coldCli.stdout}`).toBe(0);
      realColdReceipt =
        (coldCli.stdout ?? '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .find((l) => l.startsWith('AIFORGE-RECEIPT-V1:ex-p05-01-coldstart-autograd-quad:')) ?? '';
      expect(realColdReceipt).toBeTruthy();
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }

    await page.goto('/learn/lesson-p05-01', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Đánh dấu đã đọc/i }).click();
    await expect(page.getByText(/Trạng thái: LEARNING/i)).toBeVisible();

    // Debug panel must block Pyodide Run & reject mismatched editor code hash AND forged signature while keeping LEARNING
    const debugPanel = page.locator('section[aria-label*="Sửa lỗi Autograd"]');
    await expect(debugPanel.getByRole('button', { name: /Chạy code/i })).toBeDisabled();
    const receiptInput = page.locator('#local-receipt-ex-p05-01-debug-zero-grad');

    // V3-ACAD-009: Authentic receipt MUST fail while editor code != verified code (codeSha256Prefix mismatch)
    await receiptInput.fill(realReceipt);
    await debugPanel.getByRole('button', { name: /Xác minh biên lai cục bộ/i }).click();
    await expect(debugPanel.getByRole('status')).toContainText('không khớp với tệp đã tạo biên lai');
    await expect(page.getByText(/Trạng thái: LEARNING/i)).toBeVisible();

    // Fill matching verified code, then test forged HMAC signature -> rejected with signature mismatch
    await debugPanel.locator('#code-editor-ex-p05-01-debug-zero-grad').fill(EX05_REF_SOLUTION);
    const forgedSameHash = `${realReceipt.slice(0, -24)}000000000000000000000000`;
    await receiptInput.fill(forgedSameHash);
    await debugPanel.getByRole('button', { name: /Xác minh biên lai cục bộ/i }).click();
    await expect(debugPanel.getByRole('status')).toContainText('Chữ ký biên lai không khớp');
    await expect(page.getByText(/Trạng thái: LEARNING/i)).toBeVisible();

    // Paste authentic CLI receipt with matching editor code -> verifies 1/2 core exercises (stays LEARNING until 2/2)
    await receiptInput.fill(realReceipt);
    await debugPanel.getByRole('button', { name: /Xác minh biên lai cục bộ/i }).click();
    await expect(debugPanel.getByRole('status')).toContainText('Đã xác minh biên lai cục bộ hợp lệ');
    await expect(page.getByText(/Trạng thái: LEARNING/i)).toBeVisible();

    // Solve 2/3 core exercise (PREDICT_OUTPUT) -> still LEARNING until 3/3 core exercise is also verified
    await page.getByRole('radiogroup').getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Kiểm tra dự đoán/i }).click();
    await expect(page.locator('main')).toContainText('Chính xác! Đã ghi nhận thực hành độc lập.');
    await expect(page.getByText(/Trạng thái: LEARNING/i)).toBeVisible();

    // Verify 3/3 core exercise (ex-p05-01-coldstart-autograd-quad) -> elevates lesson-p05-01 to PRACTICED
    const coldEditor = page.locator('#code-editor-ex-p05-01-coldstart-autograd-quad');
    await coldEditor.fill(EX05_COLD_SOLUTION);
    await page.locator('#local-receipt-ex-p05-01-coldstart-autograd-quad').fill(realColdReceipt);
    await page
      .locator('article', { has: coldEditor })
      .getByRole('button', { name: /Xác minh biên lai cục bộ/i })
      .click();
    await expect(page.getByText(/Trạng thái: PRACTICED/i)).toBeVisible();

    // 3. AUD-02: MASTERY_GATE fails weak 16-char rubric AND fails if CODE_DEBUG is unpassed even with >=80% score
    await seedPriorCurriculumProgress(page, 'assess-p05-mastery');
    await page.goto('/assessments/assess-p05-mastery', { waitUntil: 'networkidle' });
    const rubricDetails = page.locator('details', { hasText: /Tiêu chí tự đối chiếu/i });
    await expect(rubricDetails).toBeVisible();
    await expect(rubricDetails).not.toHaveAttribute('open', '');

    await page.locator('fieldset', { hasText: 'Câu 1/7' }).getByRole('radio').nth(0).check();
    const q2 = page.locator('fieldset', { hasText: 'Câu 2/7' });
    await q2.getByRole('checkbox').nth(0).check();
    await q2.getByRole('checkbox').nth(1).check();
    await q2.getByRole('checkbox').nth(3).check();
    await page.getByLabel('Đáp án số cho câu 3').fill('65');
    await page.locator('fieldset', { hasText: 'Câu 4/7' }).getByRole('radio').nth(3).check();
    await page.locator('fieldset', { hasText: 'Câu 5/7' }).getByRole('radio').nth(1).check();

    // Weak 16-char filler + unpassed CODE_DEBUG -> both rejected
    await page.getByLabel('Giải thích tự viết câu 6').fill('ok 1234567890123');
    await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
    await expect(page.locator('main')).toContainText('CHƯA ĐẠT (CẦN ÔN LẠI)');
    await expect(page.locator('main [role="alert"]')).toContainText(/Chưa đạt điều kiện bắt buộc.*0\/1/);
    await expect(page.locator('main')).toContainText('Câu 6: Sai');

    // Substantive >=40-char domain explanation STILL fails MASTERY_GATE when CODE_DEBUG is unpassed
    await page
      .getByLabel('Giải thích tự viết câu 6')
      .fill(
        'Autograd cộng dồn gradient vào .grad qua mỗi lần backward nên quên zero_grad sẽ làm bước cập nhật sai lệch, còn BatchNorm với batch_size bằng 1 không chuẩn hóa được.',
      );
    await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
    await expect(page.locator('main')).toContainText('CHƯA ĐẠT (CẦN ÔN LẠI)');
    await expect(page.locator('main [role="alert"]')).toContainText(/Chưa đạt điều kiện bắt buộc.*0\/1/);
    await expect(page.locator('main')).toContainText('Câu 6: Đúng');

    // Solve CODE_DEBUG via Pyodide -> passes MASTERY_GATE!
    await page.getByLabel('Mã Python cho câu 7').fill(P05_Q7_REF_SOLUTION);
    await page.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i }).click();
    await expect(page.getByText(/Đạt \d+\/\d+ test cases/i)).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
    await expect(page.locator('main')).toContainText(/100% — ĐẠT CỔNG MASTERY/i);

    // Return to GPU lesson: with 2/2 core exercises solved independently + gate passed -> MASTERED!
    await page.goto('/learn/lesson-p05-01', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Trạng thái: MASTERED/i)).toBeVisible();

    // 4. AUD-08: QUICK_REVIEW placement routes to lesson-p01-09 & updates /dashboard CTA dynamically
    await page.goto('/settings', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Xóa toàn bộ tiến độ/i }).click();
    await page.getByRole('button', { name: /Đồng ý xóa toàn bộ/i }).click();
    await expect(page.getByRole('status')).toContainText(/đặt lại toàn bộ/i);

    await page.goto('/onboarding', { waitUntil: 'networkidle' });
    await page.selectOption('#ai-habit-select', 'never');
    await page.locator('input[name="diag-diag-d1-1"]').nth(0).check();
    await page.locator('#num-diag-d1-2').fill('14');
    await page.locator('input[name="diag-diag-d1-3"]').nth(2).check();
    await page.locator('input[name="diag-diag-d2-1"]').nth(2).check();
    await page.locator('input[name="diag-diag-d2-2"]').nth(1).check();
    await page.locator('input[name="diag-diag-d2-3"]').nth(1).check();
    await page.locator('input[name="diag-diag-d2-4"]').nth(3).check();
    await page.locator('input[name="diag-diag-d3-1"]').nth(1).check();
    await page
      .locator('fieldset', { hasText: 'Chuyển logic C++ sang Python' })
      .locator('textarea')
      .fill('def count_positive(nums: list[int]) -> int:\n    return sum(1 for x in nums if x > 0)\n');
    await page
      .locator('fieldset', { hasText: 'Chuyển logic C++ sang Python' })
      .getByRole('button', { name: /Chạy & Kiểm tra Test Case/i })
      .click();
    await expect(page.getByText(/Đạt \d+\/\d+ test cases/i)).toBeVisible({ timeout: 30_000 });
    await page.locator('input[name="diag-diag-d3-3"]').nth(2).check();
    await page.locator('input[name="diag-diag-d7-1"]').nth(0).check();
    await page.locator('input[name="diag-diag-d7-2"]').nth(2).check();

    await page.getByRole('button', { name: /Nộp bài chẩn đoán/i }).click();
    const diagSection = page.getByLabel('Kết quả chẩn đoán đầu vào');
    await expect(diagSection).toContainText('lesson-p01-09');

    // /roadmap omits Phase 1 basics (p01-01..08) and renders lesson-p01-09 link cleanly
    await page.goto('/roadmap', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText(/bắt đầu từ p01-09/i);
    await expect(page.locator('main a[href="/learn/lesson-p01-09"]')).toBeVisible();
    await expect(page.locator('main a[href="/learn/lesson-p01-01"]')).toHaveCount(0);
    await expect(page.locator('main a[href="/learn/lesson-p01-08"]')).toHaveCount(0);

    // Before all core exercises of lesson-p00-01 are practiced, /dashboard recommends lesson-p00-01; solving 1/2 keeps p00-01; solving 2/2 skips p01-01..08 to lesson-eng-01
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await expect(page.locator('main a', { hasText: /Học tiếp:/i }).first()).toHaveAttribute(
      'href',
      '/learn/lesson-p00-01',
    );
    await page.goto('/practice/ex-p00-01-predict-budget', { waitUntil: 'networkidle' });
    await page.getByRole('radiogroup').getByRole('radio').nth(1).check();
    await page.getByRole('button', { name: /Kiểm tra dự đoán/i }).click();
    await expect(page.locator('main')).toContainText('Chính xác! Đã ghi nhận thực hành độc lập.');

    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await expect(page.locator('main a', { hasText: /Học tiếp:/i }).first()).toHaveAttribute(
      'href',
      '/learn/lesson-p00-01',
    );

    await page.goto('/practice/ex-p00-01-hello-budget', { waitUntil: 'networkidle' });
    await page
      .locator('#code-editor-ex-p00-01-hello-budget')
      .fill('def remaining_budget(spent_minutes):\n    return max(0, 420 - spent_minutes)\n');
    await page.getByRole('button', { name: /Chạy code/i }).click();
    await expect(page.getByText(/test case đạt/i)).toBeVisible({ timeout: 30_000 });

    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    const updatedCtaHref = await page
      .locator('main a', { hasText: /Học tiếp:/i })
      .first()
      .getAttribute('href');
    expect(updatedCtaHref).toBe('/learn/lesson-eng-01');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
