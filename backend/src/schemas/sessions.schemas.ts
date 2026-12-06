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
/** Data i hora ISO 8601 amb zona («2026-11-28T17:00:00.000Z»). Es desa en UTC (D29). */
const dateTimeSchema = z.iso
  .datetime({ offset: true, error: 'Data i hora no vàlides' })
  .transform((value) => new Date(value));

/**
 * POST .../sessions (HU-20). Sempre es crea programada.
 * Sense número, el repositori posa l'últim + 1.
 */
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

/**
 * PATCH .../sessions/:id. Tot opcional. L'estat només passa entre programada i jugada:
 * cancel·lar té la seva ruta (POST .../:id/cancel) i tornar a programar és status: 'scheduled'.
 * Que endsAt sigui posterior a startsAt ho comprova el servei, perquè pot arribar només un dels dos.
 */
export const updateSessionSchema = z.strictObject({
  number: numberSchema.optional(),
  title: titleSchema.optional(),
  summary: summarySchema,
  startsAt: dateTimeSchema.optional(),
  endsAt: dateTimeSchema.nullable().optional(),
  status: z.enum(['scheduled', 'played'], 'Tria un estat: programada o jugada').optional(),
});

/** GET .../sessions?status=&from=&to= (el calendari de F5 fa servir from i to). */
export const sessionFiltersSchema = z.object({
  status: z.enum(SESSION_STATUSES).optional(),
  from: dateTimeSchema.optional(),
  to: dateTimeSchema.optional(),
});

export type CreateSession = z.infer<typeof createSessionSchema>;
export type UpdateSession = z.infer<typeof updateSessionSchema>;
export type SessionFilters = z.infer<typeof sessionFiltersSchema>;