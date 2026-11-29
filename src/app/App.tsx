import { useEffect, type JSX } from 'react';
import { en } from '@/i18n/en';
import { useUiStore } from '@/stores/ui';
import { PlanViews } from '@/features/plan/PlanViews';
import { SettingsDialog } from '@/features/settings/SettingsDialog';
import { AppShell } from '@/features/shell/AppShell';
import { StartView } from '@/features/start/StartView';
import { ErrorBoundary } from './ErrorBoundary';
import { Providers } from './Providers';
import { ServerAiProbe } from './ServerAiProbe';

/** Root component: shell, current view and settings dialog. */
export function App(): JSX.Element {
  const view = useUiStore((s) => s.view);
  useEffect(() => {
    document.title = `${en.views[view]} — ${en.app.name}`;
  }, [view]);
  return (
    <Providers>
      <ServerAiProbe />
      <AppShell>
        <ErrorBoundary label={en.views[view]}>
          {view === 'start' ? <StartView /> : <PlanViews view={view} />}
        </ErrorBoundary>
      </AppShell>
      <SettingsDialog />
    </Providers>
  );
}
