import { isForeignKeyViolation } from '../db/errors';
import * as entitiesRepository from '../repositories/entities.repository';
import type { EntityRow, EntityScope } from '../repositories/entities.repository';
import type { CreateEntity, EntityFilters, UpdateEntity } from '../schemas/entities.schemas';
import type { CampaignMember } from './campaign-member';
import { makeCrudService, type CrudService, type Policy } from './crud.service';
import { BadRequestError, ForbiddenError, ConflictError } from './errors';

export const HAS_APPEARANCES = "Surt al diari: arxiva-la en lloc d'eliminar-la";
export const TYPE_HAS_APPEARANCES = "Surt al diari: no se'n pot canviar el tipus";
export const ONLY_LOCATIONS_ON_MAP = 'Només les localitzacions poden anar al mapa';

const isMaster = (me: CampaignMember) => me.role === 'master';

export const entityPolicy: Policy<EntityRow, EntityScope> = {
  listScope: (me) => ({ revealedOnly: !isMaster(me), allowArchived: isMaster(me) }),
  canRead: (me, entity) => isMaster(me) || !entity.isSecret,
  canCreate: isMaster,
  canUpdate: isMaster,
  canDelete: isMaster,
};

const crud = makeCrudService(entitiesRepository, entityPolicy);

function assertPinOnlyOnLocation(type: EntityRow['type'], hasPin: boolean) {
  if (hasPin && type !== 'location') throw new BadRequestError(ONLY_LOCATIONS_ON_MAP);
}

async function onAppearance<T>(message: string, work: () => Promise<T>) {
  try {
    return await work();
  } catch (err) {
    if (isForeignKeyViolation(err)) throw new ConflictError(message);
    throw err;
  }
}

export const entitiesService: CrudService<EntityRow, CreateEntity, UpdateEntity, EntityFilters> = {
  ...crud,
  
  async create(me, input) {
    if (!entityPolicy.canCreate(me)) throw new ForbiddenError();
    const data = input();
    assertPinOnlyOnLocation(data.type, data.mapX != null);
    return entitiesRepository.create(me.campaignId, data);
  },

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

  async remove(me, id) {
    const entity = await crud.get(me, id);
    if (!entityPolicy.canDelete(me, entity)) throw new ForbiddenError();
    const removed = await onAppearance(HAS_APPEARANCES, () => entitiesRepository.removeUnlessUsed(me.campaignId, id));
    if (!removed) throw new ConflictError(HAS_APPEARANCES);
  },
};

async function change(me: CampaignMember, id: string, data: Parameters<typeof entitiesRepository.update>[2]) {
  const entity = await entitiesService.get(me, id);
  if (!entityPolicy.canUpdate(me, entity)) throw new ForbiddenError();
  return entitiesRepository.update(me.campaignId, id, data);
}

export const reveal = (me: CampaignMember, id: string) => change(me, id, { isSecret: false });

export const archive = (me: CampaignMember, id: string) => change(me, id, { archivedAt: new Date() });
export const unarchive = (me: CampaignMember, id: string) => change(me, id, { archivedAt: null });