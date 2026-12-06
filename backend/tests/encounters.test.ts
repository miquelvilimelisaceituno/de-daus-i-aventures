import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { searchKey } from '../src/db/search-key';
import type { EncounterStatus, EntityType, SessionStatus } from '../src/generated/prisma/enums';
import {
  INVALID_LOCATION,
  INVALID_ORDER,
  INVALID_PARTICIPANTS,
  SESSION_CANCELLED,
  SESSION_NOT_FOUND,
} from '../src/services/encounters.service';
import { resetDb } from './helpers/db';

const app = createApp();

// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (uid: string) => ({ Authorization: `Bearer test:${uid}` });

let cid: string;
const url = (path = '') => `/api/campaigns/${cid}/encounters${path}`;
const orderUrl = (sessionId: string) => `/api/campaigns/${cid}/sessions/${sessionId}/encounters/order`;
const titles = (body: { title: string }[]) => body.map((e) => e.title);
const names = (entities: { name: string }[]) => entities.map((e) => e.name);

// Les dades es preparen amb Prisma; l'API només es fa servir per a l'acció que es prova.

function session(number: number, status: SessionStatus = 'scheduled', campaignId = cid) {
  return prisma.session.create({
    data: { campaignId, number, title: `Sessió ${number}`, startsAt: new Date('2026-11-28T17:00:00Z'), status },
  });
}

function entity(type: EntityType, name: string, extra: { isSecret?: boolean; archivedAt?: Date; campaignId?: string } = {}) {
  const { campaignId = cid, isSecret = false, archivedAt } = extra;
  return prisma.entity.create({ data: { campaignId, type, name, searchName: searchKey(name), isSecret, archivedAt } });
}

