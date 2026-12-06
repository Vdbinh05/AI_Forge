'use client';

import { useState } from 'react';
import { CodePlaygroundPanel } from '@/components/CodePlaygroundPanel';

const SNIPPET_PRESETS = [
  {
    id: 'refs',
    label: 'C++ vs Python Reference & Copy',
    stdin: '',
    packages: [] as string[],
    code: `a = [10, 20, 30]\nb = a\nb.append(99)\nprint("a is b:", a is b, "| a:", a)\n\nc = a.copy()\nc[0] = -1\nprint("a is c:", a is c, "| c:", c)\n`,
  },
  {
    id: 'stdin-demo',
    label: 'Thử Stdin input() & Chia nguyên',
    stdin: '90\n420',
    packages: [] as string[],
    code: `spent = int(input())\nbudget = int(input())\nprint(f"Còn lại: {max(0, budget - spent)} phút")\nprint(f"Số giờ: {spent / 60:.2f}h (nguyên {spent // 60}h)")\n`,
  },
  {
    id: 'sqlite-demo',
    label: 'SQLite3 In-Memory (CSDL)',
    stdin: '',
    packages: ['sqlite3'],
    code: `import sqlite3\n\nconn = sqlite3.connect(":memory:")\ncur = conn.cursor()\ncur.execute("CREATE TABLE study (week INT, minutes INT)")\ncur.executemany("INSERT INTO study VALUES (?, ?)", [(1, 350), (2, 410)])\ntotal = cur.execute("SELECT SUM(minutes) FROM study").fetchone()[0]\nprint("Tổng phút 2 tuần:", total)\n`,
  },
  {
    id: 'numpy-demo',
    label: 'NumPy Vector & Cosine',
    stdin: '',
    packages: ['numpy'],
    code: `import numpy as np\n\nq = np.array([1.0, 2.0, 2.0])\nk = np.array([2.0, 2.0, 1.0])\ncosine = float(np.dot(q, k) / (np.linalg.norm(q) * np.linalg.norm(k)))\nprint(f"Cosine similarity: {cosine:.4f}")\n`,
  },
  {
    id: 'infinite-loop',
    label: 'Thử nghiệm Watchdog Timeout (5s)',
    stdin: '',
    packages: [] as string[],
    code: `# Bấm Dừng hoặc đợi 5 giây để xem Web Worker ngắt an toàn\nwhile True:\n    pass\n`,
  },
];

export default function PlaygroundPage() {
  const [activePreset, setActivePreset] = useState(SNIPPET_PRESETS[0]!);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Python Playground (Pyodide Web Worker Cô Lập)
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          Chạy thử Python 3.13 ngay trên trình duyệt với nút Dừng khẩn cấp, giới hạn 5 giây và hỗ
          trợ Stdin <code>input()</code>.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SNIPPET_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="btn-secondary text-xs"
            style={{
              borderColor:
                activePreset.id === preset.id ? 'var(--accent)' : 'var(--border-strong)',
              backgroundColor:
                activePreset.id === preset.id ? 'var(--accent-soft)' : 'var(--bg-surface)',
            }}
            onClick={() => setActivePreset(preset)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <CodePlaygroundPanel
        key={activePreset.id}
        titleVi={activePreset.label}
        initialCode={activePreset.code}
        initialStdin={activePreset.stdin}
        executionRuntime="PYODIDE_BROWSER"
        requiredPackages={activePreset.packages}
      />
    </div>
  );
}
