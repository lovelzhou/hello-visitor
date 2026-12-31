import { useRef } from 'react';
import { HardDrive, Upload, X } from 'lucide-react';
import { useFocusTrap } from '../utils/useFocusTrap';

interface PlannedFeatureDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PlannedFeatureDialog({
  open,
  onClose,
}: PlannedFeatureDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(panelRef, open, onClose);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="planned-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/48 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="tt-glass-l3 tt-animate-rise w-full max-w-md rounded-2xl border border-[var(--tt-border-subtle)] p-6 text-[var(--tt-text-primary)] shadow-[var(--tt-shadow-soft)] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--tt-accent-primary)]">
              当前阶段：M1 视觉与交互底座 · 即将支持
            </p>
            <h2
              id="planned-dialog-title"
              className="mt-1 font-serif text-xl font-semibold text-[var(--tt-text-primary)]"
            >
              浇灌新旅程（计划于 M2-01 / M2-02 实现）
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="tt-interactive flex h-11 w-11 items-center justify-center rounded-xl text-[var(--tt-text-secondary)] hover:bg-[var(--tt-surface-2)] hover:text-[var(--tt-text-primary)] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--tt-text-secondary)]">
          M1 阶段专注于自然成长树交互画布、双主题光影与时光工作台骨架，因此此处尚未接入真实文件上传，也不会模拟假上传或写入伪造数据。
        </p>

        <div className="mt-5 space-y-3 rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-2)]/70 p-4 text-sm">
          <div className="flex items-start gap-3">
            <Upload
              className="mt-0.5 h-4 w-4 text-[var(--tt-accent-primary)] shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium text-[var(--tt-text-primary)]">
                M2-02 真实媒体上传
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--tt-text-secondary)]">
                支持拖拽/多选本地旅行照片与 MP4/WebM 短视频，自动压缩图片并校验损坏文件。
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <HardDrive
              className="mt-0.5 h-4 w-4 text-[var(--tt-accent-primary)] shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium text-[var(--tt-text-primary)]">
                M2-01 IndexedDB 本地持久化
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--tt-text-secondary)]">
                媒体 Blob 与旅程记录仅保存于当前浏览器本地，不自动上传云端，刷新后可完整恢复。
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="tt-interactive min-h-[44px] rounded-xl bg-[var(--tt-accent-primary)] px-5 py-2 text-sm font-medium text-[var(--tt-accent-ink)] hover:bg-[var(--tt-accent-hover)] cursor-pointer"
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
}
