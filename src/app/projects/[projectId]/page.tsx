'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { getProjectSpec } from '@/lib/content/curriculum';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import { RuntimeNotice } from '@/components/RuntimeNotice';
import { MarkdownLesson } from '@/components/MarkdownLesson';

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params?.projectId ?? '';
  const project = getProjectSpec(projectId);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    void ensureInitializedStorage().then(async () => {
      const found = await db.completedProjects.get(projectId);
      setCompleted(Boolean(found));
    });
  }, [projectId]);

  if (!project) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Không tìm thấy dự án: {projectId}</h1>
        <Link href="/projects" className="btn-secondary no-underline">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Quay lại danh sách dự án</span>
        </Link>
      </div>
    );
  }

  const handleToggleComplete = async () => {
    if (completed) {
      await db.completedProjects.delete(project.id);
      setCompleted(false);
    } else {
      await db.completedProjects.put({
        id: project.id,
        completedAt: new Date().toISOString(),
        notesVi: 'Đã nghiệm thu và chạy kiểm tra cục bộ trên Windows 11.',
      });
      setCompleted(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/projects" className="text-xs font-medium no-underline hover:underline" style={{ color: 'var(--accent)' }}>
            ← Quay lại danh sách dự án
          </Link>
          <h1 className="text-2xl font-bold tracking-tight mt-1 m-0">{project.titleVi}</h1>
          <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
            <MarkdownLesson content={project.summaryVi} inline />
          </p>
        </div>

        <button type="button" onClick={handleToggleComplete} className={completed ? 'btn-secondary' : 'btn-primary'}>
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>{completed ? 'Đã hoàn thành (Bấm để hủy)' : 'Đánh dấu hoàn thành dự án'}</span>
        </button>
      </div>

      <RuntimeNotice runtime={project.executionRuntime} />

      <section className="surface-card p-5 space-y-2 text-sm">
        <h2 className="text-base font-semibold m-0">Cấu hình & Lưu ý phần cứng Windows 11</h2>
        <p className="m-0" style={{ color: 'var(--text-secondary)' }}>
          <MarkdownLesson content={project.hardwareNotesVi} inline />
        </p>
      </section>

      <section className="surface-card p-5 space-y-4">
        <h2 className="text-base font-semibold m-0">Các mốc thực hiện (Milestones)</h2>
        <div className="space-y-3">
          {project.milestones.map((m) => (
            <div key={m.id} className="surface-subtle p-3.5 space-y-1.5 text-sm">
              <div className="font-semibold">{m.titleVi}</div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Sản phẩm cần có: <MarkdownLesson content={m.deliverableVi} inline />
              </div>
              <pre className="rounded border p-2 font-mono text-xs overflow-x-auto m-0" style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}>
                {m.verificationCommand}
              </pre>
            </div>
          ))}
        </div>
      </section>

      <section className="surface-card p-5 space-y-2">
        <h2 className="text-base font-semibold m-0">Tiêu chí tự nghiệm thu (Rubric)</h2>
        <ul className="m-0 pl-5 space-y-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          {project.rubricVi.map((r, i) => (
            <li key={i}>
              <MarkdownLesson content={r} inline />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
