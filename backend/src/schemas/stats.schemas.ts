import { z } from 'zod';

const sessionNumberSchema = z.coerce
  .number('Ha de ser un número de sessió')
  .int('Ha de ser un número de sessió')
  .positive('Ha de ser un número de sessió');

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