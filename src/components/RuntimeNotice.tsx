import { Cpu, Globe, HardDrive, Server } from 'lucide-react';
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
        detail: 'Chạy cô lập ngay trên trình duyệt cho Python 3.13, NumPy và sqlite3.',
      };
    case 'LOCAL_PYTHON_CPU':
      return {
        label: 'Windows 11 Local Python (.venv CPU)',
        detail: 'Chạy trên máy cá nhân với PowerShell, `.venv` Python 3.13.2 và 16GB RAM.',
      };
    case 'LOCAL_RTX4060_GPU':
      return {
        label: 'Windows 11 Local GPU (RTX 4060 8GB VRAM)',
        detail: 'Chạy cục bộ trên `.venv` + PyTorch CUDA (bật AMP fp16 giữ peak < 6.5GB VRAM).',
      };
    case 'LOCAL_WSL2_DOCKER':
      return {
        label: 'Windows 11 WSL2 + Docker GPU',
        detail: 'Chạy trên WSL2 Ubuntu + Docker + NVIDIA Container Toolkit (Milvus / TAO).',
      };
  }
}

export function RuntimeNotice({
  runtime,
  compact = false,
}: {
  runtime: ExecutionRuntime;
  compact?: boolean;
}) {
  const info = getRuntimeDescriptionVi(runtime);
  const Icon =
    runtime === 'PYODIDE_BROWSER'
      ? Globe
      : runtime === 'LOCAL_RTX4060_GPU'
        ? Cpu
        : runtime === 'LOCAL_WSL2_DOCKER'
          ? Server
          : HardDrive;
  const isLocal = runtime !== 'PYODIDE_BROWSER';

  return (
    <div
      className="flex items-start gap-2 rounded-md border px-3 py-1.5 text-xs"
      style={{
        backgroundColor: isLocal ? 'var(--warning-soft)' : 'var(--bg-subtle)',
        borderColor: isLocal ? 'var(--warning)' : 'var(--border-hairline)',
        color: 'var(--text-secondary)',
      }}
    >
      <Icon
        size={14}
        strokeWidth={1.5}
        className="shrink-0 mt-0.5"
        style={{ color: isLocal ? 'var(--warning)' : 'var(--text-muted)' }}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <strong style={{ color: 'var(--text-primary)' }}>Môi trường thực thi:</strong>{' '}
        {compact ? (
          <span>{info.label}</span>
        ) : (
          <MarkdownLesson inline content={`${info.label} — ${info.detail}`} />
        )}
      </div>
    </div>
  );
}
