import type { Request, RequestHandler } from 'express';
import type { MembershipRole } from '../generated/prisma/enums';
import * as membershipsRepository from '../repositories/memberships.repository';
import type { CampaignMember } from '../services/campaign-member';
import { currentUser } from './require-auth';

declare global {
  namespace Express {
    interface Request {
      member?: CampaignMember;
    }
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_MEMBER = { error: 'No formes part d\'aquesta campanya' };

export const loadMembership: RequestHandler = async (req, res, next) => {
  const campaignId = req.params.cid;
  if (typeof campaignId !== 'string' || !UUID.test(campaignId)) {
    res.status(403).json(NOT_MEMBER);
    return;
  }

  const userId = currentUser(req).uid;
  const membership = await membershipsRepository.findWithCampaignState(userId, campaignId);

  if (!membership || membership.leftAt) {
    res.status(403).json(NOT_MEMBER);
    return;
  }

  req.member = {
    userId,
    campaignId,
    role: membership.role,
    campaignArchived: membership.campaign.archivedAt !== null,
  };
  next();
};

export function currentMember(req: Request): CampaignMember {
  if (!req.member) throw new Error('Falta loadMembership en aquesta ruta');
  return req.member;
}

export function requireRole(role: MembershipRole): RequestHandler {
  return (req, res, next) => {
    if (currentMember(req).role !== role) {
      res.status(403).json({ error: 'No tens permís per fer això' });
      return;
    }
    next();
  };
}

export const requireActiveCampaign: RequestHandler = (req, res, next) => {
  if (currentMember(req).campaignArchived) {
    res.status(409).json({ error: 'La campanya està arxivada i és només de lectura' });
    return;
  }
  next();
};