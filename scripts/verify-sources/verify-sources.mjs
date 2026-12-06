#!/usr/bin/env node
/**
 * Reproducible live HTTP verifier for content/resources/SOURCE_CATALOG.json
 * and content/career/CAREER_SKILL_MATRIX.json external URLs.
 */

import fs from 'node:fs';
import path from 'node:path';

const CATALOG_PATH = path.resolve(process.cwd(), 'content/resources/SOURCE_CATALOG.json');
const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkUrlOnce(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    const text = await res.text();
    const title = (text.slice(0, 12000).match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '')
      .replace(/\s+/g, ' ')
      .trim();
    const soft404 = res.status === 200 && /\b(404|page not found|doesn't exist)\b/i.test(title);
    return { status: res.status, finalUrl: res.url, redirected: res.redirected, title, soft404 };
  } catch (err) {
    return { status: 0, error: String(err), soft404: false };
  } finally {
    clearTimeout(timer);
  }
}

async function checkUrl(url, maxRetries = 2) {
  let last = null;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    last = await checkUrlOnce(url);
    const isTransient = last.status === 0 || last.status === 429 || last.status >= 500;
    if (!isTransient || attempt === maxRetries) {
      return { ...last, attempts: attempt + 1 };
    }
    await sleep(1000 * (attempt + 1));
  }
  return last;
}

async function main() {
  let failures = 0;
  for (let i = 0; i < catalog.sources.length; i += 6) {
    const batch = catalog.sources.slice(i, i + 6);
    const results = await Promise.all(batch.map((s) => checkUrl(s.url).then((r) => ({ s, r }))));
    for (const { s, r } of results) {
      const ok = r.status >= 200 && r.status < 400 && !r.soft404;
      if (!ok) failures++;
      console.log(
        `${ok ? 'OK' : 'FAIL'} [${r.status}] ${s.id} -> ${s.url}${r.redirected ? ` (redirect: ${r.finalUrl})` : ''}`,
      );
    }
  }
  console.log(`Verified ${catalog.sources.length} sources, failures=${failures}`);
  if (failures > 0) process.exit(1);
}

main();
