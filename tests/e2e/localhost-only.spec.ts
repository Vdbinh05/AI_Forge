import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import type { Exercise } from '../../src/types/domain';

const origin = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const exercisesDir = path.resolve(__dirname, '../../content/exercises');
const exercises = readdirSync(exercisesDir)
  .filter((file) => file.endsWith('.json'))
  .flatMap((file) => (
    JSON.parse(readFileSync(path.join(exercisesDir, file), 'utf8')) as { exercises: Exercise[] }
  ).exercises);
const browserExercises = exercises.filter((exercise) =>
  exercise.executionRuntime === 'PYODIDE_BROWSER' && (exercise.testCases?.length ?? 0) > 0,
);
const packageExercises = browserExercises.filter((exercise) =>
  exercise.requiredPackages?.some((name) => name === 'numpy' || name === 'sqlite3'),
);

test.use({ serviceWorkers: 'block' });

async function localhostOnly(context: BrowserContext, page: Page) {
  const external: string[] = [];
  const successful: string[] = [];
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    external.push(url.href);
    return route.abort();
  });
  await context.routeWebSocket('**/*', (route) => {
    if (new URL(route.url()).origin === origin.replace('http:', 'ws:')) {
      route.connectToServer();
    } else {
      external.push(route.url());
      void route.close();
    }
  });
  context.on('response', (response) => {
    if (response.ok()) successful.push(new URL(response.url()).pathname);
  });
  page.on('websocket', (socket) => {
    if (new URL(socket.url()).host !== new URL(origin).host) external.push(socket.url());
  });
  return { external, successful };
}

function runner(page: Page) {
  return page.getByRole('region', { name: 'Kết quả thực thi Python' });
}

async function runCode(page: Page) {
  await page.getByRole('button', { name: 'Chạy code', exact: true }).click();
  await expect(runner(page)).toBeVisible();
  return runner(page);
}

