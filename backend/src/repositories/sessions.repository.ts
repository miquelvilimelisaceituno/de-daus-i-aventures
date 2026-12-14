import { prisma } from '../db/prisma';
import type { Db } from '../db/types';
import type { Prisma } from '../generated/prisma/client';
import type { CreateSession, SessionFilters, UpdateSession } from '../schemas/sessions.schemas';

const SESSION_SELECT = {
  id: true,
  number: true,
  title: true,
  summary: true,
  startsAt: true,
  endsAt: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.SessionSelect;

export type SessionRow = Prisma.SessionGetPayload<{ select: typeof SESSION_SELECT }>;

export type SessionScope = Record<string, never>;

export function findMany(campaignId: string, filters: SessionFilters, _scope: SessionScope, db: Db = prisma) {
  return db.session.findMany({
    where: {
      campaignId,
      status: filters.status,
      ...((filters.from || filters.to) && { startsAt: { gte: filters.from, lt: filters.to } }),
    },
    orderBy: { number: 'asc' },
    select: SESSION_SELECT,
  });
}

export function findById(campaignId: string, id: string, db: Db = prisma) {
  return db.session.findUnique({ where: { id_campaignId: { id, campaignId } }, select: SESSION_SELECT });
}

export async function nextNumber(campaignId: string, db: Db = prisma) {
  const { _max } = await db.session.aggregate({ where: { campaignId }, _max: { number: true } });
  return (_max.number ?? 0) + 1;
}

export async function create(campaignId: string, data: CreateSession, db: Db = prisma) {
  const number = data.number ?? (await nextNumber(campaignId, db));
  return db.session.create({ data: { ...data, number, campaignId }, select: SESSION_SELECT });
}

export function update(
  campaignId: string,
  id: string,
  data: UpdateSession | { status: 'cancelled' },
  db: Db = prisma,
) {
  return db.session.update({ where: { id_campaignId: { id, campaignId } }, data, select: SESSION_SELECT });
}

export async function remove(campaignId: string, id: string, db: Db = prisma) {
  await db.session.delete({ where: { id_campaignId: { id, campaignId } } });
}

export async function removeUnlessPlayed(campaignId: string, id: string, db: Db = prisma) {
  const { count } = await db.session.deleteMany({
    where: { id, campaignId, encounters: { none: { status: 'played' } } },
  });
  return count === 1;
}