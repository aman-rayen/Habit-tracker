import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Leaf } from 'lucide-react';
import { AppProvider, useApp } from './contexts/AppContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { HabitsPage } from './pages/HabitsPage';
import { TasksPage } from './pages/TasksPage';
import { GoalsPage } from './pages/GoalsPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { FocusPage } from './pages/FocusPage';
import { JournalPage } from './pages/JournalPage';
import { GardenPage } from './pages/GardenPage';
import { SettingsPage } from './pages/SettingsPage';
import type { RouteKey } from './types';

const VALID_ROUTES: RouteKey[] = [
  'dashboard',
  'habits',
  'tasks',
  'goals',
  'resources',
  'analytics',
  'focus',
  'journal',
  'garden',
  'settings',
];

function getInitialRoute(): RouteKey {
  const hash = window.location.hash.replace(/^#\/?/, '') as RouteKey;
  if (VALID_ROUTES.includes(hash)) return hash;
  return 'dashboard';
}

function AuthenticatedApp() {
  const { authReady, isAuthenticated } = useApp();
  const [route, setRoute] = useState<RouteKey>(getInitialRoute);

  useEffect(() => {
    const onHashChange = () => {
      const next = window.location.hash.replace(/^#\/?/, '') as RouteKey;
      if (VALID_ROUTES.includes(next)) {
        setRoute(next);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (next: RouteKey) => {
    setRoute(next);
    window.location.hash = `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F4EA] flex flex-col items-center justify-center gap-3">
        <div className="h-12 w-12 rounded-2xl bg-[#34483C] text-[#F7F4EA] flex items-center justify-center">
          <Leaf className="h-6 w-6" />
        </div>
        <p className="text-sm text-[#5C6B61] font-medium">Opening Verdant...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <AppShell activeRoute={route} onNavigate={navigate}>
      <AnimatePresence mode="wait">
        <motion.div
          key={route}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {route === 'dashboard' && <DashboardPage onNavigate={navigate} />}
          {route === 'habits' && <HabitsPage />}
          {route === 'tasks' && <TasksPage />}
          {route === 'goals' && <GoalsPage />}
          {route === 'resources' && <ResourcesPage />}
          {route === 'analytics' && <AnalyticsPage />}
          {route === 'focus' && <FocusPage />}
          {route === 'journal' && <JournalPage />}
          {route === 'garden' && <GardenPage />}
          {route === 'settings' && <SettingsPage />}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AuthenticatedApp />
      </AppProvider>
    </ErrorBoundary>
  );
}
