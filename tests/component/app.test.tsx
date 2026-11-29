import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { useSwapStore } from '@/stores/swaps';
import { useUiStore } from '@/stores/ui';
import { stubOpenMeteo } from '../helpers/liveFixtures';
import { expectNoAxeViolations, setup } from '../helpers/render';
import { resetStores } from '../helpers/stores';

beforeEach(() => {
  resetStores();
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 29, 7, 0));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const loadSharma = async (user: ReturnType<typeof setup>['user']) => {
  await user.click(screen.getByRole('button', { name: /Sharma family/ }));
  await screen.findByRole('heading', { name: 'Who breathes in what' });
};

describe('App', () => {
  it('starts on the start screen with no axe violations', async () => {
    stubOpenMeteo();
    const { container } = setup(<App />);
    expect(screen.getByRole('heading', { level: 1, name: /cleaner air/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ledger' })).toBeDisabled();
    await expectNoAxeViolations(container);
  });

  it('loads a sample, shows live air with provenance and the ledger', async () => {
    stubOpenMeteo();
    const { user, container } = setup(<App />);
    await loadSharma(user);
    expect(screen.getByText(/Source: CAMS global forecast via Open-Meteo/)).toBeInTheDocument();
    expect(
      screen.getByText(/not a station reading|Official station AQI may differ/),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/WHO-day/).length).toBeGreaterThan(1);
    expect(screen.getByRole('heading', { name: /Aarav/ })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('switches a swap on and the ledger changes', async () => {
    stubOpenMeteo();
    const { user } = setup(<App />);
    await loadSharma(user);
    await user.click(screen.getByRole('button', { name: 'Swaps' }));
    const switches = await screen.findAllByRole('switch');
    expect(switches.length).toBeGreaterThan(2);
    await user.click(switches[0]!);
    expect(switches[0]).toHaveAttribute('aria-checked', 'true');
    expect(useSwapStore.getState().accepted).toHaveLength(1);
    expect(useUiStore.getState().announcement).toMatch(/switched on/);
    const blocked = screen.queryAllByRole('switch').filter((s) => s.hasAttribute('disabled'));
    for (const s of blocked) expect(s).toHaveAttribute('aria-describedby');
    await user.click(switches[0]!);
    expect(useSwapStore.getState().accepted).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Ledger' }));
    await user.click(screen.getByRole('radio', { name: 'Tomorrow' }));
    expect(useUiStore.getState().day).toBe('tomorrow');
  });

  it('shows tips, the late-day hint and switches to tomorrow', async () => {
    vi.setSystemTime(new Date(2026, 10, 29, 20, 0));
    stubOpenMeteo();
    const { user } = setup(<App />);
    await loadSharma(user);
    await user.click(screen.getByRole('button', { name: 'Swaps' }));
    expect(await screen.findByText('Also worth doing')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Plan tomorrow instead' }));
    expect(useUiStore.getState().day).toBe('tomorrow');
  });

  it('edits the Home Air Lab and reports purifier sizing', async () => {
    stubOpenMeteo();
    const { user, container } = setup(<App />);
    await loadSharma(user);
    await user.click(screen.getByRole('button', { name: 'Home Air Lab' }));
    const area = await screen.findByLabelText('Main room floor area (m²)');
    await user.clear(area);
    await user.type(area, '40');
    expect(await screen.findByText(/short of the ⅔ rule/)).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'CFM' }));
    expect(screen.getByLabelText(/CADR.*CFM/)).toHaveValue(147);
    await user.click(screen.getByText('Hour-by-hour schedule', { selector: 'summary' }));
    await user.click(screen.getByRole('button', { name: 'Set all hours: Shut and sealed' }));
    await user.click(screen.getByRole('button', { name: 'Set all hours: Purifier on' }));
    await user.selectOptions(screen.getByLabelText('Windows 07:00'), 'open');
    await user.click(screen.getByLabelText('Purifier on 03:00'));
    await expectNoAxeViolations(container);
  });

  it('shows the summary with export actions', async () => {
    stubOpenMeteo();
    const { user } = setup(<App />);
    await loadSharma(user);
    await user.click(screen.getByRole('button', { name: 'Swaps' }));
    await user.click((await screen.findAllByRole('switch'))[0]!);
    await user.click(screen.getByRole('button', { name: 'My day' }));
    expect(await screen.findByRole('heading', { name: /My day — / })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add to calendar (.ics)' })).toBeInTheDocument();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await user.click(screen.getByRole('button', { name: 'Copy summary' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Household PM2.5 dose'));
    const createObjectURL = vi.fn(() => 'blob:x');
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    await user.click(screen.getByRole('button', { name: 'Add to calendar (.ics)' }));
    expect(click).toHaveBeenCalled();
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await user.click(screen.getByRole('button', { name: 'Print' }));
    expect(print).toHaveBeenCalled();
  });

  it('shows a retryable error when live data fails', async () => {
    stubOpenMeteo({ failAir: true });
    const { user } = setup(<App />);
    await user.click(screen.getByRole('button', { name: /Sharma family/ }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Live air-quality data could not be loaded.');
    stubOpenMeteo();
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    await screen.findByRole('heading', { name: 'Who breathes in what' });
  });

  it('opens settings, sets language and clears data', async () => {
    stubOpenMeteo();
    const { user } = setup(<App />);
    await loadSharma(user);
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    const dialog = await screen.findByRole('dialog', { name: 'Settings' });
    await user.selectOptions(within(dialog).getByLabelText('Language for explanations'), 'hi');
    await user.selectOptions(within(dialog).getByLabelText('Gemini model'), 'gemini-3.8-flash');
    await user.click(within(dialog).getByRole('button', { name: 'Clear all my data' }));
    await waitFor(() => {
      expect(useUiStore.getState().view).toBe('start');
    });
    expect(useUiStore.getState().settingsOpen).toBe(false);
  });
});
