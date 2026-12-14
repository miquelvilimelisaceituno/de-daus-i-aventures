import { prisma } from '../db/prisma';
import type { Db } from '../db/types';
import type { Prisma } from '../generated/prisma/client';
import type { CreateEncounter, EncounterFilters, UpdateEncounter } from '../schemas/encounters.schemas';

const ENTITY_REF = { id: true, type: true, name: true, isSecret: true, archivedAt: true } as const;

const ENCOUNTER_SELECT = {
  id: true,
  sessionId: true,
  position: true,
  title: true,
  type: true,
  description: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  session: { select: { number: true, title: true } },
  location: { select: ENTITY_REF },
  participants: {
    select: { entity: { select: ENTITY_REF } },
    orderBy: { entity: { searchName: 'asc' } },
  },
} as const satisfies Prisma.EncounterSelect;

export type EncounterRow = Prisma.EncounterGetPayload<{ select: typeof ENCOUNTER_SELECT }>;

export interface EncounterScope {
  playedOnly: boolean;
  revealedOnly: boolean;
}

const asParticipants = (ids: string[]) => ids.map((entityId) => ({ entityId }));

export function findMany(campaignId: string, filters: EncounterFilters, scope: EncounterScope, db: Db = prisma) {
  const revealed = scope.revealedOnly ? { isSecret: false } : {};
  return db.encounter.findMany({
    where: {
      campaignId,
      sessionId: filters.sessionId,
      type: filters.type,
      status: scope.playedOnly ? 'played' : filters.status,
      ...(filters.locationId && { locationId: filters.locationId, location: revealed }),
      ...(filters.participantId && {
        participants: { some: { entityId: filters.participantId, entity: revealed } },
      }),
    },
    orderBy: [{ session: { number: 'asc' } }, { position: 'asc' }, { id: 'asc' }],
    select: ENCOUNTER_SELECT,
  });
}

export function findById(campaignId: string, id: string, db: Db = prisma) {
  return db.encounter.findUnique({ where: { id_campaignId: { id, campaignId } }, select: ENCOUNTER_SELECT });
}

export async function nextPosition(campaignId: string, sessionId: string, db: Db = prisma) {
  const { _max } = await db.encounter.aggregate({ where: { campaignId, sessionId }, _max: { position: true } });
  return (_max.position ?? 0) + 1;
}

export async function create(campaignId: string, data: CreateEncounter, db: Db = prisma) {
  const { participantIds = [], ...fields } = data;
  const position = await nextPosition(campaignId, fields.sessionId, db);
  return db.encounter.create({
    data: {
      ...fields,
      campaignId,
      position,
      participants: { create: asParticipants(participantIds) },
    },
    select: ENCOUNTER_SELECT,
  });
}

export function update(
  campaignId: string,
  id: string,
  data: UpdateEncounter & { position?: number },
  db: Db = prisma,
) {
  const { participantIds, ...fields } = data;
  return db.encounter.update({
    where: { id_campaignId: { id, campaignId } },
    data: {
      ...fields,
      ...(participantIds && {
        participants: { deleteMany: {}, create: asParticipants(participantIds) },
      }),
    },
    select: ENCOUNTER_SELECT,
  });
}

export async function remove(campaignId: string, id: string, db: Db = prisma) {
  await db.encounter.delete({ where: { id_campaignId: { id, campaignId } } });
}

export async function idsOfSession(campaignId: string, sessionId: string, db: Db = prisma) {
  const rows = await db.encounter.findMany({ where: { campaignId, sessionId }, select: { id: true } });
  return rows.map((row) => row.id);
}

export async function setPositions(campaignId: string, ids: string[], db: Db = prisma) {
  for (const [index, id] of ids.entries()) {
    await db.encounter.update({ where: { id_campaignId: { id, campaignId } }, data: { position: index + 1 } });
  }
}

export function findAppearances(campaignId: string, entityId: string, scope: EncounterScope, db: Db = prisma) {
  return db.encounter.findMany({
    where: {
      campaignId,
      ...(scope.playedOnly && { status: 'played' }),
      OR: [{ locationId: entityId }, { participants: { some: { entityId } } }],
    },
    orderBy: [{ session: { number: 'asc' } }, { position: 'asc' }, { id: 'asc' }],
    select: ENCOUNTER_SELECT,
  });
}