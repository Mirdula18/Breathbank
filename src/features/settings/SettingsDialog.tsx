import type { JSX } from 'react';
import { en } from '@/i18n/en';
import { clearKey } from '@/services/gemini/keyStore';
import { useHouseholdStore } from '@/stores/household';
import { useLocationStore } from '@/stores/location';
import { useSwapStore } from '@/stores/swaps';
import { useUiStore } from '@/stores/ui';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';
import { resetAi } from '../ai/loadAi';
import { KeySection } from './KeySection';
import { PreferencesSection } from './PreferencesSection';

const clearAll = (): void => {
  clearKey();
  resetAi();
  useHouseholdStore.getState().clear();
  useLocationStore.getState().clear();
  useSwapStore.getState().clear();
  const ui = useUiStore.getState();
  ui.refreshKey();
  ui.setView('start');
  ui.announce(en.settings.cleared);
};

/** Settings: Gemini key, language, model, privacy note and data reset. */
export function SettingsDialog(): JSX.Element {
  const open = useUiStore((s) => s.settingsOpen);
  const setOpen = useUiStore((s) => s.setSettingsOpen);
  return (
    <Dialog
      open={open}
      onClose={() => {
        setOpen(false);
      }}
      title={en.settings.title}
    >
      <div className="flex flex-col gap-6">
        <KeySection />
        <PreferencesSection />
        <section aria-labelledby="privacy-title">
          <h3 id="privacy-title" className="font-semibold">
            {en.settings.privacyTitle}
          </h3>
          <p className="text-sm">{en.settings.privacy}</p>
        </section>
        <Button
          onClick={() => {
            clearAll();
            setOpen(false);
          }}
        >
          {en.settings.clear}
        </Button>
      </div>
    </Dialog>
  );
}