function encounter(
  sessionId: string,
  title: string,
  extra: { position?: number; status?: EncounterStatus; type?: 'combat' | 'social'; locationId?: string; participantIds?: string[] } = {},
) {
  const { position = 1, status = 'planned', type = 'combat', locationId, participantIds = [] } = extra;
  return prisma.encounter.create({
    data: {
      campaignId: cid,
      sessionId,
      position,
      title,
      type,
      status,
      locationId,
      participants: { create: participantIds.map((entityId) => ({ entityId })) },
    },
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

/** Una altra campanya, amb la seva sessió i les seves entitats (D30). */
async function otherCampaign() {
  const other = await prisma.campaign.create({
    data: { name: 'Una altra', inviteCode: 'ALTRA222', memberships: { create: [{ userId: 'anna', role: 'master' }] } },
  });
  return other.id;
}

describe('POST /api/campaigns/:cid/encounters (HU-21)', () => {
  it('the master creates a planned encounter with a location and participants, at the end of the session', async () => {
    const s1 = await session(1);
    await encounter(s1.id, 'Arribada', { position: 1 });
    await encounter(s1.id, 'Taverna', { position: 2 });
    const bridge = await entity('location', 'El pont de Ponent');
    const brugal = await entity('npc', 'Brugal el Vell');
    const hand = await entity('faction', 'La Mà Negra', { isSecret: true });

    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({
        sessionId: s1.id,
        title: '  Emboscada al pont ',
        type: 'combat',
        locationId: bridge.id,
        participantIds: [hand.id, brugal.id, brugal.id],
      });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      sessionId: s1.id,
      session: { number: 1, title: 'Sessió 1' },
      position: 3,
      title: 'Emboscada al pont',
      type: 'combat',
      status: 'planned',
      location: { id: bridge.id, name: 'El pont de Ponent', type: 'location', isSecret: false },
    });
    // En ordre de nom, i un id repetit només una vegada.
    expect(names(res.body.participants)).toEqual(['Brugal el Vell', 'La Mà Negra']);
  });

  it('starts at position 1 in an empty session and can be created as played', async () => {
    const s1 = await session(1);
    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ sessionId: s1.id, title: 'Pròleg', type: 'social', status: 'played' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ position: 1, status: 'played', location: null, participants: [] });
  });

  it('rejects a location that is not a location, is archived or belongs to another campaign (400)', async () => {
    const s1 = await session(1);
    const npc = await entity('npc', 'Brugal el Vell');
    const archived = await entity('location', 'La torre caiguda', { archivedAt: new Date() });
    const foreign = await entity('location', 'Lluny', { campaignId: await otherCampaign() });

    for (const locationId of [npc.id, archived.id, foreign.id, crypto.randomUUID()]) {
      const res = await request(app)
        .post(url())
        .set(as('miquel'))
        .send({ sessionId: s1.id, title: 'Emboscada', type: 'combat', locationId });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe(INVALID_LOCATION);
    }
    expect(await prisma.encounter.count()).toBe(0);
  });

  it('rejects participants that are locations, archived or from another campaign (400)', async () => {
    const s1 = await session(1);
    const brugal = await entity('npc', 'Brugal el Vell');
    const bridge = await entity('location', 'El pont de Ponent');
    const archived = await entity('faction', 'Els Oblidats', { archivedAt: new Date() });
    const foreign = await entity('npc', 'Estranger', { campaignId: await otherCampaign() });

    for (const bad of [bridge.id, archived.id, foreign.id]) {
      const res = await request(app)
        .post(url())
        .set(as('miquel'))
        .send({ sessionId: s1.id, title: 'Emboscada', type: 'combat', participantIds: [brugal.id, bad] });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe(INVALID_PARTICIPANTS);
    }
    expect(await prisma.encounter.count()).toBe(0);
  });

  it('rejects a session that does not exist or belongs to another campaign (400)', async () => {
    const foreign = await session(1, 'scheduled', await otherCampaign());

    for (const sessionId of [foreign.id, crypto.randomUUID()]) {
      const res = await request(app).post(url()).set(as('miquel')).send({ sessionId, title: 'Emboscada', type: 'combat' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe(SESSION_NOT_FOUND);
    }
  });

  it('rejects a cancelled session (409)', async () => {
    const cancelled = await session(1, 'cancelled');
    const res = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ sessionId: cancelled.id, title: 'Emboscada', type: 'combat' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe(SESSION_CANCELLED);
  });

  it('validates the body: required fields, types and unknown fields (400)', async () => {
    const s1 = await session(1);
    const missing = await request(app).post(url()).set(as('miquel')).send({ sessionId: s1.id });
    expect(missing.status).toBe(400);
    expect(Object.keys(missing.body.fields)).toEqual(expect.arrayContaining(['title', 'type']));

    const wrong = await request(app)
      .post(url())
      .set(as('miquel'))
      .send({ sessionId: 'no-uuid', title: 'X', type: 'duel', position: 4 });
    expect(wrong.status).toBe(400);
  });

  it('a player gets 403 even with an empty body', async () => {
    const res = await request(app).post(url()).set(as('laia')).send({});
    expect(res.status).toBe(403);
  });

  it('an archived campaign is read-only (409)', async () => {
    const s1 = await session(1);
    await prisma.campaign.update({ where: { id: cid }, data: { archivedAt: new Date() } });
    const res = await request(app).post(url()).set(as('miquel')).send({ sessionId: s1.id, title: 'X', type: 'combat' });
    expect(res.status).toBe(409);
  });
});

describe('GET /api/campaigns/:cid/encounters (HU-22, HU-24)', () => {
  it('lists by session number and position; the player only gets played encounters', async () => {
    const s1 = await session(1);
    const s2 = await session(2);
    await encounter(s2.id, 'Fugida', { position: 1, status: 'played' });
    await encounter(s1.id, 'Taverna', { position: 2, status: 'played' });
    await encounter(s1.id, 'Arribada', { position: 1, status: 'played' });
    await encounter(s2.id, 'Emboscada al pont', { position: 2, status: 'planned' });

    const master = await request(app).get(url()).set(as('miquel'));
    expect(titles(master.body)).toEqual(['Arribada', 'Taverna', 'Fugida', 'Emboscada al pont']);

    const player = await request(app).get(url()).set(as('laia'));
    expect(titles(player.body)).toEqual(['Arribada', 'Taverna', 'Fugida']);
  });

  it('filters by type, location, participant and session', async () => {
    const s1 = await session(1);
    const s2 = await session(2);
    const bridge = await entity('location', 'El pont de Ponent');
    const brugal = await entity('npc', 'Brugal el Vell');
    await encounter(s1.id, 'Arribada', { type: 'social', status: 'played' });
    await encounter(s1.id, 'Emboscada', { position: 2, locationId: bridge.id, status: 'played' });
    await encounter(s2.id, 'Taverna', { type: 'social', participantIds: [brugal.id], status: 'played' });

    const get = async (query: string) => titles((await request(app).get(url(query)).set(as('laia'))).body);
    expect(await get('?type=social')).toEqual(['Arribada', 'Taverna']);
    expect(await get(`?locationId=${bridge.id}`)).toEqual(['Emboscada']);
    expect(await get(`?participantId=${brugal.id}`)).toEqual(['Taverna']);
    expect(await get(`?sessionId=${s1.id}`)).toEqual(['Arribada', 'Emboscada']);
    expect(await get(`?sessionId=${s1.id}&type=social`)).toEqual(['Arribada']);
  });

  it('filters by status only for the master; the player always gets the played ones', async () => {
    const s1 = await session(1);
    await encounter(s1.id, 'Arribada', { status: 'played' });
    await encounter(s1.id, 'Emboscada', { position: 2 });

    const master = await request(app).get(url('?status=planned')).set(as('miquel'));
    expect(titles(master.body)).toEqual(['Emboscada']);

    const player = await request(app).get(url('?status=planned')).set(as('laia'));
    expect(titles(player.body)).toEqual(['Arribada']);
  });

  it('a player filtering by a secret entity gets nothing, so the filter reveals nothing', async () => {
    const s1 = await session(1);
    const crypt = await entity('location', 'La cripta', { isSecret: true });
    const hand = await entity('faction', 'La Mà Negra', { isSecret: true });
    await encounter(s1.id, 'Emboscada', { status: 'played', locationId: crypt.id, participantIds: [hand.id] });

    for (const query of [`?locationId=${crypt.id}`, `?participantId=${hand.id}`]) {
      expect((await request(app).get(url(query)).set(as('laia'))).body).toEqual([]);
      expect(titles((await request(app).get(url(query)).set(as('miquel'))).body)).toEqual(['Emboscada']);
    }
  });

  it('rejects filters that are not valid (400) and other campaigns (403)', async () => {
    expect((await request(app).get(url('?type=duel')).set(as('miquel'))).status).toBe(400);
    expect((await request(app).get(url('?sessionId=12')).set(as('miquel'))).status).toBe(400);
    expect((await request(app).get(url()).set(as('anna'))).status).toBe(403);
  });
});

describe('Visibility of secret entities inside an encounter (HU-32, CRUD §3.6)', () => {
  it('the player gets neither a secret location nor secret participants, nor isSecret', async () => {
    const s1 = await session(1);
    const crypt = await entity('location', 'La cripta', { isSecret: true });
    const brugal = await entity('npc', 'Brugal el Vell');
    const hand = await entity('faction', 'La Mà Negra', { isSecret: true });
    const created = await encounter(s1.id, 'Emboscada', {
      status: 'played',
      locationId: crypt.id,
      participantIds: [brugal.id, hand.id],
    });

    const player = await request(app).get(url(`/${created.id}`)).set(as('laia'));
    expect(player.status).toBe(200);
    expect(player.body.location).toBeNull();
    expect(player.body.participants).toEqual([{ id: brugal.id, type: 'npc', name: 'Brugal el Vell', archivedAt: null }]);
    expect(JSON.stringify(player.body)).not.toContain(crypt.id);
    expect(JSON.stringify(player.body)).not.toContain(hand.id);

    const master = await request(app).get(url(`/${created.id}`)).set(as('miquel'));
    expect(master.body.location).toMatchObject({ id: crypt.id, isSecret: true });
    expect(names(master.body.participants)).toEqual(['Brugal el Vell', 'La Mà Negra']);
  });

  it('archived entities still show in old encounters (HU-35)', async () => {
    const s1 = await session(1);
    const bridge = await entity('location', 'El pont de Ponent', { archivedAt: new Date() });
    const brugal = await entity('npc', 'Brugal el Vell', { archivedAt: new Date() });
    const created = await encounter(s1.id, 'Emboscada', { status: 'played', locationId: bridge.id, participantIds: [brugal.id] });

    const res = await request(app).get(url(`/${created.id}`)).set(as('laia'));
    expect(res.body.location.name).toBe('El pont de Ponent');
    expect(names(res.body.participants)).toEqual(['Brugal el Vell']);
  });
});

describe('GET /api/campaigns/:cid/encounters/:id', () => {
  it('a planned encounter does not exist for a player (404), but does for the master', async () => {
    const s1 = await session(1);
    const planned = await encounter(s1.id, 'Emboscada');

    expect((await request(app).get(url(`/${planned.id}`)).set(as('laia'))).status).toBe(404);
    expect((await request(app).get(url(`/${planned.id}`)).set(as('miquel'))).status).toBe(200);
  });

  it('an id that is not a UUID or from another campaign → 404', async () => {
    const otherId = await otherCampaign();
    const foreignSession = await session(1, 'scheduled', otherId);
    const foreign = await prisma.encounter.create({
      data: { campaignId: otherId, sessionId: foreignSession.id, position: 1, title: 'Lluny', type: 'combat' },
    });

    expect((await request(app).get(url('/12')).set(as('miquel'))).status).toBe(404);
    expect((await request(app).get(url(`/${foreign.id}`)).set(as('miquel'))).status).toBe(404);
  });
});

describe('PATCH /api/campaigns/:cid/encounters/:id (HU-22, HU-25)', () => {
  it('the master marks an encounter as played and back to planned', async () => {
    const s1 = await session(1);
    const created = await encounter(s1.id, 'Emboscada');

    const played = await request(app).patch(url(`/${created.id}`)).set(as('miquel')).send({ status: 'played' });
    expect(played.status).toBe(200);
    expect(played.body.status).toBe('played');

    const planned = await request(app).patch(url(`/${created.id}`)).set(as('miquel')).send({ status: 'planned' });
    expect(planned.body.status).toBe('planned');
  });

  it('replaces the participants and keeps the ones that are archived now; adding an archived one → 400', async () => {
    const s1 = await session(1);
    const bridge = await entity('location', 'El pont de Ponent');
    const brugal = await entity('npc', 'Brugal el Vell');
    const hand = await entity('faction', 'La Mà Negra');
    const created = await encounter(s1.id, 'Emboscada', { locationId: bridge.id, participantIds: [brugal.id] });
    // Arxivats després de fer servir-los: l'encontre els pot conservar.
    await prisma.entity.updateMany({ where: { id: { in: [bridge.id, brugal.id] } }, data: { archivedAt: new Date() } });

    const kept = await request(app)
      .patch(url(`/${created.id}`))
      .set(as('miquel'))
      .send({ title: 'Emboscada al pont', locationId: bridge.id, participantIds: [brugal.id, hand.id] });
    expect(kept.status).toBe(200);
    expect(names(kept.body.participants)).toEqual(['Brugal el Vell', 'La Mà Negra']);

    const removed = await request(app).patch(url(`/${created.id}`)).set(as('miquel')).send({ participantIds: [hand.id] });
    expect(names(removed.body.participants)).toEqual(['La Mà Negra']);

    const readded = await request(app)
      .patch(url(`/${created.id}`))
      .set(as('miquel'))
      .send({ participantIds: [hand.id, brugal.id] });
    expect(readded.status).toBe(400);
    expect(readded.body.error).toBe(INVALID_PARTICIPANTS);

    const noLocation = await request(app).patch(url(`/${created.id}`)).set(as('miquel')).send({ locationId: null });
    expect(noLocation.body.location).toBeNull();
    const archivedLocation = await request(app).patch(url(`/${created.id}`)).set(as('miquel')).send({ locationId: bridge.id });
    expect(archivedLocation.status).toBe(400);
    expect(archivedLocation.body.error).toBe(INVALID_LOCATION);
  });

  it('moves an encounter out of a cancelled session, to the end of the new one', async () => {
    const cancelled = await session(1, 'cancelled');
    const next = await session(2);
    await encounter(next.id, 'Arribada', { position: 1 });
    await encounter(next.id, 'Taverna', { position: 2 });
    const created = await encounter(cancelled.id, 'Emboscada');

    const res = await request(app).patch(url(`/${created.id}`)).set(as('miquel')).send({ sessionId: next.id });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ sessionId: next.id, position: 3, session: { number: 2 } });
  });

  it('keeps the position when the session does not change', async () => {
    const s1 = await session(1);
    await encounter(s1.id, 'Arribada', { position: 1 });
    const created = await encounter(s1.id, 'Emboscada', { position: 2 });

    const res = await request(app).patch(url(`/${created.id}`)).set(as('miquel')).send({ sessionId: s1.id, title: 'Emboscada!' });
    expect(res.body.position).toBe(2);
  });

  it('cannot move an encounter to a cancelled session (409) or to one that does not exist (400)', async () => {
    const s1 = await session(1);
    const cancelled = await session(2, 'cancelled');
    const created = await encounter(s1.id, 'Emboscada');

    const toCancelled = await request(app).patch(url(`/${created.id}`)).set(as('miquel')).send({ sessionId: cancelled.id });
    expect(toCancelled.status).toBe(409);
    expect(toCancelled.body.error).toBe(SESSION_CANCELLED);

    const toNowhere = await request(app).patch(url(`/${created.id}`)).set(as('miquel')).send({ sessionId: crypto.randomUUID() });
    expect(toNowhere.status).toBe(400);
    expect(toNowhere.body.error).toBe(SESSION_NOT_FOUND);
  });

  it('a player gets 403 on a played encounter and 404 on a planned one', async () => {
    const s1 = await session(1);
    const played = await encounter(s1.id, 'Arribada', { status: 'played' });
    const planned = await encounter(s1.id, 'Emboscada', { position: 2 });

    expect((await request(app).patch(url(`/${played.id}`)).set(as('laia')).send({})).status).toBe(403);
    expect((await request(app).patch(url(`/${planned.id}`)).set(as('laia')).send({ status: 'played' })).status).toBe(404);
  });
});

