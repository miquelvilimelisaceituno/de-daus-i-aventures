import type { Request, Response } from 'express';
import { currentMember } from '../middlewares/load-membership';
import {
  createEntitySchema,
  entityFiltersSchema,
  updateEntitySchema,
} from '../schemas/entities.schemas';
import * as encounters from '../services/encounters.service';
import * as entities from '../services/entities.service';
import { toEncounterView } from '../views/encounter.view';
import { toEntityView } from '../views/entity.view';
import { makeCrudController, resourceId } from './crud.controller';

export const entitiesController = makeCrudController(
  entities.entitiesService,
  { create: createEntitySchema, update: updateEntitySchema, filters: entityFiltersSchema },
  toEntityView,
);

type Action = typeof entities.reveal;

function action(run: Action) {
  return async (req: Request, res: Response) => {
    const me = currentMember(req);
    res.json(toEntityView(me, await run(me, resourceId(req))));
  };
}

export const reveal = action(entities.reveal);
export const archive = action(entities.archive);
export const unarchive = action(entities.unarchive);

export async function appearances(req: Request, res: Response) {
  const me = currentMember(req);
  const rows = await encounters.appearances(me, resourceId(req));
  res.json(rows.map((row) => toEncounterView(me, row)));
}