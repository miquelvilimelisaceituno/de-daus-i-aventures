import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app';
import { searchKey } from '../src/db/search-key';
import { prisma } from '../src/db/prisma';
import type { EntityType } from '../src/generated/prisma/enums';
import { MAP_PAIR } from '../src/schemas/entities.schemas';
import { ONLY_LOCATIONS_ON_MAP } from '../src/services/entities.service';
import { resetDb } from './helpers/db';

// F6 · Mapa (HU-60–65, D59): les coordenades dels llocs i la imatge del mapa.
// No hi ha rutes noves: són camps de les entitats i de la campanya.

const app = createApp();

// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (uid: string) => ({ Authorization: `Bearer test:${uid}` });

let cid: string;
const entitiesUrl = (path = '') => `/api/campaigns/${cid}/entities${path}`;

/** Les dades es preparen amb Prisma; l'API només es fa servir per a l'acció que es prova. */
function entity(
  name: string,
  type: EntityType,
  extra: { isSecret?: boolean; mapX?: number; mapY?: number } = {},
) {
  return prisma.entity.create({
    data: { campaignId: cid, type, name, searchName: searchKey(name), isSecret: false, ...extra },
  });
}

const pinOf = async (id: string) => {
  const { mapX, mapY } = await prisma.entity.findUniqueOrThrow({ where: { id } });
  return { mapX, mapY };
};

