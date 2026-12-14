import type { SessionRow } from '../repositories/sessions.repository';
import type { CampaignMember } from '../services/campaign-member';

export function toSessionView(_me: CampaignMember, session: SessionRow) {
  return session;
}