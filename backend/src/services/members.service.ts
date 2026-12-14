import { HttpError } from '../http/http-error';
import * as membershipsRepository from '../repositories/memberships.repository';
import type { CampaignMember } from './campaign-member';

export const MASTER_CANNOT_LEAVE =
  'El màster no pot sortir de la seva campanya: arxiva-la o elimina-la';
export const MEMBER_NOT_FOUND = 'Membre no trobat';

export function listMembers(campaignId: string) {
  return membershipsRepository.listActiveByCampaign(campaignId);
}

export async function removeMember(me: CampaignMember, userId: string) {
  const leaving = userId === me.userId;

  if (leaving && me.role === 'master') throw new HttpError(409, MASTER_CANNOT_LEAVE);
  if (!leaving && me.role !== 'master') throw new HttpError(403, 'No tens permís per fer això');
  if (!leaving && me.campaignArchived) {
    throw new HttpError(409, 'La campanya està arxivada i és només de lectura');
  }

  const count = await membershipsRepository.deactivatePlayer(userId, me.campaignId);
  if (count === 0) throw new HttpError(404, MEMBER_NOT_FOUND);
}