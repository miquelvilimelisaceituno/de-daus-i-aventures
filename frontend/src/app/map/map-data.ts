import { Entity } from '../compendium/entity.model';
import { Encounter, EncounterType } from '../diary/encounter.model';

// Funcions pures del mapa (F6, D59): sense Leaflet ni Angular, perquè es puguin provar soles.
//
// L'API desa la posició en percentatge de la imatge (0–100, des de dalt a l'esquerra, D55).
// Leaflet amb CRS.Simple treballa en unitats de la imatge: [y, x] amb la y cap amunt.
// La imatge ocupa [[0, 0], [alçada, amplada]] en píxels, per no deformar-la.

/** Mida natural de la imatge del mapa, en píxels. */
export interface ImageSize {
  width: number;
  height: number;
}

/** Una localització que és al mapa (té x i y). */
export type PinnedLocation = Entity & { mapX: number; mapY: number };

/** Percentatge (x, y) → coordenades de Leaflet [lat, lng] dins de la imatge. */
export function toLatLng(x: number, y: number, size: ImageSize): [number, number] {
  return [(size.height * (100 - y)) / 100, (size.width * x) / 100];
}

/**
 * Coordenades de Leaflet → percentatge, per al PATCH. Un clic o un pin arrossegat fora de la imatge
 * es queda a la vora (l'API rebutja < 0 i > 100). Dos decimals n'hi ha prou: a 1200 px, és més precís
 * que un píxel.
 */
export function toPercent(lat: number, lng: number, size: ImageSize): { mapX: number; mapY: number } {
  const percent = (value: number) => Math.round(Math.min(100, Math.max(0, value)) * 100) / 100;
  return { mapX: percent((lng / size.width) * 100), mapY: percent(100 - (lat / size.height) * 100) };
}

const isActiveLocation = (entity: Entity) => entity.type === 'location' && entity.archivedAt === null;
const hasPin = (entity: Entity): entity is PinnedLocation => entity.mapX != null && entity.mapY != null;

/** Les localitzacions que surten al mapa: no arxivades i amb posició (HU-60). */
export function pinnedLocations(entities: Entity[]): PinnedLocation[] {
  return entities.filter((entity): entity is PinnedLocation => isActiveLocation(entity) && hasPin(entity));
}

/** Les localitzacions que encara no són al mapa: el màster les hi pot posar (HU-62). */
export function unpinnedLocations(entities: Entity[]): Entity[] {
  return entities.filter((entity) => isActiveLocation(entity) && !hasPin(entity));
}

/**
 * Els encontres jugats de cada lloc, en l'ordre en què arriben (el de la crònica). El jugador
 * només rep els jugats, però el màster també rep els planificats si no els filtra l'API.
 */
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

/** Els filtres del mapa (HU-64). revealed i secret només els fa servir el màster. */
export interface MapFilters {
  types: ReadonlySet<EncounterType>;
  withoutEncounters: boolean;
  revealed: boolean;
  secret: boolean;
}

/**
 * Els pins que es veuen amb aquests filtres (HU-64). Un lloc surt si té algun encontre jugat
 * d'un tipus marcat, o si no en té cap i «sense encontres» està marcada. Al jugador no li arriba
 * isSecret (només rep llocs revelats), així que per a ell tots compten com a revelats.
 */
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

/**
 * El camí recorregut (HU-66): els llocs dels encontres jugats en l'ordre de la crònica (número de
 * sessió i posició). Se salten els encontres sense lloc o amb un lloc que no és al mapa, i dos
 * encontres seguits al mateix lloc compten una vegada. Al jugador no li arriben els llocs secrets
 * dels encontres, així que el camí els salta sense revelar-los.
 */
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