#!/usr/bin/env node
/** Provision and verify the static assets needed by the localhost learning runtime. */
import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHECK_ONLY = process.argv.includes('--check');
const WEB_PUBLIC_ONLY =
  process.argv.includes('--web-public') ||
  process.env.AI_FORGE_WEB_PUBLIC === '1' ||
  process.env.NEXT_PUBLIC_ENABLE_REFERENCE_ARCHIVE === 'false';
const PYODIDE_SOURCE = path.join(ROOT, 'node_modules/pyodide');
const PYODIDE_PUBLIC = path.join(ROOT, 'public/pyodide');
const MONACO_SOURCE = path.join(ROOT, 'node_modules/monaco-editor');
const MONACO_PUBLIC = path.join(ROOT, 'public/monaco');
const PYODIDE_CORE_FILES = [
  'pyodide.js',
  'pyodide.mjs',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
];

async function readJson(file) {
  return JSON.parse(await fs.readFile(file, 'utf8'));
}

async function* filesIn(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* filesIn(file);
    else if (entry.isFile()) yield file;
  }
}

async function readOptional(file) {
  try {
    return await fs.readFile(file);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function writeAtomically(dest, data) {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  const temp = `${dest}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(temp, data);
    await fs.rename(temp, dest);
  } finally {
    await fs.rm(temp, { force: true });
  }
}

async function syncInstalledFile(src, dest) {
  const original = await fs.readFile(src);
  if ((await readOptional(dest))?.equals(original)) return;
  if (CHECK_ONLY) throw new Error(`Tệp thiếu hoặc sai phiên bản: ${path.relative(ROOT, dest)}`);
  await writeAtomically(dest, original);
}

function resolveWheels(manifest, requested) {
  const ordered = new Map();
  const visiting = new Set();

  function visit(name) {
    if (ordered.has(name)) return;
    if (visiting.has(name)) throw new Error(`Chu trình dependency Pyodide tại ${name}`);

    const pkg = Object.hasOwn(manifest, name) ? manifest[name] : undefined;
    if (!pkg || !/^[\w.+-]+\.whl$/.test(pkg.file_name) || !/^[a-f\d]{64}$/.test(pkg.sha256)) {
      throw new Error(`Manifest Pyodide thiếu wheel có mã SHA-256 hợp lệ cho ${name}`);
    }

    visiting.add(name);
    for (const dependency of pkg.depends) visit(dependency);
    visiting.delete(name);
    ordered.set(name, pkg);
  }

  for (const name of requested) visit(name);
  return ordered;
}

async function checkCurriculumPackages(supported) {
  const roots = [path.join(ROOT, 'content/exercises'), path.join(ROOT, 'content/lessons')];
  for (const root of roots) {
    for await (const file of filesIn(root)) {
      if (!file.endsWith('.json')) continue;
      const data = await readJson(file);
      for (const item of data.exercises ?? [data]) {
        if (item.executionRuntime !== 'PYODIDE_BROWSER') continue;
        for (const dependency of item.requiredPackages ?? []) {
          if (!supported.includes(dependency)) {
            throw new Error(`${item.id} yêu cầu gói trình duyệt chưa có trong danh sách Pyodide: ${dependency}`);
          }
        }
      }
    }
  }
}

async function syncWheel(baseUrl, pkg) {
  const dest = path.join(PYODIDE_PUBLIC, pkg.file_name);
  const matches = (data) => data && createHash('sha256').update(data).digest('hex') === pkg.sha256;
  if (matches(await readOptional(dest))) return;
  if (CHECK_ONLY) throw new Error(`Wheel Pyodide thiếu hoặc sai SHA-256: ${pkg.file_name}`);

  const url = new URL(pkg.file_name, baseUrl);
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Không tải được ${url} (HTTP ${response.status})`);
  const data = Buffer.from(await response.arrayBuffer());
  if (!matches(data)) throw new Error(`Tệp tải về sai SHA-256: ${pkg.file_name}`);
  await writeAtomically(dest, data);
}

async function syncPyodide() {
  const { version } = await readJson(path.join(PYODIDE_SOURCE, 'package.json'));
  const { packages } = await readJson(path.join(PYODIDE_SOURCE, 'pyodide-lock.json'));
  const supported = await readJson(path.join(ROOT, 'src/lib/code-runner/pyodidePackages.json'));
  await checkCurriculumPackages(supported);
  const wheels = resolveWheels(packages, supported);
  const release = new URL(`https://cdn.jsdelivr.net/pyodide/v${version}/full/`);
  for (const file of PYODIDE_CORE_FILES) {
    await syncInstalledFile(path.join(PYODIDE_SOURCE, file), path.join(PYODIDE_PUBLIC, file));
  }
  for (const pkg of wheels.values()) await syncWheel(release, pkg);
  return `Pyodide ${version} (${[...wheels.keys()].join(', ')})`;
}

async function syncMonaco() {
  const { version } = await readJson(path.join(MONACO_SOURCE, 'package.json'));
  const sourceTree = path.join(MONACO_SOURCE, 'min/vs');
  for await (const file of filesIn(sourceTree)) {
    await syncInstalledFile(file, path.join(MONACO_PUBLIC, 'vs', path.relative(sourceTree, file)));
  }
  for (const file of ['LICENSE', 'ThirdPartyNotices.txt']) {
    await syncInstalledFile(path.join(MONACO_SOURCE, file), path.join(MONACO_PUBLIC, file));
  }
  return `Monaco ${version}`;
}

async function syncReferenceLibrary() {
  const srcRoot = path.join(ROOT, 'content/imported');
  const destRoot = path.join(ROOT, 'public/data/reference');
  const files = ['index.json'];
  for await (const file of filesIn(path.join(srcRoot, 'phases'))) {
    if (file.endsWith('.json')) files.push(path.relative(srcRoot, file));
  }
  for (const file of files) {
    await syncInstalledFile(path.join(srcRoot, file), path.join(destRoot, file));
  }
}

try {
  const pyodide = await syncPyodide();
  const monaco = await syncMonaco();
  if (WEB_PUBLIC_ONLY) {
    if (!CHECK_ONLY) {
      await fs.rm(path.join(ROOT, 'public/data/reference'), { recursive: true, force: true });
    }
    console.log(
      `${CHECK_ONLY ? 'Đã xác minh' : 'Đã đồng bộ và xác minh'} ${pyodide} và ${monaco} (chế độ Web công khai: đã loại trừ kho archive UNREVIEWED_IMPORT).`,
    );
  } else {
    await syncReferenceLibrary();
    console.log(
      `${CHECK_ONLY ? 'Đã xác minh' : 'Đã đồng bộ và xác minh'} ${pyodide}, ${monaco} và thư viện tham khảo cục bộ.`,
    );
  }
} catch (error) {
  console.error(`Tài nguyên AI Forge chưa sẵn sàng. Chạy npm.cmd run sync:assets để chuẩn bị. ${error.message}`);
  process.exitCode = 1;
}
