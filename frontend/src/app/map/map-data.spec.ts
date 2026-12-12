import { Entity } from '../compendium/entity.model';
import { Encounter, EncounterType } from '../diary/encounter.model';
import {
  MapFilters,
  PinnedLocation,
  pinnedLocations,
  playedByLocation,
  toLatLng,
  toPercent,
  travelledPath,
  unpinnedLocations,
  visiblePins,
} from './map-data';

const SIZE = { width: 1200, height: 600 };

function location(
  id: string,
  pin: [number, number] | null,
  overrides: Partial<Entity> = {},
): Entity {
  return {
    id,
    type: 'location',
    name: id,
    description: null,
    imageUrl: null,
    archivedAt: null,
    mapX: pin?.[0] ?? null,
    mapY: pin?.[1] ?? null,
    ...overrides,
  };
}

const pinned = (id: string, x = 10, y = 20, overrides: Partial<Entity> = {}) =>
  location(id, [x, y], overrides) as PinnedLocation;

function encounter(
  id: string,
  sessionNumber: number,
  position: number,
  locationId: string | null,
  overrides: Partial<Encounter> = {},
): Encounter {
  return {
    id,
    sessionId: `s${sessionNumber}`,
    session: { number: sessionNumber, title: `Sessió ${sessionNumber}` },
    position,
    title: id,
    type: 'combat',
    description: null,
    status: 'played',
    location: locationId
      ? { id: locationId, type: 'location', name: locationId, archivedAt: null }
      : null,
    participants: [],
    ...overrides,
  };
}

describe('toLatLng and toPercent', () => {
  it('places the top-left corner at the top of the image, and the bottom-right at [0, width]', () => {
    expect(toLatLng(0, 0, SIZE)).toEqual([600, 0]);
    expect(toLatLng(100, 100, SIZE)).toEqual([0, 1200]);
    expect(toLatLng(50, 25, SIZE)).toEqual([450, 600]);
  });

  it('goes back from Leaflet coordinates to the same percentage', () => {
    const [lat, lng] = toLatLng(41.5, 52, SIZE);
    expect(toPercent(lat, lng, SIZE)).toEqual({ mapX: 41.5, mapY: 52 });
  });

  it('rounds to two decimals', () => {
    expect(toPercent(300, 100, SIZE)).toEqual({ mapX: 8.33, mapY: 50 });
  });

  it('keeps a click outside the image on the edge (0–100)', () => {
    expect(toPercent(-50, 1500, SIZE)).toEqual({ mapX: 100, mapY: 100 });
    expect(toPercent(700, -10, SIZE)).toEqual({ mapX: 0, mapY: 0 });
  });
});

describe('pinnedLocations and unpinnedLocations', () => {
  const entities: Entity[] = [
    location('Yrrossa', [41.5, 52]),
    location('La Cruïlla Ambre', null),
    location('Vell Port', [5, 5], { archivedAt: '2026-11-20T10:00:00Z' }),
    location('Cau antic', null, { archivedAt: '2026-11-20T10:00:00Z' }),
    { ...location('Guerad', null), type: 'npc' },
    location('Sense camps', null, { mapX: undefined, mapY: undefined }),
  ];

  it('the map shows the active locations with a pin, but not the archived ones', () => {
    expect(pinnedLocations(entities).map((e) => e.name)).toEqual(['Yrrossa']);
  });

  it('the active locations without a pin are listed apart, but not the NPCs or the archived ones', () => {
    expect(unpinnedLocations(entities).map((e) => e.name)).toEqual([
      'La Cruïlla Ambre',
      'Sense camps',
    ]);
  });

  it('a location at 0, 0 has a pin', () => {
    expect(pinnedLocations([location('Cantonada', [0, 0])])).toHaveLength(1);
  });
});

describe('playedByLocation', () => {
  it('groups the played encounters by location, in the order they arrive', () => {
    const byLocation = playedByLocation([
      encounter('a', 1, 1, 'yrrossa'),
      encounter('b', 1, 2, 'cruilla'),
      encounter('c', 2, 1, 'yrrossa'),
    ]);

    expect(byLocation.get('yrrossa')?.map((e) => e.id)).toEqual(['a', 'c']);
    expect(byLocation.get('cruilla')?.map((e) => e.id)).toEqual(['b']);
  });

  it('leaves out the planned encounters and the ones without a location', () => {
    const byLocation = playedByLocation([
      encounter('planificat', 3, 1, 'yrrossa', { status: 'planned' }),
      encounter('sense lloc', 3, 2, null),
    ]);

    expect(byLocation.size).toBe(0);
  });
});

