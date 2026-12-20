import { test, expect } from '@playwright/test';

test.describe('Wave 6C — Cold Worker SQLite Alias & Namespace Isolation (ISS-01-001/002 & TRAP-08-C)', () => {
  test('grades ex-da-02-debug-sql-fanout 3/3 on a cold worker with custom alias `import sqlite3 as _sq3` while enforcing NameError if learner references unimported `sqlite3` directly', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Fresh browser context -> cold Pyodide worker that has never loaded sqlite3 before
    await page.goto('/practice/ex-da-02-debug-sql-fanout', { waitUntil: 'networkidle' });
    const editor = page.getByRole('textbox', { name: 'Trình soạn thảo mã Python' });
    const runBtn = page.getByRole('button', { name: 'Chạy code', exact: true });
    const resultRegion = page.getByRole('region', { name: 'Kết quả thực thi Python' });

    // 1. TRAP-08-C check: helper modules injected into `test_ns` must NEVER leak into the learner's own `namespace`!
    // If learner code explicitly calls `sqlite3.sqlite_version` without importing `sqlite3`, it must raise NameError.
    await editor.fill(
      [
        'def customer_net_spend(conn):',
        '    _ = sqlite3.sqlite_version',
        '    return []',
      ].join('\n'),
    );
    await runBtn.click();
    await expect(resultRegion).toBeVisible({ timeout: 60_000 });
    await expect(resultRegion).toContainText(/NameError/i);
    await expect(resultRegion).toContainText(/sqlite3/i);

    // 2. Custom alias check (`import sqlite3 as _sq3` — no global `sqlite3` bound in learner namespace):
    // Cold worker loads sqlite3 wheel via requiredPackages: ["sqlite3"] and testCases import sqlite3 cleanly -> 3/3 PASS!
    await editor.fill(
      [
        'import sqlite3 as _sq3',
        '',
        'def customer_net_spend(conn: _sq3.Connection) -> list[tuple[str, float]]:',
        '    sql = """',
        '    WITH item_totals AS (',
        '        SELECT order_id, SUM(amount) AS items_gross',
        '        FROM order_items',
        '        GROUP BY order_id',
        '    ),',
        '    refund_totals AS (',
        '        SELECT order_id, SUM(refund_amount) AS refund_total',
        '        FROM refunds',
        '        GROUP BY order_id',
        '    )',
        '    SELECT',
        '        o.customer_id,',
        '        ROUND(SUM(COALESCE(i.items_gross, 0.0) + o.shipping_fee - COALESCE(r.refund_total, 0.0)), 2) AS net_spend',
        '    FROM orders o',
        '    LEFT JOIN item_totals i ON o.order_id = i.order_id',
        '    LEFT JOIN refund_totals r ON o.order_id = r.order_id',
        "    WHERE o.status = 'PAID'",
        '    GROUP BY o.customer_id',
        '    ORDER BY o.customer_id;',
        '    """',
        '    return conn.execute(sql).fetchall()',
      ].join('\n'),
    );
    await runBtn.click();
    await expect(resultRegion).toContainText('3/3 test case đạt', { timeout: 45_000 });

    expect(pageErrors).toEqual([]);
  });
});
