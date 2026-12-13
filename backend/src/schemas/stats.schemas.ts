import { z } from 'zod';

/** Un número de sessió de la query: "3" → 3. Buit, 0, negatiu o decimal → 400. */
const sessionNumberSchema = z.coerce
  .number('Ha de ser un número de sessió')
  .int('Ha de ser un número de sessió')
  .positive('Ha de ser un número de sessió');

/**
 * GET .../stats?fromSession=&toSession= (HU-81): l'interval de sessions, tots dos opcionals.
 * No es diuen from i to perquè a les sessions aquests noms ja volen dir dates (F5).
 */
export const statsFiltersSchema = z
  .object({
    fromSession: sessionNumberSchema.optional(),
    toSession: sessionNumberSchema.optional(),
  })
  .refine((f) => f.fromSession === undefined || f.toSession === undefined || f.fromSession <= f.toSession, {
    path: ['toSession'],
    message: "La sessió final no pot ser anterior a l'inicial",
  });

export type StatsFilters = z.infer<typeof statsFiltersSchema>;