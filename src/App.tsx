import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PlannedFeatureDialog } from './components/PlannedFeatureDialog';
import { TopBar } from './components/TopBar';
import { TreeHomeView } from './components/TreeHomeView';
import { WorkbenchView } from './components/WorkbenchView';
import { buildDemoTripSet, DEMO_TRIPS } from './data/demoTrips';
import {
  MOTION_TIMINGS,
  prefersReducedMotion,
  safeScrollToTop,
} from './theme/motion';
import { getNextTheme } from './theme/tokens';
import type { AppView, ThemeMode, TransitionPhase, Trip } from './types/trip';
import {
  computeGrowthStats,
  getTimeGreeting,
  groupTripsByYear,
} from './utils/tripStats';

function resolveInitialTrips(): Trip[] {
  if (typeof window === 'undefined') {
    return DEMO_TRIPS;
  }
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('demoCount');
  if (raw === null) {
    return DEMO_TRIPS;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 60) {
    return DEMO_TRIPS;
  }
  return buildDemoTripSet(parsed);
}

export function App() {
  const trips = useMemo(() => resolveInitialTrips(), []);

  const [theme, setTheme] = useState<ThemeMode>('morning');
  const [view, setView] = useState<AppView>('tree');
  const [transitionPhase, setTransitionPhase] =
    useState<TransitionPhase>('idle');
  const [selectedTripId, setSelectedTripId] = useState<string>(
    trips[0]?.id ?? ''
  );
  const [activatingTripId, setActivatingTripId] = useState<string | null>(null);
  const [returningHighlightId, setReturningHighlightId] = useState<
    string | null
  >(null);
  const [plannedDialogOpen, setPlannedDialogOpen] = useState<boolean>(false);

  const transitionTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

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
    return () => clearPendingTimers();
  }, [clearPendingTimers]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    if (theme === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => getNextTheme(prev));
  }, []);

  const handleSelectTripFromTree = useCallback(
    (tripId: string) => {
      clearPendingTimers();
      setSelectedTripId(tripId);
      setReturningHighlightId(null);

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
      className="min-h-screen bg-[var(--tt-bg-workbench)] text-[var(--tt-text-primary)] transition-colors duration-[var(--tt-dur-theme)] ease-out"
    >
      <TopBar
        theme={theme}
        view={view}
        onToggleTheme={handleToggleTheme}
        onReturnTree={handleReturnTree}
      />

      {view === 'tree' ? (
        <TreeHomeView
          trips={trips}
          selectedTripId={selectedTrip?.id ?? ''}
          activatingTripId={activatingTripId}
          returningHighlightId={returningHighlightId}
          isReceding={transitionPhase === 'entering-workbench'}
          theme={theme}
          greeting={greeting}
          stats={stats}
          onSelectTrip={handleSelectTripFromTree}
          onExpandTimeline={handleExpandTimeline}
          onOpenNewTrip={() => setPlannedDialogOpen(true)}
        />
      ) : (
        <WorkbenchView
          yearGroups={yearGroups}
          selectedTrip={selectedTrip}
          totalTrips={trips.length}
          theme={theme}
          isReturning={transitionPhase === 'returning-tree'}
          onSelectTrip={handleSelectTripInTimeline}
          onReturnTree={handleReturnTree}
          onOpenNewTrip={() => setPlannedDialogOpen(true)}
        />
      )}

      <PlannedFeatureDialog
        open={plannedDialogOpen}
        onClose={() => setPlannedDialogOpen(false)}
      />
    </div>
  );
}

export default App;
