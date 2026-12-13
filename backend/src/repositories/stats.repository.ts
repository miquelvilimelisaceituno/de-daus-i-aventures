import { prisma } from '../db/prisma';
import type { Db } from '../db/types';
import type { StatsFilters } from '../schemas/stats.schemas';

// Recomptes per a les estadístiques (F8). Només Prisma: cap regla de negoci.
// Totes les consultes porten campaignId i només compten els encontres jugats (HU-80).

/** Les sessions de l'interval [fromSession, toSession]; sense límits, totes. */
const inRange = (filters: StatsFilters) => ({ number: { gte: filters.fromSession, lte: filters.toSession } });

/** Les sessions de l'interval, per número: l'estat i l'eix de «encontres per sessió». */
export function findSessions(campaignId: string, filters: StatsFilters, db: Db = prisma) {
  return db.session.findMany({
    where: { campaignId, ...inRange(filters) },
    orderBy: { number: 'asc' },
    select: { id: true, number: true, title: true, status: true },
  });
}

/** Encontres jugats de l'interval, comptats per sessió i tipus. */
export function countPlayedBySessionAndType(campaignId: string, filters: StatsFilters, db: Db = prisma) {
  return db.encounter.groupBy({
    by: ['sessionId', 'type'],
    where: { campaignId, status: 'played', session: inRange(filters) },
    _count: { _all: true },
  });
}

/**
 * Encontres jugats de l'interval, comptats per lloc. Amb revealedOnly (el jugador) no hi
 * entren els llocs secrets: ni el seu id surt de la BD (D3). Els arxivats sí que hi entren.
 */
export function countPlayedByLocation(
  campaignId: string,
  filters: StatsFilters,
  revealedOnly: boolean,
  db: Db = prisma,
) {
  return db.encounter.groupBy({
    by: ['locationId'],
    where: {
      campaignId,
      status: 'played',
      session: inRange(filters),
      locationId: { not: null },
      ...(revealedOnly && { location: { isSecret: false } }),
    },
    _count: { _all: true },
  });
}

/** El nom dels llocs comptats. */
export function findNames(campaignId: string, ids: string[], db: Db = prisma) {
  return db.entity.findMany({ where: { campaignId, id: { in: ids } }, select: { id: true, name: true } });
}