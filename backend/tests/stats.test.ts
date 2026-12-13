import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { searchKey } from '../src/db/search-key';
import type { EncounterStatus, EncounterType, SessionStatus } from '../src/generated/prisma/enums';
import { buildStats, TOP_LOCATIONS } from '../src/services/stats.service';
import { resetDb } from './helpers/db';

// F8 · Estadístiques (HU-80, HU-81): GET /api/campaigns/:cid/stats.
// Només compten els encontres jugats, per a tothom; el jugador no rep cap lloc secret (D3).

const app = createApp();

// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (uid: string) => ({ Authorization: `Bearer test:${uid}` });

let cid: string;
const statsUrl = (query = '') => `/api/campaigns/${cid}/stats${query}`;

/** Les dades es preparen amb Prisma; l'API només es fa servir per a l'acció que es prova. */
function session(number: number, status: SessionStatus = 'played', campaignId = cid) {
  return prisma.session.create({
    data: {
      campaignId,
      number,
      title: `Sessió ${number}`,
      startsAt: new Date(`2026-11-${String(number).padStart(2, '0')}T17:00:00Z`),
      status,
    },
  });
}

function location(name: string, extra: { isSecret?: boolean; archivedAt?: Date } = {}, campaignId = cid) {
  return prisma.entity.create({
    data: { campaignId, type: 'location', name, searchName: searchKey(name), isSecret: false, ...extra },
  });
}

let position = 0;
function encounter(
  sessionId: string,
  type: EncounterType,
  extra: { status?: EncounterStatus; locationId?: string } = {},
  campaignId = cid,
) {
  position += 1;
  return prisma.encounter.create({
    data: { campaignId, sessionId, position, title: `Encontre ${position}`, type, status: 'played', ...extra },
  });
}

