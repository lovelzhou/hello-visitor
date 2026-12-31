import { Compass, Plus, Sparkles } from 'lucide-react';
import type { GrowthStats, ThemeMode, Trip } from '../types/trip';
import { LivingTreeStage } from './LivingTreeStage';

interface TreeHomeViewProps {
  trips: Trip[];
  selectedTripId: string;
  theme: ThemeMode;
  greeting: string;
  stats: GrowthStats;
  onSelectTrip: (tripId: string) => void;
  onExpandTimeline: () => void;
  onOpenNewTrip: () => void;
}

export function TreeHomeView({
  trips,
  selectedTripId,
  theme,
  greeting,
  stats,
  onSelectTrip,
  onExpandTimeline,
  onOpenNewTrip,
}: TreeHomeViewProps) {
  return (
    <main className="relative min-h-screen w-full overflow-x-clip">
      <LivingTreeStage
        trips={trips}
        selectedTripId={selectedTripId}
        theme={theme}
        onSelectTrip={onSelectTrip}
      />

      <section
        aria-label="旅行者问候与成长足迹"
        className="relative z-20 mx-auto w-full max-w-xl px-5 pb-12 pt-6 lg:pointer-events-none lg:fixed lg:left-8 lg:top-1/2 lg:mx-0 lg:max-w-[368px] lg:-translate-y-1/2 lg:p-0"
      >
        <div className="lg:pointer-events-auto rounded-2xl border border-[#DDD7C6]/85 bg-[#FAF8F1]/86 p-6 backdrop-blur-md shadow-[0_14px_40px_rgba(29,36,30,0.08)] dark:border-[#243947]/85 dark:bg-[#0D1A24]/82 dark:shadow-[0_16px_44px_rgba(0,0,0,0.36)] sm:p-7">
          <p className="text-xs font-medium tracking-wide text-[#2F6B4F] dark:text-[#E0B354]">
            成长树旅行日志 · 示范旅程预览
          </p>

          <h1 className="mt-2 font-serif text-[clamp(1.85rem,2.8vw,2.5rem)] font-semibold leading-[1.18] tracking-tight text-[#1D241E] dark:text-[#F1F5F1] [text-wrap:balance]">
            你好，旅行者
          </h1>

          <p className="mt-2.5 text-sm leading-relaxed text-[#4E574F] dark:text-[#B3C4CC]">
            {greeting}
          </p>

          <div className="mt-6 border-t border-[#E4DEC9]/90 pt-5 dark:border-[#213542]">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-xs text-[#646D64] dark:text-[#8FA4AF]">
                  当前成长阶段
                </span>
                <p className="mt-0.5 font-serif text-lg font-semibold text-[#1D241E] dark:text-[#F1F5F1]">
                  Lv.{stats.level} {stats.stageName}
                </p>
              </div>
              <span className="font-mono text-xs text-[#59625A] dark:text-[#9CB0BA] tabular-nums">
                {stats.yearSpanLabel}
              </span>
            </div>

            <div
              aria-label={`成长进度 ${stats.progressPercent}%`}
              className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E6E1D1] dark:bg-[#1B2F3C]"
            >
              <div
                className="h-full rounded-full bg-[#2F6B4F] transition-all duration-300 dark:bg-[#D9A74A]"
                style={{ width: `${stats.progressPercent}%` }}
              />
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#5C655D] dark:text-[#96AAB4]">
              {stats.stageSummary}
            </p>

            <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-[#E4DEC9]/80 pt-4 dark:border-[#213542]">
              <div>
                <dt className="text-[11px] text-[#646D64] dark:text-[#8FA4AF]">
                  收录旅程
                </dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-[#1D241E] dark:text-[#F1F5F1] tabular-nums">
                  {stats.tripCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#646D64] dark:text-[#8FA4AF]">
                  足迹省份
                </dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-[#1D241E] dark:text-[#F1F5F1] tabular-nums">
                  {stats.provinceCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#646D64] dark:text-[#8FA4AF]">
                  生态徽章
                </dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-[#1D241E] dark:text-[#F1F5F1] tabular-nums">
                  {stats.ecoBadgeCount}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onOpenNewTrip}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#244E3A] px-4 py-2.5 text-sm font-medium text-[#FAF8F1] transition-colors duration-150 hover:bg-[#1D3F2F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F] dark:bg-[#D9A74A] dark:text-[#0B1218] dark:hover:bg-[#E4B85E] dark:focus-visible:outline-[#E6B85C] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>浇灌新旅程</span>
            </button>

            <button
              type="button"
              onClick={onExpandTimeline}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#CFC8B4] bg-white/75 px-4 py-2.5 text-sm font-medium text-[#1D241E] transition-colors duration-150 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F] dark:border-[#2E4656] dark:bg-[#142533]/80 dark:text-[#EDF2EC] dark:hover:bg-[#1B3142] dark:focus-visible:outline-[#E6B85C] cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>展开时光丝线</span>
            </button>
          </div>

          <p className="mt-4 flex items-center gap-1.5 text-[11px] leading-relaxed text-[#646D64] dark:text-[#8FA4AF]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#8F7A47] dark:text-[#D9A74A]" aria-hidden="true" />
            <span>
              点击枝梢任意记忆灯球可进入详情；当前展示 {stats.demoCount} 段本地示范旅程。
            </span>
          </p>
        </div>
      </section>
    </main>
  );
}
