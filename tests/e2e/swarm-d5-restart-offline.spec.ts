import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { test, expect, chromium } from '@playwright/test';
import { ARTIFACT_SCREENSHOT_DIR, prepareIsolatedProfileDir } from './swarmTestHelpers';

const REPO_ROOT = path.resolve(__dirname, '../..');
const DEFAULT_BASE = process.env.BASE_URL ?? 'http://127.0.0.1:3000';

async function isTcpPortBusy(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function waitForHttpReady(origin: string, timeoutMs = 45_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${origin}/dashboard`);
      if (res.ok) return;
    } catch {
      // still booting
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for production Next.js server at ${origin}`);
}

function startProductionServer(port: number): ChildProcess {
  const nextBin = path.join(REPO_ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
  return spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: REPO_ROOT,
    stdio: 'pipe',
    windowsHide: true,
  });
}

async function stopProductionServer(child: ChildProcess, port: number): Promise<void> {
  if (!child.pid) return;
  try {
    child.kill('SIGTERM');
  } catch {
    // ignore if already exited
  }
  if (process.platform === 'win32') {
    spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {
      windowsHide: true,
      stdio: 'ignore',
    });
  }

  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (!(await isTcpPortBusy(port))) return;
    try {
      child.kill('SIGKILL');
    } catch {
      // ignore
    }
    await new Promise((r) => setTimeout(r, 250));
  }
}

