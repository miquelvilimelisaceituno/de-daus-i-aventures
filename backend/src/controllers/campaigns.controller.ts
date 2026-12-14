import type { Request, Response } from 'express';
import { currentMember } from '../middlewares/load-membership';
import { currentUser } from '../middlewares/require-auth';
import {
  createCampaignSchema,
  joinCampaignSchema,
  updateCampaignSchema,
} from '../schemas/campaigns.schemas';
import * as campaignsService from '../services/campaigns.service';
import { toCampaignDetail, toCampaignView } from '../views/campaign.view';

export async function listMine(req: Request, res: Response) {
  const memberships = await campaignsService.listMine(currentUser(req).uid);
  res.json(memberships.map((m) => toCampaignView(m.campaign, m.role)));
}

export async function create(req: Request, res: Response) {
  const data = createCampaignSchema.parse(req.body ?? {});
  const campaign = await campaignsService.createCampaign(currentUser(req).uid, data);
  res.status(201).json(toCampaignView(campaign, 'master'));
}

export async function join(req: Request, res: Response) {
  const { code } = joinCampaignSchema.parse(req.body ?? {});
  const campaign = await campaignsService.joinCampaign(currentUser(req).uid, code);
  res.json(toCampaignView(campaign, 'player'));
}

export async function getDetail(req: Request, res: Response) {
  const { campaignId, role } = currentMember(req);
  res.json(toCampaignDetail(await campaignsService.getDetail(campaignId), role));
}

export async function update(req: Request, res: Response) {
  const data = updateCampaignSchema.parse(req.body ?? {});
  const { campaignId, role } = currentMember(req);
  res.json(toCampaignDetail(await campaignsService.updateCampaign(campaignId, data), role));
}

export async function archive(req: Request, res: Response) {
  const { campaignId, role } = currentMember(req);
  res.json(toCampaignDetail(await campaignsService.archiveCampaign(campaignId), role));
}

export async function unarchive(req: Request, res: Response) {
  const { campaignId, role, campaignArchived } = currentMember(req);
  res.json(toCampaignDetail(await campaignsService.unarchiveCampaign(campaignId, campaignArchived), role));
}

export async function regenerateInviteCode(req: Request, res: Response) {
  res.json(await campaignsService.regenerateInviteCode(currentMember(req).campaignId));
}