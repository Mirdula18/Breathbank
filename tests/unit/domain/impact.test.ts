import { describe, expect, it } from 'vitest';
import { blockCo2Kg, tripKm } from '@/domain/impact/co2';
import { travelMinutes } from '@/domain/impact/speeds';
import { block } from '../../helpers/scenario';

describe('CO₂', () => {
  it('uses vehicle-km factors shared by occupants', () => {
    const car = block({ kind: 'ride', start: 0, end: 30, mode: 'car_petrol', distanceKm: 10 });
    expect(blockCo2Kg(car)).toBeCloseTo(1.3);
    expect(blockCo2Kg({ ...car, occupants: 2 })).toBeCloseTo(0.65);
  });
  it('uses passenger-km factors for public transport', () => {
    const metro = block({ kind: 'ride', start: 0, end: 30, mode: 'metro', distanceKm: 10 });
    expect(blockCo2Kg({ ...metro, occupants: 3 })).toBeCloseTo(0.2929);
  });
  it('is zero without a mode or for active travel', () => {
    expect(blockCo2Kg(block({ kind: 'walk', start: 0, end: 30 }))).toBe(0);
    expect(
      blockCo2Kg(block({ kind: 'ride', start: 0, end: 30, mode: 'cycle', distanceKm: 4 })),
    ).toBe(0);
  });
  it('counts errands as round trips unless batched', () => {
    const errand = block({ kind: 'errand', start: 0, end: 30, mode: 'two_wheeler', distanceKm: 4 });
    expect(tripKm(errand)).toBe(8);
    expect(tripKm({ ...errand, batched: true })).toBe(4);
    expect(tripKm(block({ kind: 'ride', start: 0, end: 30 }))).toBe(0);
  });
});

describe('travel time', () => {
  it('rounds up to 5 minutes with a 5-minute minimum', () => {
    expect(travelMinutes(14, 'metro')).toBe(30);
    expect(travelMinutes(0.1, 'car_petrol')).toBe(5);
    expect(travelMinutes(6, 'cycle')).toBe(30);
  });
});
