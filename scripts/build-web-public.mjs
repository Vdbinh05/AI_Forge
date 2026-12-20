#!/usr/bin/env node
/**
 * Build the public/self-hosted Web release of AI Forge V3.
 * - Excludes the 542-lesson unreviewed upstream reference archive (`public/data/reference`)
 * - Bakes `NEXT_PUBLIC_ENABLE_REFERENCE_ARCHIVE=false` into client bundles
 * - Stamps `.next/WEB_PUBLIC_MARKER.json` so `start:web` can verify build provenance
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const refArchiveDir = path.join(ROOT, 'public', 'data', 'reference');
const env = {
  ...process.env,
  NODE_ENV: 'production',
  NEXT_TELEMETRY_DISABLED: process.env.NEXT_TELEMETRY_DISABLED || '1',
  AI_FORGE_WEB_PUBLIC: '1',
  NEXT_PUBLIC_ENABLE_REFERENCE_ARCHIVE: 'false',
};

const syncRes = spawnSync(process.execPath, ['scripts/sync-public-assets.mjs', '--web-public'], {
  cwd: ROOT,
  env,
  stdio: 'inherit',
});
if (syncRes.status !== 0) {
  process.exit(syncRes.status ?? 1);
}

if (fs.existsSync(refArchiveDir)) {
  console.error('[LỖI AN TOÀN WEB] Không thể xóa public/data/reference trước khi build Web.');
  process.exit(1);
}

const nextBin = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
const buildRes = spawnSync(process.execPath, [nextBin, 'build'], {
  cwd: ROOT,
  env,
  stdio: 'inherit',
});
if (buildRes.status !== 0) {
  process.exit(buildRes.status ?? 1);
}

if (fs.existsSync(refArchiveDir)) {
  console.error('[LỖI AN TOÀN WEB] Phát hiện public/data/reference xuất hiện lại sau next build.');
  process.exit(1);
}

const buildIdPath = path.join(ROOT, '.next', 'BUILD_ID');
const buildId = fs.existsSync(buildIdPath) ? fs.readFileSync(buildIdPath, 'utf8').trim() : 'unknown';
const markerPath = path.join(ROOT, '.next', 'WEB_PUBLIC_MARKER.json');
fs.writeFileSync(
  markerPath,
  JSON.stringify(
    {
      webPublic: true,
      referenceArchiveEnabled: false,
      buildId,
      builtAt: new Date().toISOString(),
    },
    null,
    2,
  ),
  'utf8',
);
console.log(`[build:web] Hoàn tất gói Web công khai (BUILD_ID=${buildId}, archiveExcluded=true).`);
