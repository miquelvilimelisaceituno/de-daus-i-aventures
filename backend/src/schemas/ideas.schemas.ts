import { z } from 'zod';
import { ENCOUNTER_TYPES } from './encounters.schemas';

export const IDEAS_COUNT = 3;
export const MAX_IDEA_ENTITIES = 3;
export const FOCUS_MAX_LENGTH = 300;

export const ideasRequestSchema = z.strictObject({
  focus: z
    .string()
    .trim()
    .max(FOCUS_MAX_LENGTH, `El text pot tenir com a màxim ${FOCUS_MAX_LENGTH} caràcters`)
    .optional()
    .transform((focus) => focus || undefined),
});

export type IdeasRequest = z.infer<typeof ideasRequestSchema>;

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