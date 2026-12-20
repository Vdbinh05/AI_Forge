#!/usr/bin/env node
/**
 * AI Forge V3 — Safe Local Windows Server Launcher (`START_AI_FORGE.cmd` / `start-ai-forge.bat`).
 * Handles:
 *  - Concurrent double-click mutex (`.cache/aiforge-launch.lock` with live PID check) [ISS-18-003]
 *  - Port 3000 probe (reuse running AI Forge vs report foreign PID without blind kill)
 *  - Missing or stale `.next/BUILD_ID` auto-rebuild against `src/`, `content/`, configs [ISS-18-001]
 *  - Lifecycle-coupled browser opener (terminates immediately if `next start` exits early) [ISS-18-002, ISS-16-006]
 */

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE_DIR = path.join(ROOT, '.cache');
const LOCK_FILE = path.join(CACHE_DIR, 'aiforge-launch.lock');
const BUILD_ID_FILE = path.join(ROOT, '.next', 'BUILD_ID');
const HOST = '127.0.0.1';
const PORT = 3000;
const TARGET_URL = `http://${HOST}:${PORT}`;
const NO_BROWSER =
  process.env.AI_FORGE_NO_BROWSER === '1' || process.argv.includes('--no-browser');
const CHECK_STALE_ONLY = process.argv.includes('--check-stale');

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 1) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err && err.code === 'EPERM';
  }
}

function acquireLaunchLock() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  if (fs.existsSync(LOCK_FILE)) {
    try {
      const existing = JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8'));
      if (existing && existing.pid !== process.pid && isPidAlive(Number(existing.pid))) {
        return { acquired: false, ownerPid: Number(existing.pid) };
      }
    } catch {
      // Stale or malformed lock file; reclaim below
    }
    try {
      fs.unlinkSync(LOCK_FILE);
    } catch {
      // Ignore race
    }
  }
  try {
    fs.writeFileSync(
      LOCK_FILE,
      JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }),
      { encoding: 'utf8', flag: 'wx' },
    );
    return { acquired: true, ownerPid: process.pid };
  } catch {
    return { acquired: false, ownerPid: null };
  }
}

function releaseLaunchLock() {
  try {
    if (!fs.existsSync(LOCK_FILE)) return;
    const existing = JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8'));
    if (!existing || existing.pid === process.pid) {
      fs.unlinkSync(LOCK_FILE);
    }
  } catch {
    // Ignore cleanup errors
  }
}

function checkAiForgeHttpReady(timeoutMs = 2000) {
  return new Promise((resolve) => {
    const req = http.get(
      { host: HOST, port: PORT, path: '/dashboard', agent: false, timeout: timeoutMs },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          if (body.length < 65536) body += chunk;
        });
        res.on('end', () => {
          resolve(
            res.statusCode === 200 && (body.includes('AI Forge') || body.includes('AIForge')),
          );
        });
      },
    );
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.on('error', () => resolve(false));
  });
}

async function detectPort3000ForeignListeners() {
  const listeners = [];
  if (process.platform === 'win32') {
    try {
      const ns = execFileSync('netstat.exe', ['-ano', '-p', 'TCP'], {
        encoding: 'utf8',
        timeout: 3000,
        windowsHide: true,
      });
      const seen = new Set();
      for (const line of ns.split(/\r?\n/)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 5 && parts[0] === 'TCP' && parts[1].endsWith(`:${PORT}`) && parts[3] === 'LISTENING') {
          const pid = parts[4];
          if (seen.has(pid)) continue;
          seen.add(pid);
          let pname = 'unknown';
          try {
            const tl = execFileSync('tasklist.exe', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], {
              encoding: 'utf8',
              timeout: 2000,
              windowsHide: true,
            }).trim();
            if (tl && !tl.startsWith('INFO:')) {
              pname = tl.split(',')[0].replace(/[^a-zA-Z0-9._-]/g, '');
            }
          } catch {
            // Ignore tasklist lookup error
          }
          listeners.push(`PID=${pid} Name=${pname} Local=${parts[1]}`);
        }
      }
    } catch {
      // Fallback to TCP connect probe below
    }
  }
  if (listeners.length === 0) {
    const busy = await new Promise((resolve) => {
      const sock = net.createConnection({ host: HOST, port: PORT });
      sock.setTimeout(1000);
      sock.on('connect', () => {
        sock.destroy();
        resolve(true);
      });
      sock.on('error', () => resolve(false));
      sock.on('timeout', () => {
        sock.destroy();
        resolve(false);
      });
    });
    if (busy) listeners.push(`${HOST}:${PORT} (occupied)`);
  }
  return listeners;
}

