import path from 'node:path';
import { afterAll, beforeEach, expect } from '@jest/globals';
import { defineFeature, loadFeature, type DefineStepFunction } from 'jest-cucumber';
import request, { type Response } from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { resetDb } from '../helpers/db';

const feature = loadFeature(path.join(__dirname, '../../../features/diari.feature'));
const app = createApp();

// Als escenaris els usuaris tenen nom («Pau»); el seu uid de prova és el nom en minúscules.
const uid = (name: string) => name.toLowerCase();
// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (name: string) => ({ Authorization: `Bearer test:${uid(name)}` });

const STATUS = { planificat: 'planned', jugat: 'played' } as const;
const LABEL = { planned: 'Planificat', played: 'Jugat' } as const;

defineFeature(feature, (test) => {
  let res: Response;
  let cid: string;
  let sessionIds: Record<number, string>;

  beforeEach(async () => {
    await resetDb();
    sessionIds = {};
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const url = (rest = '') => `/api/campaigns/${cid}/encounters${rest}`;
  const idOf = async (title: string) =>
    (await prisma.encounter.findFirstOrThrow({ where: { campaignId: cid, title } })).id;
  const titles = () => res.body.map((e: { title: string }) => e.title);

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

    and(
      /^la sessió (\d+) té l'encontre "(.*)" en estat "(planificat|jugat)"$/,
      async (number: string, title: string, status: keyof typeof STATUS) => {
        const session = await prisma.session.create({
          data: {
            campaignId: cid,
            number: Number(number),
            title: 'El pont de Ponent',
            startsAt: new Date('2026-11-28T17:00:00Z'),
          },
        });
        sessionIds[Number(number)] = session.id;
        await prisma.encounter.create({
          data: { campaignId: cid, sessionId: session.id, position: 1, title, type: 'combat', status: STATUS[status] },
        });
      },
    );
  };

  /** Obrir una sessió: la fitxa demana els seus encontres (D53). */
  const opensSession = (step: DefineStepFunction) =>
    step(/^el "(.*)" obre la sessió (\d+)$/, async (who: string, number: string) => {
      res = await request(app).get(url(`?sessionId=${sessionIds[Number(number)]}`)).set(as(who));
      expect(res.status).toBe(200);
    });

  const seesEncounter = (then: DefineStepFunction) =>
    then(/^veu l'encontre "(.*)"$/, (title: string) => {
      expect(titles()).toEqual([title]);
    });

  // Escenaris -------------------------------------------------------------------

  test('El màster veu els encontres planificats', ({ given, and, when, then }) => {
    background(given, and);
    opensSession(when);
    then(/^veu l'encontre "(.*)" marcat com a "(.*)"$/, (title: string, label: string) => {
      expect(titles()).toEqual([title]);
      expect(LABEL[res.body[0].status as keyof typeof LABEL]).toBe(label);
    });
  });

  test('El jugador no veu els encontres planificats', ({ given, and, when, then }) => {
    background(given, and);
    opensSession(when);
    then(/^no veu l'encontre "(.*)"$/, (title: string) => {
      expect(titles()).not.toContain(title);
    });
  });

  test('El jugador accedeix per URL directa', ({ given, and, when, then }) => {
    background(given, and);
    when(/^el "(.*)" obre l'adreça de l'encontre "(.*)"$/, async (who: string, title: string) => {
      res = await request(app).get(url(`/${await idOf(title)}`)).set(as(who));
    });
    then('rep un «no trobat»', () => {
      expect(res.status).toBe(404);
    });
  });

  test('Marcar un encontre com a jugat', ({ given, and, when, then }) => {
    background(given, and);
    when(/^el "(.*)" marca "(.*)" com a "Jugat"$/, async (who: string, title: string) => {
      const marked = await request(app).patch(url(`/${await idOf(title)}`)).set(as(who)).send({ status: 'played' });
      expect(marked.status).toBe(200);
    });
    opensSession(and);
    seesEncounter(then);
  });
});
