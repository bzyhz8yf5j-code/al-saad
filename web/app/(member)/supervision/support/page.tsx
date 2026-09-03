import { redirect } from 'next/navigation';
import {
  SupportReviewPanel,
  type SupervisionSupportRequest,
} from '@/components/supervision/support-review-panel';
import { authenticatedJson } from '@/lib/authenticated-api';

export const dynamic = 'force-dynamic';

export default async function SupervisionSupportPage() {
  const requests = await authenticatedJson<SupervisionSupportRequest[]>(
    '/admin/support-requests?status=SUBMITTED&limit=40',
  );

  if (!requests) redirect('/supervision');

  return <SupportReviewPanel initialRequests={requests} />;
}