beforeEach(async () => {
  await resetDb();
  position = 0;
  await prisma.user.createMany({
    data: [
      { id: 'miquel', name: 'Miquel' },
      { id: 'pau', name: 'Pau' },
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
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('buildStats (pure)', () => {
  const empty = { sessions: [], bySessionAndType: [], byLocation: [], names: [] };

  it('without data, every count is zero', () => {
    expect(buildStats(empty)).toEqual({
      sessionsByStatus: { scheduled: 0, played: 0, cancelled: 0 },
      encountersByType: { combat: 0, social: 0, exploration: 0, discovery: 0 },
      encountersBySession: [],
      topLocations: [],
    });
  });

  it('adds up the groups of the same session and of the same type', () => {
    const stats = buildStats({
      ...empty,
      sessions: [
        { id: 's1', number: 1, title: 'U', status: 'played' },
        { id: 's2', number: 2, title: 'Dos', status: 'scheduled' },
      ],
      bySessionAndType: [
        { sessionId: 's1', type: 'combat', _count: { _all: 2 } },
        { sessionId: 's1', type: 'social', _count: { _all: 1 } },
      ],
    });

    expect(stats.encountersByType).toMatchObject({ combat: 2, social: 1 });
    expect(stats.encountersBySession).toEqual([
      { number: 1, title: 'U', count: 3 },
      { number: 2, title: 'Dos', count: 0 },
    ]);
  });

  it('sorts the locations by count, then by name, and keeps the first five', () => {
    const names = ['Ýrrossa', 'Bosc', 'Antre', 'Cova', 'Deu', 'Era'].map((name, i) => ({ id: `l${i}`, name }));
    const counts = [3, 1, 1, 1, 1, 1];
    const stats = buildStats({
      ...empty,
      names,
      byLocation: names.map(({ id }, i) => ({ locationId: id, _count: { _all: counts[i] } })),
    });

    expect(stats.topLocations.map((l) => l.name)).toEqual(['Ýrrossa', 'Antre', 'Bosc', 'Cova', 'Deu']);
    expect(stats.topLocations).toHaveLength(TOP_LOCATIONS);
  });

  it('skips a location without name or without id', () => {
    const stats = buildStats({
      ...empty,
      byLocation: [
        { locationId: null, _count: { _all: 4 } },
        { locationId: 'unknown', _count: { _all: 2 } },
      ],
    });

    expect(stats.topLocations).toEqual([]);
  });
});

describe('statistics of the campaign (HU-80)', () => {
  it('counts the sessions by status and the played encounters by type and by session', async () => {
    const s1 = await session(1);
    const s2 = await session(2, 'cancelled');
    await session(3, 'scheduled');
    await encounter(s1.id, 'combat');
    await encounter(s1.id, 'combat');
    await encounter(s1.id, 'social');
    await encounter(s2.id, 'discovery');

    const res = await request(app).get(statsUrl()).set(as('miquel'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      sessionsByStatus: { scheduled: 1, played: 1, cancelled: 1 },
      encountersByType: { combat: 2, social: 1, exploration: 0, discovery: 1 },
      encountersBySession: [
        { number: 1, title: 'Sessió 1', count: 3 },
        { number: 2, title: 'Sessió 2', count: 1 },
        { number: 3, title: 'Sessió 3', count: 0 },
      ],
      topLocations: [],
    });
  });

  it('a planned encounter does not count for anybody, not even the master', async () => {
    const yrrossa = await location('Yrrossa');
    const s1 = await session(1, 'scheduled');
    await encounter(s1.id, 'combat', { status: 'planned', locationId: yrrossa.id });

    for (const uid of ['miquel', 'pau']) {
      const res = await request(app).get(statsUrl()).set(as(uid));

      expect(res.body.encountersByType.combat).toBe(0);
      expect(res.body.encountersBySession).toEqual([{ number: 1, title: 'Sessió 1', count: 0 }]);
      expect(res.body.topLocations).toEqual([]);
    }
  });

  it('counts the most visited locations, also the archived ones', async () => {
    const yrrossa = await location('Yrrossa');
    const pont = await location('El pont', { archivedAt: new Date() });
    const s1 = await session(1);
    await encounter(s1.id, 'combat', { locationId: yrrossa.id });
    await encounter(s1.id, 'social', { locationId: yrrossa.id });
    await encounter(s1.id, 'exploration', { locationId: pont.id });
    await encounter(s1.id, 'discovery');

    const res = await request(app).get(statsUrl()).set(as('pau'));

    expect(res.body.topLocations).toEqual([
      { id: yrrossa.id, name: 'Yrrossa', count: 2 },
      { id: pont.id, name: 'El pont', count: 1 },
    ]);
  });

  it('the master sees a secret location in the ranking', async () => {
    const presó = await location('La presó secreta', { isSecret: true });
    const s1 = await session(1);
    await encounter(s1.id, 'social', { locationId: presó.id });

    const res = await request(app).get(statsUrl()).set(as('miquel'));

    expect(res.body.topLocations).toEqual([{ id: presó.id, name: 'La presó secreta', count: 1 }]);
  });

  it('a player gets nothing of a secret location, but its encounter still counts', async () => {
    const presó = await location('La presó secreta', { isSecret: true });
    const s1 = await session(1);
    await encounter(s1.id, 'social', { locationId: presó.id });

    const res = await request(app).get(statsUrl()).set(as('pau'));

    expect(res.body.encountersByType.social).toBe(1);
    expect(res.body.encountersBySession[0].count).toBe(1);
    expect(res.body.topLocations).toEqual([]);
    const body = JSON.stringify(res.body);
    expect(body).not.toContain(presó.id);
    expect(body).not.toContain('La presó secreta');
  });

  it('does not count the data of another campaign', async () => {
    const other = await prisma.campaign.create({
      data: { name: 'Una altra', inviteCode: 'ALTRA001', memberships: { create: [{ userId: 'laia', role: 'master' }] } },
    });
    const elsewhere = await location('Lluny', {}, other.id);
    const s = await session(1, 'played', other.id);
    await encounter(s.id, 'combat', { locationId: elsewhere.id }, other.id);

    const res = await request(app).get(statsUrl()).set(as('miquel'));

    expect(res.body.sessionsByStatus.played).toBe(0);
    expect(res.body.encountersByType.combat).toBe(0);
    expect(res.body.topLocations).toEqual([]);
  });

  it('someone who is not a member gets 403', async () => {
    const res = await request(app).get(statsUrl()).set(as('laia'));

    expect(res.status).toBe(403);
  });

  it('an archived campaign can still be consulted', async () => {
    await prisma.campaign.update({ where: { id: cid }, data: { archivedAt: new Date() } });

    const res = await request(app).get(statsUrl()).set(as('pau'));

    expect(res.status).toBe(200);
  });
});

describe('interval of sessions (HU-81)', () => {
  beforeEach(async () => {
    const yrrossa = await location('Yrrossa');
    const pont = await location('El pont');
    const s1 = await session(1);
    const s2 = await session(2);
    const s3 = await session(3, 'scheduled');
    await encounter(s1.id, 'combat', { locationId: pont.id });
    await encounter(s2.id, 'social', { locationId: yrrossa.id });
    await encounter(s3.id, 'exploration', { locationId: yrrossa.id });
  });

  it('only counts the sessions of the interval and their encounters, in the four counts', async () => {
    const res = await request(app).get(statsUrl('?fromSession=2&toSession=3')).set(as('miquel'));

    expect(res.status).toBe(200);
    expect(res.body.sessionsByStatus).toEqual({ scheduled: 1, played: 1, cancelled: 0 });
    expect(res.body.encountersByType).toEqual({ combat: 0, social: 1, exploration: 1, discovery: 0 });
    expect(res.body.encountersBySession.map((s: { number: number }) => s.number)).toEqual([2, 3]);
    expect(res.body.topLocations).toEqual([expect.objectContaining({ name: 'Yrrossa', count: 2 })]);
  });

  it('accepts only one of the two limits', async () => {
    const from = await request(app).get(statsUrl('?fromSession=3')).set(as('miquel'));
    const to = await request(app).get(statsUrl('?toSession=1')).set(as('miquel'));

    expect(from.body.encountersBySession.map((s: { number: number }) => s.number)).toEqual([3]);
    expect(to.body.encountersBySession.map((s: { number: number }) => s.number)).toEqual([1]);
  });

  it('an interval without sessions gives zeros, not an error', async () => {
    const res = await request(app).get(statsUrl('?fromSession=7&toSession=9')).set(as('miquel'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      sessionsByStatus: { scheduled: 0, played: 0, cancelled: 0 },
      encountersByType: { combat: 0, social: 0, exploration: 0, discovery: 0 },
      encountersBySession: [],
      topLocations: [],
    });
  });

  it.each([
    ['the end before the start', '?fromSession=3&toSession=1', 'toSession'],
    ['zero', '?fromSession=0', 'fromSession'],
    ['a decimal', '?toSession=1.5', 'toSession'],
    ['a text', '?fromSession=tres', 'fromSession'],
  ])('rejects %s with 400', async (_case, query, field) => {
    const res = await request(app).get(statsUrl(query)).set(as('miquel'));

    expect(res.status).toBe(400);
    expect(res.body.fields).toHaveProperty(field);
  });
});
