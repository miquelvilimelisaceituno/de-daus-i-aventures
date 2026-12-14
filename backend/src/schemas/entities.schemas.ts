import { z } from 'zod';

export const ENTITY_TYPES = ['npc', 'location', 'faction'] as const;

const typeSchema = z.enum(ENTITY_TYPES, 'Tria un tipus: PNJ, localització o facció');
const nameSchema = z
  .string()
  .trim()
  .min(1, 'El nom és obligatori')
  .max(80, 'El nom pot tenir com a màxim 80 caràcters');
const descriptionSchema = z.string().trim().max(5000).nullable().optional();
const imageUrlSchema = z.url({ protocol: /^https?$/ }).max(500).nullable().optional();

const mapCoordSchema = z
  .number('La posició al mapa ha de ser un número')
  .min(0, 'La posició al mapa ha de ser entre 0 i 100')
  .max(100, 'La posició al mapa ha de ser entre 0 i 100')
  .nullable()
  .optional();

export const MAP_PAIR = 'La x i la y del mapa van juntes: totes dues o cap';

const pinIsWhole = (data: { mapX?: number | null; mapY?: number | null }) =>
  (data.mapX === undefined) === (data.mapY === undefined) && (data.mapX === null) === (data.mapY === null);

export const createEntitySchema = z.strictObject({
  type: typeSchema,
  name: nameSchema,
  description: descriptionSchema,
  imageUrl: imageUrlSchema,
  isSecret: z.boolean().optional(),
  mapX: mapCoordSchema,
  mapY: mapCoordSchema,
}).refine(pinIsWhole, { error: MAP_PAIR, path: ['mapY'] });

export const updateEntitySchema = z.strictObject({
  type: typeSchema.optional(),
  name: nameSchema.optional(),
  description: descriptionSchema,
  imageUrl: imageUrlSchema,
  isSecret: z.boolean().optional(),
  mapX: mapCoordSchema,
  mapY: mapCoordSchema,
}).refine(pinIsWhole, { error: MAP_PAIR, path: ['mapY'] });

export const entityFiltersSchema = z.object({
  type: typeSchema.optional(),
  q: z.string().trim().max(80).optional(),
  archived: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
});

export type CreateEntity = z.infer<typeof createEntitySchema>;
export type UpdateEntity = z.infer<typeof updateEntitySchema>;
export type EntityFilters = z.infer<typeof entityFiltersSchema>;