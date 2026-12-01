import type { SessionRow } from '../repositories/sessions.repository';
import type { CampaignMember } from '../services/campaign-member';

/** Sessió de joc. No té camps ocults: el màster i els jugadors en reben els mateixos. */
export function toSessionView(_me: CampaignMember, session: SessionRow) {
  return session;
}