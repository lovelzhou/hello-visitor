import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { TreeHomeView } from './components/TreeHomeView';
import {
  DeleteTripConfirmDialog,
  TripManagerDialog,
} from './components/TripManagerDialog';
import { WorkbenchView } from './components/WorkbenchView';
import { buildDemoTripSet } from './data/demoTrips';
import {
  getBrowserTripRepository,
  getLocalStorageOriginNotice,
} from './storage/browserTripRepository';
import type { TripDraftInput } from './storage/tripRepository';
import {
  MOTION_TIMINGS,
  prefersReducedMotion,
  safeScrollToTop,
} from './theme/motion';
import { getNextTheme } from './theme/tokens';
import type {
  AppView,
  ThemeMode,
  TransitionPhase,
  TreeCamera,
  Trip,
} from './types/trip';
import {
  computeGrowthStats,
  getTimeGreeting,
  groupTripsByYear,
} from './utils/tripStats';

function resolveFixtureDemoCount(): number | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('demoCount');
  if (raw === null) {
    return null;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 60) {
    return null;
  }
  return parsed;
}

interface StatusToast {
  kind: 'success' | 'info' | 'error';
  message: string;
}

export function App() {
  const fixtureCount = useMemo(() => resolveFixtureDemoCount(), []);
  const isFixtureMode = fixtureCount !== null;
  const storageNotice = useMemo(() => getLocalStorageOriginNotice(), []);

  const [trips, setTrips] = useState<Trip[]>(() =>
    isFixtureMode ? buildDemoTripSet(fixtureCount) : []
  );
  const [storageReady, setStorageReady] = useState<boolean>(isFixtureMode);
  const [storageInitError, setStorageInitError] = useState<string | null>(null);

  const [theme, setTheme] = useState<ThemeMode>('morning');
  const [view, setView] = useState<AppView>('tree');
  const [transitionPhase, setTransitionPhase] =
    useState<TransitionPhase>('idle');
  const [selectedTripId, setSelectedTripId] = useState<string>(() =>
    isFixtureMode ? (buildDemoTripSet(fixtureCount)[0]?.id ?? '') : ''
  );
  const [activatingTripId, setActivatingTripId] = useState<string | null>(null);
  const [returningHighlightId, setReturningHighlightId] = useState<
    string | null
  >(null);
  const [returningFocusId, setReturningFocusId] = useState<string | null>(null);

  // M2-01 local CRUD modal state
  const [editorState, setEditorState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    trip: Trip | null;
  }>({ open: false, mode: 'create', trip: null });
  const [deletingTrip, setDeletingTrip] = useState<Trip | null>(null);
  const [statusToast, setStatusToast] = useState<StatusToast | null>(null);

  // Session-level camera persistence across tree <-> workbench navigation (F09/M1-05)
  const savedCameraRef = useRef<TreeCamera | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((toast: StatusToast) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setStatusToast(toast);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setStatusToast(null);
    }, 3600);
  }, []);

  // Hydrate persistent trips from versioned IndexedDB ONLY when NOT in ?demoCount fixture mode
  useEffect(() => {
    if (isFixtureMode) {
      return;
    }
    let cancelled = false;
    const repo = getBrowserTripRepository();

    repo
      .initAndListTrips()
      .then((loaded) => {
        if (cancelled) return;
        setTrips(loaded);
        setSelectedTripId((prev) =>
          loaded.some((t) => t.id === prev) ? prev : (loaded[0]?.id ?? '')
        );
        setStorageInitError(null);
        setStorageReady(true);
      })
      .catch((err) => {
        if (cancelled) return;
        setStorageInitError(
          err instanceof Error
            ? err.message
            : '无法初始化本地 IndexedDB 数据库，请检查浏览器存储权限。'
        );
        setStorageReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [isFixtureMode]);

  const stats = useMemo(() => computeGrowthStats(trips), [trips]);
  const yearGroups = useMemo(() => groupTripsByYear(trips), [trips]);
  const greeting = useMemo(() => getTimeGreeting(new Date().getHours()), []);

  const selectedTrip = useMemo<Trip | null>(
    () => trips.find((t) => t.id === selectedTripId) ?? trips[0] ?? null,
    [trips, selectedTripId]
  );

  const clearPendingTimers = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPendingTimers();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, [clearPendingTimers]);

  // Allow Esc to cancel an in-flight view transition immediately without leaving stale intermediate states
  useEffect(() => {
    if (transitionPhase === 'idle') {
      return;
    }
    const handleEscCancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clearPendingTimers();
        setActivatingTripId(null);
        setTransitionPhase('idle');
      }
    };
    window.addEventListener('keydown', handleEscCancel);
    return () => window.removeEventListener('keydown', handleEscCancel);
  }, [transitionPhase, clearPendingTimers]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    if (theme === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const handleCameraCommit = useCallback((camera: TreeCamera) => {
    savedCameraRef.current = { ...camera };
  }, []);

  const handleClearSavedCamera = useCallback(() => {
    savedCameraRef.current = null;
  }, []);

  const handleReturnFocusHandled = useCallback(() => {
    setReturningFocusId(null);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => getNextTheme(prev));
  }, []);

  const handleOpenCreateDialog = useCallback(() => {
    if (isFixtureMode) {
      showToast({
        kind: 'info',
        message:
          '当前为 ?demoCount 测试样本只读模式，不会写入本地 IndexedDB。请访问站点根路径体验真实本地存储。',
      });
      return;
    }
    setEditorState({ open: true, mode: 'create', trip: null });
  }, [isFixtureMode, showToast]);

  const handleOpenEditDialog = useCallback(
    (trip: Trip) => {
      if (isFixtureMode) {
        showToast({
          kind: 'info',
          message: '测试样本模式下不写入本地数据库，请回到根路径编辑真实旅程。',
        });
        return;
      }
      setEditorState({ open: true, mode: 'edit', trip });
    },
    [isFixtureMode, showToast]
  );

  const handleRequestDeleteTrip = useCallback(
    (trip: Trip) => {
      if (isFixtureMode) {
        showToast({
          kind: 'info',
          message: '测试样本模式下不修改本地数据库。',
        });
        return;
      }
      setDeletingTrip(trip);
    },
    [isFixtureMode, showToast]
  );

  const handleSubmitTripDraft = useCallback(
    async (draft: TripDraftInput): Promise<void> => {
      if (isFixtureMode) {
        throw new Error('测试样本模式禁止写入持久化存储。');
      }
      const repo = getBrowserTripRepository();
      if (editorState.mode === 'edit' && editorState.trip) {
        const updated = await repo.updateTrip(editorState.trip.id, draft);
        const nextTrips = await repo.listTrips();
        savedCameraRef.current = null;
        setTrips(nextTrips);
        setSelectedTripId(updated.id);
        showToast({
          kind: 'success',
          message: `已保存「${updated.title}」到本地 IndexedDB`,
        });
      } else {
        const created = await repo.createTrip(draft);
        const nextTrips = await repo.listTrips();
        savedCameraRef.current = null;
        setTrips(nextTrips);
        setSelectedTripId(created.id);
        showToast({
          kind: 'success',
          message: `已写入「${created.title}」到本地 IndexedDB`,
        });
      }
    },
    [editorState.mode, editorState.trip, isFixtureMode, showToast]
  );

  const handleConfirmDeleteTrip = useCallback(
    async (tripId: string): Promise<void> => {
      if (isFixtureMode) {
        return;
      }
      const repo = getBrowserTripRepository();
      const targetTitle =
        trips.find((t) => t.id === tripId)?.title ?? '该旅程';
      await repo.deleteTrip(tripId);
      const nextTrips = await repo.listTrips();
      savedCameraRef.current = null;
      setTrips(nextTrips);
      setSelectedTripId((prev) =>
        prev === tripId ? (nextTrips[0]?.id ?? '') : prev
      );
      setDeletingTrip(null);
      showToast({
        kind: 'success',
        message: `已从本地 IndexedDB 删除「${targetTitle}」`,
      });
    },
    [isFixtureMode, showToast, trips]
  );

  const handleSelectTripFromTree = useCallback(
    (tripId: string) => {
      clearPendingTimers();
      setSelectedTripId(tripId);
      setReturningHighlightId(null);
      setReturningFocusId(null);

      if (prefersReducedMotion()) {
        setActivatingTripId(null);
        setTransitionPhase('idle');
        setView('workbench');
        safeScrollToTop();
        return;
      }

      setActivatingTripId(tripId);
      setTransitionPhase('entering-workbench');

      transitionTimerRef.current = window.setTimeout(() => {
        transitionTimerRef.current = null;
        setView('workbench');
        setActivatingTripId(null);
        setTransitionPhase('idle');
        safeScrollToTop();
      }, MOTION_TIMINGS.orbPulseLeadMs + 60);
    },
    [clearPendingTimers]
  );

  const handleSelectTripInTimeline = useCallback((tripId: string) => {
    setSelectedTripId(tripId);
    safeScrollToTop();
  }, []);

  const handleExpandTimeline = useCallback(() => {
    clearPendingTimers();
    setReturningHighlightId(null);
    setReturningFocusId(null);

    if (prefersReducedMotion()) {
      setActivatingTripId(null);
      setTransitionPhase('idle');
      setView('workbench');
      safeScrollToTop();
      return;
    }

    setTransitionPhase('entering-workbench');
    transitionTimerRef.current = window.setTimeout(() => {
      transitionTimerRef.current = null;
      setView('workbench');
      setTransitionPhase('idle');
      safeScrollToTop();
    }, 150);
  }, [clearPendingTimers]);

  const handleReturnTree = useCallback(() => {
    clearPendingTimers();

    if (view === 'tree') {
      setActivatingTripId(null);
      setTransitionPhase('idle');
      return;
    }

    const highlightTarget = selectedTrip?.id ?? null;

    if (prefersReducedMotion()) {
      setView('tree');
      setTransitionPhase('idle');
      setActivatingTripId(null);
      setReturningHighlightId(highlightTarget);
      setReturningFocusId(highlightTarget);
      if (highlightTarget) {
        highlightTimerRef.current = window.setTimeout(() => {
          highlightTimerRef.current = null;
          setReturningHighlightId(null);
        }, 600);
      }
      safeScrollToTop();
      return;
    }

    setTransitionPhase('returning-tree');
    transitionTimerRef.current = window.setTimeout(() => {
      transitionTimerRef.current = null;
      setView('tree');
      setTransitionPhase('idle');
      setActivatingTripId(null);
      setReturningHighlightId(highlightTarget);
      setReturningFocusId(highlightTarget);
      safeScrollToTop();

      if (highlightTarget) {
        highlightTimerRef.current = window.setTimeout(() => {
          highlightTimerRef.current = null;
          setReturningHighlightId(null);
        }, MOTION_TIMINGS.returnHighlightDurationMs);
      }
    }, 150);
  }, [clearPendingTimers, selectedTrip?.id, view]);

  return (
    <div
      data-app-view={view}
      data-theme-mode={theme}
      data-transition-phase={transitionPhase}
      data-storage-ready={storageReady ? 'true' : 'false'}
      data-fixture-mode={isFixtureMode ? 'true' : 'false'}
      className="min-h-screen bg-[var(--tt-bg-workbench)] text-[var(--tt-text-primary)] transition-colors duration-[var(--tt-dur-theme)] ease-out"
    >
      <TopBar
        theme={theme}
        view={view}
        onToggleTheme={handleToggleTheme}
        onReturnTree={handleReturnTree}
      />

      {storageInitError && (
        <div
          role="alert"
          className="fixed left-1/2 top-[68px] z-40 flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-start gap-2.5 rounded-xl border border-red-500/35 bg-[var(--tt-surface-1)] px-4 py-3 text-xs text-red-700 shadow-[var(--tt-shadow-soft)] dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{storageInitError}</span>
        </div>
      )}

      {view === 'tree' ? (
        <TreeHomeView
          trips={trips}
          selectedTripId={selectedTrip?.id ?? ''}
          activatingTripId={activatingTripId}
          returningHighlightId={returningHighlightId}
          returningFocusId={returningFocusId}
          savedCamera={savedCameraRef.current}
          isReceding={transitionPhase === 'entering-workbench'}
          isFixtureMode={isFixtureMode}
          storageNotice={storageNotice}
          theme={theme}
          greeting={greeting}
          stats={stats}
          onCameraCommit={handleCameraCommit}
          onClearSavedCamera={handleClearSavedCamera}
          onReturnFocusHandled={handleReturnFocusHandled}
          onSelectTrip={handleSelectTripFromTree}
          onExpandTimeline={handleExpandTimeline}
          onOpenNewTrip={handleOpenCreateDialog}
        />
      ) : (
        <WorkbenchView
          yearGroups={yearGroups}
          selectedTrip={selectedTrip}
          totalTrips={trips.length}
          theme={theme}
          isReturning={transitionPhase === 'returning-tree'}
          isFixtureMode={isFixtureMode}
          onSelectTrip={handleSelectTripInTimeline}
          onReturnTree={handleReturnTree}
          onOpenNewTrip={handleOpenCreateDialog}
          onEditTrip={handleOpenEditDialog}
          onDeleteTrip={handleRequestDeleteTrip}
        />
      )}

      <TripManagerDialog
        open={editorState.open}
        mode={editorState.mode}
        initialTrip={editorState.trip}
        onClose={() =>
          setEditorState((prev) => ({ ...prev, open: false }))
        }
        onSubmit={handleSubmitTripDraft}
      />

      <DeleteTripConfirmDialog
        trip={deletingTrip}
        onCancel={() => setDeletingTrip(null)}
        onConfirmDelete={handleConfirmDeleteTrip}
      />

      {statusToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="save-status-toast"
          data-toast-kind={statusToast.kind}
          className="tt-glass-l3 tt-animate-rise fixed bottom-5 left-1/2 z-50 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--tt-border-strong)] px-4 py-2 text-xs font-medium text-[var(--tt-text-primary)] shadow-[var(--tt-shadow-soft)]"
        >
          {statusToast.kind === 'success' ? (
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[var(--tt-accent-primary)]"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="h-4 w-4 shrink-0 text-[var(--tt-accent-warm)]"
              aria-hidden="true"
            />
          )}
          <span>{statusToast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
