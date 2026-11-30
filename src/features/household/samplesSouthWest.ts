import { at, b, homeOf, person, type SampleHousehold } from './sampleKit';

// Source: docs/TEST_SCENARIOS.md S2, S4, S5.
export const rohan: SampleHousehold = {
  id: 's2-mumbai',
  title: 'Rohan, Mumbai',
  persona: 'Daily commuter',
  place: { name: 'Mumbai', region: 'Maharashtra', latitude: 19.08, longitude: 72.88 },
  members: [
    person({
      id: 'rohan',
      nickname: 'Rohan',
      ageBand: 'adult_21_40',
      feasibleModes: ['bus_ac', 'metro'],
      buildingFiltered: true,
      blocks: [
        b({
          id: 'go',
          kind: 'ride',
          start: at(8, 45),
          end: at(9, 40),
          mode: 'two_wheeler',
          distanceKm: 22,
        }),
        b({ id: 'work', kind: 'office', start: at(9, 40), end: at(19) }),
        b({
          id: 'back',
          kind: 'ride',
          start: at(19),
          end: at(19, 55),
          mode: 'two_wheeler',
          distanceKm: 22,
        }),
      ],
    }),
  ],
  home: homeOf(12, 0),
};

export const ishita: SampleHousehold = {
  id: 's4-kolkata',
  title: 'Ishita, Kolkata',
  persona: 'Student athlete',
  place: { name: 'Kolkata', region: 'West Bengal', latitude: 22.57, longitude: 88.36 },
  members: [
    person({
      id: 'ishita',
      nickname: 'Ishita',
      ageBand: 'youth_16_20',
      feasibleModes: ['bus'],
      blocks: [
        b({ id: 'go', kind: 'ride', start: at(9), end: at(9, 30), mode: 'cycle', distanceKm: 6 }),
        b({ id: 'college', kind: 'school', start: at(9, 30), end: at(15, 30) }),
        b({
          id: 'cricket',
          kind: 'sport',
          start: at(16),
          end: at(18),
          flex: { earliest: at(13), latest: at(18) },
        }),
        b({
          id: 'back',
          kind: 'ride',
          start: at(18),
          end: at(18, 30),
          mode: 'cycle',
          distanceKm: 6,
        }),
      ],
    }),
  ],
  home: homeOf(10, 0),
};

export const ananya: SampleHousehold = {
  id: 's5-bengaluru',
  title: 'Ananya, Bengaluru',
  persona: 'Pregnant professional',
  place: { name: 'Bengaluru', region: 'Karnataka', latitude: 12.97, longitude: 77.59 },
  members: [
    person({
      id: 'ananya',
      nickname: 'Ananya',
      ageBand: 'adult_21_40',
      sensitivities: ['pregnancy'],
      feasibleModes: ['bus_ac'],
      buildingFiltered: true,
      blocks: [
        b({
          id: 'go',
          kind: 'ride',
          start: at(8, 30),
          end: at(9, 10),
          mode: 'metro',
          distanceKm: 12,
        }),
        b({ id: 'work', kind: 'office', start: at(9, 10), end: at(18) }),
        b({
          id: 'back',
          kind: 'ride',
          start: at(18),
          end: at(18, 40),
          mode: 'metro',
          distanceKm: 12,
        }),
        b({
          id: 'walk',
          kind: 'walk',
          start: at(20),
          end: at(20, 30),
          flex: { earliest: at(12), latest: at(21) },
        }),
      ],
    }),
  ],
  home: homeOf(14, 200),
};
