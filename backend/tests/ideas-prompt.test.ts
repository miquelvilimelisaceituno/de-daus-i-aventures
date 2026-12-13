import { describe, expect, it } from '@jest/globals';
import {
  buildIdeasPrompt,
  ENTITY_DESCRIPTION_MAX,
  MAX_CONTEXT_CHARS,
  SYSTEM_PROMPT,
  type Story,
  type StoryEncounter,
} from '../src/ai/ideas-prompt';

// F7 · Muntatge del prompt de les idees (HU-71). Funció pura: sense BD ni Claude.

const encounter = (title: string, extra: Partial<StoryEncounter> = {}): StoryEncounter => ({
  title,
  type: 'combat',
  description: `Descripció de ${title}`,
  location: null,
  participants: [],
  ...extra,
});

const played = (number: number, encounters: StoryEncounter[] = []) => ({
  number,
  title: `Sessió ${number}`,
  summary: `Resum de la sessió ${number}`,
  encounters,
});

function story(extra: Partial<Story> = {}): Story {
  return {
    campaignName: 'El final infinit',
    played: [
      played(1, [
        encounter('Les claus del guàrdia', {
          location: { name: 'Yrrossa' },
          participants: [{ entity: { name: 'Capitana Orintia' } }, { entity: { name: 'Els goblins' } }],
        }),
      ]),
    ],
    next: {
      number: 2,
      title: 'Tornada a Rivendoll',
      startsAt: new Date('2026-12-18T17:00:00Z'),
      encounters: [encounter('Parlar amb la capitana', { type: 'social' })],
    },
    entities: [
      { type: 'npc', name: 'Capitana Orintia', description: 'Dona vestida de negre.', isSecret: true },
      { type: 'location', name: 'Yrrossa', description: null, isSecret: false },
    ],
    ...extra,
  };
}

describe('buildIdeasPrompt', () => {
  it('uses the fixed instructions as the system prompt', () => {
    const { system } = buildIdeasPrompt(story());

    expect(system).toBe(SYSTEM_PROMPT);
    expect(system).toContain('exactament 3 idees');
    expect(system).toContain('català');
  });

  it('includes the played sessions with their encounters, place and participants', () => {
    const { user } = buildIdeasPrompt(story());

    expect(user).toContain('# Campanya «El final infinit»');
    expect(user).toContain('### Sessió 1 · Sessió 1');
    expect(user).toContain('Resum de la sessió 1');
    expect(user).toContain(
      '- [combat] Les claus del guàrdia · lloc: Yrrossa · participants: Capitana Orintia, Els goblins',
    );
  });

  it('includes the next session and its planned encounters, without their description', () => {
    const { user } = buildIdeasPrompt(story());

    expect(user).toContain('Sessió 2 · Tornada a Rivendoll');
    expect(user).toContain('- [social] Parlar amb la capitana');
    expect(user).not.toContain('Descripció de Parlar amb la capitana');
  });

  it('says when there is no next session or no played session', () => {
    const { user } = buildIdeasPrompt(story({ played: [], next: null }));

    expect(user).toContain("Encara no s'ha jugat cap sessió.");
    expect(user).toContain('Encara no hi ha cap sessió programada.');
  });

  it('marks the secret entities and cuts long descriptions', () => {
    const long = 'a'.repeat(ENTITY_DESCRIPTION_MAX + 50);
    const { user } = buildIdeasPrompt(
      story({ entities: [{ type: 'faction', name: 'Els goblins', description: long, isSecret: true }] }),
    );

    expect(user).toContain(`- [Facció] Els goblins [SECRETA]: ${'a'.repeat(ENTITY_DESCRIPTION_MAX - 1)}…`);
    expect(user).not.toContain('a'.repeat(ENTITY_DESCRIPTION_MAX));
  });

  it('puts the master text at the end, or lets Claude choose', () => {
    expect(buildIdeasPrompt(story(), 'un combat al desert').user.endsWith('un combat al desert')).toBe(true);
    expect(buildIdeasPrompt(story()).user).toContain('No ho ha dit: tria tu');
  });

  it('describes the encounters of the last 3 played sessions only', () => {
    const sessions = [1, 2, 3, 4, 5].map((n) => played(n, [encounter(`Encontre ${n}`)]));
    const { user } = buildIdeasPrompt(story({ played: sessions }));

    expect(user).toContain('- [combat] Encontre 1');
    expect(user).not.toContain('Descripció de Encontre 1');
    expect(user).not.toContain('Descripció de Encontre 2');
    expect(user).toContain('Descripció de Encontre 3');
    expect(user).toContain('Descripció de Encontre 5');
  });

  it('drops the oldest descriptions first when the text is too long', () => {
    const big = 'x'.repeat(MAX_CONTEXT_CHARS / 3);
    const sessions = [1, 2, 3].map((n) => played(n, [encounter(`Encontre ${n}`, { description: `${n}${big}` })]));
    const { user } = buildIdeasPrompt(story({ played: sessions }));

    expect(user.length).toBeLessThanOrEqual(MAX_CONTEXT_CHARS);
    expect(user).not.toContain(`1${big}`);
    expect(user).toContain(`3${big}`);
  });

  it('cuts the text, keeping the master request, when even without descriptions it is too long', () => {
    const summary = 'y'.repeat(MAX_CONTEXT_CHARS);
    const { user } = buildIdeasPrompt(story({ played: [{ ...played(1), summary }] }), 'tancar el fil');

    expect(user.length).toBeLessThanOrEqual(MAX_CONTEXT_CHARS);
    expect(user.endsWith('## Què vol preparar el màster\ntancar el fil')).toBe(true);
  });
});
