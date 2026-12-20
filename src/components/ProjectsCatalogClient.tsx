'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, FolderGit2 } from 'lucide-react';
import type { Project, ProjectMilestoneProgress } from '@/types/domain';
import type { ProjectStudioSpec } from '@/lib/content/serverContent';
import { DETAILED_PROJECTS } from '@/lib/content/curriculum';
import {
  db,
  ensureInitializedStorage,
  subscribeLiveQueryWhenVisible,
} from '@/lib/storage/db';
import { getRuntimeDescriptionVi } from '@/components/RuntimeNotice';
import { MarkdownLesson } from '@/components/MarkdownLesson';

const PROJECT_KIND_VI: Record<string, string> = {
  'mini-project': 'Mini-Project Cuối Phase',
  'portfolio-project': 'Dự án Portfolio Trọng tâm',
  'research-extension': 'Mở rộng Nghiên cứu',
};

export function ProjectsCatalogClient({
  studioProjects,
}: {
  studioProjects: ProjectStudioSpec[];
}) {
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [milestonesDone, setMilestonesDone] = useState<ProjectMilestoneProgress[]>([]);
  const [kindFilter, setKindFilter] = useState<string>('ALL');

  useEffect(() => {
    let active = true;
    const subscription = ensureInitializedStorage()
      .then(() => {
        if (!active) return;
        return subscribeLiveQueryWhenVisible(
          () => Promise.all([db.completedProjects.toArray(), db.projectMilestones.toArray()]),
          {
            next: ([rows, msRows]) => {
              if (!active) return;
              setCompletedIds(new Set(rows.map((r) => r.id)));
              setMilestonesDone(msRows.filter((m) => m.completed));
            },
          },
        );
      })
      .catch(() => {});
    return () => {
      active = false;
      void subscription.then((sub) => sub?.unsubscribe());
    };
  }, []);

  const studioMap = new Map(studioProjects.map((sp) => [sp.id, sp]));
  const mergedList: Array<{ graph: Project; studio?: ProjectStudioSpec }> = DETAILED_PROJECTS.map(
    (g) => ({ graph: g, studio: studioMap.get(g.id) }),
  );

  const filtered = mergedList.filter(
    ({ graph }) => kindFilter === 'ALL' || graph.kind === kindFilter,
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight m-0">
            Project Studio: Dự án Thực hành, Portfolio &amp; Nghiên cứu ({mergedList.length} dự án)
          </h1>
          <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Mỗi dự án tách rõ <code>starter/</code> (TODO để bạn tự code), <code>reference/</code>{' '}
            (khóa sau cảnh báo chống lệ thuộc AI), bộ kiểm thử <code>unittest</code> và hồ sơ phần cứng Windows 11 / RTX 4060 8GB.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc loại dự án">
          {[
            { id: 'ALL', label: `Tất cả (${mergedList.length})` },
            {
              id: 'mini-project',
              label: `Mini-Project (${mergedList.filter(({ graph }) => graph.kind === 'mini-project').length})`,
            },
            {
              id: 'portfolio-project',
              label: `Portfolio (${mergedList.filter(({ graph }) => graph.kind === 'portfolio-project').length})`,
            },
            {
              id: 'research-extension',
              label: `Nghiên cứu (${mergedList.filter(({ graph }) => graph.kind === 'research-extension').length})`,
            },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={kindFilter === f.id}
              onClick={() => setKindFilter(f.id)}
              className={kindFilter === f.id ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(({ graph, studio }) => {
          const isDone = completedIds.has(graph.id);
          const totalMilestones = (studio?.milestones ?? graph.milestones).length;
          const doneMilestonesCount = milestonesDone.filter((m) => m.projectId === graph.id).length;
          const runtimeInfo = getRuntimeDescriptionVi(graph.executionRuntime);

          return (
            <article key={graph.id} className="surface-card p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div
                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                    {PROJECT_KIND_VI[graph.kind] ?? graph.kind}
                  </span>
                  <span className="font-mono">{runtimeInfo.label}</span>
                </div>
                <h2 className="text-base font-semibold m-0">{studio?.titleVi ?? graph.titleVi}</h2>
                <p className="text-xs m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  <MarkdownLesson inline content={studio?.problemStatementVi ?? graph.summaryVi} />
                </p>
                <div className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  Mốc hoàn thành: {doneMilestonesCount}/{totalMilestones} ·{' '}
                  {studio ? `${studio.starterFilesPreview.length} tệp starter` : 'Khung dự án'}
                </div>
              </div>
              <div
                className="flex items-center justify-between pt-3 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <span
                  className="text-xs inline-flex items-center gap-1.5 tabular-nums"
                  style={{ color: isDone ? 'var(--success)' : 'var(--text-muted)' }}
                >
                  <CheckCircle2 size={14} strokeWidth={1.5} aria-hidden="true" />
                  {isDone ? 'Đã nghiệm thu' : `~${graph.estMinutes} phút`}
                </span>
                <Link href={`/projects/${graph.id}`} className="btn-primary text-xs no-underline">
                  <FolderGit2 size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Mở Project Studio</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
