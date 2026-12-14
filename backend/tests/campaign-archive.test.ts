import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { resetDb } from './helpers/db';

const app = createApp();

// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (uid: string) => ({ Authorization: `Bearer test:${uid}` });

let cid: string;
const url = (path = '') => `/api/campaigns/${cid}${path}`;

beforeEach(async () => {
  await resetDb();
  await prisma.user.createMany({
    data: [
      { id: 'miquel', name: 'Miquel' },
      { id: 'laia', name: 'Laia' },
      { id: 'pau', name: 'Pau' },
    ],
  });
  const campaign = await prisma.campaign.create({
    data: {
      name: 'El final infinit',
      inviteCode: 'DRAC2024',
      memberships: {
        create: [
          { userId: 'miquel', role: 'master' },
          { userId: 'laia', role: 'player' },
        ],
      },
    },
  });
  cid = campaign.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('POST /api/campaigns/:cid/archive (HU-17)', () => {
  it('the master archives the campaign: it gets archivedAt and becomes read-only', async () => {
    const res = await request(app).post(url('/archive')).set(as('miquel'));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: cid, role: 'master' });
    expect(res.body.archivedAt).not.toBeNull();

    const edit = await request(app).patch(url()).set(as('miquel')).send({ name: 'Un altre nom' });
    expect(edit.status).toBe(409);
  });

  it('the archived campaign still shows in «my campaigns», for the master and the players', async () => {
    await request(app).post(url('/archive')).set(as('miquel')).expect(200);

    for (const uid of ['miquel', 'laia']) {
      const mine = await request(app).get('/api/campaigns').set(as(uid));
      expect(mine.body).toEqual([expect.objectContaining({ id: cid, archivedAt: expect.any(String) })]);
    }
  });

  it('nobody can join an archived campaign', async () => {
    await request(app).post(url('/archive')).set(as('miquel')).expect(200);

    const res = await request(app).post('/api/campaigns/join').set(as('pau')).send({ code: 'DRAC2024' });
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Aquesta campanya no admet nous jugadors');
  });

  it('a player cannot archive it (403)', async () => {
    const res = await request(app).post(url('/archive')).set(as('laia'));

    expect(res.status).toBe(403);
    expect((await prisma.campaign.findUniqueOrThrow({ where: { id: cid } })).archivedAt).toBeNull();
  });

  it('archiving it twice → 409', async () => {
    await request(app).post(url('/archive')).set(as('miquel')).expect(200);

    const res = await request(app).post(url('/archive')).set(as('miquel'));
    expect(res.status).toBe(409);
  });
});

describe('POST /api/campaigns/:cid/unarchive (HU-17)', () => {
  it('the master unarchives it and it can be edited again', async () => {
    await request(app).post(url('/archive')).set(as('miquel')).expect(200);

    const res = await request(app).post(url('/unarchive')).set(as('miquel'));

    expect(res.status).toBe(200);
    expect(res.body.archivedAt).toBeNull();
    const edit = await request(app).patch(url()).set(as('miquel')).send({ name: 'Un altre nom' });
    expect(edit.status).toBe(200);
  });

  it('a campaign that is not archived → 409', async () => {
    const res = await request(app).post(url('/unarchive')).set(as('miquel'));

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('La campanya no està arxivada');
  });

  it('a player cannot unarchive it (403)', async () => {
    await request(app).post(url('/archive')).set(as('miquel')).expect(200);

    const res = await request(app).post(url('/unarchive')).set(as('laia'));
    expect(res.status).toBe(403);
  });
});
