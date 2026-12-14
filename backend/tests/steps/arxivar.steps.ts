import path from 'node:path';
import { afterAll, beforeEach, expect } from '@jest/globals';
import { defineFeature, loadFeature, type DefineStepFunction } from 'jest-cucumber';
import request, { type Response } from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { resetDb } from '../helpers/db';

const feature = loadFeature(path.join(__dirname, '../../../features/arxivar.feature'));
const app = createApp();

// Als escenaris els usuaris tenen nom («Laia»); el seu uid de prova és el nom en minúscules.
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

  const createEntity = (name: string) =>
    request(app).post(`/api/campaigns/${cid}/entities`).set(as(name)).send({ type: 'npc', name: 'PNJ de prova' });

  // Passos que comparteixen els escenaris ----------------------------------------

  const background = (given: DefineStepFunction) => {
    given(
      /^la campanya "(.*)" amb el màster "(.*)" i la jugadora "(.*)"$/,
      async (campaign: string, master: string, player: string) => {
        await prisma.user.createMany({
          data: [
            { id: uid(master), name: master },
            { id: uid(player), name: player },
          ],
        });
        const created = await prisma.campaign.create({
          data: {
            name: campaign,
            inviteCode: 'PROVA001',
            memberships: {
              create: [
                { userId: uid(master), role: 'master' },
                { userId: uid(player), role: 'player' },
              ],
            },
          },
        });
        cid = created.id;
      },
    );
  };

  const archives = (when: DefineStepFunction) =>
    when(/^(?:el|la) "(.*)" arxiva la campanya$/, async (name: string) => {
      res = await request(app).post(`/api/campaigns/${cid}/archive`).set(as(name));
    });

  const responseCode = (then: DefineStepFunction) =>
    then(/^la resposta té el codi (\d+)$/, (code: string) => {
      expect(res.status).toBe(Number(code));
    });

  // Escenaris ---------------------------------------------------------------------

  test('El màster arxiva la campanya', ({ given, when, then, and }) => {
    background(given);
    archives(when);
    responseCode(then);

    and(/^la "(.*)" continua veient "(.*)" a les seves campanyes, arxivada$/, async (name: string, campaign: string) => {
      const mine = await request(app).get('/api/campaigns').set(as(name));
      expect(mine.body).toEqual([expect.objectContaining({ name: campaign, archivedAt: expect.any(String) })]);
    });

    and(/^el "(.*)" ja no pot crear entitats a la campanya$/, async (name: string) => {
      expect((await createEntity(name)).status).toBe(409);
    });
  });

  test('Una jugadora no pot arxivar la campanya', ({ given, when, then, and }) => {
    background(given);
    archives(when);
    responseCode(then);

    and('la campanya no està arxivada', async () => {
      expect((await prisma.campaign.findUniqueOrThrow({ where: { id: cid } })).archivedAt).toBeNull();
    });
  });

  test('El màster la desarxiva', ({ given, when, then, and }) => {
    background(given);

    given(/^el "(.*)" ha arxivat la campanya$/, async (name: string) => {
      await request(app).post(`/api/campaigns/${cid}/archive`).set(as(name)).expect(200);
    });

    when(/^el "(.*)" desarxiva la campanya$/, async (name: string) => {
      res = await request(app).post(`/api/campaigns/${cid}/unarchive`).set(as(name));
    });

    responseCode(then);

    and(/^el "(.*)" torna a poder crear entitats a la campanya$/, async (name: string) => {
      expect((await createEntity(name)).status).toBe(201);
    });
  });
});
