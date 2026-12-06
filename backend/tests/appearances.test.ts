import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/db/prisma';
import { searchKey } from '../src/db/search-key';
import type { EncounterStatus, EntityType } from '../src/generated/prisma/enums';
import { HAS_APPEARANCES, TYPE_HAS_APPEARANCES } from '../src/services/entities.service';
import { resetDb } from './helpers/db';

// Aparicions d'una entitat al diari (HU-34) i el que en depèn al compendi (HU-35, D53).

const app = createApp();

// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (uid: string) => ({ Authorization: `Bearer test:${uid}` });

let cid: string;
let sessionIds: string[];
const url = (path = '') => `/api/campaigns/${cid}/entities${path}`;
const titles = (body: { title: string }[]) => body.map((e) => e.title);

// Les dades es preparen amb Prisma; l'API només es fa servir per a l'acció que es prova.

function entity(type: EntityType, name: string, isSecret = false) {
  return prisma.entity.create({ data: { campaignId: cid, type, name, searchName: searchKey(name), isSecret } });
}

/** Un encontre de la sessió 1 o 2, amb el lloc i els participants. */
function encounter(
  session: 1 | 2,
  position: number,
  title: string,
  extra: { status?: EncounterStatus; locationId?: string; participantIds?: string[] } = {},
) {
  const { status = 'played', locationId, participantIds = [] } = extra;
  return prisma.encounter.create({
    data: {
      campaignId: cid,
      sessionId: sessionIds[session - 1],
      position,
      title,
      type: 'combat',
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
  sessionIds = [];
  for (const number of [1, 2]) {
    const session = await prisma.session.create({
      data: { campaignId: cid, number, title: `Sessió ${number}`, startsAt: new Date('2026-11-28T17:00:00Z') },
    });
    sessionIds.push(session.id);
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/campaigns/:cid/entities/:id/appearances (HU-34)', () => {
  it('lists the encounters where the entity is the location or a participant, in chronicle order', async () => {
    const bridge = await entity('location', 'El pont de Ponent');
    const brugal = await entity('npc', 'Brugal el Vell');
    await encounter(2, 1, 'Fugida pel pont', { locationId: bridge.id });
    await encounter(1, 2, 'Emboscada al pont', { locationId: bridge.id, participantIds: [brugal.id] });
    await encounter(1, 1, 'Arribada');
    await encounter(2, 2, 'Pla secret', { status: 'planned', locationId: bridge.id });

    const master = await request(app).get(url(`/${bridge.id}/appearances`)).set(as('miquel'));
    expect(master.status).toBe(200);
    expect(titles(master.body)).toEqual(['Emboscada al pont', 'Fugida pel pont', 'Pla secret']);
    expect(master.body[0]).toMatchObject({ session: { number: 1 }, location: { name: 'El pont de Ponent' } });

    const asParticipant = await request(app).get(url(`/${brugal.id}/appearances`)).set(as('miquel'));
    expect(titles(asParticipant.body)).toEqual(['Emboscada al pont']);
  });

  it('a player only gets played encounters, without secret entities inside them', async () => {
    const brugal = await entity('npc', 'Brugal el Vell');
    const hand = await entity('faction', 'La Mà Negra', true);
    await encounter(1, 1, 'Emboscada al pont', { participantIds: [brugal.id, hand.id] });
    await encounter(1, 2, 'Pla secret', { status: 'planned', participantIds: [brugal.id] });

    const res = await request(app).get(url(`/${brugal.id}/appearances`)).set(as('laia'));

    expect(res.status).toBe(200);
    expect(titles(res.body)).toEqual(['Emboscada al pont']);
    expect(res.body[0].participants.map((p: { name: string }) => p.name)).toEqual(['Brugal el Vell']);
  });

  it('an entity without appearances → empty list', async () => {
    const brugal = await entity('npc', 'Brugal el Vell');
    const res = await request(app).get(url(`/${brugal.id}/appearances`)).set(as('laia'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('a secret entity does not exist for a player (404), even with played appearances', async () => {
    const hand = await entity('faction', 'La Mà Negra', true);
    await encounter(1, 1, 'Emboscada al pont', { participantIds: [hand.id] });

    expect((await request(app).get(url(`/${hand.id}/appearances`)).set(as('laia'))).status).toBe(404);
    expect((await request(app).get(url(`/${hand.id}/appearances`)).set(as('miquel'))).status).toBe(200);
  });

  it('an id that is not a UUID or does not exist → 404; someone who is not a member → 403', async () => {
    const brugal = await entity('npc', 'Brugal el Vell');
    expect((await request(app).get(url('/12/appearances')).set(as('miquel'))).status).toBe(404);
    expect((await request(app).get(url(`/${crypto.randomUUID()}/appearances`)).set(as('miquel'))).status).toBe(404);
    expect((await request(app).get(url(`/${brugal.id}/appearances`)).set(as('anna'))).status).toBe(403);
  });
});

describe('DELETE an entity that appears in the diary (HU-35, D6)', () => {
  it('as a location or a participant, even in a planned encounter → 409, and the entity is kept', async () => {
    const bridge = await entity('location', 'El pont de Ponent');
    const brugal = await entity('npc', 'Brugal el Vell');
    await encounter(1, 1, 'Emboscada al pont', { status: 'planned', locationId: bridge.id, participantIds: [brugal.id] });

    for (const id of [bridge.id, brugal.id]) {
      const res = await request(app).delete(url(`/${id}`)).set(as('miquel'));
      expect(res.status).toBe(409);
      expect(res.body.error).toBe(HAS_APPEARANCES);
    }
    expect(await prisma.entity.count()).toBe(2);
  });

  it('can be deleted once it no longer appears in any encounter', async () => {
    const brugal = await entity('npc', 'Brugal el Vell');
    const created = await encounter(1, 1, 'Emboscada al pont', { participantIds: [brugal.id] });
    await prisma.encounter.delete({ where: { id: created.id } });

    expect((await request(app).delete(url(`/${brugal.id}`)).set(as('miquel'))).status).toBe(204);
  });

  it('a player still gets 403, not 409', async () => {
    const brugal = await entity('npc', 'Brugal el Vell');
    await encounter(1, 1, 'Emboscada al pont', { participantIds: [brugal.id] });

    expect((await request(app).delete(url(`/${brugal.id}`)).set(as('laia'))).status).toBe(403);
  });

  it('the database also refuses it (NO ACTION), in case two requests arrive at the same time', async () => {
    const brugal = await entity('npc', 'Brugal el Vell');
    await encounter(1, 1, 'Emboscada al pont', { participantIds: [brugal.id] });

    await expect(prisma.entity.delete({ where: { id: brugal.id } })).rejects.toThrow();
  });
});

describe('PATCH the type of an entity that appears in the diary (D53)', () => {
  it('changing the type → 409; the rest of the fields can still be edited', async () => {
    const bridge = await entity('location', 'El pont de Ponent');
    const brugal = await entity('npc', 'Brugal el Vell');
    await encounter(1, 1, 'Emboscada al pont', { status: 'planned', locationId: bridge.id, participantIds: [brugal.id] });

    for (const [id, type] of [
      [bridge.id, 'npc'],
      [brugal.id, 'location'],
      [brugal.id, 'faction'],
    ]) {
      const res = await request(app).patch(url(`/${id}`)).set(as('miquel')).send({ type });
      expect(res.status).toBe(409);
      expect(res.body.error).toBe(TYPE_HAS_APPEARANCES);
    }

    const renamed = await request(app)
      .patch(url(`/${brugal.id}`))
      .set(as('miquel'))
      .send({ type: 'npc', name: 'Brugal el Savi' });
    expect(renamed.status).toBe(200);
    expect(renamed.body).toMatchObject({ type: 'npc', name: 'Brugal el Savi' });
  });

  it('an entity without appearances can change its type', async () => {
    const brugal = await entity('npc', 'Brugal el Vell');
    const res = await request(app).patch(url(`/${brugal.id}`)).set(as('miquel')).send({ type: 'faction' });
    expect(res.status).toBe(200);
    expect(res.body.type).toBe('faction');
  });

  it('the database also refuses changing the type of a location in use (ON UPDATE NO ACTION)', async () => {
    const bridge = await entity('location', 'El pont de Ponent');
    await encounter(1, 1, 'Emboscada al pont', { locationId: bridge.id });

    await expect(prisma.entity.update({ where: { id: bridge.id }, data: { type: 'npc' } })).rejects.toThrow();
  });
});

describe('Two requests at the same time (the FK of the database → 409, not 500)', () => {
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  it('a delete that arrives while an encounter with the entity is being saved → 409', async () => {
    const brugal = await entity('npc', 'Brugal el Vell');

    // Una altra petició desa un encontre amb el Brugal, però encara no ha acabat (transacció oberta).
    let finish!: () => void;
    const finished = new Promise<void>((resolve) => (finish = resolve));
    let saved!: () => void;
    const savedOnce = new Promise<void>((resolve) => (saved = resolve));
    const otherRequest = prisma.$transaction(
      async (tx) => {
        await tx.encounter.create({
          data: {
            campaignId: cid,
            sessionId: sessionIds[0],
            position: 1,
            title: 'Emboscada al pont',
            type: 'combat',
            participants: { create: [{ entityId: brugal.id }] },
          },
        });
        saved();
        await finished;
      },
      { timeout: 10_000 },
    );
    await savedOnce;

    // El DELETE encara no veu l'encontre: la comprovació passa i es queda esperant la fila.
    // 1 s de marge perquè hi arribi també a la CI, on cada consulta a Neon triga ~0,1 s. Si hi
    // arribés tard, veuria l'encontre i el resultat seria el mateix 409, pel camí normal.
    const deleting = request(app).delete(url(`/${brugal.id}`)).set(as('miquel')).then((res) => res);
    await wait(1000);
    finish();
    await otherRequest;

    const res = await deleting;
    expect(res.status).toBe(409);
    expect(res.body.error).toBe(HAS_APPEARANCES);
    expect(await prisma.entity.count()).toBe(1);
  });
});
