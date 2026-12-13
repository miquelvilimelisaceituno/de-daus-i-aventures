import type { EncounterType, SessionStatus } from '../generated/prisma/enums';
import * as statsRepository from '../repositories/stats.repository';
import type { StatsFilters } from '../schemas/stats.schemas';
import type { CampaignMember } from './campaign-member';

// Estadístiques de la campanya (F8): HU-80 i HU-81.
// Només compten els encontres jugats, per a tothom (decisió de l'usuari, 12/12).

export const TOP_LOCATIONS = 5;

const SESSION_STATUSES = ['scheduled', 'played', 'cancelled'] as const satisfies readonly SessionStatus[];
const ENCOUNTER_TYPES = ['combat', 'social', 'exploration', 'discovery'] as const satisfies readonly EncounterType[];

export interface Stats {
  sessionsByStatus: Record<SessionStatus, number>;
  encountersByType: Record<EncounterType, number>;
  encountersBySession: { number: number; title: string; count: number }[];
  topLocations: { id: string; name: string; count: number }[];
}

/** Un objecte amb totes les claus a 0: així les gràfiques sempre tenen les mateixes barres. */
const zeros = <K extends string>(keys: readonly K[]) =>
  Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;

/** Les dades que llegeix el servei, tal com surten dels repositoris. */
export interface StatsRows {
  sessions: { id: string; number: number; title: string; status: SessionStatus }[];
  bySessionAndType: { sessionId: string; type: EncounterType; _count: { _all: number } }[];
  byLocation: { locationId: string | null; _count: { _all: number } }[];
  names: { id: string; name: string }[];
}

/** Munta la resposta a partir dels recomptes. Funció pura: es prova sense BD. */
export function buildStats({ sessions, bySessionAndType, byLocation, names }: StatsRows): Stats {
  const sessionsByStatus = zeros(SESSION_STATUSES);
  for (const session of sessions) sessionsByStatus[session.status] += 1;

  const encountersByType = zeros(ENCOUNTER_TYPES);
  const perSession = new Map<string, number>();
  for (const { sessionId, type, _count } of bySessionAndType) {
    encountersByType[type] += _count._all;
    perSession.set(sessionId, (perSession.get(sessionId) ?? 0) + _count._all);
  }

  const nameOf = new Map(names.map(({ id, name }) => [id, name]));
  const topLocations = byLocation
    .flatMap(({ locationId, _count }) => {
      const name = locationId && nameOf.get(locationId);
      return name ? [{ id: locationId, name, count: _count._all }] : [];
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ca'))
    .slice(0, TOP_LOCATIONS);

  return {
    sessionsByStatus,
    encountersByType,
    encountersBySession: sessions.map(({ id, number, title }) => ({ number, title, count: perSession.get(id) ?? 0 })),
    topLocations,
  };
}

/** GET .../stats: qualsevol membre. El jugador no rep cap lloc secret (D3). */
export async function getStats(me: CampaignMember, filters: StatsFilters): Promise<Stats> {
  const revealedOnly = me.role !== 'master';
  const sessions = await statsRepository.findSessions(me.campaignId, filters);
  const bySessionAndType = await statsRepository.countPlayedBySessionAndType(me.campaignId, filters);
  const byLocation = await statsRepository.countPlayedByLocation(me.campaignId, filters, revealedOnly);
  const ids = byLocation.flatMap(({ locationId }) => (locationId ? [locationId] : []));
  const names = await statsRepository.findNames(me.campaignId, ids);
  return buildStats({ sessions, bySessionAndType, byLocation, names });
}