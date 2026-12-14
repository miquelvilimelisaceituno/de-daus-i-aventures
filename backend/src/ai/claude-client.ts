import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { env } from '../config/env';
import { claudeIdeasSchema, type ClaudeIdeas } from '../schemas/ideas.schemas';

export const MAX_OUTPUT_TOKENS = 2048;
export const TIMEOUT_MS = 25_000;
export const MAX_RETRIES = 1;

export interface IdeasPrompt {
  system: string;
  user: string;
}

export type GenerateIdeas = (prompt: IdeasPrompt) => Promise<ClaudeIdeas>;

export class AiNotConfiguredError extends Error {
  constructor() {
    super('ANTHROPIC_API_KEY no està definida');
  }
}

export const ideasOutputFormat = zodOutputFormat(claudeIdeasSchema);

type MessagesApi = Pick<Anthropic['messages'], 'parse'>;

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

export const claude: { generateIdeas: GenerateIdeas } = {
  generateIdeas: defaultGenerator(),
};