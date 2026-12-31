import { useEffect, useMemo, useState } from 'react';
import { PlannedFeatureDialog } from './components/PlannedFeatureDialog';
import { TopBar } from './components/TopBar';
import { TreeHomeView } from './components/TreeHomeView';
import { WorkbenchView } from './components/WorkbenchView';
import { DEMO_TRIPS } from './data/demoTrips';
import { getNextTheme } from './theme/tokens';
import type { AppView, ThemeMode } from './types/trip';
import {
  computeGrowthStats,
  getTimeGreeting,
  groupTripsByYear,
} from './utils/tripStats';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>('morning');
  const [view, setView] = useState<AppView>('tree');
  const [selectedTripId, setSelectedTripId] = useState<string>(DEMO_TRIPS[0].id);
  const [plannedDialogOpen, setPlannedDialogOpen] = useState<boolean>(false);

  const trips = DEMO_TRIPS;

  const stats = useMemo(() => computeGrowthStats(trips), [trips]);
  const yearGroups = useMemo(() => groupTripsByYear(trips), [trips]);
  const greeting = useMemo(() => getTimeGreeting(new Date().getHours()), []);

  const selectedTrip = useMemo(
    () => trips.find((t) => t.id === selectedTripId) ?? trips[0],
    [trips, selectedTripId]
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => getNextTheme(prev));
  };

  const handleSelectTripFromTree = (tripId: string) => {
    setSelectedTripId(tripId);
    setView('workbench');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectTripInTimeline = (tripId: string) => {
    setSelectedTripId(tripId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExpandTimeline = () => {
    setView('workbench');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleReturnTree = () => {
    setView('tree');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div
      data-app-view={view}
      data-theme-mode={theme}
      className="min-h-screen bg-[#F6F4EC] text-[#1D241E] transition-colors duration-300 dark:bg-[#0B1218] dark:text-[#EDF2EC]"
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
          selectedTripId={selectedTrip.id}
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
