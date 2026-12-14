import { z } from 'zod';

const nameSchema = z
  .string()
  .trim()
  .min(3, 'El nom ha de tenir com a mínim 3 caràcters')
  .max(60, 'El nom pot tenir com a màxim 60 caràcters');
const descriptionSchema = z.string().trim().max(2000).nullable().optional();
const imageUrlSchema = z.url({ protocol: /^https?$/ }).max(500).nullable().optional();

export const createCampaignSchema = z.strictObject({
  name: nameSchema,
  description: descriptionSchema,
  imageUrl: imageUrlSchema,
});

export const updateCampaignSchema = z.strictObject({
  name: nameSchema.optional(),
  description: descriptionSchema,
  imageUrl: imageUrlSchema,
  mapImageUrl: imageUrlSchema,
  inviteOpen: z.boolean().optional(),
  maxPlayers: z
    .int('Ha de ser un nombre enter')
    .min(1, 'Com a mínim 1 jugador')
    .max(12, 'Com a màxim 12 jugadors')
    .optional(),
});

export const joinCampaignSchema = z.strictObject({
  code: z.string().trim().min(1, 'Escriu el codi').max(20),
});

export type CreateCampaign = z.infer<typeof createCampaignSchema>;
export type UpdateCampaign = z.infer<typeof updateCampaignSchema>;