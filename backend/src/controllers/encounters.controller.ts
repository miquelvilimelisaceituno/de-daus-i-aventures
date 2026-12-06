import type { Request, Response } from 'express';
import { currentMember } from '../middlewares/load-membership';
import {
  createEncounterSchema,
  encounterFiltersSchema,
  reorderEncountersSchema,
  updateEncounterSchema,
} from '../schemas/encounters.schemas';
import * as encounters from '../services/encounters.service';
import { toEncounterView } from '../views/encounter.view';
import { makeCrudController, resourceId } from './crud.controller';

/** Les 5 rutes estàndard dels encontres (HU-21, HU-22, HU-24). */
export const encountersController = makeCrudController(
  encounters.encountersService,
  { create: createEncounterSchema, update: updateEncounterSchema, filters: encounterFiltersSchema },
  toEncounterView,
);

/** PATCH .../sessions/:id/encounters/order: el :id és el de la sessió. Respon amb la llista nova. */
export async function reorder(req: Request, res: Response) {
  const me = currentMember(req);
  const rows = await encounters.reorder(me, resourceId(req), () => reorderEncountersSchema.parse(req.body ?? {}).ids);
  res.json(rows.map((row) => toEncounterView(me, row)));
}