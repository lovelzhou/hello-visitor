import { MoonStar, Sun, Trees } from 'lucide-react';
import { THEME_DEFINITIONS } from '../theme/tokens';
import type { AppView, ThemeMode } from '../types/trip';

interface TopBarProps {
  theme: ThemeMode;
  view: AppView;
  onToggleTheme: () => void;
  onReturnTree: () => void;
}

export function TopBar({
  theme,
  view,
  onToggleTheme,
  onReturnTree,
}: TopBarProps) {
  const activeDef = THEME_DEFINITIONS[theme];
  const nextDef = THEME_DEFINITIONS[theme === 'morning' ? 'night' : 'morning'];

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[56px]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:pointer-events-auto focus:fixed focus:left-4 focus:top-2 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-xl focus:border focus:border-[var(--tt-border-strong)] focus:bg-[var(--tt-surface-1)] focus:px-4 focus:text-sm focus:font-medium focus:text-[var(--tt-text-primary)] focus:shadow-[var(--tt-shadow-soft)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--tt-focus-ring)]"
      >
        跳至主内容
      </a>

      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onReturnTree}
          aria-label="旅树 TripTree 首页"
          className="tt-interactive pointer-events-auto inline-flex min-h-[44px] items-center gap-2.5 rounded-xl border border-[var(--tt-border-subtle)] px-3.5 text-left text-[var(--tt-text-primary)] shadow-[var(--tt-shadow-soft)] tt-glass-l1 hover:border-[var(--tt-border-strong)] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Trees
            className="h-4 w-4 text-[var(--tt-accent-primary)] shrink-0"
            aria-hidden="true"
          />
          <span className="font-serif text-base font-semibold tracking-tight">
            旅树 TripTree
          </span>
        </button>

        <div className="pointer-events-auto flex items-center gap-3 shrink-0">
          {view === 'workbench' && (
            <span className="hidden md:inline text-xs text-[var(--tt-text-secondary)] whitespace-nowrap shrink-0">
              时光工作台 · 本地示范预览
            </span>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`当前主题：${activeDef.name}，点击切换至${nextDef.name}`}
            className="tt-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--tt-border-subtle)] px-3.5 text-sm font-medium text-[var(--tt-text-primary)] shadow-[var(--tt-shadow-soft)] tt-glass-l1 hover:border-[var(--tt-border-strong)] cursor-pointer whitespace-nowrap shrink-0"
          >
            {theme === 'morning' ? (
              <Sun
                className="h-4 w-4 text-[var(--tt-accent-warm)] shrink-0"
                aria-hidden="true"
              />
            ) : (
              <MoonStar
                className="h-4 w-4 text-[var(--tt-accent-primary)] shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{activeDef.shortLabel}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
