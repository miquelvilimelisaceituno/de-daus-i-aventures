import { inTransaction } from '../db/transaction';
import * as encountersRepository from '../repositories/encounters.repository';
import type { EncounterRow, EncounterScope } from '../repositories/encounters.repository';
import * as entitiesRepository from '../repositories/entities.repository';
import * as sessionsRepository from '../repositories/sessions.repository';
import type { CreateEncounter, EncounterFilters, UpdateEncounter } from '../schemas/encounters.schemas';
import type { CampaignMember } from './campaign-member';
import { makeCrudService, type CrudService, type Policy } from './crud.service';
import { entitiesService } from './entities.service';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from './errors';

// Lògica dels encontres (F2): HU-21, HU-22, HU-24 i moure'ls d'una sessió cancel·lada (HU-25).

export const SESSION_NOT_FOUND = 'La sessió no existeix';
export const SESSION_CANCELLED = 'La sessió està cancel·lada: tria una altra sessió';
export const INVALID_LOCATION = 'El lloc ha de ser una localització de la campanya, no arxivada';
export const INVALID_PARTICIPANTS = 'Els participants han de ser PNJ o faccions de la campanya, no arxivats';
export const INVALID_ORDER = "L'ordre ha d'incloure tots els encontres de la sessió, una sola vegada";

const isMaster = (me: CampaignMember) => me.role === 'master';

/**
 * Qui pot fer què amb un encontre (MVP §5.5, CRUD §3.6).
 * - El màster ho veu i ho gestiona tot.
 * - El jugador només veu els jugats; un de planificat no existeix (404), tampoc als filtres.
 */
export const encounterPolicy: Policy<EncounterRow, EncounterScope> = {
  listScope: (me) => ({ playedOnly: !isMaster(me), revealedOnly: !isMaster(me) }),
  canRead: (me, encounter) => isMaster(me) || encounter.status === 'played',
  canCreate: isMaster,
  canUpdate: isMaster,
  canDelete: isMaster,
};

const crud = makeCrudService(encountersRepository, encounterPolicy);

type References = Pick<UpdateEncounter, 'sessionId' | 'locationId' | 'participantIds'>;

/**
 * Comprova la sessió, el lloc i els participants abans d'escriure, per donar un 400 clar
 * (la BD també ho impedeix amb les FK compostes, D30, però amb un 500).
 * Amb `current` (editar), el que l'encontre ja tenia es pot conservar encara que ara estigui
 * arxivat (HU-35): només es comprova el que canvia. Ordre: 400 → 409.
 */
async function checkReferences(me: CampaignMember, data: References, current?: EncounterRow) {
  const { campaignId } = me;

  const movesSession = data.sessionId !== undefined && data.sessionId !== current?.sessionId;
  const session = movesSession ? await sessionsRepository.findById(campaignId, data.sessionId!) : undefined;
  if (session === null) throw new BadRequestError(SESSION_NOT_FOUND);

  if (data.locationId && data.locationId !== current?.location?.id) {
    const [location] = await entitiesRepository.findByIds(campaignId, [data.locationId]);
    if (!location || location.type !== 'location' || location.archivedAt) {
      throw new BadRequestError(INVALID_LOCATION);
    }
  }

  if (data.participantIds) {
    const kept = new Set(current?.participants.map((p) => p.entity.id));
    const added = data.participantIds.filter((id) => !kept.has(id));
    if (added.length > 0) {
      const found = await entitiesRepository.findByIds(campaignId, added);
      const valid = found.length === added.length && found.every((e) => e.type !== 'location' && !e.archivedAt);
      if (!valid) throw new BadRequestError(INVALID_PARTICIPANTS);
    }
  }

  // Decisió A: a una sessió cancel·lada no s'hi afegeix res; només se'n poden treure encontres.
  if (session?.status === 'cancelled') throw new ConflictError(SESSION_CANCELLED);
  return movesSession;
}

/**
 * Les 5 operacions de makeCrudService, amb les regles pròpies dels encontres.
 * Mateix ordre: existeix (404) → el pots tocar (403) → dades vàlides (400) → estat (409).
 */
export const encountersService: CrudService<EncounterRow, CreateEncounter, UpdateEncounter, EncounterFilters> = {
  ...crud,

  async create(me, input) {
    if (!encounterPolicy.canCreate(me)) throw new ForbiddenError();
    const data = input();
    await checkReferences(me, data);
    return encountersRepository.create(me.campaignId, data);
  },

  async update(me, id, input) {
    const encounter = await crud.get(me, id);
    if (!encounterPolicy.canUpdate(me, encounter)) throw new ForbiddenError();
    const data = input();
    const moved = await checkReferences(me, data, encounter);
    // Mogut a una altra sessió: hi entra l'últim.
    const position = moved ? await encountersRepository.nextPosition(me.campaignId, data.sessionId!) : undefined;
    return encountersRepository.update(me.campaignId, id, { ...data, position });
  },
};

/**
 * PATCH .../sessions/:id/encounters/order: posa els encontres de la sessió en l'ordre dels ids.
 * Han de ser exactament els de la sessió; si no, 400. Tot dins d'una transacció.
 */
export async function reorder(me: CampaignMember, sessionId: string, input: () => string[]) {
  const session = await sessionsRepository.findById(me.campaignId, sessionId);
  if (!session) throw new NotFoundError();
  if (!isMaster(me)) throw new ForbiddenError();
  const ids = input();

  return inTransaction(async (tx) => {
    const current = new Set(await encountersRepository.idsOfSession(me.campaignId, sessionId, tx));
    const same = ids.length === current.size && new Set(ids).size === ids.length && ids.every((id) => current.has(id));
    if (!same) throw new BadRequestError(INVALID_ORDER);
    await encountersRepository.setPositions(me.campaignId, ids, tx);
    return encountersRepository.findMany(me.campaignId, { sessionId }, encounterPolicy.listScope(me), tx);
  });
}

/**
 * GET .../entities/:id/appearances (HU-34). Primer l'entitat: una secreta no existeix per al
 * jugador (404). Després, els encontres amb la mateixa visibilitat que la llista: el jugador
 * només veu els jugats.
 */
export async function appearances(me: CampaignMember, entityId: string) {
  await entitiesService.get(me, entityId);
  return encountersRepository.findAppearances(me.campaignId, entityId, encounterPolicy.listScope(me));
}