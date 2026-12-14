import type { MembershipRole } from '../generated/prisma/enums';

export interface CampaignMember {
  userId: string;
  campaignId: string;
  role: MembershipRole;
  campaignArchived: boolean;
}