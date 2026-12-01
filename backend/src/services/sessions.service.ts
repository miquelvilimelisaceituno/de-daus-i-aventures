import { isUniqueViolation } from '../db/errors';
import * as sessionsRepository from '../repositories/sessions.repository';
import type { SessionRow, SessionScope } from '../repositories/sessions.repository';
import type { CreateSession, SessionFilters, UpdateSession } from '../schemas/sessions.schemas';
import type { CampaignMember } from './campaign-member';
import { makeCrudService, type CrudService, type Policy } from './crud.service';
import { BadRequestError, ConflictError, ForbiddenError } from './errors';

// Lògica de les sessions (F2): HU-20, HU-23 i HU-25. El calendari (F5) farà servir les mateixes rutes.

export const DUPLICATE_NUMBER = 'Ja hi ha una sessió amb aquest número';
export const ENDS_BEFORE_STARTS = "L'hora de fi ha de ser posterior a la d'inici";
export const HAS_PLAYED_ENCOUNTERS = 'Té encontres jugats: cancel·la-la en lloc d\'eliminar-la';
export const ONLY_SCHEDULED_CAN_BE_CANCELLED = 'Només es pot cancel·lar una sessió programada';

const isMaster = (me: CampaignMember) => me.role === 'master';

/** Tots els membres veuen totes les sessions; només el màster les gestiona (CRUD §4). */
export const sessionPolicy: Policy<SessionRow, SessionScope> = {
  listScope: () => ({}),
  canRead: () => true,
  canCreate: isMaster,
  canUpdate: isMaster,
  canDelete: isMaster,
};

const crud = makeCrudService(sessionsRepository, sessionPolicy);

/** Un número repetit a la mateixa campanya (UNIQUE (campaign_id, number)) → 409. */
async function withUniqueNumber(work: () => Promise<SessionRow>) {
  try {
    return await work();
  } catch (err) {
    if (isUniqueViolation(err)) throw new ConflictError(DUPLICATE_NUMBER);
    throw err;
  }
}

/** L'hora de fi, amb el que arriba o el que ja hi havia, ha de ser posterior a la d'inici. */
function checkDates(session: SessionRow, data: UpdateSession) {
  const startsAt = data.startsAt ?? session.startsAt;
  const endsAt = data.endsAt === undefined ? session.endsAt : data.endsAt;
  if (endsAt && endsAt <= startsAt) throw new BadRequestError(ENDS_BEFORE_STARTS);
  return data;
}

/**
 * Les 5 operacions de makeCrudService, amb les regles pròpies de les sessions.
 * Mateix ordre: existeix (404) → el pots tocar (403) → dades vàlides (400) → estat (409).
 */
export const sessionsService: CrudService<SessionRow, CreateSession, UpdateSession, SessionFilters> = {
  ...crud,

  create: (me, input) => withUniqueNumber(() => crud.create(me, input)),

  async update(me, id, input) {
    const session = await crud.get(me, id);
    if (!sessionPolicy.canUpdate(me, session)) throw new ForbiddenError();
    const data = checkDates(session, input());
    return withUniqueNumber(() => sessionsRepository.update(me.campaignId, id, data));
  },

  /** HU-25: amb encontres jugats no s'elimina (D6); cal cancel·lar-la. */
  async remove(me, id) {
    const session = await crud.get(me, id);
    if (!sessionPolicy.canDelete(me, session)) throw new ForbiddenError();
    const removed = await sessionsRepository.removeUnlessPlayed(me.campaignId, id);
    if (!removed) throw new ConflictError(HAS_PLAYED_ENCOUNTERS);
  },
};

/**
 * HU-25: cancel·lar no esborra res. Els encontres planificats es poden moure a una altra
 * sessió canviant-ne el sessionId (PATCH de l'encontre).
 */
export async function cancel(me: CampaignMember, id: string) {
  const session = await crud.get(me, id);
  if (!sessionPolicy.canUpdate(me, session)) throw new ForbiddenError();
  if (session.status !== 'scheduled') throw new ConflictError(ONLY_SCHEDULED_CAN_BE_CANCELLED);
  return sessionsRepository.update(me.campaignId, id, { status: 'cancelled' });
}