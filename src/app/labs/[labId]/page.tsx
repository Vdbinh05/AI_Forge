import { notFound } from 'next/navigation';
import { LAB_CATALOG } from '@/lib/labs/engines';
import { LabDetailClient } from '@/components/LabDetailClient';
import { normalizeRouteActivityId } from '@/components/adaptiveScheduleUi';

export const dynamic = 'force-dynamic';

const CANONICAL_LAB_IDS = new Set(LAB_CATALOG.map((item) => item.id));

export default async function LabDetailPage({
  params,
}: {
  params: Promise<{ labId: string }>;
}) {
  const { labId } = await params;
  const baseId = normalizeRouteActivityId(labId, CANONICAL_LAB_IDS);
  const lab = LAB_CATALOG.find((item) => item.id === baseId);
  if (!lab) {
    notFound();
  }
  return <LabDetailClient key={lab.id} lab={lab} />;
}
