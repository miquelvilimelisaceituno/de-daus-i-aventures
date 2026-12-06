import { z } from 'zod';

export const ENCOUNTER_TYPES = ['combat', 'social', 'exploration', 'discovery'] as const;
export const ENCOUNTER_STATUSES = ['planned', 'played'] as const;

const typeSchema = z.enum(ENCOUNTER_TYPES, 'Tria un tipus: combat, social, exploració o descobriment');
const statusSchema = z.enum(ENCOUNTER_STATUSES, 'Tria un estat: planificat o jugat');
const titleSchema = z
  .string()
  .trim()
  .min(1, 'El títol és obligatori')
  .max(120, 'El títol pot tenir com a màxim 120 caràcters');
const descriptionSchema = z.string().trim().max(5000).nullable().optional();
const idSchema = z.uuid('Identificador no vàlid');
/** Els participants (PNJ i faccions). Un id repetit només compta una vegada. */
const participantIdsSchema = z
  .array(idSchema)
  .max(50, 'Com a màxim 50 participants')
  .transform((ids) => [...new Set(ids)]);

/**
 * POST .../encounters (HU-21). Es crea planificat si no es diu el contrari (HU-22).
 * La posició no s'envia: el repositori el posa l'últim de la sessió.
 */
export const createEncounterSchema = z.strictObject({
  sessionId: idSchema,
  title: titleSchema,
  type: typeSchema,
  description: descriptionSchema,
  status: statusSchema.optional(),
  locationId: idSchema.nullable().optional(),
  participantIds: participantIdsSchema.optional(),
});

/**
 * PATCH .../encounters/:id. Tot opcional. Un sessionId diferent mou l'encontre a una altra sessió
 * (HU-25). Si arriba participantIds, substitueix la llista sencera.
 */
export const updateEncounterSchema = z.strictObject({
  sessionId: idSchema.optional(),
  title: titleSchema.optional(),
  type: typeSchema.optional(),
  description: descriptionSchema,
  status: statusSchema.optional(),
  locationId: idSchema.nullable().optional(),
  participantIds: participantIdsSchema.optional(),
});

/** GET .../encounters?type=&locationId=&participantId=&sessionId=&status= (HU-24). status: només el màster. */
export const encounterFiltersSchema = z.object({
  sessionId: idSchema.optional(),
  type: typeSchema.optional(),
  locationId: idSchema.optional(),
  participantId: idSchema.optional(),
  status: statusSchema.optional(),
});

/** PATCH .../sessions/:id/encounters/order: tots els encontres de la sessió, en l'ordre nou. */
export const reorderEncountersSchema = z.strictObject({
  ids: z.array(idSchema).min(1, "Indica l'ordre dels encontres"),
});

export type CreateEncounter = z.infer<typeof createEncounterSchema>;
export type UpdateEncounter = z.infer<typeof updateEncounterSchema>;
export type EncounterFilters = z.infer<typeof encounterFiltersSchema>;