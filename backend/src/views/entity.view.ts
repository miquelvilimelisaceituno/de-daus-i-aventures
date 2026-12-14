import type { CampaignMember } from '../services/campaign-member';
import type { EntityRow } from '../repositories/entities.repository';

export function toEntityView(me: CampaignMember, entity: EntityRow) {
  if (me.role === 'master') return entity;
  const { isSecret: _secret, ...visible } = entity;
  return visible;
}