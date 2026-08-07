import { authenticatedRequest } from '@/lib/authenticated-api';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const url = new URL(request.url);
  const params = new URLSearchParams();
  const startDate = url.searchParams.get('startDate');
  const days = url.searchParams.get('days');
  if (startDate) params.set('startDate', startDate);
  if (days) params.set('days', days);
  const serialized = params.toString();
  const query = serialized ? `?${serialized}` : '';
  return authenticatedRequest(`/prayer-times/schedule${query}`);
}
