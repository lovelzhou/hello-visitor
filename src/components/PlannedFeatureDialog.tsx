import { useEffect, useRef } from 'react';
import { HardDrive, Upload, X } from 'lucide-react';

interface PlannedFeatureDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PlannedFeatureDialog({
  open,
  onClose,
}: PlannedFeatureDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="planned-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#DFD9C8] bg-[#FAF8F1] p-6 text-[#1D241E] shadow-xl dark:border-[#2A4150] dark:bg-[#101F2A] dark:text-[#EDF2EC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#2F6B4F] dark:text-[#E0B354]">
              当前阶段：M1 工程底座 · 即将支持
            </p>
            <h2
              id="planned-dialog-title"
              className="mt-1 font-serif text-xl font-semibold"
            >
              浇灌新旅程（计划于 M2-01 / M2-02 实现）
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5B645C] transition-colors hover:bg-[#ECE8DB] hover:text-[#1D241E] focus-visible:outline-2 focus-visible:outline-[#2F6B4F] dark:text-[#9BB0BA] dark:hover:bg-[#1A2F3D] dark:hover:text-[#EDF2EC] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#4C554D] dark:text-[#B4C4CC]">
          M1 阶段先完成自然成长树、双主题光影与双状态工作台骨架，因此此处尚未接入真实文件上传，也不会模拟假上传或保存假数据。
        </p>

        <div className="mt-5 space-y-3 rounded-xl border border-[#E6E0CE] bg-white/75 p-4 text-sm dark:border-[#243947] dark:bg-[#0B161F]/80">
          <div className="flex items-start gap-3">
            <Upload
              className="mt-0.5 h-4 w-4 text-[#2F6B4F] dark:text-[#E0B354] shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">M2-02 真实媒体上传</p>
              <p className="mt-0.5 text-xs text-[#5B645C] dark:text-[#98ABB5]">
                支持拖拽/多选本地旅行照片与 MP4/WebM 短视频，自动压缩图片并校检损坏文件。
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <HardDrive
              className="mt-0.5 h-4 w-4 text-[#2F6B4F] dark:text-[#E0B354] shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">M2-01 IndexedDB 本地持久化</p>
              <p className="mt-0.5 text-xs text-[#5B645C] dark:text-[#98ABB5]">
                媒体 Blob 与旅程记录仅保存于当前浏览器本地，不自动上传云端，刷新后可恢复。
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl bg-[#244E3A] px-5 py-2 text-sm font-medium text-[#FAF8F1] transition-colors hover:bg-[#1E4130] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F] dark:bg-[#D9A74A] dark:text-[#0B1218] dark:hover:bg-[#E5B85F] cursor-pointer"
          >
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
}
