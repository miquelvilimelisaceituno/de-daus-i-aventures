import type { MembershipRole } from '../generated/prisma/enums';
import type { CampaignDetailRow, CampaignRow } from '../repositories/campaigns.repository';

export function toCampaignView(campaign: CampaignRow, role: MembershipRole) {
  const { inviteCode, ...rest } = campaign;
  return role === 'master' ? { ...rest, role, inviteCode } : { ...rest, role };
}

export function toCampaignDetail(campaign: CampaignDetailRow, role: MembershipRole) {
  const { inviteCode, inviteOpen, maxPlayers, ...rest } = campaign;
  return role === 'master'
    ? { ...rest, role, inviteCode, inviteOpen, maxPlayers }
    : { ...rest, role };
}