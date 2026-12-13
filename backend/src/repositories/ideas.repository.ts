import { prisma } from '../db/prisma';
import type { Db } from '../db/types';

// Lectura de la història per a les idees de la IA (F7, HU-71). Només Prisma: cap regla de negoci.
// Només el màster arriba aquí, així que també es llegeixen els secrets.

const encounterSelect = {
  title: true,
  type: true,
  description: true,
  location: { select: { name: true } },
  participants: { select: { entity: { select: { name: true } } } },
} as const;

/** El nom de la campanya (va a la capçalera del prompt). */
export function findCampaignName(campaignId: string, db: Db = prisma) {
  return db.campaign.findUniqueOrThrow({ where: { id: campaignId }, select: { name: true } });
}

/** Les sessions jugades, per número, amb els seus encontres jugats en ordre. */
export function findPlayedSessions(campaignId: string, db: Db = prisma) {
  return db.session.findMany({
    where: { campaignId, status: 'played' },
    orderBy: { number: 'asc' },
    select: {
      number: true,
      title: true,
      summary: true,
      encounters: { where: { status: 'played' }, orderBy: { position: 'asc' }, select: encounterSelect },
    },
  });
}

/**
 * La propera sessió: la programada que comença abans, encara que ja hagi passat l'hora
 * (com a l'inici de la campanya). Amb els seus encontres planificats.
 */
export function findNextSession(campaignId: string, db: Db = prisma) {
  return db.session.findFirst({
    where: { campaignId, status: 'scheduled' },
    orderBy: [{ startsAt: 'asc' }, { number: 'asc' }],
    select: {
      number: true,
      title: true,
      startsAt: true,
      encounters: { where: { status: 'planned' }, orderBy: { position: 'asc' }, select: encounterSelect },
    },
  });
}

/** El compendi sense les entitats arxivades, per tipus i nom. També les secretes. */
export function findEntities(campaignId: string, db: Db = prisma) {
  return db.entity.findMany({
    where: { campaignId, archivedAt: null },
    orderBy: [{ type: 'asc' }, { searchName: 'asc' }],
    select: { id: true, type: true, name: true, description: true, isSecret: true },
  });
}