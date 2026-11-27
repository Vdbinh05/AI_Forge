import { getProjectSpec } from '@/lib/content/curriculum';
import { loadProjectStudioByIdServer } from '@/lib/content/serverContent';
import { ProjectStudioClient } from '@/components/ProjectStudioClient';

export const dynamic = 'force-dynamic';

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const graphProject = getProjectSpec(projectId);
  const studio = loadProjectStudioByIdServer(projectId);
  return (
    <ProjectStudioClient
      projectId={projectId}
      graphProject={graphProject}
      studio={studio}
    />
  );
}
