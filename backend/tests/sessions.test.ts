import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import type { SessionStatus } from '../src/generated/prisma/enums';
import { resetDb } from './helpers/db';

const app = createApp();

// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (uid: string) => ({ Authorization: `Bearer test:${uid}` });

let cid: string;
const url = (path = '') => `/api/campaigns/${cid}/sessions${path}`;
const numbers = (body: { number: number }[]) => body.map((s) => s.number);

/** Les dades es preparen amb Prisma; l'API només es fa servir per a l'acció que es prova. */
function session(number: number, extra: { status?: SessionStatus; startsAt?: Date; endsAt?: Date } = {}) {
  return prisma.session.create({
    data: {
      campaignId: cid,
      number,
      title: `Sessió ${number}`,
      startsAt: new Date(`2026-11-${String(number).padStart(2, '0')}T17:00:00Z`),
      ...extra,
    },
  });
}

/** Un encontre de la sessió, per provar la regla d'eliminar. */
function encounter(sessionId: string, status: 'planned' | 'played') {
  return prisma.encounter.create({
    data: { campaignId: cid, sessionId, position: 1, title: 'Emboscada al pont', type: 'combat', status },
  });
}

beforeEach(async () => {
  await resetDb();
  await prisma.user.createMany({
    data: [
      { id: 'miquel', name: 'Miquel' },
      { id: 'laia', name: 'Laia' },
      { id: 'anna', name: 'Anna' },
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

describe('POST /api/campaigns/:cid/sessions (HU-20)', () => {
  it('the master creates a scheduled session with the next number', async () => {
    await session(1);
    await session(2);

    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ title: '  El pont de Ponent ', startsAt: '2026-11-28T17:00:00.000Z' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      number: 3,
      title: 'El pont de Ponent',
      status: 'scheduled',
      startsAt: '2026-11-28T17:00:00.000Z',
      endsAt: null,
      summary: null,
    });
  });

  it('the first session of a campaign is number 1', async () => {
    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ title: 'Inici', startsAt: '2026-11-28T17:00:00+01:00' });

    expect(res.status).toBe(201);
    expect(res.body.number).toBe(1);
    // Es desa en UTC (D29).
    expect(res.body.startsAt).toBe('2026-11-28T16:00:00.000Z');
  });

  it('accepts a corrected number and an end time', async () => {
    const res = await request(app).post(url()).set(as('miquel')).send({
      number: 12,
      title: 'Emboscada',
      summary: 'El grup arriba al pont',
      startsAt: '2026-11-28T17:00:00.000Z',
      endsAt: '2026-11-28T21:00:00.000Z',
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ number: 12, summary: 'El grup arriba al pont', endsAt: '2026-11-28T21:00:00.000Z' });
  });

  it('rejects a repeated number in the same campaign with 409', async () => {
    await session(3);

    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ number: 3, title: 'Repetida', startsAt: '2026-11-28T17:00:00.000Z' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Ja hi ha una sessió amb aquest número');
  });

  it('allows the same number in another campaign', async () => {
    const other = await prisma.campaign.create({
      data: { name: 'Una altra', inviteCode: 'ALTRA123', memberships: { create: { userId: 'anna', role: 'master' } } },
    });
    await prisma.session.create({
      data: { campaignId: other.id, number: 1, title: 'Altra', startsAt: new Date() },
    });

    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ number: 1, title: 'Inici', startsAt: '2026-11-28T17:00:00.000Z' });

    expect(res.status).toBe(201);
  });

  it('validates the title, the dates and the number', async () => {
    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ number: 0, title: '   ', startsAt: 'dissabte' });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(['number', 'startsAt', 'title']);
  });

  it('rejects an end time before the start time', async () => {
    const res = await request(app).post(url()).set(as('miquel')).send({
      title: 'Al revés',
      startsAt: '2026-11-28T21:00:00.000Z',
      endsAt: '2026-11-28T17:00:00.000Z',
    });

    expect(res.status).toBe(400);
    expect(res.body.fields.endsAt).toEqual(["L'hora de fi ha de ser posterior a la d'inici"]);
  });

  it('rejects unknown fields such as status or campaignId', async () => {
    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ title: 'Inici', startsAt: '2026-11-28T17:00:00.000Z', status: 'played' });

    expect(res.status).toBe(400);
  });

  it('a player cannot create sessions (403, even with an empty body)', async () => {
    const res = await request(app).post(url()).set(as('laia')).send({});

    expect(res.status).toBe(403);
  });

  it('an archived campaign is read-only (409)', async () => {
    await prisma.campaign.update({ where: { id: cid }, data: { archivedAt: new Date() } });

    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ title: 'Inici', startsAt: '2026-11-28T17:00:00.000Z' });

    expect(res.status).toBe(409);
  });
});