describe('visiblePins (HU-64)', () => {
  const all: MapFilters = {
    types: new Set<EncounterType>(['combat', 'social', 'exploration', 'discovery']),
    withoutEncounters: true,
    revealed: true,
    secret: true,
  };
  const yrrossa = pinned('yrrossa');
  const cruilla = pinned('cruilla');
  const buit = pinned('buit');
  const preso = pinned('preso', 20, 30, { isSecret: true });
  const locations = [yrrossa, cruilla, buit, preso];
  const byLocation = playedByLocation([
    encounter('baralla', 1, 1, 'yrrossa', { type: 'combat' }),
    encounter('xerrada', 1, 2, 'cruilla', { type: 'social' }),
    encounter('fuga', 2, 1, 'preso', { type: 'exploration' }),
  ]);
  const ids = (filters: MapFilters) => visiblePins(locations, byLocation, filters).map((l) => l.id);

  it('with every box ticked, shows every pin', () => {
    expect(ids(all)).toEqual(['yrrossa', 'cruilla', 'buit', 'preso']);
  });

  it('by encounter type: a pin shows if it has an encounter of a ticked type', () => {
    expect(
      ids({ ...all, types: new Set<EncounterType>(['combat']), withoutEncounters: false }),
    ).toEqual(['yrrossa']);
  });

  it('«without encounters» shows the locations that have none', () => {
    expect(ids({ ...all, types: new Set<EncounterType>() })).toEqual(['buit']);
  });

  it('the master can show only the secret or only the revealed locations', () => {
    expect(ids({ ...all, revealed: false })).toEqual(['preso']);
    expect(ids({ ...all, secret: false })).toEqual(['yrrossa', 'cruilla', 'buit']);
  });

  it('for a player (no isSecret), every location counts as revealed', () => {
    const forPlayer = [pinned('yrrossa'), pinned('buit')];
    expect(visiblePins(forPlayer, byLocation, { ...all, secret: false }).map((l) => l.id)).toEqual([
      'yrrossa',
      'buit',
    ]);
  });
});

describe('travelledPath (HU-66)', () => {
  const zemni = pinned('zemni', 30, 70);
  const crida = pinned('crida', 35, 80);
  const yrrossa = pinned('yrrossa', 50, 45);
  const locations = [zemni, crida, yrrossa];
  const path = (encounters: Encounter[]) => travelledPath(encounters, locations).map((l) => l.id);

  it('joins the locations of the played encounters in the order of the chronicle', () => {
    expect(
      path([
        encounter('a', 1, 1, 'zemni'),
        encounter('b', 1, 2, 'crida'),
        encounter('c', 2, 1, 'yrrossa'),
      ]),
    ).toEqual(['zemni', 'crida', 'yrrossa']);
  });

  it('sorts by session number and position, whatever order they arrive in', () => {
    expect(
      path([
        encounter('c', 2, 1, 'yrrossa'),
        encounter('b', 1, 2, 'crida'),
        encounter('a', 1, 1, 'zemni'),
      ]),
    ).toEqual(['zemni', 'crida', 'yrrossa']);
  });

  it('counts two encounters in a row at the same place once, but goes back to a place it left', () => {
    expect(
      path([
        encounter('a', 1, 1, 'zemni'),
        encounter('b', 1, 2, 'zemni'),
        encounter('c', 2, 1, 'crida'),
        encounter('d', 2, 2, 'zemni'),
      ]),
    ).toEqual(['zemni', 'crida', 'zemni']);
  });

  it('skips the encounters without a location, with a location that is not on the map, or planned', () => {
    expect(
      path([
        encounter('a', 1, 1, 'zemni'),
        encounter('sense lloc', 1, 2, null),
        encounter('sense pin', 2, 1, 'cruilla'),
        encounter('planificat', 2, 2, 'yrrossa', { status: 'planned' }),
        encounter('b', 3, 1, 'crida'),
      ]),
    ).toEqual(['zemni', 'crida']);
  });

  it('with no played encounters, there is no path', () => {
    expect(path([])).toEqual([]);
  });

  it('does not change the order of the list it receives', () => {
    const encounters = [encounter('c', 2, 1, 'yrrossa'), encounter('a', 1, 1, 'zemni')];
    travelledPath(encounters, locations);
    expect(encounters.map((e) => e.id)).toEqual(['c', 'a']);
  });
});
