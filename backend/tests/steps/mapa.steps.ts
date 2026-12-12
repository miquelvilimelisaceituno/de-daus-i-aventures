import path from 'node:path';
import { afterAll, beforeEach, expect } from '@jest/globals';
import { defineFeature, loadFeature, type DefineStepFunction } from 'jest-cucumber';
import request, { type Response } from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { searchKey } from '../../src/db/search-key';
import { resetDb } from '../helpers/db';

const feature = loadFeature(path.join(__dirname, '../../../features/mapa.feature'));
const app = createApp();

// Als escenaris els usuaris tenen nom («Pau»); el seu uid de prova és el nom en minúscules.
const uid = (name: string) => name.toLowerCase();
// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (name: string) => ({ Authorization: `Bearer test:${uid(name)}` });

defineFeature(feature, (test) => {
  let res: Response;
  let cid: string;

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const url = (rest = '') => `/api/campaigns/${cid}${rest}`;
  const named = (name: string) => prisma.entity.findFirstOrThrow({ where: { campaignId: cid, name } });
  const entity = (name: string, type: 'location' | 'npc', isSecret: boolean) =>
    prisma.entity.create({ data: { campaignId: cid, type, name, searchName: searchKey(name), isSecret } });

  // Passos que comparteixen els escenaris ----------------------------------------
  // Les dades es preparen amb Prisma: l'API només es fa servir per a l'acció que es prova.

  const background = (given: DefineStepFunction, and: DefineStepFunction) => {
    given(
      /^la campanya "(.*)" amb el màster "(.*)" i el jugador "(.*)"$/,
      async (name: string, master: string, player: string) => {
        await prisma.user.createMany({
          data: [
            { id: uid(master), name: master },
            { id: uid(player), name: player },
          ],
        });
        const campaign = await prisma.campaign.create({
          data: {
            name,
            inviteCode: 'DRAC2024',
            memberships: {
              create: [
                { userId: uid(master), role: 'master' },
                { userId: uid(player), role: 'player' },
              ],
            },
          },
        });
        cid = campaign.id;
      },
    );
    and(/^el lloc revelat "(.*)" i el lloc secret "(.*)", sense pin$/, async (revealed: string, secret: string) => {
      await entity(revealed, 'location', false);
      await entity(secret, 'location', true);
    });
  };

  /** Clicar o arrossegar al mapa: el frontend envia el PATCH de l'entitat amb x i y en percentatge. */
  const places = (step: DefineStepFunction) =>
    step(/^el "(.*)" (?:posa|ha posat) "(.*)" a x (.*) i y (.*)$/, async (who: string, name: string, x: string, y: string) => {
      res = await request(app)
        .patch(url(`/entities/${(await named(name)).id}`))
        .set(as(who))
        .send({ mapX: Number(x), mapY: Number(y) });
    });

  const pinIs = (step: DefineStepFunction) =>
    step(/^"(.*)" (?:és al mapa|continua) a x (.*) i y (.*)$/, async (name: string, x: string, y: string) => {
      expect(await named(name)).toMatchObject({ mapX: Number(x), mapY: Number(y) });
    });

  const validationError = (step: DefineStepFunction) =>
    step("rep un error de validació", () => {
      expect(res.status).toBe(400);
    });

  // Escenaris -------------------------------------------------------------------

  test('Posar un lloc al mapa', ({ given, and, when, then }) => {
    background(given, and);
    places(when);
    pinIs(then);
  });

  test('Coordenades fora del mapa', ({ given, and, when, then }) => {
    background(given, and);
    places(when);
    validationError(then);
    and(/^"(.*)" continua sense pin$/, async (name: string) => {
      expect(await named(name)).toMatchObject({ mapX: null, mapY: null });
    });
  });

  test('Només els llocs van al mapa', ({ given, and, when, then }) => {
    background(given, and);
    given(/^el PNJ revelat "(.*)"$/, async (name: string) => {
      await entity(name, 'npc', false);
    });
    places(when);
    validationError(then);
  });

  test("El jugador no veu el pin d'un lloc secret", ({ given, and, when, then }) => {
    background(given, and);
    places(given);
    when(/^el "(.*)" demana els llocs$/, async (who: string) => {
      res = await request(app).get(url('/entities?type=location')).set(as(who));
      expect(res.status).toBe(200);
    });
    then(/^veu "(.*)" però no "(.*)"$/, (visible: string, hidden: string) => {
      const names = res.body.map((e: { name: string }) => e.name);
      expect(names).toContain(visible);
      expect(names).not.toContain(hidden);
    });
  });

  test('Un jugador no pot moure pins', ({ given, and, when, then }) => {
    background(given, and);
    places(given);
    places(when);
    then('rep un «no permès»', () => {
      expect(res.status).toBe(403);
    });
    pinIs(and);
  });

  test('Triar la imatge del mapa', ({ given, and, when, then }) => {
    background(given, and);
    when(/^el "(.*)" posa la imatge del mapa "(.*)"$/, async (who: string, mapImageUrl: string) => {
      res = await request(app).patch(url()).set(as(who)).send({ mapImageUrl });
      expect(res.status).toBe(200);
    });
    then(/^el "(.*)" veu la campanya amb la imatge del mapa "(.*)"$/, async (who: string, mapImageUrl: string) => {
      const campaign = await request(app).get(url()).set(as(who));
      expect(campaign.body.mapImageUrl).toBe(mapImageUrl);
    });
  });
});
