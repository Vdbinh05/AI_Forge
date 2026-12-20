#!/usr/bin/env node
/**
 * Production Web entrypoint (`npm run start:web`), cleanly separated from
 * the local Windows desktop launcher (`START_AI_FORGE.cmd` -> `127.0.0.1:3000`).
 *
 * Host binding policy:
 *  - Explicit override priority: `AI_FORGE_BIND_HOST` -> `HOST` -> `HOSTNAME`
 *  - Safe default when unset: `127.0.0.1` on Windows (prevents accidental LAN exposure
 *    or Windows Firewall prompts during local rehearsal) and `0.0.0.0` on Linux/containers.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultHost = process.platform === 'win32' ? '127.0.0.1' : '0.0.0.0';
const host = (
  process.env.AI_FORGE_BIND_HOST ||
  process.env.HOST ||
  process.env.HOSTNAME ||
  defaultHost
).trim();
const port = String(process.env.PORT || '3000').trim();

const env = {
  ...process.env,
  NODE_ENV: 'production',
  NEXT_TELEMETRY_DISABLED: process.env.NEXT_TELEMETRY_DISABLED || '1',
  AI_FORGE_WEB_PUBLIC: '1',
  NEXT_PUBLIC_ENABLE_REFERENCE_ARCHIVE: 'false',
};

const buildIdPath = path.join(ROOT, '.next', 'BUILD_ID');
const webMarkerPath = path.join(ROOT, '.next', 'WEB_PUBLIC_MARKER.json');
const refArchiveDir = path.join(ROOT, 'public', 'data', 'reference');

if (!fs.existsSync(buildIdPath)) {
  console.error(
    '[start:web] Chưa tìm thấy .next/BUILD_ID. Vui lòng chạy "npm run build:web" trước khi khởi chạy.',
  );
  process.exit(1);
}

if (fs.existsSync(refArchiveDir)) {
  console.error(
    '[CHẶN AN TOÀN WEB] Phát hiện thư mục "public/data/reference" (kho archive chưa thẩm định chỉ dùng cho local). Hãy chạy "npm run build:web" trước khi mở "start:web".',
  );
  process.exit(1);
}

if (!fs.existsSync(webMarkerPath)) {
  console.error(
    '[CHẶN AN TOÀN WEB] Thiếu .next/WEB_PUBLIC_MARKER.json (có thể .next được tạo bởi "npm run build" local thay vì "npm run build:web"). Hãy chạy "npm run build:web".',
  );
  process.exit(1);
}

const checkRes = spawnSync(
  process.execPath,
  ['scripts/sync-public-assets.mjs', '--check', '--web-public'],
  {
    cwd: ROOT,
    env,
    stdio: 'inherit',
  },
);
if (checkRes.status !== 0) {
  process.exit(checkRes.status ?? 1);
}

const nextBin = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
console.log(`[start:web] Khởi chạy Next.js production Web tại http://${host}:${port} ...`);

const child = spawn(process.execPath, [nextBin, 'start', '-H', host, '-p', port], {
  cwd: ROOT,
  env,
  stdio: 'inherit',
});

const forwardSignal = (sig) => {
  if (child.exitCode === null && !child.killed) {
    try {
      child.kill(sig);
    } catch {
      // Ignore child kill race
    }
  }
};

process.on('SIGINT', () => forwardSignal('SIGINT'));
process.on('SIGTERM', () => forwardSignal('SIGTERM'));

child.on('error', (err) => {
  console.error(`[start:web] Không thể khởi chạy next start: ${err.message}`);
  process.exit(1);
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.exit(0);
  }
  process.exit(code ?? 0);
});
