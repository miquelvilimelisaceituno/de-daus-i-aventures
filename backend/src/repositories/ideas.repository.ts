import { prisma } from '../db/prisma';
import type { Db } from '../db/types';

const encounterSelect = {
  title: true,
  type: true,
  description: true,
  location: { select: { name: true } },
  participants: { select: { entity: { select: { name: true } } } },
} as const;

export function findCampaignName(campaignId: string, db: Db = prisma) {
  return db.campaign.findUniqueOrThrow({ where: { id: campaignId }, select: { name: true } });
}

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

export function findEntities(campaignId: string, db: Db = prisma) {
  return db.entity.findMany({
    where: { campaignId, archivedAt: null },
    orderBy: [{ type: 'asc' }, { searchName: 'asc' }],
    select: { id: true, type: true, name: true, description: true, isSecret: true },
  });
}