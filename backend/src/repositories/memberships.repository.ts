import { prisma } from '../db/prisma';
import type { Db } from '../db/types';
import { CAMPAIGN_SELECT } from './campaigns.repository';

export function findMaster(campaignId: string, db: Db = prisma) {
  return db.membership.findFirst({ where: { campaignId, role: 'master' } });
}

export function findWithCampaignState(userId: string, campaignId: string, db: Db = prisma) {
  return db.membership.findUnique({
    where: { userId_campaignId: { userId, campaignId } },
    select: { role: true, leftAt: true, campaign: { select: { archivedAt: true } } },
  });
}

export function find(userId: string, campaignId: string, db: Db = prisma) {
  return db.membership.findUnique({ where: { userId_campaignId: { userId, campaignId } } });
}

export function listActiveByUser(userId: string, db: Db = prisma) {
  return db.membership.findMany({
    where: { userId, leftAt: null },
    orderBy: { joinedAt: 'desc' },
    select: { role: true, campaign: { select: CAMPAIGN_SELECT } },
  });
}

export function listActiveByCampaign(campaignId: string, db: Db = prisma) {
  return db.membership.findMany({
    where: { campaignId, leftAt: null },
    orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
    select: { role: true, joinedAt: true, user: { select: { id: true, name: true, avatarUrl: true } } },
  });
}

export function countActivePlayers(campaignId: string, db: Db = prisma) {
  return db.membership.count({ where: { campaignId, role: 'player', leftAt: null } });
}

export async function activateAsPlayer(userId: string, campaignId: string, db: Db = prisma) {
  const joined = await db.membership.upsert({
    where: { userId_campaignId: { userId, campaignId } },
    create: { userId, campaignId, role: 'player' },
    update: { leftAt: null, joinedAt: new Date(), role: 'player' },
    select: { campaign: { select: CAMPAIGN_SELECT } },
  });
  return joined.campaign;
}

export async function deactivatePlayer(userId: string, campaignId: string, db: Db = prisma) {
  const { count } = await db.membership.updateMany({
    where: { userId, campaignId, leftAt: null, role: 'player' },
    data: { leftAt: new Date() },
  });
  return count;
}