describe('GET /api/campaigns/:cid/sessions (HU-23)', () => {
  it('lists the sessions in number order, cancelled ones included', async () => {
    await session(3);
    await session(1, { status: 'played' });
    await session(2, { status: 'cancelled' });

    const res = await request(app).get(url()).set(as('laia'));

    expect(res.status).toBe(200);
    expect(numbers(res.body)).toEqual([1, 2, 3]);
    expect(res.body.map((s: { status: string }) => s.status)).toEqual(['played', 'cancelled', 'scheduled']);
  });

  it('filters by status', async () => {
    await session(1, { status: 'played' });
    await session(2, { status: 'cancelled' });
    await session(3);

    const res = await request(app).get(url('?status=scheduled')).set(as('miquel'));

    expect(numbers(res.body)).toEqual([3]);
  });

  it('filters by a date range [from, to) for the calendar', async () => {
    await session(1); // 01/11
    await session(15); // 15/11
    await session(30); // 30/11

    const res = await request(app)
      .get(url('?from=2026-11-01T17:00:00.000Z&to=2026-11-30T17:00:00.000Z'))
      .set(as('miquel'));

    expect(numbers(res.body)).toEqual([1, 15]);
  });

  it('ignores unknown query parameters but rejects an invalid date', async () => {
    await session(1);

    const ok = await request(app).get(url('?utm_source=x')).set(as('miquel'));
    const bad = await request(app).get(url('?from=ahir')).set(as('miquel'));

    expect(numbers(ok.body)).toEqual([1]);
    expect(bad.status).toBe(400);
  });

  it('does not show sessions from another campaign', async () => {
    const other = await prisma.campaign.create({
      data: { name: 'Una altra', inviteCode: 'ALTRA123', memberships: { create: { userId: 'anna', role: 'master' } } },
    });
    await prisma.session.create({ data: { campaignId: other.id, number: 1, title: 'Altra', startsAt: new Date() } });

    const res = await request(app).get(url()).set(as('miquel'));

    expect(res.body).toEqual([]);
  });

  it('a non-member gets 403', async () => {
    const res = await request(app).get(url()).set(as('anna'));

    expect(res.status).toBe(403);
  });
});

describe('GET /api/campaigns/:cid/sessions/:id', () => {
  it('returns the session to any member', async () => {
    const s = await session(4);

    const res = await request(app).get(url(`/${s.id}`)).set(as('laia'));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: s.id, number: 4, title: 'Sessió 4' });
  });

  it('a session from another campaign or an id that is not a UUID gives 404', async () => {
    const other = await prisma.campaign.create({
      data: { name: 'Una altra', inviteCode: 'ALTRA123', memberships: { create: { userId: 'anna', role: 'master' } } },
    });
    const foreign = await prisma.session.create({
      data: { campaignId: other.id, number: 1, title: 'Altra', startsAt: new Date() },
    });

    expect((await request(app).get(url(`/${foreign.id}`)).set(as('miquel'))).status).toBe(404);
    expect((await request(app).get(url('/12')).set(as('miquel'))).status).toBe(404);
  });
});

