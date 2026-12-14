import type { EncounterRow } from '../repositories/encounters.repository';
import type { CampaignMember } from '../services/campaign-member';

type EntityRef = EncounterRow['participants'][number]['entity'];

export function toEncounterView(me: CampaignMember, encounter: EncounterRow) {
  const isMaster = me.role === 'master';
  const visible = (entity: EntityRef) => isMaster || !entity.isSecret;
  const show = ({ isSecret, ...entity }: EntityRef) => (isMaster ? { ...entity, isSecret } : entity);

  const { location, participants, ...fields } = encounter;
  return {
    ...fields,
    location: location && visible(location) ? show(location) : null,
    participants: participants.map((p) => p.entity).filter(visible).map(show),
  };
}