function getLatestMtimeMs(targetPath, ignoreDirNames = new Set()) {
  if (!fs.existsSync(targetPath)) return 0;
  const st = fs.statSync(targetPath);
  if (st.isFile()) return st.mtimeMs;
  if (!st.isDirectory()) return 0;

  let maxMs = 0;
  const stack = [targetPath];
  while (stack.length > 0) {
    const dir = stack.pop();
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ignoreDirNames.has(entry.name) || entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        const m = fs.statSync(full).mtimeMs;
        if (m > maxMs) maxMs = m;
      }
    }
  }
  return maxMs;
}

export function checkBuildFreshness(rootDir = ROOT) {
  const buildIdPath = path.join(rootDir, '.next', 'BUILD_ID');
  if (!fs.existsSync(buildIdPath)) {
    return { needsBuild: true, reason: 'MISSING_BUILD_ID', buildMtimeMs: 0, latestSourceMtimeMs: 0 };
  }
  const buildMtimeMs = fs.statSync(buildIdPath).mtimeMs;
  const watchedPaths = [
    path.join(rootDir, 'package.json'),
    path.join(rootDir, 'next.config.ts'),
    path.join(rootDir, 'tsconfig.json'),
    path.join(rootDir, 'scripts', 'sync-public-assets.mjs'),
    path.join(rootDir, 'src'),
    path.join(rootDir, 'content'),
  ];
  let latestSourceMtimeMs = 0;
  for (const p of watchedPaths) {
    const m = getLatestMtimeMs(p, new Set(['imported', 'node_modules', '__pycache__']));
    if (m > latestSourceMtimeMs) latestSourceMtimeMs = m;
  }
  const isStale = latestSourceMtimeMs > buildMtimeMs + 1000;
  return {
    needsBuild: isStale,
    reason: isStale ? 'STALE_BUILD_ID' : 'FRESH',
    buildMtimeMs,
    latestSourceMtimeMs,
  };
}

function openBrowserOnce(url) {
  if (NO_BROWSER) return;
  if (process.platform === 'win32') {
    const child = spawn('cmd.exe', ['/d', '/s', '/c', 'start', '', url], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();
  }
}

function runNpmSync(scriptName) {
  if (process.platform === 'win32') {
    return spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm.cmd', 'run', scriptName], {
      cwd: ROOT,
      stdio: 'inherit',
    });
  }
  return spawnSync('npm', ['run', scriptName], { cwd: ROOT, stdio: 'inherit' });
}

