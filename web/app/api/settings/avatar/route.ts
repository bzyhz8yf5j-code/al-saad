import { authenticatedRequest } from '@/lib/authenticated-api';
import { requireCsrf } from '@/lib/csrf';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;

  const incoming = await request.formData();
  const avatar = incoming.get('avatar');
  if (!(avatar instanceof File)) {
    return Response.json({ message: 'اختر صورة صالحة' }, { status: 400 });
  }

  const form = new FormData();
  form.set('avatar', avatar, avatar.name);
  return authenticatedRequest('/users/me/avatar', {
    method: 'POST',
    body: form,
  });
}

export async function DELETE(request: Request): Promise<Response> {
  const rejected = await requireCsrf(request);
  if (rejected) return rejected;
  return authenticatedRequest('/users/me/avatar', { method: 'DELETE' });
}
