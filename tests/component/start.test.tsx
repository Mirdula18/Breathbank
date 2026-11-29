import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { useHouseholdStore } from '@/stores/household';
import { useLocationStore } from '@/stores/location';
import { stubOpenMeteo } from '../helpers/liveFixtures';
import { expectNoAxeViolations, setup } from '../helpers/render';
import { resetStores } from '../helpers/stores';

beforeEach(() => {
  resetStores();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const geolocation = (impl: Geolocation['getCurrentPosition']) => {
  Object.defineProperty(navigator, 'geolocation', {
    value: { getCurrentPosition: impl },
    configurable: true,
  });
};

describe('location', () => {
  it('searches places with the keyboard and picks one', async () => {
    stubOpenMeteo();
    const { user } = setup(<App />);
    const box = screen.getByRole('combobox');
    await user.type(box, 'Luck');
    expect(await screen.findByRole('option', { name: /Lucknow/ })).toBeInTheDocument();
    expect(screen.getByText('1 places found.')).toBeInTheDocument();
    await user.keyboard('{ArrowDown}{ArrowUp}{Enter}');
    expect(useLocationStore.getState().place?.name).toBe('Lucknow');
    await user.clear(box);
    await user.type(box, 'Lu');
    await user.keyboard('{Escape}');
    expect(box).toHaveAttribute('aria-expanded', 'false');
  });

  it('picks a place by clicking an option and a quick pick', async () => {
    stubOpenMeteo();
    const { user } = setup(<App />);
    await user.type(screen.getByRole('combobox'), 'Luck');
    await user.click(await screen.findByRole('option', { name: /Lucknow/ }));
    expect(useLocationStore.getState().place?.region).toBe('Uttar Pradesh');
    await user.click(screen.getByRole('button', { name: 'Chennai' }));
    expect(useLocationStore.getState().place?.name).toBe('Chennai');
  });

  it('reports search errors', async () => {
    stubOpenMeteo({ failAir: true });
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{}', { status: 500 }))),
    );
    const { user } = setup(<App />);
    await user.type(screen.getByRole('combobox'), 'Delhi');
    expect(await screen.findByText(/Place search is unavailable/)).toBeInTheDocument();
  });

  it('uses the device location inside India and refuses outside', async () => {
    geolocation((ok) => {
      ok({ coords: { latitude: 28.61, longitude: 77.2 } } as GeolocationPosition);
    });
    const { user } = setup(<App />);
    await user.click(screen.getByRole('button', { name: 'Use my location' }));
    expect(useLocationStore.getState().place).toMatchObject({
      name: 'Current location',
      region: 'near New Delhi',
    });
    geolocation((ok) => {
      ok({ coords: { latitude: 51.5, longitude: -0.1 } } as GeolocationPosition);
    });
    await user.click(screen.getByRole('button', { name: 'Use my location' }));
    expect(screen.getByRole('alert')).toHaveTextContent('supports locations in India');
  });

  it('explains denied permission', async () => {
    geolocation((_ok, fail) => {
      fail?.({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError);
    });
    const { user } = setup(<App />);
    await user.click(screen.getByRole('button', { name: 'Use my location' }));
    expect(screen.getByRole('alert')).toHaveTextContent('permission was denied');
    geolocation((_ok, fail) => {
      fail?.({ code: 2, PERMISSION_DENIED: 1 } as GeolocationPositionError);
    });
    await user.click(screen.getByRole('button', { name: 'Use my location' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be found');
  });

  it('handles browsers without geolocation', async () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    // @ts-expect-error -- simulate a browser without the API
    delete navigator.geolocation;
    const { user } = setup(<App />);
    await user.click(screen.getByRole('button', { name: 'Use my location' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be found');
    if (original) Object.defineProperty(navigator, 'geolocation', original);
  });
});

describe('household editor', () => {
  it('builds a household by hand, validates overlaps and saves', async () => {
    const { user, container } = setup(<App />);
    await user.click(screen.getByRole('button', { name: 'Build my household' }));
    const editor = screen.getByRole('region', { name: 'Your household' });
    await user.clear(within(editor).getByLabelText(/Nickname/));
    await user.type(within(editor).getByLabelText(/Nickname/), 'Meera');
    await user.selectOptions(within(editor).getByLabelText('Age'), 'senior_61_70');
    await user.click(within(editor).getByLabelText('Asthma'));
    await user.click(within(editor).getByLabelText('Office or school has air purification'));
    await user.click(within(editor).getByRole('button', { name: 'Add an activity' }));
    await user.click(within(editor).getByRole('button', { name: 'Add an activity' }));
    const [first, second] = within(editor).getAllByRole('group', { name: /^Activity \d$/ });
    await user.selectOptions(within(second!).getByLabelText('Activity'), 'ride');
    await user.selectOptions(within(second!).getByLabelText('By'), 'metro');
    await user.type(within(second!).getByLabelText('Km (one way)'), '12');
    await user.click(within(editor).getByRole('button', { name: 'Save household' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Two activities overlap');
    // Time inputs are set directly: jsdom does not emulate typing into type="time".
    const setTime = (label: string, value: string) => {
      fireEvent.change(within(first!).getAllByLabelText(label)[0]!, { target: { value } });
    };
    setTime('From', '06:00');
    setTime('To', '06:45');
    setTime('Earliest start', '06:00');
    setTime('Latest end', '16:00');
    await expectNoAxeViolations(container);
    await user.click(within(editor).getByRole('button', { name: 'Save household' }));
    await waitFor(() => {
      expect(useHouseholdStore.getState().members[0]?.nickname).toBe('Meera');
    });
    const saved = useHouseholdStore.getState().members[0]!;
    expect(saved.blocks.map((b) => b.kind)).toEqual(['walk', 'ride']);
    expect(saved.blocks[1]).toMatchObject({ mode: 'metro', distanceKm: 12, place: 'transit' });
  });

  it('adds and removes members and activities', async () => {
    const { user } = setup(<App />);
    await user.click(screen.getByRole('button', { name: 'Build my household' }));
    const editor = screen.getByRole('region', { name: 'Your household' });
    await user.click(within(editor).getByRole('button', { name: 'Add a person' }));
    expect(within(editor).getAllByRole('heading', { level: 3 })).toHaveLength(2);
    await user.click(within(editor).getByRole('button', { name: 'Remove Person 2' }));
    await user.click(within(editor).getByRole('button', { name: 'Add an activity' }));
    await user.click(within(editor).getByRole('button', { name: 'Remove activity 1' }));
    expect(within(editor).queryAllByRole('group', { name: /^Activity \d$/ })).toHaveLength(0);
    await user.click(within(editor).getByRole('button', { name: 'Save household' }));
    expect(useHouseholdStore.getState().members).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'See my ledger' })).toBeDisabled();
  });
});
