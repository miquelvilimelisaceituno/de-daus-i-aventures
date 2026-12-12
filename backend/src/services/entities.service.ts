import { isForeignKeyViolation } from '../db/errors';
import * as entitiesRepository from '../repositories/entities.repository';
import type { EntityRow, EntityScope } from '../repositories/entities.repository';
import type { CreateEntity, EntityFilters, UpdateEntity } from '../schemas/entities.schemas';
import type { CampaignMember } from './campaign-member';
import { makeCrudService, type CrudService, type Policy } from './crud.service';
import { BadRequestError, ForbiddenError, ConflictError } from './errors';

// Lògica del compendi (F3): PNJ, localitzacions i faccions.

export const HAS_APPEARANCES = "Surt al diari: arxiva-la en lloc d'eliminar-la";
export const TYPE_HAS_APPEARANCES = "Surt al diari: no se'n pot canviar el tipus";
export const ONLY_LOCATIONS_ON_MAP = 'Només les localitzacions poden anar al mapa';

const isMaster = (me: CampaignMember) => me.role === 'master';

/**
 * Qui pot fer què amb una entitat (MVP §5.6, CRUD §3.6).
 * - El màster ho veu i ho gestiona tot.
 * - El jugador només veu les revelades; una secreta no existeix (404). No pot escriure (403).
 * - Les arxivades no surten a la llista (només el màster les pot demanar a part), però el
 *   detall sí que es pot obrir: els encontres antics hi continuen enllaçant (HU-35).
 */
export const entityPolicy: Policy<EntityRow, EntityScope> = {
  listScope: (me) => ({ revealedOnly: !isMaster(me), allowArchived: isMaster(me) }),
  canRead: (me, entity) => isMaster(me) || !entity.isSecret,
  canCreate: isMaster,
  canUpdate: isMaster,
  canDelete: isMaster,
};

const crud = makeCrudService(entitiesRepository, entityPolicy);

/**
 * F6 (D59): només una localització té pin. Es mira com quedarà l'entitat després del canvi:
 * un PNJ no pot rebre coordenades, i una localització amb pin no pot canviar de tipus
 * si no se li treu el pin alhora (mapX i mapY a null).
 */
function assertPinOnlyOnLocation(type: EntityRow['type'], hasPin: boolean) {
  if (hasPin && type !== 'location') throw new BadRequestError(ONLY_LOCATIONS_ON_MAP);
}

/**
 * Si dues peticions arriben alhora (per exemple, el màster afegeix l'entitat a un encontre
 * mentre l'elimina en una altra pestanya), la comprovació pot passar i la FK de la BD (D6)
 * aturar l'escriptura: també és un 409, no un 500.
 */
async function onAppearance<T>(message: string, work: () => Promise<T>) {
  try {
    return await work();
  } catch (err) {
    if (isForeignKeyViolation(err)) throw new ConflictError(message);
    throw err;
  }
}

/**
 * Les 5 operacions de makeCrudService, amb les regles de les aparicions al diari (D6, D53).
 * Mateix ordre: existeix (404) → el pots tocar (403) → dades vàlides (400) → estat (409).
 */
export const entitiesService: CrudService<EntityRow, CreateEntity, UpdateEntity, EntityFilters> = {
  ...crud,
  
  async create(me, input) {
    if (!entityPolicy.canCreate(me)) throw new ForbiddenError();
    const data = input();
    assertPinOnlyOnLocation(data.type, data.mapX != null);
    return entitiesRepository.create(me.campaignId, data);
  },

  /** Canviar el tipus d'una entitat que surt al diari trencaria el lloc o els participants (D53). */
  async update(me, id, input) {
    const entity = await crud.get(me, id);
    if (!entityPolicy.canUpdate(me, entity)) throw new ForbiddenError();
    const data = input();
    assertPinOnlyOnLocation(
      data.type ?? entity.type,
      data.mapX !== undefined ? data.mapX !== null : entity.mapX !== null,
    );
    const changesType = data.type !== undefined && data.type !== entity.type;
    if (changesType && (await entitiesRepository.hasAppearances(me.campaignId, id))) {
      throw new ConflictError(TYPE_HAS_APPEARANCES);
    }
    return onAppearance(TYPE_HAS_APPEARANCES, () => entitiesRepository.update(me.campaignId, id, data));
  },

  /** HU-35: amb aparicions no s'elimina (D6); cal arxivar-la. */
  async remove(me, id) {
    const entity = await crud.get(me, id);
    if (!entityPolicy.canDelete(me, entity)) throw new ForbiddenError();
    const removed = await onAppearance(HAS_APPEARANCES, () => entitiesRepository.removeUnlessUsed(me.campaignId, id));
    if (!removed) throw new ConflictError(HAS_APPEARANCES);
  },
};

/** Accions del màster sobre una entitat que ja existeix: revelar-la i arxivar-la o recuperar-la. */
async function change(me: CampaignMember, id: string, data: Parameters<typeof entitiesRepository.update>[2]) {
  const entity = await entitiesService.get(me, id);
  if (!entityPolicy.canUpdate(me, entity)) throw new ForbiddenError();
  return entitiesRepository.update(me.campaignId, id, data);
}

/** HU-32: la revela a tots els jugadors. Per tornar-la a amagar, PATCH amb isSecret: true. */
export const reveal = (me: CampaignMember, id: string) => change(me, id, { isSecret: false });

/** HU-35: surt de les llistes i dels selectors, però no es perd. */
export const archive = (me: CampaignMember, id: string) => change(me, id, { archivedAt: new Date() });
export const unarchive = (me: CampaignMember, id: string) => change(me, id, { archivedAt: null });