describe('PATCH /api/campaigns/:cid/sessions/:id', () => {
  it('the master edits the title, the summary and the date', async () => {
    const s = await session(5);

    const res = await request(app).patch(url(`/${s.id}`)).set(as('miquel')).send({
      title: 'El retorn',
      summary: 'Tornen a Ponent',
      startsAt: '2026-12-05T17:00:00.000Z',
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: 'El retorn', summary: 'Tornen a Ponent', startsAt: '2026-12-05T17:00:00.000Z' });
  });

  it('marks a session as played and back to scheduled', async () => {
    const s = await session(5);

    const played = await request(app).patch(url(`/${s.id}`)).set(as('miquel')).send({ status: 'played' });
    const back = await request(app).patch(url(`/${s.id}`)).set(as('miquel')).send({ status: 'scheduled' });

    expect(played.body.status).toBe('played');
    expect(back.body.status).toBe('scheduled');
  });

  it('cannot cancel through PATCH (it has its own route)', async () => {
    const s = await session(5);

    const res = await request(app).patch(url(`/${s.id}`)).set(as('miquel')).send({ status: 'cancelled' });

    expect(res.status).toBe(400);
  });

  it('checks the end time against the stored start time', async () => {
    const s = await session(5, { startsAt: new Date('2026-11-28T17:00:00Z') });

    const res = await request(app)
      .patch(url(`/${s.id}`))
      .set(as('miquel'))
      .send({ endsAt: '2026-11-28T16:00:00.000Z' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("L'hora de fi ha de ser posterior a la d'inici");
  });

  it('checks the new start time against the stored end time', async () => {
    const s = await session(5, {
      startsAt: new Date('2026-11-28T17:00:00Z'),
      endsAt: new Date('2026-11-28T21:00:00Z'),
    });

    const moved = await request(app)
      .patch(url(`/${s.id}`))
      .set(as('miquel'))
      .send({ startsAt: '2026-11-28T22:00:00.000Z' });
    const both = await request(app)
      .patch(url(`/${s.id}`))
      .set(as('miquel'))
      .send({ startsAt: '2026-11-28T22:00:00.000Z', endsAt: null });

    expect(moved.status).toBe(400);
    expect(both.status).toBe(200);
    expect(both.body.endsAt).toBeNull();
  });

  it('rejects a number already used by another session (409)', async () => {
    await session(1);
    const s = await session(2);

    const res = await request(app).patch(url(`/${s.id}`)).set(as('miquel')).send({ number: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Ja hi ha una sessió amb aquest número');
  });

  it('a player gets 403 and the body is not validated first', async () => {
    const s = await session(5);

    const res = await request(app).patch(url(`/${s.id}`)).set(as('laia')).send({ title: '' });

    expect(res.status).toBe(403);
  });
});

describe('POST /api/campaigns/:cid/sessions/:id/cancel (HU-25)', () => {
  it('the master cancels a scheduled session without deleting its encounters', async () => {
    const s = await session(6);
    await encounter(s.id, 'planned');

    const res = await request(app).post(url(`/${s.id}/cancel`)).set(as('miquel'));

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    expect(await prisma.encounter.count({ where: { sessionId: s.id } })).toBe(1);
  });

  it('only a scheduled session can be cancelled (409)', async () => {
    const played = await session(6, { status: 'played' });
    const cancelled = await session(7, { status: 'cancelled' });

    const a = await request(app).post(url(`/${played.id}/cancel`)).set(as('miquel'));
    const b = await request(app).post(url(`/${cancelled.id}/cancel`)).set(as('miquel'));

    expect(a.status).toBe(409);
    expect(b.status).toBe(409);
    expect(a.body.error).toBe('Només es pot cancel·lar una sessió programada');
  });

  it('a player gets 403', async () => {
    const s = await session(6);

    const res = await request(app).post(url(`/${s.id}/cancel`)).set(as('laia'));

    expect(res.status).toBe(403);
  });

  it('a cancelled session can be scheduled again with PATCH', async () => {
    const s = await session(6, { status: 'cancelled' });

    const res = await request(app).patch(url(`/${s.id}`)).set(as('miquel')).send({ status: 'scheduled' });

    expect(res.body.status).toBe('scheduled');
  });
});

describe('DELETE /api/campaigns/:cid/sessions/:id (HU-25)', () => {
  it('deletes a session and its planned encounters', async () => {
    const s = await session(8);
    await encounter(s.id, 'planned');

    const res = await request(app).delete(url(`/${s.id}`)).set(as('miquel'));

    expect(res.status).toBe(204);
    expect(await prisma.session.count()).toBe(0);
    expect(await prisma.encounter.count()).toBe(0);
  });

  it('a session with played encounters cannot be deleted (409)', async () => {
    const s = await session(8);
    await encounter(s.id, 'played');

    const res = await request(app).delete(url(`/${s.id}`)).set(as('miquel'));

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Té encontres jugats: cancel·la-la en lloc d'eliminar-la");
    expect(await prisma.session.count()).toBe(1);
  });

  it('a player gets 403 and a missing session 404', async () => {
    const s = await session(8);

    expect((await request(app).delete(url(`/${s.id}`)).set(as('laia'))).status).toBe(403);
    expect((await request(app).delete(url('/0190f0a0-0000-7000-8000-000000000000')).set(as('miquel'))).status).toBe(404);
  });
});
