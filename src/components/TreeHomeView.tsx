import { Compass, Database, Plus, Sparkles } from 'lucide-react';
import type { GrowthStats, ThemeMode, TreeCamera, Trip } from '../types/trip';
import { LivingTreeStage } from './LivingTreeStage';

interface TreeHomeViewProps {
  trips: Trip[];
  selectedTripId: string;
  activatingTripId: string | null;
  returningHighlightId: string | null;
  returningFocusId: string | null;
  savedCamera: TreeCamera | null;
  isReceding: boolean;
  isFixtureMode: boolean;
  storageNotice: string;
  theme: ThemeMode;
  greeting: string;
  stats: GrowthStats;
  onCameraCommit: (camera: TreeCamera) => void;
  onClearSavedCamera: () => void;
  onReturnFocusHandled: () => void;
  onSelectTrip: (tripId: string) => void;
  onExpandTimeline: () => void;
  onOpenNewTrip: () => void;
}

export function TreeHomeView({
  trips,
  selectedTripId,
  activatingTripId,
  returningHighlightId,
  returningFocusId,
  savedCamera,
  isReceding,
  isFixtureMode,
  storageNotice,
  theme,
  greeting,
  stats,
  onCameraCommit,
  onClearSavedCamera,
  onReturnFocusHandled,
  onSelectTrip,
  onExpandTimeline,
  onOpenNewTrip,
}: TreeHomeViewProps) {
  const eyebrowText = isFixtureMode
    ? '测试样本预览 · 仅内存运行，不写入本地数据库'
    : stats.userCount > 0
      ? `成长树旅行日志 · 已存 ${stats.userCount} 段本地旅程`
      : '成长树旅行日志 · 本地 IndexedDB 存储';

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={`relative min-h-screen w-full overflow-x-clip outline-none transition-[opacity,transform] duration-300 ease-out ${
        isReceding ? 'scale-[0.985] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      <LivingTreeStage
        trips={trips}
        selectedTripId={selectedTripId}
        activatingTripId={activatingTripId}
        returningHighlightId={returningHighlightId}
        returningFocusId={returningFocusId}
        savedCamera={savedCamera}
        theme={theme}
        onCameraCommit={onCameraCommit}
        onClearSavedCamera={onClearSavedCamera}
        onReturnFocusHandled={onReturnFocusHandled}
        onSelectTrip={onSelectTrip}
      />

      <section
        aria-label="旅行者问候与成长足迹"
        className="relative z-20 mx-auto w-full max-w-xl px-4 pb-12 pt-5 sm:px-6 lg:pointer-events-none lg:fixed lg:left-6 lg:top-1/2 lg:mx-0 lg:w-[308px] lg:-translate-y-1/2 lg:p-0 xl:left-10 xl:w-[360px]"
      >
        <div className="tt-glass-l1 tt-animate-rise rounded-2xl border border-[var(--tt-border-subtle)] p-5 shadow-[var(--tt-shadow-soft)] lg:pointer-events-auto sm:p-6">
          <p className="text-xs font-medium tracking-wide text-[var(--tt-accent-primary)]">
            {eyebrowText}
          </p>

          <h1 className="mt-2 font-serif text-[clamp(1.75rem,2.6vw,2.35rem)] font-semibold leading-[1.18] tracking-tight text-[var(--tt-text-primary)] [text-wrap:balance]">
            你好，旅行者
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-[var(--tt-text-secondary)]">
            {greeting}
          </p>

          <div className="mt-5 border-t border-[var(--tt-border-subtle)] pt-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-xs text-[var(--tt-text-muted)]">
                  当前成长阶段
                </span>
                <p className="mt-0.5 font-serif text-lg font-semibold text-[var(--tt-text-primary)]">
                  Lv.{stats.level} {stats.stageName}
                </p>
              </div>
              <span className="font-mono text-xs text-[var(--tt-text-secondary)] tabular-nums">
                {stats.yearSpanLabel}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="成长阶段进度"
              aria-valuenow={stats.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--tt-surface-2)]"
            >
              <div
                className="h-full rounded-full bg-[var(--tt-accent-primary)] transition-all duration-300"
                style={{ width: `${stats.progressPercent}%` }}
              />
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[var(--tt-text-secondary)]">
              {stats.stageSummary}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[var(--tt-text-muted)] tabular-nums">
              {stats.progressRuleLabel}
            </p>

            <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-[var(--tt-border-subtle)] pt-3.5">
              <div>
                <dt className="text-[11px] text-[var(--tt-text-muted)]">
                  收录旅程
                </dt>
                <dd
                  data-testid="stat-trip-count"
                  className="mt-1 font-mono text-xl font-semibold text-[var(--tt-text-primary)] tabular-nums"
                >
                  {stats.tripCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--tt-text-muted)]">
                  足迹省份
                </dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-[var(--tt-text-primary)] tabular-nums">
                  {stats.provinceCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--tt-text-muted)]">
                  生态徽章
                </dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-[var(--tt-text-primary)] tabular-nums">
                  {stats.ecoBadgeCount}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              data-testid="new-trip-btn"
              onClick={onOpenNewTrip}
              className="tt-interactive inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--tt-accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--tt-accent-ink)] hover:bg-[var(--tt-accent-hover)] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>浇灌新旅程</span>
            </button>

            <button
              type="button"
              onClick={onExpandTimeline}
              className="tt-interactive inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-4 py-2.5 text-sm font-medium text-[var(--tt-text-primary)] hover:border-[var(--tt-border-strong)] hover:bg-[var(--tt-surface-2)] cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>展开时光丝线</span>
            </button>
          </div>

          <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--tt-text-muted)]">
            <Sparkles
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--tt-accent-warm)]"
              aria-hidden="true"
            />
            <span>
              {trips.length > 0
                ? `拖拽空白处平移、滚轮或右下角缩放画布；点击枝梢记忆灯球进入详情（共 ${stats.tripCount} 段旅程${stats.demoCount > 0 ? `，含 ${stats.demoCount} 段示范` : ''}）。`
                : '当前暂无旅程记录（已清空的示范旅程不会自动补回），点击「浇灌新旅程」种下第一段真实记忆。'}
            </span>
          </p>

          <p
            data-testid="home-storage-boundary"
            className="mt-2.5 flex items-start gap-1.5 border-t border-[var(--tt-border-subtle)] pt-2.5 text-[10px] leading-relaxed text-[var(--tt-text-muted)]"
          >
            <Database className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{storageNotice}</span>
          </p>
        </div>
      </section>
    </main>
  );
}
