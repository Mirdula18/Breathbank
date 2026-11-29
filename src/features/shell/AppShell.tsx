import type { JSX, ReactNode } from 'react';
import { en } from '@/i18n/en';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/ui/Button';
import { SkipLink } from '@/ui/SkipLink';
import { Footer } from './Footer';
import { LiveRegion } from './LiveRegion';
import { Nav } from './Nav';

/** Page frame: skip link, header with navigation, main landmark, footer. */
export function AppShell({ children }: { readonly children: ReactNode }): JSX.Element {
  const openSettings = useUiStore((s) => s.setSettingsOpen);
  return (
    <>
      <SkipLink target="main" label={en.app.skip} />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="flex items-baseline gap-2">
            <span className="text-xl font-bold">{en.app.name}</span>
            <span className="text-sm text-ink-muted">{en.app.tagline}</span>
          </p>
          <Nav />
          <Button
            className="no-print"
            onClick={() => {
              openSettings(true);
            }}
          >
            {en.settings.open}
          </Button>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-6 focus:outline-none">
        {children}
      </main>
      <Footer />
      <LiveRegion />
    </>
  );
}
