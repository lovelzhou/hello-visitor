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
  return (
    <aside
      aria-label="旅程纵向时光丝线"
      className={`flex h-full flex-col border-r border-[#E2DCCB] bg-[#F4F1E7]/95 text-[#1D241E] dark:border-[#1E313E] dark:bg-[#0C1720]/96 dark:text-[#EDF2EC] ${
        isMobileDrawer ? 'w-[280px] max-w-[85vw]' : 'w-[248px]'
      }`}
    >
      <div className="border-b border-[#E2DCCB] px-4 py-4 dark:border-[#1E313E]">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onReturnTree}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4CDBB] bg-white/80 px-2.5 py-1.5 text-xs font-medium text-[#1D241E] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F] dark:border-[#2B4251] dark:bg-[#132431] dark:text-[#EDF2EC] dark:hover:bg-[#1A3041] dark:focus-visible:outline-[#E6B85C] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>返回成长树</span>
          </button>

          {isMobileDrawer && onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="关闭时光丝线抽屉"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A635B] hover:bg-[#E7E2D3] hover:text-[#1D241E] focus-visible:outline-2 focus-visible:outline-[#2F6B4F] dark:text-[#98ABB5] dark:hover:bg-[#182B38] dark:hover:text-[#EDF2EC] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenNewTrip}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#244E3A] px-2.5 py-1.5 text-xs font-medium text-[#FAF8F1] transition-colors hover:bg-[#1D3F2F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F] dark:bg-[#D9A74A] dark:text-[#0B1218] dark:hover:bg-[#E5B85E] cursor-pointer whitespace-nowrap"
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
            className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#244E3A] px-3 py-2 text-xs font-medium text-[#FAF8F1] transition-colors hover:bg-[#1D3F2F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F] dark:bg-[#D9A74A] dark:text-[#0B1218] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>浇灌新旅程（M2 规划）</span>
          </button>
        )}
      </div>

      <nav
        aria-label="按年份排列的旅程节点"
        className="relative flex-1 overflow-y-auto px-4 py-5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 left-[27px] top-6 w-[2px] bg-gradient-to-b from-[#2F6B4F]/45 via-[#B89048]/45 to-[#2F6B4F]/15 dark:from-[#E0B354]/55 dark:via-[#5FA89C]/45 dark:to-[#E0B354]/10"
        />

        <div className="space-y-6">
          {yearGroups.map((group) => (
            <section key={group.year} aria-label={`${group.year}年旅程`}>
              <div className="relative flex items-center gap-2.5 pl-6">
                <span
                  aria-hidden="true"
                  className="absolute left-[7px] h-2.5 w-2.5 rounded-full border-2 border-[#2F6B4F] bg-[#F4F1E7] dark:border-[#E0B354] dark:bg-[#0C1720]"
                />
                <h2 className="font-mono text-xs font-semibold tracking-wider text-[#5A635B] dark:text-[#9AB0BA] tabular-nums">
                  {group.year} 年
                </h2>
              </div>

              <ul className="mt-3 space-y-2">
                {group.trips.map((trip) => {
                  const isActive = trip.id === selectedTripId;
                  return (
                    <li key={trip.id} className="relative pl-6">
                      <span
                        aria-hidden="true"
                        className={`absolute left-[8px] top-4 h-2 w-2 rounded-full transition-transform duration-150 ${
                          isActive
                            ? 'scale-125 bg-[#2F6B4F] shadow-[0_0_10px_rgba(47,107,79,0.55)] dark:bg-[#E6B85C] dark:shadow-[0_0_12px_rgba(230,184,92,0.7)]'
                            : 'bg-[#B7B09D] dark:bg-[#3A5362]'
                        }`}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          onSelectTrip(trip.id);
                          onCloseMobile?.();
                        }}
                        aria-current={isActive ? 'true' : undefined}
                        className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F] dark:focus-visible:outline-[#E6B85C] cursor-pointer ${
                          isActive
                            ? 'border-[#2F6B4F]/45 bg-white text-[#1D241E] shadow-xs dark:border-[#E0B354]/50 dark:bg-[#142634] dark:text-[#F1F5F1]'
                            : 'border-transparent bg-transparent text-[#454E46] hover:border-[#DFD8C6] hover:bg-white/65 dark:text-[#ADC0C9] dark:hover:border-[#243947] dark:hover:bg-[#11212E]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif text-sm font-semibold truncate">
                            {trip.title}
                          </span>
                          {trip.isDemo && (
                            <span className="text-[10px] text-[#7A8179] dark:text-[#7E95A0] shrink-0">
                              示范
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-[#636C64] dark:text-[#8DA2AC] truncate">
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
      </nav>

      <div className="border-t border-[#E2DCCB] px-4 py-3 text-[11px] leading-relaxed text-[#646D64] dark:border-[#1E313E] dark:text-[#869BA6]">
        本地优先 · 数据仅保存于当前浏览器，不同设备不自动同步。
      </div>
    </aside>
  );
}
