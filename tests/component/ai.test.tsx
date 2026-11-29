import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoutineDraft } from '@/ai/parseRoutine/guard';

const generateJson = vi.fn<() => Promise<unknown>>();
vi.mock('@/services/gemini/client', () => ({ generateJson }));

const { App } = await import('@/app/App');
const { useHouseholdStore } = await import('@/stores/household');
const { useUiStore } = await import('@/stores/ui');
const { setKey, getKey, clearKey } = await import('@/services/gemini/keyStore');
const { resetExplainState } = await import('@/ai/explainSwaps/run');
const { stubOpenMeteo } = await import('../helpers/liveFixtures');
const { expectNoAxeViolations, setup } = await import('../helpers/render');
const { resetStores } = await import('../helpers/stores');

const KEY = 'AIzaSyA1234567890abcdefghijklmnopqrstuv';

beforeEach(() => {
  resetStores();
  clearKey();
  resetExplainState();
  generateJson.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('settings key form', () => {
  it('rejects malformed keys, validates real ones and forgets them', async () => {
    generateJson.mockResolvedValue({ ok: true, value: { ok: true } });
    const { user } = setup(<App />);
    await user.click(screen.getAllByRole('button', { name: 'Settings' })[0]!);
    const input = screen.getByLabelText('Your Gemini API key');
    await user.type(input, 'nope');
    await user.click(screen.getByRole('button', { name: 'Use this key' }));
    expect(screen.getByText('That does not look like a Gemini API key.')).toBeInTheDocument();
    await user.clear(input);
    await user.type(input, KEY);
    await user.click(screen.getByLabelText('Remember for this tab'));
    await user.click(screen.getByRole('button', { name: 'Use this key' }));
    expect(await screen.findByText('Key saved for this session.')).toBeInTheDocument();
    expect(getKey()).toBe(KEY);
    expect(sessionStorage.getItem('breathbank.geminiKey')).toBe(KEY);
    await user.click(screen.getByRole('button', { name: 'Forget key' }));
    expect(getKey()).toBeNull();
  });

  it('reports a rejected key', async () => {
    generateJson.mockResolvedValue({ ok: false, error: { kind: 'rejected' } });
    const { user } = setup(<App />);
    await user.click(screen.getAllByRole('button', { name: 'Settings' })[0]!);
    await user.type(screen.getByLabelText('Your Gemini API key'), KEY);
    await user.click(screen.getByRole('button', { name: 'Use this key' }));
    expect(await screen.findByText('Google rejected this key.')).toBeInTheDocument();
    expect(getKey()).toBeNull();
  });
});

describe('describe your day', () => {
  const draft: RoutineDraft = {
    members: [{ ref: 'dad', ageBand: 'senior_71_plus' }],
    blocks: [{ memberRef: 'dad', kind: 'walk', start: 390, end: 435 }],
    unparsed: ['plays around 5'],
  };

  it('previews the draft and only applies it on confirmation', async () => {
    setKey(KEY, false);
    useUiStore.getState().refreshKey();
    generateJson.mockResolvedValue({
      ok: true,
      value: {
        members: draft.members,
        blocks: [{ memberRef: 'dad', kind: 'walk', start: '06:30', end: '07:15' }],
        unparsed: draft.unparsed,
      },
    });
    stubOpenMeteo();
    const { user } = setup(<App />);
    await user.type(screen.getByLabelText(/in your own words/), 'Dad walks at 6:30 for 45 minutes');
    await user.click(screen.getByRole('button', { name: 'Turn this into a plan' }));
    expect(await screen.findByText('plays around 5')).toBeInTheDocument();
    expect(useHouseholdStore.getState().members).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Use this day' }));
    await waitFor(() => {
      expect(useHouseholdStore.getState().members[0]?.ageBand).toBe('senior_71_plus');
    });
  });

  it('shows an error when nothing could be read', async () => {
    setKey(KEY, false);
    useUiStore.getState().refreshKey();
    generateJson.mockResolvedValue({ ok: false, error: { kind: 'network' } });
    const { user } = setup(<App />);
    await user.type(screen.getByLabelText(/in your own words/), 'something');
    await user.click(screen.getByRole('button', { name: 'Turn this into a plan' }));
    expect(await screen.findByText(/Could not read that description/)).toBeInTheDocument();
  });
});

describe('AI explanations on swaps', () => {
  it('uses validated Gemini text when a key is set, and templates otherwise', async () => {
    setKey(KEY, false);
    generateJson.mockImplementation(() =>
      Promise.resolve({
        ok: true,
        value: { headline: 'Your household breathes Very Poor air today.', members: [], swaps: [] },
      }),
    );
    stubOpenMeteo();
    const { user } = setup(<App />);
    useUiStore.getState().refreshKey();
    await user.click(screen.getByRole('button', { name: /Sharma family/ }));
    await user.click(await screen.findByRole('button', { name: 'Swaps' }));
    expect(
      await screen.findByText(
        'Your household breathes Very Poor air today.',
        {},
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Explanations by Gemini/)).toBeInTheDocument();
  });

  it('falls back to built-in text when Gemini fails', async () => {
    setKey(KEY, false);
    generateJson.mockResolvedValue({ ok: false, error: { kind: 'rate-limited' } });
    stubOpenMeteo();
    const { user } = setup(<App />);
    useUiStore.getState().refreshKey();
    await user.click(screen.getByRole('button', { name: /Sharma family/ }));
    await user.click(await screen.findByRole('button', { name: 'Swaps' }));
    expect(
      await screen.findByText(/AI explanations are unavailable/, {}, { timeout: 4000 }),
    ).toBeInTheDocument();
  });
});

describe('AI provided by the site (server-held key)', () => {
  const explain = {
    headline: 'The site key wrote this for your household.',
    members: [],
    swaps: [],
  };

  it('explains swaps and reads days with no key entered', async () => {
    stubOpenMeteo({ serverAi: { explain } });
    const { user } = setup(<App />);
    await waitFor(() => {
      expect(useUiStore.getState().serverAi).toBe(true);
    });
    expect(screen.getByLabelText(/in your own words/)).toBeInTheDocument();
    expect(screen.queryByText(/Add your Gemini key in Settings/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Sharma family/ }));
    await user.click(await screen.findByRole('button', { name: 'Swaps' }));
    expect(await screen.findByText(explain.headline, {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByText(/Explanations by Gemini/)).toBeInTheDocument();
    expect(generateJson).not.toHaveBeenCalled();
    expect(getKey()).toBeNull();
  });

  it('says AI comes from the site and offers the own-key form as an option', async () => {
    stubOpenMeteo({ serverAi: { explain } });
    const { user } = setup(<App />);
    await waitFor(() => {
      expect(useUiStore.getState().serverAi).toBe(true);
    });
    await user.click(screen.getAllByRole('button', { name: 'Settings' })[0]!);
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    expect(
      screen.getByText('AI is provided by this site — the key is held securely on the server.'),
    ).toBeInTheDocument();
    const disclosure = screen.getByText('Use my own key instead (optional)');
    expect(screen.getByLabelText('Your Gemini API key')).not.toBeVisible();
    await user.click(disclosure);
    expect(screen.getByLabelText('Your Gemini API key')).toBeVisible();
    await expectNoAxeViolations(dialog);
  });

  it('prefers the user’s own key over the site key', async () => {
    setKey(KEY, false);
    useUiStore.getState().refreshKey();
    generateJson.mockResolvedValue({
      ok: true,
      value: { headline: 'Your own key wrote this.', members: [], swaps: [] },
    });
    stubOpenMeteo({ serverAi: { explain } });
    const { user } = setup(<App />);
    await user.click(screen.getByRole('button', { name: /Sharma family/ }));
    await user.click(await screen.findByRole('button', { name: 'Swaps' }));
    expect(
      await screen.findByText('Your own key wrote this.', {}, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(generateJson).toHaveBeenCalled();
  });
});
