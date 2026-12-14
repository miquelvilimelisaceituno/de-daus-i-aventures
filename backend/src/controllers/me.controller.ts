import type { Request, Response } from 'express';
import { currentUser } from '../middlewares/require-auth';
import { createProfileSchema, updateProfileSchema } from '../schemas/me.schemas';
import * as meService from '../services/me.service';

export async function create(req: Request, res: Response) {
  const { name } = createProfileSchema.parse(req.body ?? {});
  res.json(await meService.ensureProfile(currentUser(req), name));
}

export async function get(req: Request, res: Response) {
  res.json(await meService.getProfile(currentUser(req).uid));
}

export async function update(req: Request, res: Response) {
  const data = updateProfileSchema.parse(req.body ?? {});
  res.json(await meService.updateProfile(currentUser(req).uid, data));
}