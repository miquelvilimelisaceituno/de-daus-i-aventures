import { isForeignKeyViolation } from '../db/errors';
import { inTransaction } from '../db/transaction';
import { HttpError } from '../http/http-error';
import * as campaignsRepository from '../repositories/campaigns.repository';
import * as membershipsRepository from '../repositories/memberships.repository';
import * as usersRepository from '../repositories/users.repository';
import type { CreateCampaign, UpdateCampaign } from '../schemas/campaigns.schemas';
import { ProfileNotFoundError } from './errors';
import { generateInviteCode, withFreshInviteCode } from './invite-code';

export const INVALID_CODE = 'Codi no vàlid';
export const ALREADY_MEMBER = "Ja formes part d'aquesta campanya";
export const NOT_ACCEPTING = 'Aquesta campanya no admet nous jugadors';

export function listMine(userId: string) {
  return membershipsRepository.listActiveByUser(userId);
}

export async function createCampaign(
  userId: string,
  data: CreateCampaign,
  generateCode: () => string = generateInviteCode,
) {
  try {
    return await withFreshInviteCode(
      (inviteCode) => campaignsRepository.createWithMaster(userId, data, inviteCode),
      generateCode,
    );
  } catch (err) {
    if (isForeignKeyViolation(err)) throw new ProfileNotFoundError();
    throw err;
  }
}

export function getDetail(campaignId: string) {
  return campaignsRepository.findDetail(campaignId);
}

export function updateCampaign(campaignId: string, data: UpdateCampaign) {
  return campaignsRepository.update(campaignId, data);
}

export const NOT_ARCHIVED = 'La campanya no està arxivada';

export function archiveCampaign(campaignId: string, now = new Date()) {
  return campaignsRepository.setArchivedAt(campaignId, now);
}

export function unarchiveCampaign(campaignId: string, archived: boolean) {
  if (!archived) throw new HttpError(409, NOT_ARCHIVED);
  return campaignsRepository.setArchivedAt(campaignId, null);
}

export function regenerateInviteCode(campaignId: string) {
  return withFreshInviteCode((inviteCode) => campaignsRepository.updateInviteCode(campaignId, inviteCode));
}

export function joinCampaign(userId: string, rawCode: string) {
  const code = rawCode.trim().toUpperCase();

  return inTransaction(async (tx) => {
    const campaign = await campaignsRepository.lockByInviteCode(code, tx);
    if (!campaign) throw new HttpError(404, INVALID_CODE);

    if (!(await usersRepository.exists(userId, tx))) throw new ProfileNotFoundError();

    const membership = await membershipsRepository.find(userId, campaign.id, tx);
    if (membership && !membership.leftAt) throw new HttpError(409, ALREADY_MEMBER);

    const players = await membershipsRepository.countActivePlayers(campaign.id, tx);
    if (!campaign.inviteOpen || campaign.archived || players >= campaign.maxPlayers) {
      throw new HttpError(403, NOT_ACCEPTING);
    }

    return membershipsRepository.activateAsPlayer(userId, campaign.id, tx);
  });
}