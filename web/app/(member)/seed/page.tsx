import type { Metadata } from 'next';
import {
  type ApprovedSaadSeed,
  type SaadSeedMine,
  SaadSeedWorkspace,
} from '@/components/seed/saad-seed-workspace';
import { authenticatedJson } from '@/lib/authenticated-api';
import './seed.css';

export const metadata: Metadata = { title: 'بذرة السعد' };
export const dynamic = 'force-dynamic';

export default async function SaadSeedPage() {
  const [mine, approved] = await Promise.all([
    authenticatedJson<SaadSeedMine[]>('/saad-seeds/me?limit=50'),
    authenticatedJson<ApprovedSaadSeed[]>('/saad-seeds/approved?limit=24'),
  ]);

  return (
    <SaadSeedWorkspace
      initialMine={mine ?? []}
      initialApproved={approved ?? []}
    />
  );
}