test('core routes, editor and browser Python stay on localhost, including restart and timeout', async ({
  context, page,
}) => {
  const { external, successful } = await localhostOnly(context, page);
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Bàn học' })).toBeVisible();
  await page.getByRole('button', { name: 'Giao diện Tối' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.goto('/learn/lesson-p03-01');
  await expect(page.locator('.katex').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));

  await page.goto('/labs/lab-09-conv2d');
  await expect(page.locator('main svg[role="img"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Padding: 0' }).click();
  await expect(page.getByRole('button', { name: 'Padding: 1' })).toBeVisible();

  await page.goto('/playground');
  await page.getByRole('button', { name: 'Mở Monaco Editor' }).click();
  await expect(page.locator('.monaco-editor')).toBeVisible();
  await expect(page.locator('.monaco-editor .view-lines [class*="mtk"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Dùng khung nhập nhanh' }).click();

  const worker = page.waitForEvent('worker');
  await expect(await runCode(page)).toContainText('a is b: True');
  await worker;

  await page.getByRole('button', { name: /SQLite3 In-Memory/ }).click();
  await expect(await runCode(page)).toContainText('Tổng phút 2 tuần: 760');

  await page.getByRole('button', { name: /Watchdog Timeout/ }).click();
  await expect(await runCode(page)).toContainText('TimeoutError');

  const restartedWorker = page.waitForEvent('worker');
  await page.getByRole('button', { name: /C\+\+ vs Python Reference/ }).click();
  await expect(await runCode(page)).toContainText('a is b: True');
  await restartedWorker;

  await page.goto('/practice/ex-p02-05-numpy-broadcast');
  const numpy = packageExercises.find((exercise) => exercise.id === 'ex-p02-05-numpy-broadcast')!;
  await page.getByRole('textbox', { name: 'Trình soạn thảo mã Python' }).fill(
    numpy.referenceSolution +
      '\nprint(np.array([[1, 2], [3, 4]]) @ np.array([[2], [3]]))',
  );
  const numpyResult = await runCode(page);
  await expect(numpyResult).toContainText('[[ 8]');
  await expect(numpyResult).toContainText('[18]]');
  await expect(numpyResult).toContainText(`${numpy.testCases.length}/${numpy.testCases.length} test case đạt`);

  await page.goto('/practice/ex-p02-09-sqlite-query');
  const sqlite = packageExercises.find((exercise) => exercise.id === 'ex-p02-09-sqlite-query')!;
  await page.getByRole('textbox', { name: 'Trình soạn thảo mã Python' }).fill(sqlite.referenceSolution);
  await expect(await runCode(page)).toContainText(`${sqlite.testCases.length}/${sqlite.testCases.length} test case đạt`);

  expect(successful.some((url) => url.startsWith('/monaco/vs/'))).toBe(true);
  expect(successful.some((url) => url.endsWith('.woff2'))).toBe(true);
  expect(successful.some((url) => url.startsWith('/pyodide/numpy-') && url.endsWith('.whl'))).toBe(true);
  expect(successful.some((url) => url.startsWith('/pyodide/sqlite3-') && url.endsWith('.whl'))).toBe(true);
  expect(external).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('all browser coding exercises including 92 NumPy and SQLite exercises pass in the production Chromium worker', async ({
  context, page,
}) => {
  test.setTimeout(180_000);
  const { external } = await localhostOnly(context, page);
  expect(browserExercises).toHaveLength(289);
  expect(packageExercises).toHaveLength(92);
  // Drive the live worker instance so the test preserves the production bundler's loading mode.
  await page.addInitScript(() => {
    const workers: Worker[] = [];
    Object.defineProperty(window, '__aiForgeWorkers', { value: workers });
    const BrowserWorker = window.Worker;
    window.Worker = class extends BrowserWorker {
      constructor(...args: ConstructorParameters<typeof Worker>) {
        super(...args);
        workers.push(this);
      }
    };
  });
  await page.goto('/playground');
  const productionWorker = page.waitForEvent('worker');
  await expect(await runCode(page)).toContainText('a is b: True');
  const { url: workerUrl } = await productionWorker.then((worker) => ({ url: worker.url() }));
  expect(new URL(workerUrl).origin).toBe(origin);

  const messages = browserExercises.map((exercise) => ({
    id: exercise.id,
    code: exercise.referenceSolution,
    stdin: exercise.stdinDefault ?? '',
    requiredPackages: exercise.requiredPackages,
    testCases: exercise.testCases,
  }));

  const outcomes = await page.evaluate(async (messages) => {
    const { __aiForgeWorkers: workers } = window as Window & { __aiForgeWorkers?: Worker[] };
    if (workers?.length !== 1) throw new Error('Expected one production worker for the playground');
    const worker = workers[0]!;
    type ResultMessage = {
      id: string;
      type: string;
      error?: string;
      stderr?: string;
      testResults?: { id: string; passed: boolean; error: string }[];
    };
    const results: ResultMessage[] = [];
    try {
      for (const message of messages) {
        results.push(await new Promise<ResultMessage>((resolve, reject) => {
          let watchdog: number;
          const cleanup = () => {
            clearTimeout(watchdog);
            worker.removeEventListener('message', onResult);
            worker.removeEventListener('error', onError);
          };
          function onResult(event: MessageEvent<ResultMessage>) {
            if (event.data.id !== message.id) return;
            cleanup();
            resolve(event.data);
          }
          function onError(event: ErrorEvent) {
            cleanup();
            reject(new Error(`${message.id}: ${event.message}`));
          }
          watchdog = window.setTimeout(() => {
            cleanup();
            reject(new Error(`Timed out running ${message.id} in Chromium`));
          }, 8_000);
          worker.addEventListener('message', onResult);
          worker.addEventListener('error', onError);
          worker.postMessage({ ...message, type: 'RUN' });
        }));
      }
      return results;
    } finally {
      worker.terminate();
    }
  }, messages);

  expect(outcomes).toHaveLength(messages.length);
  const failures = outcomes.flatMap((outcome, index) => {
    const expected = messages[index]!;
    const tests = outcome.testResults ?? [];
    const correctSuite = tests.map((result) => result.id).join() === expected.testCases.map((tc) => tc.id).join();
    if (outcome.type === 'RESULT' && !outcome.stderr && correctSuite && tests.every((result) => result.passed)) {
      return [];
    }
    return [{ expectedId: expected.id, ...outcome }];
  });
  expect(failures).toEqual([]);
  expect(external).toEqual([]);
});

test('missing package is a local setup error and the worker can retry', async ({ context, page }) => {
  const { external } = await localhostOnly(context, page);
  const sqliteRoute = '**/pyodide/sqlite3-*.whl';
  await context.route(sqliteRoute, (route) => route.fulfill({ status: 404, body: 'missing fixture' }));
  await page.goto('/playground');
  await page.getByRole('button', { name: /SQLite3 In-Memory/ }).click();

  const failed = await runCode(page);
  await expect(failed).toContainText('Trạng thái: error');
  await expect(failed).toContainText('Không tải được gói Pyodide cục bộ (sqlite3)');
  await expect(failed).toContainText('npm.cmd run sync:assets');

  await context.unroute(sqliteRoute);
  await expect(await runCode(page)).toContainText('Tổng phút 2 tuần: 760');
  expect(external).toEqual([]);
});
