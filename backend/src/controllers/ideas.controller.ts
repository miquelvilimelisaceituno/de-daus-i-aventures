import type { Request, Response } from 'express';
import { currentMember } from '../middlewares/load-membership';
import { ideasRequestSchema } from '../schemas/ideas.schemas';
import * as ideasService from '../services/ideas.service';

/** POST /api/campaigns/:cid/ideas { focus? } → { ideas } (F7, HU-70). */
export async function generate(req: Request, res: Response) {
  const body = ideasRequestSchema.parse(req.body ?? {});
  res.json({ ideas: await ideasService.generateIdeas(currentMember(req), body) });
}