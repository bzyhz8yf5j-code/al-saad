'use client';

import Image from 'next/image';
import type { ReactNode, TouchEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SaadIcon } from '@/components/brand/saad-icon';
import { csrfFetch } from '@/lib/csrf-fetch';
import styles from './member-status-rail-v2.module.css';

type StatusKind = 'POST' | 'PRAYER';
type StatusMediaKind = 'IMAGE' | 'VIDEO';
type StatusAuthor = { publicId: string; displayName: string; avatarUrl: string | null };
type MemberStatus = {
  publicId: string;
  ownedByViewer: boolean;
  kind: StatusKind;
  body: string;
  mediaKind: StatusMediaKind | null;
  mediaUrl: string | null;
  viewCount?: number;
  author: StatusAuthor;
  createdAt: string;
  expiresAt: string;
};
type StatusViewerItem = {
  publicId: string;
  displayName: string;
  avatarUrl: string | null;
  viewedAt: string;
};
type ViewersResult = { count: number; viewers: StatusViewerItem[] };
type StatusGroup = { author: StatusAuthor; statuses: MemberStatus[] };
type Viewer = { publicId: string; displayName: string };
type StatusData = { mine: MemberStatus[]; feed: MemberStatus[] };

function unwrap<T>(value: unknown): T {
  if (value && typeof value === 'object' && !Array.isArray(value) && 'data' in value) {
    return (value as { data: T }).data;
  }
  return value as T;
}

async function responseMessage(response: Response): Promise<string> {
  try {
    const value = (await response.json()) as { message?: unknown };
    return typeof value.message === 'string' ? value.message : 'تعذر إكمال الطلب حالياً';
  } catch {
    return 'تعذر إكمال الطلب حالياً';
  }
}

async function fetchStatusData(): Promise<StatusData> {
  const [mineResponse, feedResponse] = await Promise.all([
    fetch('/api/statuses/mine', { cache: 'no-store' }),
    fetch('/api/statuses/feed', { cache: 'no-store' }),
  ]);
  if (!mineResponse.ok || !feedResponse.ok) throw new Error('تعذر تحميل الحالات حالياً');
  const [mineBody, feedBody] = await Promise.all([mineResponse.json(), feedResponse.json()]);
  const now = Date.now();
  const active = (items: MemberStatus[]) => items.filter((item) => Date.parse(item.expiresAt) > now);
  return {
    mine: active(unwrap<MemberStatus[]>(mineBody)),
    feed: active(unwrap<MemberStatus[]>(feedBody)),
  };
}

function groupStatuses(statuses: MemberStatus[]): StatusGroup[] {
  const groups = new Map<string, StatusGroup>();
  for (const status of statuses) {
    const group = groups.get(status.author.publicId);
    if (group) group.statuses.push(status);
    else groups.set(status.author.publicId, { author: status.author, statuses: [status] });
  }
  return [...groups.values()].map((group) => ({
    ...group,
    statuses: group.statuses.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)),
  }));
}

function relativeTime(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return 'الآن';
  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat('ar', { numeric: 'auto' });
  if (Math.abs(seconds) < 60) return formatter.format(seconds, 'second');
  const minutes = Math.round(seconds / 60);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, 'minute');
  return formatter.format(Math.round(minutes / 60), 'hour');
}

function useBodyScrollLock() {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);
}

function Avatar({ publicId, displayName, size = 64 }: { publicId: string; displayName: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={styles.avatar} style={{ width: size, height: size }}>
      {!failed ? (
        <Image
          alt={displayName}
          height={size}
          onError={() => setFailed(true)}
          src={`/api/members/${encodeURIComponent(publicId)}/avatar`}
          unoptimized
          width={size}
        />
      ) : (
        <span aria-hidden="true">{displayName.trim().charAt(0) || 'س'}</span>
      )}
    </span>
  );
}

