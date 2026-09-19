'use client';

import Image from 'next/image';
import { ChangeEvent, useState } from 'react';
import { csrfFetch } from '@/lib/csrf-fetch';

interface Props {
  publicId: string;
  displayName: string;
  initialHasAvatar: boolean;
}

function message(value: unknown): string {
  if (!value || typeof value !== 'object') return 'تعذر تحديث الصورة';
  const text = (value as { message?: unknown }).message;
  return typeof text === 'string' ? text : 'تعذر تحديث الصورة';
}

export function AvatarManager({ publicId, displayName, initialHasAvatar }: Props) {
  const [hasAvatar, setHasAvatar] = useState(initialHasAvatar);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setStatus('الصيغة المسموحة JPEG أو PNG أو WebP فقط');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setStatus('حجم الصورة يجب ألا يتجاوز 5 ميغابايت');
      return;
    }

    setBusy(true);
    setStatus('');
    const form = new FormData();
    form.set('avatar', file, file.name);
    const response = await csrfFetch('/api/settings/avatar', {
      method: 'POST',
      body: form,
    });
    const body = (await response.json().catch(() => null)) as unknown;
    setBusy(false);
    if (!response.ok) {
      setStatus(message(body));
      return;
    }
    setHasAvatar(true);
    setVersion(Date.now());
    setStatus('تم حفظ الصورة الشخصية');
  }

  async function remove() {
    setBusy(true);
    setStatus('');
    const response = await csrfFetch('/api/settings/avatar', { method: 'DELETE' });
    const body = (await response.json().catch(() => null)) as unknown;
    setBusy(false);
    if (!response.ok) {
      setStatus(message(body));
      return;
    }
    setHasAvatar(false);
    setStatus('تم حذف الصورة الشخصية');
  }

  const imageUrl = hasAvatar
    ? `/api/members/${encodeURIComponent(publicId)}/avatar?v=${version}`
    : null;

  return (
    <section className="member-card avatar-manager" aria-labelledby="avatar-title">
      <div
        className="avatar-manager__image"
        style={imageUrl ? { backgroundImage: `url(${JSON.stringify(imageUrl)})` } : undefined}
        role="img"
        aria-label={hasAvatar ? `الصورة الشخصية لـ${displayName}` : 'لا توجد صورة شخصية'}
      >
        {!hasAvatar && (
          <Image
            alt=""
            height={112}
            src="/brand/al-saad-app-icon-192.png"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            width={112}
          />
        )}
      </div>
      <div className="avatar-manager__content">
        <h2 id="avatar-title">الصورة الشخصية</h2>
        <p>تُحفظ كملف خاص مملوك لحسابك، وتُعرض وفق إعدادات خصوصية الملف.</p>
        <div className="settings-actions">
          <label className="button button--primary">
            {busy ? 'جارٍ الحفظ…' : hasAvatar ? 'استبدال الصورة' : 'رفع صورة'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              disabled={busy}
              onChange={upload}
            />
          </label>
          {hasAvatar && (
            <button className="button button--ghost" type="button" disabled={busy} onClick={remove}>
              حذف الصورة
            </button>
          )}
        </div>
        {status && <p className="form-message" role="status">{status}</p>}
      </div>
    </section>
  );
}
