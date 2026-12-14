import { Entity } from '../compendium/entity.model';
import { Encounter, EncounterType } from '../diary/encounter.model';

export interface ImageSize {
  width: number;
  height: number;
}

export type PinnedLocation = Entity & { mapX: number; mapY: number };

export function toLatLng(x: number, y: number, size: ImageSize): [number, number] {
  return [(size.height * (100 - y)) / 100, (size.width * x) / 100];
}

export function toPercent(lat: number, lng: number, size: ImageSize): { mapX: number; mapY: number } {
  const percent = (value: number) => Math.round(Math.min(100, Math.max(0, value)) * 100) / 100;
  return { mapX: percent((lng / size.width) * 100), mapY: percent(100 - (lat / size.height) * 100) };
}

const isActiveLocation = (entity: Entity) => entity.type === 'location' && entity.archivedAt === null;
const hasPin = (entity: Entity): entity is PinnedLocation => entity.mapX != null && entity.mapY != null;

export function pinnedLocations(entities: Entity[]): PinnedLocation[] {
  return entities.filter((entity): entity is PinnedLocation => isActiveLocation(entity) && hasPin(entity));
}

export function unpinnedLocations(entities: Entity[]): Entity[] {
  return entities.filter((entity) => isActiveLocation(entity) && !hasPin(entity));
}

export function playedByLocation(encounters: Encounter[]): Map<string, Encounter[]> {
  const byLocation = new Map<string, Encounter[]>();
  for (const encounter of encounters) {
    if (encounter.status !== 'played' || !encounter.location) continue;
    const list = byLocation.get(encounter.location.id) ?? [];
    list.push(encounter);
    byLocation.set(encounter.location.id, list);
  }
  return byLocation;
}

export interface MapFilters {
  types: ReadonlySet<EncounterType>;
  withoutEncounters: boolean;
  revealed: boolean;
  secret: boolean;
}

export function visiblePins(
  locations: PinnedLocation[],
  byLocation: Map<string, Encounter[]>,
  filters: MapFilters,
): PinnedLocation[] {
  return locations.filter((location) => {
    if (!(location.isSecret ? filters.secret : filters.revealed)) return false;
    const encounters = byLocation.get(location.id) ?? [];
    if (encounters.length === 0) return filters.withoutEncounters;
    return encounters.some((encounter) => filters.types.has(encounter.type));
  });
}

export function travelledPath(encounters: Encounter[], locations: PinnedLocation[]): PinnedLocation[] {
  const byId = new Map(locations.map((location) => [location.id, location]));
  const ordered = encounters
    .filter((encounter) => encounter.status === 'played')
    .sort((a, b) => a.session.number - b.session.number || a.position - b.position);

  const path: PinnedLocation[] = [];
  for (const encounter of ordered) {
    const location = encounter.location ? byId.get(encounter.location.id) : undefined;
    if (location && path.at(-1)?.id !== location.id) path.push(location);
  }
  return path;
}