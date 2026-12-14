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
const participantIdsSchema = z
  .array(idSchema)
  .max(50, 'Com a màxim 50 participants')
  .transform((ids) => [...new Set(ids)]);

export const createEncounterSchema = z.strictObject({
  sessionId: idSchema,
  title: titleSchema,
  type: typeSchema,
  description: descriptionSchema,
  status: statusSchema.optional(),
  locationId: idSchema.nullable().optional(),
  participantIds: participantIdsSchema.optional(),
});

export const updateEncounterSchema = z.strictObject({
  sessionId: idSchema.optional(),
  title: titleSchema.optional(),
  type: typeSchema.optional(),
  description: descriptionSchema,
  status: statusSchema.optional(),
  locationId: idSchema.nullable().optional(),
  participantIds: participantIdsSchema.optional(),
});

export const encounterFiltersSchema = z.object({
  sessionId: idSchema.optional(),
  type: typeSchema.optional(),
  locationId: idSchema.optional(),
  participantId: idSchema.optional(),
  status: statusSchema.optional(),
});

export const reorderEncountersSchema = z.strictObject({
  ids: z.array(idSchema).min(1, "Indica l'ordre dels encontres"),
});

export type CreateEncounter = z.infer<typeof createEncounterSchema>;
export type UpdateEncounter = z.infer<typeof updateEncounterSchema>;
export type EncounterFilters = z.infer<typeof encounterFiltersSchema>;