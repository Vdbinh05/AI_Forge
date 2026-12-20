import { notFound } from 'next/navigation';
import { GRAPH_PROJECTS, getProjectSpec } from '@/lib/content/curriculum';
import { loadProjectStudioByIdServer } from '@/lib/content/serverContent';
import { ProjectStudioClient } from '@/components/ProjectStudioClient';
import { normalizeRouteActivityId } from '@/components/adaptiveScheduleUi';

export const dynamic = 'force-dynamic';

const CANONICAL_PROJECT_IDS = new Set(GRAPH_PROJECTS.map((p) => p.id));

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const baseId = normalizeRouteActivityId(projectId, CANONICAL_PROJECT_IDS);
  const graphProject = getProjectSpec(baseId);
  const studio = loadProjectStudioByIdServer(baseId);
  if (!graphProject && !studio) {
    notFound();
  }
  return (
    <ProjectStudioClient
      key={baseId}
      projectId={baseId}
      graphProject={graphProject}
      studio={studio}
    />
  );
}
