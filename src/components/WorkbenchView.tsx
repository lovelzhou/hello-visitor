import { useEffect, useState } from 'react';
import { ArrowLeft, PanelLeftOpen } from 'lucide-react';
import type { Trip, YearGroup } from '../types/trip';
import { TimelineSidebar } from './TimelineSidebar';
import { TripDetailCanvas } from './TripDetailCanvas';

interface WorkbenchViewProps {
  yearGroups: YearGroup[];
  selectedTrip: Trip;
  totalTrips: number;
  onSelectTrip: (tripId: string) => void;
  onReturnTree: () => void;
  onOpenNewTrip: () => void;
}

export function WorkbenchView({
  yearGroups,
  selectedTrip,
  totalTrips,
  onSelectTrip,
  onReturnTree,
  onOpenNewTrip,
}: WorkbenchViewProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    if (!mobileDrawerOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileDrawerOpen]);

  return (
    <div className="min-h-screen bg-[#F6F4EC] pt-[72px] text-[#1D241E] dark:bg-[#0B1218] dark:text-[#EDF2EC]">
      {/* 移动端顶部工作台工具栏 */}
      <div className="sticky top-[72px] z-20 flex items-center justify-between gap-3 border-b border-[#E2DCCB] bg-[#F6F4EC]/95 px-4 py-2.5 backdrop-blur-md dark:border-[#1E313E] dark:bg-[#0B1218]/95 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-expanded={mobileDrawerOpen}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#D4CDBB] bg-white/85 px-3 py-1.5 text-xs font-medium text-[#1D241E] focus-visible:outline-2 focus-visible:outline-[#2F6B4F] dark:border-[#2B4251] dark:bg-[#132431] dark:text-[#EDF2EC] cursor-pointer whitespace-nowrap"
        >
          <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>时光丝线（{totalTrips}）</span>
        </button>

        <button
          type="button"
          onClick={onReturnTree}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[#2F6B4F] hover:bg-[#EAE5D7] focus-visible:outline-2 focus-visible:outline-[#2F6B4F] dark:text-[#E0B354] dark:hover:bg-[#152735] cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>返回成长树</span>
        </button>
      </div>

      <div className="mx-auto flex max-w-[1440px]">
        {/* 桌面端 248px 极窄纵向时间线 */}
        <div className="hidden lg:block lg:sticky lg:top-[72px] lg:h-[calc(100vh-72px)] lg:shrink-0">
          <TimelineSidebar
            yearGroups={yearGroups}
            selectedTripId={selectedTrip.id}
            onSelectTrip={onSelectTrip}
            onReturnTree={onReturnTree}
            onOpenNewTrip={onOpenNewTrip}
          />
        </div>

        {/* 右侧超大沉浸式详情画布 */}
        <main className="min-w-0 flex-1">
          <TripDetailCanvas key={selectedTrip.id} trip={selectedTrip} />
        </main>
      </div>

      {/* 移动端折叠时间线抽屉 */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="时光丝线抽屉"
          className="fixed inset-0 z-40 flex bg-black/45 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="h-full"
            onClick={(event) => event.stopPropagation()}
          >
            <TimelineSidebar
              yearGroups={yearGroups}
              selectedTripId={selectedTrip.id}
              onSelectTrip={onSelectTrip}
              onReturnTree={onReturnTree}
              onOpenNewTrip={() => {
                setMobileDrawerOpen(false);
                onOpenNewTrip();
              }}
              onCloseMobile={() => setMobileDrawerOpen(false)}
              isMobileDrawer
            />
          </div>
        </div>
      )}
    </div>
  );
}
