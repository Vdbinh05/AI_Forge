'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, FolderGit2 } from 'lucide-react';
import { DETAILED_PROJECTS } from '@/lib/content/curriculum';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import { getRuntimeDescriptionVi } from '@/components/RuntimeNotice';
import { MarkdownLesson } from '@/components/MarkdownLesson';

const PROJECT_KIND_VI: Record<string, string> = {
  'mini-project': 'Mini-Project Cuối Phase',
  'portfolio-project': 'Dự án Portfolio Trọng tâm',
  'research-extension': 'Mở rộng Nghiên cứu',
};

export default function ProjectsCatalogPage() {
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(async () => {
      const rows = await db.completedProjects.toArray();
      if (!active) return;
      setCompletedIds(new Set(rows.map((r) => r.id)));
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Dự án Thực hành, Portfolio &amp; Nghiên cứu ({DETAILED_PROJECTS.length} dự án)
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          Các bài toán tổng hợp có tách rõ môi trường thực thi cục bộ trên Windows 11 (`.venv`,
          RTX 4060 8GB VRAM, hoặc WSL2 Docker GPU) và tiêu chí nghiệm thu thực tế.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DETAILED_PROJECTS.map((proj) => {
          const isDone = completedIds.has(proj.id);
          const runtimeInfo = getRuntimeDescriptionVi(proj.executionRuntime);
          return (
            <article key={proj.id} className="surface-card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span className="font-semibold">{PROJECT_KIND_VI[proj.kind] ?? proj.kind}</span>
                  <span>{runtimeInfo.label}</span>
                </div>
                <h2 className="text-base font-semibold m-0">{proj.titleVi}</h2>
                <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                  <MarkdownLesson inline content={proj.summaryVi} />
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                <span className="text-xs inline-flex items-center gap-1 tabular-nums" style={{ color: isDone ? 'var(--success)' : 'var(--text-muted)' }}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  {isDone ? 'Đã hoàn thành' : `~${proj.estMinutes} phút`}
                </span>
                <Link href={`/projects/${proj.id}`} className="btn-primary text-xs no-underline">
                  <FolderGit2 size={14} aria-hidden="true" />
                  <span>Xem hướng dẫn &amp; Checklist</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
