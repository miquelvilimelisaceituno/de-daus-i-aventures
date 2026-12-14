import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { env } from '../config/env';
import { claudeIdeasSchema, type ClaudeIdeas } from '../schemas/ideas.schemas';

/**
 * Client de Claude (F7, D62). És l'únic fitxer que importa el SDK d'Anthropic.
 * Als tests no es crida mai l'API real: `claude.generateIdeas` se substitueix amb
 * `jest.spyOn`, com `verifyToken` amb els tokens simulats (D21).
 */

/**
 * Sostre de la resposta (HU-71). 400 no arribava: tres llavors en català, en JSON, en fan més
 * (a producció la resposta quedava tallada). 1.024 tampoc no arribava sempre amb les dades
 * reals (prova final del 14/12: `stop_reason: max_tokens`). Amb 2.048 la petició continua
 * costant fraccions de cèntim, i una resposta tallada continua sent un error.
 */
export const MAX_OUTPUT_TOKENS = 2048;
/** 25 s per intent i 1 reintent: en el pitjor cas, uns 50 s (HU-72). */
export const TIMEOUT_MS = 25_000;
export const MAX_RETRIES = 1;

/** El prompt ja muntat: instruccions (system) i dades de la campanya (user). */
export interface IdeasPrompt {
  system: string;
  user: string;
}

export type GenerateIdeas = (prompt: IdeasPrompt) => Promise<ClaudeIdeas>;

/** Falta ANTHROPIC_API_KEY: el servei ho converteix en un 503 (HU-72). */
export class AiNotConfiguredError extends Error {
  constructor() {
    super('ANTHROPIC_API_KEY no està definida');
  }
}

/** Format de sortida estructurada: Claude respon un JSON amb aquesta forma. */
export const ideasOutputFormat = zodOutputFormat(claudeIdeasSchema);

type MessagesApi = Pick<Anthropic['messages'], 'parse'>;

/**
 * Crida Claude i retorna les idees ja validades amb Zod. Qualsevol problema (error de l'API,
 * temps esgotat, resposta tallada o JSON que no passa l'esquema) acaba en una excepció.
 */
export function createClaudeGenerator(messages: MessagesApi, model: string): GenerateIdeas {
  return async ({ system, user }) => {
    const message = await messages.parse({
      model,
      max_tokens: MAX_OUTPUT_TOKENS,
      system,
      messages: [{ role: 'user', content: user }],
      output_config: { format: ideasOutputFormat },
    });
    if (message.stop_reason !== 'end_turn' || !message.parsed_output) {
      throw new Error(`Resposta de Claude incompleta (stop_reason: ${message.stop_reason})`);
    }
    return message.parsed_output;
  };
}

const notConfigured: GenerateIdeas = async () => {
  throw new AiNotConfiguredError();
};

const neverInTests: GenerateIdeas = async () => {
  throw new Error('Als tests, Claude se substitueix amb jest.spyOn(claude, "generateIdeas")');
};

function defaultGenerator(): GenerateIdeas {
  if (env.NODE_ENV === 'test') return neverInTests;
  if (!env.ANTHROPIC_API_KEY) return notConfigured;
  const client = new Anthropic({
    apiKey: env.ANTHROPIC_API_KEY,
    timeout: TIMEOUT_MS,
    maxRetries: MAX_RETRIES,
  });
  return createClaudeGenerator(client.messages, env.ANTHROPIC_MODEL);
}

/** Un objecte (i no una funció exportada) perquè els tests puguin fer jest.spyOn(claude, ...). */
export const claude: { generateIdeas: GenerateIdeas } = {
  generateIdeas: defaultGenerator(),
};