import { forwardRef } from 'react';
import { Layers, ZoomIn, X } from 'lucide-react';
import type { RenderedClusterNode, ThemeMode, Trip } from '../types/trip';
import { formatShortDate } from '../utils/tripStats';
import { useFocusTrap } from '../utils/useFocusTrap';
import { useRef } from 'react';
import { EcoBadgeIcon } from './EcoBadgeIcon';

interface ClusterOrbProps {
  cluster: RenderedClusterNode;
  memberTrips: Trip[];
  isSelected: boolean;
  shouldSuppressClick: () => boolean;
  onExpandCluster: (cluster: RenderedClusterNode) => void;
}

export const ClusterOrb = forwardRef<HTMLButtonElement, ClusterOrbProps>(
  function ClusterOrb(
    { cluster, memberTrips, isSelected, shouldSuppressClick, onExpandCluster },
    ref
  ) {
    const previewThumbs = memberTrips.slice(0, 2);
    const handleClick = () => {
      if (shouldSuppressClick()) {
        return;
      }
      onExpandCluster(cluster);
    };

    return (
      <button
        ref={ref}
        type="button"
        onClick={handleClick}
        aria-label={`展开聚合枝簇：包含 ${cluster.count} 段旅程，时间范围 ${cluster.dateRangeLabel}`}
        data-cluster-id={cluster.id}
        data-cluster-count={cluster.count}
        data-cluster-range={cluster.dateRangeLabel}
        data-member-ids={cluster.tripIds.join(',')}
        style={{
          width: `${cluster.boxWidth}px`,
          height: `${cluster.boxHeight}px`,
          willChange: 'transform',
        }}
        className={`group absolute left-0 top-0 z-10 flex items-center gap-1.5 rounded-2xl border px-2 pb-1.5 pt-2 text-left bg-[var(--tt-surface-1-glass)] hover:bg-[var(--tt-surface-1)] cursor-pointer transition-[border-color,box-shadow,background-color,filter] duration-150 active:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tt-focus-ring)] ${
          isSelected
            ? 'border-[var(--tt-accent-primary)] shadow-[var(--tt-shadow-selected)]'
            : 'border-[var(--tt-border-strong)] shadow-[var(--tt-shadow-soft)] hover:border-[var(--tt-accent-primary)]'
        }`}
      >
        <span
          aria-hidden="true"
          className="absolute top-[3px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--tt-accent-warm)] dark:bg-[var(--tt-accent-primary)]"
        />

        {/* Overlapping mini photo medallion stack */}
        <div className="relative h-7 w-7 shrink-0 sm:h-8 sm:w-8">
          {previewThumbs.map((t, i) => (
            <div
              key={t.id}
              className={`absolute h-5 w-5 overflow-hidden rounded-full border border-[var(--tt-surface-1)] bg-[var(--tt-surface-2)] shadow-xs sm:h-6 sm:w-6 ${
                i === 0 ? 'left-0 top-0.5 z-10' : 'right-0 bottom-0 opacity-85'
              }`}
            >
              <img
                src={t.coverImage}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <Layers
              className="h-3 w-3 shrink-0 text-[var(--tt-accent-primary)]"
              aria-hidden="true"
            />
            <span className="font-serif text-[11px] font-semibold text-[var(--tt-text-primary)] whitespace-nowrap sm:text-xs">
              {cluster.count} 段旅程
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[10px] leading-tight text-[var(--tt-text-secondary)] tabular-nums whitespace-nowrap">
            {cluster.dateRangeLabel}
          </p>
        </div>
      </button>
    );
  }
);

interface ClusterPopoverProps {
  cluster: RenderedClusterNode | null;
  memberTrips: Trip[];
  theme: ThemeMode;
  onClose: () => void;
  onZoomIntoCluster: (cluster: RenderedClusterNode) => void;
  onSelectTrip: (tripId: string) => void;
}

export function ClusterPopover({
  cluster,
  memberTrips,
  theme,
  onClose,
  onZoomIntoCluster,
  onSelectTrip,
}: ClusterPopoverProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(panelRef, cluster !== null, onClose);

  if (!cluster) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cluster-popover-title"
      data-testid="cluster-popover"
      data-canvas-control="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="tt-glass-l3 tt-animate-rise flex max-h-[80vh] w-full max-w-md flex-col rounded-2xl border border-[var(--tt-border-subtle)] p-5 text-[var(--tt-text-primary)] shadow-[var(--tt-shadow-soft)] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--tt-border-subtle)] pb-3">
          <div>
            <p className="font-mono text-xs font-medium text-[var(--tt-accent-primary)] tabular-nums">
              {cluster.dateRangeLabel}
            </p>
            <h2
              id="cluster-popover-title"
              className="mt-0.5 font-serif text-lg font-semibold text-[var(--tt-text-primary)]"
            >
              枝簇内共 {cluster.count} 段旅程
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭聚合枝簇列表"
            className="tt-interactive flex h-11 w-11 items-center justify-center rounded-xl text-[var(--tt-text-secondary)] hover:bg-[var(--tt-surface-2)] hover:text-[var(--tt-text-primary)] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--tt-text-muted)]">
            按时间先后排列（从早到晚）
          </span>
          <button
            type="button"
            data-testid="cluster-zoom-btn"
            onClick={() => {
              onZoomIntoCluster(cluster);
              onClose();
            }}
            className="tt-interactive inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--tt-border-strong)] bg-[var(--tt-surface-2)] px-3 text-xs font-medium text-[var(--tt-accent-primary)] hover:bg-[var(--tt-surface-1)] cursor-pointer whitespace-nowrap"
          >
            <ZoomIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>放大展开此枝簇</span>
          </button>
        </div>

        <ul className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {memberTrips.map((trip) => {
            const badgeColor =
              theme === 'night'
                ? trip.ecoBadge.accentDark
                : trip.ecoBadge.accentLight;
            return (
              <li key={trip.id}>
                <button
                  type="button"
                  data-cluster-trip-id={trip.id}
                  onClick={() => {
                    onClose();
                    onSelectTrip(trip.id);
                  }}
                  className="tt-interactive flex w-full min-h-[52px] items-center gap-3 rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-bg-workbench)] p-2.5 text-left hover:border-[var(--tt-border-strong)] hover:bg-[var(--tt-surface-2)] cursor-pointer"
                >
                  <div className="relative h-10 w-10 shrink-0">
                    <div className="h-10 w-10 overflow-hidden rounded-full border border-[var(--tt-border-subtle)]">
                      <img
                        src={trip.coverImage}
                        alt={trip.coverAlt}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[var(--tt-surface-1)] text-white"
                      style={{ backgroundColor: badgeColor }}
                    >
                      <EcoBadgeIcon
                        category={trip.ecoBadge.id}
                        className="h-2.5 w-2.5"
                      />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif text-sm font-semibold text-[var(--tt-text-primary)] truncate">
                        {trip.title}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--tt-text-secondary)] tabular-nums shrink-0">
                        {formatShortDate(trip.date)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--tt-text-muted)] truncate">
                      {trip.location} · {trip.ecoBadge.label}
                      {trip.isDemo ? ' · 示范' : ''}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
