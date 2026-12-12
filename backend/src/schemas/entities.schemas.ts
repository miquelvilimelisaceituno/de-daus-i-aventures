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

/**
 * Posició al mapa (F6, D55): percentatge de l'amplada (x) i de l'alçada (y) de la imatge,
 * de 0 a 100, perquè no depengui de la mida en píxels. null = treure-la del mapa.
 */
const mapCoordSchema = z
  .number('La posició al mapa ha de ser un número')
  .min(0, 'La posició al mapa ha de ser entre 0 i 100')
  .max(100, 'La posició al mapa ha de ser entre 0 i 100')
  .nullable()
  .optional();

export const MAP_PAIR = 'La x i la y del mapa van juntes: totes dues o cap';

/** mapX i mapY arriben junts: els dos números, els dos null o cap dels dos. */
const pinIsWhole = (data: { mapX?: number | null; mapY?: number | null }) =>
  (data.mapX === undefined) === (data.mapY === undefined) && (data.mapX === null) === (data.mapY === null);

/** POST .../entities. Nom i tipus obligatoris (HU-30); secreta si no es diu el contrari. */
export const createEntitySchema = z.strictObject({
  type: typeSchema,
  name: nameSchema,
  description: descriptionSchema,
  imageUrl: imageUrlSchema,
  isSecret: z.boolean().optional(),
  mapX: mapCoordSchema,
  mapY: mapCoordSchema,
}).refine(pinIsWhole, { error: MAP_PAIR, path: ['mapY'] });

/** PATCH .../entities/:id. Tot opcional; amagar-la de nou és isSecret: true, i treure-la del mapa, mapX i mapY a null. */
export const updateEntitySchema = z.strictObject({
  type: typeSchema.optional(),
  name: nameSchema.optional(),
  description: descriptionSchema,
  imageUrl: imageUrlSchema,
  isSecret: z.boolean().optional(),
  mapX: mapCoordSchema,
  mapY: mapCoordSchema,
}).refine(pinIsWhole, { error: MAP_PAIR, path: ['mapY'] });

/** GET .../entities?type=npc&q=text&archived=true. Paràmetres desconeguts: s'ignoren. */
export const entityFiltersSchema = z.object({
  type: typeSchema.optional(),
  q: z.string().trim().max(80).optional(),
  // Només el màster: el compendi de les arxivades.
  archived: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
});

export type CreateEntity = z.infer<typeof createEntitySchema>;
export type UpdateEntity = z.infer<typeof updateEntitySchema>;
export type EntityFilters = z.infer<typeof entityFiltersSchema>;