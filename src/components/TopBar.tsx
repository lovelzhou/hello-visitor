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
    <header className="fixed inset-x-0 top-0 z-30 pointer-events-none">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <button
          type="button"
          onClick={onReturnTree}
          aria-label="旅树 TripTree 首页"
          className="pointer-events-auto inline-flex items-center gap-2.5 rounded-xl border border-[#DDD8C8]/80 bg-[#FAF8F1]/88 px-3.5 py-2 text-left text-[#1D241E] backdrop-blur-xs transition-colors duration-150 hover:bg-[#FAF8F1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F] dark:border-[#243947]/85 dark:bg-[#0D1922]/86 dark:text-[#EDF2EC] dark:hover:bg-[#11212D] dark:focus-visible:outline-[#E0B354] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Trees className="h-4 w-4 text-[#2F6B4F] dark:text-[#D9A74A] shrink-0" aria-hidden="true" />
          <span className="font-serif text-base font-semibold tracking-tight">
            旅树 TripTree
          </span>
        </button>

        <div className="pointer-events-auto flex items-center gap-3 shrink-0">
          {view === 'workbench' && (
            <span className="hidden md:inline text-xs text-[#5A635B] dark:text-[#98ABB5] whitespace-nowrap shrink-0">
              时光工作台 · 本地示范预览
            </span>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`当前主题：${activeDef.name}，点击切换至${nextDef.name}`}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#DDD8C8]/85 bg-[#FAF8F1]/85 px-3.5 py-2 text-sm font-medium text-[#1D241E] backdrop-blur-md transition-colors duration-150 hover:bg-[#FAF8F1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F] dark:border-[#263C4B]/90 dark:bg-[#0F1D28]/85 dark:text-[#EDF2EC] dark:hover:bg-[#162938] dark:focus-visible:outline-[#E0B354] cursor-pointer whitespace-nowrap shrink-0"
          >
            {theme === 'morning' ? (
              <Sun className="h-4 w-4 text-[#B7791F] shrink-0" aria-hidden="true" />
            ) : (
              <MoonStar className="h-4 w-4 text-[#E6B85C] shrink-0" aria-hidden="true" />
            )}
            <span>{activeDef.shortLabel}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
