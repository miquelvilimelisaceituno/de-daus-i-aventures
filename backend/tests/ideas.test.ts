import { afterAll, afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import request from 'supertest';
import { AiNotConfiguredError, claude, type IdeasPrompt } from '../src/ai/claude-client';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { searchKey } from '../src/db/search-key';
import type { ClaudeIdeas } from '../src/schemas/ideas.schemas';
import {
  FAILED_MESSAGE,
  MAX_REQUESTS_PER_HOUR,
  resetIdeasLimits,
  toIdeas,
} from '../src/services/ideas.service';
import { resetDb } from './helpers/db';

// F7 · Idees de la IA (HU-70, HU-71, HU-72): POST /api/campaigns/:cid/ideas.
// Claude no es crida mai: claude.generateIdeas se substitueix amb jest.spyOn (com D21).

const app = createApp();
const as = (uid: string) => ({ Authorization: `Bearer test:${uid}` });

let cid: string;
const ideasUrl = () => `/api/campaigns/${cid}/ideas`;

const answer: ClaudeIdeas = {
  ideas: [
    { type: 'combat', title: 'El segell', seed: 'I si porten el seu segell?', entities: ['yrrossa', 'Ningú Inventat'] },
    { type: 'social', title: 'El que no va dir', seed: 'Què amaga?', entities: [] },
    { type: 'discovery', title: 'La cripta', seed: 'Qui la va obrir?', entities: [] },
  ],
};

let generate: jest.SpiedFunction<typeof claude.generateIdeas>;

beforeEach(async () => {
  await resetDb();
  resetIdeasLimits();
  generate = jest.spyOn(claude, 'generateIdeas').mockResolvedValue(answer);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);

  await prisma.user.createMany({
    data: [
      { id: 'miquel', name: 'Miquel' },
      { id: 'pau', name: 'Pau Jugador' },
      { id: 'laia', name: 'Laia' },
    ],
  });
  const campaign = await prisma.campaign.create({
    data: {
      name: 'El final infinit',
      inviteCode: 'DRAC2024',
      memberships: {
        create: [
          { userId: 'miquel', role: 'master' },
          { userId: 'pau', role: 'player' },
        ],
      },
    },
  });
  cid = campaign.id;

  const entity = (name: string, type: 'npc' | 'location', extra: { isSecret?: boolean; archivedAt?: Date } = {}) =>
    prisma.entity.create({ data: { campaignId: cid, type, name, searchName: searchKey(name), isSecret: false, ...extra } });
  const yrrossa = await entity('Yrrossa', 'location');
  const captain = await entity('Capitana Orintia', 'npc', { isSecret: true });
  await entity('El vell arxivat', 'npc', { archivedAt: new Date() });

  const session = (number: number, status: 'played' | 'scheduled' | 'cancelled', summary: string) =>
    prisma.session.create({
      data: { campaignId: cid, number, title: `Sessió ${number}`, summary, status, startsAt: new Date(`2026-11-0${number}T17:00:00Z`) },
    });
  const s1 = await session(1, 'played', 'Els herois fugen de la presó');
  await session(2, 'cancelled', 'Ningú no hi va poder anar');
  const s3 = await session(3, 'scheduled', 'Encara per jugar');

  const e1 = await prisma.encounter.create({
    data: { campaignId: cid, sessionId: s1.id, position: 1, title: 'Les claus del guàrdia', type: 'combat', status: 'played', locationId: yrrossa.id },
  });
  await prisma.encounterEntity.create({ data: { campaignId: cid, encounterId: e1.id, entityId: captain.id } });
  await prisma.encounter.create({
    data: { campaignId: cid, sessionId: s1.id, position: 2, title: 'Un pla que no es va fer', type: 'social', status: 'planned' },
  });
  await prisma.encounter.create({
    data: { campaignId: cid, sessionId: s3.id, position: 1, title: 'Parlar amb la capitana', type: 'social', status: 'planned' },
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await prisma.$disconnect();
});

/** El que ha rebut el doble de Claude a l'última crida. */
const sentPrompt = (): IdeasPrompt => generate.mock.calls.at(-1)![0];

describe('POST /api/campaigns/:cid/ideas', () => {
  it('returns 3 ideas to the master, linking the entities of the compendium', async () => {
    const res = await request(app).post(ideasUrl()).set(as('miquel')).send({});

    expect(res.status).toBe(200);
    expect(res.body.ideas).toHaveLength(3);
    expect(res.body.ideas[0]).toEqual({
      type: 'combat',
      title: 'El segell',
      seed: 'I si porten el seu segell?',
      entities: [
        { name: 'Yrrossa', id: expect.any(String) },
        { name: 'Ningú Inventat', id: null },
      ],
    });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it('also works without a body', async () => {
    const res = await request(app).post(ideasUrl()).set(as('miquel'));

    expect(res.status).toBe(200);
  });

  it('sends the played story, the secrets, the next session and the focus to Claude', async () => {
    await request(app).post(ideasUrl()).set(as('miquel')).send({ focus: '  un combat al desert  ' });

    const { user } = sentPrompt();
    expect(user).toContain('Els herois fugen de la presó');
    expect(user).toContain('- [combat] Les claus del guàrdia · lloc: Yrrossa · participants: Capitana Orintia');
    expect(user).toContain('Capitana Orintia [SECRETA]');
    expect(user).toContain('Parlar amb la capitana');
    expect(user.endsWith('un combat al desert')).toBe(true);
  });

  it('never sends cancelled sessions, unplayed encounters, archived entities, ids or user data', async () => {
    await request(app).post(ideasUrl()).set(as('miquel')).send({ focus: '' });

    const { user } = sentPrompt();
    expect(user).not.toContain('Ningú no hi va poder anar');
    expect(user).not.toContain('Un pla que no es va fer');
    expect(user).not.toContain('El vell arxivat');
    expect(user).not.toContain(cid);
    for (const text of ['Miquel', 'Pau Jugador', 'miquel', 'pau']) expect(user).not.toContain(text);
    expect(user).toContain('No ho ha dit: tria tu');
  });

  it('is only for the master: a player and a non-member get 403 and Claude is not called', async () => {
    expect((await request(app).post(ideasUrl()).set(as('pau')).send({})).status).toBe(403);
    expect((await request(app).post(ideasUrl()).set(as('laia')).send({})).status).toBe(403);
    expect(generate).not.toHaveBeenCalled();
  });

  it('rejects a focus over 300 characters or unknown fields with 400, without calling Claude', async () => {
    const long = await request(app).post(ideasUrl()).set(as('miquel')).send({ focus: 'a'.repeat(301) });
    const extra = await request(app).post(ideasUrl()).set(as('miquel')).send({ model: 'claude-fable-5-2' });

    expect(long.status).toBe(400);
    expect(long.body.fields.focus).toBeDefined();
    expect(extra.status).toBe(400);
    expect(generate).not.toHaveBeenCalled();
  });

  it('returns 409 in an archived campaign', async () => {
    await prisma.campaign.update({ where: { id: cid }, data: { archivedAt: new Date() } });

    const res = await request(app).post(ideasUrl()).set(as('miquel')).send({});

    expect(res.status).toBe(409);
    expect(generate).not.toHaveBeenCalled();
  });

  it('returns 502 with a clear message when Claude fails, and logs the detail', async () => {
    generate.mockRejectedValue(new Error('overloaded_error'));

    const res = await request(app).post(ideasUrl()).set(as('miquel')).send({});

    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: FAILED_MESSAGE });
    expect(console.error).toHaveBeenCalled();
  });

  it('returns 503 when the API key is missing', async () => {
    generate.mockRejectedValue(new AiNotConfiguredError());

    const res = await request(app).post(ideasUrl()).set(as('miquel')).send({});

    expect(res.status).toBe(503);
    expect(res.body.error).toBe('La IA no està configurada');
  });

  it('allows one request at a time per campaign (409)', async () => {
    let finish!: (ideas: ClaudeIdeas) => void;
    generate.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));

    const first = request(app).post(ideasUrl()).set(as('miquel')).send({}).then((res) => res);
    while (generate.mock.calls.length === 0) await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await request(app).post(ideasUrl()).set(as('miquel')).send({});
    finish(answer);

    expect(second.status).toBe(409);
    expect((await first).status).toBe(200);
    expect((await request(app).post(ideasUrl()).set(as('miquel')).send({})).status).toBe(200);
  });

  it(`allows ${MAX_REQUESTS_PER_HOUR} requests per hour, failed ones included (429)`, async () => {
    generate.mockRejectedValueOnce(new Error('timeout'));
    for (let i = 0; i < MAX_REQUESTS_PER_HOUR; i += 1) {
      await request(app).post(ideasUrl()).set(as('miquel')).send({});
    }

    const res = await request(app).post(ideasUrl()).set(as('miquel')).send({});

    expect(res.status).toBe(429);
    expect(res.body.error).toMatch(/d'aquí a \d+ min/);
    expect(generate).toHaveBeenCalledTimes(MAX_REQUESTS_PER_HOUR);
  });
});

describe('toIdeas', () => {
  const compendium = [{ id: 'y1', name: 'Yrrossa' }];

  it('keeps 3 ideas, cuts long texts and keeps up to 3 different entities', () => {
    const raw: ClaudeIdeas = {
      ideas: [
        {
          type: 'exploration',
          title: 't'.repeat(80),
          seed: 's'.repeat(250),
          entities: ['YRROSSA', 'Yrrossa', ' A ', 'B', 'C', ''],
        },
        ...answer.ideas,
      ],
    };

    const ideas = toIdeas(raw, compendium);

    expect(ideas).toHaveLength(3);
    expect(ideas[0].title).toHaveLength(60);
    expect(ideas[0].title.endsWith('…')).toBe(true);
    expect(ideas[0].seed).toHaveLength(200);
    expect(ideas[0].entities).toEqual([
      { name: 'Yrrossa', id: 'y1' },
      { name: 'A', id: null },
      { name: 'B', id: null },
    ]);
  });
});
