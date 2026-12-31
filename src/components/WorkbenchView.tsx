import { useCallback, useRef, useState } from 'react';
import { ArrowLeft, PanelLeftOpen, Plus } from 'lucide-react';
import type { ThemeMode, Trip, YearGroup } from '../types/trip';
import { useFocusTrap } from '../utils/useFocusTrap';
import { TimelineSidebar } from './TimelineSidebar';
import { TripDetailCanvas } from './TripDetailCanvas';

interface WorkbenchViewProps {
  yearGroups: YearGroup[];
  selectedTrip: Trip | null;
  totalTrips: number;
  theme: ThemeMode;
  isReturning: boolean;
  isFixtureMode: boolean;
  onSelectTrip: (tripId: string) => void;
  onReturnTree: () => void;
  onOpenNewTrip: () => void;
  onEditTrip: (trip: Trip) => void;
  onDeleteTrip: (trip: Trip) => void;
}

export function WorkbenchView({
  yearGroups,
  selectedTrip,
  totalTrips,
  theme,
  isReturning,
  isFixtureMode,
  onSelectTrip,
  onReturnTree,
  onOpenNewTrip,
  onEditTrip,
  onDeleteTrip,
}: WorkbenchViewProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const drawerPanelRef = useRef<HTMLDivElement | null>(null);

  const closeMobileDrawer = useCallback(() => {
    setMobileDrawerOpen(false);
  }, []);

  useFocusTrap(drawerPanelRef, mobileDrawerOpen, closeMobileDrawer);

  return (
    <div
      data-testid="workbench-view"
      className={`min-h-screen bg-[var(--tt-bg-workbench)] pt-[56px] text-[var(--tt-text-primary)] transition-[opacity,transform] duration-300 ease-out ${
        isReturning ? 'translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
      }`}
    >
      {/* 移动端顶部工作台工具栏（52px） */}
      <div className="sticky top-[56px] z-20 flex min-h-[52px] items-center justify-between gap-3 border-b border-[var(--tt-border-subtle)] px-4 py-1 tt-glass-l2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-expanded={mobileDrawerOpen}
          className="tt-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] px-3 text-xs font-medium text-[var(--tt-text-primary)] hover:border-[var(--tt-border-strong)] cursor-pointer whitespace-nowrap"
        >
          <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>时光丝线（{totalTrips}）</span>
        </button>

        <button
          type="button"
          onClick={onReturnTree}
          className="tt-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[var(--tt-accent-primary)] hover:bg-[var(--tt-surface-2)] cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>返回成长树</span>
        </button>
      </div>

      <div className="mx-auto flex max-w-[1440px]">
        {/* 桌面端 248px 极窄纵向时间线 */}
        <div className="tt-animate-slide-left hidden lg:block lg:sticky lg:top-[56px] lg:h-[calc(100vh-56px)] lg:shrink-0">
          <TimelineSidebar
            yearGroups={yearGroups}
            selectedTripId={selectedTrip?.id ?? ''}
            onSelectTrip={onSelectTrip}
            onReturnTree={onReturnTree}
            onOpenNewTrip={onOpenNewTrip}
          />
        </div>

        {/* 右侧超大沉浸式详情画布 */}
        <main
          id="main-content"
          tabIndex={-1}
          className="tt-animate-rise min-w-0 flex-1 outline-none"
        >
          {selectedTrip ? (
            <TripDetailCanvas
              key={selectedTrip.id}
              trip={selectedTrip}
              theme={theme}
              isFixtureMode={isFixtureMode}
              onEditTrip={onEditTrip}
              onDeleteTrip={onDeleteTrip}
            />
          ) : (
            <div className="mx-auto max-w-xl px-6 py-20 text-center">
              <div className="rounded-2xl border border-[var(--tt-border-subtle)] bg-[var(--tt-surface-1)] p-8 shadow-[var(--tt-shadow-soft)]">
                <h1 className="font-serif text-2xl font-semibold text-[var(--tt-text-primary)]">
                  时光丝线尚待点亮
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[var(--tt-text-secondary)]">
                  当前没有已保存的旅程记录（已清空的示范旅程不会自动补回）。你可以直接种下第一段真实记忆，或返回成长树观察幼苗姿态。
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={onReturnTree}
                    className="tt-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--tt-border-subtle)] bg-[var(--tt-bg-workbench)] px-4 text-sm font-medium text-[var(--tt-text-primary)] hover:border-[var(--tt-border-strong)] cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>返回成长树</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenNewTrip}
                    className="tt-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--tt-accent-primary)] px-4 text-sm font-medium text-[var(--tt-accent-ink)] hover:bg-[var(--tt-accent-hover)] cursor-pointer"
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>浇灌新旅程</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* 移动端折叠时间线抽屉（含完整焦点陷阱与恢复） */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="时光丝线抽屉"
          className="fixed inset-0 z-40 flex bg-black/48 backdrop-blur-xs lg:hidden"
          onClick={closeMobileDrawer}
        >
          <div
            ref={drawerPanelRef}
            tabIndex={-1}
            className="tt-animate-slide-left h-full outline-none"
            onClick={(event) => event.stopPropagation()}
          >
            <TimelineSidebar
              yearGroups={yearGroups}
              selectedTripId={selectedTrip?.id ?? ''}
              onSelectTrip={onSelectTrip}
              onReturnTree={() => {
                closeMobileDrawer();
                onReturnTree();
              }}
              onOpenNewTrip={() => {
                closeMobileDrawer();
                onOpenNewTrip();
              }}
              onCloseMobile={closeMobileDrawer}
              isMobileDrawer
            />
          </div>
        </div>
      )}
    </div>
  );
}
