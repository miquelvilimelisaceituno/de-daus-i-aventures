import { prisma } from '../db/prisma';
import type { Db } from '../db/types';
import type { StatsFilters } from '../schemas/stats.schemas';

const inRange = (filters: StatsFilters) => ({ number: { gte: filters.fromSession, lte: filters.toSession } });

export function findSessions(campaignId: string, filters: StatsFilters, db: Db = prisma) {
  return db.session.findMany({
    where: { campaignId, ...inRange(filters) },
    orderBy: { number: 'asc' },
    select: { id: true, number: true, title: true, status: true },
  });
}

export function countPlayedBySessionAndType(campaignId: string, filters: StatsFilters, db: Db = prisma) {
  return db.encounter.groupBy({
    by: ['sessionId', 'type'],
    where: { campaignId, status: 'played', session: inRange(filters) },
    _count: { _all: true },
  });
}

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

export function findNames(campaignId: string, ids: string[], db: Db = prisma) {
  return db.entity.findMany({ where: { campaignId, id: { in: ids } }, select: { id: true, name: true } });
}