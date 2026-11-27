import type { ExecutionRuntime } from '@/types/domain';
import { MarkdownLesson } from '@/components/MarkdownLesson';

export function getRuntimeDescriptionVi(runtime: ExecutionRuntime): {
  label: string;
  detail: string;
} {
  switch (runtime) {
    case 'PYODIDE_BROWSER':
      return {
        label: 'Trình duyệt (Pyodide Web Worker)',
        detail: 'Chạy an toàn trong sandbox trình duyệt cho Python 3.13 / NumPy / sqlite3.',
      };
    case 'LOCAL_PYTHON_CPU':
      return {
        label: 'Windows 11 Local Python (.venv CPU)',
        detail: 'Chạy trên máy cá nhân với PowerShell, `.venv` Python 3.13.2 và 16GB RAM.',
      };
    case 'LOCAL_RTX4060_GPU':
      return {
        label: 'Windows 11 Local GPU (RTX 4060 8GB VRAM)',
        detail: 'Cần chạy cục bộ trên `.venv` + PyTorch CUDA (AMP fp16 để giữ peak < 6.5GB VRAM).',
      };
    case 'LOCAL_WSL2_DOCKER':
      return {
        label: 'Windows 11 WSL2 + Docker GPU',
        detail: 'Cần WSL2 Ubuntu + Docker + NVIDIA Container Toolkit (ví dụ Milvus / NVIDIA TAO).',
      };
  }
}

export function RuntimeNotice({ runtime }: { runtime: ExecutionRuntime }) {
  const info = getRuntimeDescriptionVi(runtime);
  return (
    <div
      className="rounded-md border px-3 py-2 text-xs"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--text-secondary)',
      }}
    >
      <strong style={{ color: 'var(--text-primary)' }}>Môi trường thực thi:</strong>{' '}
      <MarkdownLesson inline content={`${info.label} — ${info.detail}`} />
    </div>
  );
}