beforeEach(async () => {
  await resetDb();
  await prisma.user.createMany({
    data: [
      { id: 'miquel', name: 'Miquel' },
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

describe('creating a location on the map (HU-62)', () => {
  it('the master creates a location with its pin', async () => {
    const res = await request(app)
      .post(entitiesUrl())
      .set(as('miquel'))
      .send({ type: 'location', name: 'Yrrossa', mapX: 41.5, mapY: 52 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Yrrossa', mapX: 41.5, mapY: 52, isSecret: true });
  });

  it('without coordinates, the location has no pin', async () => {
    const res = await request(app).post(entitiesUrl()).set(as('miquel')).send({ type: 'location', name: 'Yrrossa' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ mapX: null, mapY: null });
  });

  it.each([0, 100])('the edges of the image (%p) are valid', async (edge) => {
    const res = await request(app)
      .post(entitiesUrl())
      .set(as('miquel'))
      .send({ type: 'location', name: 'Vora', mapX: edge, mapY: edge });

    expect(res.status).toBe(201);
  });

  it('an NPC with coordinates → 400 and nothing is created', async () => {
    const res = await request(app)
      .post(entitiesUrl())
      .set(as('miquel'))
      .send({ type: 'npc', name: 'Guerad', mapX: 10, mapY: 10 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(ONLY_LOCATIONS_ON_MAP);
    expect(await prisma.entity.count()).toBe(0);
  });

  it('a player → 403 before the coordinates are checked', async () => {
    const res = await request(app)
      .post(entitiesUrl())
      .set(as('laia'))
      .send({ type: 'npc', name: 'Guerad', mapX: 10, mapY: 10 });

    expect(res.status).toBe(403);
  });
});

describe('moving, placing and removing a pin (HU-62, HU-63, HU-65)', () => {
  it('the master places a location without a pin', async () => {
    const yrrossa = await entity('Yrrossa', 'location');

    const res = await request(app).patch(entitiesUrl(`/${yrrossa.id}`)).set(as('miquel')).send({ mapX: 41.5, mapY: 52 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ mapX: 41.5, mapY: 52 });
    expect(await pinOf(yrrossa.id)).toEqual({ mapX: 41.5, mapY: 52 });
  });

  it('the master moves a pin', async () => {
    const yrrossa = await entity('Yrrossa', 'location', { mapX: 41.5, mapY: 52 });

    const res = await request(app).patch(entitiesUrl(`/${yrrossa.id}`)).set(as('miquel')).send({ mapX: 60, mapY: 20.25 });

    expect(res.status).toBe(200);
    expect(await pinOf(yrrossa.id)).toEqual({ mapX: 60, mapY: 20.25 });
  });

  it('the master removes a location from the map with both coordinates at null', async () => {
    const yrrossa = await entity('Yrrossa', 'location', { mapX: 41.5, mapY: 52 });

    const res = await request(app)
      .patch(entitiesUrl(`/${yrrossa.id}`))
      .set(as('miquel'))
      .send({ mapX: null, mapY: null });

    expect(res.status).toBe(200);
    expect(await pinOf(yrrossa.id)).toEqual({ mapX: null, mapY: null });
  });

  it('editing other fields keeps the pin', async () => {
    const yrrossa = await entity('Yrrossa', 'location', { mapX: 41.5, mapY: 52 });

    await request(app).patch(entitiesUrl(`/${yrrossa.id}`)).set(as('miquel')).send({ name: 'Yrrosa' }).expect(200);

    expect(await pinOf(yrrossa.id)).toEqual({ mapX: 41.5, mapY: 52 });
  });

  it.each([
    [{ mapX: -1, mapY: 50 }, 'mapX'],
    [{ mapX: 50, mapY: 100.01 }, 'mapY'],
    [{ mapX: '50', mapY: 50 }, 'mapX'],
  ])('%p → 400 on %s, and the pin does not change', async (body, field) => {
    const yrrossa = await entity('Yrrossa', 'location', { mapX: 41.5, mapY: 52 });

    const res = await request(app).patch(entitiesUrl(`/${yrrossa.id}`)).set(as('miquel')).send(body);

    expect(res.status).toBe(400);
    expect(res.body.fields[field]).toBeDefined();
    expect(await pinOf(yrrossa.id)).toEqual({ mapX: 41.5, mapY: 52 });
  });

  it.each([
    { mapX: 50 },
    { mapY: 50 },
    { mapX: 50, mapY: null },
    { mapX: null, mapY: 50 },
  ])('half a pin (%p) → 400', async (body) => {
    const yrrossa = await entity('Yrrossa', 'location', { mapX: 41.5, mapY: 52 });

    const res = await request(app).patch(entitiesUrl(`/${yrrossa.id}`)).set(as('miquel')).send(body);

    expect(res.status).toBe(400);
    expect(res.body.fields.mapY).toContain(MAP_PAIR);
    expect(await pinOf(yrrossa.id)).toEqual({ mapX: 41.5, mapY: 52 });
  });

  it('an NPC cannot be placed on the map → 400', async () => {
    const guerad = await entity('Guerad', 'npc');

    const res = await request(app).patch(entitiesUrl(`/${guerad.id}`)).set(as('miquel')).send({ mapX: 10, mapY: 10 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(ONLY_LOCATIONS_ON_MAP);
  });

  it('a location with a pin cannot become an NPC unless the pin is removed at the same time', async () => {
    const lloc = await entity('El Gentil-Nan', 'location', { mapX: 41.5, mapY: 52 });

    const keepsPin = await request(app).patch(entitiesUrl(`/${lloc.id}`)).set(as('miquel')).send({ type: 'npc' });
    expect(keepsPin.status).toBe(400);
    expect(keepsPin.body.error).toBe(ONLY_LOCATIONS_ON_MAP);

    const dropsPin = await request(app)
      .patch(entitiesUrl(`/${lloc.id}`))
      .set(as('miquel'))
      .send({ type: 'npc', mapX: null, mapY: null });
    expect(dropsPin.status).toBe(200);
    expect(dropsPin.body).toMatchObject({ type: 'npc', mapX: null, mapY: null });
  });

  it('a player moving a revealed location → 403 and the pin does not change', async () => {
    const yrrossa = await entity('Yrrossa', 'location', { mapX: 41.5, mapY: 52 });

    const res = await request(app).patch(entitiesUrl(`/${yrrossa.id}`)).set(as('laia')).send({ mapX: 10, mapY: 10 });

    expect(res.status).toBe(403);
    expect(await pinOf(yrrossa.id)).toEqual({ mapX: 41.5, mapY: 52 });
  });

  it('a player moving a secret location → 404, as if it did not exist', async () => {
    const preso = await entity('La presó secreta', 'location', { isSecret: true, mapX: 20, mapY: 30 });

    const res = await request(app).patch(entitiesUrl(`/${preso.id}`)).set(as('laia')).send({ mapX: 10, mapY: 10 });

    expect(res.status).toBe(404);
  });
});

describe('reading the pins (HU-60)', () => {
  it('the player gets the pins of the revealed locations only', async () => {
    await entity('Yrrossa', 'location', { mapX: 41.5, mapY: 52 });
    await entity('La presó secreta', 'location', { isSecret: true, mapX: 20, mapY: 30 });

    const res = await request(app).get(entitiesUrl('?type=location')).set(as('laia'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([expect.objectContaining({ name: 'Yrrossa', mapX: 41.5, mapY: 52 })]);
  });
});

describe('the map image (HU-61)', () => {
  const campaignUrl = () => `/api/campaigns/${cid}`;
  const MAP = 'https://de-daus-i-aventures.vercel.app/campanya/planicies-zemnianes.jpg';

  it('the master sets the map image and every member sees it', async () => {
    const res = await request(app).patch(campaignUrl()).set(as('miquel')).send({ mapImageUrl: MAP });
    expect(res.status).toBe(200);
    expect(res.body.mapImageUrl).toBe(MAP);

    const player = await request(app).get(campaignUrl()).set(as('laia'));
    expect(player.body.mapImageUrl).toBe(MAP);
  });

  it('a new campaign has no map image', async () => {
    const res = await request(app).get(campaignUrl()).set(as('laia'));
    expect(res.body.mapImageUrl).toBeNull();
  });

  it('the master removes the map image with null', async () => {
    await prisma.campaign.update({ where: { id: cid }, data: { mapImageUrl: MAP } });

    const res = await request(app).patch(campaignUrl()).set(as('miquel')).send({ mapImageUrl: null });

    expect(res.status).toBe(200);
    expect(res.body.mapImageUrl).toBeNull();
  });

  it.each(['campanya/mapa.jpg', 'ftp://exemple.cat/mapa.jpg', `https://exemple.cat/${'a'.repeat(500)}.jpg`])(
    '%s → 400',
    async (mapImageUrl) => {
      const res = await request(app).patch(campaignUrl()).set(as('miquel')).send({ mapImageUrl });

      expect(res.status).toBe(400);
      expect(res.body.fields.mapImageUrl).toBeDefined();
    },
  );

  it('a player → 403 and the image does not change', async () => {
    const res = await request(app).patch(campaignUrl()).set(as('laia')).send({ mapImageUrl: MAP });

    expect(res.status).toBe(403);
    const campaign = await prisma.campaign.findUniqueOrThrow({ where: { id: cid } });
    expect(campaign.mapImageUrl).toBeNull();
  });
});
