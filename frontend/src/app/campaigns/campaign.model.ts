export type CampaignRole = 'master' | 'player';

export const ROLE_LABELS: Record<CampaignRole, string> = { master: 'Màster', player: 'Jugador' };

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  archivedAt: string | null;
  role: CampaignRole;
  inviteCode?: string;
}

export interface CampaignDetail extends Campaign {
  inviteOpen?: boolean;
  maxPlayers?: number;
  mapImageUrl?: string | null;
}

export interface CampaignChanges {
  name?: string;
  description?: string | null;
  imageUrl?: string | null;
  mapImageUrl?: string | null;
  inviteOpen?: boolean;
  maxPlayers?: number;
}

export interface Member {
  userId: string;
  name: string;
  avatarUrl: string | null;
  role: CampaignRole;
  joinedAt: string;
}

export interface NewCampaign {
  name: string;
  description?: string | null;
  imageUrl?: string | null;
}