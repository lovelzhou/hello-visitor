import { forwardRef, useState } from 'react';
import type { OrbDisplayMetrics, ThemeMode, Trip } from '../types/trip';
import { formatChineseDate, formatShortDate } from '../utils/tripStats';
import { EcoBadgeIcon } from './EcoBadgeIcon';

interface MemoryOrbProps {
  trip: Trip;
  theme: ThemeMode;
  display: OrbDisplayMetrics;
  isSelected: boolean;
  isActivating: boolean;
  isReturningHighlight: boolean;
  shouldSuppressClick: () => boolean;
  onSelect: (tripId: string) => void;
}

export const MemoryOrb = forwardRef<HTMLButtonElement, MemoryOrbProps>(
  function MemoryOrb(
    {
      trip,
      theme,
      display,
      isSelected,
      isActivating,
      isReturningHighlight,
      shouldSuppressClick,
      onSelect,
    },
    ref
  ) {
    const [imgFailed, setImgFailed] = useState(false);

    const badgeColor =
      theme === 'night' ? trip.ecoBadge.accentDark : trip.ecoBadge.accentLight;

    const handleClick = () => {
      if (shouldSuppressClick()) {
        return;
      }
      onSelect(trip.id);
    };

    const ariaLabel = `进入${trip.isDemo ? '示范' : ''}旅程：${trip.title}，${trip.location}，${formatChineseDate(trip.date)}，${trip.ecoBadge.label}`;

    const activeStateClass =
      isActivating || isReturningHighlight
        ? 'border-[var(--tt-accent-primary)] shadow-[var(--tt-shadow-selected)] tt-orb-pulse'
        : isSelected
          ? 'border-[var(--tt-border-strong)] shadow-[var(--tt-shadow-selected)]'
          : 'border-[var(--tt-border-subtle)] shadow-[var(--tt-shadow-soft)] hover:border-[var(--tt-border-strong)]';

    if (display.mode === 'dense-seed') {
      return (
        <button
          ref={ref}
          type="button"
          onClick={handleClick}
          aria-label={ariaLabel}
          title={`${trip.title} · ${formatShortDate(trip.date)}${trip.isDemo ? '（示范）' : ''}`}
          data-trip-id={trip.id}
          data-selected={isSelected ? 'true' : 'false'}
          data-orb-mode="dense-seed"
          style={{
            width: `${display.width}px`,
            height: `${display.height}px`,
            willChange: 'transform',
          }}
          className={`group absolute left-0 top-0 z-10 flex flex-col items-center justify-center rounded-full border bg-[var(--tt-surface-1-glass)] hover:bg-[var(--tt-surface-1)] cursor-pointer transition-[border-color,box-shadow,background-color,filter] duration-150 active:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tt-focus-ring)] ${activeStateClass}`}
        >
          <span
            aria-hidden="true"
            className="absolute top-[3px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--tt-accent-warm)] dark:bg-[var(--tt-accent-primary)]"
          />
          <div className="h-10 w-10 overflow-hidden rounded-full border border-[var(--tt-border-subtle)]">
            {!imgFailed ? (
              <img
                src={trip.coverImage}
                alt={trip.coverAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-108"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center font-serif text-xs text-white"
                style={{ backgroundColor: badgeColor }}
              >
                {trip.title.slice(0, 2)}
              </div>
            )}
          </div>
        </button>
      );
    }

    if (display.mode === 'mobile-medallion') {
      return (
        <button
          ref={ref}
          type="button"
          onClick={handleClick}
          aria-label={ariaLabel}
          data-trip-id={trip.id}
          data-selected={isSelected ? 'true' : 'false'}
          data-orb-mode="mobile-medallion"
          style={{
            width: `${display.width}px`,
            height: `${display.height}px`,
            willChange: 'transform',
          }}
          className={`group absolute left-0 top-0 z-10 flex flex-col items-center justify-start rounded-2xl border px-1.5 pb-1.5 pt-2.5 text-center bg-[var(--tt-surface-1-glass)] hover:bg-[var(--tt-surface-1)] cursor-pointer transition-[border-color,box-shadow,background-color,filter] duration-150 active:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tt-focus-ring)] ${activeStateClass}`}
        >
          <span
            aria-hidden="true"
            className="absolute top-[3px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--tt-accent-warm)] dark:bg-[var(--tt-accent-primary)]"
          />

          <div className="relative h-10 w-10 shrink-0">
            <div className="h-10 w-10 overflow-hidden rounded-full border border-[var(--tt-border-strong)] bg-[var(--tt-surface-2)]">
              {!imgFailed ? (
                <img
                  src={trip.coverImage}
                  alt={trip.coverAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center font-serif text-[11px] text-white"
                  style={{ backgroundColor: badgeColor }}
                >
                  {trip.title.slice(0, 2)}
                </div>
              )}
            </div>
            <span
              aria-hidden="true"
              className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-[var(--tt-surface-1)] text-white shadow-xs"
              style={{ backgroundColor: badgeColor }}
            >
              <EcoBadgeIcon category={trip.ecoBadge.id} className="h-2.5 w-2.5" />
            </span>
          </div>

          <span className="mt-1 flex items-center justify-center gap-1 max-w-full font-serif text-[12px] font-semibold leading-tight text-[var(--tt-text-primary)]">
            <span className="truncate">{trip.title}</span>
            {trip.isDemo && (
              <span className="font-sans text-[9px] font-normal text-[var(--tt-text-muted)] shrink-0">
                示范
              </span>
            )}
          </span>

          <span className="mt-0.5 font-mono text-[10px] leading-tight text-[var(--tt-text-secondary)] tabular-nums whitespace-nowrap">
            {formatShortDate(trip.date)}
          </span>
        </button>
      );
    }

    // Desktop / tablet horizontal frosted-glass lantern capsule (DESIGN.md §5)
    return (
      <button
        ref={ref}
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel}
        data-trip-id={trip.id}
        data-selected={isSelected ? 'true' : 'false'}
        data-orb-mode="desktop-capsule"
        style={{
          width: `${display.width}px`,
          height: `${display.height}px`,
          willChange: 'transform',
        }}
        className={`group absolute left-0 top-0 z-10 flex items-center gap-2.5 rounded-2xl border px-3 pb-2.5 pt-3 text-left bg-[var(--tt-surface-1-glass)] hover:bg-[var(--tt-surface-1)] cursor-pointer transition-[border-color,box-shadow,background-color,filter] duration-150 active:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tt-focus-ring)] ${activeStateClass}`}
      >
        <span
          aria-hidden="true"
          className="absolute top-[3px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--tt-accent-warm)] dark:bg-[var(--tt-accent-primary)]"
        />

        <div className="relative h-11 w-11 shrink-0">
          <div className="h-11 w-11 overflow-hidden rounded-full border border-[var(--tt-border-strong)] bg-[var(--tt-surface-2)]">
            {!imgFailed ? (
              <img
                src={trip.coverImage}
                alt={trip.coverAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-106"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center font-serif text-xs text-white"
                style={{ backgroundColor: badgeColor }}
              >
                {trip.title.slice(0, 2)}
              </div>
            )}
          </div>
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border border-[var(--tt-surface-1)] text-white shadow-xs"
            style={{ backgroundColor: badgeColor }}
          >
            <EcoBadgeIcon category={trip.ecoBadge.id} className="h-2.5 w-2.5" />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-1">
            <span className="font-serif text-[14px] font-semibold leading-snug text-[var(--tt-text-primary)] truncate">
              {trip.title}
            </span>
            {trip.isDemo && (
              <span className="text-[10px] font-medium text-[var(--tt-text-muted)] shrink-0">
                示范
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] leading-tight text-[var(--tt-text-secondary)]">
            <span className="shrink-0">{trip.ecoBadge.label}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums whitespace-nowrap">
              {formatShortDate(trip.date)}
            </span>
          </div>
        </div>
      </button>
    );
  }
);
