import { create } from 'zustand';
import { getKey } from '@/services/gemini/keyStore';

export const VIEWS = ['start', 'ledger', 'swaps', 'home', 'summary'] as const;
export type View = (typeof VIEWS)[number];
export type DayChoice = 'today' | 'tomorrow';

interface UiState {
  readonly view: View;
  readonly day: DayChoice;
  readonly announcement: string;
  readonly hasKey: boolean;
  /** True when the site holds a Gemini key (GET /api/gemini/status). */
  readonly serverAi: boolean;
  readonly settingsOpen: boolean;
  setView: (view: View) => void;
  setDay: (day: DayChoice) => void;
  announce: (message: string) => void;
  refreshKey: () => void;
  setServerAi: (enabled: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
}

/** Session-only UI state (not persisted). */
export const useUiStore = create<UiState>()((set) => ({
  view: 'start',
  day: 'today',
  announcement: '',
  hasKey: getKey() !== null,
  serverAi: false,
  settingsOpen: false,
  setView: (view) => {
    set({ view });
  },
  setDay: (day) => {
    set({ day });
  },
  announce: (message) => {
    set({ announcement: message });
  },
  refreshKey: () => {
    set({ hasKey: getKey() !== null });
  },
  setServerAi: (serverAi) => {
    set({ serverAi });
  },
  setSettingsOpen: (settingsOpen) => {
    set({ settingsOpen });
  },
}));
