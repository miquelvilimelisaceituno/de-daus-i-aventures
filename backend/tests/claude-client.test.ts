import { describe, expect, it, jest } from '@jest/globals';
import type Anthropic from '@anthropic-ai/sdk';
import {
  claude,
  createClaudeGenerator,
  ideasOutputFormat,
  MAX_OUTPUT_TOKENS,
} from '../src/ai/claude-client';

// F7 · Client de Claude (HU-71, HU-72). Sense xarxa: l'API real no es crida mai als tests.

type MessagesApi = Pick<Anthropic['messages'], 'parse'>;

const validIdeas = {
  ideas: [
    { type: 'combat', title: 'El segell de la capitana', seed: 'I si porten el seu segell?', entities: ['Yrrossa'] },
    { type: 'social', title: 'El que Sènia no va dir', seed: 'Què amaga Sènia?', entities: [] },
    { type: 'discovery', title: 'La cripta', seed: 'Qui va obrir la cripta?', entities: [] },
  ],
};

/** Un `messages.parse` fals que respon el que li diem i recorda amb què l'han cridat. */
function fakeMessages(response: { stop_reason: string; parsed_output: unknown }) {
  const parse = jest.fn(async (_params: unknown) => response);
  return { messages: { parse } as unknown as MessagesApi, parse };
}

describe('Claude client', () => {
  it('never calls the real API in tests', async () => {
    await expect(claude.generateIdeas({ system: 's', user: 'u' })).rejects.toThrow('jest.spyOn');
  });

  it('sends the model, the token limit, the system prompt and the output format', async () => {
    const { messages, parse } = fakeMessages({ stop_reason: 'end_turn', parsed_output: validIdeas });

    const ideas = await createClaudeGenerator(messages, 'claude-haiku-5-5')({ system: 'Ets…', user: 'Història' });

    expect(ideas).toEqual(validIdeas);
    expect(parse).toHaveBeenCalledWith({
      model: 'claude-haiku-5-5',
      max_tokens: MAX_OUTPUT_TOKENS,
      system: 'Ets…',
      messages: [{ role: 'user', content: 'Història' }],
      output_config: { format: ideasOutputFormat },
    });
  });

  it('fails when the answer was cut by the token limit', async () => {
    const { messages } = fakeMessages({ stop_reason: 'max_tokens', parsed_output: null });

    await expect(createClaudeGenerator(messages, 'm')({ system: 's', user: 'u' })).rejects.toThrow('max_tokens');
  });

  it('fails when the API fails', async () => {
    const parse = jest.fn(async () => {
      throw new Error('overloaded');
    });

    const generate = createClaudeGenerator({ parse } as unknown as MessagesApi, 'm');

    await expect(generate({ system: 's', user: 'u' })).rejects.toThrow('overloaded');
  });

  describe('output format', () => {
    it('is a strict JSON schema with the four encounter types', () => {
      const json = JSON.stringify(ideasOutputFormat.schema);

      expect(ideasOutputFormat.type).toBe('json_schema');
      expect(json).toContain('"additionalProperties":false');
      expect(json).toContain('"enum":["combat","social","exploration","discovery"]');
    });

    it('accepts a valid answer', () => {
      expect(ideasOutputFormat.parse(JSON.stringify(validIdeas))).toEqual(validIdeas);
    });

    it('rejects an unknown type, fewer than 3 ideas and text that is not JSON', () => {
      const wrongType = { ideas: validIdeas.ideas.map((idea) => ({ ...idea, type: 'dragon' })) };
      const tooFew = { ideas: validIdeas.ideas.slice(0, 2) };

      expect(() => ideasOutputFormat.parse(JSON.stringify(wrongType))).toThrow();
      expect(() => ideasOutputFormat.parse(JSON.stringify(tooFew))).toThrow();
      expect(() => ideasOutputFormat.parse('Aquí tens tres idees…')).toThrow();
    });
  });
});
