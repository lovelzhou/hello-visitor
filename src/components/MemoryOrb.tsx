import { forwardRef, useState } from 'react';
import { formatShortDate } from '../utils/tripStats';
import type { Trip } from '../types/trip';

interface MemoryOrbProps {
  trip: Trip;
  isSelected: boolean;
  isCompact: boolean;
  onSelect: (tripId: string) => void;
}

export const MemoryOrb = forwardRef<HTMLButtonElement, MemoryOrbProps>(
  function MemoryOrb({ trip, isSelected, isCompact, onSelect }, ref) {
    const [imgFailed, setImgFailed] = useState(false);

    return (
      <button
        ref={ref}
        type="button"
        onClick={() => onSelect(trip.id)}
        aria-label={`进入${trip.isDemo ? '示范' : ''}旅程：${trip.title}，${trip.location}，${formatShortDate(trip.date)}，${trip.ecoBadge.label}`}
        data-trip-id={trip.id}
        data-selected={isSelected ? 'true' : 'false'}
        style={{ willChange: 'transform' }}
        className={`group absolute left-0 top-0 z-10 flex flex-col items-center rounded-[26px] border px-3 pb-3 pt-2 text-center backdrop-blur-xs transition-[background-color,border-color,box-shadow] duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#2F6B4F] dark:focus-visible:outline-[#E6B85C] ${
          isCompact ? 'w-[144px]' : 'w-[168px]'
        } ${
          isSelected
            ? 'border-[#2F6B4F]/70 bg-[#FFFDF8]/95 shadow-[0_12px_30px_rgba(32,58,42,0.16)] dark:border-[#E6B85C]/80 dark:bg-[#122432]/92 dark:shadow-[0_0_28px_rgba(230,184,92,0.28)]'
            : 'border-[#DDD6C3]/90 bg-[#FFFDF8]/88 shadow-[0_8px_24px_rgba(34,42,35,0.09)] hover:border-[#2F6B4F]/60 hover:bg-[#FFFDF8] dark:border-[#345061]/85 dark:bg-[#0E1E2B]/88 dark:shadow-[0_8px_28px_rgba(0,0,0,0.42),0_0_18px_rgba(224,179,84,0.12)] dark:hover:border-[#E6B85C]/65 dark:hover:bg-[#142838]/95'
        }`}
      >
        <span
          aria-hidden="true"
          className="mb-1.5 h-2 w-2 rounded-full border border-[#B98D46]/80 bg-[#F3DFB0] dark:border-[#F0CB78] dark:bg-[#E8C06B]"
        />

        <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-[#E4DAC2] bg-[#E8E5DA] shadow-xs dark:border-[#D9A74A]/45 dark:bg-[#172A38] shrink-0">
          {!imgFailed ? (
            <img
              src={trip.coverImage}
              alt={trip.coverAlt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center text-xs font-serif text-[#FAF8F1]"
              style={{ backgroundColor: trip.ecoBadge.accentHex }}
            >
              {trip.title.slice(0, 2)}
            </div>
          )}
        </div>

        <span className="mt-2 font-serif text-sm font-semibold leading-snug text-[#1D241E] dark:text-[#F4F6F2] truncate max-w-full">
          {trip.title}
        </span>

        <span className="mt-0.5 text-[11px] leading-tight text-[#596159] dark:text-[#A9BCC6] truncate max-w-full">
          {trip.ecoBadge.label}
          <span aria-hidden="true" className="mx-1">
            ·
          </span>
          <span className="font-mono tabular-nums">{formatShortDate(trip.date)}</span>
        </span>
      </button>
    );
  }
);