export function MemberStatusRail({ viewer }: { viewer: Viewer }) {
  const [mine, setMine] = useState<MemberStatus[]>([]);
  const [feed, setFeed] = useState<MemberStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [viewerGroup, setViewerGroup] = useState<StatusGroup | null>(null);

  useEffect(() => {
    let current = true;
    void fetchStatusData()
      .then((data) => {
        if (!current) return;
        setMine(data.mine);
        setFeed(data.feed);
      })
      .catch((error: unknown) => {
        if (current) setMessage(error instanceof Error ? error.message : 'تعذر تحميل الحالات حالياً');
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, []);

  async function refresh() {
    setLoading(true);
    setMessage('');
    try {
      const data = await fetchStatusData();
      setMine(data.mine);
      setFeed(data.feed);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'تعذر تحميل الحالات حالياً');
    } finally {
      setLoading(false);
    }
  }

  const groups = useMemo(() => groupStatuses(feed), [feed]);
  const ownGroup = useMemo<StatusGroup | null>(() => {
    if (mine.length === 0) return null;
    return {
      author: mine[0]?.author ?? { publicId: viewer.publicId, displayName: viewer.displayName, avatarUrl: null },
      statuses: [...mine].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)),
    };
  }, [mine, viewer]);

  return (
    <section className={styles.shell} aria-label="حالات أعضاء السعد">
      <div className={styles.heading}>
        <div className={styles.headingCopy}>
          <span className={styles.headingIcon} aria-hidden="true">
            <SaadIcon name="khatma" size={23} />
          </span>
          <div>
            <h2>لحظات السعد</h2>
            <span className={styles.note}>تختفي بعد 24 ساعة</span>
          </div>
        </div>
        <button
          aria-expanded={expanded}
          className={styles.showAll}
          onClick={() => setExpanded((value) => !value)}
          type="button"
        >
          <span>{expanded ? 'عرض أقل' : 'عرض الكل'}</span>
          <SaadIcon name="chevron-left" size={18} />
        </button>
      </div>

      <div
        className={`${styles.rail} ${expanded ? styles.railExpanded : ''}`}
        role="list"
        aria-label="الحالات المتاحة"
      >
        <button
          aria-label="إضافة حالة جديدة"
          className={styles.addTile}
          onClick={() => setComposerOpen(true)}
          role="listitem"
          type="button"
        >
          <span className={styles.addCircle} aria-hidden="true">+</span>
          <span className={styles.addLabel}>أضف حالة</span>
        </button>

        {ownGroup ? (
          <button
            aria-label="عرض حالتي"
            className={styles.tileButton}
            onClick={() => setViewerGroup(ownGroup)}
            role="listitem"
            type="button"
          >
            <StatusTile
              containsPrayer={mine.some((item) => item.kind === 'PRAYER')}
              displayName="حالتي"
              hasStatus
              publicId={viewer.publicId}
            />
          </button>
        ) : null}

        {groups.map((group) => (
          <button
            aria-label={`عرض حالة ${group.author.displayName}`}
            className={styles.tileButton}
            key={group.author.publicId}
            onClick={() => setViewerGroup(group)}
            role="listitem"
            type="button"
          >
            <StatusTile
              containsPrayer={group.statuses.some((item) => item.kind === 'PRAYER')}
              displayName={group.author.displayName}
              hasStatus
              publicId={group.author.publicId}
            />
          </button>
        ))}

        {loading ? <span className={styles.loading}>جارٍ تحميل الحالات…</span> : null}
        {!loading && groups.length === 0 && !ownGroup ? (
          <span className={styles.empty}>لا توجد حالات أخرى بعد</span>
        ) : null}
      </div>

      {message ? <p className={styles.message}>{message}</p> : null}
      {composerOpen ? (
        <Composer onClose={() => setComposerOpen(false)} onCreated={async () => { setComposerOpen(false); await refresh(); }} />
      ) : null}
      {viewerGroup ? (
        <StatusViewer group={viewerGroup} onClose={() => setViewerGroup(null)} onDeleted={async () => { setViewerGroup(null); await refresh(); }} />
      ) : null}
    </section>
  );
}

