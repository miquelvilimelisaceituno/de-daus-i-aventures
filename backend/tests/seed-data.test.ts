import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from '@jest/globals';
import { madridToUtc } from '../prisma/data/final-infinit/dates';
import { ENTITATS, type ClauEntitat } from '../prisma/data/final-infinit/entitats';
import { DADES } from '../prisma/data/final-infinit';
import { searchKey } from '../src/db/search-key';
import { createCampaignSchema } from '../src/schemas/campaigns.schemas';
import { createEncounterSchema } from '../src/schemas/encounters.schemas';
import { createEntitySchema } from '../src/schemas/entities.schemas';
import { createSessionSchema } from '../src/schemas/sessions.schemas';

// Dades reals d'«El final infinit» (prisma/data/final-infinit): es validen amb els mateixos
// esquemes que l'API, sense BD, perquè un error a les dades falli a la CI i no en executar el script.

const IMAGES_DIR = resolve(__dirname, '../../frontend/public/campanya');
const FAKE_ID = '00000000-0000-4000-8000-000000000000';
const entitats = Object.entries(ENTITATS) as [ClauEntitat, (typeof ENTITATS)[ClauEntitat]][];

describe('madridToUtc', () => {
  it('converts 18:00 in Madrid summer time (UTC+2)', () => {
    expect(madridToUtc('2024-07-19', '18:00').toISOString()).toBe('2024-07-19T16:00:00.000Z');
  });

  it('converts 18:00 in Madrid winter time (UTC+1)', () => {
    expect(madridToUtc('2024-12-20', '18:00').toISOString()).toBe('2024-12-20T17:00:00.000Z');
  });

  it('handles the days the clocks change', () => {
    expect(madridToUtc('2026-03-29', '18:00').toISOString()).toBe('2026-03-29T16:00:00.000Z');
    expect(madridToUtc('2026-10-25', '21:00').toISOString()).toBe('2026-10-25T20:00:00.000Z');
  });
});

describe('campaign data', () => {
  it('has a valid campaign name and description', () => {
    expect(createCampaignSchema.safeParse({ name: DADES.name, description: DADES.description }).success).toBe(true);
  });

  it('has entities the API accepts, with full image URLs', () => {
    for (const [clau, e] of entitats) {
      const body = {
        type: e.type,
        name: e.name,
        description: e.description,
        imageUrl: e.image ? `https://de-daus-i-aventures.vercel.app/campanya/${e.image}` : null,
        isSecret: e.secret,
      };
      expect({ clau, ok: createEntitySchema.safeParse(body).success }).toEqual({ clau, ok: true });
    }
  });

  it('has unique entity names, ignoring case and accents (the script finds them by name)', () => {
    const keys = entitats.map(([, e]) => searchKey(e.name));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('has an image file for every entity that links one', () => {
    const missing = entitats.filter(([, e]) => e.image && !existsSync(resolve(IMAGES_DIR, e.image)));
    expect(missing.map(([clau]) => clau)).toEqual([]);
  });

  it('numbers the sessions 1, 2, 3… without gaps', () => {
    expect(DADES.sessions.map((s) => s.number)).toEqual(DADES.sessions.map((_, i) => i + 1));
  });

  it('has sessions the API accepts, from 18:00 to 21:00 in Madrid', () => {
    for (const s of DADES.sessions) {
      const body = {
        number: s.number,
        title: s.title,
        summary: s.summary,
        startsAt: madridToUtc(s.date, '18:00').toISOString(),
        endsAt: madridToUtc(s.date, '21:00').toISOString(),
      };
      expect({ number: s.number, ok: createSessionSchema.safeParse(body).success }).toEqual({
        number: s.number,
        ok: true,
      });
    }
  });

  it('starts every summary with the in-game day', () => {
    const bad = DADES.sessions.filter((s) => !/^(Dia|Nit) \d+ · \d+ de \p{L}+, any \d+\./u.test(s.summary));
    expect(bad.map((s) => s.number)).toEqual([]);
  });

  it('has 2 to 4 encounters with unique titles in every played session', () => {
    for (const s of DADES.sessions.filter((x) => x.status === 'played')) {
      const titles = s.encounters.map((e) => e.title);
      expect({ number: s.number, count: titles.length >= 2 && titles.length <= 4 }).toEqual({
        number: s.number,
        count: true,
      });
      expect(new Set(titles).size).toBe(titles.length);
    }
  });

  it('has encounters the API accepts, with a location and NPC or faction participants (D30, D53)', () => {
    for (const s of DADES.sessions) {
      for (const e of s.encounters) {
        const body = {
          sessionId: FAKE_ID,
          title: e.title,
          type: e.type,
          description: e.description,
          status: e.status ?? 'played',
          locationId: e.location ? FAKE_ID : null,
          participantIds: e.participants.map(() => FAKE_ID),
        };
        expect({ title: e.title, ok: createEncounterSchema.safeParse(body).success }).toEqual({
          title: e.title,
          ok: true,
        });
        if (e.location) expect(ENTITATS[e.location].type).toBe('location');
        for (const p of e.participants) expect(['npc', 'faction']).toContain(ENTITATS[p].type);
      }
    }
  });
});