describe('DELETE /api/campaigns/:cid/encounters/:id', () => {
  it('the master deletes an encounter with its participants, but not the entities', async () => {
    const s1 = await session(1);
    const brugal = await entity('npc', 'Brugal el Vell');
    const created = await encounter(s1.id, 'Emboscada', { status: 'played', participantIds: [brugal.id] });

    expect((await request(app).delete(url(`/${created.id}`)).set(as('laia'))).status).toBe(403);
    expect((await request(app).delete(url(`/${created.id}`)).set(as('miquel'))).status).toBe(204);
    expect(await prisma.encounterEntity.count()).toBe(0);
    expect(await prisma.entity.count()).toBe(1);
  });
});

describe('PATCH /api/campaigns/:cid/sessions/:id/encounters/order (HU-22)', () => {
  it('the master reorders the encounters of a session', async () => {
    const s1 = await session(1);
    const a = await encounter(s1.id, 'Arribada', { position: 1 });
    const b = await encounter(s1.id, 'Taverna', { position: 2 });
    const c = await encounter(s1.id, 'Emboscada', { position: 3 });

    const res = await request(app).patch(orderUrl(s1.id)).set(as('miquel')).send({ ids: [c.id, a.id, b.id] });

    expect(res.status).toBe(200);
    expect(titles(res.body)).toEqual(['Emboscada', 'Arribada', 'Taverna']);
    expect(res.body.map((e: { position: number }) => e.position)).toEqual([1, 2, 3]);
  });

  it('rejects an order that misses, repeats or adds encounters (400)', async () => {
    const s1 = await session(1);
    const s2 = await session(2);
    const a = await encounter(s1.id, 'Arribada', { position: 1 });
    const b = await encounter(s1.id, 'Taverna', { position: 2 });
    const other = await encounter(s2.id, 'Fugida');

    for (const ids of [[a.id], [a.id, a.id], [a.id, b.id, other.id], [a.id, other.id]]) {
      const res = await request(app).patch(orderUrl(s1.id)).set(as('miquel')).send({ ids });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe(INVALID_ORDER);
    }
    expect((await request(app).patch(orderUrl(s1.id)).set(as('miquel')).send({ ids: [] })).status).toBe(400);
    // L'ordre no ha canviat.
    expect((await prisma.encounter.findUniqueOrThrow({ where: { id: b.id } })).position).toBe(2);
  });

  it('a player gets 403; a session that does not exist, 404; an archived campaign, 409', async () => {
    const s1 = await session(1);
    const a = await encounter(s1.id, 'Arribada');

    expect((await request(app).patch(orderUrl(s1.id)).set(as('laia')).send({ ids: [a.id] })).status).toBe(403);
    expect((await request(app).patch(orderUrl(crypto.randomUUID())).set(as('miquel')).send({ ids: [a.id] })).status).toBe(404);

    await prisma.campaign.update({ where: { id: cid }, data: { archivedAt: new Date() } });
    expect((await request(app).patch(orderUrl(s1.id)).set(as('miquel')).send({ ids: [a.id] })).status).toBe(409);
  });
});

