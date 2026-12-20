#!/usr/bin/env node
/**
 * Post-deploy & local loopback HTTP smoke verifier for AI Forge V3 Web (`npm run smoke:web`).
 *
 * Modes:
 *  - `node scripts/smoke-web-public.mjs --healthcheck`:
 *      Lightweight probe (< 3s) for container HEALTHCHECK (`127.0.0.1:${PORT:-3000}`).
 *  - `node scripts/smoke-web-public.mjs [--url=http://127.0.0.1:3100] [--json]`:
 *      Verifies HTTP security headers, CSP directives, absence of `X-Powered-By` and `.map`
 *      source maps, `404` exclusion of `/data/reference/*`, deep-link SSR/RSC routes (`200`/`404`),
 *      and MIME types for `.wasm`, `.mjs`, `.js`, `.css`, `.woff2`, and Pyodide `.whl` wheels.
 */
const args = process.argv.slice(2);
const isHealthcheck = args.includes('--healthcheck');
const jsonOutput = args.includes('--json');
const urlArg = args.find((a) => a.startsWith('--url='))?.slice('--url='.length);
const defaultPort = process.env.PORT || '3000';
const baseUrl = (urlArg || process.env.BASE_URL || `http://127.0.0.1:${defaultPort}`).replace(
  /\/+$/,
  '',
);