function StatusTile({ publicId, displayName, hasStatus, containsPrayer }: {
  publicId: string;
  displayName: string;
  hasStatus: boolean;
  containsPrayer: boolean;
}) {
  const ring = hasStatus ? (containsPrayer ? styles.ringPrayer : styles.ringPost) : styles.ringEmpty;
  return (
    <span className={styles.tile}>
      <span className={`${styles.ring} ${ring}`}>
        <Avatar displayName={displayName} publicId={publicId} />
        {containsPrayer ? <span className={styles.prayerBadge}>دعاء</span> : null}
      </span>
      <span className={styles.tileName}>{displayName}</span>
    </span>
  );
}

function Composer({ onClose, onCreated }: { onClose: () => void; onCreated: () => Promise<void> }) {
  const [kind, setKind] = useState<StatusKind>('POST');
  const [body, setBody] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function chooseFile(value: File | null) {
    setMessage('');
    if (!value) {
      setFile(null);
      setPreviewUrl('');
      return;
    }
    if (value.size > 25 * 1024 * 1024) {
      setFile(null);
      setPreviewUrl('');
      setMessage('حجم الصورة أو الفيديو يجب ألا يتجاوز 25 ميغابايت.');
      return;
    }
    setFile(value);
    setPreviewUrl(URL.createObjectURL(value));
  }

  async function submit() {
    const trimmed = body.trim();
    if ((!trimmed && !file) || saving) return;
    setSaving(true);
    setMessage('');
    try {
      let response: Response;
      if (file) {
        const form = new FormData();
        form.set('kind', kind);
        form.set('body', trimmed);
        form.set('file', file);
        response = await csrfFetch('/api/statuses/media', { method: 'POST', body: form });
      } else {
        response = await csrfFetch('/api/statuses', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ kind, body: trimmed }),
        });
      }
      if (!response.ok) return setMessage(await responseMessage(response));
      await onCreated();
    } catch {
      setMessage('تعذر نشر الحالة حالياً');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal onClose={onClose} title="إضافة حالة">
      <div className={styles.composer}>
        <div className={styles.kindSwitch} role="group" aria-label="نوع الحالة">
          <button
            aria-pressed={kind === 'POST'}
            className={kind === 'POST' ? styles.kindActive : undefined}
            onClick={() => setKind('POST')}
            type="button"
          >
            مشاركة
          </button>
          <button
            aria-pressed={kind === 'PRAYER'}
            className={kind === 'PRAYER' ? styles.kindPrayerActive : undefined}
            onClick={() => setKind('PRAYER')}
            type="button"
          >
            دعاء
          </button>
        </div>

        <label className={styles.mediaPicker}>
          <span className={styles.mediaPickerIcon} aria-hidden="true">
            <SaadIcon name="community" size={20} />
          </span>
          <span className={styles.mediaPickerCopy}>
            <strong>{file ? 'تغيير الصورة أو الفيديو' : 'إضافة صورة أو فيديو'}</strong>
            <small>JPEG / PNG / WebP / MP4 / MOV / WebM — حتى 25MB</small>
          </span>
          <input
            accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
            className={styles.fileInput}
            onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
            type="file"
          />
        </label>

        {file && previewUrl ? (
          <div className={styles.mediaPreview}>
            {file.type.startsWith('image/') ? (
              <Image alt="معاينة الصورة" height={420} src={previewUrl} unoptimized width={320} />
            ) : (
              <video controls playsInline preload="metadata" src={previewUrl} />
            )}
            <button className={styles.removeMedia} onClick={() => chooseFile(null)} type="button">إزالة الوسائط</button>
          </div>
        ) : null}

        <div className={`${styles.preview} ${kind === 'PRAYER' ? styles.previewPrayer : ''}`}>
          <span className={styles.previewIcon} aria-hidden="true">{kind === 'PRAYER' ? '✦' : '❝'}</span>
          <textarea
            aria-label={kind === 'PRAYER' ? 'اكتب الدعاء' : 'اكتب الحالة'}
            autoFocus={!file}
            maxLength={600}
            onChange={(event) => setBody(event.target.value)}
            placeholder={file ? 'أضف تعليقاً إن أحببت…' : kind === 'PRAYER' ? 'اكتب الدعاء الذي تريد مشاركته…' : 'ماذا تحب أن تشارك اليوم؟'}
            value={body}
          />
          <span className={styles.counter}>{body.length}/600</span>
        </div>

        <p className={styles.expires}>الحالة تظهر فقط لمن تسمح لهم الخصوصية، وتختفي تلقائياً بعد 24 ساعة.</p>
        {message ? <p className={styles.error}>{message}</p> : null}
        <button className={styles.publish} disabled={saving || (!body.trim() && !file)} onClick={() => void submit()} type="button">
          {saving ? 'جارٍ النشر…' : kind === 'PRAYER' ? 'نشر الدعاء' : 'نشر الحالة'}
        </button>
      </div>
    </Modal>
  );
}

