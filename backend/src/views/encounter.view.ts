import type { EncounterRow } from '../repositories/encounters.repository';
import type { CampaignMember } from '../services/campaign-member';

type EntityRef = EncounterRow['participants'][number]['entity'];

/**
 * Encontre amb el lloc i els participants (HU-21).
 * Per al jugador (CRUD §3.6): el lloc i els participants secrets no hi són, i de la resta no rep isSecret. Els arxivats sí que hi surten: els encontres antics els continuen mostrant (HU-35).
 */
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