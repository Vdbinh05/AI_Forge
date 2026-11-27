import { loadCareerPrepServer } from '@/lib/content/serverContent';
import { CareerCenterClient } from '@/components/CareerCenterClient';

export const dynamic = 'force-dynamic';

export default function CareerMatrixPage() {
  const prep = loadCareerPrepServer();
  return <CareerCenterClient prep={prep} />;
}