function StoryMedia({ item }: { item: MemberStatus }) {
  if (!item.mediaKind) return null;
  const url = `/api/statuses/${encodeURIComponent(item.publicId)}/media`;
  return item.mediaKind === 'IMAGE' ? (
    <Image className={styles.storyMedia} alt="صورة الحالة" height={1080} src={url} unoptimized width={810} />
  ) : (
    <video className={styles.storyMedia} controls playsInline preload="metadata" src={url} />
  );
}

function StatusViewer({ group, onClose, onDeleted }: {
  group: StatusGroup;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const [selection, setSelection] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState('');
  const [viewers, setViewers] = useState<ViewersResult | null>(null);
  const [viewersLoading, setViewersLoading] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const item = group.statuses[Math.min(selection, group.statuses.length - 1)];

  useBodyScrollLock();

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft') {
        setViewers(null);
        setSelection((value) => Math.min(value + 1, group.statuses.length - 1));
      }
      if (event.key === 'ArrowRight') {
        setViewers(null);
        setSelection((value) => Math.max(value - 1, 0));
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [group.statuses.length, onClose]);

  useEffect(() => {
    if (!item || item.ownedByViewer) return;
    void csrfFetch(`/api/statuses/${encodeURIComponent(item.publicId)}/view`, { method: 'POST' });
  }, [item]);

  if (!item) return null;

  function selectPrevious() {
    setViewers(null);
    setSelection((value) => Math.max(value - 1, 0));
  }

  function selectNext() {
    setViewers(null);
    setSelection((value) => Math.min(group.statuses.length - 1, value + 1));
  }

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  }

  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) selectNext();
    else selectPrevious();
  }

  async function remove() {
    if (!item.ownedByViewer || deleting) return;
    setDeleting(true);
    setMessage('');
    try {
      const response = await csrfFetch(`/api/statuses/${encodeURIComponent(item.publicId)}`, { method: 'DELETE' });
      if (!response.ok) return setMessage(await responseMessage(response));
      await onDeleted();
    } catch {
      setMessage('تعذر حذف الحالة حالياً');
    } finally {
      setDeleting(false);
    }
  }

  async function loadViewers() {
    if (!item.ownedByViewer || viewersLoading) return;
    setViewersLoading(true);
    setMessage('');
    try {
      const response = await fetch(`/api/statuses/${encodeURIComponent(item.publicId)}/viewers`, { cache: 'no-store' });
      if (!response.ok) return setMessage(await responseMessage(response));
      setViewers(unwrap<ViewersResult>(await response.json()));
    } catch {
      setMessage('تعذر تحميل المشاهدات حالياً');
    } finally {
      setViewersLoading(false);
    }
  }

  return (
    <div
      className={styles.viewerBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="عرض الحالة"
      onClick={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <div className={styles.viewer}>
        <div className={styles.progress} aria-label={`${selection + 1} من ${group.statuses.length}`}>
          {group.statuses.map((status, index) => (
            <span className={index <= selection ? styles.progressActive : undefined} key={status.publicId} />
          ))}
        </div>

        <header className={styles.viewerHeader}>
          <Avatar displayName={group.author.displayName} publicId={group.author.publicId} size={42} />
          <div className={styles.viewerIdentity}>
            <strong>{group.author.displayName}</strong>
            <span>{relativeTime(item.createdAt)} · تختفي بعد 24 ساعة</span>
          </div>
          <button aria-label="إغلاق" className={styles.viewerClose} onClick={onClose} type="button">×</button>
        </header>

        <div className={styles.storyStage} onTouchEnd={onTouchEnd} onTouchStart={onTouchStart}>
          <div className={`${styles.story} ${item.kind === 'PRAYER' ? styles.storyPrayer : ''} ${item.mediaKind ? styles.storyWithMedia : ''}`}>
            <StoryMedia item={item} />
            {item.body ? <p>{item.body}</p> : null}
            {item.kind === 'PRAYER' ? <span className={styles.ameen}>آمين</span> : null}
          </div>
          {group.statuses.length > 1 ? (
            <>
              <button
                aria-label="الحالة السابقة"
                className={`${styles.navZone} ${styles.navPrev}`}
                disabled={selection === 0}
                onClick={selectPrevious}
                type="button"
              >السابق</button>
              <button
                aria-label="الحالة التالية"
                className={`${styles.navZone} ${styles.navNext}`}
                disabled={selection === group.statuses.length - 1}
                onClick={selectNext}
                type="button"
              >التالي</button>
            </>
          ) : null}
        </div>

        {group.statuses.length > 1 ? (
          <div className={styles.viewerNavigation}>
            <span>{selection + 1} / {group.statuses.length}</span>
          </div>
        ) : null}

        {item.ownedByViewer ? (
          <div className={styles.ownerActions}>
            <button className={styles.viewsButton} disabled={viewersLoading} onClick={() => void loadViewers()} type="button">
              {viewersLoading ? 'جارٍ التحميل…' : `${viewers?.count ?? item.viewCount ?? 0} مشاهدة`}
            </button>
            <button className={styles.delete} disabled={deleting} onClick={() => void remove()} type="button">
              {deleting ? 'جارٍ الحذف…' : 'حذف الحالة'}
            </button>
          </div>
        ) : null}

        {viewers ? (
          <div className={styles.viewersPanel}>
            <strong>المشاهدون</strong>
            {viewers.viewers.length === 0 ? <span>لا توجد مشاهدات بعد.</span> : viewers.viewers.map((value) => (
              <div className={styles.viewerRow} key={value.publicId}>
                <Avatar displayName={value.displayName} publicId={value.publicId} size={34} />
                <span>{value.displayName}</span>
                <small>{relativeTime(value.viewedAt)}</small>
              </div>
            ))}
          </div>
        ) : null}
        {message ? <p className={styles.viewerError}>{message}</p> : null}
      </div>
    </div>
  );
}

function Modal({ children, onClose, title }: { children: ReactNode; onClose: () => void; title: string }) {
  useBodyScrollLock();

  useEffect(() => {
    const key = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <div className={styles.modal}>
        <header className={styles.modalHeader}>
          <div className={styles.modalTitleGroup}>
            <span>حالات السعد</span>
            <h3>{title}</h3>
          </div>
          <button aria-label="إغلاق" className={styles.closeButton} onClick={onClose} type="button">×</button>
        </header>
        {children}
      </div>
    </div>
  );
}
