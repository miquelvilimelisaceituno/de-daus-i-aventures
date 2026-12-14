import { z } from 'zod';

export const SESSION_STATUSES = ['scheduled', 'played', 'cancelled'] as const;

const numberSchema = z
  .int('El número ha de ser un enter')
  .min(1, 'El número ha de ser 1 o més')
  .max(9999, 'El número pot ser com a màxim 9999');
const titleSchema = z
  .string()
  .trim()
  .min(1, 'El títol és obligatori')
  .max(120, 'El títol pot tenir com a màxim 120 caràcters');
const summarySchema = z.string().trim().max(5000).nullable().optional();
const dateTimeSchema = z.iso
  .datetime({ offset: true, error: 'Data i hora no vàlides' })
  .transform((value) => new Date(value));

export const createSessionSchema = z
  .strictObject({
    number: numberSchema.optional(),
    title: titleSchema,
    summary: summarySchema,
    startsAt: dateTimeSchema,
    endsAt: dateTimeSchema.nullable().optional(),
  })
  .refine((data) => !data.endsAt || data.endsAt > data.startsAt, {
    error: "L'hora de fi ha de ser posterior a la d'inici",
    path: ['endsAt'],
  });

export const updateSessionSchema = z.strictObject({
  number: numberSchema.optional(),
  title: titleSchema.optional(),
  summary: summarySchema,
  startsAt: dateTimeSchema.optional(),
  endsAt: dateTimeSchema.nullable().optional(),
  status: z.enum(['scheduled', 'played'], 'Tria un estat: programada o jugada').optional(),
});

export const sessionFiltersSchema = z.object({
  status: z.enum(SESSION_STATUSES).optional(),
  from: dateTimeSchema.optional(),
  to: dateTimeSchema.optional(),
});

export type CreateSession = z.infer<typeof createSessionSchema>;
export type UpdateSession = z.infer<typeof updateSessionSchema>;
export type SessionFilters = z.infer<typeof sessionFiltersSchema>;