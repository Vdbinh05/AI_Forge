import { loadProjectsStudioServer } from '@/lib/content/serverContent';
import { ProjectsCatalogClient } from '@/components/ProjectsCatalogClient';

export const dynamic = 'force-dynamic';

export default function ProjectsCatalogPage() {
  const studioProjects = loadProjectsStudioServer();
  return <ProjectsCatalogClient studioProjects={studioProjects} />;
}