async function fetchWithTimeout(pathname, timeoutMs = 10_000, method = 'GET') {
  const target = `${baseUrl}${pathname}`;
  const res = await fetch(target, {
    method,
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  return res;
}

async function runHealthcheck() {
  const dash = await fetchWithTimeout('/dashboard', 3000);
  if (dash.status !== 200) {
    throw new Error(`/dashboard returned HTTP ${dash.status}`);
  }
  const ref = await fetchWithTimeout('/data/reference/index.json', 3000);
  if (ref.status !== 404) {
    throw new Error(`/data/reference/index.json expected 404, got HTTP ${ref.status}`);
  }
}

async function runFullSmoke() {
  const checks = [];
  const record = (name, passed, details) => {
    checks.push({ name, passed: Boolean(passed), details });
  };

  // 1. Security Headers & CSP on /dashboard
  const dashRes = await fetchWithTimeout('/dashboard');
  const dashHtml = await dashRes.text();
  const csp = dashRes.headers.get('content-security-policy') || '';
  const xcto = dashRes.headers.get('x-content-type-options');
  const xfo = dashRes.headers.get('x-frame-options');
  const referrer = dashRes.headers.get('referrer-policy');
  const perms = dashRes.headers.get('permissions-policy') || '';
  const poweredBy = dashRes.headers.get('x-powered-by');

  record('dashboard_http_200', dashRes.status === 200, { status: dashRes.status });
  record(
    'security_headers_standard',
    xcto === 'nosniff' &&
      xfo === 'DENY' &&
      referrer === 'strict-origin-when-cross-origin' &&
      perms.includes('camera=()') &&
      perms.includes('microphone=()') &&
      perms.includes('geolocation=()') &&
      poweredBy === null,
    { xcto, xfo, referrer, perms, poweredBy },
  );
  record(
    'csp_wasm_worker_self_locked',
    csp.includes("default-src 'self'") &&
      csp.includes("'wasm-unsafe-eval'") &&
      csp.includes("worker-src 'self' blob:") &&
      csp.includes("img-src 'self' data: blob:") &&
      csp.includes("connect-src 'self' blob: data:") &&
      csp.includes("frame-ancestors 'none'"),
    { csp },
  );

  // 2. Unreviewed Reference Archive Physical HTTP Exclusion (404)
  for (const blockedPath of ['/data/reference/index.json', '/data/reference/phases/phase-00.json']) {
    const r = await fetchWithTimeout(blockedPath);
    await r.arrayBuffer();
    record(`archive_excluded_${blockedPath}`, r.status === 404, { status: r.status });
  }

  // 3. Cold-Start Deep Links (200) & Unknown Routes (404)
  const expected200Routes = [
    '/',
    '/onboarding',
    '/learn/lesson-p00-01',
    '/learn/lesson-p01-01',
    '/practice/ex-p00-01-hello-budget',
    '/practice/ex-p01-01-debug-alias',
    '/practice/ex-da-02-debug-sql-fanout',
    '/projects/proj-1-image-classifier-p1',
    '/labs/lab-04-gradient-descent',
    '/resources',
    '/settings',
  ];

  let lessonP01Html = '';
  for (const route of expected200Routes) {
    const r = await fetchWithTimeout(route, 15_000);
    const body = await r.text();
    if (route === '/learn/lesson-p01-01') {
      lessonP01Html = body;
    }
    record(`route_200_${route}`, r.status === 200 && body.includes('AI Forge'), {
      status: r.status,
      bytes: Buffer.byteLength(body, 'utf8'),
    });
  }

  for (const missingRoute of ['/route-khong-ton-tai', '/learn/lesson-khong-ton-tai']) {
    const r = await fetchWithTimeout(missingRoute, 10_000);
    await r.text();
    record(`route_404_${missingRoute}`, r.status === 404, { status: r.status });
  }

  // 4. Static Runtime Assets, MIME Types, Cache Headers & Disabled Source Maps
  const assetSpecs = [
    {
      path: '/pyodide/pyodide.asm.wasm',
      mimeMatch: /application\/wasm/i,
      headOnly: true,
    },
    {
      path: '/pyodide/pyodide.mjs',
      mimeMatch: /javascript/i,
      headOnly: true,
    },
    {
      path: '/pyodide/numpy-2.2.5-cp313-cp313-pyemscripten_2025_0_wasm32.whl',
      mimeMatch: /.+/,
      headOnly: true,
    },
    {
      path: '/pyodide/sqlite3-1.0.0-cp313-cp313-pyemscripten_2025_0_wasm32.whl',
      mimeMatch: /.+/,
      headOnly: true,
    },
    {
      path: '/monaco/vs/loader.js',
      mimeMatch: /javascript/i,
      headOnly: true,
    },
    {
      path: '/monaco/vs/editor/editor.main.css',
      mimeMatch: /text\/css/i,
      headOnly: true,
    },
  ];

  const htmlPool = `${dashHtml}\n${lessonP01Html}`;
  const woff2Match = htmlPool.match(/\/_next\/static\/[^"'\s)]+\.woff2/);
  const jsChunkMatch = htmlPool.match(/\/_next\/static\/chunks\/[^"'\s)]+\.js/);
  const cssChunkMatch = htmlPool.match(/\/_next\/static\/[^"'\s)]+\.css/);

  if (woff2Match) {
    assetSpecs.push({ path: woff2Match[0], mimeMatch: /font\/woff2|application\/font-woff2/i, headOnly: true, expectImmutable: true });
  }
  if (jsChunkMatch) {
    assetSpecs.push({ path: jsChunkMatch[0], mimeMatch: /javascript/i, headOnly: true, expectImmutable: true });
  }
  if (cssChunkMatch) {
    assetSpecs.push({ path: cssChunkMatch[0], mimeMatch: /text\/css/i, headOnly: true, expectImmutable: true });
  }

  record('discovered_bundled_woff2_js_css', Boolean(woff2Match && jsChunkMatch && cssChunkMatch), {
    woff2: woff2Match?.[0] ?? null,
    jsChunk: jsChunkMatch?.[0] ?? null,
    cssChunk: cssChunkMatch?.[0] ?? null,
  });

  for (const spec of assetSpecs) {
    const r = await fetchWithTimeout(spec.path, 10_000, spec.headOnly ? 'HEAD' : 'GET');
    const ct = r.headers.get('content-type') || '';
    const cc = r.headers.get('cache-control') || '';
    const okImmutable = !spec.expectImmutable || (cc.includes('max-age=31536000') && cc.includes('immutable'));
    record(`asset_${spec.path}`, r.status === 200 && spec.mimeMatch.test(ct) && okImmutable, {
      status: r.status,
      contentType: ct,
      cacheControl: cc,
    });
  }

  if (jsChunkMatch) {
    const mapRes = await fetchWithTimeout(`${jsChunkMatch[0]}.map`, 5000);
    await mapRes.arrayBuffer();
    record('browser_sourcemap_disabled_404', mapRes.status === 404, {
      mapPath: `${jsChunkMatch[0]}.map`,
      status: mapRes.status,
    });
  }

  const failed = checks.filter((c) => !c.passed);
  const summary = {
    baseUrl,
    checkedAt: new Date().toISOString(),
    totalChecks: checks.length,
    passedChecks: checks.length - failed.length,
    failedChecks: failed.length,
    allPassed: failed.length === 0,
    checks,
  };

  if (jsonOutput) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(
      `[smoke:web] ${summary.passedChecks}/${summary.totalChecks} kiểm tra PASS tại ${baseUrl}`,
    );
    for (const f of failed) {
      console.error(`  [FAIL] ${f.name}: ${JSON.stringify(f.details)}`);
    }
  }

  if (failed.length > 0) {
    process.exit(1);
  }
}

try {
  if (isHealthcheck) {
    await runHealthcheck();
  } else {
    await runFullSmoke();
  }
} catch (err) {
  console.error(`[smoke:web] LỖI: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