describe('Database integrity of the diary (D30, D53)', () => {
  it('deleting a campaign removes its sessions, encounters, participants and entities in cascade', async () => {
    const s1 = await session(1);
    const bridge = await entity('location', 'El pont de Ponent');
    const brugal = await entity('npc', 'Brugal el Vell');
    await encounter(s1.id, 'Emboscada', { status: 'played', locationId: bridge.id, participantIds: [brugal.id] });

    await prisma.campaign.delete({ where: { id: cid } });

    expect(await prisma.encounterEntity.count()).toBe(0);
    expect(await prisma.encounter.count()).toBe(0);
    expect(await prisma.entity.count()).toBe(0);
    expect(await prisma.session.count()).toBe(0);
  });

  it('the database rejects a participant from another campaign and a location that is not a location', async () => {
    const s1 = await session(1);
    const created = await encounter(s1.id, 'Emboscada');
    const foreign = await entity('npc', 'Estranger', { campaignId: await otherCampaign() });
    const npc = await entity('npc', 'Brugal el Vell');

    await expect(
      prisma.encounterEntity.create({ data: { encounterId: created.id, entityId: foreign.id, campaignId: cid } }),
    ).rejects.toThrow();
    await expect(prisma.encounter.update({ where: { id: created.id }, data: { locationId: npc.id } })).rejects.toThrow();
  });
});
