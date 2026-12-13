import path from 'node:path';
import { afterAll, beforeEach, expect } from '@jest/globals';
import { defineFeature, loadFeature, type DefineStepFunction } from 'jest-cucumber';
import request, { type Response } from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { searchKey } from '../../src/db/search-key';
import type { EncounterType } from '../../src/generated/prisma/enums';
import { resetDb } from '../helpers/db';

const feature = loadFeature(path.join(__dirname, '../../../features/estadistiques.feature'));
const app = createApp();

// Als escenaris els usuaris tenen nom («Pau»); el seu uid de prova és el nom en minúscules.
const uid = (name: string) => name.toLowerCase();
// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (name: string) => ({ Authorization: `Bearer test:${uid(name)}` });

/** Els tipus d'encontre tal com es diuen als escenaris. */
const TYPES: Record<string, EncounterType> = {
  combat: 'combat',
  social: 'social',
  exploració: 'exploration',
  descobriment: 'discovery',
};
/** «un combat jugat a "Yrrossa"», «una exploració planificada a "…"»: tipus, estat i lloc. */
const ENCOUNTER =
  /(?:un|una) (?:encontre )?(combat|social|exploració|descobriment) (jugat|jugada|planificat|planificada) a "([^"]+)"/g;
/** «cap» → 0; «2» → 2. */
const count = (text: string) => (text === 'cap' ? 0 : Number(text));

defineFeature(feature, (test) => {
  let res: Response;
  let cid: string;

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const statsUrl = () => `/api/campaigns/${cid}/stats`;
  const locationId = async (name: string) =>
    (await prisma.entity.findFirstOrThrow({ where: { campaignId: cid, name } })).id;

  // Passos que comparteixen els escenaris ----------------------------------------
  // Les dades es preparen amb Prisma: l'API només es fa servir per a l'acció que es prova.

  /** «la sessió 1 jugada amb un combat jugat a "Yrrossa" i un encontre social jugat a "…"». */
  const session = (step: DefineStepFunction) =>
    step(/^la sessió (\d+) (jugada|programada) amb (.*)$/, async (number: string, status: string, rest: string) => {
      const created = await prisma.session.create({
        data: {
          campaignId: cid,
          number: Number(number),
          title: `Sessió ${number}`,
          startsAt: new Date(`2026-11-0${number}T17:00:00Z`),
          status: status === 'jugada' ? 'played' : 'scheduled',
        },
      });
      const encounters = Array.from(rest.matchAll(ENCOUNTER));
      for (const [index, [, type, state, place]] of encounters.entries()) {
        await prisma.encounter.create({
          data: {
            campaignId: cid,
            sessionId: created.id,
            position: index + 1,
            title: `Encontre ${index + 1}`,
            type: TYPES[type],
            status: state.startsWith('jug') ? 'played' : 'planned',
            locationId: await locationId(place),
          },
        });
      }
    });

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
    and(/^el lloc revelat "(.*)" i el lloc secret "(.*)"$/, async (revealed: string, secret: string) => {
      await prisma.entity.createMany({
        data: [
          { campaignId: cid, type: 'location', name: revealed, searchName: searchKey(revealed), isSecret: false },
          { campaignId: cid, type: 'location', name: secret, searchName: searchKey(secret), isSecret: true },
        ],
      });
    });
    session(and);
    session(and);
    session(and);
  };

  const asks = (step: DefineStepFunction) =>
    step(
      /^(?:el|la) "(.*)" demana les estadístiques(?: de la sessió (\d+) a la sessió (\d+))?$/,
      async (who: string, from?: string, to?: string) => {
        res = await request(app)
          .get(statsUrl())
          .query(from ? { fromSession: from, toSession: to } : {})
          .set(as(who));
      },
    );

  /** «veu 2 sessions jugades i 1 de programada». */
  const sessionsByStatus = (step: DefineStepFunction) =>
    step(/^veu (\d+|cap) sessi(?:ó|ons) jugad(?:a|es) i (\d+|cap) de programada$/, (played: string, scheduled: string) => {
      expect(res.status).toBe(200);
      expect(res.body.sessionsByStatus).toEqual({ played: count(played), scheduled: count(scheduled), cancelled: 0 });
    });

  /** «veu 1 combat, 1 encontre social, 1 exploració i cap descobriment». */
  const encountersByType = (step: DefineStepFunction) =>
    step(/^veu ((?:\d+|cap) .*(?:combat|social|exploració|descobriment))$/, (list: string) => {
      expect(res.status).toBe(200);
      for (const [, n, type] of list.matchAll(/(\d+|cap) (?:encontre )?(combat|social|exploració|descobriment)/g)) {
        expect(res.body.encountersByType[TYPES[type]]).toBe(count(n));
      }
    });

  /** «veu "Yrrossa" amb 2 encontres i "La presó secreta" amb 1 [però no "…"]». */
  const topLocations = (step: DefineStepFunction) =>
    step(/^veu (".*)$/, (text: string) => {
      expect(res.status).toBe(200);
      const [counted, hidden] = text.split(' però no ');
      const expected = [...counted.matchAll(/"([^"]+)" amb (\d+)/g)].map(([, name, n]) => ({ name, count: Number(n) }));
      expect(res.body.topLocations).toEqual(expected.map((e) => expect.objectContaining(e)));
      if (hidden) {
        expect(JSON.stringify(res.body)).not.toContain(hidden.replaceAll('"', ''));
      }
    });

  // Escenaris -------------------------------------------------------------------

  test('Només compten els encontres jugats', ({ given, and, when, then }) => {
    background(given, and);
    asks(when);
    sessionsByStatus(then);
    encountersByType(and);
    topLocations(and);
  });

  test('El jugador no veu els llocs secrets', ({ given, and, when, then }) => {
    background(given, and);
    asks(when);
    encountersByType(then);
    and(/^veu (la sessió .*)$/, (list: string) => {
      const expected = [...list.matchAll(/sessió (\d+) amb (\d+|cap)/g)].map(([, n, c]) =>
        expect.objectContaining({ number: Number(n), count: count(c) }),
      );
      expect(res.body.encountersBySession).toEqual(expected);
    });
    topLocations(and);
  });

  test('Limitar les estadístiques a un interval de sessions', ({ given, and, when, then }) => {
    background(given, and);
    asks(when);
    sessionsByStatus(then);
    encountersByType(and);
    topLocations(and);
  });

  test('Interval no vàlid', ({ given, and, when, then }) => {
    background(given, and);
    asks(when);
    then('rep un error de validació', () => {
      expect(res.status).toBe(400);
    });
  });

  test('Algú de fora de la campanya', ({ given, and, when, then }) => {
    background(given, and);
    given(/^l'usuari "(.*)", que no és de la campanya$/, async (name: string) => {
      await prisma.user.create({ data: { id: uid(name), name } });
    });
    asks(when);
    then('rep un «no permès»', () => {
      expect(res.status).toBe(403);
    });
  });
});
