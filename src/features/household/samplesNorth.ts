import { at, b, homeOf, person, type SampleHousehold } from './sampleKit';

// Source: docs/TEST_SCENARIOS.md S1, S3, S6, S7.
export const sharma: SampleHousehold = {
  id: 's1-delhi',
  title: 'Sharma family, New Delhi',
  persona: 'Parent with a young child',
  place: { name: 'New Delhi', region: 'Delhi', latitude: 28.61, longitude: 77.21 },
  members: [
    person({
      id: 'aarav',
      nickname: 'Aarav',
      ageBand: 'child_3_5',
      sensitivities: ['asthma'],
      blocks: [
        b({
          id: 'park',
          kind: 'play_active',
          start: at(17),
          end: at(18),
          flex: { earliest: at(11), latest: at(18) },
        }),
      ],
    }),
    person({
      id: 'nani',
      nickname: 'Nani',
      ageBand: 'senior_71_plus',
      blocks: [
        b({
          id: 'walk',
          kind: 'walk',
          start: at(6, 30),
          end: at(7, 15),
          flex: { earliest: at(6), latest: at(16) },
        }),
      ],
    }),
    person({
      id: 'priya',
      nickname: 'Priya',
      ageBand: 'adult_21_40',
      feasibleModes: ['metro', 'bus'],
      blocks: [
        b({
          id: 'go',
          kind: 'ride',
          start: at(9),
          end: at(9, 45),
          mode: 'car_petrol',
          distanceKm: 14,
        }),
        b({ id: 'work', kind: 'office', start: at(9, 45), end: at(18, 30) }),
        b({
          id: 'back',
          kind: 'ride',
          start: at(18, 30),
          end: at(19, 15),
          mode: 'car_petrol',
          distanceKm: 14,
        }),
      ],
    }),
    person({
      id: 'kabir',
      nickname: 'Kabir',
      ageBand: 'youth_16_20',
      blocks: [
        b({ id: 'school', kind: 'school', start: at(8), end: at(14) }),
        b({
          id: 'football',
          kind: 'sport',
          start: at(17),
          end: at(18, 30),
          flex: { earliest: at(14), latest: at(18, 30) },
        }),
      ],
    }),
  ],
  home: homeOf(18, 250),
};

export const verma: SampleHousehold = {
  id: 's3-lucknow',
  title: 'Mr & Mrs Verma, Lucknow',
  persona: 'Senior citizens',
  place: { name: 'Lucknow', region: 'Uttar Pradesh', latitude: 26.85, longitude: 80.95 },
  members: [
    person({
      id: 'mr',
      nickname: 'Mr Verma',
      ageBand: 'senior_61_70',
      sensitivities: ['heart'],
      blocks: [
        b({
          id: 'walk',
          kind: 'brisk_walk',
          start: at(6),
          end: at(6, 45),
          flex: { earliest: at(6), latest: at(15) },
        }),
      ],
    }),
    person({
      id: 'mrs',
      nickname: 'Mrs Verma',
      ageBand: 'senior_71_plus',
      blocks: [
        b({
          id: 'walk',
          kind: 'brisk_walk',
          start: at(6),
          end: at(6, 45),
          flex: { earliest: at(6), latest: at(15) },
        }),
      ],
    }),
  ],
  home: homeOf(20, 340),
};

export const kumar: SampleHousehold = {
  id: 's6-patna',
  title: 'Kumar family, Patna',
  persona: 'Family with an infant',
  place: { name: 'Patna', region: 'Bihar', latitude: 25.59, longitude: 85.14 },
  members: [
    person({ id: 'baby', nickname: 'Baby', ageBand: 'infant', blocks: [] }),
    person({
      id: 'papa',
      nickname: 'Papa',
      ageBand: 'adult_21_40',
      blocks: [
        b({
          id: 'e1',
          kind: 'errand',
          start: at(10, 30),
          end: at(11),
          mode: 'two_wheeler',
          distanceKm: 4,
        }),
        b({
          id: 'e2',
          kind: 'errand',
          start: at(18),
          end: at(18, 45),
          mode: 'two_wheeler',
          distanceKm: 6,
        }),
      ],
    }),
    person({
      id: 'dadi',
      nickname: 'Dadi',
      ageBand: 'senior_61_70',
      blocks: [
        b({
          id: 'walk',
          kind: 'walk',
          start: at(7),
          end: at(7, 30),
          flex: { earliest: at(7), latest: at(16) },
        }),
      ],
    }),
  ],
  home: homeOf(14, 0, 'open'),
};

export const das: SampleHousehold = {
  ...sharma,
  id: 's7-guwahati',
  title: 'Das family, Guwahati',
  persona: 'Cleaner-air check',
  place: { name: 'Guwahati', region: 'Assam', latitude: 26.14, longitude: 91.74 },
};
