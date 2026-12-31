import { useRef, type KeyboardEvent } from 'react';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { formatShortDate } from '../utils/tripStats';
import type { YearGroup } from '../types/trip';

interface TimelineSidebarProps {
  yearGroups: YearGroup[];
  selectedTripId: string;
  onSelectTrip: (tripId: string) => void;
  onReturnTree: () => void;
  onOpenNewTrip: () => void;
  onCloseMobile?: () => void;
  isMobileDrawer?: boolean;
}

export function TimelineSidebar({
  yearGroups,
  selectedTripId,
  onSelectTrip,
  onReturnTree,
  onOpenNewTrip,
  onCloseMobile,
  isMobileDrawer = false,
}: TimelineSidebarProps) {
  const orderedTripIds = yearGroups.flatMap((group) =>
    group.trips.map((trip) => trip.id)
  );
  const itemButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const handleTimelineKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    tripId: string
  ) => {
    const idx = orderedTripIds.indexOf(tripId);
    if (idx === -1) return;

    let nextIdx: number | null = null;
    if (event.key === 'ArrowDown') {
      nextIdx = (idx + 1) % orderedTripIds.length;
    } else if (event.key === 'ArrowUp') {
      nextIdx = (idx - 1 + orderedTripIds.length) % orderedTripIds.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = orderedTripIds.length - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      const nextId = orderedTripIds[nextIdx];
      onSelectTrip(nextId);
      itemButtonRefs.current.get(nextId)?.focus();
    }
  };

  return (
    <aside
      aria-label="旅程纵向时光丝线"
      className={`flex h-full flex-col border-r border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] text-[var(--tt-text-primary)] ${
        isMobileDrawer ? 'w-[82vw] max-w-[288px]' : 'w-[248px]'
      }`}
    >
      <div className="border-b border-[var(--tt-border-subtle)] px-3.5 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onReturnTree}
            className="tt-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-bg-workbench)] px-3 text-xs font-medium text-[var(--tt-text-primary)] hover:border-[var(--tt-border-strong)] hover:bg-[var(--tt-surface-2)] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>返回成长树</span>
          </button>

          {isMobileDrawer && onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="关闭时光丝线抽屉"
              className="tt-interactive flex h-11 w-11 items-center justify-center rounded-xl text-[var(--tt-text-secondary)] hover:bg-[var(--tt-surface-2)] hover:text-[var(--tt-text-primary)] cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenNewTrip}
              className="tt-interactive inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[var(--tt-accent-primary)] px-3 text-xs font-medium text-[var(--tt-accent-ink)] hover:bg-[var(--tt-accent-hover)] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>新旅程</span>
            </button>
          )}
        </div>

        {isMobileDrawer && (
          <button
            type="button"
            onClick={onOpenNewTrip}
            className="tt-interactive mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--tt-accent-primary)] px-3 py-2 text-xs font-medium text-[var(--tt-accent-ink)] hover:bg-[var(--tt-accent-hover)] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>浇灌新旅程（M2 规划）</span>
          </button>
        )}
      </div>

      <nav
        aria-label="按年份排列的旅程节点"
        className="relative flex-1 overflow-y-auto px-3.5 py-5"
      >
        {yearGroups.length === 0 ? (
          <div className="rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-2)]/60 p-4 text-xs leading-relaxed text-[var(--tt-text-secondary)]">
            时光丝线上还没有旅程节点。后续在 M2 接入本地上传后，新的足迹会自动按年份串联。
          </div>
        ) : (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-6 left-[25px] top-6 w-[2px] bg-gradient-to-b from-[var(--tt-accent-primary)]/50 via-[var(--tt-accent-warm)]/40 to-transparent"
            />

            <div className="space-y-6">
              {yearGroups.map((group) => (
                <section key={group.year} aria-label={`${group.year}年旅程`}>
                  <div className="relative flex items-center gap-2.5 pl-6">
                    <span
                      aria-hidden="true"
                      className="absolute left-[7px] h-2.5 w-2.5 rounded-full border-2 border-[var(--tt-accent-primary)] bg-[var(--tt-surface-1)]"
                    />
                    <h2 className="font-mono text-xs font-semibold tracking-wider text-[var(--tt-text-secondary)] tabular-nums">
                      {group.year} 年
                    </h2>
                  </div>

                  <ul className="mt-2.5 space-y-1.5">
                    {group.trips.map((trip) => {
                      const isActive = trip.id === selectedTripId;
                      return (
                        <li key={trip.id} className="relative pl-6">
                          <span
                            aria-hidden="true"
                            className={`absolute left-[8px] top-[18px] h-2 w-2 rounded-full transition-transform duration-150 ${
                              isActive
                                ? 'scale-125 bg-[var(--tt-accent-primary)] shadow-[0_0_10px_var(--tt-accent-primary)]'
                                : 'bg-[var(--tt-text-muted)]/45'
                            }`}
                          />

                          <button
                            ref={(el) => {
                              if (el) {
                                itemButtonRefs.current.set(trip.id, el);
                              } else {
                                itemButtonRefs.current.delete(trip.id);
                              }
                            }}
                            type="button"
                            onClick={() => {
                              onSelectTrip(trip.id);
                              onCloseMobile?.();
                            }}
                            onKeyDown={(e) => handleTimelineKeyDown(e, trip.id)}
                            aria-current={isActive ? 'true' : undefined}
                            className={`tt-interactive w-full min-h-[44px] rounded-xl border px-3 py-2 text-left cursor-pointer ${
                              isActive
                                ? 'border-[var(--tt-border-strong)] bg-[var(--tt-surface-2)] text-[var(--tt-text-primary)] shadow-xs'
                                : 'border-transparent bg-transparent text-[var(--tt-text-secondary)] hover:border-[var(--tt-border-subtle)] hover:bg-[var(--tt-surface-2)]/65 hover:text-[var(--tt-text-primary)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-serif text-sm font-semibold truncate">
                                {trip.title}
                              </span>
                              {trip.isDemo && (
                                <span className="rounded-sm bg-[var(--tt-bg-workbench)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--tt-text-secondary)] shrink-0">
                                  示范
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-[var(--tt-text-muted)] truncate">
                              {trip.ecoBadge.label}
                              <span aria-hidden="true" className="mx-1">
                                ·
                              </span>
                              <span className="font-mono tabular-nums">
                                {formatShortDate(trip.date)}
                              </span>
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )}
      </nav>

      <div className="border-t border-[var(--tt-border-subtle)] px-4 py-3 text-[11px] leading-relaxed text-[var(--tt-text-muted)]">
        本地优先 · 数据仅保存于当前浏览器，不同设备不自动同步。
      </div>
    </aside>
  );
}
