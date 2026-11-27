#!/usr/bin/env node
/**
 * Syncs lazy-loaded static assets to public/:
 * 1) content/imported/index.json & phases/ -> public/data/reference/
 * 2) node_modules/pyodide runtime files -> public/pyodide/
 * Keeps initial Next.js client bundle lean while ensuring localhost runs offline-resiliently.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function copyFileIfChanged(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest)) {
    const sStat = fs.statSync(src);
    const dStat = fs.statSync(dest);
    if (sStat.size === dStat.size && sStat.mtimeMs <= dStat.mtimeMs) return;
  }
  fs.copyFileSync(src, dest);
}

function syncReferenceLibrary() {
  const srcRoot = path.join(ROOT, 'content/imported');
  const destRoot = path.join(ROOT, 'public/data/reference');
  if (!fs.existsSync(srcRoot)) return;
  const indexSrc = path.join(srcRoot, 'index.json');
  if (fs.existsSync(indexSrc)) {
    copyFileIfChanged(indexSrc, path.join(destRoot, 'index.json'));
  }
  const phasesSrc = path.join(srcRoot, 'phases');
  if (fs.existsSync(phasesSrc)) {
    for (const file of fs.readdirSync(phasesSrc)) {
      if (file.endsWith('.json')) {
        copyFileIfChanged(path.join(phasesSrc, file), path.join(destRoot, 'phases', file));
      }
    }
  }
}

function syncPyodideAssets() {
  const srcRoot = path.join(ROOT, 'node_modules/pyodide');
  const destRoot = path.join(ROOT, 'public/pyodide');
  if (!fs.existsSync(srcRoot)) {
    console.warn('node_modules/pyodide not found yet; skipping Pyodide sync.');
    return;
  }
  const coreFiles = [
    'pyodide.js',
    'pyodide.mjs',
    'pyodide.asm.js',
    'pyodide.asm.wasm',
    'python_stdlib.zip',
    'pyodide-lock.json',
  ];
  for (const name of coreFiles) {
    const src = path.join(srcRoot, name);
    if (fs.existsSync(src)) {
      copyFileIfChanged(src, path.join(destRoot, name));
    }
  }
}

syncReferenceLibrary();
syncPyodideAssets();
console.log('Synced public/data/reference/ and public/pyodide/ cleanly.');
