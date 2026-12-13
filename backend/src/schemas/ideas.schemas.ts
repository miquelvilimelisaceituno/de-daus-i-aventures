import { z } from 'zod';
import { ENCOUNTER_TYPES } from './encounters.schemas';

/** Quantes idees rep el màster (HU-70). */
export const IDEAS_COUNT = 3;
/** Quantes entitats es mostren per idea (HU-70). */
export const MAX_IDEA_ENTITIES = 3;
export const FOCUS_MAX_LENGTH = 300;

/**
 * POST .../ideas (HU-70). El text orientatiu és opcional; buit compta com si no hi fos.
 */
export const ideasRequestSchema = z.strictObject({
  focus: z
    .string()
    .trim()
    .max(FOCUS_MAX_LENGTH, `El text pot tenir com a màxim ${FOCUS_MAX_LENGTH} caràcters`)
    .optional()
    .transform((focus) => focus || undefined),
});

export type IdeasRequest = z.infer<typeof ideasRequestSchema>;

/**
 * El que ha de retornar Claude (sortida estructurada). L'API no imposa longituds ni nombres
 * d'elements (el SDK els passaria a la descripció del camp, al costat de la nostra). Per això
 * aquí només es comprova la forma i el tipus; els límits (60 i 200 caràcters, 3 idees i
 * 3 entitats) els demana el prompt i els aplica el servei, que talla el que sobri, perquè
 * una frase un pèl llarga no faci fallar la petició.
 */
export const claudeIdeasSchema = z.object({
  ideas: z
    .array(
      z.object({
        type: z.enum(ENCOUNTER_TYPES).describe("Tipus d'encontre"),
        title: z.string().min(1).describe('Títol curt, fins a 60 caràcters'),
        seed: z.string().min(1).describe('Una sola frase oberta (una pregunta o un «i si…?»), fins a 200 caràcters'),
        entities: z.array(z.string()).describe('Fins a 3 noms exactes del compendi; pot ser buida'),
      }),
    )
    .min(IDEAS_COUNT)
    .describe(`Exactament ${IDEAS_COUNT} idees`),
});

export type ClaudeIdeas = z.infer<typeof claudeIdeasSchema>;