async function main() {
  if (CHECK_STALE_ONLY) {
    console.log(JSON.stringify(checkBuildFreshness(ROOT), null, 2));
    return 0;
  }

  // 1. If AI Forge is already serving on 127.0.0.1:3000, open browser tab & exit cleanly.
  if (await checkAiForgeHttpReady()) {
    console.log(
      `[AI Forge] Ứng dụng AI Forge đã chạy sẵn tại ${TARGET_URL} (không khởi chạy chồng server mới).`,
    );
    openBrowserOnce(TARGET_URL);
    return 0;
  }

  // 2. Acquire single-instance launch lock to prevent double-click race during build/boot.
  const lock = acquireLaunchLock();
  if (!lock.acquired) {
    console.log(
      `[AI Forge] Một cửa sổ khởi chạy AI Forge khác (PID=${lock.ownerPid ?? 'active'}) đang chuẩn bị build hoặc mở server. Vui lòng đợi cửa sổ đó hoàn tất.`,
    );
    return 0;
  }

  const cleanup = () => releaseLaunchLock();
  process.on('exit', cleanup);
  process.on('SIGINT', () => {
    cleanup();
    process.exit(130);
  });
  process.on('SIGTERM', () => {
    cleanup();
    process.exit(143);
  });

  // 3. Re-verify port 3000 after acquiring lock; abort safely if occupied by a foreign app.
  if (await checkAiForgeHttpReady()) {
    openBrowserOnce(TARGET_URL);
    return 0;
  }
  const foreignListeners = await detectPort3000ForeignListeners();
  if (foreignListeners.length > 0) {
    console.error('[LỖI] Cổng TCP 3000 đang bị chiếm bởi tiến trình khác (không phải AI Forge):');
    for (const item of foreignListeners) {
      console.error(`      ${item}`);
    }
    console.error(
      '[AN TOÀN] START_AI_FORGE.cmd KHÔNG tự động tắt tiến trình lạ và KHÔNG mở trình duyệt vào nhầm ứng dụng.',
    );
    console.error('[GỢI Ý] Hãy đóng ứng dụng đang dùng cổng 3000 rồi mở lại START_AI_FORGE.cmd.');
    return 1;
  }

  // 4. Auto-install node_modules if missing, and build/rebuild if .next/BUILD_ID is missing or stale.
  if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
    console.log('[AI Forge] Chưa có node_modules. Đang cài đặt gói phụ thuộc đã khóa (npm ci)...');
    const ciRes =
      process.platform === 'win32'
        ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm.cmd', 'ci'], { cwd: ROOT, stdio: 'inherit' })
        : spawnSync('npm', ['ci'], { cwd: ROOT, stdio: 'inherit' });
    if (ciRes.status !== 0) return ciRes.status ?? 1;
  }

  const freshness = checkBuildFreshness(ROOT);
  if (freshness.needsBuild) {
    const msg =
      freshness.reason === 'MISSING_BUILD_ID'
        ? '[AI Forge] Chưa có bản production build (.next/BUILD_ID). Đang chạy npm.cmd run build...'
        : '[AI Forge] Phát hiện mã nguồn/học liệu mới hơn .next/BUILD_ID. Đang cập nhật bản production build (npm.cmd run build)...';
    console.log(msg);
    const buildRes = runNpmSync('build');
    if (buildRes.status !== 0 || !fs.existsSync(BUILD_ID_FILE)) {
      console.error('[LỖI] Build production thất bại. Vui lòng kiểm tra thông báo lỗi phía trên.');
      return buildRes.status || 1;
    }
  }

  console.log('============================================================================');
  console.log(` AI FORGE - XƯỞNG HỌC LẬP TRÌNH LOCAL-FIRST (${TARGET_URL})`);
  console.log(` Thư mục chạy : "${ROOT}"`);
  console.log(` Địa chỉ học  : ${TARGET_URL} (giữ nguyên 127.0.0.1 để bảo toàn IndexedDB)`);
  console.log(' Cách dừng    : Nhấn Ctrl + C (gõ Y nếu được hỏi) hoặc đóng cửa sổ này.');
  console.log('============================================================================');

  // 5. Start `next start` and couple the HTTP readiness poller directly to the child lifecycle.
  const serverChild =
    process.platform === 'win32'
      ? spawn('cmd.exe', ['/d', '/s', '/c', 'npm.cmd', 'run', 'start'], {
          cwd: ROOT,
          stdio: 'inherit',
        })
      : spawn('npm', ['run', 'start'], { cwd: ROOT, stdio: 'inherit' });

  let serverExited = false;
  let pollStopped = false;

  const pollLoop = async () => {
    const deadline = Date.now() + 60_000;
    while (!serverExited && !pollStopped && Date.now() < deadline) {
      if (await checkAiForgeHttpReady(1500)) {
        pollStopped = true;
        releaseLaunchLock();
        openBrowserOnce(TARGET_URL);
        return;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
  };
  void pollLoop();

  const exitCode = await new Promise((resolve) => {
    serverChild.on('error', (err) => {
      serverExited = true;
      pollStopped = true;
      console.error(`[LỖI] Không thể khởi chạy server AI Forge: ${err.message}`);
      resolve(1);
    });
    serverChild.on('exit', (code) => {
      serverExited = true;
      pollStopped = true;
      resolve(code ?? 0);
    });
  });

  releaseLaunchLock();
  if (exitCode !== 0) {
    console.error(`[LỖI] AI Forge server dừng với mã lỗi ${exitCode}.`);
  }
  return exitCode;
}

const isCli =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  main().then(
    (code) => process.exit(code),
    (err) => {
      releaseLaunchLock();
      console.error(err);
      process.exit(1);
    },
  );
}
