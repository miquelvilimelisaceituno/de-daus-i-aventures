import { prisma } from '../db/prisma';
import type { Db } from '../db/types';
import type { Prisma } from '../generated/prisma/client';
import type { CreateSession, SessionFilters, UpdateSession } from '../schemas/sessions.schemas';

// Accés a la taula sessions. Només Prisma: cap regla de negoci.
// Totes les consultes porten campaignId: una sessió d'una altra campanya no existeix.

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

/** Les sessions no tenen res d'ocult: tots els membres les veuen totes. */
export type SessionScope = Record<string, never>;

/** La crònica, en ordre de número (HU-23). from i to: les que comencen dins de l'interval [from, to). */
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

/** El número que es proposa per a una sessió nova: l'últim + 1 (HU-20). */
export async function nextNumber(campaignId: string, db: Db = prisma) {
  const { _max } = await db.session.aggregate({ where: { campaignId }, _max: { number: true } });
  return (_max.number ?? 0) + 1;
}

/** Sense número, posa el següent (com search_name a les entitats: el completa el repositori). */
export async function create(campaignId: string, data: CreateSession, db: Db = prisma) {
  const number = data.number ?? (await nextNumber(campaignId, db));
  return db.session.create({ data: { ...data, number, campaignId }, select: SESSION_SELECT });
}

/** També per cancel·lar: és un canvi d'estat. */
export function update(
  campaignId: string,
  id: string,
  data: UpdateSession | { status: 'cancelled' },
  db: Db = prisma,
) {
  return db.session.update({ where: { id_campaignId: { id, campaignId } }, data, select: SESSION_SELECT });
}

/** L'exigeix CrudRepository. Les sessions s'eliminen amb removeUnlessPlayed (HU-25). */
export async function remove(campaignId: string, id: string, db: Db = prisma) {
  await db.session.delete({ where: { id_campaignId: { id, campaignId } } });
}

/**
 * Elimina la sessió només si no té cap encontre jugat, en una sola consulta: entre la comprovació
 * i l'esborrat no hi pot entrar res. Els encontres planificats cauen en cascada (FK).
 * Retorna false si no s'ha esborrat.
 */
export async function removeUnlessPlayed(campaignId: string, id: string, db: Db = prisma) {
  const { count } = await db.session.deleteMany({
    where: { id, campaignId, encounters: { none: { status: 'played' } } },
  });
  return count === 1;
}