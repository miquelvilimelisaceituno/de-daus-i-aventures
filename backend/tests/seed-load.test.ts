import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import request, { type Response } from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { carregaCampanya, type ApiClient } from '../prisma/data/final-infinit/carrega';
import type { DadesCampanya } from '../prisma/data/final-infinit/tipus';
import { resetDb } from './helpers/db';

// El script de dades reals (prisma/seed.ts) carrega la campanya a través de l'API amb el màster.
// Aquí es prova la càrrega amb un client de supertest i unes dades petites.

const app = createApp();
const as = (uid: string) => ({ Authorization: `Bearer test:${uid}` });

function ok(res: Response) {
  if (res.status >= 400) throw new Error(`${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

/** El mateix contracte que el client de fetch del script, però amb supertest. */
function client(uid: string): ApiClient {
  return {
    get: async (path) => ok(await request(app).get(`/api${path}`).set(as(uid))),
    post: async (path, body) => ok(await request(app).post(`/api${path}`).set(as(uid)).send(body ?? {})),
    patch: async (path, body) => ok(await request(app).patch(`/api${path}`).set(as(uid)).send(body as object)),
  };
}

const DADES: DadesCampanya = {
  name: 'El final infinit',
  description: 'Campanya de prova del script.',
  entitats: {
    timaeus: { type: 'npc', name: 'Timaeus Leonas', description: 'Taverner.', image: null, secret: false },
    capitana: { type: 'npc', name: 'Capitana «Orintia»', description: 'Secreta.', image: null, secret: true },
    ovella_beguda: {
      type: 'location',
      name: "L'Ovella Beguda",
      description: 'Taverna.',
      image: 'ovella-beguda.jpg',
      secret: false,
    },
  },
  sessions: [
    {
      number: 1,
      date: '2024-07-19',
      title: 'Despertar a la presó',
      summary: 'Dia 1 · 4 de Misuthar, any 837. Resum.',
      status: 'played',
      encounters: [
        { title: 'Primer', type: 'social', description: 'A.', location: 'ovella_beguda', participants: ['timaeus'] },
        { title: 'Segon', type: 'combat', description: 'B.', location: null, participants: ['capitana'] },
      ],
    },
    {
      number: 2,
      date: '2026-12-18',
      title: "L'emboscada",
      summary: 'Dia 23 · 26 de Misuthar, any 837. Propera.',
      status: 'scheduled',
      encounters: [
        { title: 'Planificat', type: 'combat', description: 'C.', location: null, participants: [], status: 'planned' },
      ],
    },
  ],
};

const options = { imageBaseUrl: 'http://localhost:4200/' };

beforeEach(async () => {
  await resetDb();
  await prisma.user.createMany({
    data: [
      { id: 'master', name: 'Màster' },
      { id: 'player', name: 'Jugador' },
    ],
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('carregaCampanya', () => {
  it('creates the campaign, entities, sessions and encounters as the master', async () => {
    const result = await carregaCampanya(client('master'), DADES, options);

    expect(result.creats).toEqual({ campanya: true, entitats: 3, sessions: 2, encontres: 3 });
    expect(result.inviteCode).toMatch(/^[A-Z0-9]{8}$/);

    const sessions = await prisma.session.findMany({ orderBy: { number: 'asc' } });
    expect(sessions.map((s) => [s.number, s.status, s.startsAt.toISOString()])).toEqual([
      [1, 'played', '2024-07-19T16:00:00.000Z'],
      [2, 'scheduled', '2026-12-18T17:00:00.000Z'],
    ]);
    const encounters = await prisma.encounter.findMany({ orderBy: [{ sessionId: 'asc' }, { position: 'asc' }] });
    expect(encounters.find((e) => e.title === 'Planificat')?.status).toBe('planned');
    expect(encounters.filter((e) => e.sessionId === sessions[0].id).map((e) => [e.position, e.title])).toEqual([
      [1, 'Primer'],
      [2, 'Segon'],
    ]);
    const taverna = await prisma.entity.findFirst({ where: { name: "L'Ovella Beguda" } });
    expect(taverna?.imageUrl).toBe('http://localhost:4200/campanya/ovella-beguda.jpg');
  });

  it('creates nothing the second time (it continues where it stopped)', async () => {
    await carregaCampanya(client('master'), DADES, options);
    const again = await carregaCampanya(client('master'), DADES, options);

    expect(again.creats).toEqual({ campanya: false, entitats: 0, sessions: 0, encontres: 0 });
    expect(await prisma.encounter.count()).toBe(3);
  });

  it('only creates what is missing after a partial load', async () => {
    const first = { ...DADES, sessions: DADES.sessions.slice(0, 1) };
    await carregaCampanya(client('master'), first, options);
    const rest = await carregaCampanya(client('master'), DADES, options);

    expect(rest.creats).toEqual({ campanya: false, entitats: 0, sessions: 1, encontres: 1 });
  });

  it('stops if an existing session has a different title', async () => {
    await carregaCampanya(client('master'), DADES, options);
    const changed = { ...DADES, sessions: [{ ...DADES.sessions[0], title: 'Un altre títol' }] };

    await expect(carregaCampanya(client('master'), changed, options)).rejects.toThrow(
      'La sessió 1 ja existeix amb un altre títol',
    );
  });

  it('lets a player who joins with the code see only revealed entities and played encounters', async () => {
    const { campaignId, inviteCode } = await carregaCampanya(client('master'), DADES, options);
    await client('player').post('/campaigns/join', { code: inviteCode });

    const entities = await client('player').get<{ name: string }[]>(`/campaigns/${campaignId}/entities`);
    expect(entities.map((e) => e.name).sort()).toEqual(["L'Ovella Beguda", 'Timaeus Leonas']);
    const encounters = await client('player').get<{ title: string }[]>(`/campaigns/${campaignId}/encounters`);
    expect(encounters.map((e) => e.title)).toEqual(['Primer', 'Segon']);
  });
});
