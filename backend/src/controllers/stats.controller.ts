import type { Request, Response } from 'express';
import { currentMember } from '../middlewares/load-membership';
import { statsFiltersSchema } from '../schemas/stats.schemas';
import * as statsService from '../services/stats.service';

export async function get(req: Request, res: Response) {
  const filters = statsFiltersSchema.parse(req.query);
  res.json(await statsService.getStats(currentMember(req), filters));
}