import { useHouseholdStore } from '@/stores/household';
import { useLocationStore } from '@/stores/location';
import { useSettingsStore } from '@/stores/settings';
import { useSwapStore } from '@/stores/swaps';
import { useUiStore } from '@/stores/ui';

/** Resets every store between tests. */
export const resetStores = (): void => {
  useHouseholdStore.getState().clear();
  useLocationStore.getState().clear();
  useSwapStore.getState().clear();
  useSettingsStore.setState({ language: 'en', model: 'gemini-3.5-flash-lite', rememberKey: false });
  useUiStore.setState({
    view: 'start',
    day: 'today',
    announcement: '',
    hasKey: false,
    serverAi: false,
    settingsOpen: false,
  });
};