test.describe('Section D5 — Real Production Server Stop/Restart Persistence & Loopback-Only Offline Pyodide', () => {
  test('D5.1: Real server process stop & restart on same 127.0.0.1 origin with persistent disk profile preserves exact lesson & progress on "Học tiếp"', async () => {
    test.setTimeout(180_000);

    // Use requested port (3000 when run standalone via AIFORGE_RESTART_PORT=3000, or dedicated free port 3130 when port 3000 is held by Playwright's suite webServer)
    const requestedPort = Number(process.env.AIFORGE_RESTART_PORT ?? 3130);
    let port = requestedPort;
    if (await isTcpPortBusy(port)) {
      if (process.env.AIFORGE_RESTART_PORT) {
        throw new Error(
          `Port ${port} is already busy before D5.1 standalone restart test; refusing to kill unknown listener.`,
        );
      }
      port = 3131;
      if (await isTcpPortBusy(port)) {
        throw new Error(`Dedicated restart ports 3130 and 3131 are both busy.`);
      }
    }

    const origin = `http://127.0.0.1:${port}`;
    const profileFolderName = port === 3000 ? 'restart_student' : `restart_student_p${port}`;
    const diskProfileDir = prepareIsolatedProfileDir(profileFolderName, true);

    let server1: ChildProcess | null = startProductionServer(port);
    let server2: ChildProcess | null = null;
    const pid1 = server1.pid;
    expect(pid1).toBeTruthy();

    try {
      await waitForHttpReady(origin);

      // Session 1: Open persistent disk profile, complete lesson-p00-01 via real Pyodide, save note on lesson-p01-01
      const ctx1 = await chromium.launchPersistentContext(diskProfileDir, {
        baseURL: origin,
        viewport: { width: 1366, height: 768 },
      });
      try {
        const page1 = ctx1.pages()[0] ?? (await ctx1.newPage());
        await page1.goto('/dashboard', { waitUntil: 'networkidle' });
        await page1.getByRole('link', { name: /Học tiếp:/i }).first().click();
        await expect(page1).toHaveURL(/\/learn\/lesson-p00-01$/);

        const editor = page1.locator('#code-editor-ex-p00-01-hello-budget');
        await editor.fill(
          'def remaining_budget(spent_minutes):\n    return max(0, 420 - spent_minutes)\n',
        );
        await page1
          .locator('article', { has: editor })
          .getByRole('button', { name: 'Chạy code', exact: true })
          .click();
        await expect(page1.locator('article', { has: editor })).toContainText('3/3 test case đạt', {
          timeout: 60_000,
        });

        const predict = page1.locator('article', {
          has: page1.locator('input[name="ex-ex-p00-01-predict-budget"]'),
        });
        await predict.getByRole('radio').nth(1).check();
        await predict.getByRole('button', { name: 'Kiểm tra dự đoán' }).click();
        await expect(predict).toContainText('Chính xác! Đã ghi nhận thực hành độc lập.');

        // Also open lesson-p01-01, mark reading done & save a personal note to verify multi-table IndexedDB disk flush
        await page1.goto('/learn/lesson-p01-01', { waitUntil: 'networkidle' });
        await page1.getByRole('button', { name: /Đánh dấu đã đọc/i }).click();
        await page1
          .getByLabel('Ghi chú cá nhân cho bài học')
          .fill('Ghi chú sống qua tắt/bật server thật trên đĩa.');
        await page1.getByRole('button', { name: /Lưu ghi chú vào IndexedDB/i }).click();
        await expect(page1.getByText('Đã lưu ghi chú.')).toBeVisible();
      } finally {
        await ctx1.close();
      }

      // COMPLETELY STOP SERVER 1 and prove the origin is genuinely unreachable
      await stopProductionServer(server1, port);
      server1 = null;

      let connectionRefusedConfirmed = false;
      try {
        await fetch(`${origin}/dashboard`);
      } catch {
        connectionRefusedConfirmed = true;
      }
      expect(
        connectionRefusedConfirmed,
        `Expected ${origin} to refuse connections after server PID ${pid1} was stopped`,
      ).toBe(true);

      // START SERVER 2 on the exact same origin/port
      server2 = startProductionServer(port);
      const pid2 = server2.pid;
      expect(pid2).toBeTruthy();
      expect(pid2).not.toBe(pid1);
      await waitForHttpReady(origin);
      console.log(
        `[D5-RESTART-PROOF] origin=${origin} pid1=${pid1} connectionRefusedWhileStopped=${connectionRefusedConfirmed} pid2=${pid2} profileDir=${diskProfileDir}`,
      );

      // Session 2: Reopen the EXACT same disk profile, verify persisted state & click "Học tiếp:"
      const ctx2 = await chromium.launchPersistentContext(diskProfileDir, {
        baseURL: origin,
        viewport: { width: 1366, height: 768 },
      });
      try {
        const page2 = ctx2.pages()[0] ?? (await ctx2.newPage());
        await page2.goto('/dashboard', { waitUntil: 'networkidle' });
        await expect(page2.locator('main')).toContainText('1 đã thực hành');

        await page2.screenshot({
          path: path.join(ARTIFACT_SCREENSHOT_DIR, `d5_server_restart_p${port}_1366x768.png`),
          fullPage: false,
        });

        const resumeAfterRestart = page2.getByRole('link', { name: /Học tiếp:/i }).first();
        // With lesson-p00-01 PRACTICED and diagnostic not yet taken, next recommended step is /onboarding
        await expect(resumeAfterRestart).toHaveAttribute('href', '/onboarding');
        await resumeAfterRestart.click();
        await expect(page2).toHaveURL(/\/onboarding$/);

        // Verify lesson-p00-01 PRACTICED and lesson-p01-01 personal note survived the full server + browser restart
        await page2.goto('/learn/lesson-p00-01', { waitUntil: 'networkidle' });
        await expect(page2.locator('aside[aria-label="Trợ lý tra cứu bài học"]')).toContainText(
          'Bài bắt buộc đạt: 2/2',
        );
        await page2.goto('/learn/lesson-p01-01', { waitUntil: 'networkidle' });
        await expect(page2.getByLabel('Ghi chú cá nhân cho bài học')).toHaveValue(
          'Ghi chú sống qua tắt/bật server thật trên đĩa.',
        );
      } finally {
        await ctx2.close();
      }
    } finally {
      if (server1) await stopProductionServer(server1, port);
      if (server2) await stopProductionServer(server2, port);
    }
  });

  test('D5.2: Offline mode (blocking all non-127.0.0.1 network requests) completes basic Python + Pyodide run over loopback only', async () => {
    test.setTimeout(150_000);
    const offlineProfileDir = prepareIsolatedProfileDir('offline_student', true);
    const context = await chromium.launchPersistentContext(offlineProfileDir, {
      baseURL: DEFAULT_BASE,
      viewport: { width: 1366, height: 768 },
      serviceWorkers: 'block',
    });

    try {
      const blockedExternalUrls: string[] = [];
      await context.route('**/*', (route) => {
        const parsed = new URL(route.request().url());
        if (parsed.hostname === '127.0.0.1') {
          return route.continue();
        }
        blockedExternalUrls.push(parsed.href);
        return route.abort();
      });
      await context.routeWebSocket('**/*', (route) => {
        const parsed = new URL(route.url());
        if (parsed.hostname === '127.0.0.1') {
          route.connectToServer();
        } else {
          blockedExternalUrls.push(parsed.href);
          void route.close();
        }
      });

      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { name: 'Bàn học' })).toBeVisible();

      await page.goto('/learn/lesson-p00-01', { waitUntil: 'networkidle' });
      const editor = page.locator('#code-editor-ex-p00-01-hello-budget');
      await editor.fill(
        'def remaining_budget(spent_minutes):\n    return max(0, 420 - spent_minutes)\n',
      );
      await page
        .locator('article', { has: editor })
        .getByRole('button', { name: 'Chạy code', exact: true })
        .click();
      await expect(page.locator('article', { has: editor })).toContainText('3/3 test case đạt', {
        timeout: 60_000,
      });

      // Also run NumPy + SQLite over 127.0.0.1 loopback in /playground
      await page.goto('/playground', { waitUntil: 'networkidle' });
      await page.locator('#code-editor-playground').fill(
        [
          'import sqlite3, numpy as np',
          'conn = sqlite3.connect(":memory:")',
          'conn.execute("CREATE TABLE t(v REAL);")',
          'conn.executemany("INSERT INTO t VALUES (?)", [(10.0,), (20.0,), (30.0,)])',
          'vals = np.array([r[0] for r in conn.execute("SELECT v FROM t").fetchall()])',
          'print("OFFLINE_LOOPBACK_MEAN:", float(vals.mean()))',
        ].join('\n'),
      );
      await page.getByRole('button', { name: 'Chạy code', exact: true }).click();
      await expect(page.getByRole('region', { name: 'Kết quả thực thi Python' })).toContainText(
        'OFFLINE_LOOPBACK_MEAN: 20.0',
        { timeout: 60_000 },
      );

      expect(blockedExternalUrls).toEqual([]);
      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
