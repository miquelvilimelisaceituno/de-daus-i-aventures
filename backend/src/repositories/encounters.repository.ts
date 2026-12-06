import { prisma } from '../db/prisma';
import type { Db } from '../db/types';
import type { Prisma } from '../generated/prisma/client';
import type { CreateEncounter, EncounterFilters, UpdateEncounter } from '../schemas/encounters.schemas';

// Accés a les taules encounters i encounter_entities. Només Prisma: cap regla de negoci.
// Totes les consultes porten campaignId: un encontre d'una altra campanya no existeix.

/** El que cal d'una entitat dins d'un encontre. isSecret el fa servir la vista per amagar-la. */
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
  // Per a la llista de /encontres: de quina sessió és sense una altra petició.
  session: { select: { number: true, title: true } },
  // No es selecciona locationId: el d'una secreta no ha d'arribar al jugador.
  location: { select: ENTITY_REF },
  participants: {
    select: { entity: { select: ENTITY_REF } },
    orderBy: { entity: { searchName: 'asc' } },
  },
} as const satisfies Prisma.EncounterSelect;

export type EncounterRow = Prisma.EncounterGetPayload<{ select: typeof ENCOUNTER_SELECT }>;

/** Què ha d'amagar la llista a qui la demana (ho decideix la policy). */
export interface EncounterScope {
  /** El jugador només veu els jugats (D3). */
  playedOnly: boolean;
  /** El jugador no pot filtrar per una entitat secreta: revelaria on surt. */
  revealedOnly: boolean;
}

/**
 * Files de encounter_entities. El campaign_id no s'hi posa: Prisma el pren de l'encontre,
 * perquè forma part de la FK composta (encounter_id, campaign_id).
 */
const asParticipants = (ids: string[]) => ids.map((entityId) => ({ entityId }));

/** La crònica d'encontres: per número de sessió i, dins de cada sessió, per posició (HU-24). */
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

/** La posició d'un encontre nou o mogut a la sessió: l'últim + 1. */
export async function nextPosition(campaignId: string, sessionId: string, db: Db = prisma) {
  const { _max } = await db.encounter.aggregate({ where: { campaignId, sessionId }, _max: { position: true } });
  return (_max.position ?? 0) + 1;
}

/** Posa la posició (l'última de la sessió) i els participants. Tot en una sola escriptura. */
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

/**
 * Si arriba participantIds, substitueix tots els participants. Prisma fa les escriptures
 * imbricades dins d'una transacció: o es desa tot o res.
 */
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

/** Els ids dels encontres d'una sessió, per comprovar un ordre nou. */
export async function idsOfSession(campaignId: string, sessionId: string, db: Db = prisma) {
  const rows = await db.encounter.findMany({ where: { campaignId, sessionId }, select: { id: true } });
  return rows.map((row) => row.id);
}

/** Posicions 1, 2, 3… en l'ordre dels ids. Cal cridar-la dins d'una transacció. */
export async function setPositions(campaignId: string, ids: string[], db: Db = prisma) {
  for (const [index, id] of ids.entries()) {
    await db.encounter.update({ where: { id_campaignId: { id, campaignId } }, data: { position: index + 1 } });
  }
}


/**
 * Aparicions d'una entitat al diari (HU-34): els encontres on és el lloc o un participant, en l'ordre de la crònica. Per al jugador, només els jugats.
 */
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