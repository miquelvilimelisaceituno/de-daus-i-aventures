import { z } from 'zod';

const nameSchema = z
  .string()
  .trim()
  .min(1, 'El nom és obligatori')
  .max(40, 'El nom pot tenir com a màxim 40 caràcters');

export const createProfileSchema = z.strictObject({ name: nameSchema.optional() });

export const updateProfileSchema = z.strictObject({
  name: nameSchema.optional(),
  avatarUrl: z.url({ protocol: /^https?$/ }).max(500).nullable().optional(),
});

export type UpdateProfile = z.infer<typeof updateProfileSchema>;