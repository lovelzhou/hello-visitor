import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Database,
  ImagePlus,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import { ECO_BADGES } from '../data/demoTripMetadata';
import { getLocalStorageOriginNotice } from '../storage/browserTripRepository';
import { TripStorageError } from '../storage/tripDb';
import type { TripDraftInput } from '../storage/tripRepository';
import type { EcoBadge, Trip } from '../types/trip';
import { useFocusTrap } from '../utils/useFocusTrap';
import { EcoBadgeIcon } from './EcoBadgeIcon';

const ECO_BADGE_LIST: EcoBadge[] = [
  ECO_BADGES.coast,
  ECO_BADGES.highland,
  ECO_BADGES.heritage,
  ECO_BADGES.snow,
];

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface TripManagerDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialTrip?: Trip | null;
  onClose: () => void;
  onSubmit: (draft: TripDraftInput) => Promise<void>;
}

export function TripManagerDialog({
  open,
  mode,
  initialTrip,
  onClose,
  onSubmit,
}: TripManagerDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayIsoDate());
  const [location, setLocation] = useState('');
  const [province, setProvince] = useState('');
  const [ecoBadgeId, setEcoBadgeId] = useState<EcoBadge['id']>('highland');
  const [treeQuote, setTreeQuote] = useState('');
  const [proseText, setProseText] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [removeCoverMedia, setRemoveCoverMedia] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync initial fields ONLY when opening the dialog (never clear draft on submit failure!)
  useEffect(() => {
    if (!open) {
      return;
    }
    setErrorMessage(null);
    setSubmitting(false);
    setCoverFile(null);
    setRemoveCoverMedia(false);

    if (mode === 'edit' && initialTrip) {
      setTitle(initialTrip.title);
      setDate(initialTrip.date);
      setLocation(initialTrip.location);
      setProvince(initialTrip.province);
      setEcoBadgeId(initialTrip.ecoBadge.id);
      setTreeQuote(initialTrip.treeQuote);
      setProseText(initialTrip.prose.join('\n\n'));
    } else {
      setTitle('');
      setDate(getTodayIsoDate());
      setLocation('');
      setProvince('');
      setEcoBadgeId('highland');
      setTreeQuote('');
      setProseText('');
    }
  }, [open, mode, initialTrip]);

  // Manage ephemeral preview Object URL for newly selected local image File
  useEffect(() => {
    if (!coverFile) {
      setCoverPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [coverFile]);

  const handleSafeClose = () => {
    if (submitting) {
      return;
    }
    onClose();
  };

  useFocusTrap(panelRef, open, handleSafeClose);

  if (!open) {
    return null;
  }

  const originNotice = getLocalStorageOriginNotice();

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) {
      return;
    }
    setErrorMessage(null);
    setSubmitting(true);

    try {
      await onSubmit({
        title,
        date,
        location,
        province,
        ecoBadgeId,
        treeQuote,
        proseText,
        coverBlob: coverFile,
        removeCoverMedia,
      });
      // Only close after parent's IndexedDB transaction completes (`tx.oncomplete`)
      onClose();
    } catch (err) {
      const msg =
        err instanceof TripStorageError
          ? err.message
          : err instanceof Error
            ? err.message
            : '保存失败，请稍后重试。当前编辑内容已完整保留。';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-manager-title"
      data-testid="trip-manager-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/48 p-4 backdrop-blur-xs"
      onClick={handleSafeClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="tt-glass-l3 tt-animate-rise flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-[var(--tt-border-subtle)] text-[var(--tt-text-primary)] shadow-[var(--tt-shadow-soft)] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--tt-border-subtle)] px-6 py-4">
          <div>
            <p className="font-mono text-[11px] font-medium text-[var(--tt-accent-primary)]">
              M2-01 本地 IndexedDB 真实存储
            </p>
            <h2
              id="trip-manager-title"
              className="mt-0.5 font-serif text-xl font-semibold text-[var(--tt-text-primary)]"
            >
              {mode === 'edit' ? '编辑本地旅程' : '浇灌新旅程'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleSafeClose}
            disabled={submitting}
            aria-label="关闭旅程表单"
            className="tt-interactive flex h-11 w-11 items-center justify-center rounded-xl text-[var(--tt-text-secondary)] hover:bg-[var(--tt-surface-2)] hover:text-[var(--tt-text-primary)] disabled:opacity-40 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleFormSubmit}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="flex-1 overflow-y-auto px-6 py-4">
          {errorMessage && (
            <div
              role="alert"
              data-testid="trip-form-error"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-700 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">写入未完成（已保留当前表单内容）</p>
                <p className="mt-0.5">{errorMessage}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[var(--tt-text-secondary)]">
                旅程标题 <span className="text-[var(--tt-accent-warm)]">*</span>
              </span>
              <input
                type="text"
                required
                data-testid="trip-input-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：敦煌鸣沙山落日"
                className="mt-1.5 w-full rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-3.5 py-2.5 text-sm text-[var(--tt-text-primary)] placeholder:text-[var(--tt-text-muted)] focus:border-[var(--tt-accent-primary)] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[var(--tt-text-secondary)]">
                出发日期 <span className="text-[var(--tt-accent-warm)]">*</span>
              </span>
              <input
                type="date"
                required
                data-testid="trip-input-date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-3.5 py-2.5 font-mono text-sm text-[var(--tt-text-primary)] focus:border-[var(--tt-accent-primary)] focus:outline-none"
              />
              <span className="mt-1 block text-[11px] text-[var(--tt-text-muted)]">
                决定成长树年份层（早近根、新靠冠）
              </span>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[var(--tt-text-secondary)]">
                省份 / 地区 <span className="text-[var(--tt-accent-warm)]">*</span>
              </span>
              <input
                type="text"
                required
                data-testid="trip-input-province"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                placeholder="例如：甘肃"
                className="mt-1.5 w-full rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-3.5 py-2.5 text-sm text-[var(--tt-text-primary)] placeholder:text-[var(--tt-text-muted)] focus:border-[var(--tt-accent-primary)] focus:outline-none"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[var(--tt-text-secondary)]">
                目的地 <span className="text-[var(--tt-accent-warm)]">*</span>
              </span>
              <input
                type="text"
                required
                data-testid="trip-input-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="例如：甘肃 · 敦煌"
                className="mt-1.5 w-full rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-3.5 py-2.5 text-sm text-[var(--tt-text-primary)] placeholder:text-[var(--tt-text-muted)] focus:border-[var(--tt-accent-primary)] focus:outline-none"
              />
            </label>

            <fieldset className="sm:col-span-2">
              <legend className="text-xs font-medium text-[var(--tt-text-secondary)]">
                生态徽章
              </legend>
              <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ECO_BADGE_LIST.map((badge) => {
                  const selected = ecoBadgeId === badge.id;
                  return (
                    <button
                      key={badge.id}
                      type="button"
                      data-testid={`trip-eco-${badge.id}`}
                      onClick={() => setEcoBadgeId(badge.id)}
                      aria-pressed={selected}
                      className={`tt-interactive flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer ${
                        selected
                          ? 'border-[var(--tt-accent-primary)] bg-[var(--tt-surface-2)] text-[var(--tt-text-primary)] shadow-[var(--tt-shadow-selected)]'
                          : 'border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] text-[var(--tt-text-secondary)] hover:border-[var(--tt-border-strong)]'
                      }`}
                    >
                      <EcoBadgeIcon category={badge.id} className="h-3.5 w-3.5 shrink-0" />
                      <span>{badge.label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Optional local image Blob stored directly into IndexedDB media store */}
            <div className="sm:col-span-2 rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-bg-workbench)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--tt-text-primary)]">
                  <ImagePlus className="h-3.5 w-3.5 text-[var(--tt-accent-primary)]" aria-hidden="true" />
                  <span>封面图片（可选 · 以 Blob 存入本地 IndexedDB）</span>
                </span>
                {(coverFile || (mode === 'edit' && initialTrip?.coverMediaId && !removeCoverMedia)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCoverFile(null);
                      setRemoveCoverMedia(true);
                    }}
                    className="text-[11px] font-medium text-[var(--tt-text-secondary)] underline hover:text-[var(--tt-text-primary)] cursor-pointer"
                  >
                    清除图片
                  </button>
                )}
              </div>

              <div className="mt-2.5 flex items-center gap-3">
                {(coverPreviewUrl || (mode === 'edit' && initialTrip?.coverImage && !removeCoverMedia)) && (
                  <img
                    src={coverPreviewUrl ?? initialTrip?.coverImage}
                    alt="当前封面预览"
                    className="h-14 w-20 rounded-lg border border-[var(--tt-border-subtle)] object-cover shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    data-testid="trip-input-cover"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      setCoverFile(file);
                      if (file) {
                        setRemoveCoverMedia(false);
                      }
                    }}
                    className="block w-full text-xs text-[var(--tt-text-secondary)] file:mr-3 file:rounded-lg file:border file:border-[var(--tt-border-subtle)] file:bg-[var(--tt-surface-1)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--tt-text-primary)] hover:file:bg-[var(--tt-surface-2)] file:cursor-pointer"
                  />
                  <p className="mt-1.5 text-[11px] text-[var(--tt-text-muted)]">
                    {coverFile
                      ? `已选择：${coverFile.name}（${formatBytes(coverFile.size)}）`
                      : '正式多图拖拽上传与前端压缩/缩略图将在 M2-02 接入；不选图片时自动使用离线色卡封面。'}
                  </p>
                </div>
              </div>
            </div>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[var(--tt-text-secondary)]">
                一句枝梢题记
              </span>
              <input
                type="text"
                data-testid="trip-input-quote"
                value={treeQuote}
                onChange={(e) => setTreeQuote(e.target.value)}
                placeholder="用一句话留住这段旅程的气息（选填）"
                className="mt-1.5 w-full rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-3.5 py-2.5 text-sm text-[var(--tt-text-primary)] placeholder:text-[var(--tt-text-muted)] focus:border-[var(--tt-accent-primary)] focus:outline-none"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[var(--tt-text-secondary)]">
                旅行手记（空行分段）
              </span>
              <textarea
                rows={3}
                data-testid="trip-input-prose"
                value={proseText}
                onChange={(e) => setProseText(e.target.value)}
                placeholder="写下当时的风声、光影或片段回忆（选填）"
                className="mt-1.5 w-full rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--tt-text-primary)] placeholder:text-[var(--tt-text-muted)] focus:border-[var(--tt-accent-primary)] focus:outline-none"
              />
            </label>
          </div>

          <div
            data-testid="storage-origin-notice"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-2)]/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-[var(--tt-text-secondary)]"
          >
            <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--tt-accent-primary)]" aria-hidden="true" />
            <span>
              <strong>本地存储边界：</strong>
              {originNotice}
            </span>
          </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[var(--tt-border-subtle)] px-6 py-4">
            <button
              type="button"
              onClick={handleSafeClose}
              disabled={submitting}
              className="tt-interactive inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-4 text-sm font-medium text-[var(--tt-text-secondary)] hover:bg-[var(--tt-surface-2)] hover:text-[var(--tt-text-primary)] disabled:opacity-40 cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              data-testid="trip-submit-btn"
              disabled={submitting}
              className="tt-interactive inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--tt-accent-primary)] px-5 text-sm font-medium text-[var(--tt-accent-ink)] hover:bg-[var(--tt-accent-hover)] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? '正在写入本地数据库…'
                  : mode === 'edit'
                    ? '保存修改'
                    : '写入成长树'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteTripConfirmDialogProps {
  trip: Trip | null;
  onCancel: () => void;
  onConfirmDelete: (tripId: string) => Promise<void>;
}

export function DeleteTripConfirmDialog({
  trip,
  onCancel,
  onConfirmDelete,
}: DeleteTripConfirmDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setDeleting(false);
    setErrorMessage(null);
  }, [trip?.id]);

  const handleSafeCancel = () => {
    if (deleting) return;
    onCancel();
  };

  useFocusTrap(panelRef, trip !== null, handleSafeCancel);

  if (!trip) {
    return null;
  }

  const handleConfirm = async () => {
    if (deleting) return;
    setDeleting(true);
    setErrorMessage(null);
    try {
      await onConfirmDelete(trip.id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : '删除失败，请稍后重试。'
      );
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-trip-title"
      data-testid="delete-confirm-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/48 p-4 backdrop-blur-xs"
      onClick={handleSafeCancel}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="tt-glass-l3 tt-animate-rise w-full max-w-md rounded-2xl border border-[var(--tt-border-subtle)] p-6 text-[var(--tt-text-primary)] shadow-[var(--tt-shadow-soft)] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/12 text-red-600 dark:text-red-400">
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="delete-trip-title"
              className="font-serif text-lg font-semibold text-[var(--tt-text-primary)]"
            >
              确认删除「{trip.title}」？
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--tt-text-secondary)]">
              此操作将从当前浏览器的本地 IndexedDB 中永久移除该旅程及其关联图片，不可撤销。若你删除全部旅程，刷新页面后不会自动补回示范旅程。
            </p>
          </div>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
          >
            {errorMessage}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={handleSafeCancel}
            disabled={deleting}
            className="tt-interactive inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-4 text-sm font-medium text-[var(--tt-text-secondary)] hover:bg-[var(--tt-surface-2)] disabled:opacity-40 cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            data-testid="delete-confirm-btn"
            onClick={handleConfirm}
            disabled={deleting}
            className="tt-interactive inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
          >
            {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{deleting ? '正在删除…' : '确认删除'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
