import type { Request, Response } from 'express';
import { currentMember } from '../middlewares/load-membership';
import {
  createSessionSchema,
  sessionFiltersSchema,
  updateSessionSchema,
} from '../schemas/sessions.schemas';
import * as sessions from '../services/sessions.service';
import { toSessionView } from '../views/session.view';
import { makeCrudController, resourceId } from './crud.controller';

export const sessionsController = makeCrudController(
  sessions.sessionsService,
  { create: createSessionSchema, update: updateSessionSchema, filters: sessionFiltersSchema },
  toSessionView,
);

export async function cancel(req: Request, res: Response) {
  const me = currentMember(req);
  res.json(toSessionView(me, await sessions.cancel(me, resourceId(req))));
}